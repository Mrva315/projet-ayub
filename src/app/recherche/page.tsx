import CarCard from "@/components/CarCard";
import SearchBar from "@/components/SearchBar";
import { Alert } from "@/components/ui";
import { listBrands, searchCars, type SearchFilters } from "@/lib/cars";
import { CATEGORIES, countDays, isIsoDate, todayIso } from "@/lib/format";

export const metadata = { title: "Rechercher une voiture" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function SearchPage({ searchParams }: PageProps<"/recherche">) {
  const sp = await searchParams;
  const ville = one(sp.ville).trim();
  const debut = one(sp.debut);
  const fin = one(sp.fin);
  const prixMax = one(sp.prixMax);
  const marque = one(sp.marque);
  const categorie = one(sp.categorie);
  const tri = one(sp.tri);

  let dateError = "";
  let datesOk = false;
  if (debut || fin) {
    if (!isIsoDate(debut) || !isIsoDate(fin)) dateError = "Choisissez une date de retrait et une date de retour.";
    else if (debut < todayIso()) dateError = "La date de retrait est déjà passée.";
    else if (fin <= debut) dateError = "La date de retour doit être après la date de retrait.";
    else datesOk = true;
  }

  const filters: SearchFilters = {
    city: ville || undefined,
    start: datesOk ? debut : undefined,
    end: datesOk ? fin : undefined,
    maxPrice: Number(prixMax) > 0 ? Math.round(Number(prixMax) * 100) : undefined,
    brand: marque || undefined,
    category: categorie || undefined,
    sort: tri === "prix" || tri === "prix-desc" || tri === "note" ? tri : "recent",
  };
  const cars = searchCars(filters);
  const brands = listBrands();
  const days = datesOk ? countDays(debut, fin) : 0;
  const carQuery = datesOk ? `?debut=${debut}&fin=${fin}` : "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <SearchBar city={ville} start={debut} end={fin} hidden={{ prixMax, marque, categorie, tri }} />
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <form action="/recherche" className="card space-y-4 p-5">
            <input type="hidden" name="ville" value={ville} />
            <input type="hidden" name="debut" value={debut} />
            <input type="hidden" name="fin" value={fin} />
            <h2 className="font-semibold">Filtres</h2>
            <div>
              <label className="label" htmlFor="prixMax">Prix max / jour (€)</label>
              <input className="input" id="prixMax" name="prixMax" type="number" min={0} defaultValue={prixMax} />
            </div>
            <div>
              <label className="label" htmlFor="marque">Marque</label>
              <select className="input" id="marque" name="marque" defaultValue={marque}>
                <option value="">Toutes</option>
                {brands.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="categorie">Catégorie</label>
              <select className="input" id="categorie" name="categorie" defaultValue={categorie}>
                <option value="">Toutes</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="tri">Trier par</label>
              <select className="input" id="tri" name="tri" defaultValue={tri}>
                <option value="">Plus récentes</option>
                <option value="prix">Prix croissant</option>
                <option value="prix-desc">Prix décroissant</option>
                <option value="note">Mieux notées</option>
              </select>
            </div>
            <button className="btn w-full">Appliquer</button>
          </form>
        </aside>
        <section>
          <Alert message={dateError} />
          <p className="mb-4 text-sm text-slate-500">
            {cars.length} voiture{cars.length > 1 ? "s" : ""} disponible{cars.length > 1 ? "s" : ""}
            {ville && <> à <strong className="text-slate-800">{ville}</strong></>}
            {datesOk && <> pour <strong className="text-slate-800">{days} jour{days > 1 ? "s" : ""}</strong></>}
          </p>
          {cars.length === 0 ? (
            <div className="card p-10 text-center text-slate-500">
              Aucune voiture ne correspond. Essayez d&apos;autres dates ou retirez des filtres.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {cars.map((car) => <CarCard key={car.id} car={car} query={carQuery} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
