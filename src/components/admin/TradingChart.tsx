"use client";

import { useState } from "react";

/*
 * Grand graphique « façon trading » du tableau de bord admin.
 * Une seule courbe à la fois (choix de l'indicateur par onglets), trait de 2 px, aire en dégradé,
 * réticule + info-bulle au survol, dernière valeur épinglée à droite, tableau des valeurs à déplier.
 */

export type Series = { label: string; commission: number; volume: number; bookings: number }[];
type Metric = "commission" | "volume" | "bookings";

const METRICS: { key: Metric; label: string; hint: string; money: boolean }[] = [
  { key: "commission", label: "Commissions", hint: "Ce que le site gagne", money: true },
  { key: "volume", label: "Volume", hint: "Montant total des locations", money: true },
  { key: "bookings", label: "Réservations", hint: "Locations confirmées", money: false },
];

const W = 760;
const H = 300;
const PAD = { top: 16, right: 64, bottom: 28, left: 12 };
const LINE = "#2aa9de"; // validé sur le fond sombre
const UP = "#3ddc97";
const DOWN = "#ff6b6b";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

export default function TradingChart({ series, totals, periodLabel }: {
  series: Series;
  totals: Record<Metric, { now: number; before: number }>;
  periodLabel: string;
}) {
  const [metric, setMetric] = useState<Metric>("commission");
  const [hover, setHover] = useState<number | null>(null);
  const m = METRICS.find((x) => x.key === metric)!;
  const fmt = (v: number) =>
    m.money
      ? (v / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: v % 100 ? 2 : 0 })
      : v.toLocaleString("fr-FR");

  const values = series.map((p) => p[metric]);
  const total = totals[metric].now;
  const before = totals[metric].before;
  const diff = before > 0 ? Math.round(((total - before) / before) * 100) : null;
  const max = niceMax(Math.max(...values, m.money ? 1000 : 2));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = series.length > 1 ? plotW / (series.length - 1) : plotW;
  const x = (i: number) => PAD.left + i * step;
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(values.length - 1)},${PAD.top + plotH} L${x(0)},${PAD.top + plotH} Z`;
  const last = values.length - 1;
  const labelEvery = Math.ceil(series.length / 7);
  const empty = values.every((v) => v === 0);
  const h = hover ?? null;

  return (
    <figure className="card overflow-hidden p-0">
      {/* En-tête : indicateur, valeur, variation */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 px-5 pt-4 pb-3">
        <div>
          <div className="flex gap-1" role="tablist" aria-label="Indicateur affiché">
            {METRICS.map((k) => (
              <button key={k.key} role="tab" aria-selected={k.key === metric} onClick={() => setMetric(k.key)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tracking-wide uppercase ${k.key === metric ? "bg-brand-600 text-black" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>
                {k.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">{fmt(total)}</span>
            {diff === null ? (
              <span className="text-xs text-slate-500">{total > 0 ? "nouveau" : "pas encore d'activité"}</span>
            ) : (
              <span className="rounded px-1.5 py-0.5 font-mono text-sm font-semibold tabular-nums"
                style={{ color: diff >= 0 ? UP : DOWN, background: diff >= 0 ? "rgba(61,220,151,.12)" : "rgba(255,107,107,.12)" }}>
                {diff >= 0 ? "▲" : "▼"} {Math.abs(diff)} %
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">{m.hint} · {periodLabel} · comparé à la période d&apos;avant</p>
        </div>
      </div>

      {empty ? (
        <p className="m-5 grid h-56 place-items-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
          Pas encore de données sur cette période. La courbe apparaîtra dès les premières locations.
        </p>
      ) : (
        <div className="relative px-2 pt-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${m.label} : ${fmt(total)} sur ${periodLabel}`}
            onMouseLeave={() => setHover(null)}>
            <defs>
              <linearGradient id="tc-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={LINE} stopOpacity="0.28" />
                <stop offset="100%" stopColor={LINE} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, max / 2, max].map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#1c1c21" strokeDasharray="3 4" />
                <text x={W - PAD.right + 8} y={y(t)} dominantBaseline="middle" fontSize={11} fill="#6c6c75" className="font-mono">
                  {m.money ? fmt(t) : t.toLocaleString("fr-FR")}
                </text>
              </g>
            ))}
            <path d={area} fill="url(#tc-fill)" />
            <path d={line} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

            {/* Dernière valeur épinglée à droite */}
            <line x1={x(last)} x2={W - PAD.right} y1={y(values[last])} y2={y(values[last])} stroke={LINE} strokeDasharray="2 3" opacity={0.6} />
            <rect x={W - PAD.right + 2} y={y(values[last]) - 10} width={PAD.right - 4} height={20} rx={4} fill={LINE} />
            <text x={W - PAD.right + PAD.right / 2} y={y(values[last])} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight={700} fill="#000" className="font-mono">
              {m.money ? (values[last] / 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " €" : values[last]}
            </text>

            {series.map((p, i) => i % labelEvery === 0 && (
              <text key={p.label + i} x={x(i)} y={H - 8} textAnchor="middle" fontSize={11} fill="#6c6c75">{p.label}</text>
            ))}

            {/* Réticule */}
            {h !== null && (
              <g pointerEvents="none">
                <line x1={x(h)} x2={x(h)} y1={PAD.top} y2={PAD.top + plotH} stroke="#8f8f98" strokeDasharray="3 3" />
                <line x1={PAD.left} x2={W - PAD.right} y1={y(values[h])} y2={y(values[h])} stroke="#8f8f98" strokeDasharray="3 3" opacity={0.5} />
                <circle cx={x(h)} cy={y(values[h])} r={5} fill={LINE} stroke="#0a0a0c" strokeWidth={2} />
              </g>
            )}

            {/* Zones de survol : une colonne par point */}
            {series.map((p, i) => (
              <rect key={"h" + i} x={x(i) - step / 2} y={PAD.top} width={Math.max(step, 4)} height={plotH} fill="transparent"
                onMouseEnter={() => setHover(i)} />
            ))}
          </svg>

          {h !== null && (
            <div className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-lg border border-slate-300 bg-black px-3 py-2 text-xs shadow-lg"
              style={{ left: `${(x(h) / W) * 100}%` }}>
              <div className="text-slate-500">{series[h].label}</div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono font-semibold text-slate-900">
                <span className="inline-block h-2 w-2 rounded-sm" style={{ background: LINE }} />
                {fmt(values[h])} {m.money ? "" : "réservation(s)"}
              </div>
            </div>
          )}
        </div>
      )}

      {!empty && (
        <details className="border-t border-slate-200 px-5 py-2 text-sm">
          <summary className="cursor-pointer text-slate-500 hover:text-slate-800">Voir les valeurs en tableau</summary>
          <div className="mt-2 max-h-60 overflow-y-auto">
            <table className="w-full text-left">
              <tbody className="divide-y divide-slate-100">
                {series.map((p, i) => (
                  <tr key={p.label + i}><td className="py-1 text-slate-500">{p.label}</td><td className="py-1 text-right font-mono tabular-nums">{fmt(p[metric])}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}
