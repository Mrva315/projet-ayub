import Link from "next/link";
import { redirect } from "next/navigation";
import { abandonPayment, resumePayment } from "@/app/actions/bookings";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";

export const metadata = { title: "Paiement interrompu" };

/** Page de retour quand le locataire quitte la page de paiement Stripe sans payer. */
export default async function CheckoutCancelledPage({ params }: PageProps<"/paiement/annule/[id]">) {
  const { id } = await params;
  const user = await requireUser("/compte");
  const b = get<{ id: number; renter_id: number; status: string; car_id: number }>(
    "SELECT id, renter_id, status, car_id FROM bookings WHERE id = ?", Number(id));
  if (!b || b.renter_id !== user.id) redirect("/compte");

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="text-5xl">💳</div>
      <h1 className="mt-4 text-2xl font-bold">Paiement interrompu</h1>
      {b.status === "awaiting_payment" ? (
        <>
          <p className="mt-2 text-slate-500">
            Aucun montant n&apos;a été bloqué. Vos dates restent réservées quelques minutes si vous voulez réessayer.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <form action={resumePayment}>
              <input type="hidden" name="bookingId" value={b.id} />
              <button className="btn w-full">Reprendre le paiement</button>
            </form>
            <form action={abandonPayment}>
              <input type="hidden" name="bookingId" value={b.id} />
              <button className="btn-secondary w-full">Annuler ma demande</button>
            </form>
          </div>
        </>
      ) : (
        <p className="mt-2 text-slate-500">
          Cette demande n&apos;est plus en attente de paiement. <Link href="/compte" className="font-semibold text-brand-600">Voir mes réservations</Link>
        </p>
      )}
    </div>
  );
}
