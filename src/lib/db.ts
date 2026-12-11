import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "./password";
import { addDaysIso, todayIso } from "./format";

/*
 * Base de données SQLite locale (fichier data/app.db).
 * Elle est créée et remplie avec des données de démonstration au premier lancement.
 * Les montants sont stockés en centimes (entiers) pour éviter les erreurs d'arrondi.
 */

export type Role = "user" | "admin";

export type User = {
  id: number;
  email: string;
  name: string;
  role: Role;
  city: string | null;
  suspended: number;
  created_at: string;
};

export type CarStatus = "pending" | "approved" | "rejected";

export type Car = {
  id: number;
  owner_id: number;
  brand: string;
  model: string;
  year: number;
  category: string;
  city: string;
  price_per_day: number;
  seats: number;
  transmission: string;
  fuel: string;
  description: string;
  status: CarStatus;
  created_at: string;
};

export type BookingStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "cancelled"
  | "completed";

export type Booking = {
  id: number;
  car_id: number;
  renter_id: number;
  start_date: string;
  end_date: string;
  days: number;
  price_per_day: number;
  total: number;
  commission_rate: number;
  commission: number;
  owner_amount: number;
  status: BookingStatus;
  created_at: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  city TEXT,
  suspended INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  price_per_day INTEGER NOT NULL,
  seats INTEGER NOT NULL,
  transmission TEXT NOT NULL,
  fuel TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS car_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  filename TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS unavailability (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  renter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  days INTEGER NOT NULL,
  price_per_day INTEGER NOT NULL,
  total INTEGER NOT NULL,
  commission_rate REAL NOT NULL,
  commission INTEGER NOT NULL,
  owner_amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

const globalForDb = globalThis as unknown as { __db?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (globalForDb.__db) return globalForDb.__db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "app.db"));
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  seedIfEmpty(db);
  globalForDb.__db = db;
  return db;
}

/* ---------- Petits utilitaires de requête typés ---------- */

type Param = string | number | null;

export function all<T>(sql: string, ...params: Param[]): T[] {
  return getDb().prepare(sql).all(...params) as T[];
}

export function get<T>(sql: string, ...params: Param[]): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined;
}

export function run(sql: string, ...params: Param[]) {
  return getDb().prepare(sql).run(...params);
}

/* ---------- Paramètres de la plateforme ---------- */

export const DEFAULT_COMMISSION_RATE = 0.15;

export function getCommissionRate(): number {
  const row = get<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'commission_rate'",
  );
  const rate = row ? Number(row.value) : DEFAULT_COMMISSION_RATE;
  return Number.isFinite(rate) ? rate : DEFAULT_COMMISSION_RATE;
}

/* ---------- Données de démonstration ---------- */

/*
 * Comptes de test (uniquement pour le développement local) :
 *   admin@demo.test        / demo1234   → administrateur
 *   proprietaire@demo.test / demo1234   → propriétaire avec des voitures
 *   client@demo.test       / demo1234   → client avec une réservation
 */
export const DEMO_PASSWORD = "demo1234";

function seedIfEmpty(db: DatabaseSync) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM users").get() as {
    n: number;
  };
  if (count.n > 0) return;

  const hash = hashPassword(DEMO_PASSWORD);
  const insertUser = db.prepare(
    "INSERT INTO users (email, password_hash, name, role, city) VALUES (?, ?, ?, ?, ?)",
  );
  insertUser.run("admin@demo.test", hash, "Admin", "admin", "Paris");
  const owner = insertUser.run(
    "proprietaire@demo.test",
    hash,
    "Karim B.",
    "user",
    "Lyon",
  );
  const owner2 = insertUser.run(
    "sophie@demo.test",
    hash,
    "Sophie M.",
    "user",
    "Paris",
  );
  const client = insertUser.run(
    "client@demo.test",
    hash,
    "Lucas D.",
    "user",
    "Paris",
  );

  db.prepare(
    "INSERT INTO settings (key, value) VALUES ('commission_rate', ?)",
  ).run(String(DEFAULT_COMMISSION_RATE));

  const insertCar = db.prepare(`INSERT INTO cars
    (owner_id, brand, model, year, category, city, price_per_day, seats, transmission, fuel, description, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  const o1 = Number(owner.lastInsertRowid);
  const o2 = Number(owner2.lastInsertRowid);
  const cars: [number, string, string, number, string, string, number, number, string, string, string, CarStatus][] = [
    [o1, "Peugeot", "208", 2021, "Citadine", "Lyon", 3500, 5, "Manuelle", "Essence", "Petite citadine économique, idéale pour la ville. Climatisation et Bluetooth.", "approved"],
    [o1, "Renault", "Clio V", 2022, "Citadine", "Lyon", 3900, 5, "Automatique", "Hybride", "Clio hybride très sobre, parfaite pour les trajets quotidiens.", "approved"],
    [o1, "Tesla", "Model 3", 2023, "Berline", "Lyon", 9500, 5, "Automatique", "Électrique", "Autonomie 500 km, accès aux Superchargeurs. Câble fourni.", "approved"],
    [o2, "Volkswagen", "Golf 8", 2021, "Compacte", "Paris", 5000, 5, "Manuelle", "Diesel", "Golf confortable pour les longs trajets, GPS intégré.", "approved"],
    [o2, "Dacia", "Duster", 2020, "SUV", "Paris", 4500, 5, "Manuelle", "Essence", "SUV spacieux, grand coffre, parfait pour les week-ends.", "approved"],
    [o2, "Renault", "Trafic", 2019, "Utilitaire", "Paris", 7000, 3, "Manuelle", "Diesel", "Utilitaire 8 m³ pour vos déménagements.", "approved"],
    [o2, "Mini", "Cooper", 2022, "Citadine", "Marseille", 5500, 4, "Automatique", "Essence", "Mini Cooper en excellent état, toit ouvrant.", "pending"],
  ];
  for (const c of cars) insertCar.run(...c);

  // Une réservation de démonstration (50 € × 3 jours = 150 €, commission 15 %).
  const golf = db
    .prepare("SELECT id FROM cars WHERE model = 'Golf 8'")
    .get() as { id: number };
  const start = addDaysIso(todayIso(), 7);
  const end = addDaysIso(start, 3);
  db.prepare(`INSERT INTO bookings
    (car_id, renter_id, start_date, end_date, days, price_per_day, total, commission_rate, commission, owner_amount, status)
    VALUES (?, ?, ?, ?, 3, 5000, 15000, 0.15, 2250, 12750, 'pending')`).run(
    golf.id,
    Number(client.lastInsertRowid),
    start,
    end,
  );
}
