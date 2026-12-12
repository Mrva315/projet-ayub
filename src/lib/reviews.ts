import { all, get } from "./db";
import { addDaysIso, todayIso } from "./format";

/** Délai pour laisser un avis après la fin de la location. */
export const REVIEW_WINDOW_DAYS = 14;

export type ReviewRow = {
  id: number; rating: number; comment: string; created_at: string; direction: string;
  author_id: number; author_name: string; author_avatar: string | null;
};

export function canReview(b: { status: string; end_date: string }) {
  return b.status === "completed" && todayIso() <= addDaysIso(b.end_date, REVIEW_WINDOW_DAYS);
}

/** Note moyenne et nombre d'avis d'une voiture (avis laissés par les locataires). */
export function carRating(carId: number) {
  return get<{ avg: number | null; count: number }>(
    "SELECT AVG(rating) AS avg, COUNT(*) AS count FROM reviews WHERE car_id = ? AND direction = 'renter_to_owner' AND hidden = 0",
    carId,
  )!;
}

/** Note moyenne reçue par un membre (en tant que propriétaire ou locataire). */
export function userRating(userId: number) {
  return get<{ avg: number | null; count: number }>(
    "SELECT AVG(rating) AS avg, COUNT(*) AS count FROM reviews WHERE target_id = ? AND hidden = 0",
    userId,
  )!;
}

export function carReviews(carId: number, limit = 20) {
  return all<ReviewRow>(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.direction, r.author_id, u.name AS author_name, u.avatar AS author_avatar
     FROM reviews r JOIN users u ON u.id = r.author_id
     WHERE r.car_id = ? AND r.direction = 'renter_to_owner' AND r.hidden = 0
     ORDER BY r.id DESC LIMIT ?`,
    carId, limit,
  );
}

export function userReviews(userId: number, limit = 20) {
  return all<ReviewRow>(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.direction, r.author_id, u.name AS author_name, u.avatar AS author_avatar
     FROM reviews r JOIN users u ON u.id = r.author_id
     WHERE r.target_id = ? AND r.hidden = 0 ORDER BY r.id DESC LIMIT ?`,
    userId, limit,
  );
}

/** Sous-requêtes SQL réutilisables pour afficher la note sur les cartes de voitures. */
export const CAR_RATING_SQL = `
  (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.car_id = c.id AND rv.direction = 'renter_to_owner' AND rv.hidden = 0) AS rating,
  (SELECT COUNT(*) FROM reviews rv WHERE rv.car_id = c.id AND rv.direction = 'renter_to_owner' AND rv.hidden = 0) AS reviews_count`;

/** Derniers bons avis de locataires (page d'accueil). Uniquement de vrais avis laissés sur le site. */
export function recentGoodReviews(limit = 3) {
  return all<ReviewRow & { brand: string | null; model: string | null; city: string | null }>(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.direction, r.author_id, u.name AS author_name, u.avatar AS author_avatar,
            c.brand, c.model, c.city
     FROM reviews r JOIN users u ON u.id = r.author_id LEFT JOIN cars c ON c.id = r.car_id
     WHERE r.direction = 'renter_to_owner' AND r.hidden = 0 AND r.rating >= 4 AND length(r.comment) >= 20
     ORDER BY r.id DESC LIMIT ?`,
    limit,
  );
}
