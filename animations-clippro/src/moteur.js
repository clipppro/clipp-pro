// Moteur 3D partagé : un canvas transparent posé sur la page le temps des animations,
// retiré dès qu'il n'y a plus rien à montrer. Plusieurs animations peuvent se croiser.
import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, DirectionalLight, PointLight, ACESFilmicToneMapping, SRGBColorSpace, PCFSoftShadowMap } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ANIMATIONS } from './animations.js'
import { sons } from './sons.js'

export const UNITE = 100 // pixels par unité 3D
const FOV = 20

export function creerMoteur() {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'clippro-anim-3d'
  Object.assign(canvas.style, { position: 'fixed', left: '0', top: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '2147483000' })
  let renderer
  try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }) } catch (e) { return null }
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  // Ombre portée des objets sur la page (ils flottent au-dessus du site)
  const mob0 = window.innerWidth < 760
  canvas.style.filter = mob0 ? 'drop-shadow(0 10px 12px rgba(0,0,0,.45))' : 'drop-shadow(0 22px 26px rgba(0,0,0,.5))'
  // Lumière émise sur le site : un calque en « screen » qui éclaircit la page autour des objets
  const halo = document.createElement('div')
  halo.setAttribute('aria-hidden', 'true'); halo.className = 'clippro-lumiere'
  Object.assign(halo.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '2147482990', mixBlendMode: 'screen', opacity: '1' })
  // Projecteur : la page s'assombrit autour de l'objet pendant les grands moments
  const voile = document.createElement('div')
  voile.setAttribute('aria-hidden', 'true'); voile.className = 'clippro-projecteur'
  Object.assign(voile.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '2147482980', opacity: '0' })

  const scene = new Scene()
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.9
  const cle = new DirectionalLight(0xffffff, 2.3); cle.position.set(-3, 4.5, 6)
  cle.castShadow = true
  cle.shadow.mapSize.set(2048, 2048); cle.shadow.bias = -0.0004; cle.shadow.normalBias = 0.02; cle.shadow.radius = 4
  scene.add(cle.target)
  const contre = new PointLight(0xff2a3a, 60, 0, 1.6); contre.position.set(3, 2, -3)
  const chaud = new PointLight(0xffc46b, 14, 0, 1.6); chaud.position.set(-3, -2.5, 3)
  scene.add(cle, contre, chaud)
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200)

  const ctx = { scene, sons, UNITE, vw: 0, vh: 0,
    monde: (px, py) => [(px - ctx.vw / 2) / UNITE, -(py - ctx.vh / 2) / UNITE],
    u: (px) => px / UNITE }

  function cadrer() {
    ctx.vw = window.innerWidth; ctx.vh = window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ctx.vw < 760 ? 2 : 1.75))
    renderer.setSize(ctx.vw, ctx.vh, false)
    camera.aspect = ctx.vw / ctx.vh
    camera.position.set(0, 0, (ctx.vh / UNITE) / (2 * Math.tan((FOV * Math.PI) / 360)))
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix()
    // la lumière principale couvre tout l'écran pour les ombres
    const sc = cle.shadow.camera, dx = ctx.vw / UNITE / 2 + 2, dy = ctx.vh / UNITE / 2 + 2
    sc.left = -dx; sc.right = dx; sc.top = dy; sc.bottom = -dy; sc.near = 0.5; sc.far = 40; sc.updateProjectionMatrix()
  }

  const capture = /[?&]capture\b/.test(location.search)
  let tc = 0 // temps virtuel (mode capture)
  const maintenant = () => (capture ? tc : performance.now())
  const actives = []
  let raf = 0

  function image() {
    const t0 = maintenant()
    for (let i = actives.length - 1; i >= 0; i--) {
      const a = actives[i], t = t0 - a.debut
      if (t >= a.duree) { retirer(a); continue }
      a.maj(Math.max(0, t))
    }
    if (actives.length) {
      renderer.render(scene, camera)
      const l = []
      for (const a of actives) if (a.lumieres) for (const q of a.lumieres) if (q.a > 0.01) l.push(`radial-gradient(circle ${Math.round(q.r)}px at ${Math.round(q.x)}px ${Math.round(q.y)}px, rgba(${q.c[0]},${q.c[1]},${q.c[2]},${q.a.toFixed(3)}), rgba(${q.c[0]},${q.c[1]},${q.c[2]},0))`)
      halo.style.background = l.join(',')
      let pj = 0, px = ctx.vw / 2, py = ctx.vh / 2
      for (const a of actives) if (a.projecteur && a.projecteur.a > pj) { pj = a.projecteur.a; px = a.projecteur.x; py = a.projecteur.y }
      if (pj > 0.01) {
        voile.style.background = `radial-gradient(circle ${Math.round(Math.max(ctx.vw, ctx.vh) * 0.75)}px at ${Math.round(px)}px ${Math.round(py)}px, rgba(0,0,0,.2), rgba(0,0,0,.72))`
        voile.style.opacity = pj.toFixed(3)
        if (!voile.isConnected) document.body.appendChild(voile)
      } else if (voile.isConnected) voile.remove()
      if (l.length && !halo.isConnected) document.body.appendChild(halo)
      if (!l.length && halo.isConnected) halo.remove()
    } else { canvas.remove(); halo.remove(); voile.remove() }
  }
  function retirer(a) {
    const i = actives.indexOf(a); if (i >= 0) actives.splice(i, 1)
    scene.remove(a.groupe)
    if (a.nettoyer) a.nettoyer()
    a.fin && a.fin()
  }
  function boucle() { image(); raf = actives.length ? requestAnimationFrame(boucle) : 0 }

  function jouer(nom, cible, options = {}) {
    const fabrique = ANIMATIONS[nom]
    if (!fabrique) return Promise.resolve()
    if (!canvas.isConnected) { cadrer(); document.body.appendChild(canvas) }
    // une seule animation par « place » (marge), la précédente laisse sa place
    const anim = fabrique(ctx, cible, options)
    if (anim.place) actives.filter((a) => a.place === anim.place).forEach(retirer)
    anim.debut = maintenant()
    scene.add(anim.groupe)
    actives.push(anim)
    const p = new Promise((ok) => { anim.fin = ok })
    if (!capture && !raf) raf = requestAnimationFrame(boucle)
    if (capture) image()
    return p
  }
  if (capture) window.__clipproAvancer = (ms) => { tc += ms; image() }

  addEventListener('resize', () => { if (canvas.isConnected) cadrer() })
  return { jouer }
}
