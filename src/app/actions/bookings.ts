"use server";

import { identityOf, licenseRefusalFor } from "@/lib/identity";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCar, isCarAvailable } from "@/lib/cars";
import { get, getCommissionRate, run, type Booking } from "@/lib/db";
import { computePrice, countDays, euros, isIsoDate, todayIso } from "@/lib/format";
import { bookingAnswered, bookingCancelled, bookingCompleted } from "@/lib/notifications";
import {
  abandonCheckout, capturePayment, confirmAuthorization, paymentDoneMessage, paymentMode, releasePayment, renterCancellationRefund,
  settleCancellation, startCheckout,
} from "@/lib/payments";

const MAX_DAYS = 60;

export async function createBooking(formData: FormData) {
  const carId = Number(formData.get("carId"));
  const start = formData.get("start");
  const end = formData.get("end");
  const page = `/voitures/${carId}`;
  const user = await requireUser(page);
  const fail = (msg: string): never =>
    redirect(`${page}?${new URLSearchParams({ erreur: msg, ...(isIsoDate(start) && isIsoDate(end) ? { debut: start, fin: end } : {}) })}`);

  const car = getCar(carId);
  if (!car || car.status !== "approved" || car.owner_suspended) redirect("/recherche");
  if (car.owner_id === user.id) fail("Vous ne pouvez pas réserver votre propre voiture.");
  if (!isIsoDate(start) || !isIsoDate(end)) fail("Choisissez vos dates de retrait et de retour.");
  const s = start as string;
  const e = end as string;
  if (s < todayIso()) fail("La date de retrait est déjà passée.");
  const days = countDays(s, e);
  if (days < 1) fail("La date de retour doit être après la date de retrait.");
  if (days > MAX_DAYS) fail(`Une location ne peut pas dépasser ${MAX_DAYS} jours.`);
  if (!isCarAvailable(car.id, s, e)) fail("Désolé, la voiture n'est plus disponible à ces dates.");
  // Permis vérifié obligatoire avant la première location ; on revient ensuite sur la voiture avec les mêmes dates.
  if (user.identity_status !== "verified")
    redirect(`/compte/verification?suite=${encodeURIComponent(`${page}?debut=${s}&fin=${e}`)}`);
  // Voitures de sport et de luxe : permis plus ancien exigé.
  const tooRecent = licenseRefusalFor(car.category, identityOf(user.id).license_issued);
  if (tooRecent) fail(tooRecent);

  const rate = getCommissionRate();
  const { total, commission, ownerAmount } = computePrice(car.price_per_day, days, rate);
  const inserted = run(
    `INSERT INTO bookings (car_id, renter_id, start_date, end_date, days, price_per_day, total, commission_rate, commission, owner_amount, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_payment')`,
    car.id,
    user.id,
    s,
    e,
    days,
    car.price_per_day,
    total,
    rate,
    commission,
    ownerAmount,
  );
  // Les dates sont réservées le temps du paiement ; la demande part chez le propriétaire une fois le montant bloqué.
  const bookingId = Number(inserted.lastInsertRowid);
  let url: string;
  try {
    url = await startCheckout(bookingId);
  } catch (e) {
    console.error(e);
    run("UPDATE bookings SET status = 'abandoned' WHERE id = ?", bookingId);
    fail("Le paiement n'a pas pu démarrer. Réessayez dans un instant.");
  }
  redirect(url!);
}

/** Relance le paiement d'une demande pas encore payée. */
export async function resumePayment(formData: FormData) {
  const user = await requireUser("/compte");
  const b = get<Booking>("SELECT * FROM bookings WHERE id = ?", Number(formData.get("bookingId")));
  if (!b || b.renter_id !== user.id || b.status !== "awaiting_payment") redirect("/compte");
  redirect(await startCheckout(b.id));
}

/** Le locataire renonce à payer : les dates sont relâchées. */
export async function abandonPayment(formData: FormData) {
  const user = await requireUser("/compte");
  const b = get<Booking>("SELECT * FROM bookings WHERE id = ?", Number(formData.get("bookingId")));
  if (b && b.renter_id === user.id) await abandonCheckout(b.id);
  redirect(`/compte?ok=${encodeURIComponent("Demande annulée, aucun montant n'a été bloqué.")}`);
}

/** Mode simulation uniquement : remplace Stripe Checkout pour la démo. */
export async function simulatePayment(formData: FormData) {
  const user = await requireUser("/compte");
  if (paymentMode() !== "simulation") redirect("/compte");
  const b = get<Booking>("SELECT * FROM bookings WHERE id = ?", Number(formData.get("bookingId")));
  if (!b || b.renter_id !== user.id) redirect("/compte");
  await confirmAuthorization(b.id, `sim_pi_${b.id}`);
  redirect(`/compte?ok=${encodeURIComponent(paymentDoneMessage(b.id))}`);
}

/** Le locataire annule sa réservation (avant la date de retrait). */
export async function cancelBooking(formData: FormData) {
  const user = await requireUser("/compte");
  const b = get<Booking>("SELECT * FROM bookings WHERE id = ?", Number(formData.get("bookingId")));
  if (!b || b.renter_id !== user.id) redirect("/compte");
  if (!["pending", "accepted"].includes(b.status) || b.start_date <= todayIso())
    redirect(`/compte?erreur=${encodeURIComponent("Cette réservation ne peut plus être annulée.")}`);
  const refund = b.status === "accepted" ? renterCancellationRefund(b) : 0;
  const settled = await settleCancellation(b.id, refund);
  if (typeof settled === "string") redirect(`/compte?erreur=${encodeURIComponent(settled)}`);
  run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", b.id);
  await bookingCancelled(b.id, "client", settled);
  const msg = b.payment_status === "authorized"
    ? "Réservation annulée : le montant bloqué sur votre carte est libéré."
    : settled > 0 ? `Réservation annulée : ${euros(settled)} vous sont remboursés (sous 5 à 10 jours).` : "Réservation annulée.";
  redirect(`/compte?ok=${encodeURIComponent(msg)}`);
}

/** Le propriétaire répond à une demande, ou clôture une location terminée. */
export async function respondToBooking(formData: FormData) {
  const user = await requireUser("/proprietaire");
  const decision = String(formData.get("decision"));
  const b = get<Booking & { owner_id: number }>(
    "SELECT b.*, c.owner_id FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?",
    Number(formData.get("bookingId")),
  );
  if (!b || b.owner_id !== user.id) redirect("/proprietaire");

  const transitions: Record<string, { from: string; to: string; msg: string }> = {
    accept: { from: "pending", to: "accepted", msg: "Réservation acceptée." },
    decline: { from: "pending", to: "declined", msg: "Réservation refusée." },
    complete: { from: "accepted", to: "completed", msg: "Location marquée comme terminée." },
  };
  const t = transitions[decision];
  if (!t || b.status !== t.from) redirect("/proprietaire");
  if (decision === "complete" && b.end_date > todayIso())
    redirect(`/proprietaire?erreur=${encodeURIComponent("La location n'est pas encore terminée.")}#demandes`);

  if (decision === "accept") {
    const error = await capturePayment(b.id);
    if (error) redirect(`/proprietaire?erreur=${encodeURIComponent(error)}#demandes`);
  }
  if (decision === "decline") await releasePayment(b.id);
  run("UPDATE bookings SET status = ? WHERE id = ?", t.to, b.id);
  if (decision === "complete") await bookingCompleted(b.id);
  else await bookingAnswered(b.id);
  redirect(`/proprietaire?ok=${encodeURIComponent(t.msg)}#demandes`);
}
