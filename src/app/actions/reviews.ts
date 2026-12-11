"use server";

import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { link, sendEmail } from "@/lib/email";
import { canReview } from "@/lib/reviews";

export async function submitReview(formData: FormData) {
  const bookingId = Number(formData.get("bookingId"));
  const page = `/reservations/${bookingId}`;
  const user = await requireUser(page);
  const b = get<{ id: number; status: string; end_date: string; renter_id: number; owner_id: number; car_id: number;
    brand: string; model: string; renter_name: string; renter_email: string; owner_name: string; owner_email: string }>(
    `SELECT b.id, b.status, b.end_date, b.renter_id, c.owner_id, c.id AS car_id, c.brand, c.model,
            r.name AS renter_name, r.email AS renter_email, o.name AS owner_name, o.email AS owner_email
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     WHERE b.id = ?`, bookingId);
  if (!b || (user.id !== b.renter_id && user.id !== b.owner_id)) redirect("/compte");
  const fail = (m: string): never => redirect(`${page}?erreur=${encodeURIComponent(m)}#avis`);
  if (!canReview(b)) fail("Les avis sont possibles pendant 14 jours après la fin de la location.");
  if (get("SELECT 1 FROM reviews WHERE booking_id = ? AND author_id = ?", b.id, user.id)) fail("Vous avez déjà laissé un avis.");

  const rating = Number(formData.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail("Choisissez une note de 1 à 5 étoiles.");
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 1500);
  if (rating <= 2 && comment.length < 10) fail("Pour une note basse, expliquez ce qui n'a pas été (10 caractères minimum).");

  const isRenter = user.id === b.renter_id;
  run(
    "INSERT INTO reviews (booking_id, author_id, target_id, car_id, direction, rating, comment) VALUES (?, ?, ?, ?, ?, ?, ?)",
    b.id, user.id, isRenter ? b.owner_id : b.renter_id, isRenter ? b.car_id : null,
    isRenter ? "renter_to_owner" : "owner_to_renter", rating, comment,
  );
  const [toName, toEmail] = isRenter ? [b.owner_name, b.owner_email] : [b.renter_name, b.renter_email];
  await sendEmail(toEmail, `${user.name} vous a laissé un avis ${"★".repeat(rating)}`, `Bonjour ${toName},

${user.name} a laissé un avis sur la location de la ${b.brand} ${b.model} : ${rating}/5.
${comment ? `\n« ${comment} »\n` : ""}
${isRenter ? "Vous aussi, donnez votre avis sur votre locataire" : "Vous aussi, donnez votre avis sur le propriétaire et la voiture"} : ${link(page + "#avis")}`, "avis");
  redirect(`${page}?ok=${encodeURIComponent("Merci pour votre avis !")}#avis`);
}

/** Modération : l'admin masque ou réaffiche un avis. */
export async function toggleReviewHidden(formData: FormData) {
  await requireAdmin();
  run("UPDATE reviews SET hidden = 1 - hidden WHERE id = ?", Number(formData.get("reviewId")));
  redirect("/admin?onglet=avis");
}
