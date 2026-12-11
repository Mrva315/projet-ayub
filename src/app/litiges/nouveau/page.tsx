import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { openDispute } from "@/app/actions/disputes";
import { Alert, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { DISPUTE_REASONS, DISPUTE_WINDOW_DAYS, canOpenDispute } from "@/lib/disputes";
import { dateFr } from "@/lib/format";

export const metadata = { title: "Signaler un problème" };

export default async function NewDisputePage({ searchParams }: PageProps<"/litiges/nouveau">) {
  const sp = await searchParams;
  const bookingId = Number(sp.reservation);
  const user = await requireUser(`/litiges/nouveau?reservation=${bookingId}`);
  const b = get<{ id: number; status: string; start_date: string; end_date: string; renter_id: number; owner_id: number;
    brand: string; model: string; renter_name: string; owner_name: string }>(
    `SELECT b.id, b.status, b.start_date, b.end_date, b.renter_id, c.owner_id, c.brand, c.model,
            r.name AS renter_name, o.name AS owner_name
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     WHERE b.id = ?`, bookingId);
  if (!b || (b.renter_id !== user.id && b.owner_id !== user.id)) notFound();
  const existing = get<{ id: number }>("SELECT id FROM disputes WHERE booking_id = ? AND status IN ('open','in_progress')", b.id);
  if (existing) redirect(`/litiges/${existing.id}`);
  const other = user.id === b.renter_id ? b.owner_name : b.renter_name;
  const back = user.id === b.renter_id ? "/compte" : "/proprietaire";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href={back} className="text-sm text-slate-500 hover:text-slate-800">← Retour</Link>
      <PageTitle title="Signaler un problème"
        subtitle={`${b.brand} ${b.model} · du ${dateFr(b.start_date)} au ${dateFr(b.end_date)} · avec ${other}`} />
      <Alert message={sp.erreur} />
      {!canOpenDispute(b) ? (
        <div className="card p-6 text-sm text-slate-600">
          Un litige peut être ouvert pendant la location et jusqu&apos;à {DISPUTE_WINDOW_DAYS} jours après sa fin.
          Pour toute autre question, <Link href="/aide#contact" className="font-semibold text-brand-600">contactez le support</Link>.
        </div>
      ) : (
        <form action={openDispute} className="card space-y-4 p-6">
          <input type="hidden" name="bookingId" value={b.id} />
          <div>
            <label className="label" htmlFor="reason">Motif</label>
            <select className="input" id="reason" name="reason">
              {DISPUTE_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="description">Que s&apos;est-il passé ?</label>
            <textarea className="input min-h-32" id="description" name="description" required minLength={20} maxLength={5000}
              placeholder="Décrivez les faits : quand, quoi, ce que vous avez constaté à l'état des lieux…" />
          </div>
          <div>
            <label className="label" htmlFor="photos">Photos (6 max) : état des lieux, dégâts, compteur…</label>
            <input className="input" id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
          </div>
          <button className="btn">Ouvrir le litige</button>
          <p className="text-xs text-slate-500">{other} et notre équipe seront prévenus par email. Une décision est rendue sous 72 h.</p>
        </form>
      )}
    </div>
  );
}
