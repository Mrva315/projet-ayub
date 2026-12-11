import Link from "next/link";
import { createTicket } from "@/app/actions/support";
import { Alert, PageTitle } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { FAQ } from "@/lib/faq";
import { TICKET_CATEGORIES } from "@/lib/support";

export const metadata = { title: "Centre d'aide" };

export default async function HelpPage({ searchParams }: PageProps<"/aide">) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const sections = [...new Set(FAQ.map((f) => f.section))];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageTitle title="Centre d'aide" subtitle="Les réponses aux questions les plus fréquentes, et notre équipe si besoin." />
      {user && (
        <p className="mb-6 text-sm">
          <Link href="/aide/demandes" className="font-semibold text-brand-600">Voir mes demandes au support →</Link>
        </p>
      )}

      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section}>
            <h2 className="mb-3 text-lg font-semibold">{section}</h2>
            <div className="card divide-y divide-slate-100">
              {FAQ.filter((f) => f.section === section).map((f) => (
                <details key={f.id} id={f.id} className="group p-4">
                  <summary className="cursor-pointer list-none font-medium text-slate-800 marker:hidden">
                    <span className="mr-2 inline-block text-brand-600 transition group-open:rotate-90">›</span>
                    {f.question}
                  </summary>
                  <p className="mt-2 pl-5 text-sm text-slate-600">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section id="contact" className="card mt-12 p-6">
        <h2 className="text-lg font-semibold">Vous n&apos;avez pas trouvé ? Écrivez-nous</h2>
        <p className="mb-4 text-sm text-slate-500">
          Vous recevez une première réponse automatique tout de suite, puis la réponse de notre équipe par email.
        </p>
        <Alert message={sp.erreur} />
        <form action={createTicket} className="space-y-4">
          {!user && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">Votre nom</label>
                <input className="input" id="name" name="name" required />
              </div>
              <div>
                <label className="label" htmlFor="email">Votre email</label>
                <input className="input" id="email" name="email" type="email" required />
              </div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="category">Sujet</label>
              <select className="input" id="category" name="category">
                {TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="subject">Titre</label>
              <input className="input" id="subject" name="subject" maxLength={150} required placeholder="En quelques mots" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="message">Message</label>
            <textarea className="input min-h-32" id="message" name="message" required maxLength={5000} />
          </div>
          <button className="btn">Envoyer ma demande</button>
        </form>
      </section>
    </div>
  );
}
