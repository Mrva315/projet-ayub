import Stripe from "stripe";
import { all, get, run, type Booking } from "./db";
import { SITE_URL, link, sendEmail } from "./email";
import { addDaysIso, countDays, dateFr, euros, todayIso } from "./format";
import { bookingAnswered, bookingRequested } from "./notifications";
import { SITE_NAME } from "./site";

/*
 * Paiements avec Stripe (Connect, « charges et transferts séparés ») :
 *
 * 1. Demande de réservation → le locataire passe par Stripe Checkout. Le montant est BLOQUÉ
 *    sur sa carte (empreinte bancaire), pas encore débité.
 * 2. Le propriétaire accepte → le montant est débité. Il refuse / ne répond pas → l'empreinte est levée.
 * 3. Annulation ou litige → remboursement (total ou partiel) depuis le site.
 * 4. 7 jours après la fin de la location (délai pour signaler un problème), sans litige en cours,
 *    la part du propriétaire (total − remboursements − commission) est virée sur son compte Stripe.
 *
 * Sans clé STRIPE_SECRET_KEY dans .env.local, tout fonctionne en MODE SIMULATION :
 * aucun argent ne circule, mais le parcours est identique (pratique pour la démo et les tests).
 */

const secretKey = process.env.STRIPE_SECRET_KEY;
const globalForStripe = globalThis as unknown as { __stripe?: Stripe };

export type PaymentMode = "simulation" | "test" | "live";

export function paymentMode(): PaymentMode {
  if (!secretKey) return "simulation";
  return secretKey.startsWith("sk_live_") || secretKey.startsWith("rk_live_") ? "live" : "test";
}

export function stripe(): Stripe {
  if (!secretKey) throw new Error("Stripe n'est pas configuré");
  globalForStripe.__stripe ??= new Stripe(secretKey);
  return globalForStripe.__stripe;
}

const isSimulated = (id: string | null | undefined) => !id || id.startsWith("sim_");

/** Délai (minutes) pour finaliser le paiement avant que les dates soient relâchées. */
export const CHECKOUT_MINUTES = 35;
/** Jours après la fin de location avant de verser le propriétaire (= délai pour ouvrir un litige). */
export const PAYOUT_DELAY_DAYS = 7;
/** Annulation par le locataire d'une réservation acceptée : remboursement total jusqu'à ce délai avant le retrait. */
export const FREE_CANCELLATION_DAYS = 2;
export const LATE_CANCELLATION_REFUND = 0.5;

type BookingForPayment = Booking & { brand: string; model: string; renter_email: string };

function loadBooking(id: number) {
  return get<BookingForPayment>(
    `SELECT b.*, c.brand, c.model, r.email AS renter_email
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id WHERE b.id = ?`, id);
}

function stripeMessage(e: unknown) {
  console.error("[stripe]", e);
  return e instanceof Stripe.errors.StripeError ? e.message : "Erreur de paiement inattendue.";
}

/* ------------------------------------------------------------------ */
/* 1. Paiement à la demande de réservation                             */
/* ------------------------------------------------------------------ */

/** Renvoie l'adresse où envoyer le locataire pour payer (Stripe Checkout, ou la page de simulation). */
export async function startCheckout(bookingId: number): Promise<string> {
  const b = loadBooking(bookingId);
  if (!b || b.status !== "awaiting_payment") throw new Error("Réservation introuvable");
  if (paymentMode() === "simulation") return `/paiement/simulation/${b.id}`;

  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: b.renter_email,
    locale: "fr",
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: b.total,
        product_data: {
          name: `Location ${b.brand} ${b.model}`,
          description: `Du ${dateFr(b.start_date)} au ${dateFr(b.end_date)} (${b.days} j). Débité seulement si le propriétaire accepte.`,
        },
      },
    }],
    payment_intent_data: {
      capture_method: "manual",
      transfer_group: `booking_${b.id}`,
      metadata: { booking_id: String(b.id) },
      description: `${SITE_NAME} · réservation #${b.id}`,
    },
    metadata: { booking_id: String(b.id) },
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60, // minimum autorisé par Stripe : 30 min
    success_url: `${SITE_URL}/paiement/retour?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/paiement/annule/${b.id}`,
  });
  run("UPDATE bookings SET checkout_session = ? WHERE id = ?", session.id, b.id);
  return session.url!;
}

/**
 * Le montant est bloqué. Si la voiture est en « réservation instantanée », la demande est acceptée
 * et débitée tout de suite, sans action du propriétaire ; sinon elle part chez lui pour validation.
 * Idempotent (appelé à la fois par le retour de Checkout et par le webhook).
 */
export async function confirmAuthorization(bookingId: number, paymentIntent: string) {
  const r = run(
    `UPDATE bookings SET status = 'pending', payment_status = 'authorized', payment_intent = ?, created_at = datetime('now')
     WHERE id = ? AND status = 'awaiting_payment'`, paymentIntent, bookingId);
  if (Number(r.changes) === 0) return false;
  if (await autoAccept(bookingId)) await bookingAnswered(bookingId, true);
  else await bookingRequested(bookingId);
  return true;
}

/** Message affiché au locataire au retour du paiement, selon que la réservation est confirmée ou en attente. */
export function paymentDoneMessage(bookingId: number): string {
  const b = get<{ status: string }>("SELECT status FROM bookings WHERE id = ?", bookingId);
  return b?.status === "accepted"
    ? "Paiement validé : votre réservation est confirmée ! Fixez maintenant le rendez-vous avec le propriétaire."
    : "Paiement validé : le montant est bloqué sur votre carte, et la demande envoyée au propriétaire.";
}

/** Acceptation automatique (réservation instantanée). Renvoie true si la réservation est confirmée et débitée. */
async function autoAccept(bookingId: number): Promise<boolean> {
  const car = get<{ instant_booking: number }>(
    "SELECT c.instant_booking FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?", bookingId);
  if (!car?.instant_booking) return false;
  const error = await capturePayment(bookingId);
  if (error) {
    console.error(`[réservation instantanée] #${bookingId} laissée en attente du propriétaire : ${error}`);
    return false;
  }
  run("UPDATE bookings SET status = 'accepted' WHERE id = ? AND status = 'pending'", bookingId);
  return true;
}

/** Vérifie une session Checkout terminée et confirme la réservation correspondante. */
export async function confirmCheckoutSession(sessionId: string) {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  const bookingId = Number(session.metadata?.booking_id);
  if (session.status !== "complete" || !bookingId) return null;
  const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!pi) return null;
  await confirmAuthorization(bookingId, pi);
  return bookingId;
}

/** Le locataire abandonne le paiement : les dates sont relâchées. */
export async function abandonCheckout(bookingId: number) {
  const b = loadBooking(bookingId);
  if (!b || b.status !== "awaiting_payment") return;
  run("UPDATE bookings SET status = 'abandoned' WHERE id = ? AND status = 'awaiting_payment'", b.id);
  if (b.checkout_session && paymentMode() !== "simulation") {
    try { await stripe().checkout.sessions.expire(b.checkout_session); } catch { /* déjà expirée */ }
  }
}

/* ------------------------------------------------------------------ */
/* 2. Débit à l'acceptation, déblocage au refus                        */
/* ------------------------------------------------------------------ */

/** Débite le montant bloqué. Renvoie un message d'erreur, ou null si tout va bien. */
export async function capturePayment(bookingId: number): Promise<string | null> {
  const b = loadBooking(bookingId);
  if (!b || b.payment_status !== "authorized") return null; // anciennes réservations sans paiement
  if (isSimulated(b.payment_intent)) {
    run("UPDATE bookings SET payment_status = 'paid', charge_id = ? WHERE id = ?", `sim_ch_${b.id}`, b.id);
    return null;
  }
  try {
    const pi = await stripe().paymentIntents.capture(b.payment_intent!, {}, { idempotencyKey: `capture-${b.id}` });
    const charge = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id ?? null;
    run("UPDATE bookings SET payment_status = 'paid', charge_id = ? WHERE id = ?", charge, b.id);
    return null;
  } catch (e) {
    return `Le paiement du locataire n'a pas pu être débité : ${stripeMessage(e)}`;
  }
}

/** Lève l'empreinte bancaire (refus, expiration, annulation avant acceptation). */
export async function releasePayment(bookingId: number) {
  const b = loadBooking(bookingId);
  if (!b || b.payment_status !== "authorized") return;
  if (!isSimulated(b.payment_intent)) {
    try {
      await stripe().paymentIntents.cancel(b.payment_intent!, {}, { idempotencyKey: `release-${b.id}` });
    } catch (e) {
      stripeMessage(e); // l'empreinte expire d'elle-même au bout de 7 jours
    }
  }
  run("UPDATE bookings SET payment_status = 'released' WHERE id = ?", b.id);
}

/* ------------------------------------------------------------------ */
/* 3. Remboursements                                                   */
/* ------------------------------------------------------------------ */

/** Montant encore remboursable sur une réservation débitée. */
export function refundable(b: Pick<Booking, "payment_status" | "total" | "refunded_amount">) {
  return ["paid", "partially_refunded"].includes(b.payment_status) ? b.total - b.refunded_amount : 0;
}

/** Rembourse (au plus ce qui reste). Renvoie le montant effectivement remboursé, ou un message d'erreur. */
export async function refundPayment(bookingId: number, amount: number, reason: string): Promise<number | string> {
  const b = loadBooking(bookingId);
  if (!b) return 0;
  const value = Math.min(Math.round(amount), refundable(b));
  if (value <= 0) return 0;
  if (b.payout_status === "paid") return "Le propriétaire a déjà été versé : remboursez manuellement depuis le tableau de bord Stripe.";
  if (!isSimulated(b.payment_intent)) {
    try {
      await stripe().refunds.create(
        { payment_intent: b.payment_intent!, amount: value, metadata: { booking_id: String(b.id), reason } },
        { idempotencyKey: `refund-${b.id}-${b.refunded_amount}-${value}` },
      );
    } catch (e) {
      return `Le remboursement a échoué : ${stripeMessage(e)}`;
    }
  }
  const refunded = b.refunded_amount + value;
  run("UPDATE bookings SET refunded_amount = ?, payment_status = ? WHERE id = ?",
    refunded, refunded >= b.total ? "refunded" : "partially_refunded", b.id);
  return value;
}

/** Combien rembourser si le LOCATAIRE annule une réservation acceptée aujourd'hui. */
export function renterCancellationRefund(b: Pick<Booking, "total" | "start_date">) {
  const daysBefore = countDays(todayIso(), b.start_date);
  return daysBefore >= FREE_CANCELLATION_DAYS ? b.total : Math.round(b.total * LATE_CANCELLATION_REFUND);
}

/**
 * Annulation d'une réservation : lève l'empreinte si elle n'a pas été débitée,
 * sinon rembourse `refundAmount` (le reste revient au propriétaire, moins la commission).
 */
export async function settleCancellation(bookingId: number, refundAmount: number): Promise<number | string> {
  const b = loadBooking(bookingId);
  if (!b) return 0;
  if (b.payment_status === "authorized") {
    await releasePayment(b.id);
    return 0;
  }
  return refundPayment(b.id, refundAmount, "annulation");
}

/* ------------------------------------------------------------------ */
/* 4. Versements aux propriétaires                                     */
/* ------------------------------------------------------------------ */

/** Part du propriétaire : ce qui a été réellement encaissé, moins la commission. */
export function payoutAmount(b: Pick<Booking, "total" | "refunded_amount" | "commission_rate">) {
  const kept = b.total - b.refunded_amount;
  return Math.max(0, Math.round(kept * (1 - b.commission_rate)));
}

/** Prépare (ou reprend) l'inscription du propriétaire chez Stripe ; renvoie l'adresse où l'envoyer. */
export async function onboardingLink(userId: number): Promise<string> {
  const u = get<{ id: number; name: string; email: string; stripe_account: string | null }>(
    "SELECT id, name, email, stripe_account FROM users WHERE id = ?", userId)!;
  if (paymentMode() === "simulation") {
    run("UPDATE users SET stripe_account = ?, payouts_ready = 1 WHERE id = ?", `sim_acct_${u.id}`, u.id);
    return "/proprietaire/versements?ok=" + encodeURIComponent("Compte de versement activé (simulation).");
  }
  let account = u.stripe_account;
  if (!account || isSimulated(account)) {
    // Comptes Stripe « v2 » (imposés par Stripe pour les nouvelles plateformes) :
    // le propriétaire est un « bénéficiaire » qui reçoit des virements depuis la plateforme.
    const created = await stripe().v2.core.accounts.create({
      contact_email: u.email,
      display_name: u.name,
      dashboard: "express",
      identity: { country: "fr", entity_type: "individual" },
      defaults: {
        currency: "eur",
        locales: ["fr-FR"],
        responsibilities: { fees_collector: "application", losses_collector: "application" },
      },
      configuration: {
        recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } },
      },
      metadata: { user_id: String(u.id) },
    });
    account = created.id;
    run("UPDATE users SET stripe_account = ?, payouts_ready = 0 WHERE id = ?", account, u.id);
  }
  const accountLink = await stripe().v2.core.accountLinks.create({
    account,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        refresh_url: `${SITE_URL}/proprietaire/versements/connecter`,
        return_url: `${SITE_URL}/proprietaire/versements?retour=1`,
      },
    },
  });
  return accountLink.url;
}

/** Met à jour l'état du compte de versement depuis Stripe. Renvoie true s'il peut recevoir des virements. */
export async function refreshPayoutAccount(userId: number) {
  const u = get<{ stripe_account: string | null }>("SELECT stripe_account FROM users WHERE id = ?", userId);
  if (!u?.stripe_account || isSimulated(u.stripe_account) || paymentMode() === "simulation") return false;
  return syncAccount(u.stripe_account);
}

export async function syncAccount(accountId: string) {
  const acct = await stripe().v2.core.accounts.retrieve(accountId, { include: ["configuration.recipient"] });
  const ready = acct.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status === "active";
  run("UPDATE users SET payouts_ready = ? WHERE stripe_account = ?", ready ? 1 : 0, accountId);
  return ready;
}

/** Lien vers l'espace Stripe Express du propriétaire (relevés, virements, IBAN). */
export async function payoutDashboardLink(userId: number) {
  const u = get<{ stripe_account: string | null }>("SELECT stripe_account FROM users WHERE id = ?", userId);
  if (!u?.stripe_account || isSimulated(u.stripe_account) || paymentMode() === "simulation") return null;
  const l = await stripe().v2.core.accountLinks.create({
    account: u.stripe_account,
    use_case: { type: "account_dashboard", account_dashboard: { refresh_url: `${SITE_URL}/proprietaire/versements` } },
  });
  return l.url;
}

/** Tâche automatique : verse les propriétaires dont la location est terminée depuis 7 jours. */
export async function processPayouts(): Promise<number> {
  const limit = addDaysIso(todayIso(), -PAYOUT_DELAY_DAYS);
  const due = all<Booking & { owner_id: number; owner_name: string; owner_email: string; stripe_account: string | null;
    payouts_ready: number; brand: string; model: string }>(
    `SELECT b.*, c.owner_id, o.name AS owner_name, o.email AS owner_email, o.stripe_account, o.payouts_ready, c.brand, c.model
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users o ON o.id = c.owner_id
     WHERE b.payment_status IN ('paid','partially_refunded') AND b.payout_status != 'paid'
       AND ((b.status = 'completed' AND b.end_date < ?) OR b.status = 'cancelled')
       AND NOT EXISTS (SELECT 1 FROM disputes d WHERE d.booking_id = b.id AND d.status IN ('open','in_progress'))`, limit);

  let paid = 0;
  for (const b of due) {
    const amount = payoutAmount(b);
    if (amount <= 0) {
      run("UPDATE bookings SET payout_status = 'paid', payout_amount = 0, payout_at = datetime('now') WHERE id = ?", b.id);
      continue;
    }
    if (b.stripe_account && !b.payouts_ready && !isSimulated(b.stripe_account)) {
      b.payouts_ready = (await syncAccount(b.stripe_account).catch(() => false)) ? 1 : 0;
    }
    if (!b.stripe_account || !b.payouts_ready) {
      if (b.payout_status !== "waiting_account") {
        run("UPDATE bookings SET payout_status = 'waiting_account', payout_amount = ? WHERE id = ?", amount, b.id);
        await sendEmail(b.owner_email, `${euros(amount)} vous attendent`, `Bonjour ${b.owner_name},

Votre revenu pour la location de votre ${b.brand} ${b.model} (${euros(amount)}) est prêt à être versé.
Il ne manque que votre compte bancaire : ajoutez-le en 3 minutes ici (sécurisé par Stripe) :
${link("/proprietaire/versements")}`, "paiement");
      }
      continue;
    }
    let transfer = `sim_tr_${b.id}`;
    if (!isSimulated(b.stripe_account) && !isSimulated(b.payment_intent)) {
      try {
        const t = await stripe().transfers.create({
          amount,
          currency: "eur",
          destination: b.stripe_account,
          transfer_group: `booking_${b.id}`,
          ...(b.charge_id ? { source_transaction: b.charge_id } : {}),
          metadata: { booking_id: String(b.id) },
        }, { idempotencyKey: `payout-${b.id}-${amount}` });
        transfer = t.id;
      } catch (e) {
        stripeMessage(e); // nouvel essai au prochain passage
        continue;
      }
    }
    run(`UPDATE bookings SET payout_status = 'paid', payout_amount = ?, payout_transfer = ?, payout_at = datetime('now')
         WHERE id = ?`, amount, transfer, b.id);
    await sendEmail(b.owner_email, `Versement de ${euros(amount)} 💸`, `Bonjour ${b.owner_name},

Nous venons de vous verser ${euros(amount)} pour la location de votre ${b.brand} ${b.model} (réservation #${b.id}).
L'argent arrive sur votre compte bancaire sous 2 à 7 jours ouvrés, selon votre banque.

Détail de vos versements : ${link("/proprietaire/versements")}`, "paiement");
    paid++;
  }
  return paid;
}
