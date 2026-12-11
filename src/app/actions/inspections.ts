"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { link, sendEmail } from "@/lib/email";
import { FUEL_LEVELS, INSPECTION_LABEL, canSubmitDepart, canSubmitRetour, type InspectionKind } from "@/lib/inspections";
import { isVideo, readMedia, saveImage } from "@/lib/uploads";

type Ctx = { id: number; status: string; start_date: string; end_date: string; renter_id: number; owner_id: number;
  brand: string; model: string; renter_name: string; renter_email: string; owner_name: string; owner_email: string };

function ctx(bookingId: number) {
  return get<Ctx>(
    `SELECT b.id, b.status, b.start_date, b.end_date, b.renter_id, c.owner_id, c.brand, c.model,
            r.name AS renter_name, r.email AS renter_email, o.name AS owner_name, o.email AS owner_email
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     WHERE b.id = ?`, bookingId);
}

const page = (id: number) => `/reservations/${id}`;

/** Le propriétaire dépose l'état des lieux (photos + vidéos) au départ ou au retour. */
export async function submitInspection(formData: FormData) {
  const bookingId = Number(formData.get("bookingId"));
  const user = await requireUser(page(bookingId));
  const b = ctx(bookingId);
  if (!b || b.owner_id !== user.id) redirect("/proprietaire");
  const kind = String(formData.get("kind")) as InspectionKind;
  const fail = (m: string): never => redirect(`${page(b.id)}?erreur=${encodeURIComponent(m)}#${kind}`);

  if (kind !== "depart" && kind !== "retour") fail("Type d'état des lieux inconnu.");
  if (get("SELECT 1 FROM inspections WHERE booking_id = ? AND kind = ?", b.id, kind)) fail("Cet état des lieux a déjà été déposé.");
  if (kind === "depart" && !canSubmitDepart(b)) fail("L'état des lieux de départ se fait à partir de la veille du retrait.");
  if (kind === "retour") {
    if (!get("SELECT 1 FROM inspections WHERE booking_id = ? AND kind = 'depart'", b.id)) fail("Déposez d'abord l'état des lieux de départ.");
    if (!canSubmitRetour(b)) fail("L'état des lieux de retour n'est pas encore possible.");
  }

  const mileage = Number(formData.get("mileage"));
  if (!Number.isInteger(mileage) || mileage < 0 || mileage > 2_000_000) fail("Indiquez le kilométrage affiché au compteur.");
  const fuel = String(formData.get("fuel") ?? "");
  if (!(FUEL_LEVELS as readonly string[]).includes(fuel)) fail("Indiquez le niveau de carburant / batterie.");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 3000);
  const media = readMedia(formData, "media", 20);
  if (typeof media === "string") fail(media);
  if ((media as File[]).length < 4) fail("Ajoutez au moins 4 photos ou vidéos (les 4 côtés de la voiture).");

  const res = run(
    "INSERT INTO inspections (booking_id, kind, author_id, mileage, fuel_level, notes) VALUES (?, ?, ?, ?, ?, ?)",
    b.id, kind, user.id, mileage, fuel, notes,
  );
  const inspectionId = Number(res.lastInsertRowid);
  let videos = 0;
  for (const f of media as File[]) {
    const v = isVideo(f);
    if (v) videos++;
    run("INSERT INTO inspection_media (inspection_id, filename, media_type) VALUES (?, ?, ?)", inspectionId, await saveImage(f), v ? "video" : "image");
  }
  const count = (media as File[]).length;

  await sendEmail(b.renter_email, `${INSPECTION_LABEL[kind]} : ${b.brand} ${b.model}`, `Bonjour ${b.renter_name},

${b.owner_name} a déposé l'${INSPECTION_LABEL[kind].toLowerCase()} de la ${b.brand} ${b.model} :
• ${count - videos} photo(s) et ${videos} vidéo(s)
• Kilométrage : ${mileage.toLocaleString("fr-FR")} km — Carburant / batterie : ${fuel}
${notes ? `• Remarques : ${notes}\n` : ""}
Vérifiez-le et confirmez-le. Si quelque chose ne correspond pas (une rayure non signalée, un kilométrage faux…), signalez-le tout de suite :
${link(page(b.id))}`, "etat-des-lieux");

  redirect(`${page(b.id)}?ok=${encodeURIComponent(`${INSPECTION_LABEL[kind]} enregistré. ${b.renter_name} a été prévenu pour le confirmer.`)}#${kind}`);
}

/** Le locataire confirme que l'état des lieux correspond à ce qu'il a constaté. */
export async function confirmInspection(formData: FormData) {
  const bookingId = Number(formData.get("bookingId"));
  const user = await requireUser(page(bookingId));
  const b = ctx(bookingId);
  if (!b || b.renter_id !== user.id) redirect("/compte");
  const kind = String(formData.get("kind")) as InspectionKind;
  const insp = get<{ id: number; renter_confirmed_at: string | null }>(
    "SELECT id, renter_confirmed_at FROM inspections WHERE booking_id = ? AND kind = ?", b.id, kind);
  if (!insp || insp.renter_confirmed_at) redirect(page(b.id));
  run("UPDATE inspections SET renter_confirmed_at = datetime('now') WHERE id = ?", insp.id);
  await sendEmail(b.owner_email, `${INSPECTION_LABEL[kind]} confirmé par ${b.renter_name}`, `Bonjour ${b.owner_name},

${b.renter_name} a confirmé l'${INSPECTION_LABEL[kind].toLowerCase()} de votre ${b.brand} ${b.model}.
${kind === "depart" ? "Vous pouvez lui remettre les clés. Bonne location !" : "La location est bouclée de votre côté."}
${link(page(b.id))}`, "etat-des-lieux");
  redirect(`${page(b.id)}?ok=${encodeURIComponent("Merci, l'état des lieux est confirmé.")}#${kind}`);
}
