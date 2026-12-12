import "server-only";
import { get, run } from "./db";
import { maskContactDetails } from "./moderation";
import { newMessage } from "./notifications";

/** Conversation (unique) entre le locataire et le propriétaire d'une voiture ; la crée au besoin. */
export function conversationFor(carId: number, clientId: number, ownerId: number): number {
  run("INSERT OR IGNORE INTO conversations (car_id, client_id, owner_id) VALUES (?, ?, ?)", carId, clientId, ownerId);
  return get<{ id: number }>("SELECT id FROM conversations WHERE car_id = ? AND client_id = ?", carId, clientId)!.id;
}

/** Conversation liée à une réservation (locataire ↔ propriétaire de la voiture). */
export function conversationForBooking(bookingId: number): number | null {
  const b = get<{ car_id: number; renter_id: number; owner_id: number }>(
    "SELECT b.car_id, b.renter_id, c.owner_id FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?", bookingId);
  return b ? conversationFor(b.car_id, b.renter_id, b.owner_id) : null;
}

/** Ajoute un message, prévient le destinataire par email. */
export async function postMessage(conversationId: number, senderId: number, raw: string) {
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
