/*
 * Fond animé : des traînées de lumière (feux arrière rouges, phares blancs)
 * qui traversent l'écran d'un bord à l'autre, comme la circulation de nuit.
 * Uniquement du CSS (aucun JavaScript), désactivé si l'utilisateur a réduit les animations.
 */
const LINES = [
  // haut (%), épaisseur (px), longueur (%), durée (s), délai (s), opacité, sens
  [8, 2, 35, 7, 0, 0.9, 1],
  [16, 1, 22, 5.5, 1.2, 0.6, -1],
  [24, 3, 45, 9, 2.5, 0.8, 1],
  [33, 1, 18, 4.5, 0.6, 0.5, 1],
  [41, 2, 30, 6.5, 3.4, 0.75, -1],
  [50, 4, 55, 11, 1.8, 0.55, 1],
  [58, 1, 25, 5, 4.2, 0.6, -1],
  [66, 2, 40, 8, 0.3, 0.85, 1],
  [74, 3, 28, 6, 2.9, 0.7, -1],
  [82, 1, 20, 4.8, 1.5, 0.55, 1],
  [90, 2, 38, 7.5, 3.8, 0.8, -1],
] as const;

export default function LightLines({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {/* Halo doux pour donner de la profondeur */}
      <div className="absolute -top-1/3 left-1/4 h-[80%] w-[60%] rounded-full bg-brand-600/20 blur-[120px]" />
      {LINES.map(([top, h, w, dur, delay, op, dir], i) => (
        <span
          key={i}
          className={`light-line ${dir < 0 ? "light-line-rev" : ""}`}
          style={{
            top: `${top}%`,
            height: `${h}px`,
            width: `${w}%`,
            opacity: op,
            animationDuration: `${dur}s`,
            animationDelay: `-${delay}s`,
          }}
        />
      ))}
    </div>
  );
}
