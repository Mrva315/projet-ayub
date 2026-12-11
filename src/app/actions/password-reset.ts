"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { createSession } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { link, sendEmail } from "@/lib/email";
import { hashPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/ratelimit";

const DONE = "Si un compte existe avec cette adresse, vous allez recevoir un email avec un lien pour choisir un nouveau mot de passe (valable 1 heure).";

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  // 3 emails par heure et par adresse, 10 par connexion : évite d'inonder une boîte mail.
  if (!allow(`reset:${email}`, 3, 3600_000) || !allow(`reset-ip:${await clientIp()}`, 10, 3600_000))
    redirect(`/mot-de-passe-oublie?ok=${encodeURIComponent(DONE)}`);
  const user = get<{ id: number; name: string; suspended: number }>("SELECT id, name, suspended FROM users WHERE email = ?", email);
  // Même message que le compte existe ou non : on ne révèle pas qui est inscrit.
  if (user && !user.suspended) {
    const token = randomBytes(32).toString("hex");
    run("INSERT INTO password_resets (token, user_id, expires_at) VALUES (?, ?, ?)",
      token, user.id, new Date(Date.now() + 3600_000).toISOString());
    await sendEmail(email, "Choisir un nouveau mot de passe", `Bonjour ${user.name},

Vous avez demandé à changer votre mot de passe. Cliquez sur ce lien (valable 1 heure) :
${link(`/mot-de-passe-oublie/${token}`)}

Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email : votre mot de passe ne change pas.`, "compte");
  }
  redirect(`/mot-de-passe-oublie?ok=${encodeURIComponent(DONE)}`);
}

export async function resetPassword(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const row = get<{ user_id: number; expires_at: string; used: number }>(
    "SELECT user_id, expires_at, used FROM password_resets WHERE token = ?", token);
  if (!row || row.used || row.expires_at < new Date().toISOString())
    redirect(`/mot-de-passe-oublie?erreur=${encodeURIComponent("Ce lien a expiré ou a déjà servi. Faites une nouvelle demande.")}`);
  if (password.length < 8)
    redirect(`/mot-de-passe-oublie/${token}?erreur=${encodeURIComponent("Le mot de passe doit faire au moins 8 caractères.")}`);

  run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(password), row.user_id);
  run("UPDATE password_resets SET used = 1 WHERE user_id = ?", row.user_id);
  run("DELETE FROM sessions WHERE user_id = ?", row.user_id); // déconnecte les autres appareils
  await createSession(row.user_id);
  redirect(`/compte/profil?ok=${encodeURIComponent("Nouveau mot de passe enregistré, vous êtes connecté.")}`);
}
