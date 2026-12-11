import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { startIdentityCheck } from "@/lib/identity";

/** Envoie le locataire sur la page sécurisée Stripe pour photographier son permis et faire un selfie. */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("suite") ?? "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "";
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/connexion?suite=/compte/verification", request.url), 303);
  try {
    return NextResponse.redirect(new URL(await startIdentityCheck(user.id, next), request.url), 303);
  } catch (e) {
    console.error("[stripe] identity", e);
    const back = new URL("/compte/verification", request.url);
    back.searchParams.set("erreur", "Impossible de démarrer la vérification pour le moment. Réessayez dans un instant.");
    return NextResponse.redirect(back, 303);
  }
}
