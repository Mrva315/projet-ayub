import Link from "next/link";
import Avatar from "./Avatar";
import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";
import { SITE_NAME } from "@/lib/site";

export default async function Header() {
  const user = await getCurrentUser();
  const unread = user ? unreadCount(user.id) : 0;
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-lg font-bold whitespace-nowrap text-brand-700">
          <span className="bg-violet-anime grid h-8 w-8 place-items-center rounded-lg text-white">🚗</span>
          <span className="text-violet-anime">{SITE_NAME}</span>
        </Link>
        <nav className="-mr-2 flex min-w-0 items-center gap-1 overflow-x-auto text-sm font-medium whitespace-nowrap text-slate-700 lg:gap-2">
          <Link href="/recherche" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Rechercher
          </Link>
          <Link href="/aide" className="rounded-lg px-3 py-2 hover:bg-slate-100">
            Aide
          </Link>
          {user ? (
            <>
              <Link href="/proprietaire" className="rounded-lg px-3 py-2 hover:bg-slate-100">
                Mes voitures
              </Link>
              <Link href="/compte" className="rounded-lg px-3 py-2 hover:bg-slate-100">
                Mes réservations
              </Link>
              <Link href="/messages" className="relative rounded-lg px-3 py-2 hover:bg-slate-100">
                Messages
                {unread > 0 && (
                  <span className="ml-1 rounded-full bg-red-500 px-1.5 py-0.5 text-[11px] font-bold text-white">{unread}</span>
                )}
              </Link>
              {user.role === "admin" && (
                <Link href="/admin" className="rounded-lg px-3 py-2 text-brand-700 hover:bg-brand-50">
                  Admin
                </Link>
              )}
              <Link href="/compte/profil" className="ml-1 shrink-0 rounded-full" title="Mon profil" aria-label="Mon profil">
                <Avatar name={user.name} photo={user.avatar} size={34} />
              </Link>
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
      <div className="bg-violet-anime h-[3px]" aria-hidden />
    </header>
  );
}
