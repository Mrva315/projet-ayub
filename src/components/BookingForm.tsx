"use client";

import { useState } from "react";
import { createBooking } from "@/app/actions/bookings";
import { computePrice, countDays, euros, todayIso } from "@/lib/format";

/** Formulaire de réservation avec calcul du prix en direct. */
export default function BookingForm({
  carId,
  pricePerDay,
  commissionRate,
  defaultStart,
  defaultEnd,
  isLoggedIn,
  isVerified,
  instant,
}: {
  carId: number;
  pricePerDay: number;
  commissionRate: number;
  defaultStart: string;
  defaultEnd: string;
  isLoggedIn: boolean;
  isVerified: boolean;
  instant: boolean;
}) {
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);
  const today = todayIso();
  const days = start && end ? countDays(start, end) : 0;
  const price = days > 0 ? computePrice(pricePerDay, days, commissionRate) : null;

  return (
    <form action={createBooking} className="space-y-4">
      <input type="hidden" name="carId" value={carId} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="start">Retrait</label>
          <input className="input" id="start" name="start" type="date" min={today} value={start}
            onChange={(e) => setStart(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="end">Retour</label>
          <input className="input" id="end" name="end" type="date" min={start || today} value={end}
            onChange={(e) => setEnd(e.target.value)} required />
        </div>
      </div>

      {price && (
        <dl className="space-y-1 rounded-lg bg-slate-50 p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">{euros(pricePerDay)} × {days} jour{days > 1 ? "s" : ""}</dt>
            <dd>{euros(price.total)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{euros(price.total)}</dd>
          </div>
        </dl>
      )}
      {days < 0 || (start && end && days === 0) ? (
        <p className="text-sm text-red-600">La date de retour doit être après la date de retrait.</p>
      ) : null}

      <button className="btn w-full" disabled={!price}>
        {!isLoggedIn ? "Se connecter pour réserver" : isVerified ? (instant ? "Réserver et payer" : "Demander et payer") : "Vérifier mon permis et réserver"}
      </button>
      {isLoggedIn && !isVerified && (
        <p className="text-center text-xs text-slate-500">
          Première location : vous vérifierez d&apos;abord votre permis (2 minutes, une seule fois).
        </p>
      )}
      <p className="text-center text-xs text-slate-500">
        {instant
          ? "Paiement sécurisé : votre réservation est confirmée dès le paiement validé."
          : "Paiement sécurisé : le montant est bloqué sur votre carte et débité seulement si le propriétaire accepte."}
      </p>
    </form>
  );
}
