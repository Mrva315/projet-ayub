"use client";

import { useFormStatus } from "react-dom";

/** Bouton d'envoi qui indique que l'envoi est en cours (utile pour les vidéos). */
export default function SubmitButton({ label, pendingLabel, className = "btn" }: { label: string; pendingLabel: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
