"use server";

import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run, UPLOAD_DIR, type Car } from "@/lib/db";
import { CATEGORIES, FUELS, TRANSMISSIONS, isIsoDate } from "@/lib/format";
import { MIN_DESCRIPTION, MIN_PHOTOS, autoReviewListings } from "@/lib/listing-review";
import { carSubmitted } from "@/lib/notifications";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 8;

type CarInput = {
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
};

function readCar(formData: FormData): CarInput | string {
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  const input: CarInput = {
    brand: s("brand"),
    model: s("model"),
    year: Number(s("year")),
    category: s("category"),
    city: s("city"),
    price_per_day: Math.round(Number(s("price").replace(",", ".")) * 100),
    seats: Number(s("seats")),
    transmission: s("transmission"),
    fuel: s("fuel"),
    description: s("description").slice(0, 2000),
    instant_booking: formData.get("instantBooking") ? 1 : 0,
  };
  const thisYear = new Date().getFullYear();
  if (!input.brand || !input.model) return "Indiquez la marque et le modèle.";
  if (!Number.isInteger(input.year) || input.year < 1950 || input.year > thisYear + 1)
    return "Année invalide.";
  if (!(CATEGORIES as readonly string[]).includes(input.category)) return "Catégorie invalide.";
  if (!input.city) return "Indiquez la ville où se trouve la voiture.";
  if (!Number.isFinite(input.price_per_day) || input.price_per_day < 500 || input.price_per_day > 100000)
    return "Le prix par jour doit être entre 5 € et 1 000 €.";
  if (!Number.isInteger(input.seats) || input.seats < 1 || input.seats > 9)
    return "Nombre de places invalide.";
  if (!(TRANSMISSIONS as readonly string[]).includes(input.transmission)) return "Boîte de vitesses invalide.";
  if (!(FUELS as readonly string[]).includes(input.fuel)) return "Carburant invalide.";
  if (input.description.length < MIN_DESCRIPTION)
    return `Ajoutez une description d'au moins ${MIN_DESCRIPTION} caractères (état, équipements, conditions).`;
  return input;
}

function readPhotos(formData: FormData): File[] | string {
  const files = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);
  for (const f of files) {
    if (!IMAGE_TYPES[f.type]) return "Les photos doivent être en JPG, PNG ou WebP.";
    if (f.size > MAX_PHOTO_BYTES) return "Chaque photo doit faire moins de 5 Mo.";
  }
  return files;
}

async function savePhotos(carId: number, files: File[]) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  for (const f of files) {
    const name = `${randomBytes(12).toString("hex")}.${IMAGE_TYPES[f.type]}`;
    fs.writeFileSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), Buffer.from(await f.arrayBuffer()));
    run("INSERT INTO car_photos (car_id, filename) VALUES (?, ?)", carId, name);
  }
}

/** Récupère une voiture en vérifiant qu'elle appartient bien à l'utilisateur connecté. */
async function ownCar(carIdValue: FormDataEntryValue | null) {
  const user = await requireUser();
  const car = get<Car>("SELECT * FROM cars WHERE id = ?", Number(carIdValue));
  if (!car || car.owner_id !== user.id) redirect("/proprietaire");
  return car;
}

export async function createCar(formData: FormData) {
  const user = await requireUser("/proprietaire/voitures/nouvelle");
  const input = readCar(formData);
  if (typeof input === "string")
    redirect(`/proprietaire/voitures/nouvelle?erreur=${encodeURIComponent(input)}`);
  const photos = readPhotos(formData);
  if (typeof photos === "string")
    redirect(`/proprietaire/voitures/nouvelle?erreur=${encodeURIComponent(photos)}`);
  if (photos.length < MIN_PHOTOS)
    redirect(`/proprietaire/voitures/nouvelle?erreur=${encodeURIComponent(`Ajoutez au moins ${MIN_PHOTOS} photos de la voiture (extérieur, intérieur, tableau de bord).`)}`);

  const result = run(
    `INSERT INTO cars (owner_id, brand, model, year, category, city, price_per_day, seats, transmission, fuel, description, instant_booking)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    user.id,
    input.brand,
    input.model,
    input.year,
    input.category,
    input.city,
    input.price_per_day,
    input.seats,
    input.transmission,
    input.fuel,
    input.description,
    input.instant_booking,
  );
  const carId = Number(result.lastInsertRowid);
  await savePhotos(carId, photos.slice(0, MAX_PHOTOS));
  const online = (await autoReviewListings(carId)) > 0;
  redirect(`/proprietaire/voitures/${carId}?ok=${encodeURIComponent(online
    ? "Annonce vérifiée et mise en ligne ! Les locataires peuvent déjà la réserver."
    : "Annonce enregistrée. Elle sera mise en ligne après une dernière vérification.")}`);
}

export async function updateCar(formData: FormData) {
  const car = await ownCar(formData.get("carId"));
  const base = `/proprietaire/voitures/${car.id}`;
  const input = readCar(formData);
  if (typeof input === "string") redirect(`${base}?erreur=${encodeURIComponent(input)}`);
  const photos = readPhotos(formData);
  if (typeof photos === "string") redirect(`${base}?erreur=${encodeURIComponent(photos)}`);

  const existing = get<{ n: number }>("SELECT COUNT(*) AS n FROM car_photos WHERE car_id = ?", car.id)!.n;
  if (existing + photos.length > MAX_PHOTOS)
    redirect(`${base}?erreur=${encodeURIComponent(`${MAX_PHOTOS} photos maximum par voiture.`)}`);
  if (existing + photos.length < MIN_PHOTOS)
    redirect(`${base}?erreur=${encodeURIComponent(`Ajoutez au moins ${MIN_PHOTOS} photos de la voiture pour qu'elle puisse être en ligne.`)}`);

  // Une annonce refusée repasse en validation quand le propriétaire la corrige.
  const status = car.status === "rejected" ? "pending" : car.status;
  run(
    `UPDATE cars SET brand=?, model=?, year=?, category=?, city=?, price_per_day=?, seats=?,
       transmission=?, fuel=?, description=?, instant_booking=?, status=? WHERE id=?`,
    input.brand,
    input.model,
    input.year,
    input.category,
    input.city,
    input.price_per_day,
    input.seats,
    input.transmission,
    input.fuel,
    input.description,
    input.instant_booking,
    status,
    car.id,
  );
  await savePhotos(car.id, photos);
  // Refusée par l'admin puis corrigée : c'est l'admin qui la revoit (pas de validation automatique).
  if (car.status === "rejected") await carSubmitted(car.id);
  // En attente (par exemple il manquait des photos) : nouveau contrôle tout de suite.
  const online = car.status === "pending" && (await autoReviewListings(car.id)) > 0;
  revalidatePath(base);
  redirect(`${base}?ok=${encodeURIComponent(online ? "Annonce complète : elle est maintenant en ligne !" : "Modifications enregistrées.")}`);
}

export async function deletePhoto(formData: FormData) {
  const car = await ownCar(formData.get("carId"));
  const photo = get<{ id: number; filename: string }>(
    "SELECT id, filename FROM car_photos WHERE id = ? AND car_id = ?",
    Number(formData.get("photoId")),
    car.id,
  );
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM car_photos WHERE car_id = ?", car.id)!.n;
  if (photo && count <= MIN_PHOTOS)
    redirect(`/proprietaire/voitures/${car.id}?erreur=${encodeURIComponent(`Il faut garder au moins ${MIN_PHOTOS} photos : ajoutez-en une nouvelle avant de supprimer celle-ci.`)}`);
  if (photo) {
    run("DELETE FROM car_photos WHERE id = ?", photo.id);
    fs.rmSync(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, path.basename(photo.filename)), { force: true });
  }
  refresh();
}

export async function addUnavailability(formData: FormData) {
  const car = await ownCar(formData.get("carId"));
  const base = `/proprietaire/voitures/${car.id}`;
  const start = formData.get("start");
  const end = formData.get("end");
  if (!isIsoDate(start) || !isIsoDate(end) || end <= start)
    redirect(`${base}?erreur=${encodeURIComponent("Choisissez une date de début et une date de fin valides.")}`);
  run("INSERT INTO unavailability (car_id, start_date, end_date) VALUES (?, ?, ?)", car.id, start, end);
  redirect(`${base}?ok=${encodeURIComponent("Période bloquée.")}#disponibilites`);
}

export async function removeUnavailability(formData: FormData) {
  const car = await ownCar(formData.get("carId"));
  run("DELETE FROM unavailability WHERE id = ? AND car_id = ?", Number(formData.get("id")), car.id);
  refresh();
}
