import Link from "next/link";
import { adminCancelBooking, moderateCar, setCommission, toggleSuspend } from "@/app/actions/admin";
import CarImage from "@/components/CarImage";
import { Alert, PageTitle, Stat, StatusBadge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { all, get, getCommissionRate } from "@/lib/db";
import { dateFr, euros } from "@/lib/format";

export const metadata = { title: "Administration" };

const TABS = [
  ["apercu", "Aperçu"],
  ["annonces", "Annonces"],
  ["reservations", "Réservations"],
  ["utilisateurs", "Utilisateurs"],
  ["commissions", "Commissions"],
] as const;

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = typeof sp.onglet === "string" && TABS.some(([k]) => k === sp.onglet) ? sp.onglet : "apercu";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageTitle title="Administration" subtitle="Pilotez la plateforme." />
      <nav className="mb-6 flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin?onglet=${k}`}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === k ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}>
            {label}
          </Link>
        ))}
      </nav>
      <Alert message={sp.ok} tone="success" />
      <Alert message={sp.erreur} />
      {tab === "apercu" && <Overview />}
      {tab === "annonces" && <Listings />}
      {tab === "reservations" && <Bookings />}
      {tab === "utilisateurs" && <Users />}
      {tab === "commissions" && <Commissions />}
    </div>
  );
}

function Overview() {
  const n = (sql: string) => get<{ n: number }>(sql)!.n;
  const money = get<{ volume: number; commission: number }>(
    "SELECT COALESCE(SUM(total),0) AS volume, COALESCE(SUM(commission),0) AS commission FROM bookings WHERE status IN ('accepted','completed')",
  )!;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Utilisateurs" value={n("SELECT COUNT(*) AS n FROM users")} />
      <Stat label="Voitures en ligne" value={n("SELECT COUNT(*) AS n FROM cars WHERE status='approved'")} />
      <Stat label="Annonces à valider" value={n("SELECT COUNT(*) AS n FROM cars WHERE status='pending'")} />
      <Stat label="Réservations en attente" value={n("SELECT COUNT(*) AS n FROM bookings WHERE status='pending'")} />
      <Stat label="Volume des locations confirmées" value={euros(money.volume)} />
      <Stat label="Commissions de la plateforme" value={euros(money.commission)} />
    </div>
  );
}

function Listings() {
  const cars = all<{ id: number; brand: string; model: string; year: number; city: string; category: string;
    price_per_day: number; status: string; owner_name: string; photo: string | null }>(
    `SELECT c.id, c.brand, c.model, c.year, c.city, c.category, c.price_per_day, c.status, u.name AS owner_name,
       (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.id LIMIT 1) AS photo
     FROM cars c JOIN users u ON u.id = c.owner_id
     ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END, c.id DESC`,
  );
  return (
    <div className="space-y-3">
      {cars.map((c) => (
        <div key={c.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg"><CarImage photo={c.photo} category={c.category} alt="" /></div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/voitures/${c.id}`} className="font-semibold hover:underline">{c.brand} {c.model} ({c.year})</Link>
              <StatusBadge status={c.status} kind="car" />
            </div>
            <p className="text-sm text-slate-500">{c.city} · {c.category} · {euros(c.price_per_day)}/jour · par {c.owner_name}</p>
          </div>
          <div className="flex gap-2">
            {c.status !== "approved" && <Moderate id={c.id} decision="approve" label="Valider" cls="btn-success" />}
            {c.status !== "rejected" && <Moderate id={c.id} decision="reject" label="Refuser" cls="btn-danger" />}
          </div>
        </div>
      ))}
    </div>
  );
}

function Moderate({ id, decision, label, cls }: { id: number; decision: string; label: string; cls: string }) {
  return (
    <form action={moderateCar}>
      <input type="hidden" name="carId" value={id} />
      <input type="hidden" name="decision" value={decision} />
      <button className={cls}>{label}</button>
    </form>
  );
}

function Bookings() {
  const rows = all<{ id: number; start_date: string; end_date: string; total: number; commission: number;
    status: string; brand: string; model: string; renter: string; owner: string }>(
    `SELECT b.id, b.start_date, b.end_date, b.total, b.commission, b.status, c.brand, c.model,
            r.name AS renter, o.name AS owner
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     ORDER BY b.id DESC`,
  );
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="p-3 font-medium">#</th><th className="p-3 font-medium">Voiture</th>
            <th className="p-3 font-medium">Locataire → Propriétaire</th><th className="p-3 font-medium">Dates</th>
            <th className="p-3 font-medium">Total</th><th className="p-3 font-medium">Commission</th>
            <th className="p-3 font-medium">Statut</th><th className="p-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((b) => (
            <tr key={b.id}>
              <td className="p-3 text-slate-400">{b.id}</td>
              <td className="p-3 font-medium">{b.brand} {b.model}</td>
              <td className="p-3">{b.renter} → {b.owner}</td>
              <td className="p-3 whitespace-nowrap">{dateFr(b.start_date)} → {dateFr(b.end_date)}</td>
              <td className="p-3">{euros(b.total)}</td>
              <td className="p-3 font-semibold text-brand-700">{euros(b.commission)}</td>
              <td className="p-3"><StatusBadge status={b.status} kind="booking" /></td>
              <td className="p-3">
                {["pending", "accepted"].includes(b.status) && (
                  <form action={adminCancelBooking}>
                    <input type="hidden" name="bookingId" value={b.id} />
                    <button className="btn-danger">Annuler</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Users() {
  const users = all<{ id: number; name: string; email: string; role: string; city: string | null;
    suspended: number; created_at: string; cars: number; bookings: number }>(
    `SELECT u.*, (SELECT COUNT(*) FROM cars c WHERE c.owner_id = u.id) AS cars,
            (SELECT COUNT(*) FROM bookings b WHERE b.renter_id = u.id) AS bookings
     FROM users u ORDER BY u.id DESC`,
  );
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="p-3 font-medium">Nom</th><th className="p-3 font-medium">Email</th>
            <th className="p-3 font-medium">Ville</th><th className="p-3 font-medium">Voitures</th>
            <th className="p-3 font-medium">Locations</th><th className="p-3 font-medium">Inscrit le</th><th className="p-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((u) => (
            <tr key={u.id} className={u.suspended ? "bg-red-50/50" : ""}>
              <td className="p-3 font-medium">
                {u.name} {u.role === "admin" && <span className="ml-1 rounded bg-brand-100 px-1.5 text-xs text-brand-700">admin</span>}
                {u.suspended ? <span className="ml-1 rounded bg-red-100 px-1.5 text-xs text-red-700">suspendu</span> : null}
              </td>
              <td className="p-3">{u.email}</td>
              <td className="p-3">{u.city ?? "—"}</td>
              <td className="p-3">{u.cars}</td>
              <td className="p-3">{u.bookings}</td>
              <td className="p-3">{dateFr(u.created_at.slice(0, 10))}</td>
              <td className="p-3">
                {u.role !== "admin" && (
                  <form action={toggleSuspend}>
                    <input type="hidden" name="userId" value={u.id} />
                    <button className={u.suspended ? "btn-secondary" : "btn-danger"}>{u.suspended ? "Réactiver" : "Suspendre"}</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Commissions() {
  const pct = Math.round(getCommissionRate() * 1000) / 10;
  const ex = { total: 15000, commission: Math.round(15000 * pct / 100) };
  return (
    <div className="card max-w-xl p-6">
      <h2 className="text-lg font-semibold">Taux de commission</h2>
      <p className="mt-1 text-sm text-slate-500">
        Prélevé sur le montant payé par le client. Le changement s&apos;applique aux nouvelles réservations uniquement.
      </p>
      <form action={setCommission} className="mt-4 flex items-end gap-3">
        <div>
          <label className="label" htmlFor="rate">Commission (%)</label>
          <input className="input w-32" id="rate" name="rate" type="number" min={0} max={50} step="0.5" defaultValue={pct} />
        </div>
        <button className="btn">Enregistrer</button>
      </form>
      <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        Exemple : location de 50 € × 3 jours = {euros(ex.total)} → commission {euros(ex.commission)}, le propriétaire reçoit {euros(ex.total - ex.commission)}.
      </p>
    </div>
  );
}
