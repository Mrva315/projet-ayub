"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCar, isCarAvailable } from "@/lib/cars";
import { get, getCommissionRate, run, type Booking } from "@/lib/db";
import { computePrice, countDays, isIsoDate, todayIso } from "@/lib/format";
import { bookingAnswered, bookingCancelled, bookingCompleted, bookingRequested } from "@/lib/notifications";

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

  const rate = getCommissionRate();
  const { total, commission, ownerAmount } = computePrice(car.price_per_day, days, rate);
  const inserted = run(
    `INSERT INTO bookings (car_id, renter_id, start_date, end_date, days, price_per_day, total, commission_rate, commission, owner_amount)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
  await bookingRequested(Number(inserted.lastInsertRowid));
  redirect(`/compte?ok=${encodeURIComponent("Demande de réservation envoyée ! Le propriétaire va vous répondre.")}`);
}

/** Le locataire annule sa réservation (avant la date de retrait). */
export async function cancelBooking(formData: FormData) {
  const user = await requireUser("/compte");
  const b = get<Booking>("SELECT * FROM bookings WHERE id = ?", Number(formData.get("bookingId")));
  if (!b || b.renter_id !== user.id) redirect("/compte");
  if (!["pending", "accepted"].includes(b.status) || b.start_date <= todayIso())
    redirect(`/compte?erreur=${encodeURIComponent("Cette réservation ne peut plus être annulée.")}`);
  run("UPDATE bookings SET status = 'cancelled' WHERE id = ?", b.id);
  await bookingCancelled(b.id, "client");
  redirect(`/compte?ok=${encodeURIComponent("Réservation annulée.")}`);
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

  run("UPDATE bookings SET status = ? WHERE id = ?", t.to, b.id);
  if (decision === "complete") await bookingCompleted(b.id);
  else await bookingAnswered(b.id);
  redirect(`/proprietaire?ok=${encodeURIComponent(t.msg)}#demandes`);
}
