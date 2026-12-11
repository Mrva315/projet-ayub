import Link from "next/link";
import { requestPasswordReset } from "@/app/actions/password-reset";
import { Alert } from "@/components/ui";

export const metadata = { title: "Mot de passe oublié" };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/mot-de-passe-oublie">) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="text-2xl font-bold">Mot de passe oublié</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Indiquez l&apos;email de votre compte, nous vous envoyons un lien.</p>
        <Alert message={sp.ok} tone="success" />
        <Alert message={sp.erreur} />
        <form action={requestPasswordReset} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <button className="btn w-full">Recevoir le lien</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/connexion" className="font-semibold text-brand-600">← Retour à la connexion</Link>
        </p>
      </div>
    </div>
  );
}
