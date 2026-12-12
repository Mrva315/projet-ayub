import { all, run } from "./db";
import { SITE_NAME } from "./site";

/*
 * Envoi des emails de la plateforme.
 *
 * - En développement (aucune clé configurée), les emails ne partent pas :
 *   ils sont enregistrés et visibles dans Admin → Boîte d'envoi.
 * - En production, ajoute dans le fichier .env.local :
 *     RESEND_API_KEY=...      (clé du service d'envoi Resend)
 *     EMAIL_FROM="MTL Location <contact@ton-domaine.fr>"
 *     SITE_URL=https://ton-domaine.fr
 *   et les emails partiront réellement.
 * - EMAIL_COPY_TO (facultatif) : adresse qui reçoit une copie cachée de TOUS les emails envoyés
 *   (pour que l'équipe voie tout dans sa boîte, en plus de la boîte d'envoi de l'admin).
 */

export const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

export function link(pathname: string) {
  return `${SITE_URL}${pathname}`;
}

/** Copie cachée vers l'équipe (sauf si l'email lui est déjà adressé). */
function copyTo(to: string) {
  const copy = process.env.EMAIL_COPY_TO?.trim();
  return copy && copy.toLowerCase() !== to.toLowerCase() ? { bcc: copy } : {};
}

export async function sendEmail(to: string, subject: string, body: string, kind: string) {
  const full = `${body.trim()}\n\n—\nL'équipe ${SITE_NAME}\n${SITE_URL}`;
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    run(
      "INSERT INTO emails (to_email, subject, body, kind, status) VALUES (?, ?, ?, ?, 'dev')",
      to, subject, full, kind,
    );
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text: full, ...copyTo(to) }),
    });
    const status = res.ok ? "sent" : "failed";
    run(
      "INSERT INTO emails (to_email, subject, body, kind, status, error) VALUES (?, ?, ?, ?, ?, ?)",
      to, subject, full, kind, status, res.ok ? null : `HTTP ${res.status}: ${await res.text()}`,
    );
  } catch (e) {
    run(
      "INSERT INTO emails (to_email, subject, body, kind, status, error) VALUES (?, ?, ?, ?, 'failed', ?)",
      to, subject, full, kind, String(e),
    );
  }
}

/** Adresses des administrateurs (ou ADMIN_EMAIL si défini). */
export function adminEmails(): string[] {
  if (process.env.ADMIN_EMAIL) return [process.env.ADMIN_EMAIL];
  return all<{ email: string }>("SELECT email FROM users WHERE role = 'admin' AND suspended = 0").map((r) => r.email);
}

export async function emailAdmins(subject: string, body: string, kind: string) {
  for (const to of adminEmails()) await sendEmail(to, subject, body, kind);
}
