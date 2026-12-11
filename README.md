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

## Prochaines étapes

- **Étape 2** : paiement en ligne (Stripe Connect), vérification d'identité et du permis, avis et notes
- **Étape 3** : état des lieux avec photos, réclamations, litiges et remboursements, mise en ligne

## Technique

Next.js 16 (App Router, Server Actions), Tailwind CSS, base SQLite intégrée à Node (`node:sqlite`, fichier `data/app.db`).
Les photos sont stockées dans `uploads/`. Les montants sont en centimes.
