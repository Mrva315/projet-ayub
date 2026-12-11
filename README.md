# projet Ayub — MTL Location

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
EMAIL_FROM="MTL Location <contact@ton-domaine.fr>"
SITE_URL=https://ton-domaine.fr
ADMIN_EMAIL=ton-email-pour-les-alertes@exemple.fr
```

Ce fichier est ignoré par git : la clé ne sera jamais envoyée sur GitHub.

## Paiement (Stripe)

Le parcours d'argent :

1. **Demande** : le locataire paie par carte via Stripe Checkout. Le montant est **bloqué** (empreinte), pas débité.
   Les dates sont réservées 35 minutes le temps du paiement.
2. **Acceptation** : le montant est débité. **Refus / pas de réponse sous 48 h** : l'empreinte est levée, rien n'est débité.
3. **Annulation** par le locataire après acceptation : remboursé à 100 % jusqu'à 2 jours avant le retrait, 50 % ensuite.
   Annulation par l'admin : remboursé à 100 %. **Litige** : l'admin indique un montant, il est remboursé sur la carte.
4. **Versement** : 7 jours après la fin de la location (sans litige en cours), la part du propriétaire
   (encaissé − remboursements − commission) est virée sur son compte Stripe, puis sur son IBAN.
   Le propriétaire ajoute son IBAN dans « Mes voitures » → « 💸 Versements ».

**Sans clé Stripe, tout marche en mode simulation** (page de paiement factice, aucun argent réel). L'admin voit le mode
dans l'onglet « Paiements ».

### Activer Stripe (mode test, gratuit)

1. Crée un compte sur stripe.com, reste en **mode test**, et active **Connect** (Paramètres → Connect, plateforme « marketplace »).
2. Copie ta clé secrète de test (`sk_test_…`) dans un fichier `.env.local` à la racine du projet (jamais dans le chat ni sur GitHub) :
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```
3. Webhook (filet de sécurité si le client ferme la page après avoir payé) : en local, installe la Stripe CLI puis
   `stripe listen --forward-to localhost:3000/api/stripe/webhook` (elle affiche le `whsec_…`). En ligne : Stripe → Développeurs →
   Webhooks → `https://ton-domaine/api/stripe/webhook`, événements `checkout.session.completed`, `checkout.session.expired`, `account.updated`.
4. Redémarre `npm run dev`. Carte de test : `4242 4242 4242 4242`, date future, n'importe quel code.

Les frais Stripe (environ 1,5 % + 0,25 € par paiement européen, plus les frais Connect) sont payés par la plateforme, sur la commission.

## Vérification du permis (Stripe Identity)

Avant sa première location, le locataire vérifie son permis : photo recto/verso + selfie sur la page sécurisée Stripe.
Stripe lit la date de naissance et la date d'obtention ; le site valide automatiquement si le locataire a au moins
21 ans et le permis depuis au moins 2 ans (réglable dans `src/lib/identity.ts`). Badge « ✅ Permis vérifié » sur le profil
et dans les demandes reçues par les propriétaires. L'admin peut valider ou réinitialiser à la main (onglet Utilisateurs).

- Sans clé Stripe : simulation (le locataire saisit ses dates).
- Avec Stripe : activer **Identity** dans le tableau de bord Stripe (gratuit en mode test ; environ 1,50 € par vérification en réel).
  Webhook : ajouter les événements `identity.verification_session.verified`, `.requires_input`, `.processing`.
- **Âge minimum** : Stripe ne transmet la date de naissance (donnée sensible) qu'à une clé restreinte dédiée. Sans elle, le site
  contrôle l'authenticité du permis, le selfie et l'ancienneté du permis (2 ans), mais pas l'âge. Pour activer le contrôle d'âge :
  Stripe → Développeurs → Clés API → « Créer une clé restreinte » avec le droit Identity « lecture des résultats sensibles »
  (Stripe peut demander de justifier l'usage), puis `STRIPE_IDENTITY_KEY=rk_test_...` dans `.env.local`.
- Compte de démo `client@demo.test` : déjà vérifié.

## Mise en ligne

Le site a besoin d'un serveur qui tourne en continu avec un **disque permanent** (base SQLite + photos) :
Railway, Render, Fly.io ou un petit VPS. (Pas Vercel/Netlify : leur stockage est effacé à chaque requête.)

1. Créer le service à partir du dépôt GitHub : le `Dockerfile` est détecté automatiquement.
2. Ajouter un **volume** monté sur `/data`.
3. Renseigner les variables listées dans `env.example` (SITE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, clés Stripe, Resend).
4. Brancher le nom de domaine (https fourni par l'hébergeur), puis dans Stripe : adresse du site, webhook
   `https://ton-domaine/api/stripe/webhook`, et passage en mode réel quand tout est prêt.

Sécurités en production : aucun compte de démo n'est créé (l'admin vient de ADMIN_EMAIL/ADMIN_PASSWORD), cookies
sécurisés, connexion bloquée après 10 essais ratés (15 min), limites sur l'inscription et le mot de passe oublié.
Page de santé pour l'hébergeur : `/api/health`.

### État actuel (11 déc. 2026)

- En ligne sur **https://projet-ayub-production.up.railway.app** (Railway, région Europe, essai gratuit).
- Railway redéploie automatiquement à chaque envoi sur la branche `main`.
- Déjà réglé : volume `/data`, variable `SITE_URL`.
- Reste à ajouter dans Railway → Variables : `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `STRIPE_SECRET_KEY`
  (puis plus tard `STRIPE_WEBHOOK_SECRET`, Resend, nom de domaine).

## Prochaines étapes

- Assurance partenaire, mise en ligne (hébergement, nom de domaine, Stripe en mode réel)

## Technique

Next.js 16 (App Router, Server Actions), Tailwind CSS, base SQLite intégrée à Node (`node:sqlite`, fichier `data/app.db`).
Les photos sont stockées dans `uploads/`. Les montants sont en centimes.
