# Couche d'animations Clip.Pro (prototype : l'œil)

- `src/` : code source. `index.js` est un petit chargeur (moins de 1 ko) ; le moteur 3D (`moteur.js`, Three.js) n'est téléchargé qu'au premier usage.
- `dist/` : fichiers prêts à poser sur le site (`clippro-anims.js` + le morceau `clippro-3d-*.js`).
- `apercus/` : vidéos et images de l'œil sur ordinateur et sur téléphone.

Installation sur le site (pas encore faite, en attente d'accord) : copier `dist/` dans `/animations/` et ajouter avant `</body>` :

    <script type="module" src="/animations/clippro-anims.js"></script>

Rien ne change dans les couleurs, les textes, les prix ni le questionnaire. Si la personne a demandé à réduire les animations, ou si WebGL n'est pas disponible, rien ne s'affiche.
