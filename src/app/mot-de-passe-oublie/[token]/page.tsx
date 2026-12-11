import Link from "next/link";
import { resetPassword } from "@/app/actions/password-reset";
import { Alert } from "@/components/ui";
import { get } from "@/lib/db";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPasswordPage({ params, searchParams }: PageProps<"/mot-de-passe-oublie/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  const row = get<{ expires_at: string; used: number }>("SELECT expires_at, used FROM password_resets WHERE token = ?", token);
  const valid = row && !row.used && row.expires_at > new Date().toISOString();

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card p-8">
        <h1 className="mb-6 text-2xl font-bold">Nouveau mot de passe</h1>
        <Alert message={sp.erreur} />
        {valid ? (
          <form action={resetPassword} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <div>
              <label className="label" htmlFor="password">Nouveau mot de passe (8 caractères min.)</label>
              <input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
            </div>
            <button className="btn w-full">Enregistrer</button>
          </form>
        ) : (
          <p className="text-sm text-slate-600">
            Ce lien a expiré ou a déjà été utilisé.{" "}
            <Link href="/mot-de-passe-oublie" className="font-semibold text-brand-600">Faire une nouvelle demande</Link>
          </p>
        )}
      </div>
    </div>
  );
}
