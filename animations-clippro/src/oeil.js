// L'œil géant : il passe la tête par le bord, regarde le choix, cligne, repart.
import {
  Group, Mesh, SphereGeometry, TorusGeometry, MeshPhysicalMaterial, CanvasTexture,
  SRGBColorSpace, DoubleSide, Color,
} from 'three'
import { borne, lin, prog, sortie, douce, sortieDos, entreeDos, ressort, placer } from './outils.js'

const ROUGE = '#E11D2E', ROUGE_PROFOND = '#A10005', BRAISE = '#FF4D3D', SANG = '#4A0306'
const DUREE = 1520

// Calotte de sphère tournée vers la caméra, avec des coordonnées de texture « à plat »
function calotte(rayon, angle, bosse = 0) {
  const g = new SphereGeometry(rayon, 96, 32, 0, Math.PI * 2, 0, angle)
  g.rotateX(Math.PI / 2)
  const p = g.attributes.position, uv = g.attributes.uv
  const rc = rayon * Math.sin(angle)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    uv.setXY(i, x / rc / 2 + 0.5, y / rc / 2 + 0.5)
    if (bosse) {
      const k = 1 - Math.min(1, (x * x + y * y) / (rc * rc))
      p.setZ(i, p.getZ(i) + bosse * k * k)
    }
  }
  g.computeVertexNormals()
  return g
}

// Iris dessiné une fois (fibres, collerette dorée), pupille redessinée quand elle change de taille
function texIris() {
  const N = 512, c = N / 2
  const fond = document.createElement('canvas'); fond.width = fond.height = N
  const f = fond.getContext('2d')
  let g = f.createRadialGradient(c, c, 0, c, c, c)
  g.addColorStop(0, '#ff7a55'); g.addColorStop(0.32, BRAISE); g.addColorStop(0.58, ROUGE)
  g.addColorStop(0.82, ROUGE_PROFOND); g.addColorStop(0.93, SANG); g.addColorStop(1, '#200103')
  f.fillStyle = g; f.fillRect(0, 0, N, N)
  let s = 7
  const alea = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 260; i++) {
    const a = alea() * Math.PI * 2, r0 = c * (0.3 + alea() * 0.12), r1 = c * (0.62 + alea() * 0.28)
    f.strokeStyle = i % 3 ? 'rgba(255,200,180,0.16)' : 'rgba(60,0,6,0.28)'
    f.lineWidth = 1 + alea() * 2.2
    f.beginPath(); f.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
    f.quadraticCurveTo(c + Math.cos(a + 0.08) * (r0 + r1) / 2, c + Math.sin(a + 0.08) * (r0 + r1) / 2, c + Math.cos(a) * r1, c + Math.sin(a) * r1)
    f.stroke()
  }
  g = f.createRadialGradient(c, c, c * 0.3, c, c, c * 0.56)
  g.addColorStop(0, 'rgba(255,208,128,0)'); g.addColorStop(0.35, 'rgba(255,196,96,0.55)'); g.addColorStop(1, 'rgba(245,166,35,0)')
  f.fillStyle = g; f.fillRect(0, 0, N, N)

  const toile = document.createElement('canvas'); toile.width = toile.height = N
  const t = toile.getContext('2d')
  const tex = new CanvasTexture(toile)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  let dernier = -1
  const pupille = (r) => {
    const q = Math.round(r * 200) / 200
    if (q === dernier) return
    dernier = q
    t.drawImage(fond, 0, 0)
    const gp = t.createRadialGradient(c, c, c * q * 0.86, c, c, c * q * 1.06)
    gp.addColorStop(0, '#050102'); gp.addColorStop(1, 'rgba(5,1,2,0)')
    t.fillStyle = gp; t.beginPath(); t.arc(c, c, c * q * 1.06, 0, Math.PI * 2); t.fill()
    tex.needsUpdate = true
  }
  return { tex, pupille }
}

export function creerOeil({ cible, cadrer }) {
  const box = placer(cible, { ancreMobile: '#quizChap' })
  cadrer(box)
  const sens = box.cote === 'gauche' ? 1 : -1 // vers l'intérieur de l'écran

  const groupe = new Group()      // position, étirement
  const tete = new Group()        // inclinaison d'ensemble
  const globe = new Group()       // ce qui tourne pour regarder
  groupe.add(tete); tete.add(globe)

  const sclere = new Mesh(new SphereGeometry(1, 96, 64), new MeshPhysicalMaterial({
    color: new Color('#f6f1ec'), roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05,
    sheen: 0.4, sheenColor: new Color('#ffd9d2'),
  }))
  const iris = texIris()
  const irisMesh = new Mesh(calotte(1.002, 0.64), new MeshPhysicalMaterial({
    map: iris.tex, emissiveMap: iris.tex, emissive: new Color('#ffffff'), emissiveIntensity: 0.18, roughness: 0.4,
  }))
  const cornee = new Mesh(calotte(1.006, 0.74, 0.085), new MeshPhysicalMaterial({
    transmission: 1, thickness: 0.15, ior: 1.38, roughness: 0, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1, transparent: true,
  }))
  globe.add(sclere, irisMesh, cornee)

  // Paupières : deux demi-coques laquées rouge Clip.Pro, avec un bord arrondi
  const laque = new MeshPhysicalMaterial({
    color: new Color('#b3000c'), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06,
    sheen: 0.5, sheenColor: new Color(BRAISE), side: DoubleSide,
  })
  const bord = new MeshPhysicalMaterial({ color: new Color('#8f0008'), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 })
  function paupiere(haut) {
    const r = haut ? 1.07 : 1.06
    const g = new Group()
    const coque = new Mesh(new SphereGeometry(r, 96, 32, 0, Math.PI * 2, haut ? 0 : Math.PI / 2, Math.PI / 2), laque)
    const anneau = new Mesh(new TorusGeometry(r, haut ? 0.06 : 0.05, 20, 120), bord)
    anneau.rotation.x = Math.PI / 2
    g.add(coque, anneau)
    return g
  }
  const haut = paupiere(true), bas = paupiere(false)
  tete.add(haut, bas)

  // Regard vers le choix cliqué
  const prof = box.S * 2.1
  const dx = box.cible.x - box.oeilEcran.x, dy = box.oeilEcran.y - box.cible.y
  const lacet = borne(Math.atan2(dx, prof), -0.6, 0.6)
  const tangage = borne(Math.atan2(dy, prof), -0.5, 0.5)

  const [xRepos] = box.versMonde(box.xRepos, box.H / 2)
  const xCache = xRepos - sens * (box.cx / box.R + 1.45)

  // ouverture : 0 fermé, 1 repos, >1 grand ouvert
  const angleHaut = (o) => lin(0.1, -0.52, o)
  const angleBas = (o) => lin(-0.08, 0.86, o)

  let xPrec = xCache
  function maj(t) {
    const y = box.suivre()
    if (y != null && y !== box.top) { box.top = y; cadrer(box, true) }
    // 1) Entrée : coup d'œil timide, petit recul (anticipation), puis bond avec dépassement
    let x
    if (t < 130) x = lin(xCache, xCache + sens * 0.6, sortie(t / 130))
    else if (t < 200) x = lin(xCache + sens * 0.6, xCache + sens * 0.46, douce((t - 130) / 70))
    else if (t < 1150) x = lin(xCache + sens * 0.46, xRepos, sortieDos(prog(t, 200, 360), 1.6))
    // 5) Sortie : petit élan vers l'intérieur, puis il file par le bord
    else if (t < 1240) x = lin(xRepos, xRepos + sens * 0.14, sortie((t - 1150) / 90))
    else x = lin(xRepos + sens * 0.14, xCache - sens * 0.2, entreeDos(prog(t, 1240, 260), 1.6))
    const v = (x - xPrec) * sens; xPrec = x
    const vitesse = borne(Math.abs(v) * 7, 0, 1)
    groupe.position.set(x, 0, 0)

    // étirement selon la vitesse + écrasement au clignement
    const cligne = t > 690 && t < 850 ? Math.sin(Math.PI * prog(t, 690, 160)) : 0
    groupe.scale.set(1 + 0.16 * vitesse - 0.02 * cligne, 1 - 0.1 * vitesse - 0.06 * cligne, 1)

    // 2) Paupières : plissées en arrivant, grandes ouvertes (surprise), puis repos
    let oH = 0.42, oB = 0.55
    if (t >= 300) {
      const k = prog(t, 300, 700)
      const r = ressort(k, 2.4, 5)
      oH = lin(0.42, 1, r) + 0.38 * Math.exp(-7 * k)
      oB = lin(0.55, 1, r)
    }
    // 3) Clignement
    if (cligne) { oH *= 1 - cligne; oB *= 1 - cligne * 0.92 }
    // 4) Œil qui sourit : la paupière du bas remonte
    if (t > 880 && t < 1160) { const k = Math.sin(Math.PI * prog(t, 880, 280)); oB = lin(oB, 0.6, k) }
    if (t >= 1160) { const k = prog(t, 1160, 280); oH = lin(1, 0.5, k); oB = lin(1, 0.6, k) }
    haut.rotation.x = angleHaut(oH)
    bas.rotation.x = angleBas(oB)

    // Regard : il cherche, puis fixe le choix (avec un léger dépassement)
    let ry = sens * 0.15, rx = 0
    if (t >= 140) { const r = ressort(prog(t, 140, 700), 2.2, 6); ry = lin(sens * 0.15, lacet, r); rx = lin(0, -tangage, r) }
    if (t >= 1150) { const k = douce(prog(t, 1150, 220)); ry = lin(lacet, -sens * 0.2, k); rx = lin(-tangage, 0, k) }
    globe.rotation.set(rx, ry, 0)

    // Pupille : se serre de surprise, puis s'élargit en fixant le choix
    let p = 0.36
    if (t > 260 && t < 460) p = lin(0.36, 0.27, Math.sin(Math.PI * prog(t, 260, 200)))
    else if (t >= 460) p = lin(0.36, 0.47, douce(prog(t, 460, 220)) * (1 - prog(t, 1120, 220)))
    iris.pupille(p)

    // Tête : inclinaison vivante, petit hochement après le clignement
    const hoche = t > 870 && t < 1150 ? Math.sin(2 * Math.PI * prog(t, 870, 280)) * 0.09 : 0
    tete.rotation.set(hoche, sens * 0.12, -sens * 0.1 * (1 - douce(prog(t, 200, 400))) + Math.sin(t / 240) * 0.025)
  }

  function nettoyer() {
    groupe.traverse((o) => { if (o.geometry) o.geometry.dispose() })
    ;[sclere.material, irisMesh.material, cornee.material, laque, bord].forEach((m) => m.dispose())
    iris.tex.dispose()
  }

  return { groupe, duree: DUREE, maj, nettoyer }
}
