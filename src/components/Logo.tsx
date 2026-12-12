/*
 * Logo MTL Location : monogramme « MTL » blanc qui déborde d'un cercle dégradé bleu glacier (thème cockpit),
 * avec « MTL / LOCATION » en lettres fines à côté. Dessin vectoriel : net à toutes les tailles.
 */

/** Les lettres du monogramme (coordonnées du dessin d'origine). */
const LETTERS = [
  // M
  "M412 270 L500 355 L540 318 L540 360 L500 397 L440 338 L440 503 L412 472 Z",
  "M512 318 H540 V360 H512 Z",
  // T
  "M440 242 H693 L665 270 H468 Z",
  "M562 270 H590 V446 L562 474 Z",
  // L
  "M620 292 H648 V446 H754 L737 474 H620 Z",
];

/** Emblème seul : le cercle et le monogramme. */
export function LogoMark({ size = 40, className = "", id = "mtl-g" }: { size?: number; className?: string; id?: string }) {
  return (
    <svg width={size} height={size} viewBox="368 150 420 420" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0f6f9c" />
          <stop offset="0.55" stopColor="#2aa9de" />
          <stop offset="1" stopColor="#8fdcfa" />
        </linearGradient>
      </defs>
      <circle cx="575" cy="358" r="198" fill={`url(#${id})`} />
      {LETTERS.map((d) => <path key={d} d={d} fill="#ffffff" />)}
    </svg>
  );
}

/** Logo complet : emblème + « MTL » et « LOCATION ». */
export default function Logo({ size = 40, light = false, id }: { size?: number; light?: boolean; id?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} id={id} />
      <span className="flex flex-col leading-none">
        <span className={`text-[1.35rem] font-medium tracking-[0.12em] ${light ? "text-white" : "text-[#8fdcfa]"}`}>MTL</span>
        <span className={`mt-1 text-[0.58rem] font-medium tracking-[0.42em] ${light ? "text-white/80" : "text-[#8fdcfa]"}`}>LOCATION</span>
      </span>
    </span>
  );
}
