import Link from "next/link";
import Avatar from "@/components/Avatar";
import CarCard from "@/components/CarCard";
import EarningsSimulator from "@/components/EarningsSimulator";
import Image from "next/image";
import SearchBar from "@/components/SearchBar";
import { Stars } from "@/components/Stars";
import LightLines from "@/components/LightLines";
import { listCities, searchCars } from "@/lib/cars";
import { getCommissionRate } from "@/lib/db";
import { CATEGORIES } from "@/lib/format";
import { FREE_CANCELLATION_DAYS } from "@/lib/payments";
import { recentGoodReviews } from "@/lib/reviews";
import { SITE_NAME } from "@/lib/site";

const CATEGORY_ICON: Record<string, string> = {
  Citadine: "🚗", Compacte: "🚙", Berline: "🚘", SUV: "🛻",
  Monospace: "🚐", Utilitaire: "🚚", Cabriolet: "🏎️", Luxe: "✨",
};

const GUARANTEES = [
  { icon: "🪪", title: "Permis vérifiés", text: "Chaque locataire fait vérifier son permis et son identité avant sa première location." },
  { icon: "💳", title: "Paiement sécurisé", text: "Le montant est seulement bloqué sur la carte, et débité quand le propriétaire accepte." },
  { icon: "📸", title: "État des lieux en photos", text: "Photos et vidéos au départ et au retour, validées par les deux parties." },
  { icon: "↩️", title: `Annulation gratuite`, text: `Annulez gratuitement jusqu'à ${FREE_CANCELLATION_DAYS} jours avant le départ.` },
];

const RENTER_STEPS = [
  ["Cherchez", "Choisissez une ville et vos dates, comparez les voitures et les avis."],
  ["Réservez", "Payez en ligne en toute sécurité. Le propriétaire confirme rapidement."],
  ["Partez", "Faites l'état des lieux en photos avec le propriétaire, récupérez les clés."],
  ["Rendez", "Ramenez la voiture, validez l'état des lieux et laissez un avis."],
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const cars = searchCars({ sort: "recent" }).slice(0, 6);
  const cities = listCities();
  const commissionRate = getCommissionRate();
  const reviews = recentGoodReviews(3);

  return (
    <>
      {/* ---------- Accueil ---------- */}
      <section className="relative overflow-hidden bg-black px-4 pt-14 pb-16 text-white sm:pt-20 sm:pb-24 lg:min-h-[680px]">
        {/* Photo en fond : voiture noire qui roule (Pexels, licence libre), assombrie et en léger travelling */}
        <div className="absolute top-4 right-0 hidden h-[540px] w-[72%] lg:block" aria-hidden>
          <Image
            src="/images/rs3-hero.jpg"
            alt=""
            fill
            preload
            sizes="72vw"
            className="hero-pan object-cover object-[50%_70%] brightness-[0.95] contrast-[1.1] saturate-[0.5]"
          />
          {/* Dégradés : fondu vers le noir à gauche (texte) et en haut/bas (enseignes, raccord) */}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/30 via-25% to-transparent to-50%" />
          <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black via-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-1/6 bg-gradient-to-t from-black to-transparent" />
        </div>
        <LightLines className="opacity-70" />
        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-emerald-300" /> Location entre particuliers
            </p>
            <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
              La bonne voiture,
              <br />
              <span className="text-accent-clair">juste à côté.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/70">
              Louez la voiture d&apos;un particulier près de chez vous, moins cher qu&apos;en agence.
              Ou rentabilisez la vôtre quand elle ne roule pas.
            </p>
            {/* Sur téléphone : la photo en bande sous le texte */}
            <div className="relative -mx-4 mt-6 aspect-[3/2] overflow-hidden lg:hidden" aria-hidden>
              <Image src="/images/rs3-hero.jpg" alt="" fill sizes="100vw" className="hero-pan object-cover object-[60%_70%] brightness-[0.95] contrast-[1.1] saturate-[0.5]" />
              <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black to-transparent" />
            </div>
            {sp.compte === "supprime" && (
              <p className="mt-6 inline-block rounded-lg bg-white/15 px-4 py-2 text-sm">Votre compte a bien été supprimé. À bientôt peut-être !</p>
            )}
          </div>
        </div>
        <div className="relative mx-auto mt-4 max-w-6xl lg:mt-40">
          <div className="rounded-2xl border border-white/10 bg-white/10 p-2 shadow-2xl shadow-black/40 backdrop-blur text-slate-900">
            <SearchBar />
          </div>
          {cities.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-slate-400">Populaire :</span>
              {cities.slice(0, 8).map((c) => (
                <Link key={c} href={`/recherche?ville=${encodeURIComponent(c)}`} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 hover:border-brand-500 hover:bg-brand-600/30">
                  {c}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------- Garanties ---------- */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-lg shadow-brand-500/5 sm:grid-cols-2 lg:grid-cols-4">
          {GUARANTEES.map((g) => (
            <div key={g.title} className="bg-white p-5">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-2xl">{g.icon}</div>
              <h3 className="mt-3 font-bold text-slate-900">{g.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{g.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Catégories ---------- */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Quel type de voiture ?</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c} href={`/recherche?categorie=${encodeURIComponent(c)}`}
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md hover:shadow-brand-500/10">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-2xl transition group-hover:bg-brand-50">{CATEGORY_ICON[c]}</span>
              <span className="font-semibold text-slate-800">{c}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Voitures ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Les dernières voitures</h2>
            <p className="mt-1 text-slate-500">Publiées récemment par des particuliers.</p>
          </div>
          {cars.length > 0 && <Link href="/recherche" className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">Tout voir →</Link>}
        </div>
        {cars.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
        ) : (
          <div className="rounded-3xl border-2 border-dashed border-brand-100 bg-white p-10 text-center">
            <div className="text-5xl">🚗</div>
            <h3 className="mt-4 text-xl font-bold">Soyez parmi les premiers !</h3>
            <p className="mx-auto mt-2 max-w-md text-slate-500">
              {SITE_NAME} vient d&apos;ouvrir. Publiez votre voiture dès maintenant : elle sera vue en premier par les locataires.
            </p>
            <Link href="/proprietaire/voitures/nouvelle" className="btn mt-6 px-6 py-3">Publier ma voiture</Link>
          </div>
        )}
      </section>

      {/* ---------- Comment ça marche ---------- */}
      <section className="border-y border-slate-200 bg-white px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-2xl font-extrabold tracking-tight sm:text-3xl">Comment ça marche ?</h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-slate-500">Louer une voiture en 4 étapes, sans passer au comptoir d&apos;une agence.</p>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {RENTER_STEPS.map(([title, text], i) => (
              <li key={title} className="relative rounded-2xl bg-slate-50 p-6">
                <span className="bg-accent-anime grid h-10 w-10 place-items-center rounded-full text-lg font-extrabold text-white">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Propriétaires ---------- */}
      <section className="bg-nuit relative overflow-hidden px-4 py-16 text-white sm:py-20">
        <LightLines />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-wide text-accent-clair uppercase">Propriétaires</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Votre voiture dort au parking ? Faites-la travailler.</h2>
            <ul className="mt-6 space-y-3 text-white/70">
              <li className="flex gap-3"><span>✓</span><span><strong className="text-white">Vous gardez le contrôle :</strong> vous fixez le prix, les dates, et acceptez chaque demande.</span></li>
              <li className="flex gap-3"><span>✓</span><span><strong className="text-white">Locataires vérifiés :</strong> permis et identité contrôlés, avis des autres propriétaires.</span></li>
              <li className="flex gap-3"><span>✓</span><span><strong className="text-white">Paiement automatique :</strong> l&apos;argent arrive sur votre compte bancaire après la location.</span></li>
              <li className="flex gap-3"><span>✓</span><span><strong className="text-white">Publication gratuite :</strong> seulement {Math.round(commissionRate * 100)} % de commission quand vous louez.</span></li>
            </ul>
          </div>
          <EarningsSimulator commissionRate={commissionRate} />
        </div>
      </section>

      {/* ---------- Avis (uniquement s'il y en a de vrais) ---------- */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Ils ont loué sur {SITE_NAME}</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="card flex flex-col p-6">
                <Stars rating={r.rating} />
                <blockquote className="mt-3 flex-1 text-slate-700">« {r.comment} »</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <Avatar name={r.author_name} photo={r.author_avatar} size={40} />
                  <span className="text-sm leading-tight">
                    <Link href={`/profil/${r.author_id}`} className="block font-semibold text-slate-900 hover:text-brand-700">{r.author_name}</Link>
                    {r.brand && <span className="text-slate-500">{r.brand} {r.model}{r.city ? ` · ${r.city}` : ""}</span>}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Dernier appel ---------- */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-slate-200 bg-nuit p-8 text-center text-white sm:p-12 md:flex-row md:text-left">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Prêt à prendre la route ?</h2>
            <p className="mt-2 text-white/70">Trouvez une voiture près de chez vous en quelques clics.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/recherche" className="btn px-6 py-3 text-base">Trouver une voiture</Link>
            <Link href="/aide" className="inline-flex items-center rounded-lg border border-white/20 px-6 py-3 text-base font-semibold hover:bg-white/10">Questions fréquentes</Link>
          </div>
        </div>
      </section>
    </>
  );
}
