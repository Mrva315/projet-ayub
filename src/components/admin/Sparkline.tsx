/* Mini-courbe (sans axes) pour les cartes de chiffres clés. */
export default function Sparkline({ values, color = "#2aa9de" }: { values: number[]; color?: string }) {
  const W = 120;
  const H = 32;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? W / (values.length - 1) : W;
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(H - 2 - (v / max) * (H - 4)).toFixed(1)}`).join(" ");
  if (values.every((v) => v === 0)) {
    return <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-28" aria-hidden><line x1={0} x2={W} y1={H - 2} y2={H - 2} stroke="#3a3a42" strokeDasharray="3 3" /></svg>;
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-28" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
