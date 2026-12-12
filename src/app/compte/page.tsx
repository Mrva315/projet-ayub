import Link from "next/link";
import { abandonPayment, cancelBooking, resumePayment } from "@/app/actions/bookings";
import CarImage from "@/components/CarImage";
import { Alert, PageTitle, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { canOpenDispute } from "@/lib/disputes";
import { PAYMENT_STATUS_LABEL, dateFr, euros, todayIso } from "@/lib/format";
import { renterCancellationRefund } from "@/lib/payments";

export const metadata = { title: "Mes réservations" };

type Row = {
  id: number; car_id: number; start_date: string; end_date: string; days: number;
  total: number; status: string; brand: string; model: string; city: string;
  category: string; owner_name: string; photo: string | null; reviewed: number;
  payment_status: string; refunded_amount: number;
};

export default async function AccountPage({ searchParams }: PageProps<"/compte">) {
  const user = await requireUser("/compte");
  const sp = await searchParams;
  const rows = all<Row>(
    `SELECT b.id, b.car_id, b.start_date, b.end_date, b.days, b.total, b.status, b.payment_status, b.refunded_amount,
            c.brand, c.model, c.city, c.category, u.name AS owner_name,
            (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.id LIMIT 1) AS photo,
            EXISTS (SELECT 1 FROM reviews rv WHERE rv.booking_id = b.id AND rv.author_id = b.renter_id) AS reviewed
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users u ON u.id = c.owner_id
     WHERE b.renter_id = ? AND b.status != 'abandoned' ORDER BY b.start_date DESC`,
    user.id,
  );
  const today = todayIso();
  const upcoming = rows.filter((r) => r.end_date >= today && ["awaiting_payment", "pending", "accepted"].includes(r.status));
  const past = rows.filter((r) => !upcoming.includes(r));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageTitle title={`Bonjour ${user.name}`} subtitle="Retrouvez ici toutes vos réservations." />
      <p className="-mt-3 mb-6 flex gap-4 text-sm">
        <Link href="/litiges" className="font-semibold text-brand-600">Mes litiges</Link>
        <Link href="/aide/demandes" className="font-semibold text-brand-600">Mes demandes au support</Link>
      </p>
      <Alert message={sp.ok} tone="success" />
      <Alert message={sp.erreur} />
      {user.identity_status !== "verified" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm">
          <span>🪪 Vérifiez votre permis de conduire une fois pour toutes : c&apos;est obligatoire pour louer.</span>
          <Link href="/compte/verification" className="btn">Vérifier mon permis</Link>
        </div>
      )}

      <h2 className="mb-3 text-lg font-semibold">À venir</h2>
      {upcoming.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">
          Aucune réservation à venir. <Link href="/recherche" className="font-semibold text-brand-600">Trouver une voiture →</Link>
        </div>
      ) : (
        <div className="space-y-3">{upcoming.map((r) => <BookingRow key={r.id} r={r} canCancel={r.start_date > today} />)}</div>
      )}

      {past.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 text-lg font-semibold">Historique</h2>
          <div className="space-y-3">{past.map((r) => <BookingRow key={r.id} r={r} canCancel={false} />)}</div>
        </>
      )}
    </div>
  );
}

function BookingRow({ r, canCancel }: { r: Row; canCancel: boolean }) {
  return (
    <div className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
      <Link href={`/voitures/${r.car_id}`} className="h-20 w-32 shrink-0 overflow-hidden rounded-lg">
        <CarImage photo={r.photo} category={r.category} alt="" />
      </Link>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{r.brand} {r.model}</span>
          <StatusBadge status={r.status} kind="booking" />
        </div>
        <p className="text-sm text-slate-500">
          {r.city} · du {dateFr(r.start_date)} au {dateFr(r.end_date)} ({r.days} j) · chez {r.owner_name}
        </p>
        {r.payment_status !== "none" && (
          <p className="text-xs text-slate-500">
            💳 {PAYMENT_STATUS_LABEL[r.payment_status]}
            {r.refunded_amount > 0 && ` · ${euros(r.refunded_amount)} remboursés`}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="font-bold">{euros(r.total)}</span>
        {r.status === "completed" && !r.reviewed && (
          <Link href={`/reservations/${r.id}#avis`} className="btn">⭐ Laisser un avis</Link>
        )}
        {["pending", "accepted"].includes(r.status) && (
          <Link href={`/reservations/${r.id}#rendez-vous`} className="btn-secondary whitespace-nowrap">📍 Rendez-vous</Link>
        )}
        {["accepted", "completed"].includes(r.status) && (
          <Link href={`/reservations/${r.id}`} className="btn-secondary">Détails</Link>
        )}
        {canOpenDispute(r) && (
          <Link href={`/litiges/nouveau?reservation=${r.id}`} className="btn-secondary">Signaler un problème</Link>
        )}
        {r.status === "awaiting_payment" && (
          <>
            <form action={resumePayment}>
              <input type="hidden" name="bookingId" value={r.id} />
              <button className="btn">Finaliser le paiement</button>
            </form>
            <form action={abandonPayment}>
              <input type="hidden" name="bookingId" value={r.id} />
              <button className="btn-secondary">Abandonner</button>
            </form>
          </>
        )}
        {canCancel && r.status !== "awaiting_payment" && (
          <form action={cancelBooking} className="text-right">
            <input type="hidden" name="bookingId" value={r.id} />
            <button className="btn-danger">Annuler</button>
            {r.status === "accepted" && (
              <span className="mt-1 block text-xs text-slate-500">
                Remboursé : {euros(renterCancellationRefund(r))}
                {renterCancellationRefund(r) < r.total && " (annulation tardive)"}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
