import { addDaysIso, todayIso } from "./format";

export const DISPUTE_REASONS = [
  "Dégâts sur la voiture",
  "Retard de restitution",
  "Propreté",
  "Carburant / kilométrage",
  "Voiture non conforme à l'annonce",
  "Demande de remboursement",
  "Autre",
] as const;

export const DISPUTE_STATUS_LABEL: Record<string, string> = {
  open: "Ouvert",
  in_progress: "En cours d'examen",
  resolved: "Résolu",
  rejected: "Clôturé sans suite",
};

/** Délai pour ouvrir un litige après la fin de la location. */
export const DISPUTE_WINDOW_DAYS = 7;

/** Un litige peut être ouvert dès le début de la location et jusqu'à 7 jours après la fin. */
export function canOpenDispute(b: { status: string; start_date: string; end_date: string }) {
  const today = todayIso();
  return (
    ["accepted", "completed"].includes(b.status) &&
    b.start_date <= today &&
    today <= addDaysIso(b.end_date, DISPUTE_WINDOW_DAYS)
  );
}
