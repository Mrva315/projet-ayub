import { addDaysIso, todayIso } from "./format";

export type InspectionKind = "depart" | "retour";

export const INSPECTION_LABEL: Record<InspectionKind, string> = {
  depart: "État des lieux de départ",
  retour: "État des lieux de retour",
};

export const FUEL_LEVELS = ["Vide", "1/4", "1/2", "3/4", "Plein"] as const;

/** Conseils affichés au propriétaire avant de filmer / photographier. */
export const INSPECTION_CHECKLIST = [
  "Les 4 côtés de la voiture (avant, arrière, gauche, droite)",
  "Gros plan sur chaque rayure, bosse ou impact existant",
  "Le compteur (kilométrage) et la jauge de carburant ou de batterie",
  "L'intérieur : sièges, tableau de bord, coffre",
  "Astuce : une vidéo en faisant le tour de la voiture est la meilleure preuve",
];

type B = { status: string; start_date: string; end_date: string };

/** Le départ se fait de la veille du retrait jusqu'à la fin de la location. */
export function canSubmitDepart(b: B) {
  const t = todayIso();
  return b.status === "accepted" && t >= addDaysIso(b.start_date, -1) && t <= b.end_date;
}

/** Le retour se fait à partir du début de la location et jusqu'à 7 jours après la fin. */
export function canSubmitRetour(b: B) {
  const t = todayIso();
  return ["accepted", "completed"].includes(b.status) && t >= b.start_date && t <= addDaysIso(b.end_date, 7);
}
