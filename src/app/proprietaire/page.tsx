import Link from "next/link";
import { respondToBooking } from "@/app/actions/bookings";
import CarImage from "@/components/CarImage";
import { Alert, PageTitle, Stat, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { carsOfOwner } from "@/lib/cars";
import { all } from "@/lib/db";
import { canOpenDispute } from "@/lib/disputes";
import { dateFr, euros, todayIso } from "@/lib/format";

export const metadata = { title: "Mes voitures" };

type Req = {
  id: number; start_date: string; end_date: string; days: number; total: number;
  commission: number; owner_amount: number; status: string; brand: string; model: string;
  renter_name: string;
  renter_id: number;
  renter_verified: number;
};

export default async function OwnerPage({ searchParams }: PageProps<"/proprietaire">) {
  const user = await requireUser("/proprietaire");
  const sp = await searchParams;
  const cars = carsOfOwner(user.id);
  const bookings = all<Req>(
    `SELECT b.id, b.start_date, b.end_date, b.days, b.total, b.commission, b.owner_amount, b.status,
            c.brand, c.model, u.name AS renter_name, u.id AS renter_id, (u.identity_status = 'verified') AS renter_verified
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users u ON u.id = b.renter_id
     WHERE c.owner_id = ? AND b.status NOT IN ('awaiting_payment','abandoned') ORDER BY CASE b.status WHEN 'pending' THEN 0 ELSE 1 END, b.start_date DESC`,
    user.id,
  );
  const today = todayIso();
  const earned = bookings.filter((b) => b.status === "completed").reduce((s, b) => s + b.owner_amount, 0);
  const upcoming = bookings.filter((b) => b.status === "accepted").reduce((s, b) => s + b.owner_amount, 0);
  const pendingCount = bookings.filter((b) => b.status === "pending").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle title="Espace propriétaire" subtitle="Gérez vos voitures, vos demandes et vos revenus." />
        <div className="flex gap-3">
          <Link href="/proprietaire/versements" className="btn-secondary">💸 Versements</Link>
          <Link href="/litiges" className="btn-secondary">Litiges</Link>
          <Link href="/proprietaire/voitures/nouvelle" className="btn">+ Publier une voiture</Link>
        </div>
      </div>
      <Alert message={sp.ok} tone="success" />
      <Alert message={sp.erreur} />
      {cars.length > 0 && !user.payouts_ready && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm">
          <span>💳 Ajoutez votre compte bancaire pour recevoir automatiquement l&apos;argent de vos locations.</span>
          <Link href="/proprietaire/versements" className="btn">Ajouter mon compte</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Voitures" value={cars.length} />
        <Stat label="Demandes en attente" value={pendingCount} />
        <Stat label="Revenus à venir" value={euros(upcoming)} />
        <Stat label="Revenus encaissés" value={euros(earned)} />
      </div>

      <section id="demandes" className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Réservations</h2>
        {bookings.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">Aucune réservation pour l&apos;instant.</div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-3 font-medium">Voiture</th>
                  <th className="p-3 font-medium">Locataire</th>
                  <th className="p-3 font-medium">Dates</th>
                  <th className="p-3 font-medium">Payé par le client</th>
                  <th className="p-3 font-medium">Vous recevez</th>
                  <th className="p-3 font-medium">Statut</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-medium">{b.brand} {b.model}</td>
                    <td className="p-3">
                      <Link href={`/profil/${b.renter_id}`} className="hover:underline">{b.renter_name}</Link>
                      {b.renter_verified ? <div className="text-xs text-emerald-700">✅ Permis vérifié</div> : null}
                    </td>
                    <td className="p-3 whitespace-nowrap">{dateFr(b.start_date)} → {dateFr(b.end_date)} <span className="text-slate-400">({b.days} j)</span></td>
                    <td className="p-3">{euros(b.total)}</td>
                    <td className="p-3 font-semibold">{euros(b.owner_amount)} <span className="block text-xs font-normal text-slate-400">commission {euros(b.commission)}</span></td>
                    <td className="p-3"><StatusBadge status={b.status} kind="booking" /></td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        {b.status === "pending" && (
                          <>
                            <Decision id={b.id} decision="accept" label="Accepter" cls="btn-success" />
                            <Decision id={b.id} decision="decline" label="Refuser" cls="btn-danger" />
                          </>
                        )}
                        {["pending", "accepted"].includes(b.status) && (
                          <Link href={`/reservations/${b.id}#rendez-vous`} className="btn-secondary whitespace-nowrap">📍 Rendez-vous</Link>
                        )}
                        {["accepted", "completed"].includes(b.status) && (
                          <Link href={`/reservations/${b.id}`} className="btn-secondary whitespace-nowrap">📷 État des lieux</Link>
                        )}
                        {canOpenDispute(b) && (
                          <Link href={`/litiges/nouveau?reservation=${b.id}`} className="btn-secondary whitespace-nowrap">Signaler</Link>
                        )}
                        {b.status === "accepted" && b.end_date <= today && (
                          <Decision id={b.id} decision="complete" label="Terminer" cls="btn-secondary" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Mes voitures</h2>
        {cars.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">
            Vous n&apos;avez pas encore publié de voiture.{" "}
            <Link href="/proprietaire/voitures/nouvelle" className="font-semibold text-brand-600">Publier ma première voiture →</Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((c) => (
              <Link key={c.id} href={`/proprietaire/voitures/${c.id}`} className="card overflow-hidden transition hover:shadow-md">
                <div className="aspect-[16/9]"><CarImage photo={c.photo} category={c.category} alt="" /></div>
                <div className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{c.brand} {c.model}</span>
                    <StatusBadge status={c.status} kind="car" />
                  </div>
                  <p className="text-sm text-slate-500">{c.city} · {euros(c.price_per_day)}/jour · {c.bookings_count} réservation{c.bookings_count > 1 ? "s" : ""}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Decision({ id, decision, label, cls }: { id: number; decision: string; label: string; cls: string }) {
  return (
    <form action={respondToBooking}>
      <input type="hidden" name="bookingId" value={id} />
      <input type="hidden" name="decision" value={decision} />
      <button className={cls}>{label}</button>
    </form>
  );
}
