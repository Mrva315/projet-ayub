/**
 * Masque les numéros de téléphone et adresses email dans un message.
 * Exemple : « appelle-moi au 06 12 34 56 78 » → « appelle-moi au [coordonnées masquées] ».
 */
export function maskContactDetails(text: string): string {
  const MASK = "[coordonnées masquées]";
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, MASK)
    .replace(/(?:\+33\s?|0033\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g, MASK);
}
