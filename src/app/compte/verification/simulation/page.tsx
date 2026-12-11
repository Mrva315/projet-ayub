import { redirect } from "next/navigation";
import { simulateIdentityAction } from "@/app/actions/identity";
import { Alert } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { paymentMode } from "@/lib/payments";

export const metadata = { title: "Vérification (simulation)" };

/** Remplace Stripe Identity tant qu'aucune clé Stripe n'est configurée. */
export default async function SimulatedIdentityPage({ searchParams }: PageProps<"/compte/verification/simulation">) {
  await requireUser("/compte/verification");
  if (paymentMode() !== "simulation") redirect("/compte/verification");
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        <strong>Mode simulation</strong> : avec Stripe, le locataire photographie son permis et fait un selfie, et ces
        dates sont lues automatiquement sur le document.
      </div>
      <div className="card space-y-4 p-6">
        <h1 className="text-xl font-bold">Mon permis de conduire</h1>
        <Alert message={typeof sp.erreur === "string" ? sp.erreur : undefined} />
        <form action={simulateIdentityAction} className="space-y-4">
          <input type="hidden" name="suite" value={typeof sp.suite === "string" ? sp.suite : ""} />
          <div>
            <label className="label" htmlFor="birth">Date de naissance</label>
            <input className="input" id="birth" name="birth" type="date" required />
          </div>
          <div>
            <label className="label" htmlFor="issued">Date d&apos;obtention du permis</label>
            <input className="input" id="issued" name="issued" type="date" required />
          </div>
          <button className="btn w-full">Valider</button>
        </form>
      </div>
    </div>
  );
}
