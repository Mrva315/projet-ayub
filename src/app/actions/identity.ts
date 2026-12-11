"use server";

import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { isIsoDate } from "@/lib/format";
import { adminSetIdentity, simulateIdentity } from "@/lib/identity";
import { paymentMode } from "@/lib/payments";

/** N'accepte que des chemins internes au site pour la redirection « suite ». */
const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "";
};

export async function simulateIdentityAction(formData: FormData) {
  const user = await requireUser("/compte/verification");
  if (paymentMode() !== "simulation") redirect("/compte/verification");
  const next = safeNext(formData.get("suite"));
  const birth = formData.get("birth");
  const issued = formData.get("issued");
  if (!isIsoDate(birth) || !isIsoDate(issued))
    redirect(`/compte/verification/simulation?erreur=${encodeURIComponent("Indiquez les deux dates.")}&suite=${encodeURIComponent(next)}`);
  const refusal = await simulateIdentity(user.id, birth as string, issued as string);
  if (refusal) redirect(`/compte/verification?erreur=${encodeURIComponent(refusal)}`);
  redirect(next || `/compte/verification?ok=${encodeURIComponent("Identité et permis vérifiés !")}`);
}

export async function adminIdentityAction(formData: FormData) {
  await requireAdmin();
  await adminSetIdentity(Number(formData.get("userId")), formData.get("decision") === "verify");
  redirect("/admin?onglet=utilisateurs");
}
