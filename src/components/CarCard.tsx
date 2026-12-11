import Link from "next/link";
import CarImage from "./CarImage";
import { euros } from "@/lib/format";
import { RatingSummary } from "./Stars";

export type CarListItem = {
  id: number;
  brand: string;
  model: string;
  year: number;
  category: string;
  city: string;
  price_per_day: number;
  seats: number;
  transmission: string;
  fuel: string;
  photo: string | null;
  rating?: number | null;
  reviews_count?: number;
};

export default function CarCard({ car, query = "" }: { car: CarListItem; query?: string }) {
  return (
    <Link
      href={`/voitures/${car.id}${query}`}
      className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="aspect-[16/10] overflow-hidden bg-slate-100">
        <CarImage
          photo={car.photo}
          category={car.category}
          alt={`${car.brand} ${car.model}`}
          className="transition group-hover:scale-105"
        />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">
              {car.brand} {car.model}
            </h3>
            <p className="text-sm text-slate-500">
              {car.year} · {car.city}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {car.category}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {car.seats} places · {car.transmission} · {car.fuel}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-lg font-bold text-slate-900">
            {euros(car.price_per_day)} <span className="text-sm font-normal text-slate-500">/ jour</span>
          </p>
          <RatingSummary avg={car.rating ?? null} count={car.reviews_count ?? 0} />
        </div>
      </div>
    </Link>
  );
}
