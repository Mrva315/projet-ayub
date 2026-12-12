/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { confirmInspection, submitInspection } from "@/app/actions/inspections";
import { confirmMeeting, proposeMeeting } from "@/app/actions/meeting";
import { openBookingChat } from "@/app/actions/messages";
import { submitReview } from "@/app/actions/reviews";
import ReviewList from "@/components/ReviewList";
import { StarInput } from "@/components/Stars";
import SubmitButton from "@/components/SubmitButton";
import { REVIEW_WINDOW_DAYS, canReview, type ReviewRow } from "@/lib/reviews";
import { Alert, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { canOpenDispute } from "@/lib/disputes";
import { dateFr, euros } from "@/lib/format";
import { MEETING_STATUSES, mapsLink } from "@/lib/meeting";
import {
  FUEL_LEVELS, INSPECTION_CHECKLIST, INSPECTION_LABEL, canSubmitDepart, canSubmitRetour, type InspectionKind,
} from "@/lib/inspections";

export const metadata = { title: "Réservation" };

type Inspection = { id: number; kind: InspectionKind; mileage: number; fuel_level: string; notes: string;
  renter_confirmed_at: string | null; created_at: string };

const when = (iso: string) => new Date(iso + "Z").toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

export default async function BookingPage({ params, searchParams }: PageProps<"/reservations/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(`/reservations/${id}`);
  const b = get<{ id: number; status: string; start_date: string; end_date: string; days: number; total: number;
    owner_amount: number; car_id: number; renter_id: number; owner_id: number; brand: string; model: string;
    city: string; renter_name: string; owner_name: string; pickup_place: string | null; pickup_time: string | null;
    return_place: string | null; return_time: string | null; meeting_set_by: number | null; meeting_confirmed: number }>(
    `SELECT b.id, b.status, b.start_date, b.end_date, b.days, b.total, b.owner_amount, b.car_id, b.renter_id,
            b.pickup_place, b.pickup_time, b.return_place, b.return_time, b.meeting_set_by, b.meeting_confirmed,
            c.owner_id, c.brand, c.model, c.city, r.name AS renter_name, o.name AS owner_name
     FROM bookings b JOIN cars c ON c.id = b.car_id JOIN users r ON r.id = b.renter_id JOIN users o ON o.id = c.owner_id
     WHERE b.id = ?`, Number(id));
  const isOwner = b?.owner_id === user.id;
  const isRenter = b?.renter_id === user.id;
  const isAdmin = user.role === "admin";
  if (!b || !(isOwner || isRenter || isAdmin)) notFound();

  const inspections = all<Inspection>("SELECT * FROM inspections WHERE booking_id = ?", b.id);
  const byKind = Object.fromEntries(inspections.map((i) => [i.kind, i])) as Partial<Record<InspectionKind, Inspection>>;
  const media = all<{ inspection_id: number; filename: string; media_type: string }>(
    `SELECT m.inspection_id, m.filename, m.media_type FROM inspection_media m
     JOIN inspections i ON i.id = m.inspection_id WHERE i.booking_id = ? ORDER BY m.id`, b.id);
  const reviews = all<ReviewRow>(
    `SELECT r.id, r.rating, r.comment, r.created_at, r.direction, r.author_id, u.name AS author_name, u.avatar AS author_avatar
     FROM reviews r JOIN users u ON u.id = r.author_id WHERE r.booking_id = ? AND r.hidden = 0 ORDER BY r.id`, b.id);
  const myReview = reviews.find((r) => r.author_id === user.id)
    ?? get("SELECT id FROM reviews WHERE booking_id = ? AND author_id = ?", b.id, user.id);
  const dispute = get<{ id: number }>("SELECT id FROM disputes WHERE booking_id = ? ORDER BY id DESC LIMIT 1", b.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href={isOwner ? "/proprietaire#demandes" : isAdmin ? "/admin?onglet=reservations" : "/compte"} className="text-sm text-slate-500 hover:text-slate-800">
        ← Retour
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{b.brand} {b.model}</h1>
        <StatusBadge status={b.status} kind="booking" />
      </div>
      <p className="text-slate-500">
        {b.city} · du {dateFr(b.start_date)} au {dateFr(b.end_date)} ({b.days} j) · locataire {b.renter_name} · propriétaire {b.owner_name}
      </p>
      <p className="mt-1 text-sm text-slate-500">
        Montant : {euros(b.total)}{isOwner && <> · vous recevez {euros(b.owner_amount)}</>}
        {dispute && <> · <Link href={`/litiges/${dispute.id}`} className="font-semibold text-red-600">voir le litige</Link></>}
      </p>

      <div className="mt-6"><Alert message={sp.ok} tone="success" /><Alert message={sp.erreur} /></div>

      {(isOwner || isRenter) && (
        <MeetingSection b={b} userId={user.id} other={isOwner ? b.renter_name : b.owner_name} />
      )}

      {(["depart", "retour"] as const).map((kind) => {
        const insp = byKind[kind];
        const canSubmit = kind === "depart" ? canSubmitDepart(b) : !!byKind.depart && canSubmitRetour(b);
        return (
          <section key={kind} id={kind} className="card mt-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{INSPECTION_LABEL[kind]}</h2>
              {insp && (insp.renter_confirmed_at
                ? <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Confirmé par le locataire</span>
                : <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">En attente de confirmation</span>)}
            </div>

            {insp ? (
              <>
                <p className="mt-1 text-sm text-slate-500">Déposé le {when(insp.created_at)} par {b.owner_name}</p>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Kilométrage</dt><dd className="font-semibold">{insp.mileage.toLocaleString("fr-FR")} km</dd></div>
                  <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Carburant / batterie</dt><dd className="font-semibold">{insp.fuel_level}</dd></div>
                  {kind === "retour" && byKind.depart && (
                    <div className="rounded-lg bg-slate-50 p-3"><dt className="text-slate-500">Distance parcourue</dt>
                      <dd className="font-semibold">{(insp.mileage - byKind.depart.mileage).toLocaleString("fr-FR")} km</dd></div>
                  )}
                </dl>
                {insp.notes && <p className="mt-3 whitespace-pre-line text-sm text-slate-700"><strong>Remarques :</strong> {insp.notes}</p>}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {media.filter((m) => m.inspection_id === insp.id).map((m) =>
                    m.media_type === "video" ? (
                      <video key={m.filename} src={`/api/photos/${m.filename}`} controls playsInline preload="metadata"
                        className="aspect-[4/3] w-full rounded-lg bg-black object-contain" />
                    ) : (
                      <a key={m.filename} href={`/api/photos/${m.filename}`} target="_blank" className="block aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                        <img src={`/api/photos/${m.filename}`} alt="Photo de l'état des lieux" className="h-full w-full object-cover" />
                      </a>
                    ),
                  )}
                </div>
                {isRenter && !insp.renter_confirmed_at && (
                  <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="flex-1 text-sm text-amber-900">
                      Vérifiez les photos et vidéos. Tout correspond à ce que vous voyez ?
                    </p>
                    <form action={confirmInspection}>
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input type="hidden" name="kind" value={kind} />
                      <button className="btn-success">Je confirme</button>
                    </form>
                    {canOpenDispute(b) && (
                      <Link href={`/litiges/nouveau?reservation=${b.id}`} className="btn-danger">Signaler une différence</Link>
                    )}
                  </div>
                )}
              </>
            ) : isOwner && canSubmit ? (
              <form action={submitInspection} className="mt-4 space-y-4">
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="kind" value={kind} />
                <div className="rounded-lg bg-brand-50 p-4 text-sm text-slate-700">
                  <p className="font-semibold">
                    {kind === "depart" ? "Avant de remettre les clés, photographiez et filmez :" : "Au retour des clés, photographiez et filmez :"}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {INSPECTION_CHECKLIST.map((c) => <li key={c}>{c}</li>)}
                  </ul>
                </div>
                <div>
                  <label className="label" htmlFor={`media-${kind}`}>Photos et vidéos (4 minimum, 20 maximum · vidéo 100 Mo max)</label>
                  <input className="input" id={`media-${kind}`} name="media" type="file" multiple required
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor={`mileage-${kind}`}>Kilométrage au compteur</label>
                    <input className="input" id={`mileage-${kind}`} name="mileage" type="number" min={0} required
                      defaultValue={kind === "retour" ? byKind.depart?.mileage : undefined} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`fuel-${kind}`}>Carburant / batterie</label>
                    <select className="input" id={`fuel-${kind}`} name="fuel" defaultValue="Plein">
                      {FUEL_LEVELS.map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor={`notes-${kind}`}>Remarques (rayures existantes, propreté…)</label>
                  <textarea className="input min-h-20" id={`notes-${kind}`} name="notes" maxLength={3000} />
                </div>
                <SubmitButton label={`Enregistrer l'${INSPECTION_LABEL[kind].toLowerCase()}`} pendingLabel="Envoi des fichiers en cours…" />
                <p className="text-xs text-slate-500">
                  Une fois enregistré, l&apos;état des lieux ne peut plus être modifié : il sert de preuve en cas de litige.
                </p>
              </form>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                {isOwner
                  ? kind === "depart"
                    ? "Vous pourrez le faire à partir de la veille du retrait, une fois la réservation acceptée."
                    : "Vous pourrez le faire au retour de la voiture, après l'état des lieux de départ."
                  : `${b.owner_name} le fera ${kind === "depart" ? "avant de vous remettre les clés" : "quand vous rendrez la voiture"}. Vous recevrez un email pour le vérifier.`}
              </p>
            )}
          </section>
        );
      })}

      {(b.status === "completed" || reviews.length > 0) && (
        <section id="avis" className="card mt-6 p-6">
          <h2 className="text-lg font-semibold">Avis</h2>
          {reviews.length > 0 && (
            <div className="mt-4">
              <ReviewList reviews={reviews} empty="" />
            </div>
          )}
          {(isOwner || isRenter) && !myReview && canReview(b) && (
            <form action={submitReview} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
              <input type="hidden" name="bookingId" value={b.id} />
              <p className="font-medium">
                {isRenter ? `Comment s'est passée la location avec ${b.owner_name} ?` : `Comment s'est passée la location avec ${b.renter_name} ?`}
              </p>
              <p className="text-sm text-slate-500">
                {isRenter ? "État de la voiture, accueil, ponctualité, conformité à l'annonce…" : "Ponctualité, soin apporté à la voiture, communication…"}
              </p>
              <StarInput />
              <textarea name="comment" maxLength={1500} className="input min-h-24" placeholder="Votre commentaire (visible publiquement)" />
              <button className="btn">Publier mon avis</button>
            </form>
          )}
          {(isOwner || isRenter) && !myReview && !canReview(b) && b.status === "completed" && reviews.length === 0 && (
            <p className="mt-2 text-sm text-slate-500">Le délai pour laisser un avis ({REVIEW_WINDOW_DAYS} jours après la location) est dépassé.</p>
          )}
        </section>
      )}
    </div>
  );
}

function MeetingSection({ b, userId, other }: {
  b: { id: number; status: string; start_date: string; end_date: string; pickup_place: string | null; pickup_time: string | null;
    return_place: string | null; return_time: string | null; meeting_set_by: number | null; meeting_confirmed: number };
  userId: number;
  other: string;
}) {
  const editable = MEETING_STATUSES.includes(b.status);
  const proposedByMe = b.meeting_set_by === userId;
  return (
    <section id="rendez-vous" className="card mt-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">📍 Rendez-vous et discussion</h2>
        <form action={openBookingChat}>
          <input type="hidden" name="bookingId" value={b.id} />
          <button className="btn-secondary">💬 Discuter avec {other}</button>
        </form>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Mettez-vous d&apos;accord sur le lieu et l&apos;heure de remise des clés, puis du retour de la voiture.
      </p>

      {b.pickup_place && (
        <div className={`mt-4 rounded-lg border p-4 text-sm ${b.meeting_confirmed ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="font-semibold">
            {b.meeting_confirmed ? "✅ Rendez-vous confirmé par vous deux"
              : proposedByMe ? `⏳ En attente de la confirmation de ${other}` : `${other} propose ce rendez-vous :`}
          </p>
          <ul className="mt-2 space-y-1">
            <li>
              <strong>Retrait</strong> le {dateFr(b.start_date)} à {b.pickup_time} :{" "}
              <a href={mapsLink(b.pickup_place)} target="_blank" rel="noopener" className="text-brand-600 underline">{b.pickup_place}</a>
            </li>
            <li>
              <strong>Retour</strong> le {dateFr(b.end_date)} à {b.return_time} :{" "}
              <a href={mapsLink(b.return_place || b.pickup_place)} target="_blank" rel="noopener" className="text-brand-600 underline">{b.return_place || b.pickup_place}</a>
            </li>
          </ul>
          {editable && !b.meeting_confirmed && !proposedByMe && (
            <form action={confirmMeeting} className="mt-3">
              <input type="hidden" name="bookingId" value={b.id} />
              <button className="btn-success">Ça me va, je confirme</button>
            </form>
          )}
        </div>
      )}

      {editable && (
        <details className="mt-4" open={!b.pickup_place}>
          <summary className="cursor-pointer text-sm font-semibold text-brand-600">
            {b.pickup_place ? "Proposer un autre rendez-vous" : "Proposer un rendez-vous"}
          </summary>
          <form action={proposeMeeting} className="mt-3 space-y-4">
            <input type="hidden" name="bookingId" value={b.id} />
            <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
              <div>
                <label className="label" htmlFor="pickupPlace">Lieu du retrait ({dateFr(b.start_date)})</label>
                <input className="input" id="pickupPlace" name="pickupPlace" required minLength={3} maxLength={200}
                  placeholder="Ex. : gare Part-Dieu, sortie Vivier-Merle" defaultValue={b.pickup_place ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="pickupTime">Heure</label>
                <input className="input" id="pickupTime" name="pickupTime" type="time" required defaultValue={b.pickup_time ?? "10:00"} />
              </div>
              <div>
                <label className="label" htmlFor="returnPlace">Lieu du retour ({dateFr(b.end_date)})</label>
                <input className="input" id="returnPlace" name="returnPlace" maxLength={200}
                  placeholder="Vide = même endroit que le retrait" defaultValue={b.return_place && b.return_place !== b.pickup_place ? b.return_place : ""} />
              </div>
              <div>
                <label className="label" htmlFor="returnTime">Heure</label>
                <input className="input" id="returnTime" name="returnTime" type="time" required defaultValue={b.return_time ?? "18:00"} />
              </div>
            </div>
            <button className="btn">Envoyer la proposition</button>
            <p className="text-xs text-slate-500">{other} reçoit la proposition dans vos messages et par email, et la confirme en un clic.</p>
          </form>
        </details>
      )}
    </section>
  );
}
