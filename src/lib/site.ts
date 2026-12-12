// Nom de la plateforme : à changer ici pour renommer tout le site.
export const SITE_NAME = "MTL Location";
export const SITE_TAGLINE = "La location de voitures entre particuliers";

/*
 * Informations légales affichées dans les mentions légales, les CGU et la politique de confidentialité.
 * Laisser à null ce qui n'existe pas encore : les pages affichent alors un texte provisoire propre.
 * ⚠️ À compléter une fois l'entreprise créée, puis à faire relire par un juriste avant l'ouverture.
 */
export const LEGAL: {
  company: string | null;      // ex. "MTL Location SAS" ou "Prénom Nom (EI)"
  legalForm: string | null;    // ex. "SAS au capital de 1 000 €" ou "entrepreneur individuel"
  address: string | null;      // adresse du siège / de domiciliation
  registration: string | null; // ex. "SIRET 123 456 789 00012" ou "RCS Lyon 123 456 789"
  vat: string | null;          // n° de TVA, ou null si franchise en base de TVA
  publisher: string | null;    // directeur de la publication (toi)
  contactEmail: string | null; // ex. "contact@mtl-location.fr" (une fois le domaine acheté)
  host: string;
  mediator: string | null;     // médiateur de la consommation choisi après la création
  insurer: string | null;      // assureur partenaire
  updatedAt: string;
} = {
  company: null,
  legalForm: null,
  address: null,
  registration: null,
  vat: null,
  publisher: null,
  contactEmail: "contact@pavillonparis.com",
  host: "Railway Corporation, 548 Market St PMB 68956, San Francisco, CA 94104, États-Unis — railway.com",
  mediator: null,
  insurer: null,
  updatedAt: "12 décembre 2026",
};

/** Façon de nous contacter, avec ou sans adresse email dédiée. */
export const LEGAL_CONTACT = LEGAL.contactEmail
  ? `${LEGAL.contactEmail} ou via le centre d'aide du site`
  : "via le centre d'aide du site (rubrique Aide → Contacter le support)";
