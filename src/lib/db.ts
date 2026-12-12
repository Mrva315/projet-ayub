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
  avatar: string | null;
  bio: string;
  phone: string | null;
  payouts_ready: number;
  identity_status: string;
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
  instant_booking: number;
  status: CarStatus;
  created_at: string;
};

export type BookingStatus =
  | "awaiting_payment"
  | "abandoned"
  | "expired"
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
  payment_status: string;
  checkout_session: string | null;
  payment_intent: string | null;
  charge_id: string | null;
  refunded_amount: number;
  payout_status: string;
  pickup_place: string | null;
  pickup_time: string | null;
  return_place: string | null;
  return_time: string | null;
  meeting_set_by: number | null;
  meeting_confirmed: number;
};

/*
 * Emplacement des données. En ligne, DATA_DIR doit pointer vers un disque permanent
 * (« volume » chez l'hébergeur), sinon tout serait effacé à chaque mise à jour du site.
 */
const DATA_DIR = process.env.DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
export const UPLOAD_DIR = process.env.DATA_DIR
  ? path.join(/*turbopackIgnore: true*/ process.env.DATA_DIR, "uploads")
  : path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads");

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

-- Emails envoyés par la plateforme (boîte d'envoi visible par l'admin)
CREATE TABLE IF NOT EXISTS emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent',
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Messagerie entre un client et un propriétaire, à propos d'une voiture
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  car_id INTEGER NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (car_id, client_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Centre d'aide : demandes de support (questions, retours, problèmes)
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  access_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ticket_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Litiges sur une réservation
CREATE TABLE IF NOT EXISTS disputes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  opened_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  resolution TEXT,
  refund_amount INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS dispute_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dispute_id INTEGER NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  role TEXT NOT NULL,
  body TEXT NOT NULL,
  photo TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- États des lieux (départ et retour) déposés par le propriétaire
CREATE TABLE IF NOT EXISTS inspections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mileage INTEGER,
  fuel_level TEXT,
  notes TEXT NOT NULL DEFAULT '',
  renter_confirmed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (booking_id, kind)
);
CREATE TABLE IF NOT EXISTS inspection_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inspection_id INTEGER NOT NULL REFERENCES inspections(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  media_type TEXT NOT NULL
);

-- Avis et notes (le locataire note la voiture/le propriétaire, et inversement)
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  car_id INTEGER REFERENCES cars(id) ON DELETE SET NULL,
  direction TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (booking_id, author_id)
);

-- Liens « mot de passe oublié » (valables 1 heure, une seule fois)
CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);
`;

/** Colonnes ajoutées après la première version (bases déjà créées). */
function migrate(db: DatabaseSync) {
  const cols = (db.prepare("PRAGMA table_info(bookings)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("reminder_sent")) db.exec("ALTER TABLE bookings ADD COLUMN reminder_sent INTEGER NOT NULL DEFAULT 0");
  if (!cols.includes("review_requested")) db.exec("ALTER TABLE bookings ADD COLUMN review_requested INTEGER NOT NULL DEFAULT 0");
  const ucols = (db.prepare("PRAGMA table_info(users)").all() as { name: string }[]).map((c) => c.name);
  if (!ucols.includes("avatar")) db.exec("ALTER TABLE users ADD COLUMN avatar TEXT");
  if (!ucols.includes("bio")) db.exec("ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
  if (!ucols.includes("phone")) db.exec("ALTER TABLE users ADD COLUMN phone TEXT");
  if (!ucols.includes("accepted_terms_at")) db.exec("ALTER TABLE users ADD COLUMN accepted_terms_at TEXT");
  // Paiement (Stripe) : compte de versement du propriétaire
  if (!ucols.includes("stripe_account")) db.exec("ALTER TABLE users ADD COLUMN stripe_account TEXT");
  if (!ucols.includes("payouts_ready")) db.exec("ALTER TABLE users ADD COLUMN payouts_ready INTEGER NOT NULL DEFAULT 0");
  // Vérification d'identité et du permis (Stripe Identity)
  const idCols: [string, string][] = [
    ["identity_status", "TEXT NOT NULL DEFAULT 'none'"], // none | pending | verified | failed
    ["identity_session", "TEXT"],
    ["identity_error", "TEXT"],
    ["identity_verified_at", "TEXT"],
    ["birth_date", "TEXT"],
    ["license_issued", "TEXT"],
    ["license_expires", "TEXT"],
  ];
  for (const [col, def] of idCols) if (!ucols.includes(col)) db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
  // Paiement (Stripe) : suivi de l'argent de chaque réservation
  const pay: [string, string][] = [
    ["payment_status", "TEXT NOT NULL DEFAULT 'none'"], // none | authorized | paid | partially_refunded | refunded | released
    ["checkout_session", "TEXT"],
    ["payment_intent", "TEXT"],
    ["charge_id", "TEXT"],
    ["refunded_amount", "INTEGER NOT NULL DEFAULT 0"],
    ["payout_status", "TEXT NOT NULL DEFAULT 'none'"], // none | waiting_account | paid
    ["payout_amount", "INTEGER"],
    ["payout_transfer", "TEXT"],
    ["payout_at", "TEXT"],
  ];
  for (const [col, def] of pay) if (!cols.includes(col)) db.exec(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
  // Rendez-vous de remise des clés (retrait et retour), proposé par l'un, confirmé par l'autre
  const meet: [string, string][] = [
    ["pickup_place", "TEXT"],
    ["pickup_time", "TEXT"],
    ["return_place", "TEXT"],
    ["return_time", "TEXT"],
    ["meeting_set_by", "INTEGER"],
    ["meeting_confirmed", "INTEGER NOT NULL DEFAULT 0"],
  ];
  for (const [col, def] of meet) if (!cols.includes(col)) db.exec(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
  // Réservation instantanée : la demande est acceptée et débitée automatiquement dès le paiement
  const ccols = (db.prepare("PRAGMA table_info(cars)").all() as { name: string }[]).map((c) => c.name);
  // Validation automatique des annonces : raison d'une vérification manuelle
  if (!ccols.includes("review_note")) db.exec("ALTER TABLE cars ADD COLUMN review_note TEXT");
  // Annonce refusée par l'admin : sa correction repasse par lui, jamais en validation automatique
  if (!ccols.includes("manual_review")) db.exec("ALTER TABLE cars ADD COLUMN manual_review INTEGER NOT NULL DEFAULT 0");
  if (!ccols.includes("instant_booking")) db.exec("ALTER TABLE cars ADD COLUMN instant_booking INTEGER NOT NULL DEFAULT 1");
}

const globalForDb = globalThis as unknown as { __db?: DatabaseSync };

export function getDb(): DatabaseSync {
  if (globalForDb.__db) return globalForDb.__db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, "app.db"));
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  db.exec(SCHEMA);
  migrate(db);
  seedIfEmpty(db);
  if (process.env.NODE_ENV === "production") ensureAdmin(db);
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

/* ---------- Premier démarrage en ligne ---------- */

/**
 * Crée le compte administrateur à partir de ADMIN_EMAIL / ADMIN_PASSWORD (variables de l'hébergeur),
 * s'il n'existe pas encore. Le mot de passe se change ensuite depuis « Mon profil ».
 */
function ensureAdmin(db: DatabaseSync) {
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('commission_rate', ?)").run(String(DEFAULT_COMMISSION_RATE));
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email) {
    console.warn("[démarrage] ADMIN_EMAIL n'est pas défini : aucun compte administrateur n'est créé.");
    return;
  }
  if (password.length < 12) {
    console.warn("[démarrage] Administrateur non créé : ADMIN_PASSWORD doit faire au moins 12 caractères.");
    return;
  }
  const existing = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email) as { id: number; role: string } | undefined;
  if (existing?.role === "admin") {
    console.log(`[démarrage] Compte administrateur présent : ${email}`);
    return;
  }
  if (existing) {
    // Un compte ordinaire existe déjà avec cet email (inscription normale) : il devient administrateur.
    // Son mot de passe devient celui d'ADMIN_PASSWORD et ses sessions sont fermées, pour que seul
    // le détenteur des variables de l'hébergeur puisse s'y connecter.
    db.prepare("UPDATE users SET role = 'admin', suspended = 0, password_hash = ? WHERE id = ?").run(hashPassword(password), existing.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id);
    console.log(`[démarrage] Compte existant passé administrateur : ${email}`);
    return;
  }
  db.prepare("INSERT INTO users (email, password_hash, name, role, accepted_terms_at) VALUES (?, ?, 'Administrateur', 'admin', datetime('now'))")
    .run(email, hashPassword(password));
  console.log(`[démarrage] Compte administrateur créé : ${email}`);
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
  // En ligne : JAMAIS de comptes de démo (mot de passe connu de tous). Seulement l'administrateur.
  if (process.env.NODE_ENV === "production" && process.env.DEMO_DATA !== "1") return;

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
  // Le locataire de démo a déjà vérifié son permis (pour tester les réservations sans repasser par la vérification).
  const markVerified = db.prepare(`UPDATE users SET identity_status = 'verified', identity_verified_at = datetime('now'),
    birth_date = '1994-05-12', license_issued = '2014-07-01' WHERE id = ?`);
  markVerified.run(Number(client.lastInsertRowid));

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

  // Locations passées avec avis, pour que le site ne paraisse pas vide.
  const reviewers = ["Inès R.", "Thomas L.", "Amina K."].map((name, i) =>
    Number(insertUser.run(`membre${i + 1}@demo.test`, hash, name, "user", "Paris").lastInsertRowid));
  reviewers.forEach((id) => markVerified.run(id));
  const pastBooking = db.prepare(`INSERT INTO bookings
    (car_id, renter_id, start_date, end_date, days, price_per_day, total, commission_rate, commission, owner_amount, status)
    VALUES (?, ?, ?, ?, 2, ?, ?, 0.15, ?, ?, 'completed')`);
  // Données de démo : ces locations passées sont considérées comme payées et versées (simulation).
  const markPaid = db.prepare(
    "UPDATE bookings SET payment_status = 'paid', payment_intent = 'sim_demo', payout_status = 'paid', payout_amount = owner_amount, payout_transfer = 'sim_demo', payout_at = datetime('now') WHERE id = ?");
  const insertReview = db.prepare(
    "INSERT INTO reviews (booking_id, author_id, target_id, car_id, direction, rating, comment) VALUES (?, ?, ?, ?, ?, ?, ?)");
  const demoReviews: [string, number, number, string][] = [
    ["208", 0, 5, "Voiture très propre et Karim super arrangeant pour l'heure de retour. Je recommande !"],
    ["208", 1, 4, "Rien à redire, voiture conforme à l'annonce. Petite consommation."],
    ["Model 3", 2, 5, "Expérience incroyable, Karim a tout expliqué pour la recharge. Parfait."],
    ["Golf 8", 0, 5, "Sophie est adorable et la Golf est nickel pour les longs trajets."],
    ["Duster", 1, 4, "Pratique pour le week-end à la campagne, grand coffre."],
  ];
  demoReviews.forEach(([model, who, rating, comment], i) => {
    const car = db.prepare("SELECT id, owner_id, price_per_day FROM cars WHERE model = ?").get(model) as
      { id: number; owner_id: number; price_per_day: number };
    const start = addDaysIso(todayIso(), -30 - i * 7);
    const total = car.price_per_day * 2;
    const commission = Math.round(total * 0.15);
    const b = pastBooking.run(car.id, reviewers[who], start, addDaysIso(start, 2), car.price_per_day, total, commission, total - commission);
    markPaid.run(Number(b.lastInsertRowid));
    insertReview.run(Number(b.lastInsertRowid), reviewers[who], car.owner_id, car.id, "renter_to_owner", rating, comment);
    insertReview.run(Number(b.lastInsertRowid), car.owner_id, reviewers[who], null, "owner_to_renter", 5, "Locataire soigneux et ponctuel, je recommande.");
  });

  // Une réservation de démonstration (50 € × 3 jours = 150 €, commission 15 %).
  const golf = db
    .prepare("SELECT id FROM cars WHERE model = 'Golf 8'")
    .get() as { id: number };
  const start = addDaysIso(todayIso(), 7);
  const end = addDaysIso(start, 3);
  db.prepare(`INSERT INTO bookings
    (car_id, renter_id, start_date, end_date, days, price_per_day, total, commission_rate, commission, owner_amount, status, payment_status, payment_intent)
    VALUES (?, ?, ?, ?, 3, 5000, 15000, 0.15, 2250, 12750, 'pending', 'authorized', 'sim_demo')`).run(
    golf.id,
    Number(client.lastInsertRowid),
    start,
    end,
  );
}
