import LegalPage from "@/components/LegalPage";
import { getCommissionRate } from "@/lib/db";
import { DISPUTE_WINDOW_DAYS } from "@/lib/disputes";
import { FREE_CANCELLATION_DAYS, LATE_CANCELLATION_REFUND, PAYOUT_DELAY_DAYS } from "@/lib/payments";
import { MIN_LICENSE_YEARS, SPORT_CATEGORIES, SPORT_LICENSE_YEARS } from "@/lib/identity";
import { REVIEW_WINDOW_DAYS } from "@/lib/reviews";
import { LEGAL, SITE_NAME } from "@/lib/site";

export const metadata = { title: "Conditions générales d'utilisation" };

export default function CguPage() {
  const rate = Math.round(getCommissionRate() * 1000) / 10;
  return (
    <LegalPage title="Conditions générales d'utilisation et de vente">
      <h2>1. Objet</h2>
      <p>
        Les présentes conditions encadrent l&apos;utilisation de {SITE_NAME}, plateforme qui met en relation des
        propriétaires de voitures (« Propriétaires ») et des personnes souhaitant les louer (« Locataires »).
        {SITE_NAME} agit en tant qu&apos;intermédiaire : le contrat de location est conclu directement entre le
        Propriétaire et le Locataire.
      </p>

      <h2>2. Inscription</h2>
      <ul>
        <li>Il faut être majeur et fournir des informations exactes.</li>
        <li>Pour louer, il faut un permis de conduire valide obtenu depuis au moins {MIN_LICENSE_YEARS} ans
          ({SPORT_LICENSE_YEARS} ans pour les voitures des catégories {SPORT_CATEGORIES.join(" et ")}).
          Avant sa première location, le Locataire fait vérifier son permis en ligne (photo du permis et selfie) par notre prestataire Stripe.
          Le permis original est présenté au Propriétaire à la remise des clés.</li>
        <li>Le compte est personnel ; vous êtes responsable de la confidentialité de votre mot de passe.</li>
      </ul>

      <h2>3. Annonces</h2>
      <p>
        Le Propriétaire garantit être autorisé à louer le véhicule, que celui-ci est en bon état, assuré, à jour de son
        contrôle technique, et que l&apos;annonce (photos, description, prix) est sincère. Chaque annonce est vérifiée par
        {SITE_NAME} avant sa mise en ligne et peut être retirée si elle ne respecte pas ces règles.
      </p>

      <h2>4. Réservation</h2>
      <ul>
        <li>Le Locataire envoie une demande de réservation ; le Propriétaire dispose de 48 heures pour l&apos;accepter ou la refuser.</li>
        <li>Sans réponse dans ce délai, ou à la date de retrait, la demande est automatiquement annulée.</li>
        <li>La réservation est ferme dès son acceptation par le Propriétaire.</li>
      </ul>

      <h2>5. Prix et commission</h2>
      <p>
        Le prix par jour est fixé librement par le Propriétaire. {SITE_NAME} perçoit une commission de {rate} % du
        montant de chaque location, déduite du montant reversé au Propriétaire. Le prix total est affiché au
        Locataire avant toute demande.
      </p>

      <h2>6. Paiement</h2>
      <ul>
        <li>Le paiement s&apos;effectue par carte bancaire au moment de la demande, via notre prestataire de paiement Stripe. {SITE_NAME} ne conserve aucune donnée de carte.</li>
        <li>Le montant est d&apos;abord bloqué (empreinte bancaire). Il n&apos;est débité que lorsque le Propriétaire accepte la demande ; en cas de refus ou d&apos;absence de réponse, il est libéré.</li>
        <li>La part du Propriétaire (montant encaissé, moins les remboursements et la commission) lui est versée {PAYOUT_DELAY_DAYS} jours après la fin de la location, si aucun litige n&apos;est en cours. Pour la recevoir, il doit enregistrer son identité et son compte bancaire auprès de Stripe.</li>
        <li>Tout paiement en dehors de la plateforme est interdit.</li>
      </ul>

      <h2>7. Annulation</h2>
      <ul>
        <li>Avant l&apos;acceptation du Propriétaire, le Locataire peut annuler sans frais : rien n&apos;est débité.</li>
        <li>Après l&apos;acceptation, le Locataire peut annuler jusqu&apos;à la veille du retrait : remboursement intégral s&apos;il annule au moins {FREE_CANCELLATION_DAYS} jours avant la date de retrait, {Math.round(LATE_CANCELLATION_REFUND * 100)} % sinon. La part non remboursée revient au Propriétaire, commission déduite.</li>
        <li>{SITE_NAME} peut annuler une réservation en cas de fraude, de manquement grave ou de force majeure ; le Locataire est alors intégralement remboursé.</li>
        <li>Les remboursements sont effectués sur la carte utilisée pour payer, sous 5 à 10 jours selon la banque.</li>
      </ul>

      <h2>8. Remise des clés et état des lieux</h2>
      <p>
        Avant la remise des clés, le Propriétaire dépose sur la plateforme un état des lieux de départ (photos, vidéos,
        kilométrage, niveau de carburant), que le Locataire vérifie et confirme. Un état des lieux de retour est réalisé
        de la même manière. Une fois enregistrés, ces états des lieux ne peuvent plus être modifiés et font foi entre les parties.
      </p>

      <h2>9. Assurance</h2>
      <p>
        {LEGAL.insurer
          ? `Chaque location est couverte par le contrat souscrit par ${SITE_NAME} auprès de ${LEGAL.insurer}. Les garanties, franchises et exclusions sont détaillées sur chaque réservation.`
          : `Le contrat d'assurance couvrant les locations est en cours de souscription. Ses garanties, franchises et exclusions seront précisées ici et sur chaque réservation avant l'ouverture des locations.`}
      </p>

      <h2>10. Litiges</h2>
      <p>
        En cas de problème (dégât, retard, propreté…), le Locataire ou le Propriétaire peut ouvrir un litige pendant la
        location et jusqu&apos;à {DISPUTE_WINDOW_DAYS} jours après sa fin. {SITE_NAME} examine les éléments fournis (états des
        lieux, photos, messages) et propose une solution. Cette médiation ne prive pas les parties de leurs recours légaux.
      </p>
      <p>
        Conformément au Code de la consommation, le consommateur peut recourir gratuitement à un médiateur de la consommation
        {LEGAL.mediator ? ` : ${LEGAL.mediator}.` : ". Ses coordonnées seront indiquées ici dès sa désignation."}
      </p>

      <h2>11. Avis</h2>
      <p>
        Après une location, chaque partie peut laisser un avis pendant {REVIEW_WINDOW_DAYS} jours. Les avis doivent être
        sincères et respectueux ; {SITE_NAME} peut masquer un avis injurieux, diffamatoire ou sans rapport avec la location.
      </p>

      <h2>12. Comportements interdits</h2>
      <ul>
        <li>Contourner la plateforme pour conclure ou payer une location en dehors de {SITE_NAME}.</li>
        <li>Publier de fausses informations, de faux avis ou des contenus illicites.</li>
        <li>Sous-louer un véhicule, le confier à un conducteur non déclaré ou l&apos;utiliser à des fins illégales.</li>
      </ul>
      <p>Tout manquement peut entraîner la suspension ou la suppression du compte.</p>

      <h2>13. Responsabilité</h2>
      <p>
        {SITE_NAME} met tout en œuvre pour assurer le bon fonctionnement du service mais n&apos;est pas partie au contrat
        de location. Chaque membre est responsable des informations qu&apos;il publie et du respect de ses engagements.
      </p>

      <h2>14. Données personnelles</h2>
      <p>Voir notre politique de confidentialité.</p>

      <h2>15. Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit français.</p>
    </LegalPage>
  );
}
