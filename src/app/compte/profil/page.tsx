import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { changePassword, deleteAccount, removeAvatar, updateProfile } from "@/app/actions/profile";
import Avatar from "@/components/Avatar";
import { RatingSummary } from "@/components/Stars";
import { Alert, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { userRating } from "@/lib/reviews";

export const metadata = { title: "Mon profil" };

export default async function ProfilePage({ searchParams }: PageProps<"/compte/profil">) {
  const user = await requireUser("/compte/profil");
  const sp = await searchParams;
  const rating = userRating(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle title="Mon profil" subtitle={user.email} />
        <div className="flex gap-2">
          <Link href={`/profil/${user.id}`} className="btn-secondary">Voir mon profil public</Link>
          <form action={logout}><button className="btn-secondary">Déconnexion</button></form>
        </div>
      </div>
      <Alert message={sp.ok} tone="success" />
      <Alert message={sp.erreur} />

      <section className="card p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={user.name} photo={user.avatar} size={80} />
          <div>
            <div className="text-lg font-semibold">{user.name}</div>
            <RatingSummary avg={rating.avg} count={rating.count} />
            {user.avatar && (
              <form action={removeAvatar} className="mt-1">
                <button className="text-xs font-semibold text-red-600">Supprimer la photo</button>
              </form>
            )}
          </div>
        </div>
        <form action={updateProfile} className="space-y-4">
          <div>
            <label className="label" htmlFor="avatar">Photo de profil (une vraie photo inspire confiance)</label>
            <input className="input" id="avatar" name="avatar" type="file" accept="image/jpeg,image/png,image/webp" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Prénom et nom</label>
              <input className="input" id="name" name="name" defaultValue={user.name} required maxLength={60} />
            </div>
            <div>
              <label className="label" htmlFor="city">Ville</label>
              <input className="input" id="city" name="city" defaultValue={user.city ?? ""} maxLength={60} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="phone">Téléphone (jamais affiché publiquement)</label>
            <input className="input" id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} maxLength={20} />
          </div>
          <div>
            <label className="label" htmlFor="bio">À propos de moi</label>
            <textarea className="input min-h-24" id="bio" name="bio" maxLength={600} defaultValue={user.bio}
              placeholder="Présentez-vous en quelques mots : ce que vous faites, pourquoi vous louez…" />
          </div>
          <button className="btn">Enregistrer</button>
        </form>
      </section>

      <section id="securite" className="card p-6">
        <h2 className="mb-4 text-lg font-semibold">Mot de passe</h2>
        <form action={changePassword} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="current">Mot de passe actuel</label>
            <input className="input" id="current" name="current" type="password" required autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="next">Nouveau (8 caractères min.)</label>
            <input className="input" id="next" name="next" type="password" minLength={8} required autoComplete="new-password" />
          </div>
          <button className="btn-secondary">Modifier</button>
        </form>
      </section>

      <section id="suppression" className="card border-red-100 p-6">
        <h2 className="text-lg font-semibold text-red-700">Supprimer mon compte</h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Vos informations personnelles seront effacées et vos annonces retirées. Les traces des locations passées
          sont conservées de façon anonyme pour des raisons comptables. Cette action est définitive.
        </p>
        <form action={deleteAccount} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="confirm">Tapez SUPPRIMER</label>
            <input className="input" id="confirm" name="confirm" required autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="password">Votre mot de passe</label>
            <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <button className="btn-danger">Supprimer définitivement</button>
        </form>
      </section>
    </div>
  );
}
