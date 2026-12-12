import Link from "next/link";
import { notFound } from "next/navigation";
import { addUnavailability, deletePhoto, removeUnavailability, updateCar } from "@/app/actions/cars";
import CarForm from "@/components/CarForm";
import CarImage from "@/components/CarImage";
import { Alert, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getCar, getCarPhotos } from "@/lib/cars";
import { all, type Car } from "@/lib/db";
import { dateFr, todayIso } from "@/lib/format";
import { MIN_PHOTOS, problemsForCar } from "@/lib/listing-review";

export const metadata = { title: "Modifier ma voiture" };

export default async function EditCarPage({ params, searchParams }: PageProps<"/proprietaire/voitures/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/proprietaire/voitures/${id}`);
  const sp = await searchParams;
  const car = getCar(Number(id));
  if (!car || car.owner_id !== user.id) notFound();
  const photos = getCarPhotos(car.id);
  const missing = car.status === "pending" ? problemsForCar(car.id) : [];
  const blocks = all<{ id: number; start_date: string; end_date: string }>(
    "SELECT id, start_date, end_date FROM unavailability WHERE car_id = ? AND end_date > ? ORDER BY start_date",
    car.id,
    todayIso(),
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div>
        <Link href="/proprietaire" className="text-sm text-slate-500 hover:text-slate-800">← Mes voitures</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{car.brand} {car.model}</h1>
          <StatusBadge status={car.status} kind="car" />
          {car.status === "approved" && (
            <Link href={`/voitures/${car.id}`} className="text-sm font-semibold text-brand-600">Voir l&apos;annonce →</Link>
          )}
        </div>
        {car.status === "rejected" && (
          <p className="mt-2 text-sm text-red-600">Annonce refusée : corrigez-la puis enregistrez pour la renvoyer en validation.</p>
        )}
      </div>
      <Alert message={sp.erreur} />
      <Alert message={sp.ok} tone="success" />
      {missing.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-semibold">Votre annonce n&apos;est pas encore en ligne. Il manque :</p>
          <ul className="mt-1 list-disc pl-5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="mt-2">Complétez-la ci-dessous et enregistrez : elle sera mise en ligne automatiquement.</p>
        </div>
      )}

      <section className="card p-6">
        <h2 className="mb-4 text-lg font-semibold">Photos</h2>
        {photos.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune photo. Il en faut au moins {MIN_PHOTOS} pour que l&apos;annonce soit en ligne.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((p) => (
              <div key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-lg">
                <CarImage photo={p.filename} category={car.category} alt="" />
                <form action={deletePhoto} className="absolute top-1 right-1">
                  <input type="hidden" name="carId" value={car.id} />
                  <input type="hidden" name="photoId" value={p.id} />
                  <button className="rounded-md bg-white/90 px-2 py-0.5 text-xs font-semibold text-red-600 shadow">Supprimer</button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="disponibilites" className="card p-6">
        <h2 className="text-lg font-semibold">Disponibilités</h2>
        <p className="mb-4 text-sm text-slate-500">
          Bloquez les périodes où vous utilisez votre voiture : elle n&apos;apparaîtra pas dans les recherches sur ces dates.
        </p>
        <form action={addUnavailability} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="carId" value={car.id} />
          <div>
            <label className="label" htmlFor="start">Du</label>
            <input className="input" id="start" name="start" type="date" min={todayIso()} required />
          </div>
          <div>
            <label className="label" htmlFor="end">Jusqu&apos;au (non inclus)</label>
            <input className="input" id="end" name="end" type="date" min={todayIso()} required />
          </div>
          <button className="btn-secondary">Bloquer ces dates</button>
        </form>
        {blocks.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {blocks.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2">
                <span>Indisponible du {dateFr(b.start_date)} au {dateFr(b.end_date)}</span>
                <form action={removeUnavailability}>
                  <input type="hidden" name="carId" value={car.id} />
                  <input type="hidden" name="id" value={b.id} />
                  <button className="text-sm font-semibold text-red-600">Débloquer</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6">
        <h2 className="mb-4 text-lg font-semibold">Informations et tarif</h2>
        <CarForm action={updateCar} car={car as Car} submitLabel="Enregistrer" />
      </section>
    </div>
  );
}
