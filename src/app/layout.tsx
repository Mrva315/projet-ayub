import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import Header from "@/components/Header";
import IntroAnimation from "@/components/IntroAnimation";
import Logo from "@/components/Logo";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} · ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description:
    "Louez la voiture d'un particulier près de chez vous, ou rentabilisez la vôtre.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <div className="halo-cockpit" aria-hidden />
        <IntroAnimation />
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-black">
          <div className="bg-accent-anime h-[3px]" aria-hidden />
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-4">
            <div>
              <Logo size={40} />
              <p className="mt-2 text-slate-500">{SITE_TAGLINE}.</p>
            </div>
            <FooterCol title="Louer" links={[["/recherche", "Trouver une voiture"], ["/compte", "Mes réservations"], ["/messages", "Messages"]]} />
            <FooterCol title="Proposer" links={[["/proprietaire/voitures/nouvelle", "Publier ma voiture"], ["/proprietaire", "Mes voitures"], ["/aide#gagner", "Combien je gagne ?"]]} />
            <FooterCol title="Aide et infos" links={[["/aide", "Centre d'aide"], ["/cgu", "CGU"], ["/confidentialite", "Confidentialité"], ["/mentions-legales", "Mentions légales"]]} />
          </div>
          <p className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
        </footer>
      </body>
    </html>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="font-semibold text-slate-800">{title}</div>
      <ul className="mt-2 space-y-1.5">
        {links.map(([href, label]) => (
          <li key={href}><Link href={href} className="text-slate-500 hover:text-brand-700">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
