import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { Alert } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const suite = typeof sp.suite === "string" ? sp.suite : "/";
  if (await getCurrentUser()) redirect(suite);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Connexion</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Content de vous revoir !</p>
        <Alert message={sp.erreur} />
        <form action={login} className="space-y-4">
          <input type="hidden" name="suite" value={suite} />
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label className="label" htmlFor="password">Mot de passe</label>
              <Link href="/mot-de-passe-oublie" className="text-xs font-semibold text-brand-600">Mot de passe oublié ?</Link>
            </div>
            <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <button className="btn w-full">Se connecter</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Pas encore de compte ?{" "}
          <Link href={`/inscription${suite !== "/" ? `?suite=${encodeURIComponent(suite)}` : ""}`} className="font-semibold text-brand-600">
            Inscrivez-vous
          </Link>
        </p>
      </div>
    </div>
  );
}
