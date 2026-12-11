import { get } from "@/lib/db";

/** Utilisé par l'hébergeur pour savoir si le site répond (et si la base de données est accessible). */
export async function GET() {
  try {
    get("SELECT 1");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
