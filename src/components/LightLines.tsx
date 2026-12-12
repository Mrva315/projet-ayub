/*
 * Fond des sections sombres : un halo bleuté immobile et discret,
 * comme l'éclairage d'un tableau de bord la nuit. Aucune animation.
 */
export default function LightLines({ className = "" }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      <div className="absolute -top-1/3 left-1/4 h-[80%] w-[60%] rounded-full bg-brand-500/10 blur-[140px]" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-500/25 to-transparent" />
    </div>
  );
}
