"use client";

import Link from "next/link";
import { useState } from "react";

/** Simulateur de gains pour les propriétaires : prix par jour × jours loués, moins la commission. */
export default function EarningsSimulator({ commissionRate }: { commissionRate: number }) {
  const [price, setPrice] = useState(35);
  const [days, setDays] = useState(8);
  const monthly = Math.round(price * days * (1 - commissionRate));
  const fmt = (n: number) => n.toLocaleString("fr-FR") + " €";
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl shadow-black sm:p-8">
      <p className="text-sm font-semibold text-brand-600">Simulateur de gains</p>
      <div className="mt-5 space-y-6">
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="sim-prix" className="text-sm font-medium text-slate-700">Prix par jour</label>
            <span className="text-lg font-bold">{fmt(price)}</span>
          </div>
          <input id="sim-prix" type="range" min={15} max={150} step={5} value={price}
            onChange={(e) => setPrice(Number(e.target.value))} className="mt-2 w-full accent-brand-600" />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="sim-jours" className="text-sm font-medium text-slate-700">Jours loués par mois</label>
            <span className="text-lg font-bold">{days} j</span>
          </div>
          <input id="sim-jours" type="range" min={1} max={25} value={days}
            onChange={(e) => setDays(Number(e.target.value))} className="mt-2 w-full accent-brand-600" />
        </div>
      </div>
      <div className="mt-6 rounded-2xl bg-brand-50 p-5 text-center">
        <p className="text-sm text-slate-600">Vous pourriez gagner environ</p>
        <p className="text-accent mt-1 text-4xl font-extrabold" aria-live="polite">{fmt(monthly)}</p>
        <p className="text-sm text-slate-600">par mois, commission de {Math.round(commissionRate * 100)} % déduite</p>
      </div>
      <Link href="/proprietaire/voitures/nouvelle" className="btn mt-5 w-full py-3 text-base">Publier ma voiture gratuitement</Link>
      <p className="mt-3 text-center text-xs text-slate-400">Estimation indicative : vos gains dépendent de la demande et de vos disponibilités.</p>
    </div>
  );
}
