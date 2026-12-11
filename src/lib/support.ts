export const TICKET_CATEGORIES = [
  "Question",
  "Retour / suggestion",
  "Problème avec une réservation",
  "Paiement",
  "Mon compte",
  "Autre",
] as const;

export const TICKET_STATUS_LABEL: Record<string, string> = {
  open: "En attente de réponse",
  answered: "Répondu",
  closed: "Résolu",
};
