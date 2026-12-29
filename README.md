# 29 - PSSI, PowerPoint MEWO

Jeu couplé au PowerPoint « PSSI, PowerPoint MEWO » (cours FM02 Politique de sécurité, RNCP39611 BC03, 3 jours).

Le moteur commun est relié par sous-module Git (dossier `moteur/`). Ce dépôt ne contient que le contenu propre du jeu : questions, banque, numéro, titre et configuration.

- `index.html` : accueil des étudiants. `livrables-29.html` (avec `app-29.js` et `style-29.css`) : écrans JOUEUR et TDC. `projection.html` : écran PROJECTION (pseudos seulement). `enseignant.html` : entrée de la tour, avec le lien du document enseignant confidentiel.
- `remise-29.html` et `remise-29.js` : remise finale (PSSI complète et charte), écrans JOUEUR et TDC, dépôt différé sur le relais.
- `questions-29.js` : énoncés, propositions et étiquettes de page des trois supports, sans aucune clé. À régénérer si les PowerPoint changent.
- `contexte-29.js` : fiche « Contexte » de Novaria, affichée par le bouton du même nom (joueur, tour, projection).
- `corriges-29.js` : clés et corrections détaillées, chiffrées avec le code de la tour. `cles-tour.js` : clé publique de la tour et clé privée chiffrée. Le code n'est jamais dans ce dépôt.

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
