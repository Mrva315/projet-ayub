import { NextResponse, type NextRequest } from "next/server";
import { confirmCheckoutSession } from "@/lib/payments";

/** Retour de Stripe Checkout après paiement : on vérifie la session auprès de Stripe, puis on confirme la demande. */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const to = new URL("/compte", request.url);
  try {
    const bookingId = sessionId ? await confirmCheckoutSession(sessionId) : null;
    if (bookingId) to.searchParams.set("ok", "Paiement validé : le montant est bloqué sur votre carte, et la demande envoyée au propriétaire.");
    else to.searchParams.set("erreur", "Le paiement n'a pas été finalisé.");
  } catch (e) {
    console.error("[stripe] retour", e);
    to.searchParams.set("erreur", "Impossible de vérifier le paiement. S'il a été validé, la demande apparaîtra d'ici quelques minutes.");
  }
  return NextResponse.redirect(to, 303);
}
