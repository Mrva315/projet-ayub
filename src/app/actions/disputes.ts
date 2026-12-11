"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireAdmin, requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { DISPUTE_REASONS, DISPUTE_STATUS_LABEL, DISPUTE_WINDOW_DAYS, canOpenDispute } from "@/lib/disputes";
import { emailAdmins, link, sendEmail } from "@/lib/email";
import { euros } from "@/lib/format";
import { refundPayment } from "@/lib/payments";
import { SITE_NAME } from "@/lib/site";
import { readImages, saveImage } from "@/lib/uploads";

type DisputeCtx = {
  id: number; booking_id: number; status: string; reason: string; opened_by: number;
  renter_id: number; owner_id: number; total: number; brand: string; model: string;
  renter_name: string; renter_email: string; owner_name: string; owner_email: string;
};

function disputeCtx(id: number) {
  return get<DisputeCtx>(
    `SELECT d.id, d.booking_id, d.status, d.reason, d.opened_by, b.renter_id, c.owner_id, b.total, c.brand, c.model,
            r.name AS renter_name, r.email AS renter_email, o.name AS owner_name, o.email AS owner_email
     FROM disputes d JOIN bookings b ON b.id = d.booking_id JOIN cars c ON c.id = b.car_id
     JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id WHERE d.id = ?`,
    id,
  );
}

const page = (id: number) => `/litiges/${id}`;

/** Prévient les deux parties (sauf l'auteur de l'action). */
async function notifyParties(d: DisputeCtx, subject: string, body: string, exceptUserId?: number) {
  const parties = [
    { id: d.renter_id, name: d.renter_name, email: d.renter_email },
    { id: d.owner_id, name: d.owner_name, email: d.owner_email },
  ];
  for (const p of parties) {
    if (p.id === exceptUserId) continue;
    await sendEmail(p.email, subject, `Bonjour ${p.name},\n\n${body}\n\nVoir le dossier : ${link(page(d.id))}`, "litige");
  }
}

export async function openDispute(formData: FormData) {
  const bookingId = Number(formData.get("bookingId"));
  const user = await requireUser(`/litiges/nouveau?reservation=${bookingId}`);
  const fail = (m: string): never =>
    redirect(`/litiges/nouveau?reservation=${bookingId}&erreur=${encodeURIComponent(m)}`);

  const b = get<{ id: number; status: string; start_date: string; end_date: string; renter_id: number; owner_id: number }>(
    "SELECT b.id, b.status, b.start_date, b.end_date, b.renter_id, c.owner_id FROM bookings b JOIN cars c ON c.id = b.car_id WHERE b.id = ?",
    bookingId,
  );
  if (!b || (b.renter_id !== user.id && b.owner_id !== user.id)) redirect("/compte");
  const existing = get<{ id: number }>("SELECT id FROM disputes WHERE booking_id = ? AND status IN ('open','in_progress')", b.id);
  if (existing) redirect(page(existing.id));
  if (!canOpenDispute(b)) fail(`Un litige peut être ouvert pendant la location et jusqu'à ${DISPUTE_WINDOW_DAYS} jours après.`);

  const reason = String(formData.get("reason") ?? "");
  const description = String(formData.get("description") ?? "").trim().slice(0, 5000);
  if (!(DISPUTE_REASONS as readonly string[]).includes(reason)) fail("Choisissez un motif.");
  if (description.length < 20) fail("Décrivez ce qui s'est passé (20 caractères minimum).");
  const photos = readImages(formData, "photos", 6);
  if (typeof photos === "string") fail(photos);

  const role = user.id === b.renter_id ? "client" : "owner";
  const res = run("INSERT INTO disputes (booking_id, opened_by, reason) VALUES (?, ?, ?)", b.id, user.id, reason);
  const id = Number(res.lastInsertRowid);
  run("INSERT INTO dispute_messages (dispute_id, author_id, role, body) VALUES (?, ?, ?, ?)", id, user.id, role, description);
  for (const f of photos as File[]) {
    run("INSERT INTO dispute_messages (dispute_id, author_id, role, body, photo) VALUES (?, ?, ?, '', ?)", id, user.id, role, await saveImage(f));
  }
  run(
    "INSERT INTO dispute_messages (dispute_id, author_id, role, body) VALUES (?, NULL, 'auto', ?)",
    id,
    `Dossier ouvert. Voici comment ça se passe :
1. L'autre partie est prévenue par email et peut donner sa version et ajouter des photos.
2. Notre équipe examine le dossier (état des lieux, photos, messages) sous 72 h.
3. Une décision est rendue et envoyée par email aux deux parties.
Ajoutez dès maintenant toutes vos preuves : photos de l'état des lieux, tickets, kilométrage…`,
  );

  const d = disputeCtx(id)!;
  const opener = role === "client" ? d.renter_name : d.owner_name;
  await notifyParties(d, `Litige ouvert : ${d.brand} ${d.model} (#${id})`,
    `${opener} a ouvert un litige sur la location de la ${d.brand} ${d.model}.
Motif : ${reason}

${role === "client" ? d.owner_name : d.renter_name}, vous pouvez donner votre version et ajouter des photos dans le dossier.
Notre équipe rendra une décision sous 72 h.`, user.id);
  await emailAdmins(`[Litige #${id}] ${reason} — ${d.brand} ${d.model}`, `${opener} a ouvert un litige.\n\n${description}\n\n${link(page(id))}`, "admin");

  redirect(page(id));
}

export async function postDisputeMessage(formData: FormData) {
  const id = Number(formData.get("disputeId"));
  const user = await requireUser(page(id));
  const d = disputeCtx(id);
  if (!d) redirect("/litiges");
  const isAdmin = user.role === "admin";
  const role = isAdmin ? "admin" : user.id === d.renter_id ? "client" : user.id === d.owner_id ? "owner" : null;
  if (!role) redirect("/litiges");
  if (["resolved", "rejected"].includes(d.status) && !isAdmin) redirect(page(id));

  const body = String(formData.get("body") ?? "").trim().slice(0, 5000);
  const photos = readImages(formData, "photos", 6);
  if (typeof photos === "string") redirect(`${page(id)}?erreur=${encodeURIComponent(photos)}`);
  if (!body && photos.length === 0) redirect(page(id));

  if (body) run("INSERT INTO dispute_messages (dispute_id, author_id, role, body) VALUES (?, ?, ?, ?)", id, user.id, role, body);
  for (const f of photos) {
    run("INSERT INTO dispute_messages (dispute_id, author_id, role, body, photo) VALUES (?, ?, ?, '', ?)", id, user.id, role, await saveImage(f));
  }
  run("UPDATE disputes SET updated_at = datetime('now') WHERE id = ?", id);

  const author = isAdmin ? `L'équipe ${SITE_NAME}` : user.name;
  await notifyParties(d, `Nouveau message dans le litige #${id}`,
    `${author} a ajouté ${body ? "un message" : ""}${body && photos.length ? " et " : ""}${photos.length ? `${photos.length} photo(s)` : ""} au dossier.${body ? `\n\n« ${body.slice(0, 400)} »` : ""}`,
    user.id);
  if (!isAdmin) await emailAdmins(`[Litige #${id}] Nouveau message de ${user.name}`, `${body}\n\n${link(page(id))}`, "admin");
  refresh();
}

/** Décision de l'administrateur. */
export async function decideDispute(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("disputeId"));
  const d = disputeCtx(id);
  if (!d) redirect("/admin?onglet=litiges");
  const status = String(formData.get("status"));
  if (!DISPUTE_STATUS_LABEL[status]) redirect(page(id));
  const resolution = String(formData.get("resolution") ?? "").trim().slice(0, 3000) || null;
  const refundEuros = Number(String(formData.get("refund") ?? "").replace(",", "."));
  const refund = Number.isFinite(refundEuros) && refundEuros > 0 ? Math.round(refundEuros * 100) : null;
  if (refund && refund > d.total)
    redirect(`${page(id)}?erreur=${encodeURIComponent(`Le remboursement ne peut pas dépasser ${euros(d.total)}.`)}`);
  if (["resolved", "rejected"].includes(status) && !resolution)
    redirect(`${page(id)}?erreur=${encodeURIComponent("Expliquez la décision aux deux parties.")}`);

  // Remboursement réel sur la carte du locataire (pris sur la part du propriétaire et la commission).
  // Seule la différence avec un remboursement déjà accordé sur ce litige est remboursée (pas de double remboursement).
  let refundNote = "";
  const already = get<{ refund_amount: number | null }>("SELECT refund_amount FROM disputes WHERE id = ?", id)?.refund_amount ?? 0;
  const extra = (refund ?? 0) - already;
  if (refund && refund < already)
    redirect(`${page(id)}?erreur=${encodeURIComponent(`${euros(already)} ont déjà été remboursés : le montant ne peut pas baisser.`)}`);
  if (extra > 0) {
    const done = await refundPayment(d.booking_id, extra, `litige #${id}`);
    if (typeof done === "string") redirect(`${page(id)}?erreur=${encodeURIComponent(done)}`);
    if (done < extra) refundNote = done > 0
      ? ` (seuls ${euros(done)} restaient remboursables sur cette réservation)`
      : " (rien n'était remboursable en ligne sur cette réservation : à régler hors plateforme)";
  }

  run("UPDATE disputes SET status = ?, resolution = ?, refund_amount = ?, updated_at = datetime('now') WHERE id = ?",
    status, resolution, refund ?? (already || null), id);
  const summary = `Statut : ${DISPUTE_STATUS_LABEL[status]}` +
    (resolution ? `\nDécision : ${resolution}` : "") +
    (refund ? `\nRemboursement accordé au locataire : ${euros(refund)}${refundNote}, sur la carte utilisée pour payer (sous 5 à 10 jours)` : "");
  run("INSERT INTO dispute_messages (dispute_id, author_id, role, body) VALUES (?, NULL, 'auto', ?)", id, summary);
  await notifyParties(d, `Litige #${id} : ${DISPUTE_STATUS_LABEL[status]}`,
    `Le dossier concernant la ${d.brand} ${d.model} a été mis à jour par notre équipe.\n\n${summary}`);
  redirect(`${page(id)}?ok=${encodeURIComponent("Décision enregistrée et envoyée aux deux parties.")}`);
}

