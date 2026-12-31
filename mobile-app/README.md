# Démo mobile Tovery

Cette démo Expo/React Native est conçue pour iPhone et Android. Elle simule la réservation, le paiement Mobile Money et le code de confirmation. Aucun paiement ni SMS réel n’est envoyé.

## Voir la démo sur un téléphone

1. Installer **Expo Go** depuis l’App Store ou Google Play.
2. Télécharger le ZIP du dépôt GitHub et l’extraire sur un ordinateur.
3. Ouvrir un terminal dans le dossier `mobile-app`.
4. Lancer :

```sh
npm install
npx expo start --tunnel
```

5. Scanner le QR code avec Expo Go. Sur iPhone, ouvrir le QR avec l’appareil photo, puis choisir Expo Go.

La démo commence avec 19 places occupées sur 20 aujourd’hui. Après la 20e réservation, la journée se bloque. Sur l’écran de confirmation, Tovery peut simuler la fin du service : une place est alors libérée. Les jours suivants proposent des horaires fictifs. Les tarifs du salon restent à définir.


## Installer comme une vraie application avec l’icône Tovery

Un profil EAS est configuré dans `eas.json`. Depuis `mobile-app`, après connexion à un compte Expo :

```sh
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

Le résultat Android est un APK installable qui place l’icône Tovery sur l’écran d’accueil. Pour créer une version iPhone installable, lancer `npx eas-cli build --platform ios --profile preview`; la distribution iPhone nécessite les identifiants et certificats Apple adaptés. Ces builds sont des démonstrations; les paiements restent simulés.


## Mes réservations

Après une réservation de démonstration, le client la retrouve dans l’onglet **Mes réservations** avec son code, son service, la date, l’heure et l’opérateur choisi. Les données sont gardées localement sur le même téléphone, même après fermeture de la démo. Ce reçu est une preuve de réservation de démonstration; le paiement est simulé et aucune preuve de paiement réelle n’est créée.


## Espace Tovery

L’onglet **Tovery** présente les rendez-vous actifs, le code client, les coordonnées et le moyen de paiement de démonstration. Le bouton **Marquer servi** conserve le rendez-vous dans l’historique et libère une place. Le tableau de bord de cette démo partage le stockage local du téléphone; l’application officielle devra synchroniser ces données avec un serveur.
