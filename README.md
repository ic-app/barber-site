# Tovery — site vitrine

Site vitrine responsive pour Tovery, barber shop à Limete Résidentiel, Kinshasa. Identité noire et blanche rehaussée d’or, logo Tovery fourni, galerie photo en mouvement derrière le texte et animations 3D.

## Contenu

- Accueil, présentation, services, galerie et coordonnées.
- Appel direct au **099 125 4990** pour réserver.
- Horaires : lundi–jeudi 07:30–20:30, vendredi 07:30–21:30, samedi 07:30–22:00, dimanche fermé.
- Tarifs indiqués **Sur demande**.


## Application mobile Tovery

Une démo Expo est disponible dans `mobile-app/`. Elle comprend maintenant :

- des espaces client et salon séparés, avec navigation retour;
- une maquette d’agenda salon sur 21 jours;
- le réglage local des services, tarifs, horaires, adresse et téléphone;
- l’historique de réservation client, avec demande de changement ou annulation;
- des boutons de démonstration pour le rappel client et le paiement mobile.
- un accueil client avec photos, des cartes de services illustrées, une confirmation mise en valeur et un bouton pour préparer l’événement dans Google Calendar.
- une galerie de sept photos et une liste de sept services assortis; les photos sont aussi utilisées dans les cartes de services, et toucher une photo lance la réservation correspondante.
- un espace admin « Photos » pour choisir une image sur le téléphone, la nommer, l’associer à un service et la publier localement dans la galerie client; la synchronisation en ligne reste à connecter.
- des notifications locales : rappel une heure avant le rendez-vous, puis rappel hebdomadaire après que le salon marque la visite terminée. Pour notifier les clients sur leurs propres téléphones, il faudra une base de données et un service push distant.

Les réservations, les prix et les réglages sont enregistrés localement sur l’appareil. Ils ne sont pas partagés entre les téléphones. L’espace Tovery n’a pas encore de véritable authentification; les paiements et SMS/WhatsApp sont simulés. Avant une utilisation réelle, il faut connecter une base de données, un service de connexion admin, un opérateur de paiement mobile et un fournisseur SMS/WhatsApp. Ne pas saisir de clés secrètes dans l’application.

Pour lancer la démo : `cd mobile-app`, puis `npm install` et `npx expo start`.

## Fichiers

- `index.html` : contenu, logo et photos d’ambiance.
- `logo tovery.jpeg` : logo fourni par Tovery.
- `styles.css` : identité noir et blanc, mise en page responsive, effets 3D et animations.
- `script.js` : menu mobile, apparition au défilement, inclinaison 3D au pointeur et année automatique.

Le site est statique et ne nécessite pas de dépendances à installer. Les photos et polices sont chargées depuis Unsplash et Google Fonts. Les mouvements respectent le réglage système « réduire les animations ».

## Avant la version définitive

Les photos sont des images d’ambiance externes, pas des photos du salon Tovery. Les remplacer par des photos réelles du salon et de l’équipe pour une présentation plus authentique. Confirmer également la liste des services.

## Sources photo

- [Barber at Work — Unsplash](https://unsplash.com/photos/grayscale-photography-of-inside-barber-shop-IJneOmEkO2A)
- [André Reis — Unsplash](https://unsplash.com/ja/@andrereispt)
- Images servies par le CDN Unsplash. [Licence Unsplash](https://unsplash.com/license).

Le site se publie automatiquement avec GitHub Pages quand un changement est fusionné dans `main`.
