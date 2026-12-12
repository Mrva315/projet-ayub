import Link from "next/link";
import Avatar from "./Avatar";
import { getCurrentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";
import { Suspense } from "react";
import CloseMenuOnNavigate from "./CloseMenuOnNavigate";
import Logo from "./Logo";

export default async function Header() {
  const user = await getCurrentUser();
  const unread = user ? unreadCount(user.id) : 0;
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 whitespace-nowrap" aria-label="Accueil">
          <Logo />
        </Link>
        <MobileMenu user={user} unread={unread} />
        <nav className="-mr-2 hidden min-w-0 items-center gap-1 text-sm font-medium whitespace-nowrap text-slate-700 md:flex lg:gap-2">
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
      <div className="bg-accent-anime h-[3px]" aria-hidden />
    </header>
  );
}

type MenuUser = Awaited<ReturnType<typeof getCurrentUser>>;

/** Menu du téléphone : un bouton ☰ qui déplie les liens (fonctionne sans JavaScript). */
function MobileMenu({ user, unread }: { user: MenuUser; unread: number }) {
  const links: [string, string][] = [["/recherche", "Rechercher une voiture"], ["/aide", "Aide"]];
  if (user) {
    links.push(["/proprietaire", "Mes voitures"], ["/compte", "Mes réservations"], [`/messages`, unread > 0 ? `Messages (${unread})` : "Messages"], ["/compte/profil", "Mon profil"]);
    if (user.role === "admin") links.push(["/admin", "Administration"]);
  } else {
    links.push(["/connexion", "Connexion"]);
  }
  return (
    <details className="group relative md:hidden">
      <summary className="relative grid h-10 w-10 cursor-pointer list-none place-items-center rounded-lg border border-slate-200 text-slate-700 [&::-webkit-details-marker]:hidden" aria-label="Menu">
        <span className="text-xl leading-none group-open:hidden">☰</span>
        <span className="hidden text-xl leading-none group-open:inline">✕</span>
        {unread > 0 && <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500" />}
      </summary>
      <Suspense><CloseMenuOnNavigate /></Suspense>
      <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-brand-500/10">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-brand-50">
            {label}
          </Link>
        ))}
        {!user && <Link href="/inscription" className="btn mt-2 w-full">Créer un compte</Link>}
      </div>
    </details>
  );
}
