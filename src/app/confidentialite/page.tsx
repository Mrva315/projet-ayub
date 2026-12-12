import LegalPage from "@/components/LegalPage";
import { LEGAL, LEGAL_CONTACT, SITE_NAME } from "@/lib/site";

export const metadata = { title: "Politique de confidentialité" };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité">
      <h2>Responsable du traitement</h2>
      <p>
        {LEGAL.company ? `${LEGAL.company}${LEGAL.address ? `, ${LEGAL.address}` : ""}` : "L'éditeur du site (voir les mentions légales)"}.
        {" "}Contact : {LEGAL_CONTACT}.
      </p>

      <h2>Données collectées</h2>
      <ul>
        <li>Compte : nom, email, ville, téléphone (facultatif), photo et présentation (facultatives), mot de passe (stocké chiffré).</li>
        <li>Annonces : informations et photos des véhicules.</li>
        <li>Locations : dates, montants, états des lieux (photos, vidéos, kilométrage), avis, litiges.</li>
        <li>Échanges : messages entre membres et demandes au support.</li>
      </ul>

      <h2>Pourquoi nous les utilisons</h2>
      <ul>
        <li>Fournir le service : comptes, annonces, réservations, messagerie (exécution du contrat).</li>
        <li>Sécurité et prévention de la fraude, traitement des litiges (intérêt légitime).</li>
        <li>Obligations comptables et fiscales (obligation légale).</li>
        <li>Emails liés à vos réservations et à votre compte (exécution du contrat).</li>
      </ul>

      <h2>Qui y a accès</h2>
      <p>
        L&apos;équipe {SITE_NAME}, l&apos;autre partie d&apos;une location pour les informations nécessaires, et nos prestataires
        techniques (hébergeur, service d&apos;envoi d&apos;emails, et prestataire de paiement une fois le paiement en ligne activé).
        Vos données ne sont jamais vendues.
      </p>

      <h2>Durée de conservation</h2>
      <ul>
        <li>Compte : tant qu&apos;il est actif, puis anonymisation à la suppression.</li>
        <li>Locations et factures : 10 ans (obligations comptables), de façon anonymisée si le compte est supprimé.</li>
        <li>États des lieux et litiges : [à compléter, ex. 5 ans après la location].</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        {SITE_NAME} n&apos;utilise qu&apos;un seul cookie, strictement nécessaire pour vous garder connecté. Aucun cookie de
        publicité ni de mesure d&apos;audience : aucun bandeau de consentement n&apos;est donc nécessaire.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous pouvez accéder à vos données, les corriger (page « Mon profil »), les supprimer (bouton « Supprimer mon
        compte »), vous opposer à un traitement ou demander leur portabilité en nous écrivant {LEGAL_CONTACT}.
        Vous pouvez aussi saisir la CNIL (cnil.fr).
      </p>
    </LegalPage>
  );
}
