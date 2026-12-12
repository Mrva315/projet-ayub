// Fonctions d'affichage et de calcul partagées (utilisables partout).

export function euros(cents: number): string {
  return (cents / 100).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });
}

export function dateFr(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isIsoDate(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(value + "T00:00:00Z").getTime())
  );
}

/** Nombre de jours de location entre la date de retrait et la date de retour. */
export function countDays(start: string, end: string): number {
  const ms =
    new Date(end + "T00:00:00Z").getTime() -
    new Date(start + "T00:00:00Z").getTime();
  return Math.round(ms / 86_400_000);
}

/**
 * Calcul du prix d'une réservation.
 * Exemple : 50 €/jour × 3 jours = 150 €, commission 15 % = 22,50 €,
 * le propriétaire reçoit 127,50 €.
 */
export function computePrice(
  pricePerDayCents: number,
  days: number,
  commissionRate: number,
) {
  const total = pricePerDayCents * days;
  const commission = Math.round(total * commissionRate);
  return { total, commission, ownerAmount: total - commission };
}

export const CATEGORIES = [
  "Citadine",
  "Compacte",
  "Berline",
  "SUV",
  "Monospace",
  "Utilitaire",
  "Cabriolet",
  "Sportive",
  "Luxe",
] as const;

export const TRANSMISSIONS = ["Manuelle", "Automatique"] as const;
export const FUELS = ["Essence", "Diesel", "Hybride", "Électrique"] as const;

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  awaiting_payment: "Paiement en cours",
  abandoned: "Paiement non finalisé",
  pending: "En attente",
  accepted: "Acceptée",
  declined: "Refusée",
  cancelled: "Annulée",
  completed: "Terminée",
  expired: "Expirée",
};

export const CAR_STATUS_LABEL: Record<string, string> = {
  pending: "En attente de validation",
  approved: "En ligne",
  rejected: "Refusée",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  none: "—",
  authorized: "Montant bloqué",
  paid: "Payé",
  partially_refunded: "Remboursé en partie",
  refunded: "Remboursé",
  released: "Débloqué (non débité)",
};

export const PAYOUT_STATUS_LABEL: Record<string, string> = {
  none: "À venir",
  waiting_account: "En attente de votre compte bancaire",
  paid: "Versé",
};
