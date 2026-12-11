/* eslint-disable @next/next/no-img-element */

const COLORS: Record<string, string> = {
  Citadine: "#7425e6",
  Compacte: "#0f9d8a",
  Berline: "#3b3f4a",
  SUV: "#b45309",
  Monospace: "#7c3aed",
  Utilitaire: "#64748b",
  Cabriolet: "#db2777",
  Luxe: "#111827",
};

/** Photo de la voiture, ou une illustration si le propriétaire n'en a pas encore mis. */
export default function CarImage({
  photo,
  category,
  alt,
  className = "",
}: {
  photo?: string | null;
  category: string;
  alt: string;
  className?: string;
}) {
  if (photo) {
    return (
      <img
        src={`/api/photos/${photo}`}
        alt={alt}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  const color = COLORS[category] ?? "#7425e6";
  return (
    <div
      className={`grid h-full w-full place-items-center ${className}`}
      style={{ background: `linear-gradient(135deg, ${color}22, ${color}55)` }}
      role="img"
      aria-label={alt}
    >
      <svg viewBox="0 0 120 50" className="w-1/2" aria-hidden>
        <path
          d="M10 34 L16 22 Q20 14 30 14 L72 14 Q80 14 88 22 L98 30 L108 32 Q114 34 114 40 L114 42 L6 42 L6 38 Q6 34 10 34 Z"
          fill={color}
        />
        <path d="M30 18 L46 18 L46 28 L22 28 Z M50 18 L70 18 Q76 18 82 28 L50 28 Z" fill="#ffffffcc" />
        <circle cx="30" cy="42" r="8" fill="#1f2937" />
        <circle cx="30" cy="42" r="3.5" fill="#e5e7eb" />
        <circle cx="92" cy="42" r="8" fill="#1f2937" />
        <circle cx="92" cy="42" r="3.5" fill="#e5e7eb" />
      </svg>
    </div>
  );
}
