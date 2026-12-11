import Link from "next/link";
import CarImage from "@/components/CarImage";
import { PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser("/messages");
  const convs = all<{ id: number; brand: string; model: string; category: string; photo: string | null;
    other_name: string; last_body: string | null; last_at: string; unread: number; i_am_owner: number }>(
    `SELECT cv.id, c.brand, c.model, c.category,
       (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.id LIMIT 1) AS photo,
       CASE WHEN cv.owner_id = ? THEN cl.name ELSE o.name END AS other_name,
       (SELECT body FROM messages m WHERE m.conversation_id = cv.id ORDER BY m.id DESC LIMIT 1) AS last_body,
       cv.updated_at AS last_at,
       (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = cv.id AND m.read_at IS NULL AND m.sender_id != ?) AS unread,
       cv.owner_id = ? AS i_am_owner
     FROM conversations cv JOIN cars c ON c.id = cv.car_id
     JOIN users cl ON cl.id = cv.client_id JOIN users o ON o.id = cv.owner_id
     WHERE cv.client_id = ? OR cv.owner_id = ?
     ORDER BY cv.updated_at DESC`,
    user.id, user.id, user.id, user.id, user.id,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageTitle title="Messages" subtitle="Vos échanges avec les propriétaires et les locataires." />
      {convs.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">
          Aucun message. Vous pouvez écrire à un propriétaire depuis la fiche d&apos;une voiture.
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {convs.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-4 p-4 hover:bg-slate-50">
              <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg"><CarImage photo={c.photo} category={c.category} alt="" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={c.unread ? "font-bold" : "font-semibold"}>{c.other_name}</span>
                  <span className="text-sm text-slate-400">· {c.brand} {c.model} {c.i_am_owner ? "(votre voiture)" : ""}</span>
                </div>
                <p className="truncate text-sm text-slate-500">{c.last_body}</p>
              </div>
              {c.unread > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">{c.unread}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
