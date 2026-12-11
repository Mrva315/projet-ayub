import "server-only";
import { get } from "./db";

/** Nombre de messages non lus pour un utilisateur. */
export function unreadCount(userId: number): number {
  return get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM messages m JOIN conversations c ON c.id = m.conversation_id
     WHERE m.read_at IS NULL AND m.sender_id != ? AND (c.client_id = ? OR c.owner_id = ?)`,
    userId, userId, userId,
  )!.n;
}
