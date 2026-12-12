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
      className={`relative grid h-full w-full place-items-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 50% 15%, #ffffff 0%, ${color}1f 55%, ${color}40 100%)` }}
      role="img"
      aria-label={alt}
    >
      <svg viewBox="0 0 160 80" className="w-3/5" aria-hidden>
        <ellipse cx="80" cy="66" rx="66" ry="5" fill="#0f172a" opacity="0.18" />
        {/* Carrosserie */}
        <path d="M14 52 Q12 44 20 42 L40 38 L56 24 Q62 19 72 19 H104 Q114 19 122 26 L134 38 L146 41 Q152 43 152 50 V56 Q152 60 148 60 H18 Q14 60 14 56 Z" fill={color} />
        {/* Reflet */}
        <path d="M24 44 L42 41 L58 28 Q63 24 72 24 H104 Q110 24 116 29 L126 39" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
        {/* Vitres */}
        <path d="M60 27 Q64 23 72 23 H86 V38 H46 Z" fill="#e0f2fe" opacity="0.9" />
        <path d="M90 23 H103 Q111 23 117 29 L126 38 H90 Z" fill="#e0f2fe" opacity="0.9" />
        {/* Phares */}
        <rect x="140" y="44" width="9" height="4" rx="2" fill="#fde68a" />
        <rect x="15" y="45" width="6" height="4" rx="2" fill="#fca5a5" />
        {/* Roues */}
        <circle cx="44" cy="60" r="11" fill="#1e1b2e" /><circle cx="44" cy="60" r="5" fill="#cbd5e1" />
        <circle cx="122" cy="60" r="11" fill="#1e1b2e" /><circle cx="122" cy="60" r="5" fill="#cbd5e1" />
      </svg>
      <span className="absolute bottom-2 left-2 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-slate-500">Photo à venir</span>
    </div>
  );
}
