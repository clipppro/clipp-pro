import { MeshPhysicalMaterial, Color, DoubleSide } from 'three'
// Palette « comme le logo Clip.Pro » : blanc nacré brillant, rouge laqué, tranches rouge profond.
// Les noirs restent noirs : peu de reflet d'environnement sur les surfaces sombres (sinon elles grisent).
const cache = {}
const P = (o) => new MeshPhysicalMaterial(o)
const def = {
  // face du logo : blanc nacré, vernis, très légère lueur chaude
  blanc: () => P({ color: new Color('#f7f3ee'), roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.5, sheenRoughness: 0.35, sheenColor: new Color('#ffd9d2'), emissive: new Color('#fff1ea'), emissiveIntensity: 0.06 }),
  // rouge Clip.Pro laqué
  rouge: () => P({ color: new Color('#a8000e'), roughness: 0.3, specularIntensity: 0.6, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.15, sheenColor: new Color('#ff3a2e'), envMapIntensity: 0.5 }),
  braise: () => P({ color: new Color('#d8150f'), roughness: 0.3, specularIntensity: 0.6, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.5 }),
  // tranche en relief, comme l'épaisseur des lettres du logo
  profond: () => P({ color: new Color('#7a000c'), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new Color('#3a0005'), emissiveIntensity: 0.5, envMapIntensity: 0.55 }),
  tranche: () => P({ color: new Color('#8e000e'), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new Color('#46000a'), emissiveIntensity: 0.45, envMapIntensity: 0.55 }),
  // noir vin, satiné : reste sombre sous la lumière
  sombre: () => P({ color: new Color('#120206'), roughness: 0.55, specularIntensity: 0.35, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.22 }),
  // nacre dorée : blanc chaud aux reflets or, reste dans la famille du logo
  or: () => P({ color: new Color('#fbe7c6'), metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.6, sheenColor: new Color('#ffbe45'), emissive: new Color('#ffcf7a'), emissiveIntensity: 0.05 }),
  chrome: () => P({ color: new Color('#d9dbe2'), metalness: 1, roughness: 0.16, envMapIntensity: 0.9 }),
  rougeDouble: () => P({ color: new Color('#a8000e'), roughness: 0.3, specularIntensity: 0.6, envMapIntensity: 0.5, clearcoat: 1, clearcoatRoughness: 0.05, side: DoubleSide }),
}
// Matériaux partagés (jamais détruits : ils resservent d'une animation à l'autre)
export const mat = (nom) => cache[nom] || (cache[nom] = def[nom]())
// Copie qui peut devenir transparente (pour un fondu)
export const matFondu = (nom) => { const m = mat(nom).clone(); m.transparent = true; return m }
// Paire face + tranche façon logo, selon la couleur demandée
export const matsLogo = (nom) => (['rouge', 'braise', 'profond', 'rougeDouble'].includes(nom) ? [mat(nom === 'profond' ? 'rouge' : nom), mat('profond')] : [mat(nom === 'or' ? 'or' : 'blanc'), mat('tranche')])
