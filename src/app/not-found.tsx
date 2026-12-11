import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="text-violet-anime text-8xl font-extrabold">404</div>
      <h1 className="mt-4 text-2xl font-bold">Cette page a pris la route…</h1>
      <p className="mt-2 text-slate-500">Elle n&apos;existe pas ou plus. Mais il y a plein de voitures qui vous attendent !</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="btn">Accueil</Link>
        <Link href="/recherche" className="btn-secondary">Trouver une voiture</Link>
      </div>
    </div>
  );
}
