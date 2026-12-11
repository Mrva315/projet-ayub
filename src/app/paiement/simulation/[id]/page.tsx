import { redirect } from "next/navigation";
import { abandonPayment, simulatePayment } from "@/app/actions/bookings";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { dateFr, euros } from "@/lib/format";
import { paymentMode } from "@/lib/payments";

export const metadata = { title: "Paiement (simulation)" };

/** Remplace Stripe Checkout tant qu'aucune clé Stripe n'est configurée. */
export default async function SimulatedCheckoutPage({ params }: PageProps<"/paiement/simulation/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/paiement/simulation/${id}`);
  if (paymentMode() !== "simulation") redirect("/compte");
  const b = get<{ id: number; renter_id: number; status: string; total: number; start_date: string; end_date: string; days: number; brand: string; model: string }>(
    `SELECT b.id, b.renter_id, b.status, b.total, b.start_date, b.end_date, b.days, c.brand, c.model
     FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?`, Number(id));
  if (!b || b.renter_id !== user.id || b.status !== "awaiting_payment") redirect("/compte");

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        <strong>Mode simulation</strong> : aucune vraie carte n&apos;est demandée et aucun argent ne circule.
        Une fois les clés Stripe ajoutées, cette étape sera la vraie page de paiement sécurisée Stripe.
      </div>
      <div className="card overflow-hidden">
        <div className="bg-violet-anime p-6 text-white">
          <div className="text-sm opacity-80">Location {b.brand} {b.model}</div>
          <div className="mt-1 text-3xl font-bold">{euros(b.total)}</div>
          <div className="mt-1 text-sm opacity-80">Du {dateFr(b.start_date)} au {dateFr(b.end_date)} · {b.days} jour{b.days > 1 ? "s" : ""}</div>
        </div>
        <div className="space-y-4 p-6">
          <div>
            <div className="label">Carte bancaire</div>
            <div className="input bg-slate-50 font-mono text-slate-500">4242 4242 4242 4242 · 12/34 · 123</div>
          </div>
          <p className="text-sm text-slate-600">
            🔒 Le montant est <strong>bloqué</strong> sur la carte, pas débité. Il n&apos;est débité que si le propriétaire
            accepte ; sinon il est libéré.
          </p>
          <form action={simulatePayment}>
            <input type="hidden" name="bookingId" value={b.id} />
            <button className="btn w-full">Valider le paiement de {euros(b.total)}</button>
          </form>
          <form action={abandonPayment}>
            <input type="hidden" name="bookingId" value={b.id} />
            <button className="btn-secondary w-full">Annuler</button>
          </form>
        </div>
      </div>
    </div>
  );
}
