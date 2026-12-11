import Stripe from "stripe";
import { syncIdentity } from "@/lib/identity";
import { abandonCheckout, confirmAuthorization, syncAccount } from "@/lib/payments";

/*
 * Notifications envoyées par Stripe (filet de sécurité si le locataire ferme son navigateur après avoir payé).
 * Événements à activer dans Stripe : checkout.session.completed, checkout.session.expired, account.updated,
 * identity.verification_session.verified, identity.verification_session.requires_input, identity.verification_session.processing.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!secret || !key) return new Response("Webhook non configuré", { status: 503 });

  let event: Stripe.Event;
  try {
    event = new Stripe(key).webhooks.constructEvent(
      await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch (e) {
    return new Response(`Signature invalide : ${(e as Error).message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
        if (s.metadata?.booking_id && pi) await confirmAuthorization(Number(s.metadata.booking_id), pi);
        break;
      }
      case "checkout.session.expired": {
        const s = event.data.object;
        if (s.metadata?.booking_id) await abandonCheckout(Number(s.metadata.booking_id));
        break;
      }
      case "identity.verification_session.verified":
      case "identity.verification_session.requires_input":
      case "identity.verification_session.processing":
        await syncIdentity(event.data.object.id);
        break;
      case "account.updated":
        await syncAccount(event.data.object.id);
        break;
    }
  } catch (e) {
    console.error("[stripe] webhook", event.type, e);
    return new Response("Erreur de traitement", { status: 500 }); // Stripe réessaiera
  }
  return new Response("ok");
}
