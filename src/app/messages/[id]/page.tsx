import Link from "next/link";
import { notFound } from "next/navigation";
import { replyMessage } from "@/app/actions/messages";
import AutoRefresh from "@/components/AutoRefresh";
import { requireUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { dateFr } from "@/lib/format";

export const metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: PageProps<"/messages/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/messages/${id}`);
  const conv = get<{ id: number; car_id: number; client_id: number; owner_id: number; brand: string; model: string;
    client_name: string; owner_name: string }>(
    `SELECT cv.*, c.brand, c.model, cl.name AS client_name, o.name AS owner_name
     FROM conversations cv JOIN cars c ON c.id = cv.car_id
     JOIN users cl ON cl.id = cv.client_id JOIN users o ON o.id = cv.owner_id WHERE cv.id = ?`,
    Number(id),
  );
  if (!conv || (conv.client_id !== user.id && conv.owner_id !== user.id)) notFound();

  // Marque comme lus les messages reçus.
  run("UPDATE messages SET read_at = datetime('now') WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL", conv.id, user.id);
  const msgs = all<{ id: number; sender_id: number; body: string; created_at: string }>(
    "SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = ? ORDER BY id", conv.id);
  const other = conv.client_id === user.id ? conv.owner_name : conv.client_name;
  // Réservation en cours entre ces deux personnes pour cette voiture (pour le rendez-vous).
  const booking = get<{ id: number; start_date: string; end_date: string; pickup_place: string | null; pickup_time: string | null;
    meeting_confirmed: number }>(
    `SELECT id, start_date, end_date, pickup_place, pickup_time, meeting_confirmed FROM bookings
     WHERE car_id = ? AND renter_id = ? AND status IN ('pending','accepted') ORDER BY start_date LIMIT 1`,
    conv.car_id, conv.client_id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/messages" className="text-sm text-slate-500 hover:text-slate-800">← Tous les messages</Link>
      <h1 className="mt-2 text-2xl font-bold">{other}</h1>
      <p className="text-slate-500">
        À propos de la <Link href={`/voitures/${conv.car_id}`} className="font-semibold text-brand-600">{conv.brand} {conv.model}</Link>
      </p>

      {booking && (
        <Link href={`/reservations/${booking.id}#rendez-vous`}
          className="card mt-4 flex flex-wrap items-center justify-between gap-2 p-4 text-sm hover:bg-slate-50">
          <span>
            📅 Location du {dateFr(booking.start_date)} au {dateFr(booking.end_date)}
            {booking.pickup_place
              ? <> · 📍 {booking.pickup_place} à {booking.pickup_time} {booking.meeting_confirmed ? "(confirmé)" : "(à confirmer)"}</>
              : " · rendez-vous pas encore fixé"}
          </span>
          <span className="font-semibold text-brand-600">{booking.pickup_place ? "Voir le rendez-vous →" : "Fixer le rendez-vous →"}</span>
        </Link>
      )}

      <AutoRefresh seconds={10} />
      <div className="card mt-6 space-y-3 p-4">
        {msgs.map((m) => {
          const mine = m.sender_id === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${mine ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-800"}`}>
                <p className="whitespace-pre-line">{m.body}</p>
                <p className={`mt-1 text-[11px] ${mine ? "text-brand-100" : "text-slate-400"}`}>
                  {new Date(m.created_at + "Z").toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              </div>
            </div>
          );
        })}
        <div id="fin" />
      </div>

      <form action={replyMessage} className="mt-4 flex gap-2">
        <input type="hidden" name="conversationId" value={conv.id} />
        <textarea name="body" required maxLength={2000} placeholder="Votre message…" className="input min-h-12 flex-1" />
        <button className="btn self-end">Envoyer</button>
      </form>
      <p className="mt-2 text-xs text-slate-400">
        Pour votre sécurité, les numéros et emails sont masqués tant que la réservation n&apos;est pas confirmée. Réservez et payez toujours via la plateforme.
      </p>
    </div>
  );
}
