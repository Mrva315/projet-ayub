import StripeSdk from "stripe";
import type Stripe from "stripe";
import { get, run } from "./db";
import { SITE_URL, sendEmail } from "./email";
import { todayIso } from "./format";
import { paymentMode, stripe } from "./payments";

/*
 * Vérification d'identité et du permis de conduire des locataires (Stripe Identity) :
 * le locataire photographie son permis et prend un selfie ; Stripe vérifie que le document est
 * authentique et que c'est bien la même personne, puis renvoie sa date de naissance et la date
 * d'obtention du permis. On applique ensuite nos règles (ancienneté du permis, selon la voiture).
 *
 * Sans clé Stripe : mode simulation (le locataire indique lui-même ses dates).
 */

/** Ancienneté minimum du permis, en années, pour louer une voiture « normale ». */
export const MIN_LICENSE_YEARS = 2;
/** Ancienneté minimum du permis pour les voitures de sport et de luxe. */
export const SPORT_LICENSE_YEARS = 4;
/** Catégories qui demandent un permis plus ancien. */
export const SPORT_CATEGORIES = ["Sportive", "Luxe"] as const;

/** Ancienneté de permis exigée pour une catégorie de voiture. */
export function licenseYearsFor(category: string) {
  return (SPORT_CATEGORIES as readonly string[]).includes(category) ? SPORT_LICENSE_YEARS : MIN_LICENSE_YEARS;
}

/**
 * Le locataire a-t-il le permis depuis assez longtemps pour cette voiture ?
 * Renvoie le motif de refus, ou null. Sans date d'obtention connue (validation manuelle par l'admin),
 * on fait confiance à la décision de l'admin.
 */
export function licenseRefusalFor(category: string, licenseIssued: string | null) {
  const years = licenseYearsFor(category);
  if (!licenseIssued || years <= MIN_LICENSE_YEARS) return null;
  return yearsBetween(licenseIssued, todayIso()) < years
    ? `Cette voiture (${category}) demande le permis depuis au moins ${years} ans.`
    : null;
}

export const IDENTITY_STATUS_LABEL: Record<string, string> = {
  none: "Non vérifiée",
  pending: "Vérification en cours",
  verified: "Vérifiée",
  failed: "Refusée",
};

export type IdentityRow = {
  identity_status: string; identity_error: string | null; identity_session: string | null;
  identity_verified_at: string | null; birth_date: string | null; license_issued: string | null; license_expires: string | null;
};

export function identityOf(userId: number) {
  return get<IdentityRow>(
    `SELECT identity_status, identity_error, identity_session, identity_verified_at, birth_date, license_issued, license_expires
     FROM users WHERE id = ?`, userId)!;
}

/** Nombre d'années pleines entre deux dates ISO. */
export function yearsBetween(from: string, to: string) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
}

/** Applique nos règles de location. Renvoie le motif de refus, ou null si tout est bon. */
export function checkRules(d: { issued: string | null; expires: string | null }): string | null {
  const today = todayIso();
  if (!d.issued) return "Date d'obtention du permis illisible.";
  if (yearsBetween(d.issued, today) < MIN_LICENSE_YEARS)
    return `Il faut avoir le permis depuis au moins ${MIN_LICENSE_YEARS} ans pour louer.`;
  if (d.expires && d.expires < today) return "Ce permis de conduire est expiré.";
  return null;
}

function saveResult(userId: number, d: { birth: string | null; issued: string | null; expires: string | null }) {
  const refusal = checkRules(d);
  run(
    `UPDATE users SET identity_status = ?, identity_error = ?, birth_date = ?, license_issued = ?, license_expires = ?,
       identity_verified_at = CASE WHEN ? IS NULL THEN datetime('now') ELSE NULL END WHERE id = ?`,
    refusal ? "failed" : "verified", refusal, d.birth, d.issued, d.expires, refusal, userId,
  );
  return refusal;
}

const isoOf = (x?: { year: number | null; month: number | null; day: number | null } | null) =>
  x?.year && x.month && x.day ? `${x.year}-${String(x.month).padStart(2, "0")}-${String(x.day).padStart(2, "0")}` : null;

/** Démarre une vérification Stripe Identity ; renvoie l'adresse où envoyer le locataire. */
export async function startIdentityCheck(userId: number, next: string): Promise<string> {
  const u = get<{ id: number; email: string }>("SELECT id, email FROM users WHERE id = ?", userId)!;
  const back = `/compte/verification?retour=1${next ? `&suite=${encodeURIComponent(next)}` : ""}`;
  if (paymentMode() === "simulation") return `/compte/verification/simulation${next ? `?suite=${encodeURIComponent(next)}` : ""}`;

  const session = await stripe().identity.verificationSessions.create({
    type: "document",
    options: {
      document: { allowed_types: ["driving_license"], require_matching_selfie: true, require_live_capture: true },
    },
    provided_details: { email: u.email },
    client_reference_id: String(u.id),
    metadata: { user_id: String(u.id) },
    return_url: `${SITE_URL}${back}`,
  });
  run("UPDATE users SET identity_status = 'pending', identity_session = ?, identity_error = NULL WHERE id = ?", session.id, u.id);
  return session.url!;
}

/** Récupère le résultat chez Stripe et l'enregistre (appelé au retour du locataire et par le webhook). */
export async function syncIdentity(sessionId: string) {
  const s = await stripe().identity.verificationSessions.retrieve(sessionId);
  const userId = Number(s.metadata?.user_id);
  if (!userId) return;
  const current = identityOf(userId);
  if (current.identity_session !== sessionId || current.identity_status === "verified") return;

  if (s.status === "verified" && s.last_verification_report) {
    const reportId = typeof s.last_verification_report === "string" ? s.last_verification_report : s.last_verification_report.id;
    // La date de naissance est une donnée sensible : Stripe ne la donne qu'à une clé restreinte dédiée
    // (STRIPE_IDENTITY_KEY). Elle n'est pas nécessaire : seule l'ancienneté du permis compte.
    const sensitiveKey = process.env.STRIPE_IDENTITY_KEY;
    const r: Stripe.Identity.VerificationReport = sensitiveKey
      ? await new StripeSdk(sensitiveKey).identity.verificationReports.retrieve(reportId, {
          expand: ["document.dob", "document.expiration_date"],
        })
      : await stripe().identity.verificationReports.retrieve(reportId);
    const refusal = saveResult(userId, {
      birth: isoOf(r.document?.dob), issued: isoOf(r.document?.issued_date), expires: isoOf(r.document?.expiration_date),
    });
    await notify(userId, refusal);
  } else if (s.status === "requires_input") {
    // Document refusé ou parcours abandonné : le locataire peut réessayer.
    const reason = s.last_error?.reason ?? null;
    run("UPDATE users SET identity_status = ?, identity_error = ? WHERE id = ?", reason ? "failed" : "none", reason, userId);
  } else if (s.status === "processing") {
    run("UPDATE users SET identity_status = 'pending' WHERE id = ?", userId);
  } else if (s.status === "canceled") {
    run("UPDATE users SET identity_status = 'none' WHERE id = ?", userId);
  }
}

/** Mode simulation : le locataire saisit lui-même ses dates. */
export async function simulateIdentity(userId: number, birth: string, issued: string) {
  const refusal = saveResult(userId, { birth, issued, expires: null });
  await notify(userId, refusal);
  return refusal;
}

async function notify(userId: number, refusal: string | null) {
  const u = get<{ name: string; email: string }>("SELECT name, email FROM users WHERE id = ?", userId)!;
  if (refusal) {
    await sendEmail(u.email, "Vérification de votre permis : non validée", `Bonjour ${u.name},

Nous n'avons pas pu valider votre profil de conducteur : ${refusal}
Si vous pensez qu'il s'agit d'une erreur, répondez via le centre d'aide : ${SITE_URL}/aide`, "compte");
  } else {
    await sendEmail(u.email, "Identité et permis vérifiés ✅", `Bonjour ${u.name},

Bonne nouvelle : votre identité et votre permis de conduire sont vérifiés. Vous pouvez réserver toutes les voitures du site.
Le badge « Permis vérifié » apparaît sur votre profil, ce qui rassure les propriétaires.`, "compte");
  }
}

/** Décision manuelle de l'administrateur (cas particulier, contestation). */
export async function adminSetIdentity(userId: number, verified: boolean) {
  if (verified) {
    run(`UPDATE users SET identity_status = 'verified', identity_error = NULL, identity_verified_at = datetime('now') WHERE id = ?`, userId);
    await notify(userId, null);
  } else {
    run("UPDATE users SET identity_status = 'none', identity_error = NULL, identity_session = NULL, identity_verified_at = NULL WHERE id = ?", userId);
  }
}
