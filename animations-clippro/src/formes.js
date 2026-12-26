// Bibliothèque d'objets 3D : tous arrondis (biseaux doux), même famille.
import {
  Shape, Path, ExtrudeGeometry, LatheGeometry, Vector2, Vector3, Mesh, Group, IcosahedronGeometry,
  CylinderGeometry, TorusGeometry, SphereGeometry, CatmullRomCurve3, TubeGeometry, CanvasTexture,
  SRGBColorSpace, MeshPhysicalMaterial, Color, BoxGeometry, PlaneGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { Font } from 'three/examples/jsm/loaders/FontLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import policeJson from './police-archivo.json'
import { mat, matsLogo } from './materiaux.js'

const geoCache = {}
const memo = (k, f) => geoCache[k] || (geoCache[k] = f())

export function extruder(shape, { prof = 0.28, biseau = 0.09 } = {}) {
  const g = new ExtrudeGeometry(shape, { depth: prof, bevelEnabled: true, bevelThickness: biseau, bevelSize: biseau * 0.85, bevelSegments: 7, curveSegments: 28 })
  g.center()
  // ramène la plus grande dimension à 1
  g.computeBoundingBox(); const b = g.boundingBox
  const s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y)
  g.scale(s, s, s)
  return g
}

const formes2D = {
  etoile() {
    const s = new Shape(), n = 5
    for (let i = 0; i <= n * 2; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? 0.45 : 1
      const p = [Math.cos(a) * r, Math.sin(a) * r]
      i ? s.lineTo(...p) : s.moveTo(...p)
    }
    return s
  },
  coeur() {
    const s = new Shape()
    s.moveTo(0, -0.9)
    s.bezierCurveTo(-0.2, -0.65, -1, -0.25, -1, 0.25)
    s.bezierCurveTo(-1, 0.75, -0.45, 0.95, 0, 0.55)
    s.bezierCurveTo(0.45, 0.95, 1, 0.75, 1, 0.25)
    s.bezierCurveTo(1, -0.25, 0.2, -0.65, 0, -0.9)
    return s
  },
  eclair() {
    const s = new Shape()
    ;[[0.15, 1], [-0.55, -0.1], [-0.05, -0.1], [-0.25, -1], [0.55, 0.15], [0.05, 0.15], [0.15, 1]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p))
    return s
  },
  fleche() {
    const s = new Shape()
    ;[[0, 1], [0.75, 0.2], [0.28, 0.2], [0.28, -1], [-0.28, -1], [-0.28, 0.2], [-0.75, 0.2], [0, 1]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p))
    return s
  },
  coche() {
    const s = new Shape()
    ;[[-1, 0.05], [-0.62, 0.43], [-0.28, 0.09], [0.62, 0.99], [1, 0.61], [-0.28, -0.67], [-1, 0.05]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p))
    return s
  },
  play() {
    const s = new Shape(), r = 0.18
    const P = [[-0.7, 0.85], [0.9, 0], [-0.7, -0.85]]
    // triangle aux coins arrondis
    for (let i = 0; i < 3; i++) {
      const a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3]
      const v1 = [c[0] - a[0], c[1] - a[1]], v2 = [b[0] - a[0], b[1] - a[1]]
      const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2)
      const p1 = [a[0] + v1[0] / l1 * r, a[1] + v1[1] / l1 * r], p2 = [a[0] + v2[0] / l2 * r, a[1] + v2[1] / l2 * r]
      i ? s.lineTo(...p1) : s.moveTo(...p1)
      s.quadraticCurveTo(a[0], a[1], ...p2)
    }
    return s
  },
  bulle() {
    const s = new Shape(), w = 1, h = 0.68, r = 0.32
    s.moveTo(-w + r, h); s.lineTo(w - r, h); s.quadraticCurveTo(w, h, w, h - r); s.lineTo(w, -h + r); s.quadraticCurveTo(w, -h, w - r, -h)
    s.lineTo(-0.2, -h); s.lineTo(-0.62, -1.05); s.lineTo(-0.52, -h); s.lineTo(-w + r, -h); s.quadraticCurveTo(-w, -h, -w, -h + r)
    s.lineTo(-w, h - r); s.quadraticCurveTo(-w, h, -w + r, h)
    return s
  },
}

// Icône façon logo : face nacrée ou laquée, tranche rouge profond en relief,
// et une plaque centrale surélevée qui dessine un liseré (le détail qui donne du relief).
export function forme(nom, matNom, opts) {
  const M = matsLogo(matNom)
  const m = new Mesh(memo('f_' + nom, () => extruder(formes2D[nom](), { prof: 0.3, biseau: 0.1, ...opts })), M)
  const plaque = new Mesh(memo('fp_' + nom, () => {
    const g = extruder(formes2D[nom](), { prof: 0.05, biseau: 0.035 }); g.scale(0.74, 0.74, 1); return g
  }), M)
  // la plaque se pose sur la face avant (la géométrie de base fait environ 0,3 + 2 biseaux de profondeur, ramenée à l'échelle)
  m.geometry.computeBoundingBox(); plaque.position.z = m.geometry.boundingBox.max.z + 0.006
  m.add(plaque)
  m.castShadow = plaque.castShadow = true; m.receiveShadow = true
  return m
}
// Paire face + tranche pour les gerbes d'icônes (même rendu que forme())
export const matsForme = (matNom) => matsLogo(matNom)

// Jeton Clip.Pro façon logo : disque blanc nacré, bord rouge profond en relief, triangle « play » rouge en relief des deux côtés.
// Groupes : 0 disque, 1 bord, 2 et 3 triangles. Matériaux : matsPiece().
export function geoPiece() {
  return memo('piece', () => {
    const disque = new CylinderGeometry(0.84, 0.84, 0.13, 72, 1).toNonIndexed()
    const bord = new TorusGeometry(0.88, 0.085, 18, 96).toNonIndexed(); bord.rotateX(Math.PI / 2)
    const cannelure = new CylinderGeometry(0.965, 0.965, 0.12, 120, 1, true).toNonIndexed()
    const e1 = extruder(formes2D.play(), { prof: 0.07, biseau: 0.03 }).toNonIndexed()
    e1.deleteAttribute('uv'); e1.scale(0.82, 0.82, 0.82); e1.rotateX(-Math.PI / 2); e1.translate(0.05, 0.1, 0)
    const e2 = e1.clone(); e2.rotateZ(Math.PI)
    for (const g of [disque, bord, cannelure]) g.deleteAttribute('uv')
    const g = mergeGeometries([disque, mergeGeometries([bord, cannelure]), e1, e2], true)
    g.rotateX(Math.PI / 2) // face vers la caméra
    return g
  })
}
export const matsPiece = () => [mat('blanc'), mat('tranche'), mat('rouge'), mat('rouge')]

// Pépite : caillou d'or bosselé
export function geoPepite() {
  return memo('pepite', () => {
    const g = new IcosahedronGeometry(1, 4), p = g.attributes.position, v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const n = 1 + 0.16 * Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.y * 2.7) + 0.1 * Math.sin(v.z * 5.3 + v.x * 2) + 0.05 * Math.sin(v.y * 9 + v.z * 7)
      v.multiplyScalar(n); v.y *= 0.78
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
}

export function geoTexte(txt, { taille = 0.6, prof = 0.22 } = {}) {
  return memo('t_' + txt, () => {
    const g = new TextGeometry(txt, { font: new Font(policeJson), size: taille, depth: prof, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 5 })
    g.center()
    return g
  })
}

// ---------- Clap de cinéma réaliste ----------
// Modélisation : ardoise en acrylique noir, bandes peintes en biais, charnière métal vissée.
// Textures : impression craie sur l'ardoise, usure (rugosité et relief) sur toutes les surfaces.
function toile(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c }
// Bruit d'usure : micro rayures et grain, sert de carte de rugosité et de relief
function texUsure() {
  return memo('texUsure', () => {
    const c = toile(512, 512, (x, w, h) => {
      x.fillStyle = '#808080'; x.fillRect(0, 0, w, h)
      const im = x.getImageData(0, 0, w, h), d = im.data
      for (let i = 0; i < d.length; i += 4) { const v = 118 + Math.random() * 22; d[i] = d[i + 1] = d[i + 2] = v }
      x.putImageData(im, 0, 0)
      x.lineCap = 'round'
      for (let i = 0; i < 140; i++) {
        const X = Math.random() * w, Y = Math.random() * h, L = 8 + Math.random() * 60, A = Math.random() * Math.PI
        x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${0.08 + Math.random() * 0.18})`
        x.lineWidth = 0.6 + Math.random() * 1.2
        x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(A) * L, Y + Math.sin(A) * L); x.stroke()
      }
    })
    const t = new CanvasTexture(c); t.wrapS = t.wrapT = 1000; return t
  })
}
// Bandes en biais d'un clap, blanc cassé et noir, comme sur le logo Clip.Pro
function texBandes() {
  return memo('texBandes', () => {
    const c = toile(1024, 160, (x, w, h) => {
      x.fillStyle = '#f1efea'; x.fillRect(0, 0, w, h)
      x.fillStyle = '#111114'
      for (let i = -2; i < 9; i++) { x.beginPath(); x.moveTo(i * 140, h); x.lineTo(i * 140 + 70, h); x.lineTo(i * 140 + 150, 0); x.lineTo(i * 140 + 80, 0); x.fill() }
      // peinture un peu usée sur les arêtes des bandes
      for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,20,20'},${Math.random() * 0.25})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2) }
    })
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t
  })
}
// Impression craie sur l'ardoise : grille, intitulés, et le tournage « Clip.Pro »
function texArdoise() {
  return memo('texArdoise', () => {
    const c = toile(1280, 880, (x, w, h) => {
      x.clearRect(0, 0, w, h)
      const encre = 'rgba(246,244,238,0.94)'
      x.strokeStyle = encre; x.fillStyle = encre; x.lineWidth = 6
      const m = 34
      x.strokeRect(m, m, w - 2 * m, h - 2 * m)
      const L = (x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke() }
      const r1 = 250, r2 = 450, r3 = 640
      L(m, r1, w - m, r1); L(m, r2, w - m, r2); L(m, r3, w - m, r3)
      L(w * 0.5, r1, w * 0.5, r2); L(w * 0.34, r2, w * 0.34, r3); L(w * 0.67, r2, w * 0.67, r3); L(w * 0.5, r3, w * 0.5, h - m)
      x.textBaseline = 'top'
      x.font = '800 34px Archivo, Arial, sans-serif'
      const lab = (t, X, Y) => x.fillText(t, X, Y)
      lab('PROD.', m + 22, m + 20); lab('ROLL', m + 22, r1 + 18); lab('SCENE', w * 0.5 + 22, r1 + 18)
      lab('TAKE', m + 22, r2 + 18); lab('SOUND', w * 0.34 + 22, r2 + 18); lab('FPS', w * 0.67 + 22, r2 + 18)
      lab('DIRECTOR', m + 22, r3 + 18); lab('DATE', w * 0.5 + 22, r3 + 18)
      // titre : logo imprimé (triangle rouge) + Clip.Pro
      x.fillStyle = '#e11d2e'
      x.beginPath(); x.moveTo(m + 30, 120); x.lineTo(m + 30, 210); x.lineTo(m + 108, 165); x.closePath(); x.fill()
      x.fillStyle = encre; x.font = 'italic 900 118px Archivo, Arial Black, sans-serif'; x.fillText('CLIP.PRO', m + 136, 102)
      // écriture à la craie
      x.font = 'italic 700 92px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'
      x.fillText('A', m + 60, r1 + 72); x.fillText('01', w * 0.5 + 60, r1 + 72)
      x.fillText('1', m + 60, r2 + 72); x.fillText('ON', w * 0.34 + 60, r2 + 72); x.fillText('120', w * 0.67 + 50, r2 + 72)
      x.font = 'italic 700 74px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive'
      x.fillText('Ta chaîne', m + 40, r3 + 80); x.fillText('Aujourd’hui', w * 0.5 + 36, r3 + 80)
      // grain de craie : on gratte un peu l'encre
      x.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${0.2 + Math.random() * 0.5})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.5, 1 + Math.random() * 1.5) }
      x.globalCompositeOperation = 'source-over'
    })
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t
  })
}
function matsClap() {
  return memo('matsClap', () => {
    const us = texUsure()
    // ardoise laquée rouge Clip.Pro, écriture blanche : les couleurs du logo
    const acrylique = new MeshPhysicalMaterial({ color: new Color('#5c0008'), roughness: 0.68, roughnessMap: us, specularIntensity: 0.14, envMapIntensity: 0.1, sheen: 0.3, sheenRoughness: 0.55, sheenColor: new Color('#7a0a14'), emissive: new Color('#1e0003'), emissiveIntensity: 0.5 })
    const encre = new MeshPhysicalMaterial({ map: texArdoise(), transparent: true, roughness: 0.95, envMapIntensity: 0.2, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })
    const bandes = new MeshPhysicalMaterial({ map: texBandes(), roughness: 0.45, specularIntensity: 0.35, bumpMap: us, bumpScale: 0.12, clearcoat: 0.5, clearcoatRoughness: 0.16, envMapIntensity: 0.3 })
    const metal = new MeshPhysicalMaterial({ color: new Color('#c9ccd3'), metalness: 1, roughness: 0.28, roughnessMap: us, bumpMap: us, bumpScale: 0.3 })
    const vis = new MeshPhysicalMaterial({ color: new Color('#8d9099'), metalness: 1, roughness: 0.22 })
    const fente = new MeshPhysicalMaterial({ color: new Color('#1a1a1e'), metalness: 0.6, roughness: 0.6 })
    return { acrylique, encre, bandes, metal, vis, fente }
  })
}
function visCruciforme(M) {
  const g = new Group()
  const tete = new Mesh(memo('visTete', () => new SphereGeometry(0.036, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), M.vis)
  tete.rotation.x = Math.PI / 2; tete.scale.set(1, 0.45, 1)
  const f1 = new Mesh(memo('visFente', () => new BoxGeometry(0.052, 0.009, 0.012)), M.fente); f1.position.z = 0.014
  const f2 = f1.clone(); f2.rotation.z = Math.PI / 2
  g.add(tete, f1, f2)
  return g
}
// Clap de cinéma : même taille et même pivot qu'avant (les animations n'ont pas à changer)
export function clap() {
  const M = matsClap()
  const g = new Group()
  const corps = new Mesh(memo('clapArdoise', () => new RoundedBoxGeometry(1.74, 1.2, 0.08, 5, 0.035)), M.acrylique)
  corps.position.y = -0.31
  const impr = new Mesh(memo('clapImpr', () => new PlaneGeometry(1.7, 1.16)), M.encre)
  impr.position.set(0, -0.31, 0.0405)
  const dos = impr.clone(); dos.rotation.y = Math.PI; dos.position.z = -0.0405
  const barre = () => new RoundedBoxGeometry(1.74, 0.25, 0.11, 5, 0.03)
  const bas = new Mesh(memo('clapBarre2', barre), M.bandes)
  bas.position.y = 0.43
  // charnière : platine vissée sur la barre du bas, axe chromé, platine sur le bras
  const platBas = new Mesh(memo('clapPlat', () => new RoundedBoxGeometry(0.2, 0.2, 0.022, 3, 0.008)), M.metal)
  platBas.position.set(-0.76, 0.45, 0.064)
  const v1 = visCruciforme(M); v1.position.set(-0.81, 0.4, 0.076)
  const v2 = visCruciforme(M); v2.position.set(-0.71, 0.4, 0.076); v2.rotation.z = 0.6
  const charniere = new Group(); charniere.position.set(-0.8, 0.58, 0)
  const bras = new Mesh(memo('clapBarre2', barre), M.bandes)
  bras.position.set(0.86, 0.14, 0)
  const platHaut = new Mesh(memo('clapPlat', () => new RoundedBoxGeometry(0.2, 0.2, 0.022, 3, 0.008)), M.metal)
  platHaut.position.set(0.05, 0.12, 0.064)
  const v3 = visCruciforme(M); v3.position.set(0.0, 0.17, 0.076); v3.rotation.z = 0.3
  const v4 = visCruciforme(M); v4.position.set(0.1, 0.17, 0.076); v4.rotation.z = 1.1
  const axe = new Mesh(memo('clapAxe', () => new CylinderGeometry(0.045, 0.045, 0.16, 28)), M.metal); axe.rotation.x = Math.PI / 2
  const capAv = new Mesh(memo('clapCap', () => new CylinderGeometry(0.055, 0.055, 0.02, 28)), M.vis); capAv.rotation.x = Math.PI / 2; capAv.position.z = 0.085
  const capAr = capAv.clone(); capAr.position.z = -0.085
  charniere.add(bras, platHaut, v3, v4, axe, capAv, capAr)
  g.add(corps, impr, dos, bas, platBas, v1, v2, charniere)
  // ombres : le bras projette son ombre sur l'ardoise, les vis sur les platines
  g.traverse((o) => { if (o.isMesh && o.material !== M.encre) { o.castShadow = true; o.receiveShadow = true } })
  impr.receiveShadow = dos.receiveShadow = true
  g.userData.bras = charniere
  return g
}

// Mégaphone laqué rouge, pavillon tourné vers +X
export function megaphone() {
  const g = new Group()
  const pav = new Mesh(memo('pav', () => new CylinderGeometry(0.7, 0.26, 1.25, 56, 1, true)), mat('rougeDouble'))
  pav.rotation.z = -Math.PI / 2; pav.position.x = 0.3
  const levre = new Mesh(memo('levre', () => new TorusGeometry(0.7, 0.07, 18, 64)), mat('blanc'))
  levre.rotation.y = Math.PI / 2; levre.position.x = 0.92
  const fond = new Mesh(memo('fondMeg', () => new CylinderGeometry(0.3, 0.3, 0.42, 40)), mat('sombre'))
  fond.rotation.z = Math.PI / 2; fond.position.x = -0.5
  const bouchon = new Mesh(memo('bouchon', () => new SphereGeometry(0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat('sombre'))
  bouchon.rotation.z = Math.PI / 2; bouchon.position.x = -0.71
  const poignee = new Mesh(memo('poignee', () => new RoundedBoxGeometry(0.22, 0.62, 0.24, 4, 0.08)), mat('sombre'))
  poignee.position.set(-0.32, -0.45, 0); poignee.rotation.z = 0.2
  const gachette = new Mesh(memo('gach', () => new RoundedBoxGeometry(0.1, 0.22, 0.12, 3, 0.04)), mat('or'))
  gachette.position.set(-0.15, -0.3, 0)
  g.add(pav, levre, fond, bouchon, poignee, gachette)
  return g
}

// Pince de fête foraine : câble, moyeu, trois doigts chromés
export function pince() {
  const g = new Group()
  const cable = new Mesh(memo('cable', () => new CylinderGeometry(0.035, 0.035, 12, 12)), mat('chrome')); cable.position.y = 6.2
  const moyeu = new Mesh(memo('moyeu', () => new CylinderGeometry(0.34, 0.4, 0.42, 40)), mat('rouge'))
  const anneau = new Mesh(memo('anneauP', () => new TorusGeometry(0.38, 0.06, 16, 48)), mat('or')); anneau.rotation.x = Math.PI / 2; anneau.position.y = -0.18
  const tete = new Mesh(memo('teteP', () => new SphereGeometry(0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat('rouge')); tete.position.y = 0.2
  g.add(cable, moyeu, anneau, tete)
  const doigtGeo = memo('doigt', () => new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(0.32, -0.3, 0), new Vector3(0.42, -0.8, 0), new Vector3(0.18, -1.15, 0)]), 32, 0.075, 14))
  const bout = memo('bout', () => new SphereGeometry(0.1, 20, 12))
  const doigts = []
  for (let i = 0; i < 3; i++) {
    const axe = new Group(); axe.rotation.y = (i * Math.PI * 2) / 3 + 0.5; axe.position.y = -0.2
    const piv = new Group(); piv.position.x = 0.26
    const d = new Mesh(doigtGeo, mat('chrome')); const b = new Mesh(bout, mat('rouge')); b.position.set(0.18, -1.15, 0)
    piv.add(d, b); axe.add(piv); g.add(axe); doigts.push(piv)
  }
  g.userData.doigts = doigts
  return g
}

// Œil laqué : globe, iris rouge et doré, cornée transparente, paupières rouges
function texIris() {
  const N = 512, c = N / 2
  const fond = document.createElement('canvas'); fond.width = fond.height = N
  const f = fond.getContext('2d')
  let gr = f.createRadialGradient(c, c, 0, c, c, c)
  gr.addColorStop(0, '#ff7a55'); gr.addColorStop(0.32, '#FF4D3D'); gr.addColorStop(0.58, '#E11D2E')
  gr.addColorStop(0.82, '#A10005'); gr.addColorStop(0.93, '#4A0306'); gr.addColorStop(1, '#200103')
  f.fillStyle = gr; f.fillRect(0, 0, N, N)
  let s = 7; const alea = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 260; i++) {
    const a = alea() * Math.PI * 2, r0 = c * (0.3 + alea() * 0.12), r1 = c * (0.62 + alea() * 0.28)
    f.strokeStyle = i % 3 ? 'rgba(255,200,180,0.16)' : 'rgba(60,0,6,0.28)'; f.lineWidth = 1 + alea() * 2.2
    f.beginPath(); f.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); f.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); f.stroke()
  }
  gr = f.createRadialGradient(c, c, c * 0.3, c, c, c * 0.56)
  gr.addColorStop(0, 'rgba(255,208,128,0)'); gr.addColorStop(0.35, 'rgba(255,196,96,0.55)'); gr.addColorStop(1, 'rgba(245,166,35,0)')
  f.fillStyle = gr; f.fillRect(0, 0, N, N)
  const toile = document.createElement('canvas'); toile.width = toile.height = N
  const t = toile.getContext('2d'); const tex = new CanvasTexture(toile); tex.colorSpace = SRGBColorSpace
  let dernier = -1
  const pupille = (r) => {
    const q = Math.round(r * 200) / 200; if (q === dernier) return; dernier = q
    t.drawImage(fond, 0, 0)
    const gp = t.createRadialGradient(c, c, c * q * 0.86, c, c, c * q * 1.06)
    gp.addColorStop(0, '#050102'); gp.addColorStop(1, 'rgba(5,1,2,0)')
    t.fillStyle = gp; t.beginPath(); t.arc(c, c, c * q * 1.06, 0, Math.PI * 2); t.fill(); tex.needsUpdate = true
  }
  return { tex, pupille }
}
function calotte(rayon, angle, bosse = 0) {
  const g = new SphereGeometry(rayon, 96, 32, 0, Math.PI * 2, 0, angle)
  g.rotateX(Math.PI / 2)
  const p = g.attributes.position, uv = g.attributes.uv, rc = rayon * Math.sin(angle)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    uv.setXY(i, x / rc / 2 + 0.5, y / rc / 2 + 0.5)
    if (bosse) { const k = 1 - Math.min(1, (x * x + y * y) / (rc * rc)); p.setZ(i, p.getZ(i) + bosse * k * k) }
  }
  g.computeVertexNormals(); return g
}
export function oeil() {
  const g = new Group(), globe = new Group()
  const iris = texIris()
  const sclere = new Mesh(memo('sclere', () => new SphereGeometry(1, 96, 64)), memo('mSclere', () => new MeshPhysicalMaterial({ color: new Color('#f6f1ec'), roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: new Color('#ffd9d2') })))
  const irisMat = new MeshPhysicalMaterial({ map: iris.tex, emissiveMap: iris.tex, emissive: new Color('#ffffff'), emissiveIntensity: 0.18, roughness: 0.4 })
  const irisM = new Mesh(memo('iris', () => calotte(1.002, 0.64)), irisMat)
  const cornee = new Mesh(memo('cornee', () => calotte(1.006, 0.74, 0.085)), memo('mCornee', () => new MeshPhysicalMaterial({ transmission: 1, thickness: 0.15, ior: 1.38, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true })))
  globe.add(sclere, irisM, cornee)
  const lid = (haut) => {
    const r = haut ? 1.07 : 1.06, p = new Group()
    p.add(new Mesh(memo('lid' + haut, () => new SphereGeometry(r, 96, 32, 0, Math.PI * 2, haut ? 0 : Math.PI / 2, Math.PI / 2)), mat('rougeDouble')))
    const a = new Mesh(memo('lidA' + haut, () => new TorusGeometry(r, haut ? 0.06 : 0.05, 20, 120)), mat('profond')); a.rotation.x = Math.PI / 2; p.add(a)
    return p
  }
  const haut = lid(true), bas = lid(false)
  g.add(globe, haut, bas)
  g.userData = { globe, haut, bas, pupille: iris.pupille, liberer: () => { iris.tex.dispose(); irisMat.dispose() } }
  return g
}

// Petit téléphone laqué, écran rouge avec le triangle « play »
export function telephone() {
  // Téléphone façon logo : coque blanc nacré, cadre rouge profond, écran noir vin avec le « play » Clip.Pro,
  // boutons latéraux, module caméra et reflet sur la vitre.
  const g = new Group()
  const coque = new Mesh(memo('telCoque', () => new RoundedBoxGeometry(1.04, 1.96, 0.2, 10, 0.18)), mat('blanc'))
  const cadre = new Mesh(memo('telCadre', () => new RoundedBoxGeometry(0.98, 1.9, 0.22, 10, 0.16)), mat('tranche'))
  cadre.position.z = 0.01
  const ecran = new Mesh(memo('telEcran2', () => new RoundedBoxGeometry(0.88, 1.78, 0.03, 8, 0.12)), memo('mEcran2', () => new MeshPhysicalMaterial({ color: new Color('#16030a'), emissive: new Color('#3a0410'), emissiveIntensity: 0.55, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.6 })))
  ecran.position.z = 0.112
  const ilot = new Mesh(memo('telIlot', () => new RoundedBoxGeometry(0.26, 0.07, 0.02, 4, 0.035)), mat('sombre')); ilot.position.set(0, 0.78, 0.13)
  const tri = forme('play', 'rouge', { prof: 0.1, biseau: 0.04 }); tri.scale.setScalar(0.34); tri.position.set(0.03, 0.04, 0.14)
  // barre de lecture sous le play
  const piste = new Mesh(memo('telPiste', () => new RoundedBoxGeometry(0.62, 0.035, 0.02, 3, 0.017)), mat('tranche')); piste.position.set(0, -0.48, 0.13)
  const lu = new Mesh(memo('telLu', () => new RoundedBoxGeometry(0.36, 0.04, 0.025, 3, 0.02)), mat('blanc')); lu.position.set(-0.13, -0.48, 0.135)
  const g1 = new Mesh(memo('telBtn', () => new RoundedBoxGeometry(0.04, 0.22, 0.08, 3, 0.02)), mat('tranche')); g1.position.set(0.53, 0.42, 0)
  const g2 = g1.clone(); g2.position.set(-0.53, 0.5, 0); const g3 = g1.clone(); g3.position.set(-0.53, 0.22, 0)
  // module caméra au dos
  const cam = new Mesh(memo('telCam', () => new RoundedBoxGeometry(0.36, 0.36, 0.05, 4, 0.1)), mat('tranche')); cam.position.set(-0.24, 0.66, -0.12)
  const obj = new Mesh(memo('telObj', () => new CylinderGeometry(0.07, 0.07, 0.04, 24)), mat('sombre')); obj.rotation.x = Math.PI / 2; obj.position.set(-0.24, 0.66, -0.16)
  g.add(coque, cadre, ecran, ilot, tri, piste, lu, g1, g2, g3, cam, obj)
  return g
}

// Mallette façon logo : corps blanc nacré, coins et bandes rouge profond, fermoirs chromés, poignée rouge laquée
export function mallette() {
  const g = new Group()
  g.add(new Mesh(memo('malC2', () => new RoundedBoxGeometry(1.5, 1, 0.46, 8, 0.12)), mat('blanc')))
  const bande = new Mesh(memo('malB', () => new RoundedBoxGeometry(1.53, 0.12, 0.49, 4, 0.05)), mat('tranche')); bande.position.y = 0.12; g.add(bande)
  for (const x of [-0.5, 0.5]) {
    const sangle = new Mesh(memo('malS', () => new RoundedBoxGeometry(0.1, 1.03, 0.49, 3, 0.04)), mat('tranche')); sangle.position.x = x; g.add(sangle)
    const fermoir = new Mesh(memo('malF2', () => new RoundedBoxGeometry(0.16, 0.2, 0.06, 3, 0.03)), mat('chrome')); fermoir.position.set(x, 0.12, 0.26); g.add(fermoir)
  }
  const anse = new Mesh(memo('malA2', () => new TorusGeometry(0.26, 0.075, 18, 48, Math.PI)), mat('rouge')); anse.position.y = 0.52; g.add(anse)
  for (const x of [-0.26, 0.26]) { const p = new Mesh(memo('malP', () => new RoundedBoxGeometry(0.14, 0.08, 0.16, 3, 0.03)), mat('chrome')); p.position.set(x, 0.52, 0); g.add(p) }
  const tri = forme('play', 'rouge', { prof: 0.08, biseau: 0.03 }); tri.scale.setScalar(0.14); tri.position.set(0.01, -0.2, 0.24); g.add(tri)
  return g
}
// Loupe façon logo : cerclage rouge laqué avec liseré blanc, verre teinté, manche blanc à bague rouge
export function loupe() {
  const g = new Group()
  const cercle = new Mesh(memo('loupeC2', () => new TorusGeometry(0.55, 0.12, 24, 80)), mat('rouge'))
  const liseré = new Mesh(memo('loupeL', () => new TorusGeometry(0.55, 0.035, 12, 80)), mat('blanc')); liseré.position.z = 0.11
  const verre = new Mesh(memo('loupeV2', () => new CylinderGeometry(0.5, 0.5, 0.05, 64)), memo('mVerre2', () => new MeshPhysicalMaterial({ color: new Color('#ffd9d2'), transmission: 0.9, roughness: 0.04, thickness: 0.25, ior: 1.5, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 1.2 })))
  verre.rotation.x = Math.PI / 2
  const bague = new Mesh(memo('loupeB', () => new CylinderGeometry(0.15, 0.15, 0.16, 32)), mat('tranche'))
  const manche = new Mesh(memo('loupeM2', () => new CylinderGeometry(0.11, 0.14, 0.78, 32)), mat('blanc'))
  const bout = new Mesh(memo('loupeE', () => new SphereGeometry(0.14, 24, 12)), mat('rouge'))
  for (const [m, d] of [[bague, 0.7], [manche, 1.12], [bout, 1.52]]) { m.position.set(d * 0.7071, -d * 0.7071, 0); m.rotation.z = Math.PI / 4; g.add(m) }
  g.add(cercle, liseré, verre); g.position.set(-0.2, 0.2, 0); g.scale.setScalar(0.9)
  const h = new Group(); h.add(g); return h
}
// Fusée (démarrage)
export function fusee() {
  const g = new Group()
  const corps = new Mesh(memo('fusC', () => new LatheGeometry([[0, -0.75], [0.3, -0.7], [0.38, -0.2], [0.36, 0.3], [0.22, 0.7], [0, 0.95]].map(([x, y]) => new Vector2(x, y)), 48)), mat('blanc'))
  const hublot = new Mesh(memo('fusH', () => new TorusGeometry(0.13, 0.04, 12, 32)), mat('or')); hublot.position.set(0, 0.2, 0.36)
  const vitre = new Mesh(memo('fusV', () => new SphereGeometry(0.12, 24, 12)), mat('sombre')); vitre.position.set(0, 0.2, 0.33); vitre.scale.z = 0.5
  g.add(corps, hublot, vitre)
  for (let i = 0; i < 3; i++) {
    const a = new Group(); a.rotation.y = (i * Math.PI * 2) / 3
    const ail = forme('fleche', 'rouge', { prof: 0.12, biseau: 0.04 }); ail.scale.set(0.5, 0.6, 0.5); ail.position.set(0.38, -0.55, 0); ail.rotation.z = -0.3
    a.add(ail); g.add(a)
  }
  const flamme = new Mesh(memo('flamme', () => new SphereGeometry(0.24, 24, 16)), memo('mFlamme', () => new MeshPhysicalMaterial({ color: new Color('#ffb340'), emissive: new Color('#ff5a1f'), emissiveIntensity: 2, roughness: 0.5 })))
  flamme.position.y = -0.92; flamme.scale.set(1, 1.6, 1); g.add(flamme)
  g.userData.flamme = flamme
  return g
}
// Écran plat (TikTok vertical / YouTube horizontal, sans logo)
export function ecran() {
  // même téléphone façon logo que telephone(), le play reste accessible pour l'animation
  const g = telephone()
  g.userData.tri = g.children.find((o) => o.isMesh && o.children.length && o.position.z > 0.13)
  return g
}

// Confettis : petites plaques laquées rouges, dorées, blanches
export function geoConfetti() { return memo('conf', () => new RoundedBoxGeometry(1, 0.55, 0.08, 2, 0.04)) }
export { BoxGeometry }
