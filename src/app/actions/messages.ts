"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { conversationFor, conversationForBooking, postMessage } from "@/lib/conversations";
import { get } from "@/lib/db";

const MAX_LEN = 2000;

/** Un client écrit au propriétaire depuis la fiche d'une voiture. */
export async function contactOwner(formData: FormData) {
  const carId = Number(formData.get("carId"));
  const user = await requireUser(`/voitures/${carId}`);
  const body = String(formData.get("body") ?? "").trim().slice(0, MAX_LEN);
  const car = get<{ id: number; owner_id: number; status: string }>("SELECT id, owner_id, status FROM cars WHERE id = ?", carId);
  if (!car || car.status !== "approved" || car.owner_id === user.id) redirect(`/voitures/${carId}`);
  if (!body) redirect(`/voitures/${carId}?erreur=${encodeURIComponent("Écrivez votre message.")}#contact`);

  const convId = conversationFor(car.id, user.id, car.owner_id);
  await postMessage(convId, user.id, body);
  redirect(`/messages/${convId}`);
}

/** Ouvre la discussion entre le locataire et le propriétaire d'une réservation (les deux peuvent l'ouvrir). */
export async function openBookingChat(formData: FormData) {
  const bookingId = Number(formData.get("bookingId"));
  const user = await requireUser(`/reservations/${bookingId}`);
  const b = get<{ renter_id: number; owner_id: number }>(
    "SELECT b.renter_id, c.owner_id FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?", bookingId);
  if (!b || (b.renter_id !== user.id && b.owner_id !== user.id)) redirect("/messages");
  redirect(`/messages/${conversationForBooking(bookingId)}#fin`);
}

/** Répondre dans une conversation existante. */
export async function replyMessage(formData: FormData) {
  const id = Number(formData.get("conversationId"));
  const user = await requireUser(`/messages/${id}`);
  const conv = get<{ id: number; client_id: number; owner_id: number }>("SELECT id, client_id, owner_id FROM conversations WHERE id = ?", id);
  if (!conv || (conv.client_id !== user.id && conv.owner_id !== user.id)) redirect("/messages");
  const body = String(formData.get("body") ?? "").trim().slice(0, MAX_LEN);
  if (body) await postMessage(conv.id, user.id, body);
  refresh();
}
