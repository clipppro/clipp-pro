# Couche d'animations 3D Clip.Pro

Des objets 3D brillants (rouge, or, blanc) sortent du bouton cliqué ou des marges, font leur geste, puis repartent.
Couleurs, polices, textes, prix et questionnaire : rien ne change.

## Dossiers
- `src/` : code source. `index.js` est un petit chargeur (2 ko). Le moteur 3D (Three.js, environ 174 ko compressé) ne se télécharge qu'au premier usage.
- `dist/` : fichiers prêts à poser sur le site.
- `site/` : le site en ligne avec seulement 2 lignes ajoutées (voir plus bas) + le dossier `animations/`. On peut le glisser tel quel sur Netlify.
- `apercus/` : vidéos sur ordinateur et sur téléphone.

## Ce qui déclenche quoi (site)
Seulement les grands moments du parcours :
1. Choix de la formule : pièces d'or qui jaillissent à gauche et à droite, rebondissent et tombent.
2. Demande envoyée : grand moment de 2 s, seulement après la vraie confirmation du serveur.
3. Clic sur un bouton : petit son, coupable avec le bouton son visible en bas de l'écran.

L'œil, le clap, le mégaphone, la pince et les petites réactions restent dans le moteur mais ne sont plus déclenchés.

## Les 2 lignes ajoutées à index.html
1. Avant `</body>` : `<script type="module" src="/animations/clippro-anims.js"></script>`
2. Dans l'envoi du formulaire, juste après `if (res && res.ok) {` :
   `try { window.dispatchEvent(new CustomEvent('clippro:envoye')); } catch(x) {}`

## Pour l'appli (à brancher dans son code source)
    window.ClipProAnims.jouer('etape', barreDeSuivi, { etape: 'montage' })   // recue, montage, soustitres, export, verification, livree
    window.ClipProAnims.jouer('livre', boutonVoirLaVideo)
    window.ClipProAnims.jouer('compteur', origine, { compteur: elementDuCompteur, de: 1240, a: 1290, n: 10 })

## Sécurité et confort
- Si la personne a demandé à réduire les animations, ou si WebGL manque, rien ne s'affiche.
- Couper les sons : `localStorage.clippro_sons = '0'`.
- La toile 3D ne bloque aucun clic et disparaît dès que l'animation est finie.

## Grand moment « Validé » (choix du pack) et affiche du questionnaire

- Au clic sur « Je prends ce pack », « Ou teste d'abord » ou une autre formule : 3 s plein écran. Le clap de cinéma jaillit du bouton et se clipse, l'écran passe au rouge sombre, le logo Clip.Pro se monte (vidéo du logo), « VALIDÉ ! » s'imprime en relief, son du logo si les sons sont activés.
- En haut du questionnaire : affiche rectangulaire avec le logo qui se monte, tient 2,6 s, puis recommence. Le titre brille au même rythme.
- Fichiers nécessaires dans le site : `medias/logo-boucle.mp4`, `medias/logo-boucle.jpg`, `medias/logo-valide.m4a`.
- Lumière et ombres : ombres réelles sur les objets, ombre portée sur la page, halo qui éclaire le site, page assombrie pendant le moment « demande envoyée ».
- Cahier des charges de chaque animation : voir `EXIGENCES.md`.
