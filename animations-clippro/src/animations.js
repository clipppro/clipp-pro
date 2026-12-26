// Les animations Clip.Pro. Chacune : un objet 3D jaillit du bouton cliqué, fait son geste, repart.
import { Group, Mesh, InstancedMesh, Object3D, Color, Vector3, MeshPhysicalMaterial, PointLight } from 'three'
import * as F from './formes.js'
import { mat, matFondu } from './materiaux.js'
import { borne, lin, prog, sortie, entree, douce, sortieDos, entreeDos, ressort, cloche, bezier, alea, zone } from './outils.js'

const ROUGE = '#E11D2E', OR = '#FFBE45', BLANC = '#F4F1EC', BRAISE = '#FF4D3D'
const AXE = new Vector3(), Z = new Vector3(0, 0, 1)

// ---------- Outils communs ----------
// Lumière émise : un flash 3D (éclaire l'objet) et un halo sur la page (éclaire le site)
const BLANC_CHAUD = [255, 236, 214], LUM_ROUGE = [255, 46, 60], LUM_OR = [255, 190, 90]
function flash(groupe, couleur = 0xfff0e0) { const l = new PointLight(couleur, 0, 0, 1.4); groupe.add(l); return l }
// Place un objet (taille = diamètre en pixels, norme = sa taille en unités 3D)
function poser(ctx, o, px, py, taille, norme = 1) {
  const [x, y] = ctx.monde(px, py)
  o.position.set(x, y, 0)
  o.scale.setScalar(ctx.u(taille) / norme)
}
// Trajet en cloche du bouton vers la marge
function trajet(z, k, haut = 0.7) {
  const c = [lin(z.o[0], z.d[0], 0.5), Math.min(z.o[1], z.d[1]) - z.S * haut]
  return bezier(z.o, c, z.d, k)
}
// Entrée (jaillit avec dépassement) puis sortie (petit gonflement et « pop », ou retour vers le bouton)
function vol(t, z, { tIn = 340, tOut = 720, dOut = 230, sortieMode = 'pop' } = {}) {
  const k = prog(t, 0, tIn)
  let [px, py] = trajet(z, sortieDos(k, 1.25))
  let s = lin(0.1, 1, sortieDos(k, 2.4))
  // écrasement à l'arrivée
  const ecrase = cloche(t, tIn - 60, 220)
  let sx = 1 + 0.12 * ecrase, sy = 1 - 0.12 * ecrase
  // étirement pendant le vol
  const v = k > 0 && k < 1 ? Math.sin(Math.PI * k) : 0
  sx *= 1 - 0.08 * v; sy *= 1 + 0.12 * v
  if (t > tOut) {
    if (sortieMode === 'pop') {
      s *= 1 + 0.22 * cloche(t, tOut, 110) - entree(prog(t, tOut + 70, dOut))
    } else if (sortieMode === 'retour') {
      const kk = entreeDos(prog(t, tOut, dOut), 1.4)
      ;[px, py] = trajet(z, 1 - kk)
      s *= 1 - 0.9 * kk
    } else if (sortieMode === 'haut') {
      const kk = entree(prog(t, tOut, dOut)); py = lin(py, -z.S * 1.5, kk)
    }
  }
  return { px, py, s: Math.max(0, s), sx, sy }
}
function appliquer(ctx, g, m, taille, norme) {
  poser(ctx, g, m.px, m.py, taille * m.s, norme)
  g.scale.x *= m.sx; g.scale.y *= m.sy
}

// Gerbe de particules (pièces, confettis, étincelles) en un seul objet instancié
function gerbe(ctx, { n, geo, materiau, couleurs, origine, angle = [60, 120], vitesse = [600, 1100], gravite = 2400,
  taille = [40, 60], norme = 1, sol = null, debut = 0, vie = 1600, frein = 0, flotte = 0, graine = 3, surRebond, ecart = 0 }) {
  const im = new InstancedMesh(geo, materiau, n); im.frustumCulled = false
  const r = alea(graine), col = new Color(), dummy = new Object3D()
  const P = []
  for (let i = 0; i < n; i++) {
    const a = (lin(angle[0], angle[1], r()) * Math.PI) / 180, v = lin(vitesse[0], vitesse[1], r())
    P.push({ x: origine[0] + (r() - 0.5) * ecart, y: origine[1] + (r() - 0.5) * ecart * 0.4, vx: Math.cos(a) * v, vy: -Math.sin(a) * v,
      ax: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), ang: r() * 6, w: lin(6, 16, r()) * (r() < 0.5 ? -1 : 1),
      t: lin(taille[0], taille[1], r()), reb: 0, ph: r() * 6 })
    if (couleurs) im.setColorAt(i, col.set(couleurs[i % couleurs.length]))
  }
  let tp = 0
  function maj(t) {
    const local = t - debut
    if (local <= 0) { dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < n; i++) im.setMatrixAt(i, dummy.matrix); im.instanceMatrix.needsUpdate = true; return }
    while (tp < local) {
      const dt = Math.min(0.008, (local - tp) / 1000); tp += dt * 1000
      for (const p of P) {
        p.vy += gravite * dt
        if (frein) { const f = Math.exp(-frein * dt); p.vx *= f; p.vy = Math.min(p.vy, 380) }
        p.x += (p.vx + (flotte ? Math.sin(tp / 160 + p.ph) * flotte : 0)) * dt; p.y += p.vy * dt
        p.ang += p.w * dt
        if (sol && p.vy > 0 && p.reb < (sol.max ?? 1) && p.y > sol.y && Math.abs(p.x - sol.cx) < sol.demi) {
          p.y = sol.y; p.vy *= -(sol.e ?? 0.45); p.vx *= 0.75; p.reb++; surRebond && surRebond(p)
        }
      }
    }
    const fondu = 1 - prog(local, vie - 260, 260)
    for (let i = 0; i < n; i++) {
      const p = P[i], [x, y] = ctx.monde(p.x, p.y)
      dummy.position.set(x, y, 0)
      dummy.quaternion.setFromAxisAngle(p.ax, p.ang)
      dummy.scale.setScalar((ctx.u(p.t) / norme) * fondu * Math.min(1, local / 60))
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix)
    }
    im.instanceMatrix.needsUpdate = true
  }
  return { objet: im, maj }
}
let matConfetti = null
const confettiMat = () => matConfetti || (matConfetti = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }))
function confettis(ctx, origine, { n = 44, debut = 0, taille = 14, angle = [25, 155], vitesse = [500, 1150], couleurs = [ROUGE, OR, BLANC, BRAISE], vie = 1500, ecart = 20, graine = 5 } = {}) {
  return gerbe(ctx, { n, geo: F.geoConfetti(), materiau: confettiMat(), couleurs, origine, angle, vitesse, gravite: 1500, frein: 2.6, flotte: 60,
    taille: [taille * 0.7, taille * 1.3], norme: 1, debut, vie, ecart, graine })
}
function etincelles(ctx, origine, { debut = 0, taille = 22, n = 9, graine = 9 } = {}) {
  return gerbe(ctx, { n, geo: F.forme('etoile', 'or').geometry, materiau: F.matsForme('or'), origine, angle: [0, 360], vitesse: [260, 520], gravite: 500, frein: 3,
    taille: [taille * 0.6, taille], norme: 1, debut, vie: 520, graine })
}
const liberer = (...l) => () => l.forEach((o) => o && o.dispose && o.dispose())

// ---------- 2. L'œil : jaillit du bouton, regarde ton choix, cligne, repart dans le bouton ----------
function animOeil(ctx, cible) {
  const z = zone(cible, { ancreMobile: '#quizChap' })
  const groupe = new Group(), o = F.oeil(), { globe, haut, bas, pupille } = o.userData
  groupe.add(o)
  const prof = z.S * 2.1
  const lacet = borne(Math.atan2(z.o[0] - z.d[0], prof), -0.6, 0.6), tangage = borne(Math.atan2(z.d[1] - z.o[1], prof), -0.5, 0.5)
  const aH = (v) => lin(0.1, -0.52, v), aB = (v) => lin(-0.08, 0.86, v)
  const sparks = etincelles(ctx, z.o, { debut: 1560, taille: z.S * 0.12 })
  groupe.add(sparks.objet)
  ctx.sons.pop(); ctx.sons.file(0.05)
  let cligneJoue = false, retourJoue = false
  return {
    groupe, duree: 2100, place: 'marge',
    maj(t) {
      const m = vol(t, z, { tIn: 420, tOut: 1330, dOut: 260, sortieMode: 'retour' })
      appliquer(ctx, o, m, z.S, 2.14)
      // paupières : plissées en vol, grand ouvertes à l'arrivée, clignement, œil qui sourit
      let oH = 0.4, oB = 0.5
      if (t >= 380) { const k = prog(t, 380, 700), r = ressort(k, 2.4, 5); oH = lin(0.4, 1, r) + 0.38 * Math.exp(-7 * k); oB = lin(0.5, 1, r) }
      const cl = cloche(t, 820, 160)
      if (cl) { oH *= 1 - cl; oB *= 1 - cl * 0.92; o.scale.y *= 1 - 0.06 * cl }
      if (t > 1000 && t < 1300) oB = lin(oB, 0.6, cloche(t, 1000, 300))
      if (t >= 1300) { const k = prog(t, 1300, 200); oH = lin(1, 0.45, k); oB = lin(1, 0.55, k) }
      haut.rotation.x = aH(oH); bas.rotation.x = aB(oB)
      // regard
      let ry = -z.sens * 0.9 * (1 - prog(t, 0, 380)), rx = 0
      if (t >= 260) { const r = ressort(prog(t, 260, 700), 2.2, 6); ry = lin(ry, lacet, r); rx = lin(0, -tangage, r) }
      globe.rotation.set(rx, ry, 0)
      let p = 0.36
      if (t > 340 && t < 540) p = lin(0.36, 0.27, cloche(t, 340, 200))
      else if (t >= 540) p = lin(0.36, 0.47, douce(prog(t, 540, 220)) * (1 - prog(t, 1250, 200)))
      pupille(p)
      const hoche = t > 990 && t < 1270 ? Math.sin(2 * Math.PI * prog(t, 990, 280)) * 0.09 : 0
      o.rotation.set(hoche, z.sens * 0.12 * prog(t, 0, 420), -z.sens * 0.25 * (1 - douce(prog(t, 150, 450))) + Math.sin(t / 240) * 0.025)
      if (!cligneJoue && t > 820) { cligneJoue = true; ctx.sons.cligne() }
      if (!retourJoue && t > 1330) { retourJoue = true; ctx.sons.retour() }
      sparks.maj(t)
    },
    nettoyer: () => { o.userData.liberer(); sparks.objet.dispose() },
  }
}

// ---------- 1. Petites réactions, une par question, liées à la réponse (moins d'1 s) ----------
const REACTIONS = {
  objectif: { faire: (i) => F.forme('etoile', ['or', 'rouge', 'blanc', 'braise'][i % 4]), geste: 'tourne', son: 'pop' },
  frequence: { faire: () => F.forme('eclair', 'rouge'), geste: 'secoue', son: 'pop' },
  viewers: { faire: () => F.forme('fleche', 'or'), geste: 'monte', son: 'hop' },
  jeu: { faire: () => F.forme('play', 'rouge'), geste: 'retourne', son: 'pop' },
  travail: { faire: (i) => (i === 0 ? F.mallette() : F.forme('etoile', 'blanc')), norme: (i) => (i === 0 ? 1.6 : 1), geste: 'balance', son: 'hop' },
  revenus: { faire: () => new Mesh(F.geoPiece(), F.matsPiece()), norme: () => 2, geste: 'piece', son: 'ding' },
  besoin: { faire: () => F.forme('bulle', 'blanc'), geste: 'balance', son: 'pop' },
  blocage: { faire: () => F.forme('coeur', 'rouge'), geste: 'battement', son: 'battement' },
  plateforme: { faire: () => F.ecran(), norme: () => 1.8, geste: 'pivote', son: 'pop' },
  reductions: { faire: () => new Mesh(F.geoTexte('-%', { taille: 0.8 }), [mat('blanc'), mat('tranche')]), norme: () => 1.4, geste: 'tourne', son: 'ding' },
  source: { faire: () => F.loupe(), norme: () => 1.6, geste: 'balance', son: 'pop' },
  demarrage: { faire: () => F.fusee(), norme: () => 1.9, geste: 'decolle', son: 'fusee' },
}
function animReaction(ctx, cible, { question, index = 0 } = {}) {
  const def = REACTIONS[question] || REACTIONS.objectif
  const z = zone(cible, { petit: true })
  const groupe = new Group(), obj = def.faire(index), norme = def.norme ? def.norme(index) : 1
  const S = z.S * (def.geste === 'monte' ? lin(0.8, 1.1, index / 3) : 1)
  groupe.add(obj)
  const decolle = def.geste === 'decolle' && index === 0
  const sparks = etincelles(ctx, z.d, { debut: decolle ? 99999 : 770, taille: S * 0.13 })
  groupe.add(sparks.objet)
  const son = ctx.sons[def.son] || ctx.sons.pop
  son(); if (def.son !== 'pop') ctx.sons.pop()
  return {
    groupe, duree: 1000, place: 'marge',
    maj(t) {
      const m = vol(t, z, { tIn: 330, tOut: decolle ? 640 : 700, dOut: decolle ? 330 : 220, sortieMode: decolle ? 'haut' : 'pop' })
      const h = prog(t, 300, 420) // phase du geste
      let rx = 0, ry = -z.sens * 0.5 * (1 - sortie(prog(t, 0, 330))), rz = 0
      switch (def.geste) {
        case 'tourne': ry += Math.PI * 2 * sortie(h); break
        case 'secoue': rz = Math.sin(h * Math.PI * 2 * (2 + index)) * 0.35 * (1 - h); break
        case 'monte': m.py -= S * 0.25 * cloche(t, 300, 400) * (1 + index * 0.3); break
        case 'retourne': rx = Math.PI * 2 * sortieDos(h, 1.2); break
        case 'balance': rz = Math.sin(h * Math.PI * 4) * 0.25 * (1 - h); break
        case 'piece': ry += Math.PI * 2 * (index === 0 ? 2 : 1) * sortie(prog(t, 120, 560)); break
        case 'battement': { const b = cloche(t, 330, 140) + 0.8 * cloche(t, 510, 140); m.sx *= 1 + 0.22 * b; m.sy *= 1 + 0.22 * b; break }
        case 'pivote': rz = (index === 0 ? 0 : index === 1 ? 1 : cloche(t, 330, 380)) * -Math.PI / 2 * sortieDos(prog(t, 300, 300), 1.6); break
        case 'decolle': rz = -z.sens * 0.15 * cloche(t, 300, 300); if (obj.userData.flamme) obj.userData.flamme.scale.y = 1.6 + Math.sin(t / 30) * 0.4 + (decolle ? 1.5 * prog(t, 560, 200) : 0); break
      }
      appliquer(ctx, obj, m, S, norme)
      obj.rotation.set(rx, ry, rz)
      sparks.maj(t)
    },
    nettoyer: liberer(sparks.objet),
  }
}

// ---------- 3. La pince attrape une pépite d'or ----------
function animPince(ctx, cible) {
  const z = zone(cible)
  const groupe = new Group(), pi = F.pince(), pep = new Mesh(F.geoPepite(), mat('or'))
  groupe.add(pi, pep)
  const { doigts } = pi.userData
  const sP = z.S * 0.38, sC = z.S * 0.95
  const yHaut = -z.S * 1.4, yPrise = z.d[1] - sP * 0.15 - sC * 0.62
  const sparks = etincelles(ctx, z.d, { debut: 880, taille: z.S * 0.1, n: 7 })
  groupe.add(sparks.objet)
  ctx.sons.pop(); ctx.sons.moteur(0.15)
  let clac = false, monte = false
  return {
    groupe, duree: 1850, place: 'marge',
    maj(t) {
      // la pépite jaillit du bouton
      const mp = vol(t, z, { tIn: 380, tOut: 99999 })
      // la pince descend du haut, avec un petit rebond
      let yC = lin(yHaut, yPrise, ressort(prog(t, 180, 620), 1.6, 6.5))
      let ouvert = lin(0.15, 0.62, douce(prog(t, 200, 320)))
      if (t > 700) ouvert = lin(0.62, -0.2, sortieDos(prog(t, 700, 140), 2))
      if (t > 700 && t < 860) yC += sC * 0.06 * cloche(t, 700, 160)
      const tire = entreeDos(prog(t, 1080, 620), 1.5)
      if (t > 1080) yC = lin(yPrise, yHaut - z.S * 0.3, tire)
      const balance = t > 860 && t < 1100 ? Math.sin((t - 860) / 40) * 0.08 * (1 - prog(t, 860, 240)) : 0
      poser(ctx, pi, z.d[0], yC, sC, 2.2)
      pi.rotation.set(0, t / 900, balance)
      doigts.forEach((d) => { d.rotation.z = ouvert })
      if (t < 760) { appliquer(ctx, pep, mp, sP, 2); pep.rotation.set(t / 300, t / 200, 0) }
      else { poser(ctx, pep, z.d[0], yC + sC * 0.62 + sP * 0.15, sP, 2); pep.rotation.set(0.8, t / 900 + 0.6, balance) }
      if (!clac && t > 715) { clac = true; ctx.sons.clac() }
      if (!monte && t > 1080) { monte = true; ctx.sons.moteur(); ctx.sons.ding(0.1, 1.2) }
      sparks.maj(t)
    },
    nettoyer: liberer(sparks.objet),
  }
}

// ---------- 4. Le clap claque, avec des confettis ----------
function animClap(ctx, cible, { index = 0 } = {}) {
  const z = zone(cible)
  const groupe = new Group(), c = F.clap(), bras = c.userData.bras
  groupe.add(c)
  const S = z.S * 0.9
  const double = index === 2 // Tryhard : double claquement
  const conf = confettis(ctx, [z.d[0], z.d[1] - S * 0.3], { debut: 640, taille: S * 0.075, n: index === 0 ? 56 : 40,
    couleurs: index === 1 ? [OR, '#ffd98a', BLANC] : [ROUGE, OR, BLANC, BRAISE] })
  groupe.add(conf.objet)
  ctx.sons.pop(); ctx.sons.file(0.04)
  let n1 = false, n2 = false
  const fl = flash(groupe)
  const lum = [{ x: 0, y: 0, r: S * 1.6, c: LUM_ROUGE, a: 0 }, { x: 0, y: 0, r: S * 1.1, c: BLANC_CHAUD, a: 0 }]
  return {
    groupe, duree: 1550, place: 'marge', lumieres: lum,
    maj(t) {
      const m = vol(t, z, { tIn: 360, tOut: 1180, dOut: 240 })
      const snap = cloche(t, 600, 140) + (double ? cloche(t, 860, 120) : 0)
      m.sx *= 1 + 0.08 * snap; m.sy *= 1 - 0.1 * snap
      appliquer(ctx, c, m, S, 1.9)
      c.rotation.set(-0.12, z.sens * 0.35 * (1 - sortie(prog(t, 0, 500))) - z.sens * 0.18, z.sens * 0.06)
      let a = lin(0, 0.78, sortie(prog(t, 280, 280)))
      if (t > 580) a = lin(0.78, 0, entree(prog(t, 580, 60))) + 0.08 * Math.exp(-(t - 640) / 60) * Math.sin((t - 640) / 25) * (t > 640 ? 1 : 0)
      if (double && t > 740) a = t < 840 ? lin(0, 0.55, sortie(prog(t, 740, 100))) : lin(0.55, 0, entree(prog(t, 840, 40)))
      bras.rotation.z = Math.max(-0.02, a)
      if (!n1 && t > 640) { n1 = true; ctx.sons.clap(); ctx.sons.confettis(0.02) }
      if (double && !n2 && t > 880) { n2 = true; ctx.sons.clap() }
      const pf = cloche(t, 650, 160) + (double ? cloche(t, 890, 140) : 0)
      fl.position.set(c.position.x + 1, c.position.y + 1.2, -1.2); fl.intensity = 30 * pf
      lum[0].x = lum[1].x = m.px; lum[0].y = lum[1].y = m.py
      lum[0].a = 0.2 * m.s; lum[1].a = 0.4 * pf
      conf.maj(t)
    },
    nettoyer: liberer(conf.objet),
  }
}

// ---------- 5. Le mégaphone crache des lettres 3D ----------
function animMegaphone(ctx, cible) {
  const z = zone(cible)
  const groupe = new Group(), meg = F.megaphone()
  groupe.add(meg)
  const S = z.S * 0.85
  const mots = [['QUOI', 'blanc'], ['MDR', 'or'], ['GG', 'rouge']].map(([txt, m], i) => {
    const mesh = new Mesh(F.geoTexte(txt), matFondu(m)); groupe.add(mesh); mesh.visible = false
    return { mesh, t0: 430 + i * 270, txt }
  })
  const dir = [z.sens * 0.5, -1] // vers le haut et un peu vers la page
  const n = Math.hypot(...dir); dir[0] /= n; dir[1] /= n
  ctx.sons.pop(); ctx.sons.file(0.04)
  const joue = [false, false, false]
  return {
    groupe, duree: 1800, place: 'marge',
    maj(t) {
      const m = vol(t, z, { tIn: 360, tOut: 1380, dOut: 240 })
      let recul = 0
      mots.forEach((w, i) => { recul += cloche(t, w.t0 - 20, 130) })
      m.px -= dir[0] * z.S * 0.1 * recul; m.py -= dir[1] * z.S * 0.1 * recul
      m.sx *= 1 + 0.1 * recul; m.sy *= 1 - 0.06 * recul
      appliquer(ctx, meg, m, S, 1.9)
      // pavillon tourné vers le haut et vers la page, là où partent les mots
      meg.rotation.set(0, z.sens > 0 ? 0 : Math.PI, 1.05 + 0.12 * recul)
      // bouche du pavillon, en pixels
      const bouche = [m.px + dir[0] * S * 0.5, m.py + dir[1] * S * 0.5]
      mots.forEach((w, i) => {
        const tl = t - w.t0
        if (tl < 0 || tl > 900) { w.mesh.visible = false; return }
        w.mesh.visible = true
        if (!joue[i]) { joue[i] = true; ctx.sons.crache() }
        const k = sortie(prog(tl, 0, 750)), d = z.S * (0.62 + i * 0.1) * k
        const px = bouche[0] + dir[0] * d + Math.sin(tl / 90 + i) * 6, py = bouche[1] + dir[1] * d
        poser(ctx, w.mesh, px, py, z.S * 0.36 * lin(0.2, 1, sortieDos(prog(tl, 0, 220), 2.4)), w.txt.length > 2 ? 1.8 : 1.1)
        w.mesh.rotation.set(0.15, -z.sens * 0.35 * (1 - k), Math.sin(tl / 120 + i) * 0.12)
        w.mesh.material.opacity = 1 - prog(tl, 560, 300)
      })
    },
    nettoyer: () => mots.forEach((w) => w.mesh.material.dispose()),
  }
}

// ---------- 6. Pluie de pièces d'or à gauche et à droite ----------
function animPieces(ctx, cible, { petit = false } = {}) {
  const z = zone(cible)
  const r = z.r, mob = z.mobile
  const taille = mob ? [34, 46] : [52, 70]
  const sol = { y: r.bottom - 6, cx: z.o[0], demi: r.width / 2 + (mob ? 60 : 200), e: 0.5, max: 1 }
  let tics = 0
  const surRebond = () => { if (tics++ < 6) ctx.sons.tic() }
  const k = mob ? 0.72 : 1
  const g1 = gerbe(ctx, { n: petit ? 6 : 9, geo: F.geoPiece(), materiau: F.matsPiece(), origine: z.o, angle: [100, 140], vitesse: [700 * k, 1250 * k], gravite: 2600, taille, norme: 2, sol, vie: 1900, graine: 11, surRebond, ecart: 30 })
  const g2 = gerbe(ctx, { n: petit ? 6 : 9, geo: F.geoPiece(), materiau: F.matsPiece(), origine: z.o, angle: [40, 80], vitesse: [700 * k, 1250 * k], gravite: 2600, taille, norme: 2, sol, vie: 1900, graine: 23, surRebond, ecart: 30 })
  const groupe = new Group(); groupe.add(g1.objet, g2.objet)
  ctx.sons.ding(0); ctx.sons.ding(0.07, 1.12); ctx.sons.ding(0.15, 1.26)
  return { groupe, duree: 1900, maj(t) { g1.maj(t); g2.maj(t) }, nettoyer: liberer(g1.objet, g2.objet) }
}

// ---------- 7. Demande bien envoyée : le grand moment (2 s) ----------
function animSucces(ctx, cible) {
  const vw = ctx.vw, vh = ctx.vh, mob = vw < 760
  const S = mob ? Math.min(170, vw * 0.45) : Math.min(340, vw * 0.24)
  const z = { S, o: cible ? zone(cible).o : [vw / 2, vh * 0.7], d: [vw / 2, vh * 0.3], sens: 1, mobile: mob }
  const groupe = new Group(), c = F.clap(), bras = c.userData.bras
  groupe.add(c)
  const conf = confettis(ctx, [vw / 2, vh * 0.3 - S * 0.3], { debut: 520, taille: mob ? 11 : 16, n: mob ? 80 : 130, vitesse: [600, mob ? 1200 : 1700], angle: [10, 170], vie: 2000, ecart: S * 0.6 })
  const sp = mob ? 0.75 : 1
  // plus de pièces : deux jets de confettis depuis les coins du bas
  const p1 = confettis(ctx, [-10, vh + 10], { debut: 480, n: mob ? 40 : 70, taille: mob ? 11 : 15, angle: [55, 80], vitesse: [1400 * sp, 2100 * sp], vie: 1800, graine: 31, ecart: 60 })
  const p2 = confettis(ctx, [vw + 10, vh + 10], { debut: 480, n: mob ? 40 : 70, taille: mob ? 11 : 15, angle: [100, 125], vitesse: [1400 * sp, 2100 * sp], vie: 1800, graine: 47, ecart: 60 })
  groupe.add(conf.objet, p1.objet, p2.objet)
  ctx.sons.pop(); ctx.sons.file(0.05)
  let snap = false
  const fl = flash(groupe)
  const lum = [{ x: 0, y: 0, r: S * 2.2, c: LUM_ROUGE, a: 0 }, { x: 0, y: 0, r: S * 1.6, c: BLANC_CHAUD, a: 0 }, { x: vw / 2, y: vh * 0.3, r: Math.max(vw, vh) * 0.7, c: LUM_OR, a: 0 }]
  return {
    groupe, duree: 2400, lumieres: lum, projecteur: { x: vw / 2, y: vh * 0.3, a: 0 },
    maj(t) {
      this.projecteur.a = 0.85 * sortie(prog(t, 0, 300)) * (1 - entree(prog(t, 1900, 450)))
      const m = vol(t, z, { tIn: 420, tOut: 1900, dOut: 260 }, 1.2)
      const sn = cloche(t, 470, 160)
      m.sx *= 1 + 0.1 * sn; m.sy *= 1 - 0.12 * sn
      appliquer(ctx, c, m, S, 1.9)
      c.rotation.set(-0.12, -0.18 + 0.35 * (1 - sortie(prog(t, 0, 600))) + Math.sin(t / 300) * 0.06, Math.sin(t / 260) * 0.04)
      let a = lin(0, 0.85, sortie(prog(t, 200, 220)))
      if (t > 430) a = lin(0.85, 0, entree(prog(t, 430, 60))) + (t > 490 ? 0.09 * Math.exp(-(t - 490) / 70) * Math.sin((t - 490) / 25) : 0)
      bras.rotation.z = Math.max(-0.02, a)
      if (!snap && t > 490) { snap = true; ctx.sons.clap(); ctx.sons.fanfare(0.03); ctx.sons.confettis(0.05); ctx.sons.ding(0.2); ctx.sons.ding(0.32, 1.2) }
      const pf = cloche(t, 500, 220)
      fl.position.set(c.position.x + 1.2, c.position.y + 1.4, -1.4); fl.intensity = 40 * pf
      lum[0].x = lum[1].x = m.px; lum[0].y = lum[1].y = m.py
      lum[0].a = 0.22 * m.s; lum[1].a = 0.45 * pf; lum[2].a = 0.16 * cloche(t, 700, 900)
      conf.maj(t); p1.maj(t); p2.maj(t)
    },
    nettoyer: liberer(conf.objet, p1.objet, p2.objet),
  }
}

// ---------- 8. Appli : la vidéo passe une étape, un objet apparaît à côté de la barre de suivi ----------
const ETAPES = {
  recue: () => [F.forme('bulle', 'blanc'), 1], montage: () => [F.clap(), 1.9], soustitres: () => [new Mesh(F.geoTexte('ABC'), [mat('blanc'), mat('tranche')]), 2.2],
  export: () => [F.forme('fleche', 'or'), 1], verification: () => [F.loupe(), 1.6], livree: () => [F.forme('coche', 'or'), 1],
}
function animEtape(ctx, cible, { etape = 'montage' } = {}) {
  const vw = ctx.vw, vh = ctx.vh, mob = vw < 760
  const r = cible.getBoundingClientRect(), S = mob ? 74 : 120
  const o = [r.right - 4, r.top + r.height / 2]
  const z = { S, o, d: [borne(r.right, S * 0.7, vw - S * 0.6), borne(r.top - S * 0.62, S * 0.6, vh)], sens: -1, mobile: mob }
  const [obj, norme] = (ETAPES[etape] || ETAPES.montage)()
  const groupe = new Group(); groupe.add(obj)
  const sparks = etincelles(ctx, z.d, { debut: 1250, taille: S * 0.16 })
  groupe.add(sparks.objet)
  ctx.sons.pop(); ctx.sons.ding(0.12, etape === 'livree' ? 1.26 : 1)
  return {
    groupe, duree: 1600, place: 'etape',
    maj(t) {
      const m = vol(t, z, { tIn: 360, tOut: 1180, dOut: 240 })
      m.py += Math.sin(t / 180) * 3
      appliquer(ctx, obj, m, S, norme)
      obj.rotation.set(0, Math.PI * 2 * sortie(prog(t, 260, 700)), Math.sin(t / 200) * 0.08)
      if (obj.userData.bras) obj.userData.bras.rotation.z = t < 600 ? 0.7 * sortie(prog(t, 300, 200)) : Math.max(0, 0.7 - entree(prog(t, 600, 60)) * 0.7)
      sparks.maj(t)
    },
    nettoyer: liberer(sparks.objet),
  }
}

// ---------- 9. Appli : vidéo livrée, un téléphone surgit avec des cœurs ----------
function animLivre(ctx, cible) {
  const vw = ctx.vw, vh = ctx.vh, mob = vw < 760
  const S = mob ? 120 : 220
  const o = cible ? zone(cible).o : [vw / 2, vh * 0.75]
  const z = { S, o, d: [vw / 2, borne(o[1] - S * 1.1, S * 0.8, vh - S * 0.8)], sens: 1, mobile: mob }
  const groupe = new Group(), tel = F.telephone()
  groupe.add(tel)
  const coeurs = gerbe(ctx, { n: 9, geo: F.forme('coeur', 'rouge').geometry, materiau: F.matsForme('rouge'), origine: [z.d[0], z.d[1] - S * 0.2], angle: [55, 125], vitesse: [380, 620], gravite: -260, frein: 1.2, flotte: 50, taille: [S * 0.16, S * 0.28], norme: 1, debut: 420, vie: 1500, graine: 13, ecart: S * 0.5 })
  const c2 = gerbe(ctx, { n: 5, geo: F.forme('coeur', 'braise').geometry, materiau: F.matsForme('braise'), origine: [z.d[0], z.d[1]], angle: [65, 115], vitesse: [300, 520], gravite: -220, frein: 1.2, flotte: 40, taille: [S * 0.12, S * 0.2], norme: 1, debut: 620, vie: 1300, graine: 17, ecart: S * 0.4 })
  groupe.add(coeurs.objet, c2.objet)
  ctx.sons.pop(); ctx.sons.file(0.04); ctx.sons.battement(0.4); ctx.sons.ding(0.45, 1.26)
  return {
    groupe, duree: 2100, place: 'livre',
    maj(t) {
      const m = vol(t, z, { tIn: 420, tOut: 1700, dOut: 260 })
      const joie = cloche(t, 420, 200) + 0.7 * cloche(t, 640, 200)
      m.sx *= 1 + 0.07 * joie; m.sy *= 1 + 0.07 * joie
      appliquer(ctx, tel, m, S, 1.9)
      tel.rotation.set(-0.08, Math.PI * 2 * (1 - sortie(prog(t, 0, 600))) * 0.5 + Math.sin(t / 330) * 0.2, Math.sin(t / 120) * 0.12 * cloche(t, 420, 600))
      coeurs.maj(t); c2.maj(t)
    },
    nettoyer: liberer(coeurs.objet, c2.objet),
  }
}

// ---------- 10. Appli : des pièces volent vers le compteur, qui monte en même temps ----------
function animCompteur(ctx, cible, { compteur, de = 0, a = 0, n = 10 } = {}) {
  const vw = ctx.vw, vh = ctx.vh, mob = vw < 760
  const o = cible ? zone(cible).o : [vw / 2, vh * 0.7]
  const rc = compteur.getBoundingClientRect(), d = [rc.left + rc.width / 2, rc.top + rc.height / 2]
  const taille = mob ? 30 : 42, ecart = 75, vol = 620
  const groupe = new Group(), r = alea(5)
  const pieces = Array.from({ length: n }, (_, i) => {
    const m = new Mesh(F.geoPiece(), F.matsPiece()); groupe.add(m)
    return { m, t0: i * ecart, c: [lin(o[0], d[0], 0.3) + (r() - 0.5) * 220, Math.min(o[1], d[1]) - 120 - r() * 140], ar: false, ax: r() }
  })
  const fmt = (v) => Math.round(v).toLocaleString('fr-FR')
  const ecrire = (v) => {
    const w = document.createTreeWalker(compteur, NodeFilter.SHOW_TEXT)
    let nd; while ((nd = w.nextNode())) { if (/\d/.test(nd.nodeValue)) { nd.nodeValue = nd.nodeValue.replace(/\d[\d\s\u202f.,]*/, fmt(v)); return } }
  }
  let arrivees = 0
  ctx.sons.pop()
  return {
    groupe, duree: n * ecart + vol + 200, place: 'compteur',
    maj(t) {
      pieces.forEach((p, i) => {
        const tl = t - p.t0
        if (tl < 0) { p.m.visible = false; return }
        const k = prog(tl, 0, vol)
        if (k >= 1) {
          p.m.visible = false
          if (!p.ar) {
            p.ar = true; arrivees++
            ecrire(lin(de, a, arrivees / n))
            compteur.animate && compteur.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.34,1.56,.64,1)' })
            ctx.sons.ding(0, 1 + i * 0.04)
          }
          return
        }
        p.m.visible = true
        const [px, py] = bezier(o, p.c, d, entree(k) * 0.35 + douce(k) * 0.65)
        poser(ctx, p.m, px, py, taille * lin(1.25, 0.7, k) * Math.min(1, tl / 80), 2)
        p.m.rotation.set(0, tl / 70 + p.ax * 6, 0.3)
      })
    },
  }
}


// ---------- Choix du pack : grand moment « Validé » (3 s, envahit l'écran) ----------
// Le clap sort du bouton et se clipse, l'écran passe au noir-rouge, le logo Clip.Pro se monte, « VALIDÉ ! » s'imprime.
export const LOGO_VIDEO = '/medias/logo-boucle.mp4', LOGO_SON = '/medias/logo-valide.m4a'
function animValide(ctx, cible) {
  const vw = ctx.vw, vh = ctx.vh, mob = vw < 760
  const capture = /[?&]capture\b/.test(location.search)
  const r = cible && cible.getBoundingClientRect && cible.getBoundingClientRect()
  const o = r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : [vw / 2, vh * 0.6]
  // Cadre du logo (la vidéo est en 16/9 et le logo en occupe toute la hauteur)
  const hv = mob ? Math.min(vw * 1.5 * 9 / 16, vh * 0.5) : Math.min(vh * 0.62, vw * 0.5 * 9 / 16)
  const wv = hv * 16 / 9, cy = vh * (mob ? 0.4 : 0.42)
  const yTexte = cy + hv * 0.5 + (mob ? 34 : 46)

  // Calque plein écran : fond, vidéo du logo, éclair blanc, onde
  const voile = document.createElement('div')
  voile.className = 'clippro-valide'; voile.setAttribute('aria-hidden', 'true')
  Object.assign(voile.style, { position: 'fixed', inset: '0', zIndex: '2147482900', pointerEvents: 'none', overflow: 'hidden', background: 'radial-gradient(70% 60% at 50% 42%, #4a0008 0%, #160103 55%, #060001 100%)', willChange: 'clip-path, opacity, transform' })
  const video = document.createElement('video')
  video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.preload = 'auto'; video.src = LOGO_VIDEO
  const masque = 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 58%, transparent 100%)'
  Object.assign(video.style, { position: 'absolute', left: (vw - wv) / 2 + 'px', top: cy - hv / 2 + 'px', width: wv + 'px', height: hv + 'px', maxWidth: 'none', maxHeight: 'none', objectFit: 'cover', opacity: '0', WebkitMaskImage: masque, maskImage: masque, willChange: 'transform, opacity' })
  const eclair = document.createElement('div')
  Object.assign(eclair.style, { position: 'absolute', inset: '0', background: 'radial-gradient(60% 60% at 50% 45%, #ffd6cc, #ff5a4a 60%, #7a0010)', opacity: '0', mixBlendMode: 'screen' })
  const onde = document.createElement('div')
  Object.assign(onde.style, { position: 'absolute', left: vw / 2 + 'px', top: cy + 'px', width: '10px', height: '10px', margin: '-5px 0 0 -5px', borderRadius: '50%', border: '2px solid rgba(255,120,110,.95)', boxShadow: '0 0 24px rgba(225,29,46,.7)', opacity: '0' })
  voile.append(video, eclair, onde)
  document.body.appendChild(voile)
  const rayon = Math.hypot(Math.max(o[0], vw - o[0]), Math.max(o[1], vh - o[1])) + 40

  // 3D : le clap, « VALIDÉ ! », confettis
  const groupe = new Group(), c = F.clap(), bras = c.userData.bras
  const S = mob ? Math.min(vw * 0.56, 230) : Math.min(vh * 0.34, 320)
  // relief façon logo : face blanc nacré qui rayonne un peu, tranche rouge profond
  const mTexte = mat('blanc').clone(); mTexte.emissive = new Color('#ffe6d6'); mTexte.emissiveIntensity = 0.16
  const mTranche = new MeshPhysicalMaterial({ color: new Color('#9a0010'), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new Color('#4a0006'), emissiveIntensity: 0.4 })
  const texte = new Mesh(F.geoTexte('VALIDÉ !', { taille: 0.6, prof: 0.34 }), [mTexte, mTranche])
  texte.castShadow = true
  const tw = mob ? Math.min(vw * 0.8, 320) : Math.min(vw * 0.36, 520)
  texte.visible = false
  groupe.add(c, texte)
  const conf1 = confettis(ctx, [-10, vh * 0.92], { debut: 1640, n: mob ? 46 : 80, taille: mob ? 11 : 15, angle: [38, 72], vitesse: [mob ? 900 : 1300, mob ? 1500 : 2100], vie: 1300, couleurs: [ROUGE, BLANC, OR, BRAISE], graine: 61, ecart: 40 })
  const conf2 = confettis(ctx, [vw + 10, vh * 0.92], { debut: 1640, n: mob ? 46 : 80, taille: mob ? 11 : 15, angle: [108, 142], vitesse: [mob ? 900 : 1300, mob ? 1500 : 2100], vie: 1300, couleurs: [ROUGE, BLANC, OR, BRAISE], graine: 73, ecart: 40 })
  const sparks = etincelles(ctx, [vw / 2, yTexte], { debut: 1660, taille: mob ? 26 : 38, n: 12, graine: 17 })
  groupe.add(conf1.objet, conf2.objet, sparks.objet)

  ctx.sons.precharger(LOGO_SON)
  ctx.sons.file()
  let snap = false, lance = false, imprime = false, son = null
  const T_SNAP = 620, T_LOGO = 660, T_TEXTE = 1640, T_SORTIE = 2560, DUREE = 3000
  const fl = flash(groupe), flT = flash(groupe, 0xffd9b0)
  const R = Math.max(vw, vh)
  // halos : le clap, l'éclair du clip, le logo qui rayonne, « VALIDÉ ! »
  const lum = [{ x: o[0], y: o[1], r: S * 1.4, c: LUM_ROUGE, a: 0 }, { x: vw / 2, y: cy, r: R * 0.5, c: [255, 120, 110], a: 0 },
    { x: vw / 2, y: cy, r: R * 0.55, c: LUM_ROUGE, a: 0 }, { x: vw / 2, y: yTexte, r: tw * 0.9, c: LUM_OR, a: 0 }]
  return {
    groupe, duree: DUREE, place: 'valide', lumieres: lum,
    maj(t) {
      // Le calque envahit l'écran depuis le bouton, puis s'efface à la fin
      const kIn = sortie(prog(t, 60, 480))
      voile.style.clipPath = `circle(${(kIn * rayon).toFixed(1)}px at ${o[0]}px ${o[1]}px)`
      const kOut = entree(prog(t, T_SORTIE, DUREE - T_SORTIE))
      voile.style.opacity = String(1 - kOut)
      // secousse au moment du clip
      const sec = t > T_SNAP ? Math.exp(-(t - T_SNAP) / 90) * Math.sin((t - T_SNAP) / 16) : 0
      voile.style.transform = `translate(${(sec * 7).toFixed(2)}px, ${(sec * -5).toFixed(2)}px) scale(${1 + 0.05 * kOut})`
      eclair.style.opacity = String(0.22 * cloche(t, T_SNAP + 10, 120))
      const kO = prog(t, T_SNAP, 460)
      onde.style.opacity = String(kO > 0 && kO < 1 ? (1 - kO) * (1 - kO) : 0)
      const ro = 5 + sortie(kO) * Math.max(vw, vh) * 0.7
      onde.style.width = onde.style.height = 2 * ro + 'px'; onde.style.margin = -ro + 'px 0 0 ' + -ro + 'px'

      // Clap : jaillit du bouton vers le centre, s'ouvre, se clipse, puis file vers l'écran
      const kv = sortieDos(prog(t, 0, 520), 1.3)
      const [px, py] = bezier(o, [lin(o[0], vw / 2, 0.5), Math.min(o[1], cy) - S * 0.6], [vw / 2, cy], kv)
      let sc = lin(0.15, 1, kv)
      const ecr = cloche(t, T_SNAP + 10, 150)
      poser(ctx, c, px, py, S * sc, 1.9)
      c.scale.x *= 1 + 0.12 * ecr; c.scale.y *= 1 - 0.14 * ecr
      const kz = entree(prog(t, T_SNAP + 120, 300))
      c.position.z = kz * 30
      c.visible = kz < 0.98
      c.rotation.set(-0.1 + 0.2 * kz, 0.5 * (1 - sortie(prog(t, 0, 560))) + Math.sin(t / 240) * 0.05, -0.06 + Math.sin(t / 200) * 0.03)
      let a = lin(0, 0.95, sortie(prog(t, 120, 300)))
      if (t > T_SNAP - 60) a = lin(0.95, 0, entree(prog(t, T_SNAP - 60, 60))) + (t > T_SNAP ? 0.1 * Math.exp(-(t - T_SNAP) / 60) * Math.sin((t - T_SNAP) / 22) : 0)
      bras.rotation.z = Math.max(-0.02, a)
      if (!snap && t >= T_SNAP) { snap = true; ctx.sons.clap(); ctx.sons.retour(0.06) }
      const pf = cloche(t, T_SNAP + 20, 200)
      fl.position.set(c.position.x + 1.2, c.position.y + 1.4, -1.4); fl.intensity = 40 * pf
      lum[0].x = px; lum[0].y = py; lum[0].a = 0.25 * sc * (1 - kz)
      lum[1].a = 0.26 * pf

      // Logo : la vidéo se lance juste après le clip
      if (!lance && t >= T_LOGO) {
        lance = true
        son = ctx.sons.fichier(LOGO_SON, { v: 0.85 })
        if (!capture) { try { video.currentTime = 0; const pr = video.play(); pr && pr.catch(() => {}) } catch (e) {} }
      }
      if (capture && lance) { try { video.currentTime = Math.min(1.85, (t - T_LOGO) / 1000) } catch (e) {} }
      const kL = sortie(prog(t, T_LOGO, 380))
      video.style.opacity = String(kL)
      video.style.transform = `scale(${lin(1.18, 1, kL) * (1 + 0.04 * kOut)})`
      lum[2].a = (0.22 + 0.06 * Math.sin(t / 160)) * kL * (1 - kOut)
      // fige le logo monté jusqu'à la fin
      if (!capture && lance && video.currentTime > 1.85 && !video.paused) video.pause()

      // « VALIDÉ ! » s'imprime sous le logo
      if (!imprime && t >= T_TEXTE) { imprime = true; texte.visible = true; ctx.sons.clac(); ctx.sons.ding(0.04, 1.26); ctx.sons.confettis(0.02) }
      if (imprime) {
        const kT = prog(t, T_TEXTE, 380)
        const s2 = sortieDos(kT, 2.6) * (1 - entree(kOut))
        texte.visible = kOut < 0.98
        const lg = 3.6 // largeur du texte en unités 3D
        poser(ctx, texte, vw / 2, yTexte - 30 * kOut, (tw / lg) * Math.max(0.001, s2) * lg, lg)
        texte.rotation.set(-0.35 * (1 - sortie(kT)) + Math.sin(t / 420) * 0.05, Math.sin(t / 520) * 0.12, 0)
        const pt = cloche(t, T_TEXTE + 40, 260)
        flT.position.set(texte.position.x, texte.position.y + 0.4, 2.4); flT.intensity = 120 * pt
        lum[3].a = (0.12 + 0.3 * pt) * (1 - kOut)
      }
      conf1.maj(t); conf2.maj(t); sparks.maj(t)
    },
    nettoyer() {
      liberer(conf1.objet, conf2.objet, sparks.objet)()
      mTexte.dispose(); mTranche.dispose()
      if (son) son.arreter()
      try { video.pause(); video.removeAttribute('src'); video.load() } catch (e) {}
      voile.remove()
    },
  }
}

export const ANIMATIONS = {
  oeil: animOeil, reaction: animReaction, pince: animPince, clap: animClap, megaphone: animMegaphone,
  pieces: animPieces, succes: animSucces, valide: animValide, etape: animEtape, livre: animLivre, compteur: animCompteur,
}
