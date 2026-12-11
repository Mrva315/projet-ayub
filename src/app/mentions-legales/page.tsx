import LegalPage from "@/components/LegalPage";
import { LEGAL, SITE_NAME } from "@/lib/site";

export const metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        Le site {SITE_NAME} est édité par {LEGAL.company}, {LEGAL.legalForm} au capital de {LEGAL.capital},
        dont le siège social est situé {LEGAL.address}, immatriculée sous le numéro {LEGAL.registration}.
        Numéro de TVA : {LEGAL.vat}.
      </p>
      <p>Directeur de la publication : {LEGAL.publisher}. Contact : {LEGAL.contactEmail}.</p>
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
        Pour signaler un contenu illicite (annonce, avis, message), écrivez-nous via le centre d&apos;aide ou à {LEGAL.contactEmail}.
        Nous le retirons rapidement s&apos;il est manifestement illicite.
      </p>
    </LegalPage>
  );
}
