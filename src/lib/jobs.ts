import { all, run } from "./db";
import { link, sendEmail } from "./email";
import { addDaysIso, todayIso } from "./format";
import { bookingCompleted, bookingExpired, bookingReminder } from "./notifications";
import { autoReviewListings } from "./listing-review";
import { CHECKOUT_MINUTES, PAYOUT_DELAY_DAYS, abandonCheckout, processPayouts, releasePayment } from "./payments";

/*
 * Tâches automatiques, lancées toutes les 10 minutes par src/instrumentation.ts
 * (et à la demande depuis Admin → Automatisations).
 */

export const AUTOMATIONS = [
  { id: "annonces", title: "Validation des annonces", description: "Chaque annonce est contrôlée (photo, prix cohérent, année, pas de numéro ni de mots suspects) et mise en ligne automatiquement si tout est bon. Sinon, l'admin reçoit un email avec les points à vérifier." },
  { id: "expiration", title: "Demandes sans réponse", description: "Une demande non acceptée sous 48 h (ou à la date de retrait) est annulée, et le client et le propriétaire sont prévenus." },
  { id: "rappel", title: "Rappel la veille", description: "La veille du retrait, le locataire et le propriétaire reçoivent un rappel (documents, état des lieux)." },
  { id: "fin", title: "Fin de location", description: "Le lendemain du retour, la location passe en « Terminée » : le propriétaire voit son revenu, et chacun peut signaler un problème sous 7 jours." },
  { id: "paiement", title: "Paiements non finalisés", description: `Une demande dont le paiement n'est pas finalisé sous ${CHECKOUT_MINUTES} minutes est abandonnée : les dates redeviennent libres.` },
  { id: "versement", title: "Versements aux propriétaires", description: `${PAYOUT_DELAY_DAYS} jours après la fin de la location (sans litige en cours), la part du propriétaire est virée sur son compte, avec un email.` },
  { id: "support", title: "Clôture du support", description: "Une demande au support répondue sans nouvelle du client depuis 7 jours est clôturée, avec un email." },
] as const;

export type JobReport = Record<(typeof AUTOMATIONS)[number]["id"], number>;

let running = false;

export async function runJobs(): Promise<JobReport> {
  const report: JobReport = { annonces: 0, expiration: 0, rappel: 0, fin: 0, support: 0, paiement: 0, versement: 0 };
  if (running) return report;
  running = true;
  try {
    const today = todayIso();

    // 1. Demandes expirées
    const expired = all<{ id: number }>(
      `SELECT id FROM bookings WHERE status = 'pending'
       AND (created_at <= datetime('now', '-48 hours') OR start_date <= ?)`, today);
    for (const b of expired) {
      run("UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'pending'", b.id);
      await releasePayment(b.id);
      await bookingExpired(b.id);
      report.expiration++;
    }

    // 2. Rappels de la veille
    const tomorrow = addDaysIso(today, 1);
    const reminders = all<{ id: number }>(
      "SELECT id FROM bookings WHERE status = 'accepted' AND start_date = ? AND reminder_sent = 0", tomorrow);
    for (const b of reminders) {
      run("UPDATE bookings SET reminder_sent = 1 WHERE id = ?", b.id);
      await bookingReminder(b.id);
      report.rappel++;
    }

    // 3. Locations terminées
    const finished = all<{ id: number }>(
      "SELECT id FROM bookings WHERE status = 'accepted' AND end_date < ?", today);
    for (const b of finished) {
      run("UPDATE bookings SET status = 'completed' WHERE id = ? AND status = 'accepted'", b.id);
      await bookingCompleted(b.id);
      report.fin++;
    }

    // 0. Paiements abandonnés
    const unpaid = all<{ id: number }>(
      `SELECT id FROM bookings WHERE status = 'awaiting_payment' AND created_at <= datetime('now', '-${CHECKOUT_MINUTES} minutes')`);
    for (const b of unpaid) {
      await abandonCheckout(b.id);
      report.paiement++;
    }

    // 6. Annonces en attente (rattrapage, par exemple après une correction de l'admin)
    report.annonces = await autoReviewListings();

    // 5. Versements aux propriétaires
    report.versement = await processPayouts();

    // 4. Demandes de support sans nouvelles
    const stale = all<{ id: number; name: string; email: string; subject: string; access_token: string }>(
      "SELECT id, name, email, subject, access_token FROM tickets WHERE status = 'answered' AND updated_at <= datetime('now', '-7 days')");
    for (const t of stale) {
      run("UPDATE tickets SET status = 'closed', updated_at = datetime('now') WHERE id = ?", t.id);
      run("INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, 'auto', ?)", t.id,
        "Sans nouvelles de votre part depuis 7 jours, cette demande a été clôturée. Vous pouvez la rouvrir en répondant à tout moment.");
      await sendEmail(t.email, `[Demande #${t.id}] Clôturée`, `Bonjour ${t.name},

Nous n'avons pas eu de nouvelles depuis 7 jours, nous avons donc clôturé votre demande « ${t.subject} ».
Besoin d'autre chose ? Répondez simplement ici : ${link(`/aide/demandes/${t.id}?t=${t.access_token}`)}`, "automatique");
      report.support++;
    }

    run(
      "INSERT INTO settings (key, value) VALUES ('jobs_last_run', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      JSON.stringify({ at: new Date().toISOString(), report }),
    );
  } finally {
    running = false;
  }
  return report;
}
