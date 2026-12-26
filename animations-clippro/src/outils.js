// Courbes de mouvement (anticipation, rebond, dépassement, retour) et placement à l'écran.
export const borne = (v, a, b) => Math.min(b, Math.max(a, v))
export const lin = (a, b, t) => a + (b - a) * t
export const prog = (t, debut, duree) => borne((t - debut) / duree, 0, 1)
export const sortie = (t) => 1 - Math.pow(1 - t, 3)
export const entree = (t) => t * t * t
export const douce = (t) => t * t * (3 - 2 * t)
export const sortieDos = (t, s = 1.70158) => { const u = t - 1; return 1 + (s + 1) * u * u * u + s * u * u }
export const entreeDos = (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t
export const ressort = (t, freq = 3.2, amorti = 5.5) => (t <= 0 ? 0 : 1 - Math.exp(-amorti * t) * Math.cos(2 * Math.PI * freq * t))
export const cloche = (t, debut, duree) => (t <= debut || t >= debut + duree ? 0 : Math.sin(Math.PI * (t - debut) / duree))
export const bezier = (o, c, d, k) => { const u = 1 - k; return [u * u * o[0] + 2 * u * k * c[0] + k * k * d[0], u * u * o[1] + 2 * u * k * c[1] + k * k * d[1]] }
export function alea(graine = 1) { let s = graine * 9301 + 49297; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

export const mobile = () => window.innerWidth < 760

// Où poser l'objet : la marge libre la plus large (ordinateur), ou le bord droit (téléphone).
// o = point de départ (centre du bouton cliqué), d = point d'arrivée, S = taille de l'objet en pixels.
export function zone(cible, { petit = false, ancreMobile = null } = {}) {
  const vw = window.innerWidth, vh = window.innerHeight
  const r = cible ? cible.getBoundingClientRect() : { left: vw / 2, top: vh / 2, width: 0, height: 0, right: vw / 2, bottom: vh / 2 }
  const o = [r.left + r.width / 2, r.top + r.height / 2]
  if (vw < 760) {
    const S = petit ? borne(vw * 0.24, 78, 96) : borne(vw * 0.29, 100, 118)
    let y = o[1]
    // Petites réactions : à droite du titre de la question, pour ne pas cacher la réponse cochée
    const a = (ancreMobile && document.querySelector(ancreMobile)) || (petit && cible && cible.closest('.etape') && cible.closest('.etape').querySelector('.q'))
    if (a) { const ra = a.getBoundingClientRect(); if (ra.height) y = ra.top + ra.height / 2 }
    y = borne(y, S * 0.7, vh - S * 0.7)
    // L'objet reste entier à l'écran (avant, un tiers dépassait du bord droit)
    return { mobile: true, S, o, d: [vw - S * 0.52 - 6, y], cote: 'droite', sens: -1, vw, vh, r }
  }
  const bloc = ((cible && cible.closest('form, .form-wrap, main, section')) || document.body).getBoundingClientRect()
  const mg = Math.max(0, bloc.left), md = Math.max(0, vw - bloc.right)
  const cote = md >= mg ? 'droite' : 'gauche'
  const marge = Math.max(mg, md)
  const S = petit ? borne((marge - 40) / 1.3, 200, 240) : borne((marge - 40) / 1.3, 220, 380)
  let x = Math.max(marge / 2, S * 0.36)
  x = cote === 'gauche' ? x : vw - x
  const y = borne(o[1], S * 0.65, vh - S * 0.65)
  return { mobile: false, S, o, d: [x, y], cote, sens: cote === 'gauche' ? 1 : -1, vw, vh, r }
}
