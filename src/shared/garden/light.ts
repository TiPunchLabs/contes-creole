import * as THREE from "three";

/**
 * A light key: the colours a page is painted in. Intensities are in "albedo units" (1 shows a
 * surface in its painted colour); the world converts them to Three.js light intensities.
 */
export interface LightKey {
  /** Sky wash: zenith, horizon, cloud blooms and their strength. */
  top: string;
  low: string;
  cloud: string;
  cloudK: number;
  /** Tint of the painted (unlit) layers. */
  ambient: string;
  /** Hemisphere light: sky and ground colours, strength. */
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  /** Sun or moon: colour, strength, direction it comes from (x east, y up, z south). */
  sun: string;
  sunK: number;
  sunFrom: readonly [number, number, number];
  /** Aerial perspective: colour of the air and its density per metre. */
  air: string;
  airK: number;
  /** Tint and night windows of the distant hills. */
  hills: string;
  hillLights: number;
}

/** A key with its colours resolved, ready to be mixed and applied. */
export interface MixedKey {
  top: THREE.Color;
  low: THREE.Color;
  cloud: THREE.Color;
  cloudK: number;
  ambient: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemi: number;
  sun: THREE.Color;
  sunK: number;
  sunFrom: THREE.Vector3;
  air: THREE.Color;
  airK: number;
  hills: THREE.Color;
  hillLights: number;
}

const COLOURS = [
  "top",
  "low",
  "cloud",
  "ambient",
  "hemiSky",
  "hemiGround",
  "sun",
  "air",
  "hills",
] as const;
const NUMBERS = ["cloudK", "hemi", "sunK", "airK", "hillLights"] as const;

/** An empty mix to be filled by `mixKeys`. */
export function createMixedKey(): MixedKey {
  return {
    top: new THREE.Color(),
    low: new THREE.Color(),
    cloud: new THREE.Color(),
    cloudK: 0,
    ambient: new THREE.Color(),
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    hemi: 0,
    sun: new THREE.Color(),
    sunK: 0,
    sunFrom: new THREE.Vector3(),
    air: new THREE.Color(),
    airK: 0,
    hills: new THREE.Color(),
    hillLights: 0,
  };
}

const scratch = new THREE.Color();

/** Blends two keys (`k` 0 gives `ka`, 1 gives `kb`) into `out`. */
export function blendKeys(ka: LightKey, kb: LightKey, k: number, out: MixedKey): MixedKey {
  for (const name of COLOURS) out[name].set(ka[name]).lerp(scratch.set(kb[name]), k);
  for (const name of NUMBERS) out[name] = ka[name] + (kb[name] - ka[name]) * k;
  out.sunFrom
    .set(...ka.sunFrom)
    .lerp(new THREE.Vector3(...kb.sunFrom), k)
    .normalize();
  return out;
}
