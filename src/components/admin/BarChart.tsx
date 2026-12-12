"use client";

import { useState } from "react";

/*
 * Histogramme simple (une seule série) pour le tableau de bord admin.
 * Barres fines arrondies en haut, posées sur l'axe, 2 px d'écart ; grille discrète ;
 * info-bulle au survol (zone de survol = toute la colonne) ; tableau des valeurs à déplier.
 */

type Datum = { label: string; value: number };

const W = 640;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 26, left: 52 };
const BAR = "#2aa9de"; // validé sur le fond sombre (contraste ≥ 3:1, plage de luminosité)

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

export default function BarChart({
  data, title, format, unit,
}: {
  data: Datum[];
  title: string;
  format: "euros" | "count";
  unit: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const fmt = (v: number) =>
    format === "euros"
      ? (v / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: v % 100 ? 2 : 0 })
      : v.toLocaleString("fr-FR");
  const peak = Math.max(0, ...data.map((d) => d.value));
  // Axe lisible : au moins 10 € pour les montants, au moins 2 pour les nombres (graduations entières).
  const max = niceMax(Math.max(peak, format === "euros" ? 1000 : 2));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / data.length;
  const barW = Math.max(2, Math.min(28, step - 2));
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const ticks = format === "count" && max % 2 ? [0, max] : [0, max / 2, max];
  const labelEvery = Math.ceil(data.length / 8);
  const total = data.reduce((s, d) => s + d.value, 0);
  const h = hover !== null ? data[hover] : null;

  return (
    <figure className="card p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-slate-500">Total : <strong className="text-slate-900">{fmt(total)}</strong></span>
      </figcaption>

      {total === 0 ? (
        <p className="mt-3 grid h-40 place-items-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
          Pas encore de données sur cette période.
        </p>
      ) : (
      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${title}, total ${fmt(total)}`}
          onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#232328" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill="#8f8f98">
                {fmt(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = PAD.left + i * step + (step - barW) / 2;
            const top = y(d.value);
            const bh = PAD.top + plotH - top;
            const r = Math.min(4, barW / 2, bh);
            return (
              <g key={d.label + i}>
                {d.value > 0 && (
                  <path
                    d={`M${x},${top + bh} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${top + bh} Z`}
                    fill={BAR}
                    opacity={hover === null || hover === i ? 1 : 0.45}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text x={PAD.left + i * step + step / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#8f8f98">{d.label}</text>
                )}
                {/* zone de survol : toute la colonne */}
                <rect x={PAD.left + i * step} y={PAD.top} width={step} height={plotH} fill="transparent"
                  onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} />
              </g>
            );
          })}
          <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="#3a3a42" strokeWidth={1} />
        </svg>

        {h && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-300 bg-black px-3 py-2 text-xs shadow-lg"
            style={{ left: `${((PAD.left + hover * step + step / 2) / W) * 100}%` }}
          >
            <div className="text-slate-500">{h.label}</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ background: BAR }} />
              {fmt(h.value)} {unit}
            </div>
          </div>
        )}
      </div>
      )}

      {total > 0 && (
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-slate-500 hover:text-slate-800">Voir les valeurs en tableau</summary>
        <div className="mt-2 max-h-60 overflow-y-auto">
          <table className="w-full text-left">
            <tbody className="divide-y divide-slate-100">
              {data.map((d, i) => (
                <tr key={d.label + i}><td className="py-1 text-slate-500">{d.label}</td><td className="py-1 text-right tabular-nums">{fmt(d.value)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      )}
    </figure>
  );
}
