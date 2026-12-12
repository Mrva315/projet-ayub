/*
 * Questions fréquentes. Elles servent à deux choses :
 *  1. la page /aide ;
 *  2. les réponses automatiques : quand quelqu'un écrit au support, on cherche
 *     les mots-clés de son message et on lui envoie tout de suite les réponses utiles.
 * Pour ajouter une question, ajoute simplement un élément dans cette liste.
 */

export type FaqEntry = {
  id: string;
  section: "Louer" | "Proposer ma voiture" | "Paiement" | "Sécurité" | "Compte";
  question: string;
  answer: string;
  keywords: string[];
};

export const FAQ: FaqEntry[] = [
  {
    id: "reserver",
    section: "Louer",
    question: "Comment réserver une voiture ?",
    answer:
      "Cherchez par ville et par dates, ouvrez la fiche d'une voiture puis cliquez sur « Demander à réserver ». Le propriétaire a 48 h pour accepter. Vous recevez un email dès qu'il répond.",
    keywords: ["reserver", "louer"],
  },
  {
    id: "annuler",
    section: "Louer",
    question: "Comment annuler ma réservation ?",
    answer:
      "Allez dans « Mes réservations » et cliquez sur « Annuler », jusqu'à la veille de la date de retrait. Avant l'acceptation du propriétaire : rien n'est débité. Après : remboursement intégral si vous annulez au moins 2 jours avant le retrait, 50 % au-delà. Le montant remboursé est affiché sous le bouton, et le propriétaire est prévenu automatiquement.",
    keywords: ["annuler", "annulation", "rembourser", "changer", "modifier"],
  },
  {
    id: "sans-reponse",
    section: "Louer",
    question: "Le propriétaire ne répond pas, que se passe-t-il ?",
    answer:
      "Sans réponse sous 48 h, la demande est annulée automatiquement et vous êtes prévenu par email. Rien ne vous est facturé, et vous pouvez réserver une autre voiture.",
    keywords: ["repond", "reponse", "attente", "attendre", "proprietaire", "48"],
  },
  {
    id: "documents",
    section: "Louer",
    question: "Quels documents dois-je présenter ?",
    answer:
      "Un permis de conduire valide et une pièce d'identité. Le propriétaire les vérifie à la remise des clés, en même temps que l'état des lieux.",
    keywords: ["permis", "papier", "document", "identite", "carte"],
  },
  {
    id: "etat-des-lieux",
    section: "Sécurité",
    question: "Comment se passe l'état des lieux ?",
    answer:
      "Au départ et au retour, faites ensemble le tour de la voiture : photos de chaque côté, kilométrage et niveau de carburant. Gardez ces photos : elles servent de preuve en cas de litige.",
    keywords: ["etat", "lieux", "rayure", "kilometrage", "carburant", "essence", "photo"],
  },
  {
    id: "litige",
    section: "Sécurité",
    question: "Il y a eu un problème pendant la location (dégât, retard…)",
    answer:
      "Ouvrez un litige depuis « Mes réservations » (locataire) ou « Mes voitures » (propriétaire), dans les 7 jours après la fin de la location. Ajoutez des photos : notre équipe étudie le dossier avec les deux parties et rend une décision.",
    keywords: ["litige", "degat", "accident", "accroche", "probleme", "retard", "casse", "sale", "plainte", "reclamation"],
  },
  {
    id: "assurance",
    section: "Sécurité",
    question: "La voiture est-elle assurée pendant la location ?",
    answer:
      "Chaque location sera couverte par l'assurance partenaire de la plateforme (dommages, vol, assistance). Les conditions détaillées seront indiquées au moment du paiement.",
    keywords: ["assurance", "assure", "vol", "accident", "franchise", "sinistre"],
  },
  {
    id: "publier",
    section: "Proposer ma voiture",
    question: "Comment proposer ma voiture ?",
    answer:
      "Cliquez sur « Publier ma voiture », remplissez les informations et ajoutez des photos. Notre équipe vérifie l'annonce, puis elle est mise en ligne : vous recevez un email de confirmation.",
    keywords: ["publier", "annonce", "proposer", "mettre", "ajouter", "voiture"],
  },
  {
    id: "gagner",
    section: "Proposer ma voiture",
    question: "Combien vais-je gagner ?",
    answer:
      "Vous fixez votre prix par jour. La plateforme prélève une commission (15 % par défaut) sur chaque location ; le reste est pour vous. Le montant exact est affiché sur chaque demande.",
    keywords: ["gagner", "commission", "revenu", "argent", "prix", "tarif", "combien"],
  },
  {
    id: "disponibilites",
    section: "Proposer ma voiture",
    question: "Comment bloquer les dates où j'utilise ma voiture ?",
    answer:
      "Dans « Mes voitures », ouvrez votre voiture puis la partie « Disponibilités » et bloquez les dates. La voiture n'apparaîtra plus dans les recherches sur cette période.",
    keywords: ["bloquer", "disponibilite", "dates", "calendrier", "indisponible"],
  },
  {
    id: "permis",
    section: "Sécurité",
    question: "Pourquoi dois-je vérifier mon permis ?",
    answer:
      "Pour protéger les propriétaires, chaque locataire vérifie son permis avant sa première location : une photo du permis et un selfie, en 2 minutes, via notre partenaire Stripe. Il faut avoir le permis depuis au moins 2 ans (4 ans pour les voitures de sport et de luxe). C'est à faire une seule fois, depuis « Mes réservations » ou au moment de réserver. Vos documents ne sont pas visibles par les propriétaires.",
    keywords: ["permis", "identite", "verification", "verifier", "selfie", "age", "jeune", "conducteur", "papiers"],
  },
  {
    id: "paiement",
    section: "Paiement",
    question: "Quand suis-je payé / quand dois-je payer ?",
    answer:
      "Locataire : vous payez par carte en faisant votre demande, via Stripe (paiement sécurisé). Le montant est seulement bloqué : il n'est débité que si le propriétaire accepte, sinon il est libéré. Propriétaire : votre part (prix − commission) est virée automatiquement sur votre compte bancaire 7 jours après la fin de la location ; ajoutez votre IBAN dans « Mes voitures » → « Versements ». Ne payez jamais en dehors de la plateforme : vous ne seriez ni assuré ni protégé.",
    keywords: ["paiement", "payer", "paye", "virement", "carte", "rib", "argent", "verse"],
  },
  {
    id: "mot-de-passe",
    section: "Compte",
    question: "J'ai oublié mon mot de passe",
    answer:
      "Écrivez-nous via le formulaire ci-dessous avec l'email de votre compte : notre équipe vous aidera à récupérer l'accès.",
    keywords: ["mot", "passe", "connexion", "connecter", "oublie", "acces", "compte"],
  },
];

/** Normalise un texte : minuscules, sans accents. */
function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Trouve les questions fréquentes les plus proches d'un message. */
export function matchFaq(text: string, max = 2): FaqEntry[] {
  const words = new Set(normalize(text).split(/[^a-z0-9]+/).filter((w) => w.length > 2));
  return FAQ.map((f) => ({
    f,
    score: f.keywords.filter((k) => [...words].some((w) => w.startsWith(k) || (k.startsWith(w) && w.length >= 4))).length,
  }))
    .filter((x) => x.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.f);
}
