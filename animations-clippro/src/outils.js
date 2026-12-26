// Courbes de mouvement : anticipation, rebond, dépassement, retour.
export const borne = (v, a, b) => Math.min(b, Math.max(a, v))
export const lin = (a, b, t) => a + (b - a) * t
export const prog = (t, debut, duree) => borne((t - debut) / duree, 0, 1)
export const sortie = (t) => 1 - Math.pow(1 - t, 3)
export const entree = (t) => t * t * t
export const douce = (t) => t * t * (3 - 2 * t)
export const sortieDos = (t, s = 1.70158) => { const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u }
export const entreeDos = (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t
// ressort amorti : part de 0, file vers 1 avec dépassement
export const ressort = (t, freq = 3.2, amorti = 5.5) => (t <= 0 ? 0 : 1 - Math.exp(-amorti * t) * Math.cos(2 * Math.PI * freq * t))

// Choisit la marge (gauche ou droite) et la taille de l'objet, d'après l'écran et la cible.
export function placer(cible, { min = 220, max = 380, mobileMin = 100, mobileMax = 112, ancreMobile = null } = {}) {
  const vw = window.innerWidth, vh = window.innerHeight
  const r = cible.getBoundingClientRect()
  const cyCible = r.top + r.height / 2
  const mobile = vw < 760
  let cote, S, cx
  if (mobile) {
    S = borne(vw * 0.38, mobileMin, mobileMax)
    cote = 'droite'
    cx = S * 0.1 // dépasse du bord : seule une partie entre dans l'écran
  } else {
    const bloc = (cible.closest('.form-wrap, form, main, section') || cible).getBoundingClientRect()
    const mg = bloc.left, md = vw - bloc.right
    cote = md > mg + 8 ? 'droite' : mg > md + 8 ? 'gauche' : (r.left + r.width / 2 > vw / 2 ? 'gauche' : 'droite')
    const marge = cote === 'gauche' ? mg : md
    // l'objet tient dans la marge sans toucher le contenu (paupières comprises)
    S = borne((marge - 40) / 1.35, min, max)
    cx = Math.max(marge / 2, S * 0.3)
  }
  const R = S / 2
  // Sur téléphone, l'objet s'accroche à une ligne où il reste de la place à droite (pas sur le texte)
  const ancre = mobile && ancreMobile ? document.querySelector(ancreMobile) : null
  const yAncre = () => { if (!ancre) return null; const a = ancre.getBoundingClientRect(); return a.height ? a.top + a.height / 2 : null }
  const cy = borne(yAncre() ?? cyCible, S * 0.8, vh - S * 0.8)
  const W = Math.round(cx + R * 1.8), H = Math.round(R * 3.3)
  const left = cote === 'gauche' ? 0 : vw - W
  const top = Math.round(cy - H / 2)
  // centre de repos dans le canvas, en pixels
  const xRepos = cote === 'gauche' ? cx : W - cx
  const versMonde = (px, py) => [(px - W / 2) / R, -(py - H / 2) / R]
  return { cote, S, R, W, H, left, top, cx, cy, xRepos, versMonde, mobile,
    cible: { x: r.left + r.width / 2, y: cyCible },
    oeilEcran: { x: left + xRepos, y: cy },
    // nouvelle position verticale du canvas si la page défile pendant l'animation
    suivre: () => { const y = yAncre(); return y == null ? null : Math.round(borne(y, S * 0.8, vh - S * 0.8) - H / 2) } }
}
