import LegalPage from "@/components/LegalPage";
import { LEGAL, LEGAL_CONTACT, SITE_NAME } from "@/lib/site";

export const metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      {LEGAL.company ? (
        <p>
          Le site {SITE_NAME} est édité par {LEGAL.company}{LEGAL.legalForm && `, ${LEGAL.legalForm}`}
          {LEGAL.address && `, dont le siège est situé ${LEGAL.address}`}
          {LEGAL.registration && `, immatriculée sous le numéro ${LEGAL.registration}`}.
          {LEGAL.vat ? ` Numéro de TVA : ${LEGAL.vat}.` : " TVA non applicable, article 293 B du CGI."}
        </p>
      ) : (
        <p>
          {SITE_NAME} est en cours de lancement. L&apos;identité complète de l&apos;éditeur (dénomination, adresse et
          numéro d&apos;immatriculation) sera publiée ici dès l&apos;immatriculation de l&apos;entreprise.
        </p>
      )}
      <p>
        {LEGAL.publisher && <>Directeur de la publication : {LEGAL.publisher}. </>}Contact : {LEGAL_CONTACT}.
      </p>
      <h2>Hébergement</h2>
      <p>{LEGAL.host}</p>
      <h2>Rôle de la plateforme</h2>
      <p>
        {SITE_NAME} est une plateforme de mise en relation entre particuliers propriétaires de véhicules et
        particuliers souhaitant les louer. {SITE_NAME} n&apos;est ni propriétaire ni loueur des véhicules proposés.
      </p>
      <h2>Propriété intellectuelle</h2>
      <p>
        Les éléments du site (textes, logo, design, code) sont protégés. Les photos et contenus publiés par les membres
        restent leur propriété ; ils accordent à {SITE_NAME} le droit de les afficher sur la plateforme.
      </p>
      <h2>Signaler un contenu</h2>
      <p>
        Pour signaler un contenu illicite (annonce, avis, message), écrivez-nous {LEGAL_CONTACT}.
        Nous le retirons rapidement s&apos;il est manifestement illicite.
      </p>
    </LegalPage>
  );
}
