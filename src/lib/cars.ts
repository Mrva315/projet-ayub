import "server-only";
import { all, get, type Car } from "./db";
import type { CarListItem } from "@/components/CarCard";
import { CAR_RATING_SQL } from "./reviews";

const FIRST_PHOTO = `(SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.id LIMIT 1) AS photo`;

export type SearchFilters = {
  city?: string;
  start?: string;
  end?: string;
  maxPrice?: number; // en centimes
  brand?: string;
  category?: string;
  sort?: "prix" | "prix-desc" | "recent" | "note";
};

/**
 * Une voiture est libre sur [start, end) si aucune réservation en attente/acceptée
 * ni aucune indisponibilité posée par le propriétaire ne chevauche ces dates.
 */
const AVAILABLE = `
  NOT EXISTS (SELECT 1 FROM bookings b WHERE b.car_id = c.id
              AND b.status IN ('awaiting_payment','pending','accepted')
              AND b.start_date < ? AND b.end_date > ?)
  AND NOT EXISTS (SELECT 1 FROM unavailability u WHERE u.car_id = c.id
              AND u.start_date < ? AND u.end_date > ?)`;

export function searchCars(f: SearchFilters): CarListItem[] {
  const where = ["c.status = 'approved'", "owner.suspended = 0"];
  const params: (string | number)[] = [];

  if (f.city) {
    where.push("c.city LIKE ?");
    params.push(`%${f.city}%`);
  }
  if (f.brand) {
    where.push("c.brand = ?");
    params.push(f.brand);
  }
  if (f.category) {
    where.push("c.category = ?");
    params.push(f.category);
  }
  if (f.maxPrice) {
    where.push("c.price_per_day <= ?");
    params.push(f.maxPrice);
  }
  if (f.start && f.end) {
    where.push(AVAILABLE);
    params.push(f.end, f.start, f.end, f.start);
  }

  const order =
    f.sort === "prix"
      ? "c.price_per_day ASC"
      : f.sort === "prix-desc"
        ? "c.price_per_day DESC"
        : f.sort === "note"
          ? "rating IS NULL, rating DESC, reviews_count DESC"
          : "c.created_at DESC, c.id DESC";

  return all<CarListItem>(
    `SELECT c.*, ${FIRST_PHOTO}, ${CAR_RATING_SQL}
     FROM cars c JOIN users owner ON owner.id = c.owner_id
     WHERE ${where.join(" AND ")}
     ORDER BY ${order}`,
    ...params,
  );
}

export function isCarAvailable(carId: number, start: string, end: string): boolean {
  const row = get<{ ok: number }>(
    `SELECT 1 AS ok FROM cars c WHERE c.id = ? AND ${AVAILABLE}`,
    carId,
    end,
    start,
    end,
    start,
  );
  return !!row;
}

export function getCar(id: number) {
  return get<Car & { owner_name: string; owner_since: string; owner_suspended: number; owner_avatar: string | null }>(
    `SELECT c.*, u.name AS owner_name, u.created_at AS owner_since, u.suspended AS owner_suspended, u.avatar AS owner_avatar
     FROM cars c JOIN users u ON u.id = c.owner_id WHERE c.id = ?`,
    id,
  );
}

export function getCarPhotos(carId: number) {
  return all<{ id: number; filename: string }>(
    "SELECT id, filename FROM car_photos WHERE car_id = ? ORDER BY id",
    carId,
  );
}

/** Périodes déjà prises (réservations + indisponibilités), à partir d'aujourd'hui. */
export function getBusyPeriods(carId: number, fromIso: string) {
  return all<{ start_date: string; end_date: string; kind: string }>(
    `SELECT start_date, end_date, 'reservation' AS kind FROM bookings
       WHERE car_id = ? AND status IN ('awaiting_payment','pending','accepted') AND end_date > ?
     UNION ALL
     SELECT start_date, end_date, 'indisponible' AS kind FROM unavailability
       WHERE car_id = ? AND end_date > ?
     ORDER BY start_date`,
    carId,
    fromIso,
    carId,
    fromIso,
  );
}

export function listBrands(): string[] {
  return all<{ brand: string }>(
    "SELECT DISTINCT brand FROM cars WHERE status = 'approved' ORDER BY brand",
  ).map((r) => r.brand);
}

export function listCities(): string[] {
  return all<{ city: string }>(
    "SELECT DISTINCT city FROM cars WHERE status = 'approved' ORDER BY city",
  ).map((r) => r.city);
}

export function carsOfOwner(ownerId: number) {
  return all<CarListItem & { status: string; bookings_count: number }>(
    `SELECT c.*, ${FIRST_PHOTO}, ${CAR_RATING_SQL},
       (SELECT COUNT(*) FROM bookings b WHERE b.car_id = c.id) AS bookings_count
     FROM cars c WHERE c.owner_id = ? ORDER BY c.id DESC`,
    ownerId,
  );
}
