"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { destroySession, requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { todayIso } from "@/lib/format";
import { hashPassword, verifyPassword } from "@/lib/password";
import { readImages, saveImage } from "@/lib/uploads";

const PAGE = "/compte/profil";
const back = (key: "ok" | "erreur", msg: string, anchor = ""): never =>
  redirect(`${PAGE}?${key}=${encodeURIComponent(msg)}${anchor}`);

export async function updateProfile(formData: FormData) {
  const user = await requireUser(PAGE);
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  const name = s("name").slice(0, 60);
  const city = s("city").slice(0, 60);
  const phone = s("phone").replace(/[^\d+ ]/g, "").slice(0, 20);
  const bio = s("bio").slice(0, 600);
  if (name.length < 2) back("erreur", "Indiquez votre nom.");

  const photos = readImages(formData, "avatar", 1);
  if (typeof photos === "string") back("erreur", photos);
  const avatar = (photos as File[]).length ? await saveImage((photos as File[])[0]) : user.avatar;

  run("UPDATE users SET name = ?, city = ?, phone = ?, bio = ?, avatar = ? WHERE id = ?",
    name, city || null, phone || null, bio, avatar, user.id);
  back("ok", "Profil mis à jour.");
}

export async function removeAvatar() {
  const user = await requireUser(PAGE);
  run("UPDATE users SET avatar = NULL WHERE id = ?", user.id);
  back("ok", "Photo supprimée.");
}

export async function changePassword(formData: FormData) {
  const user = await requireUser(PAGE);
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!;
  if (!verifyPassword(current, row.password_hash)) back("erreur", "Mot de passe actuel incorrect.", "#securite");
  if (next.length < 8) back("erreur", "Le nouveau mot de passe doit faire au moins 8 caractères.", "#securite");
  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(next), user.id);
  back("ok", "Mot de passe modifié.", "#securite");
}

/** Suppression du compte (droit à l'effacement, RGPD) : les données personnelles sont anonymisées. */
export async function deleteAccount(formData: FormData) {
  const user = await requireUser(PAGE);
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "SUPPRIMER")
    back("erreur", "Tapez SUPPRIMER pour confirmer.", "#suppression");
  const row = get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id)!;
  if (!verifyPassword(String(formData.get("password") ?? ""), row.password_hash))
    back("erreur", "Mot de passe incorrect.", "#suppression");
  if (user.role === "admin") back("erreur", "Un compte administrateur ne peut pas être supprimé ici.", "#suppression");

  const active = get(
    `SELECT 1 FROM bookings b JOIN cars c ON c.id = b.car_id
     WHERE (b.renter_id = ? OR c.owner_id = ?) AND b.status IN ('pending','accepted') AND b.end_date >= ?`,
    user.id, user.id, todayIso(),
  );
  if (active) back("erreur", "Vous avez des réservations en cours ou à venir : annulez-les ou attendez leur fin avant de supprimer votre compte.", "#suppression");
  const openDispute = get(
    `SELECT 1 FROM disputes d JOIN bookings b ON b.id = d.booking_id JOIN cars c ON c.id = b.car_id
     WHERE (b.renter_id = ? OR c.owner_id = ?) AND d.status IN ('open','in_progress')`, user.id, user.id);
  if (openDispute) back("erreur", "Un litige est en cours : il doit être clôturé avant la suppression du compte.", "#suppression");

  run(
    `UPDATE users SET name = 'Membre supprimé', email = ?, password_hash = ?, city = NULL, phone = NULL,
       bio = '', avatar = NULL, suspended = 1 WHERE id = ?`,
    `supprime-${user.id}-${randomBytes(4).toString("hex")}@supprime.invalid`, hashPassword(randomBytes(24).toString("hex")), user.id,
  );
  run("UPDATE cars SET status = 'rejected' WHERE owner_id = ?", user.id);
  run("DELETE FROM sessions WHERE user_id = ?", user.id);
  await destroySession();
  redirect("/?compte=supprime");
}
