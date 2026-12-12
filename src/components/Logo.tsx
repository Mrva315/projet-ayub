import { SITE_NAME } from "@/lib/site";

/** Emblème MTL Location : une voiture sur une route, dans un carré noir graphite à liseré rouge. */
export function LogoMark({ size = 36, className = "", id = "mtl-g" }: { size?: number; className?: string; id?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a2a2e" />
          <stop offset="1" stopColor="#0b0b0c" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="12.25" fill="none" stroke="#ffffff" strokeOpacity="0.08" />
      {/* Route */}
      <path d="M17 40 L22 25 h4 L31 40 Z" fill="#ffffff" opacity="0.14" />
      <path d="M24 29 v3 M24 35 v3" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      {/* Voiture vue de face */}
      <path
        d="M13.5 22 L16 14.5 Q16.8 12 19.5 12 h9 Q31.2 12 32 14.5 L34.5 22 Q36 22.6 36 24.5 V28 Q36 29 35 29 H13 Q12 29 12 28 V24.5 Q12 22.6 13.5 22 Z"
        fill="#ffffff"
      />
      <path d="M16.2 21 L18 15.6 Q18.4 14.5 19.7 14.5 h8.6 Q29.6 14.5 30 15.6 L31.8 21 Z" fill="#18181b" />
      <rect x="14.5" y="24" width="5" height="2.2" rx="1.1" fill="#e32028" />
      <rect x="28.5" y="24" width="5" height="2.2" rx="1.1" fill="#e32028" />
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
        <span className={light ? "text-accent-clair" : "text-accent"}>{first}</span>
        {rest.length > 0 && <span className="font-semibold"> {rest.join(" ")}</span>}
      </span>
    </span>
  );
}
