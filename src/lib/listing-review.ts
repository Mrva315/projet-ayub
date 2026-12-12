import "server-only";
import { all, get, run } from "./db";
import { maskContactDetails } from "./moderation";
import { carModerated, carNeedsReview } from "./notifications";

/*
 * Validation automatique des annonces.
 * Chaque annonce en attente est contrôlée ; si tout est bon, elle est mise en ligne sans action de l'admin.
 * Sinon elle reste « en attente » et l'admin reçoit un email avec les points à vérifier.
 * Une annonce déjà refusée par l'admin n'est jamais validée automatiquement : c'est lui qui la revoit.
 */

/** Prix par jour plausibles (en euros), selon la catégorie. */
const PRICE_RANGE: Record<string, [number, number]> = {
  Luxe: [40, 1000],
  Cabriolet: [25, 600],
  Utilitaire: [15, 300],
};
const DEFAULT_RANGE: [number, number] = [10, 400];
const MIN_YEAR = 1995;
/** Une annonce n'est jamais publiée sans au moins ce nombre de photos… */
export const MIN_PHOTOS = 3;
/** …ni sans une vraie description. */
export const MIN_DESCRIPTION = 30;
/** Mots qui signalent une annonce de test, d'arnaque ou hors sujet. */
const SUSPICIOUS = /\b(arnaque|western union|mandat cash|crypto|bitcoin|paypal|virement direct|hors plateforme|whatsapp|telegram)\b/i;

type CarForReview = {
  id: number; brand: string; model: string; year: number; category: string; city: string; price_per_day: number;
  description: string; owner_suspended: number; photos: number;
};

/** Liste des problèmes d'une annonce (vide = annonce correcte). */
export function listingProblems(c: CarForReview): string[] {
  const problems: string[] = [];
  if (c.photos < MIN_PHOTOS) problems.push(c.photos === 0 ? `aucune photo (${MIN_PHOTOS} minimum)` : `seulement ${c.photos} photo(s) sur ${MIN_PHOTOS} minimum`);
  if (c.description.trim().length < MIN_DESCRIPTION) problems.push(`description trop courte (${MIN_DESCRIPTION} caractères minimum)`);
  if (c.brand.trim().length < 2 || c.model.trim().length < 1) problems.push("marque ou modèle incomplet");
  if (c.year < MIN_YEAR) problems.push(`voiture antérieure à ${MIN_YEAR}`);
  if (c.city.trim().length < 2) problems.push("ville manquante");
  const [min, max] = PRICE_RANGE[c.category] ?? DEFAULT_RANGE;
  const price = c.price_per_day / 100;
  if (price < min || price > max) problems.push(`prix inhabituel pour un(e) ${c.category} (${price} €/jour, attendu entre ${min} et ${max} €)`);
  const text = `${c.brand} ${c.model} ${c.description}`;
  if (maskContactDetails(text) !== text) problems.push("numéro de téléphone ou email dans l'annonce");
  if (SUSPICIOUS.test(text)) problems.push("mots suspects dans l'annonce");
  if (c.owner_suspended) problems.push("compte du propriétaire suspendu");
  return problems;
}

const REVIEW_SELECT = `SELECT c.id, c.brand, c.model, c.year, c.category, c.city, c.price_per_day, c.description, c.review_note AS reviewed_reason,
            u.suspended AS owner_suspended, (SELECT COUNT(*) FROM car_photos p WHERE p.car_id = c.id) AS photos
     FROM cars c JOIN users u ON u.id = c.owner_id`;

/** Problèmes actuels d'une annonce (vide = elle peut être publiée). Sert aussi à bloquer la validation manuelle. */
export function problemsForCar(carId: number): string[] {
  const c = get<CarForReview>(`${REVIEW_SELECT} WHERE c.id = ?`, carId);
  return c ? listingProblems(c) : ["annonce introuvable"];
}

function loadPending(carId?: number) {
  return all<CarForReview & { reviewed_reason: string | null }>(
    `${REVIEW_SELECT}
     WHERE c.status = 'pending' AND c.manual_review = 0 ${carId ? "AND c.id = ?" : ""}`, ...(carId ? [carId] : []));
}

/**
 * Contrôle une annonce (ou toutes les annonces en attente) : met en ligne celles qui sont correctes.
 * Renvoie le nombre d'annonces mises en ligne.
 */
export async function autoReviewListings(carId?: number): Promise<number> {
  let approved = 0;
  for (const c of loadPending(carId)) {
    const problems = listingProblems(c);
    if (problems.length === 0) {
      run("UPDATE cars SET status = 'approved', review_note = NULL WHERE id = ? AND status = 'pending'", c.id);
      await carModerated(c.id);
      approved++;
      continue;
    }
    const note = problems.join(" ; ");
    if (note === c.reviewed_reason) continue; // déjà signalé à l'admin, on ne renvoie pas l'email
    run("UPDATE cars SET review_note = ? WHERE id = ?", note, c.id);
    await carNeedsReview(c.id, problems);
  }
  return approved;
}
