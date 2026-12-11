import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { onboardingLink } from "@/lib/payments";

/**
 * Envoie le propriétaire sur le formulaire sécurisé de Stripe (identité + IBAN).
 * Sert aussi d'adresse « refresh_url » : Stripe y renvoie si le lien a expiré.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/connexion?suite=/proprietaire/versements", request.url), 303);
  try {
    return NextResponse.redirect(new URL(await onboardingLink(user.id), request.url), 303);
  } catch (e) {
    console.error("[stripe] onboarding", e);
    const back = new URL("/proprietaire/versements", request.url);
    back.searchParams.set("erreur", "Impossible d'ouvrir la page Stripe pour le moment. Réessayez dans un instant.");
    return NextResponse.redirect(back, 303);
  }
}
