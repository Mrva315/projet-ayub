import { headers } from "next/headers";

/*
 * Limite le nombre de tentatives (connexion, mot de passe oublié…) pour bloquer
 * ceux qui essaient des milliers de mots de passe. Stocké en mémoire du serveur.
 */
const hits = new Map<string, number[]>();

/** Renvoie true si l'action est autorisée, false si la limite est atteinte. */
export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.every((t) => now - t > windowMs)) hits.delete(k);
  return true;
}

/** Adresse IP du visiteur (transmise par l'hébergeur). */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "inconnue";
}
