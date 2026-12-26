// Clip.Pro — couche d'animations 3D et de sons. Petit chargeur (moins de 2 ko) :
// le moteur 3D n'est téléchargé qu'au premier usage, ou juste avant quand le navigateur est libre.
// Rien ne s'affiche si la personne a demandé à réduire les animations, ou sans WebGL.
import { sons } from './sons.js'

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
const precharger = () => ('requestIdleCallback' in window ? requestIdleCallback(charger, { timeout: 2000 }) : setTimeout(charger, 600))

// ---------- Branchement sur le site (questionnaire) ----------
const QUESTION_ANIM = { live: 'oeil', style: 'clap', rythme: 'megaphone', formuleChoix: 'pieces' }
const QUESTIONS_REACTION = ['objectif', 'frequence', 'viewers', 'jeu', 'travail', 'revenus', 'besoin', 'blocage', 'plateforme', 'reductions', 'source', 'demarrage']

function surChoix(champ) {
  const nom = champ.name
  const cible = champ.closest('label') || champ
  const liste = Array.from(document.querySelectorAll(`input[name="${CSS.escape(nom)}"]`))
  const index = Math.max(0, liste.indexOf(champ))
  if (QUESTION_ANIM[nom]) jouer(QUESTION_ANIM[nom], cible, { index, valeur: champ.value })
  else if (QUESTIONS_REACTION.includes(nom)) jouer('reaction', cible, { question: nom, index, valeur: champ.value })
}

if (document.getElementById('form')) {
  document.addEventListener('change', (e) => {
    const c = e.target
    if (!(c instanceof HTMLInputElement) || !c.closest('#form')) return
    if ((c.type === 'radio' || c.type === 'checkbox') && c.checked) surChoix(c)
  }, true)
  // Un moment ajouté (bouton « Ajouter ce moment ») : la pince attrape une pépite
  const moments = document.getElementById('vodMoments')
  if (moments) {
    let avant = moments.children.length
    new MutationObserver(() => {
      const n = moments.children.length
      if (n > avant) jouer('pince', document.getElementById('vodAjouter') || moments)
      avant = n
    }).observe(moments, { childList: true })
  }
  // Seulement après la vraie confirmation d'envoi (le site envoie cet événement quand le serveur répond « ok »)
  window.addEventListener('clippro:envoye', () => jouer('succes', document.getElementById('merci')))
  // Préchargement dès que le questionnaire démarre ou devient visible
  document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('#formulaire')) precharger() }, { capture: true, passive: true })
  const f = document.getElementById('formulaire')
  if (f && 'IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { precharger(); o.disconnect() } }).observe(f)
}

// Petit son au clic sur les boutons et les réponses (site et appli)
document.addEventListener('pointerdown', (e) => {
  const t = e.target instanceof Element && e.target.closest('button, .btn, label.choice, a.btn, [role="button"]')
  if (t && !t.disabled) sons.clic()
}, { capture: true, passive: true })

// ---------- Pour l'appli ----------
// ClipProAnims.jouer('etape', barreDeSuivi, { etape: 'montage' })  // recue, montage, soustitres, export, verification, livree
// ClipProAnims.jouer('livre', boutonOuCarte)
// ClipProAnims.jouer('compteur', origine, { compteur: elementDuCompteur, de: 120, a: 150, n: 10 })
window.ClipProAnims = { jouer, charger, sons }
