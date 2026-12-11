import Link from "next/link";
import { DisputeBadge, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";

export const metadata = { title: "Mes litiges" };

export default async function MyDisputesPage() {
  const user = await requireUser("/litiges");
  const rows = all<{ id: number; reason: string; status: string; brand: string; model: string }>(
    `SELECT d.id, d.reason, d.status, c.brand, c.model
     FROM disputes d JOIN bookings b ON b.id = d.booking_id JOIN cars c ON c.id = b.car_id
     WHERE b.renter_id = ? OR c.owner_id = ? ORDER BY d.updated_at DESC`,
    user.id, user.id,
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <PageTitle title="Mes litiges" subtitle="Les problèmes signalés sur vos locations et vos voitures." />
      {rows.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">
          Aucun litige. Pour signaler un problème, utilisez le bouton « Signaler un problème » sur la réservation concernée.
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {rows.map((d) => (
            <Link key={d.id} href={`/litiges/${d.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
              <div>
                <div className="font-semibold">#{d.id} · {d.reason}</div>
                <div className="text-sm text-slate-500">{d.brand} {d.model}</div>
              </div>
              <DisputeBadge status={d.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
