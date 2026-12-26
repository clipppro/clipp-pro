import { MeshPhysicalMaterial, Color, DoubleSide } from 'three'
const cache = {}
const def = {
  rouge: () => new MeshPhysicalMaterial({ color: new Color('#c8000f'), roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new Color('#FF4D3D') }),
  braise: () => new MeshPhysicalMaterial({ color: new Color('#FF4D3D'), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }),
  profond: () => new MeshPhysicalMaterial({ color: new Color('#8f0008'), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 }),
  sombre: () => new MeshPhysicalMaterial({ color: new Color('#18181d'), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
  blanc: () => new MeshPhysicalMaterial({ color: new Color('#f4f1ec'), roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.05 }),
  or: () => new MeshPhysicalMaterial({ color: new Color('#ffbe45'), metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.1 }),
  chrome: () => new MeshPhysicalMaterial({ color: new Color('#d9dbe2'), metalness: 1, roughness: 0.12 }),
  rougeDouble: () => new MeshPhysicalMaterial({ color: new Color('#c8000f'), roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06, side: DoubleSide }),
}
// Matériaux partagés (jamais détruits : ils resservent d'une animation à l'autre)
export const mat = (nom) => cache[nom] || (cache[nom] = def[nom]())
// Copie qui peut devenir transparente (pour un fondu)
export const matFondu = (nom) => { const m = mat(nom).clone(); m.transparent = true; return m }
