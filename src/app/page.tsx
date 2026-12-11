import Link from "next/link";
import CarCard from "@/components/CarCard";
import SearchBar from "@/components/SearchBar";
import { listCities, searchCars } from "@/lib/cars";
import { getCommissionRate } from "@/lib/db";
import { SITE_NAME } from "@/lib/site";

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const cars = searchCars({ sort: "recent" }).slice(0, 6);
  const cities = listCities();
  const rate = Math.round(getCommissionRate() * 100);

  return (
    <>
      <section className="bg-violet-anime px-4 pt-16 pb-20 text-white">
        <div className="mx-auto max-w-6xl">
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Louez la voiture d&apos;un particulier, près de chez vous.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-brand-100">
            Moins cher qu&apos;une agence, réservation en ligne, propriétaires vérifiés.
          </p>
          {sp.compte === "supprime" && (
            <p className="mt-6 inline-block rounded-lg bg-white/15 px-4 py-2 text-sm">Votre compte a bien été supprimé. À bientôt peut-être !</p>
          )}
          <div className="mt-8 max-w-4xl text-slate-900">
            <SearchBar />
          </div>
          {cities.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              {cities.map((c) => (
                <Link key={c} href={`/recherche?ville=${encodeURIComponent(c)}`} className="rounded-full bg-white/15 px-3 py-1 hover:bg-white/25">
                  {c}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Les dernières voitures</h2>
          <Link href="/recherche" className="text-sm font-semibold text-brand-600">Tout voir →</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white px-4 py-14">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">Comment ça marche ?</h2>
            <ol className="mt-4 space-y-3 text-slate-600">
              <li><strong className="text-slate-900">1. Cherchez</strong> une voiture par ville et par dates.</li>
              <li><strong className="text-slate-900">2. Réservez</strong> en ligne, le propriétaire confirme.</li>
              <li><strong className="text-slate-900">3. Récupérez les clés</strong> après l&apos;état des lieux en photos et vidéos, que vous confirmez en ligne.</li>
              <li><strong className="text-slate-900">4. Rendez la voiture</strong>, et laissez un avis ⭐</li>
            </ol>
          </div>
          <div className="card bg-brand-50 p-6">
            <h2 className="text-2xl font-bold">Vous avez une voiture ?</h2>
            <p className="mt-2 text-slate-600">
              Elle dort au parking 95 % du temps. Louez-la sur {SITE_NAME} et gagnez de l&apos;argent :
              vous fixez le prix et les dates, nous prélevons seulement {rate} % par location.
            </p>
            <Link href="/proprietaire/voitures/nouvelle" className="btn mt-5">Publier ma voiture</Link>
          </div>
        </div>
      </section>
    </>
  );
}
