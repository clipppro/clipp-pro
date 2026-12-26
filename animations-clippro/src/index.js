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
// Seulement les grands moments du parcours : le choix du pack (grand moment « Validé » de 3 s) et la demande envoyée (plus bas).
// Les autres animations restent dans le moteur (oeil, clap, megaphone, pince, reaction) mais ne sont plus déclenchées par le questionnaire.
const QUESTION_ANIM = { formuleChoix: 'valide' }

function surChoix(champ) {
  const nom = champ.name
  const cible = champ.closest('label') || champ
  const liste = Array.from(document.querySelectorAll(`input[name="${CSS.escape(nom)}"]`))
  const index = Math.max(0, liste.indexOf(champ))
  if (QUESTION_ANIM[nom]) jouer(QUESTION_ANIM[nom], cible, { index, valeur: champ.value })
}

if (document.getElementById('form')) {
  document.addEventListener('change', (e) => {
    const c = e.target
    if (!(c instanceof HTMLInputElement) || !c.closest('#form')) return
    if ((c.type === 'radio' || c.type === 'checkbox') && c.checked) surChoix(c)
  }, true)
  // Les boutons principaux de l'écran du pack (« Je prends ce pack », « Ou teste d'abord une vidéo à 5 € ») choisissent aussi la formule
  document.addEventListener('click', (e) => {
    const b = e.target instanceof Element && e.target.closest('#packGo, #packAlt')
    if (b) jouer('valide', b)
  }, true)
  // Seulement après la vraie confirmation d'envoi (le site envoie cet événement quand le serveur répond « ok »)
  window.addEventListener('clippro:envoye', () => jouer('succes', document.getElementById('merci')))
  // Préchargement dès que le questionnaire démarre ou devient visible
  document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('#formulaire')) precharger() }, { capture: true, passive: true })
  const f = document.getElementById('formulaire')
  if (f && 'IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { precharger(); o.disconnect() } }).observe(f)
}

// ---------- Affiche animée du questionnaire : le logo se monte, tient 2,6 s, recommence ----------
function affiche() {
  const v = document.querySelector('.qcm-affiche video')
  const h2 = document.querySelector('#formBloc > h2')
  if (h2 && !h2.querySelector('.mot')) h2.classList.add('qcm-brille')
  if (!v || reduit()) return
  let visible = false, attente = 0
  const FIN = 1.85, PAUSE = 2600
  const lancer = () => { if (!visible) return; const p = v.play(); p && p.catch(() => {}) }
  const surveiller = () => {
    if (!v.paused && v.currentTime >= FIN) {
      v.pause()
      clearTimeout(attente)
      attente = setTimeout(() => { v.currentTime = 0; lancer() }, PAUSE)
    }
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(surveiller)
  }
  if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(surveiller)
  else v.addEventListener('timeupdate', surveiller)
  v.addEventListener('ended', () => { clearTimeout(attente); attente = setTimeout(() => { v.currentTime = 0; lancer() }, PAUSE) })
  // ne tourne que quand on la voit (batterie, fluidité)
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible) { if (v.paused && v.currentTime < FIN) lancer() } else { v.pause() }
    }, { threshold: 0.25 }).observe(v)
  } else { visible = true; lancer() }
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause() })
  // le son du grand moment est prêt avant le clic
  sons.precharger('/medias/logo-valide.m4a')
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', affiche)
else affiche()

// Petit son au clic sur les boutons et les réponses (site et appli)
document.addEventListener('pointerdown', (e) => {
  const t = e.target instanceof Element && e.target.closest('button, .btn, label.choice, a.btn, [role="button"]')
  if (t && !t.disabled && !t.dataset.clipproSons) sons.clic()
}, { capture: true, passive: true })

// ---------- Réglage visible : couper ou remettre les sons ----------
const lireSons = () => { try { return localStorage.getItem('clippro_sons') !== '0' } catch (e) { return true } }
function reglerSons(actifs) {
  try { localStorage.setItem('clippro_sons', actifs ? '1' : '0') } catch (e) {}
  document.querySelectorAll('[data-clippro-sons]').forEach(majBouton)
  window.dispatchEvent(new CustomEvent('clippro:sons', { detail: { actifs } }))
  if (actifs) sons.clic()
}
const ICONE_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
const ICONE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6"/><path d="M22 9l-5 6"/></svg>'
function majBouton(b) {
  const on = lireSons()
  b.innerHTML = on ? ICONE_ON : ICONE_OFF
  b.setAttribute('aria-pressed', on ? 'false' : 'true')
  b.setAttribute('aria-label', on ? 'Couper les sons' : 'Remettre les sons')
  b.title = on ? 'Sons activés : clique pour les couper' : 'Sons coupés : clique pour les remettre'
}
// Transforme n'importe quel bouton en interrupteur de sons (pour l'écran Réglages de l'appli)
function brancherBoutonSons(b) {
  if (!b || b.dataset.clipproSons) return b
  b.dataset.clipproSons = '1'
  b.addEventListener('click', (e) => { e.preventDefault(); reglerSons(!lireSons()) })
  majBouton(b)
  return b
}
function boutonFlottant() {
  if (window.CLIPPRO_BOUTON_SONS === false || document.getElementById('clipproSons')) return
  const st = document.createElement('style')
  st.textContent = '#clipproSons{position:fixed;left:16px;bottom:calc(16px + var(--cb-h,0px));z-index:61;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;padding:0;cursor:pointer;color:#f2ede4;background:rgba(6,7,10,.66);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px -12px rgba(0,0,0,.8);opacity:.72;transition:opacity .2s,transform .2s}#clipproSons:hover,#clipproSons:focus-visible{opacity:1;transform:scale(1.06)}#clipproSons[aria-pressed=true]{color:#a6a9b1}@media (max-width:760px){#clipproSons{width:34px;height:34px;left:auto;right:14px;bottom:calc(86px + env(safe-area-inset-bottom) + var(--cb-h,0px));opacity:.6}}'
  document.head.appendChild(st)
  const b = document.createElement('button')
  b.type = 'button'; b.id = 'clipproSons'
  document.body.appendChild(brancherBoutonSons(b))
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boutonFlottant)
else boutonFlottant()

// ---------- Pour l'appli ----------
// ClipProAnims.jouer('etape', barreDeSuivi, { etape: 'montage' })  // recue, montage, soustitres, export, verification, livree
// ClipProAnims.jouer('livre', boutonOuCarte)
// ClipProAnims.jouer('compteur', origine, { compteur: elementDuCompteur, de: 120, a: 150, n: 10 })
// Sons : ClipProAnims.sonsActifs(), ClipProAnims.reglerSons(true|false), ClipProAnims.brancherBoutonSons(bouton)
// Mettre window.CLIPPRO_BOUTON_SONS = false avant le script pour cacher le bouton flottant (si l'appli a son propre réglage)
window.ClipProAnims = { jouer, charger, sons, sonsActifs: lireSons, reglerSons, brancherBoutonSons }
