import Link from "next/link";
import { adminCancelBooking, moderateCar, runJobsNow, setCommission, toggleSuspend } from "@/app/actions/admin";
import CarImage from "@/components/CarImage";
import { Alert, DisputeBadge, PageTitle, Stat, StatusBadge, TicketBadge } from "@/components/ui";
import { AUTOMATIONS } from "@/lib/jobs";
import { toggleReviewHidden } from "@/app/actions/reviews";
import { adminIdentityAction } from "@/app/actions/identity";
import { IDENTITY_STATUS_LABEL } from "@/lib/identity";
import { Stars } from "@/components/Stars";
import { PAYMENT_STATUS_LABEL, PAYOUT_STATUS_LABEL } from "@/lib/format";
import { paymentMode, payoutAmount } from "@/lib/payments";
import { requireAdmin } from "@/lib/auth";
import { all, get, getCommissionRate } from "@/lib/db";
import { BOOKING_STATUS_LABEL, dateFr, euros } from "@/lib/format";
import BarChart from "@/components/admin/BarChart";
import { PERIODS, allTime, isPeriod, periodTotals, statusBreakdown, timeSeries, todo, topCars, type Period } from "@/lib/dashboard";

export const metadata = { title: "Administration" };

const TABS = [
  ["apercu", "Tableau de bord"],
  ["annonces", "Annonces"],
  ["reservations", "Réservations"],
  ["utilisateurs", "Utilisateurs"],
  ["support", "Support"],
  ["litiges", "Litiges"],
  ["avis", "Avis"],
  ["paiements", "Paiements"],
  ["emails", "Boîte d'envoi"],
  ["automatisations", "Automatisations"],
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
      {tab === "apercu" && <Dashboard period={isPeriod(sp.periode) ? sp.periode : "30j"} />}
      {tab === "annonces" && <Listings />}
      {tab === "reservations" && <Bookings />}
      {tab === "utilisateurs" && <Users />}
      {tab === "commissions" && <Commissions />}
      {tab === "support" && <Support />}
      {tab === "litiges" && <Disputes />}
      {tab === "avis" && <Reviews />}
      {tab === "paiements" && <Payments />}
      {tab === "emails" && <Outbox />}
      {tab === "automatisations" && <Automations />}
    </div>
  );
}

/* ---------- Tableau de bord ---------- */

function Dashboard({ period }: { period: Period }) {
  const series = timeSeries(period);
  const { current, previous } = periodTotals(period);
  const statuses = statusBreakdown(period);
  const cars = topCars(period);
  const t = todo();
  const total = allTime();
  const maxStatus = Math.max(1, ...statuses.map((s) => s.n));
  const per = PERIODS[period].label;

  const actions: [number, string, string][] = [
    [t.listings, "annonce(s) à valider", "annonces"],
    [t.disputes, "litige(s) à traiter", "litiges"],
    [t.tickets, "demande(s) au support", "support"],
    [t.identities, "vérification(s) de permis en cours", "utilisateurs"],
    [t.bookings, "réservation(s) en attente du propriétaire", "reservations"],
    [t.emailErrors, "email(s) en échec (7 jours)", "emails"],
  ];
  const pending = actions.filter(([n]) => n > 0);

  return (
    <div className="space-y-6">
      {/* Période */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Mode de paiement : <strong className="text-slate-800">{paymentMode() === "live" ? "réel" : paymentMode() === "test" ? "test Stripe" : "simulation"}</strong>
        </p>
        <div className="flex rounded-lg border border-slate-200 p-1 text-sm">
          {(Object.keys(PERIODS) as Period[]).map((k) => (
            <Link key={k} href={`/admin?onglet=apercu&periode=${k}`}
              className={`rounded-md px-3 py-1.5 font-semibold ${k === period ? "bg-brand-600 text-black" : "text-slate-600 hover:bg-slate-100"}`}>
              {PERIODS[k].label}
            </Link>
          ))}
        </div>
      </div>

      {/* À traiter */}
      <section className={`card p-5 ${pending.length ? "border-amber-200" : ""}`}>
        <h2 className="font-semibold">{pending.length ? "⚠️ À traiter" : "✅ Rien à traiter"}</h2>
        {pending.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {pending.map(([n, label, tab]) => (
              <li key={tab + label}>
                <Link href={`/admin?onglet=${tab}`} className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-100">
                  <strong>{n}</strong> {label} →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-slate-500">Aucune annonce, litige ni demande en attente.</p>
        )}
      </section>

      {/* Chiffres de la période */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={`Commissions (${per})`} value={euros(current.commission)} now={current.commission} before={previous.commission} />
        <Kpi label={`Volume des locations (${per})`} value={euros(current.volume)} now={current.volume} before={previous.volume} />
        <Kpi label={`Réservations confirmées (${per})`} value={current.bookings.toLocaleString("fr-FR")} now={current.bookings} before={previous.bookings} />
        <Kpi label={`Nouveaux inscrits (${per})`} value={current.users.toLocaleString("fr-FR")} now={current.users} before={previous.users} />
      </div>

      {/* Graphiques */}
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title={`Commissions ${period === "12m" ? "par mois" : "par jour"}`} format="euros" unit="de commission"
          data={series.map((p) => ({ label: p.label, value: p.commission }))} />
        <BarChart title={`Réservations confirmées ${period === "12m" ? "par mois" : "par jour"}`} format="count" unit="réservation(s)"
          data={series.map((p) => ({ label: p.label, value: p.bookings }))} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Statuts */}
        <section className="card p-5">
          <h2 className="font-semibold">Demandes par statut ({per})</h2>
          {statuses.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Aucune demande sur la période.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {statuses.map((s) => (
                <li key={s.status} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
                  <span className="text-slate-600">{BOOKING_STATUS_LABEL[s.status] ?? s.status}</span>
                  <span className="h-2.5 rounded-r bg-slate-100">
                    <span className="block h-full rounded-r" style={{ width: `${(s.n / maxStatus) * 100}%`, background: "#2aa9de" }} />
                  </span>
                  <span className="text-right font-semibold tabular-nums">{s.n}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Top voitures */}
        <section className="card p-5">
          <h2 className="font-semibold">Voitures qui rapportent le plus ({per})</h2>
          {cars.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Aucune location confirmée sur la période.</p>
          ) : (
            <table className="mt-3 w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr><th className="py-1.5 font-medium">Voiture</th><th className="py-1.5 text-right font-medium">Loc.</th>
                  <th className="py-1.5 text-right font-medium">Volume</th><th className="py-1.5 text-right font-medium">Commission</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cars.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2">
                      <Link href={`/voitures/${c.id}`} className="font-medium hover:underline">{c.brand} {c.model}</Link>
                      <div className="text-xs text-slate-500">{c.city} · {c.owner}</div>
                    </td>
                    <td className="py-2 text-right tabular-nums">{c.bookings}</td>
                    <td className="py-2 text-right tabular-nums">{euros(c.volume)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{euros(c.commission)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Depuis le début */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-500 uppercase">Depuis le lancement</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Utilisateurs" value={total.users.toLocaleString("fr-FR")} />
          <Stat label="Voitures en ligne" value={total.cars.toLocaleString("fr-FR")} />
          <Stat label="Volume des locations" value={euros(total.volume)} />
          <Stat label="Commissions encaissées" value={euros(total.commission)} />
        </div>
      </section>
    </div>
  );
}

/** Chiffre clé avec son évolution par rapport à la période précédente. */
function Kpi({ label, value, now, before }: { label: string; value: string; now: number; before: number }) {
  const diff = before > 0 ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="card p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-slate-500">
        {diff === null
          ? now > 0 ? "Nouveau sur la période" : "Pas encore d'activité"
          : <><span className={diff >= 0 ? "text-emerald-700" : "text-red-600"}>{diff >= 0 ? "▲" : "▼"} {Math.abs(diff)} %</span> vs période précédente</>}
      </div>
    </div>
  );
}

function Listings() {
  const cars = all<{ id: number; brand: string; model: string; year: number; city: string; category: string;
    price_per_day: number; status: string; owner_name: string; photo: string | null; review_note: string | null; manual_review: number }>(
    `SELECT c.id, c.brand, c.model, c.year, c.city, c.category, c.price_per_day, c.status, u.name AS owner_name, c.review_note, c.manual_review,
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
            {c.status === "pending" && (c.review_note || c.manual_review) ? (
              <p className="mt-1 text-sm text-amber-800">
                ⚠️ {c.manual_review ? "Corrigée après un refus : à revoir par vous." : `Non validée automatiquement : ${c.review_note}.`}
              </p>
            ) : null}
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
              <td className="p-3"><Link href={`/reservations/${b.id}`} className="text-brand-600 hover:underline">#{b.id}</Link></td>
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
    suspended: number; created_at: string; cars: number; bookings: number; identity_status: string; identity_error: string | null }>(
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
            <th className="p-3 font-medium">Locations</th><th className="p-3 font-medium">Permis</th><th className="p-3 font-medium">Inscrit le</th><th className="p-3"></th>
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
              <td className="p-3">
                <span className={u.identity_status === "verified" ? "text-emerald-700" : u.identity_status === "failed" ? "text-red-600" : "text-slate-500"}>
                  {IDENTITY_STATUS_LABEL[u.identity_status] ?? u.identity_status}
                </span>
                {u.identity_error && <div className="max-w-48 text-xs text-slate-500">{u.identity_error}</div>}
                {u.role !== "admin" && (
                  <form action={adminIdentityAction} className="mt-1">
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="decision" value={u.identity_status === "verified" ? "reset" : "verify"} />
                    <button className="text-xs font-semibold text-brand-600">
                      {u.identity_status === "verified" ? "Réinitialiser" : "Valider à la main"}
                    </button>
                  </form>
                )}
              </td>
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

function Support() {
  const tickets = all<{ id: number; name: string; email: string; category: string; subject: string; status: string;
    updated_at: string; access_token: string }>(
    `SELECT id, name, email, category, subject, status, updated_at, access_token FROM tickets
     ORDER BY CASE status WHEN 'open' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, updated_at DESC`,
  );
  if (tickets.length === 0) return <div className="card p-8 text-center text-slate-500">Aucune demande au support.</div>;
  return (
    <div className="card divide-y divide-slate-100">
      {tickets.map((t) => (
        <Link key={t.id} href={`/aide/demandes/${t.id}?t=${t.access_token}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
          <div>
            <div className="font-semibold">#{t.id} · {t.subject}</div>
            <div className="text-sm text-slate-500">{t.category} · {t.name} ({t.email})</div>
          </div>
          <TicketBadge status={t.status} />
        </Link>
      ))}
    </div>
  );
}

function Disputes() {
  const rows = all<{ id: number; reason: string; status: string; brand: string; model: string; renter: string; owner: string; created_at: string }>(
    `SELECT d.id, d.reason, d.status, c.brand, c.model, r.name AS renter, o.name AS owner, d.created_at
     FROM disputes d JOIN bookings b ON b.id = d.booking_id JOIN cars c ON c.id = b.car_id
     JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     ORDER BY CASE d.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, d.updated_at DESC`,
  );
  if (rows.length === 0) return <div className="card p-8 text-center text-slate-500">Aucun litige.</div>;
  return (
    <div className="card divide-y divide-slate-100">
      {rows.map((d) => (
        <Link key={d.id} href={`/litiges/${d.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50">
          <div>
            <div className="font-semibold">#{d.id} · {d.reason}</div>
            <div className="text-sm text-slate-500">{d.brand} {d.model} · {d.renter} (locataire) / {d.owner} (propriétaire) · ouvert le {dateFr(d.created_at.slice(0, 10))}</div>
          </div>
          <DisputeBadge status={d.status} />
        </Link>
      ))}
    </div>
  );
}

function Outbox() {
  const emails = all<{ id: number; to_email: string; subject: string; body: string; kind: string; status: string; error: string | null; created_at: string }>(
    "SELECT * FROM emails ORDER BY id DESC LIMIT 100",
  );
  const live = !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
  return (
    <div className="space-y-3">
      <div className={`rounded-lg border p-3 text-sm ${live ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
        {live
          ? "Envoi réel activé : les emails partent vers les destinataires."
          : "Mode développement : les emails ne partent pas, ils sont seulement affichés ici. Pour les envoyer vraiment, configure RESEND_API_KEY et EMAIL_FROM (voir README)."}
      </div>
      {emails.length === 0 && <div className="card p-8 text-center text-slate-500">Aucun email pour l&apos;instant.</div>}
      {emails.map((e) => (
        <details key={e.id} className="card p-4">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
            <span className="rounded bg-slate-100 px-1.5 text-xs text-slate-600">{e.kind}</span>
            <span className="font-semibold">{e.subject}</span>
            <span className="text-sm text-slate-500">→ {e.to_email}</span>
            {e.status === "failed" && <span className="rounded bg-red-100 px-1.5 text-xs text-red-700">échec</span>}
            <span className="ml-auto text-xs text-slate-400">{new Date(e.created_at + "Z").toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
          </summary>
          <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-sm text-slate-700">{e.body}</pre>
          {e.error && <p className="mt-2 text-xs text-red-600">{e.error}</p>}
        </details>
      ))}
    </div>
  );
}

function Automations() {
  const last = get<{ value: string }>("SELECT value FROM settings WHERE key = 'jobs_last_run'");
  const info = last ? (JSON.parse(last.value) as { at: string }) : null;
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-4">
        <p className="text-sm text-slate-600">
          Ces tâches tournent toutes seules toutes les 10 minutes.
          {info && <> Dernier passage : {new Date(info.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}.</>}
        </p>
        <form action={runJobsNow}><button className="btn">Lancer maintenant</button></form>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {AUTOMATIONS.map((a) => (
          <div key={a.id} className="card p-4">
            <h3 className="font-semibold">⚙️ {a.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{a.description}</p>
          </div>
        ))}
        <div className="card p-4">
          <h3 className="font-semibold">⚡ Réservation instantanée</h3>
          <p className="mt-1 text-sm text-slate-600">Dès que le paiement est validé par Stripe, la réservation est acceptée et débitée automatiquement (voitures avec l&apos;option cochée, c&apos;est le réglage par défaut). Personne n&apos;a à valider les paiements un par un.</p>
        </div>
        <div className="card p-4">
          <h3 className="font-semibold">📍 Rendez-vous de remise des clés</h3>
          <p className="mt-1 text-sm text-slate-600">Le locataire et le propriétaire fixent le lieu et l&apos;heure sur la réservation ; la proposition arrive dans leurs messages et figure dans le rappel de la veille.</p>
        </div>
        <div className="card p-4">
          <h3 className="font-semibold">✉️ Emails sur chaque événement</h3>
          <p className="mt-1 text-sm text-slate-600">Inscription, demande, acceptation, refus, annulation, annonce validée ou refusée, nouveau message, litige ouvert ou mis à jour.</p>
        </div>
        <div className="card p-4">
          <h3 className="font-semibold">🤖 Réponses automatiques du support</h3>
          <p className="mt-1 text-sm text-slate-600">Chaque demande reçoit tout de suite les réponses de la FAQ qui correspondent à ses mots-clés, puis l&apos;équipe complète.</p>
        </div>
        <div className="card p-4">
          <h3 className="font-semibold">🛡️ Protection des coordonnées</h3>
          <p className="mt-1 text-sm text-slate-600">Dans la messagerie, les numéros et emails sont masqués tant que la réservation n&apos;est pas confirmée, pour éviter les locations hors plateforme.</p>
        </div>
      </div>
    </div>
  );
}

function Reviews() {
  const rows = all<{ id: number; rating: number; comment: string; hidden: number; direction: string;
    author: string; target: string; created_at: string; booking_id: number }>(
    `SELECT r.id, r.rating, r.comment, r.hidden, r.direction, a.name AS author, t.name AS target, r.created_at, r.booking_id
     FROM reviews r JOIN users a ON a.id = r.author_id JOIN users t ON t.id = r.target_id ORDER BY r.id DESC LIMIT 200`,
  );
  if (rows.length === 0) return <div className="card p-8 text-center text-slate-500">Aucun avis pour l&apos;instant.</div>;
  return (
    <div className="card divide-y divide-slate-100">
      {rows.map((r) => (
        <div key={r.id} className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-start ${r.hidden ? "opacity-50" : ""}`}>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Stars rating={r.rating} size="text-sm" />
              <span className="font-semibold">{r.author}</span> → <span>{r.target}</span>
              <span className="text-slate-400">({r.direction === "renter_to_owner" ? "locataire → propriétaire" : "propriétaire → locataire"})</span>
              {r.hidden ? <span className="rounded bg-slate-200 px-1.5 text-xs">masqué</span> : null}
            </div>
            {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
          </div>
          <div className="flex gap-2">
            <Link href={`/reservations/${r.booking_id}`} className="btn-secondary">Réservation</Link>
            <form action={toggleReviewHidden}>
              <input type="hidden" name="reviewId" value={r.id} />
              <button className={r.hidden ? "btn-secondary" : "btn-danger"}>{r.hidden ? "Réafficher" : "Masquer"}</button>
            </form>
          </div>
        </div>
      ))}
    </div>
  );
}

function Payments() {
  const mode = paymentMode();
  const rows = all<{ id: number; brand: string; model: string; renter: string; owner: string; status: string; total: number;
    refunded_amount: number; commission_rate: number; payment_status: string; payout_status: string; payout_amount: number | null;
    payment_intent: string | null; end_date: string }>(
    `SELECT b.id, c.brand, c.model, r.name AS renter, o.name AS owner, b.status, b.total, b.refunded_amount, b.commission_rate,
            b.payment_status, b.payout_status, b.payout_amount, b.payment_intent, b.end_date
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     WHERE b.payment_status != 'none' ORDER BY b.id DESC LIMIT 300`);
  const captured = rows.filter((r) => ["paid", "partially_refunded", "refunded"].includes(r.payment_status));
  const sum = (f: (r: (typeof rows)[number]) => number, list = captured) => list.reduce((s, r) => s + f(r), 0);
  const cashed = sum((r) => r.total);
  const refunded = sum((r) => r.refunded_amount);
  const owners = sum((r) => (r.payout_status === "paid" ? r.payout_amount ?? 0 : payoutAmount(r)));
  const toPay = sum((r) => (r.payout_status === "paid" ? 0 : payoutAmount(r)));
  const blocked = sum((r) => r.total, rows.filter((r) => r.payment_status === "authorized"));
  const banner = {
    simulation: ["border-amber-200 bg-amber-50 text-amber-800", "Mode SIMULATION : aucun argent réel ne circule. Ajoutez STRIPE_SECRET_KEY dans .env.local pour activer Stripe (voir README)."],
    test: ["border-sky-200 bg-sky-50 text-sky-800", "Stripe en mode TEST : paiements avec les cartes de test Stripe (4242 4242 4242 4242), aucun argent réel."],
    live: ["border-emerald-200 bg-emerald-50 text-emerald-800", "Stripe en mode RÉEL : les paiements sont encaissés pour de vrai."],
  }[mode];
  const dashboard = mode === "live" ? "https://dashboard.stripe.com" : "https://dashboard.stripe.com/test";

  return (
    <div className="space-y-6">
      <div className={`rounded-lg border p-3 text-sm ${banner[0]}`}>{banner[1]}</div>
      <div className="grid gap-4 sm:grid-cols-5">
        <Stat label="Montants bloqués (en attente)" value={euros(blocked)} />
        <Stat label="Encaissé" value={euros(cashed)} />
        <Stat label="Remboursé" value={euros(refunded)} />
        <Stat label="Commission nette" value={euros(cashed - refunded - owners)} />
        <Stat label="Reste à verser aux propriétaires" value={euros(toPay)} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr><th className="p-3">#</th><th className="p-3">Location</th><th className="p-3">Montant</th><th className="p-3">Paiement</th><th className="p-3">Versement propriétaire</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3"><Link href={`/reservations/${r.id}`} className="text-brand-600">#{r.id}</Link></td>
                <td className="p-3">{r.brand} {r.model}<div className="text-xs text-slate-500">{r.renter} → {r.owner}</div></td>
                <td className="p-3">{euros(r.total)}{r.refunded_amount > 0 && <div className="text-xs text-slate-500">−{euros(r.refunded_amount)} remboursés</div>}</td>
                <td className="p-3">
                  {PAYMENT_STATUS_LABEL[r.payment_status] ?? r.payment_status}
                  {r.payment_intent && !r.payment_intent.startsWith("sim_") && (
                    <a href={`${dashboard}/payments/${r.payment_intent}`} target="_blank" rel="noreferrer" className="block text-xs text-brand-600">Voir dans Stripe ↗</a>
                  )}
                </td>
                <td className="p-3">
                  {r.payment_status === "refunded" ? "Rien à verser" : PAYOUT_STATUS_LABEL[r.payout_status] ?? r.payout_status}
                  {captured.includes(r) && r.payment_status !== "refunded" && <div className="text-xs text-slate-500">{euros(r.payout_status === "paid" ? r.payout_amount ?? 0 : payoutAmount(r))}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
