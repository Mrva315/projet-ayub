import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { payoutDashboardLink } from "@/lib/payments";

/** Ouvre le tableau de bord Stripe Express du propriétaire (virements, relevés, IBAN). */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/connexion?suite=/proprietaire/versements", request.url), 303);
  const url = await payoutDashboardLink(user.id).catch(() => null);
  return NextResponse.redirect(new URL(url ?? "/proprietaire/versements", request.url), 303);
}
