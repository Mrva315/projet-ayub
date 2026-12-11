import Link from "next/link";
import { LEGAL } from "@/lib/site";

/** Mise en page commune aux pages légales. */
export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">Dernière mise à jour : {LEGAL.updatedAt}</p>
      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        Modèle à compléter (informations entre crochets) et à faire valider par un professionnel du droit avant l&apos;ouverture du service.
      </div>
      <article className="legal card mt-6 p-6 sm:p-8">{children}</article>
      <p className="mt-6 text-sm text-slate-500">
        Voir aussi : <Link href="/cgu" className="text-brand-600">CGU</Link> ·{" "}
        <Link href="/confidentialite" className="text-brand-600">Confidentialité</Link> ·{" "}
        <Link href="/mentions-legales" className="text-brand-600">Mentions légales</Link>
      </p>
    </div>
  );
}
