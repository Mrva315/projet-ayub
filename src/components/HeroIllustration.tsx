/** Illustration de la page d'accueil : une voiture sur la route, entourée des garanties du site. */
export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-md select-none" aria-hidden>
      <div className="absolute inset-6 rounded-full bg-fuchsia-400/30 blur-3xl" />
      <svg viewBox="0 0 400 300" className="relative w-full drop-shadow-2xl">
        <defs>
          <linearGradient id="hero-road" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="hero-car" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#efe6ff" />
          </linearGradient>
        </defs>
        <circle cx="300" cy="70" r="34" fill="#fde68a" opacity="0.9" />
        <path d="M0 190 Q100 150 200 175 T400 165 V300 H0 Z" fill="#ffffff" opacity="0.08" />
        <path d="M150 300 L190 150 H210 L250 300 Z" fill="url(#hero-road)" />
        <path d="M200 165 v12 M200 192 v16 M200 225 v22 M200 265 v30" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        <g transform="translate(70 150)">
          <path d="M18 70 L36 40 Q46 24 66 24 H160 Q178 24 194 40 L214 62 L238 66 Q252 70 252 84 V92 Q252 98 246 98 H14 Q6 98 6 90 V82 Q6 72 18 70 Z" fill="url(#hero-car)" />
          <path d="M60 32 H108 V60 H40 Z M116 32 H158 Q170 32 182 44 L194 60 H116 Z" fill="#7425e6" opacity="0.85" />
          <rect x="226" y="72" width="18" height="8" rx="4" fill="#fde68a" />
          <circle cx="62" cy="98" r="22" fill="#1e1b2e" /><circle cx="62" cy="98" r="9" fill="#d8ccff" />
          <circle cx="196" cy="98" r="22" fill="#1e1b2e" /><circle cx="196" cy="98" r="9" fill="#d8ccff" />
        </g>
      </svg>
      <Badge className="top-4 -left-2 sm:-left-6" icon="✅" title="Permis vérifié" sub="Chaque locataire" />
      <Badge className="top-24 -right-2 sm:-right-6" icon="🔒" title="Paiement sécurisé" sub="Par Stripe" />
      <Badge className="bottom-2 left-6" icon="⭐" title="Avis vérifiés" sub="Après chaque location" />
    </div>
  );
}

function Badge({ className, icon, title, sub }: { className: string; icon: string; title: string; sub: string }) {
  return (
    <div className={`absolute flex items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 text-slate-900 shadow-xl shadow-black/20 ${className}`}>
      <span className="text-lg">{icon}</span>
      <span className="leading-tight">
        <span className="block text-xs font-bold">{title}</span>
        <span className="block text-[11px] text-slate-500">{sub}</span>
      </span>
    </div>
  );
}
