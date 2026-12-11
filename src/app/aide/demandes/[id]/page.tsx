import Link from "next/link";
import { notFound } from "next/navigation";
import { replyTicket } from "@/app/actions/support";
import { TicketBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { SITE_NAME } from "@/lib/site";

export const metadata = { title: "Demande au support" };

export default async function TicketPage({ params, searchParams }: PageProps<"/aide/demandes/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  const user = await getCurrentUser();
  const t = get<{ id: number; user_id: number | null; name: string; email: string; category: string; subject: string;
    status: string; access_token: string; created_at: string }>("SELECT * FROM tickets WHERE id = ?", Number(id));
  const isAdmin = user?.role === "admin";
  if (!t || !(isAdmin || (user && t.user_id === user.id) || token === t.access_token)) notFound();
  const msgs = all<{ id: number; author: string; body: string; created_at: string }>(
    "SELECT id, author, body, created_at FROM ticket_messages WHERE ticket_id = ? ORDER BY id", t.id);

  const who = (a: string) => (a === "user" ? t.name : a === "admin" ? `Équipe ${SITE_NAME}` : "Réponse automatique");
  const style = (a: string) =>
    a === "user" ? "bg-white border-slate-200" : a === "admin" ? "bg-brand-50 border-brand-100" : "bg-amber-50 border-amber-100";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={isAdmin ? "/admin?onglet=support" : "/aide"} className="text-sm text-slate-500 hover:text-slate-800">
        ← {isAdmin ? "Support (admin)" : "Centre d'aide"}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">#{t.id} · {t.subject}</h1>
        <TicketBadge status={t.status} />
      </div>
      <p className="text-sm text-slate-500">{t.category}{isAdmin && <> · {t.name} ({t.email})</>}</p>

      <div className="mt-6 space-y-3">
        {msgs.map((m) => (
          <div key={m.id} className={`rounded-2xl border p-4 ${style(m.author)}`}>
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{who(m.author)}</span>
              <span>{new Date(m.created_at + "Z").toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
            </div>
            <p className="whitespace-pre-line text-sm text-slate-800">{m.body}</p>
          </div>
        ))}
        <div id="fin" />
      </div>

      <form action={replyTicket} className="card mt-6 space-y-3 p-4">
        <input type="hidden" name="ticketId" value={t.id} />
        <input type="hidden" name="t" value={token} />
        <label className="label" htmlFor="body">{isAdmin ? "Répondre au client (envoyé par email)" : "Ajouter un message"}</label>
        <textarea className="input min-h-24" id="body" name="body" maxLength={5000} />
        <div className="flex flex-wrap gap-2">
          <button className="btn">Envoyer</button>
          {t.status !== "closed" && (
            <button className="btn-secondary" name="close" value="1">
              {isAdmin ? "Envoyer et clôturer" : "Ma question est résolue"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
