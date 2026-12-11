import Link from "next/link";
import { notFound } from "next/navigation";
import { decideDispute, postDisputeMessage } from "@/app/actions/disputes";
import CarImage from "@/components/CarImage";
import { Alert, DisputeBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { DISPUTE_STATUS_LABEL } from "@/lib/disputes";
import { dateFr, euros } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";

export const metadata = { title: "Litige" };

export default async function DisputePage({ params, searchParams }: PageProps<"/litiges/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/litiges/${id}`);
  const d = get<{ id: number; reason: string; status: string; resolution: string | null; refund_amount: number | null;
    created_at: string; booking_id: number; start_date: string; end_date: string; total: number; commission: number;
    renter_id: number; owner_id: number; brand: string; model: string; category: string; renter_name: string; owner_name: string }>(
    `SELECT d.*, b.start_date, b.end_date, b.total, b.commission, b.renter_id, c.owner_id, c.brand, c.model, c.category,
            r.name AS renter_name, o.name AS owner_name
     FROM disputes d JOIN bookings b ON b.id = d.booking_id JOIN cars c ON c.id = b.car_id
     JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id WHERE d.id = ?`,
    Number(id),
  );
  const isAdmin = user.role === "admin";
  if (!d || !(isAdmin || user.id === d.renter_id || user.id === d.owner_id)) notFound();

  const msgs = all<{ id: number; role: string; body: string; photo: string | null; created_at: string }>(
    "SELECT id, role, body, photo, created_at FROM dispute_messages WHERE dispute_id = ? ORDER BY id", d.id);
  const closed = ["resolved", "rejected"].includes(d.status);
  const who: Record<string, string> = {
    client: `${d.renter_name} (locataire)`,
    owner: `${d.owner_name} (propriétaire)`,
    admin: `Équipe ${SITE_NAME}`,
    auto: "Message automatique",
  };
  const style: Record<string, string> = {
    client: "bg-white border-slate-200",
    owner: "bg-white border-slate-200",
    admin: "bg-brand-50 border-brand-100",
    auto: "bg-amber-50 border-amber-100",
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href={isAdmin ? "/admin?onglet=litiges" : "/litiges"} className="text-sm text-slate-500 hover:text-slate-800">
        ← {isAdmin ? "Litiges (admin)" : "Mes litiges"}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Litige #{d.id} · {d.reason}</h1>
        <DisputeBadge status={d.status} />
      </div>
      <Alert message={sp.ok} tone="success" />
      <Alert message={sp.erreur} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="space-y-3">
            {msgs.map((m) => (
              <div key={m.id} className={`rounded-2xl border p-4 ${style[m.role] ?? "bg-white"}`}>
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{who[m.role] ?? m.role}</span>
                  <span>{new Date(m.created_at + "Z").toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
                </div>
                {m.body && <p className="whitespace-pre-line text-sm text-slate-800">{m.body}</p>}
                {m.photo && (
                  <a href={`/api/photos/${m.photo}`} target="_blank" className="mt-2 block h-48 w-72 overflow-hidden rounded-lg">
                    <CarImage photo={m.photo} category="" alt="Photo jointe au litige" />
                  </a>
                )}
              </div>
            ))}
            <div id="fin" />
          </div>

          {(!closed || isAdmin) && (
            <form action={postDisputeMessage} className="card mt-6 space-y-3 p-4">
              <input type="hidden" name="disputeId" value={d.id} />
              <label className="label" htmlFor="body">{isAdmin ? "Écrire aux deux parties" : "Ajouter un message ou des preuves"}</label>
              <textarea className="input min-h-24" id="body" name="body" maxLength={5000} />
              <input className="input" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
              <button className="btn">Envoyer</button>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card overflow-hidden">
            <div className="aspect-[16/9]"><CarImage category={d.category} alt="" /></div>
            <div className="space-y-1 p-4 text-sm">
              <div className="font-semibold">{d.brand} {d.model}</div>
              <div className="text-slate-500">du {dateFr(d.start_date)} au {dateFr(d.end_date)}</div>
              <div>Locataire : {d.renter_name}</div>
              <div>Propriétaire : {d.owner_name}</div>
              <div>Montant de la location : {euros(d.total)}</div>
              <Link href={`/reservations/${d.booking_id}`} className="mt-2 inline-block font-semibold text-brand-600">📷 Voir les états des lieux →</Link>
            </div>
          </div>

          {closed && (
            <div className="card p-4 text-sm">
              <h2 className="font-semibold">Décision</h2>
              <p className="mt-1 whitespace-pre-line text-slate-700">{d.resolution}</p>
              {d.refund_amount ? <p className="mt-2 font-semibold">Remboursement : {euros(d.refund_amount)}</p> : null}
            </div>
          )}

          {isAdmin && (
            <form action={decideDispute} className="card space-y-3 p-4">
              <h2 className="font-semibold">Décision (admin)</h2>
              <input type="hidden" name="disputeId" value={d.id} />
              <div>
                <label className="label" htmlFor="status">Statut</label>
                <select className="input" id="status" name="status" defaultValue={d.status}>
                  {Object.entries(DISPUTE_STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="resolution">Explication envoyée aux parties</label>
                <textarea className="input min-h-24" id="resolution" name="resolution" defaultValue={d.resolution ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="refund">Remboursement au locataire (€)</label>
                <input className="input" id="refund" name="refund" type="number" min={0} max={d.total / 100} step="0.01"
                  defaultValue={d.refund_amount ? d.refund_amount / 100 : ""} />
                <p className="mt-1 text-xs text-slate-500">Enregistré seulement : le remboursement réel se fera avec le paiement en ligne (étape 2).</p>
              </div>
              <button className="btn w-full">Enregistrer et prévenir</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
