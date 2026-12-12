import type { Car } from "@/lib/db";
import { CATEGORIES, FUELS, TRANSMISSIONS } from "@/lib/format";
import { MIN_DESCRIPTION, MIN_PHOTOS } from "@/lib/listing-review";

/** Formulaire d'annonce, utilisé pour créer et pour modifier une voiture. */
export default function CarForm({
  action,
  car,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  car?: Car;
  submitLabel: string;
}) {
  return (
    <form action={action} className="space-y-5">
      {car && <input type="hidden" name="carId" value={car.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="brand">Marque</label>
          <input className="input" id="brand" name="brand" placeholder="Peugeot" defaultValue={car?.brand} required />
        </div>
        <div>
          <label className="label" htmlFor="model">Modèle</label>
          <input className="input" id="model" name="model" placeholder="208" defaultValue={car?.model} required />
        </div>
        <div>
          <label className="label" htmlFor="year">Année</label>
          <input className="input" id="year" name="year" type="number" min={1950} max={new Date().getFullYear() + 1} defaultValue={car?.year ?? 2020} required />
        </div>
        <div>
          <label className="label" htmlFor="category">Catégorie</label>
          <select className="input" id="category" name="category" defaultValue={car?.category ?? "Citadine"}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="city">Ville</label>
          <input className="input" id="city" name="city" placeholder="Lyon" defaultValue={car?.city} required />
        </div>
        <div>
          <label className="label" htmlFor="price">Prix par jour (€)</label>
          <input className="input" id="price" name="price" type="number" min={5} max={1000} step="0.5" defaultValue={car ? car.price_per_day / 100 : 40} required />
        </div>
        <div>
          <label className="label" htmlFor="seats">Places</label>
          <input className="input" id="seats" name="seats" type="number" min={1} max={9} defaultValue={car?.seats ?? 5} required />
        </div>
        <div>
          <label className="label" htmlFor="transmission">Boîte de vitesses</label>
          <select className="input" id="transmission" name="transmission" defaultValue={car?.transmission ?? "Manuelle"}>
            {TRANSMISSIONS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="fuel">Carburant</label>
          <select className="input" id="fuel" name="fuel" defaultValue={car?.fuel ?? "Essence"}>
            {FUELS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Description ({MIN_DESCRIPTION} caractères minimum)</label>
        <textarea className="input min-h-28" id="description" name="description" maxLength={2000} minLength={MIN_DESCRIPTION} required
          placeholder="État, équipements, conditions (non-fumeur, animaux…)" defaultValue={car?.description} />
      </div>
      <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
        <input type="checkbox" name="instantBooking" className="mt-1 h-4 w-4" defaultChecked={car ? !!car.instant_booking : true} />
        <span>
          <span className="font-semibold">⚡ Réservation instantanée (recommandé)</span>
          <span className="block text-sm text-slate-500">
            Les réservations payées sont acceptées automatiquement : vous n&apos;avez rien à valider. Bloquez simplement
            les dates où la voiture n&apos;est pas disponible. Décochez pour accepter ou refuser chaque demande vous-même.
          </span>
        </span>
      </label>
      <div>
        <label className="label" htmlFor="photos">
          {car ? "Ajouter des photos" : `Photos (${MIN_PHOTOS} minimum : extérieur, intérieur, tableau de bord)`} · JPG, PNG ou WebP, 5 Mo max chacune
        </label>
        <input className="input" id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple required={!car} />
      </div>
      <button className="btn">{submitLabel}</button>
    </form>
  );
}
