// Clip.Pro — couche d'animations. Petit chargeur : le moteur 3D n'est
// téléchargé qu'au moment où il sert (ou juste avant, quand le navigateur est libre).
// Rien ne s'affiche si la personne a demandé à réduire les animations.

const reduit = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let moteur = null
function charger() {
  if (!moteur) moteur = import('./moteur.js').then((m) => m.creerMoteur()).catch(() => null)
  return moteur
}

async function jouer(nom, cible, options = {}) {
  if (reduit() && !options.forcer) return
  const m = await charger()
  if (m) return m.jouer(nom, cible, options)
}

// Branchement sur le questionnaire du site : « Tu lives sur quelle plateforme ? »
document.addEventListener('change', (e) => {
  const champ = e.target
  if (!(champ instanceof HTMLInputElement)) return
  if (champ.name === 'live' && champ.checked) {
    jouer('oeil', champ.closest('label') || champ)
  }
}, true)

// Préchargement discret dès que le questionnaire démarre
document.addEventListener('click', (e) => {
  const t = e.target
  if (t instanceof Element && t.closest('.ent-go, #formulaire')) {
    const go = () => charger()
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 })
    else setTimeout(go, 300)
  }
}, { capture: true, passive: true })

window.ClipProAnims = { jouer, charger }
