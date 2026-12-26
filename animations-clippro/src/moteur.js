// Moteur 3D partagé : un canvas transparent posé sur la page le temps des animations,
// retiré dès qu'il n'y a plus rien à montrer. Plusieurs animations peuvent se croiser.
import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, DirectionalLight, PointLight, ACESFilmicToneMapping, SRGBColorSpace } from 'three'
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

  const scene = new Scene()
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.9
  const cle = new DirectionalLight(0xffffff, 2.3); cle.position.set(-3, 4.5, 6)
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
    if (actives.length) renderer.render(scene, camera)
    else canvas.remove()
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
