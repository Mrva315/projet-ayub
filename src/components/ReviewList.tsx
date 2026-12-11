import Link from "next/link";
import Avatar from "./Avatar";
import { Stars } from "./Stars";
import type { ReviewRow } from "@/lib/reviews";

export default function ReviewList({ reviews, empty }: { reviews: ReviewRow[]; empty: string }) {
  if (reviews.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="space-y-4">
      {reviews.map((r) => (
        <li key={r.id} className="flex gap-3">
          <Link href={`/profil/${r.author_id}`}><Avatar name={r.author_name} photo={r.author_avatar} size={40} /></Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/profil/${r.author_id}`} className="font-semibold hover:underline">{r.author_name}</Link>
              <Stars rating={r.rating} size="text-sm" />
              <span className="text-xs text-slate-400">
                {new Date(r.created_at + "Z").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
              </span>
            </div>
            {r.comment && <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{r.comment}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
