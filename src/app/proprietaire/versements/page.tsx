import Link from "next/link";
import { Alert, PageTitle, Stat } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { PAYOUT_STATUS_LABEL, dateFr, euros } from "@/lib/format";
import { PAYOUT_DELAY_DAYS, payoutAmount, paymentMode, refreshPayoutAccount } from "@/lib/payments";

export const metadata = { title: "Mes versements" };

type Row = {
  id: number; brand: string; model: string; start_date: string; end_date: string; status: string;
  total: number; refunded_amount: number; commission_rate: number; payment_status: string;
  payout_status: string; payout_amount: number | null; payout_at: string | null; renter_name: string;
};

export default async function PayoutsPage({ searchParams }: PageProps<"/proprietaire/versements">) {
  const user = await requireUser("/proprietaire/versements");
  const sp = await searchParams;
  if (sp.retour) await refreshPayoutAccount(user.id).catch((e) => console.error("[stripe]", e));
  const acct = get<{ stripe_account: string | null; payouts_ready: number }>(
    "SELECT stripe_account, payouts_ready FROM users WHERE id = ?", user.id)!;
  const mode = paymentMode();

  const rows = all<Row>(
    `SELECT b.id, c.brand, c.model, b.start_date, b.end_date, b.status, b.total, b.refunded_amount, b.commission_rate,
            b.payment_status, b.payout_status, b.payout_amount, b.payout_at, r.name AS renter_name
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id
     WHERE c.owner_id = ? AND b.payment_status IN ('paid','partially_refunded','refunded')
     ORDER BY b.end_date DESC`, user.id);
  const paid = rows.filter((r) => r.payout_status === "paid").reduce((s, r) => s + (r.payout_amount ?? 0), 0);
  const upcoming = rows.filter((r) => r.payout_status !== "paid").reduce((s, r) => s + payoutAmount(r), 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title="Mes versements" subtitle="L'argent de vos locations, versé sur votre compte bancaire." />
        <Link href="/proprietaire" className="btn-secondary">← Mes voitures</Link>
      </div>
      <Alert message={sp.ok as string | undefined} tone="success" />
      <Alert message={sp.erreur as string | undefined} />

      <section className="card p-6">
        <h2 className="text-lg font-semibold">Compte de versement</h2>
        {acct.payouts_ready ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-emerald-700">✅ Votre compte est prêt : vos revenus sont versés automatiquement.</p>
            {mode !== "simulation" && <a href="/proprietaire/versements/tableau" className="btn-secondary">Mon espace Stripe (IBAN, relevés)</a>}
          </div>
        ) : (
          <div className="mt-2 space-y-3">
            <p className="text-sm text-slate-600">
              Pour recevoir l&apos;argent de vos locations, ajoutez votre compte bancaire. Notre partenaire de paiement
              <strong> Stripe</strong> vous demande votre identité et votre IBAN (obligation légale contre la fraude). 3 minutes, une seule fois.
            </p>
            {acct.stripe_account && !acct.stripe_account.startsWith("sim_") && (
              <p className="text-sm text-amber-700">Votre inscription n&apos;est pas terminée, ou Stripe vérifie encore vos informations.</p>
            )}
            <a href="/proprietaire/versements/connecter" className="btn">
              {acct.stripe_account ? "Terminer mon inscription" : "Ajouter mon compte bancaire"}
            </a>
            {mode === "simulation" && <p className="text-xs text-amber-700">Mode simulation : le compte sera activé immédiatement, sans rien saisir.</p>}
          </div>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Déjà versé" value={euros(paid)} />
        <Stat label="À venir" value={euros(upcoming)} />
      </div>

      <section className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="p-3">Location</th>
              <th className="p-3">Payé par le locataire</th>
              <th className="p-3">Votre part</th>
              <th className="p-3">Versement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-slate-500">Aucune location payée pour l&apos;instant.</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="p-3">
                  <Link href={`/reservations/${r.id}`} className="font-medium hover:underline">{r.brand} {r.model}</Link>
                  <div className="text-xs text-slate-500">{r.renter_name} · {dateFr(r.start_date)} → {dateFr(r.end_date)}</div>
                </td>
                <td className="p-3">
                  {euros(r.total - r.refunded_amount)}
                  {r.refunded_amount > 0 && <div className="text-xs text-slate-500">{euros(r.refunded_amount)} remboursés</div>}
                </td>
                <td className="p-3 font-semibold">{euros(r.payout_status === "paid" ? r.payout_amount ?? 0 : payoutAmount(r))}</td>
                <td className="p-3">
                  {r.payment_status === "refunded"
                    ? <span className="text-slate-500">Rien à verser (remboursé)</span>
                    : r.payout_status === "paid"
                    ? <span className="text-emerald-700">Versé le {dateFr((r.payout_at ?? "").slice(0, 10))}</span>
                    : r.status === "completed" || r.status === "cancelled"
                      ? PAYOUT_STATUS_LABEL[r.payout_status]
                      : `${PAYOUT_DELAY_DAYS} jours après la fin`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-slate-500">
        Votre part = montant payé par le locataire − remboursements − commission. Elle est versée {PAYOUT_DELAY_DAYS} jours après
        la fin de la location (le temps de signaler un éventuel problème), puis arrive sur votre compte sous 2 à 7 jours ouvrés.
      </p>
    </div>
  );
}
