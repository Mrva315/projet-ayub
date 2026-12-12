"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { conversationForBooking, postMessage } from "@/lib/conversations";
import { get, run, type Booking } from "@/lib/db";
import { MEETING_STATUSES, meetingSummary } from "@/lib/meeting";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

async function loadForMeeting(formData: FormData) {
  const id = Number(formData.get("bookingId"));
  const user = await requireUser(`/reservations/${id}`);
  const b = get<Booking & { owner_id: number }>(
    "SELECT b.*, c.owner_id FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?", id);
  if (!b || (b.renter_id !== user.id && b.owner_id !== user.id)) redirect("/compte");
  const page = `/reservations/${b.id}`;
  const back = (key: "ok" | "erreur", msg: string): never => redirect(`${page}?${key}=${encodeURIComponent(msg)}#rendez-vous`);
  if (!MEETING_STATUSES.includes(b.status)) back("erreur", "Le rendez-vous ne peut plus être modifié pour cette réservation.");
  return { user, b, back };
}

/** Le locataire ou le propriétaire propose (ou modifie) le lieu et l'heure de remise et de retour des clés. */
export async function proposeMeeting(formData: FormData) {
  const { user, b, back } = await loadForMeeting(formData);
  const s = (k: string) => String(formData.get(k) ?? "").trim().slice(0, 200);
  const pickupPlace = s("pickupPlace");
  const pickupTime = s("pickupTime");
  const returnPlace = s("returnPlace") || pickupPlace;
  const returnTime = s("returnTime");
  if (pickupPlace.length < 3) back("erreur", "Indiquez le lieu de rendez-vous pour le retrait.");
  if (!TIME.test(pickupTime) || !TIME.test(returnTime)) back("erreur", "Indiquez une heure de retrait et une heure de retour.");

  const unchanged = b.pickup_place === pickupPlace && b.pickup_time === pickupTime
    && b.return_place === returnPlace && b.return_time === returnTime;
  if (unchanged) back("ok", "Rendez-vous inchangé.");

  run(`UPDATE bookings SET pickup_place = ?, pickup_time = ?, return_place = ?, return_time = ?,
         meeting_set_by = ?, meeting_confirmed = 0 WHERE id = ?`,
    pickupPlace, pickupTime, returnPlace, returnTime, user.id, b.id);

  const summary = meetingSummary({ ...b, pickup_place: pickupPlace, pickup_time: pickupTime, return_place: returnPlace, return_time: returnTime });
  const conv = conversationForBooking(b.id);
  if (conv) await postMessage(conv, user.id,
    `📍 ${b.pickup_place ? "Nouveau rendez-vous proposé" : "Rendez-vous proposé"}\n${summary}\n\nSi ça vous va, confirmez-le sur la page de la réservation.`);
  back("ok", "Rendez-vous proposé : l'autre personne est prévenue et doit le confirmer.");
}

/** L'autre personne accepte le rendez-vous proposé. */
export async function confirmMeeting(formData: FormData) {
  const { user, b, back } = await loadForMeeting(formData);
  if (!b.pickup_place || b.meeting_confirmed) back("ok", "Rendez-vous déjà confirmé.");
  if (b.meeting_set_by === user.id) back("erreur", "C'est à l'autre personne de confirmer votre proposition.");
  run("UPDATE bookings SET meeting_confirmed = 1 WHERE id = ?", b.id);
  const conv = conversationForBooking(b.id);
  if (conv) await postMessage(conv, user.id, `✅ Rendez-vous confirmé\n${meetingSummary(b)}`);
  back("ok", "Rendez-vous confirmé. À bientôt !");
}
