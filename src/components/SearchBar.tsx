import { todayIso } from "@/lib/format";

/** Barre de recherche principale : ville + dates. */
export default function SearchBar({
  city = "",
  start = "",
  end = "",
  hidden = {},
}: {
  city?: string;
  start?: string;
  end?: string;
  hidden?: Record<string, string>;
}) {
  const today = todayIso();
  return (
    <form action="/recherche" className="grid gap-3 rounded-2xl bg-white p-3 shadow-lg sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] [&>div]:min-w-0">
      {Object.entries(hidden).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <div className="sm:col-span-2 lg:col-span-1">
        <label className="label px-1" htmlFor="ville">Où ?</label>
        <input className="input" id="ville" name="ville" placeholder="Paris, Lyon, Marseille…" defaultValue={city} />
      </div>
      <div>
        <label className="label px-1" htmlFor="debut">Retrait</label>
        <input className="input" id="debut" name="debut" type="date" min={today} defaultValue={start} />
      </div>
      <div>
        <label className="label px-1" htmlFor="fin">Retour</label>
        <input className="input" id="fin" name="fin" type="date" min={today} defaultValue={end} />
      </div>
      <div className="flex items-end sm:col-span-2 lg:col-span-1">
        <button className="btn h-[38px] w-full px-6">Rechercher</button>
      </div>
    </form>
  );
}
