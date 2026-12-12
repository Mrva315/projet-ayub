import { all, run } from "./db";
import { link, sendEmail } from "./email";
import { addDaysIso, todayIso } from "./format";
import { bookingCompleted, bookingExpired, bookingReminder } from "./notifications";
import { autoReviewListings } from "./listing-review";
import { CHECKOUT_MINUTES, abandonCheckout, processPayouts, releasePayment } from "./payments";

/*
 * Tâches automatiques. Chacune tourne toute seule à son propre rythme (src/instrumentation.ts) :
 * aucune action de l'admin n'est nécessaire.
 */

const MIN = 60_000;

/** Heure actuelle à Paris (0-23), pour envoyer les rappels à une heure correcte. */
function parisHour() {
  return Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Paris" }).format(new Date()));
}

/** Paiement non finalisé : les dates redeviennent libres. */
async function abandonedPayments() {
  const unpaid = all<{ id: number }>(
    `SELECT id FROM bookings WHERE status = 'awaiting_payment' AND created_at <= datetime('now', '-${CHECKOUT_MINUTES} minutes')`);
  for (const b of unpaid) await abandonCheckout(b.id);
}

/** Demande sans réponse sous 48 h (ou arrivée à la date de retrait) : annulée, client et propriétaire prévenus. */
async function expiredRequests() {
  const expired = all<{ id: number }>(
    `SELECT id FROM bookings WHERE status = 'pending'
     AND (created_at <= datetime('now', '-48 hours') OR start_date <= ?)`, todayIso());
  for (const b of expired) {
    run("UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'pending'", b.id);
    await releasePayment(b.id);
    await bookingExpired(b.id);
  }
}

/** Rappel la veille du retrait, envoyé à partir de 9 h (heure de Paris), une seule fois. */
async function reminders() {
  if (parisHour() < 9) return;
  const tomorrow = addDaysIso(todayIso(), 1);
  const due = all<{ id: number }>(
    "SELECT id FROM bookings WHERE status = 'accepted' AND start_date = ? AND reminder_sent = 0", tomorrow);
  for (const b of due) {
    run("UPDATE bookings SET reminder_sent = 1 WHERE id = ?", b.id);
    await bookingReminder(b.id);
  }
}

/** Le lendemain du retour, la location passe en « Terminée » (revenu visible, avis demandés). */
async function finishedRentals() {
  const finished = all<{ id: number }>("SELECT id FROM bookings WHERE status = 'accepted' AND end_date < ?", todayIso());
  for (const b of finished) {
    run("UPDATE bookings SET status = 'completed' WHERE id = ? AND status = 'accepted'", b.id);
    await bookingCompleted(b.id);
  }
}

/** Demande au support répondue sans nouvelles du client depuis 7 jours : clôturée, avec un email. */
async function staleTickets() {
  const stale = all<{ id: number; name: string; email: string; subject: string; access_token: string }>(
    "SELECT id, name, email, subject, access_token FROM tickets WHERE status = 'answered' AND updated_at <= datetime('now', '-7 days')");
  for (const t of stale) {
    run("UPDATE tickets SET status = 'closed', updated_at = datetime('now') WHERE id = ?", t.id);
    run("INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, 'auto', ?)", t.id,
      "Sans nouvelles de votre part depuis 7 jours, cette demande a été clôturée. Vous pouvez la rouvrir en répondant à tout moment.");
    await sendEmail(t.email, `[Demande #${t.id}] Clôturée`, `Bonjour ${t.name},

Nous n'avons pas eu de nouvelles depuis 7 jours, nous avons donc clôturé votre demande « ${t.subject} ».
Besoin d'autre chose ? Répondez simplement ici : ${link(`/aide/demandes/${t.id}?t=${t.access_token}`)}`, "automatique");
  }
}

/** Chaque tâche et son délai entre deux passages. */
export const SCHEDULE: { name: string; every: number; task: () => Promise<unknown> }[] = [
  { name: "annonces", every: 5 * MIN, task: () => autoReviewListings() },
  { name: "paiements non finalisés", every: 5 * MIN, task: abandonedPayments },
  { name: "demandes expirées", every: 15 * MIN, task: expiredRequests },
  { name: "rappels de la veille", every: 30 * MIN, task: reminders },
  { name: "fins de location", every: 60 * MIN, task: finishedRentals },
  { name: "versements", every: 60 * MIN, task: () => processPayouts() },
  { name: "clôture du support", every: 6 * 60 * MIN, task: staleTickets },
];

/** Démarre toutes les tâches, chacune avec son délai ; une tâche ne se chevauche jamais elle-même. */
export function startScheduler() {
  SCHEDULE.forEach(({ name, every, task }, i) => {
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        await task();
      } catch (e) {
        console.error(`[automatisations] ${name}`, e);
      } finally {
        busy = false;
      }
    };
    setTimeout(tick, 5_000 + i * 2_000); // premier passage peu après le démarrage, décalé
    setInterval(tick, every);
  });
}
