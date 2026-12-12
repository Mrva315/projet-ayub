import { MIN_LICENSE_YEARS, licenseYearsFor } from "@/lib/identity";
import Link from "next/link";
import { notFound } from "next/navigation";
import { contactOwner } from "@/app/actions/messages";
import Avatar from "@/components/Avatar";
import BookingForm from "@/components/BookingForm";
import ReviewList from "@/components/ReviewList";
import { RatingSummary, Stars } from "@/components/Stars";
import { carRating, carReviews, userRating } from "@/lib/reviews";
import CarImage from "@/components/CarImage";
import { Alert } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getBusyPeriods, getCar, getCarPhotos } from "@/lib/cars";
import { getCommissionRate } from "@/lib/db";
import { dateFr, euros, isIsoDate, todayIso } from "@/lib/format";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params }: PageProps<"/voitures/[id]">) {
  const car = getCar(Number((await params).id));
  return { title: car ? `${car.brand} ${car.model} à ${car.city}` : "Voiture introuvable" };
}

export default async function CarPage({ params, searchParams }: PageProps<"/voitures/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getCurrentUser();
  const car = getCar(Number(id));
  // Une annonce non validée n'est visible que par son propriétaire et l'admin.
  const canSee = car && ((car.status === "approved" && !car.owner_suspended) || user?.id === car.owner_id || user?.role === "admin");
  if (!car || !canSee) notFound();

  const photos = getCarPhotos(car.id);
  const rating = carRating(car.id);
  const ownerRating = userRating(car.owner_id);
  const reviews = carReviews(car.id);
  const busy = getBusyPeriods(car.id, todayIso());
  const debut = one(sp.debut);
  const fin = one(sp.fin);
  const isOwner = user?.id === car.owner_id;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/recherche" className="text-sm text-slate-500 hover:text-slate-800">← Retour aux résultats</Link>

      <div className="mt-4 grid gap-3 md:grid-cols-4 md:grid-rows-2">
        <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-slate-100 md:col-span-3 md:row-span-2 md:aspect-auto md:h-[420px]">
          <CarImage photo={photos[0]?.filename} category={car.category} alt={`${car.brand} ${car.model}`} />
        </div>
        {photos.slice(1, 3).map((p) => (
          <div key={p.id} className="hidden overflow-hidden rounded-2xl md:block">
            <CarImage photo={p.filename} category={car.category} alt="" />
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="text-3xl font-bold">{car.brand} {car.model} <span className="font-normal text-slate-400">{car.year}</span></h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-slate-500">
            {car.city} · {car.category} · <RatingSummary avg={rating.avg} count={rating.count} />
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Places", String(car.seats)],
              ["Boîte", car.transmission],
              ["Carburant", car.fuel],
              ["Année", String(car.year)],
            ].map(([k, v]) => (
              <div key={k} className="card p-3">
                <div className="text-xs text-slate-500">{k}</div>
                <div className="font-semibold">{v}</div>
              </div>
            ))}
          </div>

          {car.description && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-line text-slate-700">{car.description}</p>
            </section>
          )}

          <Link href={`/profil/${car.owner_id}`} className="mt-8 flex items-center gap-4 rounded-2xl p-2 -m-2 hover:bg-white">
            <Avatar name={car.owner_name} photo={car.owner_avatar} />
            <div>
              <div className="font-semibold">Proposée par {car.owner_name}</div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                Membre depuis {dateFr(car.owner_since.slice(0, 10))} · <RatingSummary avg={ownerRating.avg} count={ownerRating.count} />
              </div>
            </div>
          </Link>

          <section id="avis" className="mt-10">
            <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold">
              Avis des locataires {rating.count > 0 && rating.avg != null && <Stars rating={rating.avg} />}
            </h2>
            <ReviewList reviews={reviews} empty="Pas encore d'avis sur cette voiture. Soyez le premier à la louer !" />
          </section>

          {!isOwner && (
            <section id="contact" className="card mt-8 p-5">
              <h2 className="text-lg font-semibold">Une question pour {car.owner_name} ?</h2>
              <p className="mb-3 text-sm text-slate-500">Disponibilités, lieu de remise des clés, équipements… Le propriétaire reçoit votre message par email.</p>
              {user ? (
                <form action={contactOwner} className="space-y-3">
                  <input type="hidden" name="carId" value={car.id} />
                  <textarea name="body" required maxLength={2000} className="input min-h-24"
                    placeholder="Bonjour, la voiture est-elle équipée d'un siège enfant ?" />
                  <button className="btn-secondary">Envoyer le message</button>
                </form>
              ) : (
                <Link href={`/connexion?suite=${encodeURIComponent(`/voitures/${car.id}#contact`)}`} className="btn-secondary">
                  Se connecter pour écrire
                </Link>
              )}
            </section>
          )}

          {photos.length > 3 && (
            <section className="mt-8">
              <h2 className="mb-3 text-lg font-semibold">Toutes les photos</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                  <div key={p.id} className="aspect-[4/3] overflow-hidden rounded-xl">
                    <CarImage photo={p.filename} category={car.category} alt="" />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="mb-4 text-2xl font-bold">
              {euros(car.price_per_day)} <span className="text-base font-normal text-slate-500">/ jour</span>
            </p>
            {!!car.instant_booking && (
              <p className="-mt-2 mb-4 text-sm font-semibold text-emerald-700">⚡ Réservation instantanée : confirmée dès le paiement</p>
            )}
            <Alert message={sp.erreur} />
            {licenseYearsFor(car.category) > MIN_LICENSE_YEARS && (
              <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                🏁 Voiture {car.category.toLowerCase()} : permis de conduire depuis au moins <strong>{licenseYearsFor(car.category)} ans</strong> requis.
              </p>
            )}
            {isOwner ? (
              <div className="space-y-3 text-sm text-slate-600">
                <p>C&apos;est votre voiture.</p>
                <Link href={`/proprietaire/voitures/${car.id}`} className="btn-secondary w-full">Modifier l&apos;annonce</Link>
              </div>
            ) : (
              <BookingForm
                carId={car.id}
                pricePerDay={car.price_per_day}
                commissionRate={getCommissionRate()}
                defaultStart={isIsoDate(debut) ? debut : ""}
                defaultEnd={isIsoDate(fin) ? fin : ""}
                isLoggedIn={!!user}
                isVerified={user?.identity_status === "verified"}
                instant={!!car.instant_booking}
              />
            )}
            {busy.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold">Déjà indisponible</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-500">
                  {busy.map((b, i) => (
                    <li key={i}>du {dateFr(b.start_date)} au {dateFr(b.end_date)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
