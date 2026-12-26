# Couche d'animations 3D Clip.Pro

Des objets 3D brillants (rouge, or, blanc) sortent du bouton cliqué ou des marges, font leur geste, puis repartent.
Couleurs, polices, textes, prix et questionnaire : rien ne change.

## Dossiers
- `src/` : code source. `index.js` est un petit chargeur (2 ko). Le moteur 3D (Three.js, environ 174 ko compressé) ne se télécharge qu'au premier usage.
- `dist/` : fichiers prêts à poser sur le site.
- `site/` : le site en ligne avec seulement 2 lignes ajoutées (voir plus bas) + le dossier `animations/`. On peut le glisser tel quel sur Netlify.
- `apercus/` : vidéos sur ordinateur et sur téléphone.

## Ce qui déclenche quoi (site)
| Moment | Animation |
|---|---|
| Chaque réponse du questionnaire | Petite réaction différente par question, moins de 1 s |
| Choix de la plateforme de live | L'œil sort du bouton, regarde, cligne, rentre dans le bouton |
| Ajout d'un moment du live | Une pince attrape une pépite d'or |
| Choix du style de montage | Un clap claque avec des confettis |
| Choix du rythme / texte | Un mégaphone crache QUOI, MDR, GG en 3D |
| Choix de la formule | Pièces d'or qui jaillissent à gauche et à droite, rebondissent et tombent |
| Demande envoyée | Grand moment de 2 s, seulement après la vraie confirmation du serveur |
| Clic sur un bouton | Petit son (désactivable) |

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
