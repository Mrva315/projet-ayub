import Link from "next/link";
import { createCar } from "@/app/actions/cars";
import CarForm from "@/components/CarForm";
import { Alert, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getCommissionRate } from "@/lib/db";

export const metadata = { title: "Publier une voiture" };

export default async function NewCarPage({ searchParams }: PageProps<"/proprietaire/voitures/nouvelle">) {
  await requireUser("/proprietaire/voitures/nouvelle");
  const sp = await searchParams;
  const rate = Math.round(getCommissionRate() * 100);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/proprietaire" className="text-sm text-slate-500 hover:text-slate-800">← Mes voitures</Link>
      <PageTitle
        title="Publier une voiture"
        subtitle={`Votre annonce est vérifiée automatiquement et mise en ligne tout de suite si tout est bon. La plateforme prélève ${rate} % sur chaque location.`}
      />
      <Alert message={sp.erreur} />
      <div className="card p-6">
        <CarForm action={createCar} submitLabel="Publier l'annonce" />
      </div>
    </div>
  );
}
