# projet Ayub — Ayub Drive

Plateforme de location de voitures entre particuliers (modèle « Airbnb de la voiture »).
Projet indépendant, séparé de Statra.

## Lancer le site sur ton Mac

```bash
cd ~/Desktop/"projet Ayub"
npm install      # la première fois seulement
npm run dev
```

Puis ouvre http://localhost:3000 dans ton navigateur. `Ctrl + C` dans le terminal arrête le site.

## Comptes de démonstration

Ils sont créés automatiquement au premier lancement. Mot de passe pour tous : `demo1234`.

| Compte | Rôle |
| --- | --- |
| `client@demo.test` | client, a déjà une demande de réservation |
| `proprietaire@demo.test` | propriétaire de 3 voitures à Lyon |
| `sophie@demo.test` | propriétaire de voitures à Paris |
| `admin@demo.test` | administrateur (onglet « Admin ») |

Pour repartir de zéro : arrête le site, supprime les dossiers `data/` et `uploads/`, puis relance `npm run dev`.

## Ce qui est fait (étape 1)

- Comptes et connexion (un même compte peut louer **et** proposer sa voiture)
- Publication de voitures avec photos, caractéristiques, prix et périodes bloquées
- Recherche par ville et dates (seules les voitures libres s'affichent), filtres prix / marque / catégorie, tri
- Fiche voiture avec calcul du prix en direct
- Demande de réservation → le propriétaire accepte ou refuse → location terminée
- Commission calculée et enregistrée sur chaque réservation (15 % par défaut, modifiable par l'admin)
- Espace client : réservations à venir, historique, annulation
- Espace propriétaire : demandes, revenus à venir et encaissés
- Espace admin : statistiques, validation des annonces, réservations, suspension de comptes, taux de commission

## État des lieux en photos et vidéos

Sur chaque réservation acceptée (bouton « 📷 État des lieux ») :
- **Départ** : à partir de la veille du retrait, le propriétaire dépose 4 à 20 photos et vidéos (100 Mo max par vidéo), le kilométrage, le niveau de carburant et ses remarques, **avant de remettre les clés**.
- **Retour** : même chose quand la voiture revient ; la distance parcourue est calculée automatiquement.
- Le locataire reçoit un email, vérifie et clique sur **« Je confirme »** ou **« Signaler une différence »** (ouvre un litige).
- Un état des lieux enregistré ne peut plus être modifié : il sert de preuve dans les litiges.

## Assistance et automatisations

- **Emails automatiques** à chaque événement : inscription, demande, acceptation/refus, annulation, annonce validée/refusée, nouveau message, litige.
- **Messagerie** client ↔ propriétaire (onglet « Messages ») : les numéros et emails sont masqués tant que la réservation n'est pas confirmée.
- **Centre d'aide** (`/aide`) : FAQ + formulaire. Chaque demande reçoit une **réponse automatique** tirée de la FAQ (mots-clés), puis la réponse de l'équipe depuis Admin → Support.
- **Litiges** : bouton « Signaler un problème » sur une location (pendant et jusqu'à 7 jours après), avec photos, échanges et décision de l'admin (statut, explication, remboursement).
- **Tâches automatiques** toutes les 10 minutes (`src/lib/jobs.ts`) :
  - demande sans réponse sous 48 h → annulée, client et propriétaire prévenus ;
  - rappel la veille du retrait ;
  - location passée en « Terminée » le lendemain du retour ;
  - demande de support sans nouvelles depuis 7 jours → clôturée.
- Pour ajouter une question à la FAQ (et aux réponses automatiques) : modifier `src/lib/faq.ts`.

### Envoyer de vrais emails

En développement, les emails ne partent pas : ils sont visibles dans **Admin → Boîte d'envoi**.
Pour les envoyer vraiment, crée un compte sur resend.com, vérifie ton nom de domaine, puis crée un fichier `.env.local` à la racine :

```
RESEND_API_KEY=ta_cle_resend
EMAIL_FROM="Ayub Drive <contact@ton-domaine.fr>"
SITE_URL=https://ton-domaine.fr
ADMIN_EMAIL=ton-email-pour-les-alertes@exemple.fr
```

Ce fichier est ignoré par git : la clé ne sera jamais envoyée sur GitHub.

## Prochaines étapes

- **Étape 2** : paiement en ligne (Stripe Connect), vérification d'identité et du permis, avis et notes
- **Étape 3** : remboursements réels via Stripe, mise en ligne

## Technique

Next.js 16 (App Router, Server Actions), Tailwind CSS, base SQLite intégrée à Node (`node:sqlite`, fichier `data/app.db`).
Les photos sont stockées dans `uploads/`. Les montants sont en centimes.
