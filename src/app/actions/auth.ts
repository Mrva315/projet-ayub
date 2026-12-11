"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { welcome } from "@/lib/notifications";

function safeNext(value: FormDataEntryValue | null): string {
  const s = typeof value === "string" ? value : "";
  // N'accepte que des chemins internes au site.
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

function back(page: string, message: string, next: string) {
  const params = new URLSearchParams({ erreur: message });
  if (next !== "/") params.set("suite", next);
  redirect(`${page}?${params}`);
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("suite"));

  const user = get<{ id: number; password_hash: string; suspended: number }>(
    "SELECT id, password_hash, suspended FROM users WHERE email = ?",
    email,
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    back("/connexion", "Email ou mot de passe incorrect.", next);
    return;
  }
  if (user.suspended) {
    back("/connexion", "Ce compte est suspendu. Contactez le support.", next);
    return;
  }
  await createSession(user.id);
  redirect(next);
}

export async function register(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const city = String(formData.get("city") ?? "").trim();
  const next = safeNext(formData.get("suite"));

  if (name.length < 2) return back("/inscription", "Indiquez votre nom.", next);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return back("/inscription", "Adresse email invalide.", next);
  if (password.length < 8)
    return back(
      "/inscription",
      "Le mot de passe doit faire au moins 8 caractères.",
      next,
    );
  if (formData.get("terms") !== "on")
    return back("/inscription", "Vous devez accepter les conditions générales.", next);
  if (get("SELECT id FROM users WHERE email = ?", email))
    return back("/inscription", "Un compte existe déjà avec cet email.", next);

  const result = run(
    "INSERT INTO users (email, password_hash, name, city, accepted_terms_at) VALUES (?, ?, ?, ?, datetime('now'))",
    email,
    hashPassword(password),
    name,
    city || null,
  );
  await createSession(Number(result.lastInsertRowid));
  await welcome(name, email);
  redirect(next);
}

export async function logout() {
  await destroySession();
  redirect("/");
}
