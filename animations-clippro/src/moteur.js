// Moteur 3D partagé : une seule scène, un seul rendu WebGL, un canvas transparent
// posé dans la marge le temps d'une animation, puis retiré de la page.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, DirectionalLight, PointLight,
  ACESFilmicToneMapping, SRGBColorSpace,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { creerOeil } from './oeil.js'

const ANIMATIONS = { oeil: creerOeil }
const FOV = 20

export function creerMoteur() {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.className = 'clippro-anim-3d'
  Object.assign(canvas.style, {
    position: 'fixed', pointerEvents: 'none', zIndex: '2147483000',
    filter: 'drop-shadow(0 22px 26px rgba(0,0,0,.45))',
  })

  let renderer
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch (e) {
    return null // pas de WebGL : on n'affiche rien, le site reste intact
  }
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = SRGBColorSpace

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.9

  const cle = new DirectionalLight(0xffffff, 2.4)
  cle.position.set(-3, 4.5, 6)
  const contre = new PointLight(0xff2a3a, 40, 0, 2) // liseré rouge Clip.Pro
  contre.position.set(2.2, 1.2, -2.5)
  const or = new PointLight(0xffc46b, 10, 0, 2) // touche dorée, comme le « Pro » du logo
  or.position.set(-2.5, -2.2, 2)
  scene.add(cle, contre, or)

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100)
  const capture = /[?&]capture\b/.test(location.search)
  let courante = null
  let raf = 0

  function cadrer(box, seulementPosition) {
    if (seulementPosition) { canvas.style.top = box.top + 'px'; return }
    // 1 unité 3D = rayon de l'objet (box.R pixels)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(box.W, box.H, false)
    Object.assign(canvas.style, { left: box.left + 'px', top: box.top + 'px', width: box.W + 'px', height: box.H + 'px' })
    const hautMonde = box.H / box.R
    camera.aspect = box.W / box.H
    camera.position.set(0, 0, hautMonde / (2 * Math.tan((FOV * Math.PI) / 360)))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }

  function rendre(t) {
    if (!courante) return
    courante.maj(t)
    renderer.render(scene, camera)
  }

  function finir() {
    cancelAnimationFrame(raf)
    if (courante) { courante.nettoyer(); scene.remove(courante.groupe) }
    courante = null
    canvas.remove()
  }

  function jouer(nom, cible, options = {}) {
    const fabrique = ANIMATIONS[nom]
    if (!fabrique) return Promise.resolve()
    finir()
    const anim = fabrique({ cible, options, cadrer })
    courante = anim
    scene.add(anim.groupe)
    document.body.appendChild(canvas)
    if (capture) {
      window.__clipproRendre = (t) => rendre(t)
      window.__clipproDuree = anim.duree
      rendre(0)
      return Promise.resolve()
    }
    return new Promise((fin) => {
      const debut = performance.now()
      const boucle = (now) => {
        const t = now - debut
        if (t >= anim.duree) { finir(); fin(); return }
        rendre(t)
        raf = requestAnimationFrame(boucle)
      }
      raf = requestAnimationFrame(boucle)
    })
  }

  addEventListener('resize', () => { if (courante && !capture) finir() })
  return { jouer }
}
