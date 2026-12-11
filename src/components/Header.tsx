import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/site";

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">🚗</span>
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-slate-700 sm:gap-3">
          <Link href="/recherche" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Rechercher
          </Link>
          {user ? (
            <>
              <Link href="/proprietaire" className="rounded-lg px-3 py-2 hover:bg-slate-100">
                Mes voitures
              </Link>
              <Link href="/compte" className="rounded-lg px-3 py-2 hover:bg-slate-100">
                Mes réservations
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="rounded-lg px-3 py-2 text-brand-700 hover:bg-brand-50">
                  Admin
                </Link>
              )}
              <form action={logout}>
                <button className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100">
                  Déconnexion
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/connexion" className="rounded-lg px-3 py-2 hover:bg-slate-100">
                Connexion
              </Link>
              <Link href="/inscription" className="btn">
                Créer un compte
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
