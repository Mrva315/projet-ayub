/**
 * Grande voiture de sport vue de profil, utilisée en fond de la page d'accueil
 * et dans l'animation d'entrée. Les roues tournent (CSS .wheel-spin).
 */
export default function HeroCar({ className = "", spin = true, id = "hc" }: { className?: string; spin?: boolean; id?: string }) {
  return (
    <svg viewBox="0 0 900 320" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#e9e2fb" />
          <stop offset="1" stopColor="#a99bd0" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1650" />
          <stop offset="0.6" stopColor="#140a2b" />
          <stop offset="1" stopColor="#3b1d73" />
        </linearGradient>
        <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c45cff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#c45cff" />
          <stop offset="1" stopColor="#c45cff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-shadow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-light`} cx="0" cy="0.5" r="1">
          <stop offset="0" stopColor="#fef3c7" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fef3c7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ombre au sol et faisceau des phares */}
      <ellipse cx="450" cy="292" rx="390" ry="22" fill={`url(#${id}-shadow)`} />
      <path d="M842 196 L900 170 V250 Z" fill={`url(#${id}-light)`} opacity="0.6" />

      <g className="car-float">
        {/* Carrosserie */}
        <path
          d="M60 238 Q52 206 84 196 L214 170 Q262 118 330 98 Q392 82 470 84 Q560 86 628 124 L690 160 L800 176 Q846 184 852 214 L856 240 Q856 256 838 258 L770 260 A72 72 0 0 0 626 260 L318 260 A72 72 0 0 0 174 260 L86 258 Q64 256 60 238 Z"
          fill={`url(#${id}-body)`}
        />
        {/* Ligne de lumière violette le long de la caisse */}
        <path d="M96 222 L840 214" stroke={`url(#${id}-rim)`} strokeWidth="3" strokeLinecap="round" />
        {/* Vitres */}
        <path d="M252 168 Q296 124 346 110 Q392 100 430 100 L436 168 Z" fill={`url(#${id}-glass)`} />
        <path d="M452 100 Q540 100 600 132 L650 164 L458 168 Z" fill={`url(#${id}-glass)`} />
        <path d="M262 160 Q300 126 344 114" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* Montant, poignées, rétroviseur */}
        <rect x="438" y="98" width="12" height="72" rx="4" fill="#d9d0f2" />
        <rect x="378" y="190" width="38" height="7" rx="3.5" fill="#8f80b8" />
        <rect x="560" y="188" width="38" height="7" rx="3.5" fill="#8f80b8" />
        <path d="M232 168 q-18 -2 -22 12 l26 0 Z" fill="#cfc4ee" />
        {/* Phares avant / feux arrière */}
        <path d="M806 184 Q836 190 842 204 L812 204 Q800 196 806 184 Z" fill="#fef3c7" />
        <path d="M66 208 Q74 196 96 194 L98 210 Z" fill="#f472b6" />
        {/* Bas de caisse */}
        <path d="M330 250 L620 250" stroke="#7c6aa8" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Roues */}
      {[246, 698].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="262" r="58" fill="#0b0716" />
          <circle cx={cx} cy="262" r="40" fill="#2b2140" />
          <g className={spin ? "wheel-spin" : ""}>
            <circle cx={cx} cy="262" r="34" fill="#cfc6e8" />
            {[0, 72, 144, 216, 288].map((a) => (
              <rect key={a} x={cx - 4} y={232} width="8" height="30" rx="4" fill="#5b4a85" transform={`rotate(${a} ${cx} 262)`} />
            ))}
            <circle cx={cx} cy="262" r="9" fill="#8b3dff" />
          </g>
        </g>
      ))}
    </svg>
  );
}
