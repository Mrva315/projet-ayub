"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { bookingCancelled, carModerated } from "@/lib/notifications";

const back = (tab: string, msg: string) =>
  redirect(`/admin?onglet=${tab}&ok=${encodeURIComponent(msg)}`);

export async function moderateCar(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("carId"));
  const decision = String(formData.get("decision"));
  const status = decision === "approve" ? "approved" : decision === "reject" ? "rejected" : null;
  if (!status) redirect("/admin");
  // Refus : la correction de l'annonce repassera par l'admin. Validation : retour au circuit automatique.
  run("UPDATE cars SET status = ?, manual_review = ?, review_note = NULL WHERE id = ?", status, status === "rejected" ? 1 : 0, id);
  await carModerated(id);
  back("annonces", status === "approved" ? "Annonce validée et mise en ligne." : "Annonce refusée.");
}

export async function toggleSuspend(formData: FormData) {
  const admin = await requireAdmin();
  const id = Number(formData.get("userId"));
  if (id === admin.id) redirect("/admin?onglet=utilisateurs");
  run("UPDATE users SET suspended = 1 - suspended WHERE id = ? AND role != 'admin'", id);
  // Un compte suspendu est déconnecté immédiatement.
  run("DELETE FROM sessions WHERE user_id = ? AND (SELECT suspended FROM users WHERE id = ?) = 1", id, id);
  back("utilisateurs", "Statut du compte mis à jour.");
}

export async function setCommission(formData: FormData) {
  await requireAdmin();
  const pct = Number(String(formData.get("rate") ?? "").replace(",", "."));
  if (!Number.isFinite(pct) || pct < 0 || pct > 50)
    redirect(`/admin?onglet=commissions&erreur=${encodeURIComponent("Le taux doit être entre 0 et 50 %.")}`);
  run(
    "INSERT INTO settings (key, value) VALUES ('commission_rate', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    String(pct / 100),
  );
  back("commissions", `Commission fixée à ${pct} % pour les nouvelles réservations.`);
}

export async function adminCancelBooking(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("bookingId"));
  const b = get<{ status: string; total: number }>("SELECT status, total FROM bookings WHERE id = ?", id);
  if (b && ["pending", "accepted"].includes(b.status)) {
    // Annulation par la plateforme : le locataire est intégralement remboursé.
    const { settleCancellation } = await import("@/lib/payments");
    const settled = await settleCancellation(id, b.total);
    if (typeof settled === "string") back("reservations", settled);
    run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", id);
    await bookingCancelled(id, "admin", typeof settled === "number" ? settled : 0);
  }
  back("reservations", "Réservation annulée, locataire remboursé.");
}

export async function runJobsNow() {
  await requireAdmin();
  const { runJobs } = await import("@/lib/jobs");
  const r = await runJobs();
  back("automatisations", `Tâches lancées : ${r.annonces} annonce(s) mise(s) en ligne, ${r.expiration} demande(s) expirée(s), ${r.rappel} rappel(s), ${r.fin} location(s) terminée(s), ${r.support} demande(s) clôturée(s), ${r.paiement} paiement(s) abandonné(s), ${r.versement} versement(s).`);
}
