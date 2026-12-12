import { get } from "./db";
import { emailAdmins, link, sendEmail } from "./email";
import { dateFr, euros } from "./format";
import { meetingSummary } from "./meeting";
import { SITE_NAME } from "./site";

/*
 * Tous les emails automatiques de la plateforme, au même endroit.
 * Chaque fonction récupère ce dont elle a besoin et envoie le(s) email(s).
 */

type BookingInfo = {
  id: number; start_date: string; end_date: string; days: number; total: number;
  commission: number; commission_rate: number; owner_amount: number; status: string; payment_status: string; car_id: number;
  brand: string; model: string; city: string;
  renter_name: string; renter_email: string; owner_name: string; owner_email: string;
  pickup_place: string | null; pickup_time: string | null; return_place: string | null; return_time: string | null;
};

export function bookingInfo(id: number) {
  return get<BookingInfo>(
    `SELECT b.id, b.start_date, b.end_date, b.days, b.total, b.commission, b.commission_rate, b.owner_amount, b.status, b.payment_status, c.id AS car_id,
            c.brand, c.model, c.city, r.name AS renter_name, r.email AS renter_email,
            o.name AS owner_name, o.email AS owner_email,
            b.pickup_place, b.pickup_time, b.return_place, b.return_time
     FROM bookings b JOIN cars c ON c.id = b.car_id
     JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id WHERE b.id = ?`,
    id,
  );
}

const carName = (b: { brand: string; model: string }) => `${b.brand} ${b.model}`;
/** Rendez-vous fixé, ou invitation à le fixer. */
const meetingText = (b: BookingInfo) => b.pickup_place
  ? `Rendez-vous :\n${meetingSummary(b)}`
  : `Le lieu et l'heure du rendez-vous ne sont pas encore fixés : proposez-les ici ${link(`/reservations/${b.id}#rendez-vous`)}`;

const period = (b: { start_date: string; end_date: string; days: number }) =>
  `du ${dateFr(b.start_date)} au ${dateFr(b.end_date)} (${b.days} jour${b.days > 1 ? "s" : ""})`;

export async function welcome(name: string, email: string) {
  await sendEmail(email, `Bienvenue sur ${SITE_NAME} !`, `Bonjour ${name},

Votre compte est créé. Vous pouvez dès maintenant :
• louer une voiture près de chez vous : ${link("/recherche")}
• proposer votre voiture et gagner de l'argent : ${link("/proprietaire/voitures/nouvelle")}

Une question ? Notre centre d'aide est là : ${link("/aide")}`, "bienvenue");
}

export async function bookingRequested(bookingId: number) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  await sendEmail(b.renter_email, `Demande envoyée : ${carName(b)}`, `Bonjour ${b.renter_name},

Votre demande de réservation pour la ${carName(b)} à ${b.city} ${period(b)} a bien été envoyée à ${b.owner_name}.
Montant : ${euros(b.total)}, bloqué sur votre carte mais PAS encore débité.

Le propriétaire a 48 h pour répondre. S'il accepte, le montant est débité. S'il refuse ou ne répond pas, il est libéré et rien ne vous est débité.
Suivre ma réservation : ${link("/compte")}`, "reservation");
  await sendEmail(b.owner_email, `Nouvelle demande pour votre ${carName(b)}`, `Bonjour ${b.owner_name},

${b.renter_name} souhaite louer votre ${carName(b)} ${period(b)}. Le paiement est déjà garanti (montant bloqué sur sa carte).
Vous recevrez ${euros(b.owner_amount)} (commission ${SITE_NAME} déduite : ${euros(b.commission)}).

Répondez dans les 48 h, sinon la demande expirera : ${link("/proprietaire#demandes")}`, "reservation");
}

export async function bookingAnswered(bookingId: number, instant = false) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  if (b.status === "accepted") {
    await sendEmail(b.renter_email, `Réservation confirmée : ${carName(b)} 🎉`, `Bonjour ${b.renter_name},

${instant ? `Votre réservation de la ${carName(b)} ${period(b)} est confirmée tout de suite (réservation instantanée).`
    : `Bonne nouvelle : ${b.owner_name} a accepté votre réservation de la ${carName(b)} ${period(b)}.`}
Le montant de ${euros(b.total)} a été débité de votre carte.

Prochaine étape : mettez-vous d'accord avec ${b.owner_name} sur le lieu et l'heure de remise des clés :
${link(`/reservations/${b.id}#rendez-vous`)}

Avant le départ :
• prévoyez votre permis de conduire et une pièce d'identité ;
• le propriétaire déposera l'état des lieux (photos et vidéos) avant de vous remettre les clés : vous le confirmerez en ligne.

Suivre la réservation : ${link(`/reservations/${b.id}`)}
Écrire au propriétaire : ${link("/messages")}`, "reservation");
    await sendEmail(b.owner_email, instant ? `Nouvelle réservation confirmée : ${carName(b)} 🎉` : `Vous avez accepté : ${carName(b)}`, `Bonjour ${b.owner_name},

${instant
    ? `${b.renter_name} a réservé et payé votre ${carName(b)} ${period(b)}. La réservation a été acceptée automatiquement (réservation instantanée) : vous n'avez rien à valider.
Vous recevrez ${euros(b.owner_amount)} (commission ${SITE_NAME} déduite : ${euros(b.commission)}).`
    : `Vous avez accepté la location de votre ${carName(b)} par ${b.renter_name} ${period(b)}.`}

Fixez le lieu et l'heure du rendez-vous avec ${b.renter_name} : ${link(`/reservations/${b.id}#rendez-vous`)}

Le jour J, AVANT de remettre les clés, déposez l'état des lieux de départ (photos + vidéo du tour de la voiture, kilométrage, carburant) :
${link(`/reservations/${b.id}#depart`)}
C'est votre meilleure protection en cas de dégât.`, "reservation");
  } else if (b.status === "declined") {
    await sendEmail(b.renter_email, `Demande non acceptée : ${carName(b)}`, `Bonjour ${b.renter_name},

${b.owner_name} n'est malheureusement pas disponible pour votre demande ${period(b)}.
Le montant bloqué sur votre carte est libéré, rien ne vous est débité.
D'autres voitures sont sûrement libres à ces dates : ${link(`/recherche?ville=${encodeURIComponent(b.city)}&debut=${b.start_date}&fin=${b.end_date}`)}`, "reservation");
  }
}

export async function bookingCancelled(bookingId: number, by: "client" | "admin", refunded = 0) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  const who = by === "client" ? b.renter_name : `l'équipe ${SITE_NAME}`;
  const kept = b.total - refunded;
  const ownerPart = b.payment_status !== "released" && kept > 0 && b.payment_status !== "none"
    ? `\nComme l'annulation est tardive, ${euros(kept)} ne sont pas remboursés au locataire : vous recevrez votre part (${euros(Math.round(kept * (1 - b.commission_rate)))}) avec vos prochains versements.`
    : "";
  await sendEmail(b.owner_email, `Réservation annulée : ${carName(b)}`, `Bonjour ${b.owner_name},

La réservation de votre ${carName(b)} ${period(b)} a été annulée par ${who}.
Ces dates sont de nouveau disponibles.${ownerPart}`, "reservation");
  const money = b.payment_status === "released"
    ? "Le montant qui était bloqué sur votre carte est libéré : rien ne vous est débité."
    : refunded > 0 ? `Vous êtes remboursé de ${euros(refunded)} sur votre carte (sous 5 à 10 jours selon votre banque).` : "";
  await sendEmail(b.renter_email, `Réservation annulée : ${carName(b)}`, `Bonjour ${b.renter_name},

Votre réservation de la ${carName(b)} ${period(b)} a été annulée${by === "admin" ? " par notre équipe" : ""}.
${money}
Pour toute question : ${link("/aide")}`, "reservation");
}

export async function bookingExpired(bookingId: number) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  await sendEmail(b.renter_email, `Demande expirée : ${carName(b)}`, `Bonjour ${b.renter_name},

Le propriétaire n'a pas répondu à votre demande dans les 48 h : elle a été annulée automatiquement.
Le montant bloqué sur votre carte est libéré, rien ne vous est débité. Trouvez une autre voiture : ${link(`/recherche?ville=${encodeURIComponent(b.city)}&debut=${b.start_date}&fin=${b.end_date}`)}`, "automatique");
  await sendEmail(b.owner_email, `Demande expirée : ${carName(b)}`, `Bonjour ${b.owner_name},

Vous n'avez pas répondu sous 48 h à la demande de ${b.renter_name} ${period(b)} : elle a expiré.
Pensez à répondre rapidement aux demandes, c'est important pour la confiance des locataires.`, "automatique");
}

export async function bookingReminder(bookingId: number) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  await sendEmail(b.renter_email, `Rappel : votre location commence demain`, `Bonjour ${b.renter_name},

Votre location de la ${carName(b)} à ${b.city} commence demain (${dateFr(b.start_date)}).
${meetingText(b)}
N'oubliez pas votre permis et une pièce d'identité. ${b.owner_name} déposera l'état des lieux avant la remise des clés : vérifiez-le et confirmez-le ici : ${link(`/reservations/${b.id}`)}
Contacter le propriétaire : ${link("/messages")}`, "automatique");
  await sendEmail(b.owner_email, `Rappel : location de votre ${carName(b)} demain`, `Bonjour ${b.owner_name},

${b.renter_name} récupère votre ${carName(b)} demain (${dateFr(b.start_date)}).
${meetingText(b)}
Avant de remettre les clés : vérifiez son permis et déposez l'état des lieux de départ (photos, vidéo, kilométrage, carburant) ici :
${link(`/reservations/${b.id}#depart`)}`, "automatique");
}

export async function bookingCompleted(bookingId: number) {
  const b = bookingInfo(bookingId);
  if (!b) return;
  await sendEmail(b.renter_email, `Merci pour votre location !`, `Bonjour ${b.renter_name},

Votre location de la ${carName(b)} est terminée. Merci d'avoir choisi ${SITE_NAME} !

⭐ Donnez votre avis sur la voiture et sur ${b.owner_name} (2 minutes, ça aide toute la communauté) :
${link(`/reservations/${b.id}#avis`)}
Un problème pendant la location ? Vous pouvez ouvrir un litige sous 7 jours depuis vos réservations : ${link("/compte")}`, "automatique");
  await sendEmail(b.owner_email, `Location terminée : ${euros(b.owner_amount)} pour vous`, `Bonjour ${b.owner_name},

La location de votre ${carName(b)} par ${b.renter_name} est terminée.
Montant qui vous revient : ${euros(b.owner_amount)}.
⭐ Notez votre locataire : ${link(`/reservations/${b.id}#avis`)}
Un dégât ou un problème ? Ouvrez un litige sous 7 jours : ${link("/proprietaire#demandes")}`, "automatique");
}

/** L'annonce n'a pas passé les contrôles automatiques : l'admin doit la vérifier. */
export async function carNeedsReview(carId: number, problems: string[]) {
  const c = get<{ brand: string; model: string; city: string; owner: string; email: string }>(
    "SELECT c.brand, c.model, c.city, u.name AS owner, u.email FROM cars c JOIN users u ON u.id = c.owner_id WHERE c.id = ?", carId);
  if (!c) return;
  await sendEmail(c.email, `Votre annonce ${carName(c)} n'est pas encore en ligne`, `Bonjour ${c.owner},

Votre annonce ne peut pas être publiée pour l'instant. Il manque :
${problems.map((p) => `• ${p}`).join("\n")}

Complétez-la ici, elle sera mise en ligne automatiquement : ${link(`/proprietaire/voitures/${carId}`)}`, "annonce");
  await emailAdmins(`Annonce à vérifier : ${carName(c)}`, `${c.owner} a publié une ${carName(c)} à ${c.city}.
Elle n'a pas été mise en ligne automatiquement, car :
${problems.map((p) => `• ${p}`).join("\n")}

À vérifier ici : ${link("/admin?onglet=annonces")}`, "admin");
}

export async function carSubmitted(carId: number) {
  const c = get<{ brand: string; model: string; city: string; owner: string }>(
    "SELECT c.brand, c.model, c.city, u.name AS owner FROM cars c JOIN users u ON u.id = c.owner_id WHERE c.id = ?", carId);
  if (!c) return;
  await emailAdmins(`Annonce à valider : ${carName(c)}`, `${c.owner} a publié une ${carName(c)} à ${c.city}.
À valider ici : ${link("/admin?onglet=annonces")}`, "admin");
}

export async function carModerated(carId: number) {
  const c = get<{ id: number; brand: string; model: string; status: string; owner: string; email: string }>(
    "SELECT c.id, c.brand, c.model, c.status, u.name AS owner, u.email FROM cars c JOIN users u ON u.id = c.owner_id WHERE c.id = ?", carId);
  if (!c) return;
  if (c.status === "approved") {
    await sendEmail(c.email, `Votre ${carName(c)} est en ligne !`, `Bonjour ${c.owner},

Votre annonce a été validée : elle est maintenant visible par tous les locataires.
Voir l'annonce : ${link(`/voitures/${c.id}`)}
Astuce : ajoutez plusieurs photos et répondez vite aux demandes pour être plus réservé.`, "annonce");
  } else {
    await sendEmail(c.email, `Votre annonce ${carName(c)} doit être corrigée`, `Bonjour ${c.owner},

Votre annonce n'a pas pu être validée (photos manquantes, informations incomplètes ou prix incohérent).
Corrigez-la puis enregistrez-la : elle repassera automatiquement en validation.
${link(`/proprietaire/voitures/${c.id}`)}`, "annonce");
  }
}

export async function newMessage(conversationId: number, senderId: number, body: string) {
  const c = get<{ client_id: number; owner_id: number; brand: string; model: string;
    client_name: string; client_email: string; owner_name: string; owner_email: string }>(
    `SELECT cv.client_id, cv.owner_id, c.brand, c.model, cl.name AS client_name, cl.email AS client_email,
            o.name AS owner_name, o.email AS owner_email
     FROM conversations cv JOIN cars c ON c.id = cv.car_id
     JOIN users cl ON cl.id = cv.client_id JOIN users o ON o.id = cv.owner_id WHERE cv.id = ?`, conversationId);
  if (!c) return;
  const toOwner = senderId === c.client_id;
  const [toName, toEmail, fromName] = toOwner
    ? [c.owner_name, c.owner_email, c.client_name]
    : [c.client_name, c.client_email, c.owner_name];
  const excerpt = body.length > 300 ? body.slice(0, 300) + "…" : body;
  await sendEmail(toEmail, `Nouveau message de ${fromName} (${carName(c)})`, `Bonjour ${toName},

${fromName} vous a écrit à propos de la ${carName(c)} :

« ${excerpt} »

Répondre : ${link(`/messages/${conversationId}`)}`, "message");
}
