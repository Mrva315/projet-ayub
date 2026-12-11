"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="text-5xl">🛠️</div>
      <h1 className="mt-4 text-2xl font-bold">Oups, un souci technique</h1>
      <p className="mt-2 text-slate-500">Réessayez dans un instant. Si le problème continue, contactez-nous via le centre d&apos;aide.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={reset} className="btn">Réessayer</button>
        <Link href="/aide" className="btn-secondary">Centre d&apos;aide</Link>
      </div>
    </div>
  );
}
