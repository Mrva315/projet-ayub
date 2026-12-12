import "server-only";
import { all, get } from "./db";
import { addDaysIso, todayIso } from "./format";

/*
 * Chiffres du tableau de bord admin.
 * Une réservation compte comme « confirmée » quand elle est acceptée ou terminée.
 * Les montants sont en centimes.
 */

export const PERIODS = {
  "7j": { label: "7 jours", days: 7 },
  "30j": { label: "30 jours", days: 30 },
  "12m": { label: "12 mois", days: 365 },
} as const;
export type Period = keyof typeof PERIODS;

export const isPeriod = (v: unknown): v is Period => typeof v === "string" && v in PERIODS;

const CONFIRMED = "status IN ('accepted','completed')";

export type Point = { key: string; label: string; commission: number; volume: number; bookings: number };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** Série temporelle (par jour, ou par mois sur 12 mois), avec les trous remplis par des zéros. */
export function timeSeries(period: Period): Point[] {
  const monthly = period === "12m";
  const today = todayIso();
  const keys: string[] = [];
  if (monthly) {
    const [y, m] = today.split("-").map(Number);
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 1));
      keys.push(d.toISOString().slice(0, 7));
    }
  } else {
    for (let i = PERIODS[period].days - 1; i >= 0; i--) keys.push(addDaysIso(today, -i));
  }
  const fmt = monthly ? "%Y-%m" : "%Y-%m-%d";
  const rows = all<{ k: string; commission: number; volume: number; bookings: number }>(
    `SELECT strftime('${fmt}', created_at) AS k, SUM(commission) AS commission, SUM(total) AS volume, COUNT(*) AS bookings
     FROM bookings WHERE ${CONFIRMED} AND strftime('${fmt}', created_at) >= ? GROUP BY k`, keys[0]);
  const byKey = new Map(rows.map((r) => [r.k, r]));
  return keys.map((key) => {
    const r = byKey.get(key);
    const label = monthly
      ? `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(2, 4)}`
      : `${Number(key.slice(8, 10))}/${key.slice(5, 7)}`;
    return { key, label, commission: r?.commission ?? 0, volume: r?.volume ?? 0, bookings: r?.bookings ?? 0 };
  });
}

type Totals = { commission: number; volume: number; bookings: number; users: number };

function totalsBetween(fromDays: number, toDays: number): Totals {
  const range = `created_at >= datetime('now', '-${fromDays} days') AND created_at < datetime('now', '-${toDays} days')`;
  const b = get<{ commission: number; volume: number; bookings: number }>(
    `SELECT COALESCE(SUM(commission),0) AS commission, COALESCE(SUM(total),0) AS volume, COUNT(*) AS bookings
     FROM bookings WHERE ${CONFIRMED} AND ${range}`)!;
  const u = get<{ n: number }>(`SELECT COUNT(*) AS n FROM users WHERE ${range}`)!;
  return { ...b, users: u.n };
}

/** Totaux de la période et de la période précédente (pour l'évolution). */
export function periodTotals(period: Period) {
  const d = PERIODS[period].days;
  return { current: totalsBetween(d, 0), previous: totalsBetween(2 * d, d) };
}

/** Réservations créées sur la période, par statut. */
export function statusBreakdown(period: Period) {
  return all<{ status: string; n: number }>(
    `SELECT status, COUNT(*) AS n FROM bookings
     WHERE created_at >= datetime('now', '-${PERIODS[period].days} days') AND status NOT IN ('awaiting_payment')
     GROUP BY status ORDER BY n DESC`);
}

/** Voitures qui rapportent le plus sur la période. */
export function topCars(period: Period, limit = 5) {
  return all<{ id: number; brand: string; model: string; city: string; owner: string; bookings: number; volume: number; commission: number }>(
    `SELECT c.id, c.brand, c.model, c.city, u.name AS owner, COUNT(*) AS bookings, SUM(b.total) AS volume, SUM(b.commission) AS commission
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users u ON u.id = c.owner_id
     WHERE b.${CONFIRMED} AND b.created_at >= datetime('now', '-${PERIODS[period].days} days')
     GROUP BY c.id ORDER BY volume DESC LIMIT ?`, limit);
}

/** Ce qui attend une action de l'admin. */
export function todo() {
  const n = (sql: string) => get<{ n: number }>(sql)!.n;
  return {
    listings: n("SELECT COUNT(*) AS n FROM cars WHERE status = 'pending'"),
    disputes: n("SELECT COUNT(*) AS n FROM disputes WHERE status IN ('open','in_progress')"),
    tickets: n("SELECT COUNT(*) AS n FROM tickets WHERE status = 'open'"),
    bookings: n("SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending'"),
    identities: n("SELECT COUNT(*) AS n FROM users WHERE identity_status = 'pending'"),
    emailErrors: n("SELECT COUNT(*) AS n FROM emails WHERE status = 'failed' AND created_at >= datetime('now','-7 days')"),
  };
}

/** Chiffres globaux, depuis le début. */
export function allTime() {
  const n = (sql: string) => get<{ n: number }>(sql)!.n;
  return {
    users: n("SELECT COUNT(*) AS n FROM users"),
    cars: n("SELECT COUNT(*) AS n FROM cars WHERE status = 'approved'"),
    commission: n(`SELECT COALESCE(SUM(commission),0) AS n FROM bookings WHERE ${CONFIRMED}`),
    volume: n(`SELECT COALESCE(SUM(total),0) AS n FROM bookings WHERE ${CONFIRMED}`),
  };
}

/** Dernières opérations (réservations), pour le fil « en direct ». */
export function recentActivity(limit = 8) {
  return all<{ id: number; status: string; total: number; commission: number; created_at: string; brand: string; model: string; renter: string }>(
    `SELECT b.id, b.status, b.total, b.commission, b.created_at, c.brand, c.model, u.name AS renter
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users u ON u.id = b.renter_id
     WHERE b.status <> 'awaiting_payment'
     ORDER BY b.id DESC LIMIT ?`, limit);
}

/** Taux d'acceptation des demandes sur la période (acceptées ou terminées / demandes tranchées). */
export function acceptanceRate(period: Period) {
  const r = get<{ ok: number; decided: number }>(
    `SELECT SUM(CASE WHEN status IN ('accepted','completed') THEN 1 ELSE 0 END) AS ok,
            SUM(CASE WHEN status IN ('accepted','completed','declined','expired') THEN 1 ELSE 0 END) AS decided
     FROM bookings WHERE created_at >= datetime('now', '-${PERIODS[period].days} days')`)!;
  return r.decided ? Math.round(((r.ok ?? 0) / r.decided) * 100) : null;
}
