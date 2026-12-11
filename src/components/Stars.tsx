/** Affiche une note sur 5 avec des étoiles. */
export function Stars({ rating, size = "text-base" }: { rating: number; size?: string }) {
  const full = Math.round(rating);
  return (
    <span className={`${size} tracking-tight`} aria-label={`${rating.toFixed(1)} sur 5`}>
      <span className="text-amber-400">{"★".repeat(full)}</span>
      <span className="text-slate-300">{"★".repeat(5 - full)}</span>
    </span>
  );
}

/** « ★ 4,8 (12 avis) » ou « Nouveau » s'il n'y a pas encore d'avis. */
export function RatingSummary({ avg, count }: { avg: number | null; count: number }) {
  if (!count || avg == null) {
    return <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Nouveau</span>;
  }
  return (
    <span className="text-sm font-semibold text-slate-800">
      <span className="text-amber-400">★</span> {avg.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
      <span className="font-normal text-slate-500"> ({count} avis)</span>
    </span>
  );
}

/** Sélecteur de note 1 à 5 (fonctionne sans JavaScript). */
export function StarInput({ name = "rating" }: { name?: string }) {
  return (
    <div className="star-input flex flex-row-reverse justify-end gap-1 text-3xl">
      {[5, 4, 3, 2, 1].map((n) => (
        <label key={n} className="cursor-pointer text-slate-300 transition" title={`${n}/5`}>
          <input type="radio" name={name} value={n} required className="sr-only" />
          <span aria-label={`${n} étoile${n > 1 ? "s" : ""}`}>★</span>
        </label>
      ))}
    </div>
  );
}
