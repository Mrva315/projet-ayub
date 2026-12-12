import Link from "next/link";
import { Alert, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { dateFr } from "@/lib/format";
import { MIN_LICENSE_YEARS, SPORT_LICENSE_YEARS, identityOf, syncIdentity } from "@/lib/identity";
import { paymentMode } from "@/lib/payments";

export const metadata = { title: "Vérifier mon permis" };

export default async function VerificationPage({ searchParams }: PageProps<"/compte/verification">) {
  const user = await requireUser("/compte/verification");
  const sp = await searchParams;
  const rawNext = typeof sp.suite === "string" ? sp.suite : "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "";

  let id = identityOf(user.id);
  // Retour de la page Stripe : on récupère tout de suite le résultat.
  if (sp.retour && id.identity_session && id.identity_status !== "verified" && paymentMode() !== "simulation") {
    await syncIdentity(id.identity_session).catch((e) => console.error("[stripe] identity", e));
    id = identityOf(user.id);
  }
  const start = `/compte/verification/demarrer${next ? `?suite=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <PageTitle title="Vérifier mon identité et mon permis" subtitle="Obligatoire une seule fois, avant votre première location." />
      <Alert message={typeof sp.ok === "string" ? sp.ok : undefined} tone="success" />
      <Alert message={typeof sp.erreur === "string" ? sp.erreur : undefined} />

      {id.identity_status === "verified" ? (
        <section className="card p-6">
          <p className="text-lg font-semibold text-emerald-700">✅ Identité et permis vérifiés</p>
          <p className="mt-1 text-sm text-slate-600">
            {id.license_issued && <>Permis obtenu le {dateFr(id.license_issued)}. </>}
            {id.identity_verified_at && <>Vérifié le {dateFr(id.identity_verified_at.slice(0, 10))}.</>}
          </p>
          <div className="mt-4 flex gap-3">
            {next && <Link href={next} className="btn">Continuer ma réservation →</Link>}
            <Link href="/recherche" className={next ? "btn-secondary" : "btn"}>Trouver une voiture</Link>
          </div>
        </section>
      ) : id.identity_status === "pending" && !sp.retour ? (
        <section className="card p-6">
          <p className="font-semibold">⏳ Vérification en cours</p>
          <p className="mt-1 text-sm text-slate-600">
            Stripe analyse vos documents (en général moins d&apos;une minute, parfois quelques heures). Vous recevrez un email.
          </p>
          <a href={start} className="btn-secondary mt-4">Recommencer la vérification</a>
        </section>
      ) : (
        <section className="card space-y-4 p-6">
          {id.identity_status === "failed" && id.identity_error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              La dernière vérification n&apos;a pas abouti : {id.identity_error}
            </div>
          )}
          {id.identity_status === "pending" && sp.retour && (
            <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
              ⏳ Stripe analyse encore vos documents. Rechargez cette page dans un instant, ou attendez l&apos;email de confirmation.
            </div>
          )}
          <p className="text-slate-700">
            Pour protéger les propriétaires, chaque locataire vérifie son permis de conduire avant sa première location.
            C&apos;est rapide (2 minutes) et sécurisé par notre partenaire <strong>Stripe</strong>.
          </p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">
            <li>Prenez votre <strong>permis de conduire</strong> en photo (recto et verso).</li>
            <li>Faites un <strong>selfie</strong> : Stripe vérifie que c&apos;est bien vous.</li>
            <li>C&apos;est validé automatiquement si vous avez le permis depuis au moins <strong>{MIN_LICENSE_YEARS} ans</strong>
              ({SPORT_LICENSE_YEARS} ans pour les voitures de sport et de luxe).</li>
          </ol>
          <p className="text-xs text-slate-500">
            Sur ordinateur, Stripe vous proposera de continuer sur votre téléphone pour les photos. Vos documents sont
            traités par Stripe et ne sont pas visibles par les propriétaires.
          </p>
          <a href={start} className="btn">{id.identity_status === "none" ? "Vérifier mon permis" : "Réessayer"}</a>
          {paymentMode() === "simulation" && (
            <p className="text-xs text-amber-700">Mode simulation : vous indiquerez simplement vos dates, sans photo.</p>
          )}
        </section>
      )}
    </div>
  );
}
