import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import { Alert } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Créer un compte" };

export default async function RegisterPage({ searchParams }: PageProps<"/inscription">) {
  const sp = await searchParams;
  const suite = typeof sp.suite === "string" ? sp.suite : "/";
  if (await getCurrentUser()) redirect(suite);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Créer un compte</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">
          Un seul compte pour louer une voiture <strong>et</strong> proposer la vôtre.
        </p>
        <Alert message={sp.erreur} />
        <form action={register} className="space-y-4">
          <input type="hidden" name="suite" value={suite} />
          <div>
            <label className="label" htmlFor="name">Prénom et nom</label>
            <input className="input" id="name" name="name" required autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="city">Ville</label>
            <input className="input" id="city" name="city" autoComplete="address-level2" />
          </div>
          <div>
            <label className="label" htmlFor="password">Mot de passe (8 caractères min.)</label>
            <input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
          </div>
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input type="checkbox" name="terms" required className="mt-1 accent-brand-600" />
            <span>
              J&apos;ai lu et j&apos;accepte les <Link href="/cgu" target="_blank" className="font-semibold text-brand-600">conditions générales</Link> et la{" "}
              <Link href="/confidentialite" target="_blank" className="font-semibold text-brand-600">politique de confidentialité</Link>.
            </span>
          </label>
          <button className="btn w-full">Créer mon compte</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Déjà inscrit ?{" "}
          <Link href="/connexion" className="font-semibold text-brand-600">Connectez-vous</Link>
        </p>
      </div>
    </div>
  );
}
