"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { maskContactDetails } from "@/lib/moderation";
import { newMessage } from "@/lib/notifications";

const MAX_LEN = 2000;

/** Un client écrit au propriétaire depuis la fiche d'une voiture. */
export async function contactOwner(formData: FormData) {
  const carId = Number(formData.get("carId"));
  const user = await requireUser(`/voitures/${carId}`);
  const body = String(formData.get("body") ?? "").trim().slice(0, MAX_LEN);
  const car = get<{ id: number; owner_id: number; status: string }>("SELECT id, owner_id, status FROM cars WHERE id = ?", carId);
  if (!car || car.status !== "approved" || car.owner_id === user.id) redirect(`/voitures/${carId}`);
  if (!body) redirect(`/voitures/${carId}?erreur=${encodeURIComponent("Écrivez votre message.")}#contact`);

  run("INSERT OR IGNORE INTO conversations (car_id, client_id, owner_id) VALUES (?, ?, ?)", car.id, user.id, car.owner_id);
  const conv = get<{ id: number }>("SELECT id FROM conversations WHERE car_id = ? AND client_id = ?", car.id, user.id)!;
  await postMessage(conv.id, user.id, body);
  redirect(`/messages/${conv.id}`);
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

async function postMessage(conversationId: number, senderId: number, raw: string) {
  const conv = get<{ client_id: number; owner_id: number; car_id: number }>(
    "SELECT client_id, owner_id, car_id FROM conversations WHERE id = ?", conversationId)!;
  // Tant qu'aucune réservation n'est confirmée, les coordonnées sont masquées
  // pour que la location (et la commission) passe par la plateforme.
  const confirmed = get(
    "SELECT 1 FROM bookings WHERE car_id = ? AND renter_id = ? AND status IN ('accepted','completed')",
    conv.car_id, conv.client_id,
  );
  const body = confirmed ? raw : maskContactDetails(raw);
  run("INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)", conversationId, senderId, body);
  run("UPDATE conversations SET updated_at = datetime('now') WHERE id = ?", conversationId);
  await newMessage(conversationId, senderId, body);
}
