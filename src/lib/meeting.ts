import { dateFr } from "./format";

/** Statuts de réservation pour lesquels on peut fixer le rendez-vous. */
export const MEETING_STATUSES = ["pending", "accepted"];

type MeetingFields = {
  start_date: string; end_date: string;
  pickup_place: string | null; pickup_time: string | null;
  return_place: string | null; return_time: string | null;
};

const hour = (t: string | null) => (t ? t.replace(":", " h ") : "");

/** Texte court décrivant le rendez-vous (pour les messages et les emails). */
export function meetingSummary(b: MeetingFields): string {
  if (!b.pickup_place) return "";
  return `• Retrait le ${dateFr(b.start_date)} à ${hour(b.pickup_time)} : ${b.pickup_place}
• Retour le ${dateFr(b.end_date)} à ${hour(b.return_time)} : ${b.return_place || b.pickup_place}`;
}

/** Lien Google Maps vers une adresse. */
export const mapsLink = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
