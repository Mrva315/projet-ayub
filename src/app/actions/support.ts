"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { emailAdmins, link, sendEmail } from "@/lib/email";
import { matchFaq } from "@/lib/faq";
import { SITE_NAME } from "@/lib/site";
import { TICKET_CATEGORIES } from "@/lib/support";

type Ticket = { id: number; user_id: number | null; name: string; email: string; subject: string;
  category: string; status: string; access_token: string };

const ticketUrl = (t: { id: number; access_token: string }) => `/aide/demandes/${t.id}?t=${t.access_token}`;

/** Accès à une demande : son auteur (connecté ou via le lien secret reçu par email) ou un admin. */
async function loadTicket(formData: FormData) {
  const t = get<Ticket>("SELECT * FROM tickets WHERE id = ?", Number(formData.get("ticketId")));
  if (!t) redirect("/aide");
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  const isAuthor = (user && t.user_id === user.id) || formData.get("t") === t.access_token;
  if (!isAdmin && !isAuthor) redirect("/aide");
  return { t, isAdmin };
}

export async function createTicket(formData: FormData) {
  const user = await getCurrentUser();
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  const name = user?.name ?? s("name");
  const email = user?.email ?? s("email").toLowerCase();
  const category = s("category");
  const subject = s("subject").slice(0, 150);
  const message = s("message").slice(0, 5000);
  const fail = (m: string): never => redirect(`/aide?erreur=${encodeURIComponent(m)}#contact`);

  if (!name) fail("Indiquez votre nom.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Adresse email invalide.");
  if (!(TICKET_CATEGORIES as readonly string[]).includes(category)) fail("Choisissez un sujet.");
  if (subject.length < 3) fail("Indiquez un titre à votre demande.");
  if (message.length < 10) fail("Décrivez votre demande en quelques mots.");

  const token = randomBytes(16).toString("hex");
  const res = run(
    "INSERT INTO tickets (user_id, name, email, category, subject, access_token) VALUES (?, ?, ?, ?, ?, ?)",
    user?.id ?? null, name, email, category, subject, token,
  );
  const id = Number(res.lastInsertRowid);
  run("INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, 'user', ?)", id, message);

  // Réponse automatique immédiate.
  const isFeedback = category === "Retour / suggestion";
  const matches = isFeedback ? [] : matchFaq(`${subject} ${message}`);
  let auto: string;
  if (isFeedback) {
    auto = `Merci beaucoup pour votre retour ! Chaque suggestion est lue par l'équipe et nous aide à améliorer ${SITE_NAME}.`;
  } else if (matches.length) {
    auto = "En attendant la réponse de notre équipe, voici ce qui pourrait déjà vous aider :\n\n" +
      matches.map((f) => `▸ ${f.question}\n${f.answer}`).join("\n\n") +
      "\n\nSi cela répond à votre question, vous pouvez marquer la demande comme résolue.";
  } else {
    auto = "Nous avons bien reçu votre demande. Notre équipe vous répond en général sous 24 h.";
  }
  run("INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, 'auto', ?)", id, auto);

  const ticket = { id, access_token: token };
  await sendEmail(email, `[Demande #${id}] ${subject}`, `Bonjour ${name},

${auto}

Suivre ou compléter votre demande : ${link(ticketUrl(ticket))}`, "support");
  await emailAdmins(`[Support #${id}] ${category} — ${subject}`, `${name} (${email}) a écrit :

${message}

Répondre : ${link(ticketUrl(ticket))}`, "admin");

  redirect(ticketUrl(ticket));
}

export async function replyTicket(formData: FormData) {
  const { t, isAdmin } = await loadTicket(formData);
  const body = String(formData.get("body") ?? "").trim().slice(0, 5000);
  const close = formData.get("close") === "1";
  const url = ticketUrl(t);

  if (body) {
    run("INSERT INTO ticket_messages (ticket_id, author, body) VALUES (?, ?, ?)", t.id, isAdmin ? "admin" : "user", body);
  }
  const status = close ? "closed" : body ? (isAdmin ? "answered" : "open") : t.status;
  run("UPDATE tickets SET status = ?, updated_at = datetime('now') WHERE id = ?", status, t.id);

  if (isAdmin && body) {
    await sendEmail(t.email, `[Demande #${t.id}] Réponse de l'équipe ${SITE_NAME}`, `Bonjour ${t.name},

${body}

Répondre ou marquer comme résolu : ${link(url)}`, "support");
  } else if (!isAdmin && body) {
    await emailAdmins(`[Support #${t.id}] Nouvelle réponse de ${t.name}`, `${body}\n\n${link(url)}`, "admin");
  }
  refresh();
}

export async function setTicketStatus(formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status"));
  if (!["open", "answered", "closed"].includes(status)) redirect("/admin?onglet=support");
  run("UPDATE tickets SET status = ?, updated_at = datetime('now') WHERE id = ?", status, Number(formData.get("ticketId")));
  redirect("/admin?onglet=support");
}
