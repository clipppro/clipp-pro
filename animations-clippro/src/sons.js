// Sons fabriqués dans le navigateur (Web Audio) : aucun fichier à télécharger.
// Volume bas. Pour les couper : localStorage.setItem('clippro_sons', '0').
let ac = null, maitre = null, bruitBuf = null
function audio() {
  try { if (localStorage.getItem('clippro_sons') === '0') return null } catch (e) {}
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    ac = new C()
    maitre = ac.createGain(); maitre.gain.value = 0.32; maitre.connect(ac.destination)
    bruitBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = bruitBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ac.state === 'suspended') ac.resume()
  return ac
}
function ton({ f = 440, f2 = f, d = 0.15, type = 'sine', v = 0.3, a = 0.005, t = 0 }) {
  const c = audio(); if (!c) return
  const t0 = c.currentTime + t
  const o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + d)
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d)
  o.connect(g); g.connect(maitre); o.start(t0); o.stop(t0 + d + 0.02)
}
function souffle({ d = 0.2, f = 1200, f2 = f, q = 1, type = 'bandpass', v = 0.3, a = 0.01, t = 0 }) {
  const c = audio(); if (!c) return
  const t0 = c.currentTime + t
  const s = c.createBufferSource(); s.buffer = bruitBuf
  const fi = c.createBiquadFilter(); fi.type = type; fi.Q.value = q
  fi.frequency.setValueAtTime(f, t0); fi.frequency.exponentialRampToValueAtTime(f2, t0 + d)
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d)
  s.connect(fi); fi.connect(g); g.connect(maitre); s.start(t0, Math.random() * 0.5); s.stop(t0 + d + 0.02)
}
const tampons = {}
function charger(url) {
  if (!tampons[url]) tampons[url] = fetch(url).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, ko) => {
    // décodage hors ligne : aucun contexte audio n'est ouvert avant un vrai clic
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext
    const c = O ? new O(1, 1, 44100) : audio()
    if (!c) return ko()
    const p = c.decodeAudioData(b, ok, ko); p && p.catch && p.catch(ko)
  })).catch(() => null)
  return tampons[url]
}
// Joue un fichier son ; « depuis » (secondes) saute le début si le son arrive en retard
function fichier(url, { v = 0.9, depuis = 0 } = {}) {
  const c = audio(); if (!c) return { arreter() {} }
  let src = null, stop = false
  const t0 = performance.now()
  charger(url).then((buf) => {
    if (!buf || stop) return
    const decale = depuis + (performance.now() - t0) / 1000
    if (decale >= buf.duration) return
    src = c.createBufferSource(); src.buffer = buf
    const g = c.createGain(); g.gain.value = v
    src.connect(g); g.connect(maitre); src.start(0, decale)
  })
  return { arreter() { stop = true; try { src && src.stop() } catch (e) {} } }
}
export const sons = {
  precharger: (url) => { charger(url) },
  fichier,
  clic: () => ton({ f: 1900, f2: 1500, d: 0.035, type: 'triangle', v: 0.12 }),
  pop: (t = 0) => { ton({ f: 520, f2: 1250, d: 0.09, v: 0.28, t }); souffle({ d: 0.05, f: 3000, v: 0.05, t }) },
  hop: (t = 0) => ton({ f: 300, f2: 700, d: 0.12, type: 'sine', v: 0.22, t }),
  file: (t = 0) => souffle({ d: 0.28, f: 500, f2: 2400, q: 0.8, v: 0.16, t }),
  retour: (t = 0) => souffle({ d: 0.24, f: 2200, f2: 500, q: 0.8, v: 0.12, t }),
  cligne: (t = 0) => ton({ f: 420, f2: 260, d: 0.07, v: 0.16, t }),
  ding: (t = 0, h = 1) => { ton({ f: 1568 * h, d: 0.45, v: 0.13, t }); ton({ f: 2093 * h, d: 0.35, v: 0.09, t: t + 0.03 }) },
  tic: (t = 0) => ton({ f: 2600, f2: 2200, d: 0.04, type: 'triangle', v: 0.07, t }),
  clap: (t = 0) => { souffle({ d: 0.07, f: 1800, type: 'highpass', v: 0.5, a: 0.002, t }); ton({ f: 160, f2: 60, d: 0.12, v: 0.35, t }) },
  confettis: (t = 0) => souffle({ d: 0.5, f: 4000, f2: 6000, type: 'highpass', v: 0.06, a: 0.02, t }),
  moteur: (t = 0) => { ton({ f: 90, f2: 150, d: 0.45, type: 'sawtooth', v: 0.05, a: 0.05, t }) },
  clac: (t = 0) => { ton({ f: 260, f2: 180, d: 0.06, type: 'square', v: 0.12, t }); souffle({ d: 0.04, f: 2500, v: 0.15, t }) },
  crache: (t = 0) => { souffle({ d: 0.12, f: 900, f2: 300, q: 0.7, v: 0.22, t }); ton({ f: 520, f2: 180, d: 0.13, type: 'triangle', v: 0.16, t }) },
  battement: (t = 0) => { ton({ f: 110, f2: 70, d: 0.12, v: 0.35, t }); ton({ f: 110, f2: 70, d: 0.12, v: 0.25, t: t + 0.18 }) },
  fanfare: (t = 0) => { [523, 659, 784, 1047].forEach((f, i) => ton({ f, d: 0.5, type: 'triangle', v: 0.13, t: t + i * 0.09 })); ton({ f: 1568, d: 0.9, v: 0.06, t: t + 0.36 }) },
  fusee: (t = 0) => souffle({ d: 0.6, f: 300, f2: 3000, q: 0.6, v: 0.18, a: 0.08, t }),
}
