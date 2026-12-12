import { SITE_NAME } from "@/lib/site";

/** Emblème MTL Location : une clé de voiture stylisée dans un carré violet. */
export function LogoMark({ size = 36, className = "", id = "mtl-g" }: { size?: number; className?: string; id?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b17b8" />
          <stop offset="0.55" stopColor="#8b3dff" />
          <stop offset="1" stopColor="#c45cff" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      {/* Route qui file vers l'horizon */}
      <path d="M17 40 L22 25 h4 L31 40 Z" fill="#ffffff" opacity="0.22" />
      <path d="M24 29 v3 M24 35 v3" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
      {/* Voiture vue de face */}
      <path
        d="M13.5 22 L16 14.5 Q16.8 12 19.5 12 h9 Q31.2 12 32 14.5 L34.5 22 Q36 22.6 36 24.5 V28 Q36 29 35 29 H13 Q12 29 12 28 V24.5 Q12 22.6 13.5 22 Z"
        fill="#ffffff"
      />
      <path d="M16.2 21 L18 15.6 Q18.4 14.5 19.7 14.5 h8.6 Q29.6 14.5 30 15.6 L31.8 21 Z" fill="#7425e6" opacity="0.85" />
      <circle cx="16.5" cy="25" r="1.7" fill="#7425e6" />
      <circle cx="31.5" cy="25" r="1.7" fill="#7425e6" />
      <rect x="14" y="29" width="4" height="3" rx="1" fill="#ffffff" />
      <rect x="30" y="29" width="4" height="3" rx="1" fill="#ffffff" />
    </svg>
  );
}

/** Logo complet : emblème + nom du site. */
export default function Logo({ size = 36, light = false, id }: { size?: number; light?: boolean; id?: string }) {
  const [first, ...rest] = SITE_NAME.split(" ");
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} id={id} />
      <span className={`text-lg leading-none font-extrabold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
        <span className={light ? "text-violet-clair" : "text-violet-anime"}>{first}</span>
        {rest.length > 0 && <span className="font-semibold"> {rest.join(" ")}</span>}
      </span>
    </span>
  );
}
