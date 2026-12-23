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

export type KeyName = "dusk" | "night" | "dark" | "inside" | "dawn";

/** The five keys of the tale (palette of the brief, spec 02). */
export const KEYS: Record<KeyName, LightKey> = {
  // Pages 1-2: sage, jade and lavender under an apricot horizon.
  dusk: {
    top: "#7f73b4",
    low: "#f7b487",
    cloud: "#f59f97",
    cloudK: 0.95,
    ambient: "#efd0c4",
    hemiSky: "#c3b2e4",
    hemiGround: "#9c8a72",
    hemi: 0.74,
    sun: "#ffb273",
    sunK: 0.85,
    sunFrom: [-0.35, 0.42, 0.85],
    air: "#e6b9b8",
    airK: 0.013,
    hills: "#c4aecb",
    hillLights: 0.6,
  },
  // Pages 3-6, 10-11: indigo and blue-green; the gold comes from the calabashes.
  night: {
    top: "#151d56",
    low: "#4a55a0",
    cloud: "#6a63b4",
    cloudK: 0.75,
    ambient: "#4c5fa6",
    hemiSky: "#5f78d2",
    hemiGround: "#2b4256",
    hemi: 0.36,
    sun: "#9fb6ff",
    sunK: 0.42,
    sunFrom: [-0.35, 0.8, 0.55],
    air: "#38489a",
    airK: 0.014,
    hills: "#4a56a0",
    hillLights: 1,
  },
  // Pages 7-9: ink blue and slate; forms stay readable, only just.
  dark: {
    top: "#0c1436",
    low: "#232f5c",
    cloud: "#323f74",
    cloudK: 0.55,
    ambient: "#2b3963",
    hemiSky: "#42568e",
    hemiGround: "#1a2738",
    hemi: 0.24,
    sun: "#7f97d8",
    sunK: 0.2,
    sunFrom: [-0.35, 0.8, 0.55],
    air: "#1a2550",
    airK: 0.022,
    hills: "#26325c",
    hillLights: 0.12,
  },
  // Pages 6 and 8: the bedroom, lit only by the calabash; the night outside.
  inside: {
    top: "#151d56",
    low: "#3d4a8c",
    cloud: "#544f94",
    cloudK: 0.5,
    ambient: "#3e4c78",
    hemiSky: "#5a68a8",
    hemiGround: "#4a3e3a",
    hemi: 0.17,
    sun: "#a9bdf0",
    sunK: 0.06,
    sunFrom: [-0.35, 0.8, 0.55],
    air: "#33408a",
    airK: 0.014,
    hills: "#3f4a8c",
    hillLights: 1,
  },
  // Page 12: peach and soft green, warm diffuse light.
  dawn: {
    top: "#8fa9e2",
    low: "#ffc79c",
    cloud: "#ffd9bd",
    cloudK: 0.9,
    ambient: "#fff0de",
    hemiSky: "#d8d6f0",
    hemiGround: "#b5a47c",
    hemi: 0.66,
    sun: "#ffd19a",
    sunK: 0.85,
    sunFrom: [0.7, 0.6, 0.75],
    air: "#f5d4c2",
    airK: 0.013,
    hills: "#dcc6da",
    hillLights: 0,
  },
};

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

/** Blends two keys (`k` 0 gives `a`, 1 gives `b`) into `out`. */
export function mixKeys(a: KeyName, b: KeyName, k: number, out: MixedKey): MixedKey {
  const ka = KEYS[a];
  const kb = KEYS[b];
  for (const name of COLOURS) out[name].set(ka[name]).lerp(scratch.set(kb[name]), k);
  for (const name of NUMBERS) out[name] = ka[name] + (kb[name] - ka[name]) * k;
  out.sunFrom
    .set(...ka.sunFrom)
    .lerp(new THREE.Vector3(...kb.sunFrom), k)
    .normalize();
  return out;
}
