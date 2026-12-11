import Link from "next/link";
import { PageTitle, TicketBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";

export const metadata = { title: "Mes demandes" };

export default async function MyTicketsPage() {
  const user = await requireUser("/aide/demandes");
  const tickets = all<{ id: number; subject: string; category: string; status: string; updated_at: string; access_token: string }>(
    "SELECT id, subject, category, status, updated_at, access_token FROM tickets WHERE user_id = ? ORDER BY updated_at DESC",
    user.id,
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/aide" className="text-sm text-slate-500 hover:text-slate-800">← Centre d&apos;aide</Link>
      <PageTitle title="Mes demandes au support" />
      {tickets.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">Aucune demande pour l&apos;instant.</div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {tickets.map((t) => (
            <Link key={t.id} href={`/aide/demandes/${t.id}?t=${t.access_token}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
              <div>
                <div className="font-semibold">#{t.id} · {t.subject}</div>
                <div className="text-sm text-slate-500">{t.category}</div>
              </div>
              <TicketBadge status={t.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

