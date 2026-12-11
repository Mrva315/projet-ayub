import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import CarCard, { type CarListItem } from "@/components/CarCard";
import ReviewList from "@/components/ReviewList";
import { RatingSummary } from "@/components/Stars";
import { all, get } from "@/lib/db";
import { dateFr } from "@/lib/format";
import { CAR_RATING_SQL, userReviews, userRating } from "@/lib/reviews";

export async function generateMetadata({ params }: PageProps<"/profil/[id]">) {
  const u = get<{ name: string }>("SELECT name FROM users WHERE id = ?", Number((await params).id));
  return { title: u ? `Profil de ${u.name}` : "Profil" };
}

export default async function PublicProfilePage({ params }: PageProps<"/profil/[id]">) {
  const { id } = await params;
  const u = get<{ id: number; name: string; city: string | null; bio: string; avatar: string | null; created_at: string; suspended: number; identity_status: string }>(
    "SELECT id, name, city, bio, avatar, created_at, suspended, identity_status FROM users WHERE id = ?", Number(id));
  if (!u) notFound();
  const rating = userRating(u.id);
  const reviews = u.suspended ? [] : userReviews(u.id);
  const cars = u.suspended ? [] : all<CarListItem>(
    `SELECT c.*, (SELECT filename FROM car_photos p WHERE p.car_id = c.id ORDER BY p.id LIMIT 1) AS photo, ${CAR_RATING_SQL}
     FROM cars c WHERE c.owner_id = ? AND c.status = 'approved' ORDER BY c.id DESC`, u.id);
  const trips = get<{ n: number }>("SELECT COUNT(*) AS n FROM bookings WHERE renter_id = ? AND status = 'completed'", u.id)!.n;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:text-left">
        <Avatar name={u.name} photo={u.avatar} size={96} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{u.name}</h1>
          <p className="text-slate-500">
            {u.city ? `${u.city} · ` : ""}Membre depuis {dateFr(u.created_at.slice(0, 10))}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-sm sm:justify-start">
            <RatingSummary avg={rating.avg} count={rating.count} />
            {u.identity_status === "verified" && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">✅ Permis vérifié</span>
            )}
            <span className="text-slate-500">· {cars.length} voiture{cars.length > 1 ? "s" : ""} · {trips} location{trips > 1 ? "s" : ""}</span>
          </div>
          {u.bio && <p className="mt-3 whitespace-pre-line text-slate-700">{u.bio}</p>}
        </div>
      </div>

      {cars.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">Ses voitures</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((c) => <CarCard key={c.id} car={c} />)}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Avis reçus</h2>
        <div className="card p-6">
          <ReviewList reviews={reviews} empty="Pas encore d'avis." />
        </div>
      </section>
    </div>
  );
}
