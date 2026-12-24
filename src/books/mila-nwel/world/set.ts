import * as THREE from "three";
import type { GardenAssets, TextureName } from "@shared/garden/assets";
import TREE_DATA from "@shared/garden/assets/tree.json";
import {
  cardMaterial,
  MAX_FRUITS,
  skyMaterial,
  starMaterial,
  washed,
  type Cell,
  type Wash,
} from "@shared/garden/paint";
import { createRng } from "@shared/random";
import { foregroundFoot, STAGING, type Foreground } from "../staging";
import {
  floorTiles,
  kitchenWall,
  livingRoom,
  painted,
  roofSheet,
  boards,
  claustra,
  clothSide,
  clothTop,
} from "./canvases";
import { Masonry } from "./masonry";
import { CHAIRS, GATE, heightAt, levelAt, PADS, STREET_HALF, streetAt, TABLE, TREE } from "./plan";
import type { Random } from "./types";

/** What lights up in the tale: the three houses, Man Yaya's, her garland, the rest of the quarter. */
export type Lamp = "A" | "C" | "D" | "E" | "garland" | "town";
export const LAMPS: readonly Lamp[] = ["A", "C", "D", "E", "garland", "town"];

/** Textures of the garden the tale uses. */
export const TEXTURES = [
  "bark",
  "cloth",
  "earth",
  "foreground",
  "garden",
  "gourd",
  "grain",
  "ground",
  "hedge",
  "hills",
  "hillsLights",
  "leaves",
  "sky",
  "tufts",
  "wall",
] as const satisfies readonly TextureName[];

export type NwelAssets = GardenAssets<"tree", (typeof TEXTURES)[number]>;

export interface Quarter {
  group: THREE.Group;
  sky: THREE.ShaderMaterial;
  stars: THREE.ShaderMaterial;
  moon: THREE.Sprite;
  hills: THREE.ShaderMaterial;
  hillLights: THREE.MeshBasicMaterial;
  halos: THREE.ShaderMaterial;
  garlandHalos: THREE.ShaderMaterial;
  /** The gate's leaf, turning on its post. */
  gate: THREE.Group;
  /** Sets how much each lamp is lit, in the light of the page. */
  light(levels: Record<Lamp, number>, ambient: THREE.Color): void;
  /** Turns the painted cut-outs to the lens and shows the page's foreground. */
  frame(camera: THREE.Camera, pageId: string, tall: boolean): void;
  dispose(): void;
}

const GLOW_VERTEX = `
attribute float aGroup; uniform float uLit; uniform float uGold; uniform float uPixel; uniform float uSize; varying float vOn;
void main(){ vOn=smoothstep(aGroup*.72,aGroup*.72+.28,uLit)*step(.001,uLit)*uGold;
  vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
  gl_PointSize=min(uPixel*uSize/-mv.z,uPixel*110.); }
`;
const GLOW_FRAGMENT = `
varying float vOn;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.6)*vOn*.42; if(a<.004) discard;
  gl_FragColor=vec4(vec3(1.,.8,.42)*a,a);
  #include <colorspace_fragment>
}
`;

/** Round soft lights at fixed places, lit group after group. */
function glowPoints(
  places: readonly (readonly [number, number, number])[],
  order: (i: number) => number,
  uniforms: { uLit: THREE.IUniform<number>; uGold: THREE.IUniform<number> },
  size: number,
  pixelRatio: number,
): { points: THREE.Points; material: THREE.ShaderMaterial } {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places.flat(), 3));
  geometry.setAttribute(
    "aGroup",
    new THREE.Float32BufferAttribute(
      places.map((_, i) => order(i)),
      1,
    ),
  );
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uPixel: { value: pixelRatio }, uSize: { value: size } },
    vertexShader: GLOW_VERTEX,
    fragmentShader: GLOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return { points, material };
}

/**
 * Plants of the gardens: atlas cell, x, z, height. A few well-placed subjects (palms, heliconias, a
 * banana, a shade tree) over low borders and clipped hedges, with lawn left open between them.
 */
const PLANTS: readonly (readonly [number, number, number, number, number])[] = [
  // Man Yaya's garden: two palms behind, heliconias in the corner of the gate, a pot by the bay.
  [3, 0, 5.4, -9.3, 6],
  [3, 0, 3.9, -9.6, 4.5],
  [1, 0, -6.6, -9.2, 2.7],
  [0, 1, 6.5, -3.8, 1.5],
  [0, 1, 6.55, -2.8, 1.3],
  [0, 1, -5.4, 1.6, 1.5],
  [3, 1, 0.25, 3.75, 1],
  [2, 1, 6.6, 10.8, 0.8],
  // The street, north side.
  [1, 1, 11.4, -4.6, 4.8],
  [2, 1, 13.4, -2, 0.75],
  [3, 1, 21.9, -2.9, 1.1],
  [0, 1, 23.6, -2.5, 1.6],
  [3, 0, 24.6, -6.5, 6.6],
  [1, 1, 35, -4.4, 5.2],
  // South side.
  [0, 1, 11.4, 6.2, 1.5],
  [2, 1, 13.8, 6.4, 0.8],
  [1, 1, 12.4, 12, 5],
  [1, 0, 21.6, 7.6, 2.7],
  [3, 1, 31.1, 8.5, 1.05],
  [3, 1, 25.5, 8.5, 1],
  [3, 0, 33.6, 13, 7],
  // Round the courtyard.
  [2, 1, 37.8, 0.7, 0.8],
  [0, 1, 39.6, 0.5, 1.6],
  [3, 1, 41.4, 8.9, 1.1],
  [1, 1, 41, 12.6, 5.2],
];

/** Planted beds: middle, size and heading (radians); a stone edge round dark gravel. */
const BEDS: readonly (readonly [number, number, number, number, number])[] = [
  [6.55, -3.2, 1.1, 2.2, 0],
  [4.6, -9.4, 3, 1, 0],
  [-5.4, 1.5, 1.8, 0.9, 0],
  [12.5, 6.3, 3.8, 0.9, -0.1],
  [13.4, -2, 2, 0.8, 0],
  [23.6, -2.4, 1.6, 0.9, 0],
  [38.7, 0.55, 3.2, 0.9, 0],
];

type HouseStyle = "case" | "gable" | "veranda" | "slab";

/** Houses of the quarter behind the ones the tale enters: x, z, heading (degrees), width, kind, walls. */
const NEIGHBOURS: readonly (readonly [number, number, number, number, HouseStyle, string])[] = [
  [16.6, 9.6, 180, 6.4, "slab", "wall_pale"],
  [28.6, -5.2, 0, 6.8, "case", "boards_pink"],
  [36.6, -9.5, -20, 7, "gable", "boards_white"],
  [10.5, -15.5, 10, 7.6, "case", "boards_pink"],
  [-5.5, -19, 15, 7.4, "veranda", "boards_green"],
  [-22, 3, 80, 7.6, "gable", "boards_white"],
  [56, -4, -80, 7.4, "veranda", "boards_green"],
  [54, 18, -110, 7, "slab", "wall_sand"],
  [21, -19, 0, 7.2, "gable", "boards_blue"],
];

/** A box fence between two points of the plan: low wall, posts, aluminium slats. */
function fence(
  m: Masonry,
  a: readonly [number, number],
  b: readonly [number, number],
  wall: string,
  low: number,
  slats: number,
): void {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const count = Math.max(1, Math.round(length / 2.3));
  const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let i = 0; i <= count; i++) {
    const at = (k: number): [number, number] => [
      a[0] + ((b[0] - a[0]) * k) / count,
      a[1] + ((b[1] - a[1]) * k) / count,
    ];
    const [px, pz] = at(i);
    const ground = levelAt(px) - 0.3;
    const top = low + slats * 0.105 + (slats ? 0.16 : 0.06);
    m.box(wall, [px, ground, pz], [0.24, top + 0.3, 0.24], yaw);
    m.box("trim", [px, ground + top + 0.3, pz], [0.3, 0.05, 0.3], yaw);
    if (i === count) break;
    const [cx, cz] = at(i + 0.5);
    const level = levelAt(cx);
    const span = length / count;
    m.box(wall, [cx, level - 0.5, cz], [span, low + 0.5, 0.15], yaw);
    for (let s = 0; s < slats; s++)
      m.box("alu", [cx, level + low + 0.05 + s * 0.105, cz], [span - 0.2, 0.07, 0.03], yaw, 0);
  }
}

/** A window in a front: frame, lit pane, and louvred shutters folded beside it. */
function windowIn(
  m: Masonry,
  x: number,
  y: number,
  w: number,
  h: number,
  pane: string,
  shutters: string | false = "shutter",
): void {
  m.box("trim", [x, y - 0.06, 0.03], [w + 0.16, h + 0.12, 0.06]);
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(x, y + h / 2, 0.066);
  m.add(pane, g, 0);
  m.box("alu", [x, y, 0.07], [0.035, h, 0.02], 0, 0);
  if (!shutters) return;
  for (const side of [-1, 1]) {
    const at = x + side * (w * 0.75 + 0.12);
    m.box(shutters, [at, y - 0.02, 0.05], [w / 2, h + 0.04, 0.04], 0, 0);
    for (let k = 0.08; k < h - 0.04; k += 0.11)
      m.box(
        shutters === "shutter" ? "shutter_dark" : `${shutters}_dark`,
        [at, y + k, 0.074],
        [w / 2 - 0.1, 0.03, 0.012],
        0,
        0,
      );
  }
}

/** A sliding glazed bay in a front, two leaves on aluminium frames. */
function bayIn(m: Masonry, x: number, w: number, h: number, pane: string): void {
  m.box("alu", [x, 0, 0.03], [w + 0.14, h + 0.07, 0.06], 0, 0);
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(x, h / 2, 0.067);
  m.add(pane, g, 0);
  for (const k of [-0.5, 0, 0.5]) m.box("alu", [x + k * w, 0, 0.08], [0.06, h, 0.03], 0, 0);
}

/** A scalloped board under an eave, from one point of the frame to another. */
function valance(
  m: Masonry,
  a: readonly [number, number],
  b: readonly [number, number],
  y: number,
): void {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const count = Math.max(1, Math.round(length / 0.3));
  const half = length / count / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.09);
  shape.lineTo(0, 0);
  for (let k = 0; k < count; k++)
    shape.absellipse(half * (2 * k + 1), 0, half, 0.11, Math.PI, Math.PI * 2, false, 0);
  shape.lineTo(length, 0.09);
  const g = new THREE.ShapeGeometry(shape, 5);
  g.rotateY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
  g.translate(a[0], y, a[1]);
  m.add("lace", g);
}

/** The valance all round a roof whose eaves are at `at`. */
function valanceRound(
  m: Masonry,
  at: readonly [number, number, number],
  w: number,
  d: number,
): void {
  const [x0, x1] = [at[0] - w / 2 - 0.015, at[0] + w / 2 + 0.015];
  const [z0, z1] = [at[2] - d / 2 - 0.015, at[2] + d / 2 + 0.015];
  const y = at[1] - 0.05;
  valance(m, [x0, z1], [x1, z1], y);
  valance(m, [x1, z1], [x1, z0], y);
  valance(m, [x1, z0], [x0, z0], y);
  valance(m, [x0, z0], [x0, z1], y);
}

/** A roof of two slopes, its gable to the front, over a rectangle whose middle is `at`. */
function gableRoof(
  m: Masonry,
  paint: string,
  wall: string,
  at: readonly [number, number, number],
  w: number,
  d: number,
  rise: number,
): void {
  const slope = Math.hypot(w / 2, rise);
  const tilt = Math.atan2(rise, w / 2);
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(slope + 0.04, 0.06, d);
    g.rotateZ(-s * tilt);
    g.translate(at[0] + (s * w) / 4, at[1] + rise / 2 + 0.03, at[2]);
    m.add(paint, g, 0.6);
    for (const end of [-1, 1])
      m.bar(
        "trim",
        [at[0], at[1] + rise, at[2] + (end * d) / 2],
        [at[0] + (s * w) / 2, at[1], at[2] + (end * d) / 2],
        0.06,
        4,
      );
  }
  for (const end of [-1, 1]) {
    const face = new THREE.Shape();
    face.moveTo(-w / 2 + 0.3, 0);
    face.lineTo(w / 2 - 0.3, 0);
    face.lineTo(0, rise - 0.12);
    const g = new THREE.ShapeGeometry(face);
    if (end < 0) g.rotateY(Math.PI);
    g.translate(at[0], at[1], at[2] + end * (d / 2 - 0.2));
    m.add(wall, g);
  }
}

/** A balustrade of crossed bars between two posts of a front. */
function crossedRail(m: Masonry, x0: number, x1: number, y: number, z: number): void {
  const count = Math.max(1, Math.round((x1 - x0) / 0.95));
  for (const up of [0.12, 0.86])
    m.box("trim", [(x0 + x1) / 2, y + up, z], [x1 - x0, 0.06, 0.06], 0, 0);
  for (let k = 0; k < count; k++) {
    const a = x0 + ((x1 - x0) * k) / count;
    const b = x0 + ((x1 - x0) * (k + 1)) / count;
    m.bar("trim", [a, y + 0.15, z], [b, y + 0.88, z], 0.022, 4);
    m.bar("trim", [b, y + 0.15, z], [a, y + 0.88, z], 0.022, 4);
    m.box("trim", [b, y, z], [0.055, 0.9, 0.055], 0, 0);
  }
}

/** A run of pierced blocks (whole blocks of about 27 cm), seen from both sides. */
function piercedWall(
  m: Masonry,
  paint: string,
  at: readonly [number, number, number],
  length: number,
  rows: number,
): void {
  const count = Math.round(length / 0.27);
  {
    const g = new THREE.PlaneGeometry(length, rows * 0.27);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * count, uv.getY(i) * rows);
    g.translate(at[0], at[1] + (rows * 0.27) / 2, at[2]);
    m.add(paint, g, 0);
  }
  m.box("trim", [at[0], at[1] + rows * 0.27, at[2]], [length + 0.06, 0.05, 0.2]);
}

/** A house of the quarter in one of its four manners, front at z = 0 of the frame, facing +z. */
function neighbour(m: Masonry, style: HouseStyle, w: number, wall: string): void {
  const pane = "pane:town";
  m.box(wall, [0, -0.6, -2.5], [w, 3.3, 5]);
  const posts = (
    paint: string,
    z: number,
    count: number,
    x0 = -w / 2 + 0.1,
    x1 = w / 2 - 0.1,
  ): void => {
    for (let k = 0; k < count; k++)
      m.box(paint, [x0 + ((x1 - x0) * k) / (count - 1), -0.5, z], [0.13, 3.2, 0.13]);
  };
  if (style !== "slab") m.box("oak", [0, -0.6, 0.85], [w, 0.65, 1.7]);
  if (style === "case") {
    // Timber case: a low white roof with its valance, a dormer, blue shutters.
    const eaves = [0, 2.7, -1.6] as const;
    m.roof("roof_white", [...eaves], w + 1, 7.4, 1.1, "trim");
    valanceRound(m, eaves, w + 1, 7.4);
    m.box(wall, [-w * 0.12, 2.9, -1.7], [2, 1.35, 2.4]);
    gableRoof(m, "roof_white", wall, [-w * 0.12, 4.2, -1.7], 2.6, 2.8, 0.75);
    m.box("trim", [-w * 0.12, 3.5, -0.49], [0.72, 0.62, 0.03]);
    m.box("glass", [-w * 0.12, 3.56, -0.47], [0.56, 0.5, 0.02]);
    posts("trim", 1.65, 4);
    windowIn(m, -w * 0.27, 1.05, 1.1, 1, pane, "shutter_blue");
    bayIn(m, w * 0.2, 1.2, 2.1, pane);
    for (const s of [-1, 1])
      m.box("shutter_blue", [w * 0.2 + s * 0.95, 0, 0.05], [0.56, 2.1, 0.04], 0, 0);
  } else if (style === "gable") {
    // White villa: the roof comes forward over a deep veranda.
    gableRoof(m, "roof_white", wall, [0, 2.7, -1.6], w + 1, 7.2, 1.75);
    m.box("trim", [0, 2.52, 1.65], [w, 0.18, 0.14]);
    m.box("shutter_blue", [0, 3.1, 1.83], [0.7, 0.6, 0.03], 0, 0);
    posts("trim", 1.65, 4);
    bayIn(m, -w * 0.24, 1.5, 2.1, pane);
    bayIn(m, w * 0.22, 1.5, 2.1, pane);
    for (const x of [-w * 0.24, w * 0.22])
      for (const s of [-1, 1]) m.box("shutter", [x + s * 1.02, 0, 0.05], [0.42, 2.1, 0.04], 0, 0);
  } else if (style === "veranda") {
    // Green case: crossed balustrade, red shutters, pink planters.
    const eaves = [0, 2.7, -1.6] as const;
    m.roof("roof_white", [...eaves], w + 1, 7.4, 1.25, "trim");
    valanceRound(m, eaves, w + 1, 7.4);
    posts("trim", 1.65, 3);
    crossedRail(m, 0.1, w / 2 - 0.1, 0.05, 1.65);
    windowIn(m, -w * 0.28, 1.05, 1, 1, pane, "shutter_red");
    windowIn(m, w * 0.24, 0.5, 1.1, 1.6, pane, "shutter_red");
    m.box("wall_rose", [-w * 0.28, -0.3, 2.2], [1.7, 0.75, 0.42]);
    m.box("leafy", [-w * 0.28, 0.42, 2.2], [1.5, 0.22, 0.28]);
  } else {
    // House of the sixties: a flat slab for a roof, russet posts, plain wood shutters, pierced blocks.
    m.box("wall_pale", [0, 2.68, -1.5], [w + 1.3, 0.34, 7.6]);
    m.box("russet", [0, 3.02, -1.5], [w + 1.34, 0.05, 7.64]);
    m.box("tiles", [0, -0.6, 0.95], [w, 0.65, 1.9], 0, 0.62);
    for (const x of [-w / 2 + 0.2, -w * 0.1, w / 2 - 0.2])
      m.post("russet", [x, 0, 1.75], 2.7, 0.075, 0.075, 12);
    windowIn(m, -w * 0.24, 1, 1.1, 1.1, pane, "russet");
    bayIn(m, w * 0.2, 1.1, 2.1, pane);
    for (const s of [-1, 1]) m.box("russet", [w * 0.2 + s * 0.86, 0, 0.05], [0.5, 2.1, 0.05], 0, 0);
    piercedWall(m, "pierced", [-w * 0.18, 0.05, 1.78], w * 0.62, 3);
  }
}

/** A wooden garden chair at the origin, facing +z. */
export function chairGeometry(): THREE.BufferGeometry {
  const m = new Masonry();
  for (const sx of [-1, 1]) {
    m.box("w", [sx * 0.19, 0, 0.18], [0.04, 0.43, 0.04]);
    m.bar("w", [sx * 0.19, 0, -0.22], [sx * 0.19, 0.93, -0.27], 0.022, 4);
  }
  for (let k = 0; k < 4; k++) m.box("w", [0, 0.43, -0.16 + k * 0.11], [0.43, 0.026, 0.095]);
  for (let k = 0; k < 4; k++)
    m.box("w", [0, 0.54 + k * 0.095, -0.256 - k * 0.006], [0.39, 0.06, 0.022]);
  m.box("w", [0, 0.9, -0.268], [0.43, 0.06, 0.03]);
  const group = m.build(() => new THREE.MeshBasicMaterial());
  const mesh = group.children[0] as THREE.Mesh;
  (mesh.material as THREE.Material).dispose();
  return mesh.geometry;
}

/** A small city car, nose towards +x: 3.8 m long, 1.7 m wide, 1.5 m high. */
function car(m: Masonry): void {
  /** A side profile given its width, drawn in at the nose, the tail and up towards the roof. */
  const hull = (shape: THREE.Shape, width: number, bevel: number): THREE.BufferGeometry => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 14,
    });
    g.translate(0, 0, bevel - width / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const ends = THREE.MathUtils.smoothstep(Math.abs(p.getX(i)), 1.25, 1.95);
      const up = THREE.MathUtils.clamp((p.getY(i) - 0.98) / 0.5, 0, 1);
      p.setZ(i, p.getZ(i) * (1 - 0.13 * ends) * (1 - 0.2 * up));
    }
    g.computeVertexNormals();
    return g;
  };
  const AXLES = [-1.18, 1.22] as const;
  const body = new THREE.Shape();
  body.moveTo(-1.76, 0.36);
  body.quadraticCurveTo(-1.86, 0.72, -1.74, 0.94);
  body.lineTo(0.8, 0.92);
  body.quadraticCurveTo(1.55, 0.84, 1.74, 0.68);
  body.quadraticCurveTo(1.84, 0.5, 1.76, 0.34);
  body.lineTo(AXLES[1] + 0.35, 0.32);
  body.absarc(AXLES[1], 0.32, 0.35, 0, Math.PI, false);
  body.lineTo(AXLES[0] + 0.35, 0.32);
  body.absarc(AXLES[0], 0.32, 0.35, 0, Math.PI, false);
  m.add("car", hull(body, 1.66, 0.09));
  const cabin = new THREE.Shape();
  cabin.moveTo(-1.6, 0.96);
  cabin.quadraticCurveTo(-1.5, 1.34, -1.24, 1.4);
  cabin.lineTo(-0.1, 1.43);
  cabin.quadraticCurveTo(0.3, 1.4, 0.92, 0.94);
  m.add("glass", hull(cabin, 1.5, 0.04));
  const roof = new THREE.Shape();
  roof.moveTo(-1.48, 1.36);
  roof.quadraticCurveTo(-1.3, 1.47, -0.1, 1.48);
  roof.quadraticCurveTo(0.2, 1.46, 0.34, 1.37);
  roof.lineTo(-0.1, 1.42);
  m.add("car", hull(roof, 1.54, 0.035));
  for (const s of [-1, 1]) {
    // Pillars, doors, handles, mirror, lights.
    m.bar("car", [0.94, 0.95, s * 0.72], [0.28, 1.42, s * 0.6], 0.032, 8);
    m.bar("car", [-0.32, 0.95, s * 0.75], [-0.32, 1.45, s * 0.61], 0.036, 8);
    m.bar("car", [-1.58, 0.94, s * 0.71], [-1.3, 1.41, s * 0.58], 0.075, 8);
    for (const x of [-0.72, 0.6]) m.box("tyre", [x, 0.42, s * 0.834], [0.014, 0.5, 0.012], 0, 0);
    m.box("tyre", [-0.32, 0.42, s * 0.834], [0.014, 0.5, 0.012], 0, 0);
    m.box("tyre", [0.02, 0.3, s * 0.8], [1.6, 0.07, 0.06], 0, 0);
    for (const x of [-0.5, 0.1]) m.box("alu", [x, 0.78, s * 0.836], [0.15, 0.028, 0.022], 0, 0);
    const mirror = new THREE.SphereGeometry(0.09, 14, 10);
    mirror.scale(0.7, 0.75, 1);
    mirror.translate(0.72, 1.02, s * 0.88);
    m.add("car", mirror);
    const lamp = new THREE.SphereGeometry(0.13, 18, 12);
    lamp.scale(0.62, 0.72, 1.25);
    lamp.translate(1.81, 0.68, s * 0.53);
    m.add("trim", lamp);
    const ring = new THREE.TorusGeometry(0.12, 0.014, 8, 24);
    ring.rotateY(Math.PI / 2);
    ring.scale(1, 0.78, 1.25);
    ring.translate(1.875, 0.68, s * 0.53);
    m.add("alu", ring);
    m.box("coral", [-1.88, 0.68, s * 0.58], [0.06, 0.2, 0.16]);
  }
  // Grille, bumpers and number plates.
  m.box("tyre", [1.86, 0.42, 0], [0.05, 0.12, 0.9]);
  m.box("alu", [1.875, 0.475, 0], [0.04, 0.014, 0.84], 0, 0);
  m.box("trim", [1.9, 0.56, 0], [0.02, 0.09, 0.38], 0, 0);
  m.box("tyre", [-1.86, 0.36, 0], [0.06, 0.12, 1.2]);
  m.box("trim", [-1.93, 0.62, 0], [0.02, 0.09, 0.38], 0, 0);
  for (const x of AXLES) {
    m.box("tyre", [x, 0.3, 0], [0.66, 0.36, 1.2]);
    for (const s of [-1, 1]) {
      const wheel = new THREE.CylinderGeometry(0.31, 0.31, 0.2, 28);
      wheel.rotateX(Math.PI / 2);
      wheel.translate(x, 0.31, s * 0.71);
      m.add("tyre", wheel);
      const rim = new THREE.TorusGeometry(0.2, 0.018, 8, 28);
      rim.translate(x, 0.31, s * 0.812);
      m.add("alu", rim);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        m.bar(
          "alu",
          [x, 0.31, s * 0.815],
          [x + Math.cos(a) * 0.2, 0.31 + Math.sin(a) * 0.2, s * 0.812],
          0.022,
        );
      }
    }
  }
}

/**
 * The falling sides of the cloth, all round the table: soft folds, a longer point at each corner, and
 * a whole number of bows on every side.
 */
function clothSides(
  x: number,
  y: number,
  z: number,
  halfX: number,
  halfZ: number,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const ROWS = 6;
  const sides = [
    { at: [-halfX, halfZ], along: [1, 0], out: [0, 1], length: halfX * 2, bows: 5 },
    { at: [halfX, halfZ], along: [0, -1], out: [1, 0], length: halfZ * 2, bows: 2 },
    { at: [halfX, -halfZ], along: [-1, 0], out: [0, -1], length: halfX * 2, bows: 5 },
    { at: [-halfX, -halfZ], along: [0, 1], out: [-1, 0], length: halfZ * 2, bows: 2 },
  ];
  for (const { at, along, out, length, bows } of sides) {
    const base = pos.length / 3;
    const cols = Math.round(length / 0.06);
    for (let i = 0; i <= cols; i++) {
      const d = (i / cols) * length;
      const near = THREE.MathUtils.smoothstep(0.2 - Math.min(d, length - d), 0, 0.2);
      const towards = d < length / 2 ? -1 : 1;
      const fold = 0.026 + 0.011 * Math.sin((d / length) * bows * 2 * Math.PI * 2) * (1 - near);
      const fall = 0.32 + 0.09 * near;
      for (let k = 0; k <= ROWS; k++) {
        const low = k / ROWS;
        const away = fold * Math.sqrt(low);
        const slip = away * near * towards;
        pos.push(
          x + at[0] + along[0] * (d + slip) + out[0] * away,
          y - fall * low,
          z + at[1] + along[1] * (d + slip) + out[1] * away,
        );
        uv.push((d / length) * bows, 1 - low);
        if (i === cols || k === ROWS) continue;
        const a = base + i * (ROWS + 1) + k;
        index.push(a, a + 1, a + ROWS + 1, a + ROWS + 1, a + 1, a + ROWS + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Points of a string of lights hung between posts, and the wire that holds them. */
function garland(): { bulbs: [number, number, number][]; wire: THREE.BufferGeometry } {
  const posts: [number, number, number][] = [
    [0.2, 2.62, 3.7],
    [6.95, 2.75, 3.65],
    [0.2, 2.62, 6.6],
    [6.95, 2.75, 3.65],
    [0.2, 2.62, 9.5],
  ];
  const bulbs: [number, number, number][] = [];
  const line: number[] = [];
  for (let i = 0; i < posts.length - 1; i++) {
    const [a, b] = [new THREE.Vector3(...posts[i]), new THREE.Vector3(...posts[i + 1])];
    const length = a.distanceTo(b);
    const at = (k: number): THREE.Vector3 => {
      const p = a.clone().lerp(b, k);
      p.y -= 0.34 * (length / 6.7) * 4 * k * (1 - k);
      return p;
    };
    for (let k = 0; k < 24; k++) line.push(...at(k / 24).toArray(), ...at((k + 1) / 24).toArray());
    const count = Math.round(length / 0.42);
    for (let k = 0; k < count; k++) {
      const p = at((k + 0.5) / count);
      bulbs.push([p.x, p.y - 0.055, p.z]);
    }
  }
  const wire = new THREE.BufferGeometry();
  wire.setAttribute("position", new THREE.Float32BufferAttribute(line, 3));
  return { bulbs, wire };
}

/** The ground of the garden and of the quarter, following the slope of the street. */
function groundGeometry(): THREE.BufferGeometry {
  const [x0, x1, z0, z1, step] = [-34, 66, -30, 32, 0.8];
  const cols = Math.round((x1 - x0) / step);
  const rows = Math.round((z1 - z0) / step);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const path = [
    [-5.9, -6.3],
    [-3.5, -2.2],
    [-2.7, -0.4],
    [-0.8, 0.9],
    [1.6, 1.5],
    [4.4, 1.7],
    [7.6, 1.6],
    [9.4, 1.6],
  ];
  /** Distance to the garden path. */
  const toPath = (x: number, z: number): number => {
    let near = Infinity;
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1];
      const [bx, bz] = path[i];
      const u = THREE.MathUtils.clamp(
        ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2),
        0,
        1,
      );
      near = Math.min(near, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u));
    }
    return near;
  };
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const x = x0 + i * step;
      const z = z0 + j * step;
      pos.push(x, levelAt(x), z);
      uv.push(x / 7, z / 7);
      const walked = THREE.MathUtils.clamp(1.35 - toPath(x, z) / 0.75, 0, 1);
      const verge =
        x > 8.4 ? THREE.MathUtils.clamp(1.6 - (Math.abs(z - streetAt(x)) - 2) / 0.9, 0, 0.8) : 0;
      col.push(
        Math.max(walked, verge),
        THREE.MathUtils.clamp(1.1 - Math.hypot(x - TREE[0], z - TREE[2]) / 4.6, 0, 0.9),
        0,
        1,
      );
    }
  const w = cols + 1;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * w + i;
      index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A band of the street between two offsets from its middle, laid a little over the ground. */
function streetBand(from: number, to: number, rise: number): THREE.BufferGeometry {
  const rows: { x: number; z: number; nx: number; nz: number }[] = [];
  for (let x = 8.1; x <= 34; x += 0.4) {
    const slope = 0.011 * Math.max(0, x - 8);
    const n = Math.hypot(1, slope);
    rows.push({ x, z: streetAt(x), nx: -slope / n, nz: 1 / n });
  }
  // The bend: a quarter turn to the south, then straight on.
  const last = rows[rows.length - 1];
  let heading = Math.atan2(0.011 * 26, 1);
  let [x, z] = [last.x, last.z];
  for (let i = 0; i < 40; i++) {
    heading = Math.min(Math.PI / 2 + 0.15, heading + 0.085);
    x += Math.cos(heading) * 0.42;
    z += Math.sin(heading) * 0.42;
    rows.push({ x, z, nx: -Math.sin(heading), nz: Math.cos(heading) });
  }
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  rows.forEach((r, i) => {
    for (let k = 0; k <= 4; k++) {
      const off = from + ((to - from) * k) / 4;
      const px = r.x + r.nx * off;
      const pz = r.z + r.nz * off;
      pos.push(px, levelAt(px) + rise, pz);
      uv.push(px * 0.3, pz * 0.3);
    }
    if (i === 0) return;
    for (let k = 0; k < 4; k++) {
      const a = (i - 1) * 5 + k;
      const b = a + 5;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Man Yaya's house (A) and the terrace in front of it: front to the east, towards the gate. */
function houseA(): Masonry {
  const m = new Masonry();
  const pad = PADS.A;
  m.box(
    "tiles",
    [(pad.x0 + pad.x1) / 2, -0.2, (pad.z0 + pad.z1) / 2],
    [pad.x1 - pad.x0, 0.25, pad.z1 - pad.z0],
    0,
    0.62,
  );
  m.from(-0.4, 6.6, 90);
  m.box("wall_cream", [0, -0.1, -2.9], [7.2, 2.85, 5.8]);
  m.box("trim", [0, 0, 0.012], [7.24, 0.12, 0.03]);
  m.roof("roof_red", [0, 2.75, -2.75], 8.2, 6.9, 1.15, "trim");
  valanceRound(m, [0, 2.75, -2.75], 8.2, 6.9);
  bayIn(m, -0.5, 2.7, 2.15, "pane:A");
  windowIn(m, 2.55, 1.05, 0.85, 1.05, "pane:A", "shutter_blue");
  // The south gable, where the page keeps room for the text: one small louvred window.
  m.from(-3.2, 10.2, 0);
  windowIn(m, 0.4, 1.3, 0.8, 0.8, "pane:A", false);
  m.from(0, 0);
  // A light mast by the gate carries the garland; its three strings fan out to the eaves.
  for (const z of [3.62]) m.post("alu", [6.98, 0, z], 2.8, 0.03, 0.026, 10);
  return m;
}

/** Jo's house (C): front to the south, a covered slab, the low blue wall. */
function houseC(): Masonry {
  const m = new Masonry();
  const level = 0;
  m.box("tiles", [19, -0.4, -1.92], [6.8, 0.45, 2.96], 0, 0.62);
  m.from(19, -3.4, 0, level);
  m.box("wall_pale", [0, -0.4, -2.6], [6.8, 3.1, 5.2]);
  m.box("wall_pale", [0, 2.7, -1.35], [7.7, 0.32, 8.5]);
  m.box("russet", [0, 3.02, -1.35], [7.74, 0.05, 8.54]);
  windowIn(m, -0.35, 1.02, 1.15, 1.1, "pane:C", "russet");
  bayIn(m, 2.2, 1.7, 2.12, "pane:C");
  for (const x of [-3.25, 3.25]) m.post("russet", [x, 0, 2.72], 2.7, 0.1, 0.1, 16);
  m.box("trim", [0, 2.5, 2.72], [6.7, 0.2, 0.2]);
  // The lamp of the slab, by the post on the garden's side.
  const globe = new THREE.SphereGeometry(0.09, 14, 10);
  globe.translate(-3.05, 2.2, 2.45);
  m.add("bulb:C", globe, 0);
  // The low blue wall, open at its upper end.
  m.box("wall_blue", [0.72, -0.5, 3.1], [5.4, 0.48, 0.2]);
  piercedWall(m, "pierced_blue", [0.72, -0.02, 3.1], 5.4, 2);
  m.box("wall_blue", [-3.3, -0.5, 3.1], [0.5, 1.02, 0.2]);
  m.box("trim", [-3.3, 0.52, 3.1], [0.56, 0.05, 0.27]);
  m.from(0, 0);
  return m;
}

/** Lise's house (D): front to the north, a kitchen open on the terrace under a yellow awning. */
function houseD(): Masonry {
  const m = new Masonry();
  m.box("tiles", [28.3, -0.4, 7.65], [6.6, 0.45, 2.7], 0, 0.62);
  m.from(28.3, 9, 180);
  const wall = (x: number, y: number, w: number, h: number): Masonry =>
    m.box("boards_apricot", [x, y, -0.1], [w, h, 0.2]);
  wall(-2.55, -0.4, 1.5, 3.1);
  wall(2.55, -0.4, 1.5, 3.1);
  wall(0, 2.3, 3.6, 0.4);
  wall(0, -0.4, 3.6, 1.26);
  for (const x of [-3.2, 3.2]) m.box("boards_apricot", [x, -0.4, -2.2], [0.2, 3.1, 4.2]);
  m.box("boards_apricot", [0, -0.4, -4.3], [6.6, 3.1, 0.2]);
  m.roof("roof_white", [0, 2.7, -2], 7.5, 6, 1.1, "trim");
  valanceRound(m, [0, 2.7, -2], 7.5, 6);
  // Inside: side walls, ceiling, the back wall with its shelf, a fridge and an oven.
  const back = new THREE.PlaneGeometry(4.4, 2.6);
  back.translate(0, 1.3, -2.3);
  m.add("kitchen:D", back, 0);
  for (const x of [-2.1, 2.1]) m.box("wall_warm", [x, 0, -1.25], [0.1, 2.6, 2.2]);
  m.box("wall_warm", [0, 2.55, -1.25], [4.3, 0.05, 2.2]);
  // A tall unit with the oven at hand height, low units under a stone top, a hood over the hob.
  m.box("walnut", [-1.62, 0.05, -1.95], [0.8, 2.3, 0.62]);
  for (const y of [0.86, 1.52]) m.box("tyre", [-1.62, y, -1.638], [0.8, 0.012, 0.01], 0, 0);
  m.box("tyre", [-1.62, 0.94, -1.635], [0.64, 0.5, 0.02], 0, 0);
  const oven = new THREE.PlaneGeometry(0.48, 0.28);
  oven.translate(-1.62, 1.16, -1.62);
  m.add("bulb:D", oven, 0);
  m.bar("brass", [-1.88, 1.37, -1.6], [-1.36, 1.37, -1.6], 0.012);
  for (const y of [0.55, 1.66]) m.bar("brass", [-1.3, y, -1.61], [-1.3, y + 0.24, -1.61], 0.01);
  m.box("sage", [0.44, 0.05, -1.95], [3.3, 0.82, 0.6]);
  for (let k = 0; k < 5; k++) {
    m.box("tyre", [-0.55 + k * 0.62, 0.1, -1.646], [0.01, 0.74, 0.008], 0, 0);
    m.bar("brass", [-0.33 + k * 0.62, 0.76, -1.625], [-0.15 + k * 0.62, 0.76, -1.625], 0.009);
  }
  m.box("stone", [0.44, 0.87, -1.94], [3.34, 0.05, 0.66]);
  m.box("sage", [-0.3, 1.72, -2.08], [0.62, 0.86, 0.4]);
  m.box("brass", [-0.3, 1.68, -2.06], [0.66, 0.05, 0.45]);
  m.post("coral", [-0.38, 0.92, -1.98], 0.17, 0.13, 0.135, 22);
  m.post("coral", [-0.38, 1.09, -1.98], 0.025, 0.135, 0.09, 22);
  m.post("brass", [-0.38, 1.115, -1.98], 0.03, 0.018, 0.018, 10);
  // Two open shelves: plates, bowls, jars, a trailing plant.
  for (const y of [1.44, 1.84]) m.box("walnut", [1.18, y, -2.16], [1.66, 0.04, 0.26]);
  for (let k = 0; k < 5; k++)
    m.post("trim", [0.62, 1.48 + k * 0.018, -2.14], 0.014, 0.08, 0.115, 20);
  for (let k = 0; k < 3; k++)
    m.post("coral", [0.94, 1.48 + k * 0.035, -2.14], 0.055, 0.045, 0.078, 18);
  for (const [x, paint] of [
    [1.2, "awning"],
    [1.36, "sage"],
    [1.52, "coral"],
  ] as const) {
    m.post(paint, [x, 1.48, -2.14], 0.17, 0.056, 0.056, 16);
    m.post("walnut", [x, 1.65, -2.14], 0.025, 0.058, 0.058, 16);
  }
  for (let k = 0; k < 4; k++)
    m.post("awning", [1.72 + (k % 2) * 0.1, 1.88, -2.18 + k * 0.03], 0.1, 0.034, 0.042, 14);
  m.post("trim", [1.4, 1.88, -2.14], 0.2, 0.05, 0.075, 16);
  m.post("coral", [0.66, 1.88, -2.13], 0.13, 0.06, 0.08, 16);
  const foliage = (x: number, y: number, z: number, size: number, trail: number): void => {
    for (let k = 0; k < 13; k++) {
      const leaf = new THREE.SphereGeometry(size, 8, 6);
      leaf.scale(1, 0.4, 0.6);
      const a = k * 2.4;
      const far = size * (0.5 + (k % 4) * 0.42);
      leaf.rotateZ(Math.cos(a) * 0.7);
      leaf.translate(
        x + Math.cos(a) * far,
        y + size * 1.3 - (k > 8 ? (k - 8) * trail : 0) + (k % 3) * size * 0.4,
        z + Math.abs(Math.sin(a)) * far * 0.7,
      );
      m.add("leafy", leaf);
    }
  };
  foliage(0.66, 2, -2.08, 0.055, 0.06);
  // Woven shades over the worktop, a warm bulb in each.
  for (const x of [-0.95, 0.2, 1.35]) {
    m.bar("tyre", [x, 2.55, -0.75], [x, 2.24, -0.75], 0.006);
    const shade = new THREE.CylinderGeometry(0.05, 0.19, 0.2, 24, 1, true);
    shade.translate(x, 2.15, -0.75);
    m.add("rattan", shade);
    const bulb = new THREE.SphereGeometry(0.055, 14, 10);
    bulb.translate(x, 2.07, -0.75);
    m.add("bulb:D", bulb, 0);
  }
  // The worktop runs out through the bay; slats of wood dress the wall under it.
  m.box("oak", [0, 0.85, 0.02], [3.6, 0.06, 0.78]);
  for (let k = 0; k < 26; k++) m.box("walnut", [-1.725 + k * 0.138, 0.05, 0.02], [0.1, 0.78, 0.04]);
  for (const x of [-1.5, -0.8]) {
    m.post("oak", [x, 0.6, 0.72], 0.045, 0.16, 0.165, 22);
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      m.bar(
        "tyre",
        [x + dx * 0.09, 0.6, 0.72 + dz * 0.09],
        [x + dx * 0.15, 0.05, 0.72 + dz * 0.15],
        0.011,
      );
  }
  // On it: a bowl of fruit, a pot of herbs, the rolling pin in its flour.
  m.post("coral", [1.5, 0.91, -0.02], 0.09, 0.07, 0.15, 24);
  for (const [paint, dx, dy, dz] of [
    ["orange", -0.06, 0.1, 0.03],
    ["orange", 0.05, 0.1, 0.05],
    ["lime", 0.01, 0.1, -0.06],
    ["orange", 0, 0.155, 0.01],
    ["lime", 0.09, 0.105, -0.02],
  ] as const) {
    const fruit = new THREE.SphereGeometry(paint === "lime" ? 0.034 : 0.043, 16, 12);
    fruit.translate(1.5 + dx, 0.91 + dy, -0.02 + dz);
    m.add(paint, fruit);
  }
  m.post("trim", [-1.58, 0.91, 0], 0.12, 0.055, 0.07, 18);
  foliage(-1.58, 1, 0, 0.05, 0.01);
  m.post("trim", [-0.42, 0.911, 0.02], 0.002, 0.15, 0.15, 24);
  m.bar("walnut", [-0.62, 0.945, 0.08], [-0.22, 0.945, -0.02], 0.013, 10);
  m.bar("oak", [-0.55, 0.945, 0.0625], [-0.29, 0.945, -0.0025], 0.03, 16);
  // The awning: a sloping cloth, its valance and its two arms.
  const cloth = new THREE.BoxGeometry(4.3, 0.03, 2.02);
  cloth.rotateX(0.3);
  cloth.translate(0, 2.43, 1);
  m.add("awning", cloth, 0.6);
  for (let k = 0; k < 11; k++) {
    const flap = new THREE.CircleGeometry(0.195, 12, Math.PI, Math.PI);
    flap.scale(1, 0.95, 1);
    flap.translate(-1.95 + k * 0.39, 2.15, 1.965);
    m.add("awning", flap, 0.6);
  }
  // A few small lights along the valance for the season.
  for (let k = 0; k < 15; k++) {
    const light = new THREE.SphereGeometry(0.02, 8, 6);
    light.translate(-2.03 + k * 0.29, 2.13 - 0.03 * Math.abs(Math.sin(k * 1.57)), 2);
    m.add("bulb:D", light, 0);
  }
  for (const x of [-2, 2]) m.bar("alu", [x, 1.95, 0.02], [x, 2.16, 1.9], 0.018);
  m.from(0, 0);
  // Low wall on the street, open in front of the worktop.
  for (const x of [25.6, 31]) {
    m.box("wall_pale", [x, -0.6, 6.42], [1.2, 1.15, 0.18]);
    m.box("trim", [x, 0.55, 6.42], [1.28, 0.05, 0.25]);
  }
  return m;
}

/** The house of the bend (E): two storeys facing west over a courtyard with a small hoop. */
function houseE(): Masonry {
  const m = new Masonry();
  const pad = PADS.E;
  m.box(
    "tiles",
    [(pad.x0 + pad.x1) / 2, -0.4, (pad.z0 + pad.z1) / 2],
    [pad.x1 - pad.x0, 0.45, pad.z1 - pad.z0],
    0,
    0.42,
  );
  m.from(42, 5.4, -90);
  m.box("wall_pale", [0, -0.4, -2.6], [8, 3.12, 5.2]);
  m.box("boards_blue", [0, 2.72, -2.6], [8, 2.78, 5.2]);
  m.box("trim", [0, 2.72, 0.02], [8.04, 0.16, 0.06]);
  gableRoof(m, "roof_white", "boards_blue", [0, 5.5, -2.5], 9, 6.6, 1.7);
  bayIn(m, -0.6, 2.5, 2.12, "pane:E");
  windowIn(m, 2.6, 1.05, 0.95, 1.05, "pane:E", "russet");
  windowIn(m, -2.75, 1.05, 0.7, 1.05, "pane:E", false);
  // Upstairs: a balcony with slats, a bay and a window.
  m.from(42, 5.4, -90, 2.88);
  m.box("trim", [-0.4, -0.14, 0.62], [3.7, 0.14, 1.24]);
  crossedRail(m, -2.2, 1.4, 0, 1.2);
  m.box("trim", [-2.2, 0, 1.2], [0.055, 0.9, 0.055], 0, 0);
  bayIn(m, -0.4, 1.8, 2.05, "pane:E");
  windowIn(m, 2.6, 0.9, 0.95, 1.05, "pane:E", "russet");
  m.from(0, 0);
  // The hoop on its post, in the far corner of the court.
  m.post("alu", [40.9, 0, 1.75], 2.5, 0.045, 0.04, 10);
  m.box("trim", [40.72, 2.05, 1.78], [0.05, 0.72, 0.98], 0.25);
  const rim = new THREE.TorusGeometry(0.2, 0.014, 8, 24);
  rim.rotateX(Math.PI / 2);
  rim.translate(40.44, 2.2, 1.85);
  m.add("coral", rim);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    m.bar(
      "trim",
      [40.44 + Math.cos(a) * 0.2, 2.2, 1.85 + Math.sin(a) * 0.2],
      [40.44 + Math.cos(a + 0.5) * 0.12, 1.86, 1.85 + Math.sin(a + 0.5) * 0.12],
      0.005,
      3,
    );
  }
  // Low walls of the court, open towards the street.
  for (const [z, w] of [
    [2.1, 1.8],
    [8.7, 1.8],
  ]) {
    m.box("wall_pale", [36.5, -0.6, z], [0.2, 1.25, w]);
    m.box("trim", [36.5, 0.65, z], [0.28, 0.05, w + 0.08]);
  }
  return m;
}

/** A street lamp: post, arm and head over the roadway (`side` −1 north, 1 south). */
function streetLamp(m: Masonry, x: number, side: number): void {
  const z = streetAt(x) + side * (STREET_HALF + 0.35);
  const y = levelAt(x) - 0.1;
  m.post("alu", [x, y, z], 4.5, 0.065, 0.045, 10);
  m.bar("alu", [x, y + 4.45, z], [x, y + 4.62, z - side * 1.05], 0.035);
  m.box("alu", [x, y + 4.58, z - side * 1.2], [0.2, 0.07, 0.5], 0, 0);
  const g = new THREE.PlaneGeometry(0.15, 0.42);
  g.rotateX(Math.PI / 2);
  g.translate(x, y + 4.572, z - side * 1.2);
  m.add("bulb:town", g, 0);
}

/**
 * Builds the quarter: the old tree and the garden, Man Yaya's terrace, the street and the three
 * houses it passes, the sky and the relief. Everything is named by paint and by the lamp that lights it.
 */
export function createQuarter(
  assets: NwelAssets,
  wash: Wash,
  ramp: THREE.Texture,
  pixelRatio: number,
  rnd: Random,
): Quarter {
  const { tex } = assets;
  const group = new THREE.Group();
  const paint = (
    color: string,
    map: THREE.Texture | null = null,
    extra: Parameters<typeof washed>[2] = {},
  ): THREE.Material => washed(wash, ramp, { color, map, ...extra });
  const sheet = painted(256, 256, roofSheet(rnd), true);
  const tiles = painted(256, 256, floorTiles(rnd), true);
  const twoSided = { side: THREE.DoubleSide } as const;
  const wallPaint = (color: string): THREE.Material => paint(color, tex.wall, { vary: 1.1 });
  const planks = painted(256, 512, boards(rnd), true);
  const timber = (color: string): THREE.Material =>
    paint(color, planks, { ...twoSided, vary: 0.7 });
  const pierced = painted(128, 128, claustra, true);
  const materials: Record<string, THREE.Material> = {
    wall_cream: wallPaint("#f6e6c4"),
    wall_sand: wallPaint("#e9d3b4"),
    wall_pale: wallPaint("#f3ebde"),
    wall_rose: wallPaint("#efcdb9"),
    boards_apricot: timber("#f2c48e"),
    boards_pink: timber("#ef8f8c"),
    boards_white: timber("#f6f3ea"),
    boards_green: timber("#4f8062"),
    boards_blue: timber("#a9cdd0"),
    wall_blue: wallPaint("#6fa3bd"),
    wall_warm: wallPaint("#f6dfb4"),
    trim: paint("#fbf6ec", tex.wall, { gran: 0.2, vary: 0.5 }),
    alu: paint("#7a8894", null, { gran: 0.12 }),
    steel: paint("#c9cdd0", null, { gran: 0.12 }),
    shutter: paint("#e8efe6", null, { gran: 0.2 }),
    shutter_dark: paint("#a4b2a8", null, { gran: 0.2 }),
    shutter_blue: paint("#7d9cc4", null, { gran: 0.2 }),
    shutter_blue_dark: paint("#5f7da6", null, { gran: 0.2 }),
    shutter_red: paint("#9c3f35", null, { gran: 0.25 }),
    shutter_red_dark: paint("#7a2f28", null, { gran: 0.25 }),
    russet: paint("#7f4632", null, { gran: 0.4 }),
    russet_dark: paint("#643525", null, { gran: 0.4 }),
    lace: paint("#fbf6ec", null, { ...twoSided, gran: 0.15 }),
    pierced: paint("#ece6da", pierced, { ...twoSided, alphaTest: 0.5, gran: 0.3 }),
    pierced_blue: paint("#6fa3bd", pierced, { ...twoSided, alphaTest: 0.5, gran: 0.3 }),
    roof_white: paint("#eef1f0", sheet, twoSided),
    roof_red: paint("#c06a5c", sheet, twoSided),
    roof_grey: paint("#96a6b8", sheet, twoSided),
    tiles: paint("#fffaf2", tiles, { pool: 0, gran: 0.2, vary: 0.8 }),
    oak: paint("#d3a675", null, { gran: 0.4 }),
    awning: paint("#e9ab35", tex.cloth, { ...twoSided, vary: 0.8 }),
    coral: paint("#d9674e"),
    car: paint("#4fa3a8", null, { gran: 0.08, pool: 0.35 }),
    glass: paint("#3d4a5c", null, { gran: 0.1 }),
    tyre: paint("#3a3a42", null, { gran: 0.2 }),
    asphalt: paint("#8b8794", tex.wall, { pool: 0, gran: 0.55, vary: 1.3 }),
    kerb: paint("#d9d0c4", tex.wall, { pool: 0, gran: 0.35, vary: 1 }),
    gutter: paint("#6b6876", tex.wall, { pool: 0, gran: 0.4 }),
    hedge: paint("#ffffff", tex.hedge, { alphaTest: 0.5, ...twoSided, pool: 0 }),
    tufts: paint("#ffffff", tex.tufts, { alphaTest: 0.5, ...twoSided, pool: 0, gran: 0.15 }),
    linen: paint("#ffffff", painted(512, 512, clothTop(rnd), true), { gran: 0.15, vary: 0.4 }),
    linen_side: paint("#ffffff", painted(768, 512, clothSide(rnd), true), {
      ...twoSided,
      gran: 0.15,
      vary: 0.4,
    }),
    gravel: paint("#7d7068", tex.wall, { pool: 0, gran: 0.7, vary: 1 }),
    walnut: paint("#a8703f", null, { gran: 0.45 }),
    sage: paint("#7f9f86", null, { gran: 0.15, pool: 0.3 }),
    stone: paint("#f1e6d6", tex.wall, { gran: 0.3, vary: 0.6 }),
    brass: paint("#d8a548", null, { gran: 0.05 }),
    rattan: paint("#dcae6c", tex.cloth, twoSided),
    leafy: paint("#5f9a5a", null, { gran: 0.3 }),
    orange: paint("#ee8f35", null, { gran: 0.15 }),
    lime: paint("#a8bf4b", null, { gran: 0.15 }),
    wood: paint("#b98457", null, { gran: 0.5 }),
  };

  // Lit things: one flat paint per lamp for its panes and one for its bulbs, set every frame.
  const rooms = {
    pane: painted(512, 384, livingRoom(rnd)),
    kitchen: painted(512, 384, kitchenWall(rnd)),
  };
  interface Lit {
    lamp: Lamp;
    material: THREE.MeshBasicMaterial;
    on: THREE.Color;
    /** Share of the page's light an unlit one shows. */
    off: number;
  }
  const lit = new Map<string, Lit>();
  const litPaint = (name: string): THREE.Material => {
    let entry = lit.get(name);
    if (!entry) {
      const [kind, lamp] = name.split(":") as ["pane" | "kitchen" | "bulb", Lamp];
      entry = {
        lamp,
        material: new THREE.MeshBasicMaterial({
          map: kind === "bulb" ? null : rooms[kind],
          side: THREE.DoubleSide,
        }),
        on: new THREE.Color(kind === "bulb" ? "#ffe2a0" : "#fff3dc"),
        off: kind === "bulb" ? 0.8 : 0.2,
      };
      lit.set(name, entry);
    }
    return entry.material;
  };
  const byName = (name: string): THREE.Material => {
    if (name.includes(":")) return litPaint(name);
    const mat = materials[name];
    if (!mat) throw new Error(`mila-nwel: no paint named "${name}"`);
    return mat;
  };
  const settle = (m: Masonry, level: number): THREE.Group => {
    const place = m.build(byName);
    place.position.y = level;
    group.add(place);
    return place;
  };

  // The tree, as the other tale's file gives it, in this tale's paints.
  const tree = assets.models.tree.scene;
  const treePaints: Record<string, THREE.Material> = {
    bark: paint("#ffffff", tex.bark, { kind: "bark", gran: 0.3, pool: 0.32 }),
    leaves: paint("#ffffff", tex.leaves, {
      alphaTest: 0.5,
      ...twoSided,
      kind: "leaves",
      gran: 0.15,
      pool: 0,
    }),
    gourd: paint("#ffffff", tex.gourd, { kind: "gourds", gran: 0.12, pool: 0.3, scale: 9 }),
  };
  const placeholders = new Set<THREE.Material>();
  tree.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const old = object.material as THREE.Material;
    placeholders.add(old);
    object.material = treePaints[old.name];
    object.frustumCulled = !(object instanceof THREE.SkinnedMesh);
  });
  group.add(tree);
  wash.uRoot.value.set(...TREE);
  const drop = TREE_DATA.gourdStem + TREE_DATA.gourdRadius * 0.94;
  const fruits = TREE_DATA.gourds.map(
    ([x, y, z]) => [x, y - 0.05 - drop, z] as [number, number, number],
  );
  fruits
    .slice(0, MAX_FRUITS)
    .forEach(([x, y, z], i) => wash.uFruits.value[i].set(x, y, z, (i % 4) / 3));
  wash.uFruitCount.value = Math.min(MAX_FRUITS, fruits.length);

  // Ground, street, garden walls.
  const ground = new THREE.Mesh(
    groundGeometry(),
    paint("#ffffff", tex.ground, {
      kind: "ground",
      earth: tex.earth,
      pool: 0,
      gran: 0.25,
      vary: 1,
    }),
  );
  ground.name = "ground";
  group.add(ground);
  const road = new Masonry();
  road.add("kerb", streetBand(-STREET_HALF - 0.55, STREET_HALF + 0.55, 0.018), 0);
  road.add("asphalt", streetBand(-STREET_HALF, STREET_HALF, 0.03), 0);
  road.add("gutter", streetBand(-STREET_HALF, -STREET_HALF + 0.2, 0.036), 0);
  const walls = new Masonry();
  const gateNorth = GATE.z - GATE.width / 2;
  const gateSouth = GATE.z + GATE.width / 2;
  fence(walls, [GATE.x, -10.6], [GATE.x, gateNorth - 0.12], "wall_cream", 0.5, 5);
  fence(walls, [GATE.x, gateSouth + 0.12], [GATE.x, 14.6], "wall_cream", 0.5, 5);
  fence(walls, [-9, -10.6], [GATE.x, -10.6], "wall_cream", 0.7, 0);
  fence(walls, [9.4, -0.95], [15.2, -0.75], "wall_sand", 0.45, 4);
  fence(walls, [23, -0.2], [33.4, 1.6], "wall_pale", 0.4, 5);
  fence(walls, [9.4, 4.4], [24.4, 6.1], "wall_sand", 0.55, 4);
  fence(walls, [32.2, 8.4], [33.6, 14], "wall_pale", 0.5, 4);
  for (const x of [10.6, 23.6, 33]) streetLamp(walls, x, x === 23.6 ? 1 : -1);
  settle(road, 0);
  settle(walls, 0);
  // Clipped hedges behind the walls, the beds, and stepping stones from the gate to the terrace.
  const hedges = new Masonry();
  const hedgeRow = (
    a: readonly [number, number],
    b: readonly [number, number],
    height: number,
  ): void => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.ceil(length / 1.5);
    const g = new THREE.BoxGeometry(length, height, 0.5, count, 1, 1).toNonIndexed();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const along = p.getX(i) + (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : 0);
      const up = n.getY(i) > 0.5 ? p.getZ(i) * 0.5 + 0.3 : (p.getY(i) + height / 2) * 0.55;
      uv.setXY(i, along * 0.2, 0.95 - up);
    }
    g.rotateY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]));
    g.translate((a[0] + b[0]) / 2, height / 2, (a[1] + b[1]) / 2);
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + levelAt(p.getX(i)));
    hedges.add("hedge", g, 0);
  };
  hedgeRow([-9, -10.2], [7.2, -10.2], 1.1);
  hedgeRow([7.2, -10], [7.2, -4.2], 1);
  hedgeRow([9.6, -1.5], [12.2, -1.42], 0.85);
  hedgeRow([24.8, -0.7], [33, 1], 0.95);
  hedgeRow([24.2, 6.7], [14.8, 5.5], 0.95);
  for (const [x, z, w, d, yaw] of BEDS) {
    const y = levelAt(x) - 0.2;
    hedges.box("kerb", [x, y, z], [w, 0.29, d], yaw);
    hedges.box("gravel", [x, y, z], [w - 0.14, 0.3, d - 0.14], yaw);
  }
  for (let k = 0; k < 9; k++) {
    const x = 6.9 - k * 0.72;
    hedges.box(
      "kerb",
      [x, -0.05, 1.58 + 0.05 * Math.sin(k * 2.2)],
      [0.56, 0.062, 0.86],
      0.03 * Math.sin(k * 5),
    );
  }
  settle(hedges, 0);

  // The leaf of the gate, hung on its north post: it opens onto the street.
  const gate = new THREE.Group();
  gate.position.set(GATE.x, 0.06, gateNorth);
  const leaf = new Masonry();
  leaf.box("alu", [0, 0, -0.03], [0.05, GATE.height, 0.05], 0, 0);
  leaf.box("alu", [0, 0, -GATE.width + 0.05], [0.05, GATE.height, 0.05], 0, 0);
  for (let k = 0; k < 9; k++)
    leaf.box("alu", [0, 0.05 + k * 0.122, -GATE.width / 2], [0.03, 0.08, GATE.width - 0.08], 0, 0);
  leaf.box("trim", [0.04, 0.62, -GATE.width + 0.1], [0.05, 0.03, 0.12], 0, 0);
  gate.add(leaf.build(byName));
  group.add(gate);

  // The four houses of the tale, each on its own level.
  settle(houseA(), 0);
  settle(houseC(), levelAt(19));
  settle(houseD(), levelAt(28));
  settle(houseE(), levelAt(40));
  const parked = new Masonry();
  car(parked);
  // On the slope of the street its four wheels stay on the ground.
  const spot = { x: 32.2, z: 4.15, yaw: THREE.MathUtils.degToRad(-14) };
  const slope = (levelAt(spot.x + 1.2) - levelAt(spot.x - 1.2)) / 2.4;
  const standing = settle(parked, (levelAt(spot.x + 1.2) + levelAt(spot.x - 1.2)) / 2 + 0.03);
  standing.position.setX(spot.x).setZ(spot.z);
  standing.rotation.set(0, spot.yaw, Math.atan(slope), "YZX");
  const quarter = new Masonry();
  for (const [x, z, yaw, width, style, wall] of NEIGHBOURS) {
    quarter.from(x, z, yaw, levelAt(x));
    neighbour(quarter, style, width, wall);
  }
  settle(quarter, 0);

  // Table and its cloth, dishes, and the twelve chairs that do not move.
  const table = new Masonry();
  const { x: tx, z: tz, halfX, halfZ, top } = TABLE;
  const floor = heightAt(tx, tz);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      table.box(
        "wood",
        [tx + sx * (halfX - 0.12), 0, tz + sz * (halfZ - 0.09)],
        [0.07, top - floor - 0.03, 0.07],
      );
  table.box("linen", [tx, top - 0.02 - floor, tz], [halfX * 2, 0.022, halfZ * 2], 0, 0.9);
  table.add("linen_side", clothSides(tx, top - floor, tz, halfX, halfZ), 0);
  settle(table, floor);
  const chair = chairGeometry();
  const chairs = new THREE.InstancedMesh(chair, materials.wood, CHAIRS.length);
  chairs.name = "chairs";
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  CHAIRS.forEach((seat, i) => {
    chairs.setMatrixAt(
      i,
      new THREE.Matrix4().compose(
        new THREE.Vector3(seat.x, heightAt(seat.x, seat.z), seat.z),
        spin.setFromAxisAngle(up, seat.yaw),
        new THREE.Vector3(1, 1, 1),
      ),
    );
  });
  chairs.frustumCulled = false;
  group.add(chairs);

  // Garland: a wire, its bulbs, their halos. It lights from the house to the gate.
  const string = garland();
  const wire = new THREE.LineSegments(
    string.wire,
    new THREE.LineBasicMaterial({ color: "#4c4a55", transparent: true, opacity: 0.7 }),
  );
  const bulbGeometry = new THREE.SphereGeometry(0.028, 10, 8);
  const bulbs = new THREE.InstancedMesh(
    bulbGeometry,
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    string.bulbs.length,
  );
  bulbs.frustumCulled = false;
  const order = (i: number): number => i / string.bulbs.length;
  const place = new THREE.Matrix4();
  string.bulbs.forEach((p, i) => {
    bulbs.setMatrixAt(i, place.makeTranslation(...p));
    bulbs.setColorAt(i, new THREE.Color("#ffffff"));
  });
  const garlandLit = { value: 0 };
  const garlandGlow = glowPoints(
    string.bulbs,
    order,
    { uLit: garlandLit, uGold: { value: 1 } },
    170,
    pixelRatio,
  );
  group.add(wire, bulbs, garlandGlow.points);
  const fruitGlow = glowPoints(
    fruits,
    (i) => (i % 4) / 3,
    { uLit: wash.uLit, uGold: wash.uGold },
    330,
    pixelRatio,
  );
  group.add(fruitGlow.points);

  // Sky, stars, moon, relief and its night windows.
  const sky = skyMaterial(tex.sky);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), sky);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  const starRng = createRng(1225);
  const count = 380;
  const starPos = new Float32Array(count * 3);
  const starGroup = new Float32Array(count);
  const starSize = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = starRng() * Math.PI * 2;
    const y = 0.1 + starRng() * 0.88;
    const r = Math.sqrt(1 - y * y);
    starPos.set([Math.cos(a) * r * 300, y * 300, Math.sin(a) * r * 300], i * 3);
    starGroup[i] = starRng() * 0.86;
    starSize[i] = 1.4 + starRng() ** 3 * 3.8;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeometry.setAttribute("aGroup", new THREE.BufferAttribute(starGroup, 1));
  starGeometry.setAttribute("aSize", new THREE.BufferAttribute(starSize, 1));
  const stars = starMaterial(wash);
  stars.uniforms.uPixel.value = pixelRatio;
  const starPoints = new THREE.Points(starGeometry, stars);
  starPoints.renderOrder = -4;
  starPoints.frustumCulled = false;
  const moon = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: painted(256, 256, (g, w) => {
        const glow = g.createRadialGradient(w / 2, w / 2, w * 0.12, w / 2, w / 2, w / 2);
        glow.addColorStop(0, "rgba(230,236,255,.55)");
        glow.addColorStop(1, "rgba(200,214,255,0)");
        g.fillStyle = glow;
        g.fillRect(0, 0, w, w);
        g.fillStyle = "#fdf6de";
        g.beginPath();
        g.arc(w / 2, w / 2, w * 0.15, 0, 7);
        g.fill();
        g.fillStyle = "rgba(176,178,190,.35)";
        for (const [x, y, r] of [
          [0.46, 0.46, 0.035],
          [0.55, 0.5, 0.045],
          [0.49, 0.57, 0.028],
        ]) {
          g.beginPath();
          g.arc(w * x, w * y, w * r, 0, 7);
          g.fill();
        }
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  moon.scale.setScalar(52);
  moon.renderOrder = -3;
  const hills = cardMaterial(wash, tex.hills, [0, 0, 1 / 7, 1]);
  hills.uniforms.uAmbient = { value: new THREE.Color() };
  hills.uniforms.uAirGain.value = 0;
  const hillMesh = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 34, 48, 1, true), hills);
  hillMesh.position.set(14, 9, 0);
  hillMesh.renderOrder = -2;
  const hillLights = new THREE.MeshBasicMaterial({
    map: tex.hillsLights,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  tex.hillsLights.repeat.set(7, -1);
  tex.hillsLights.offset.set(0, 1);
  const lightsMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(149, 149, 34, 48, 1, true),
    hillLights,
  );
  lightsMesh.position.set(14, 9, 0);
  lightsMesh.renderOrder = -1;
  group.add(dome, starPoints, moon, hillMesh, lightsMesh);

  // Painted cut-outs, standing on the slope and turned to the lens.
  const card = new THREE.PlaneGeometry(1, 1);
  card.translate(0, 0.5, 0);
  const billboards: THREE.Mesh[] = [];
  const cells = new Map<string, THREE.ShaderMaterial>();
  const cell = (atlas: "garden" | "foreground", cx: number, cy: number): THREE.ShaderMaterial => {
    const key = `${atlas}:${cx}:${cy}`;
    let mat = cells.get(key);
    if (!mat) {
      const at: Cell = atlas === "garden" ? [cx, cy, 4, 2] : [cx, cy, 2, 2];
      mat = cardMaterial(wash, tex[atlas], at, "#ffffff", atlas === "garden" ? 0.03 : 0.02);
      cells.set(key, mat);
    }
    return mat;
  };
  const standCard = (
    atlas: "garden" | "foreground",
    cx: number,
    cy: number,
    at: readonly [number, number, number],
    height: number,
    flip: boolean,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(card, cell(atlas, cx, cy));
    mesh.position.set(...at);
    mesh.scale.set(flip ? -height : height, height, 1);
    billboards.push(mesh);
    group.add(mesh);
    return mesh;
  };
  PLANTS.forEach(([cx, cy, x, z, h], i) =>
    standCard("garden", cx, cy, [x, heightAt(x, z) - 0.02, z], h, i % 3 === 1),
  );
  const ring = createRng(2412);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + ring() * 0.14;
    const r = 1.05 + ring() * 0.45;
    const x = 17 + Math.sin(a) * 34 * r;
    const z = 1 - Math.cos(a) * 20 * r;
    const palm = ring() < 0.36;
    const height = palm ? 6.6 + ring() * 2.6 : 4.8 + ring() * 2.2;
    standCard(
      "garden",
      palm ? 3 : 1,
      palm ? 0 : 1,
      [x, levelAt(x) - 0.05, z],
      height,
      ring() < 0.5,
    );
  }
  // Tufts along the edges of the lawn: crossed cards in one mesh.
  const tufts = new Masonry();
  const grass = createRng(77);
  for (let i = 0; i < 260; i++) {
    const x = -9 + grass() * 16;
    const z = -9.5 + grass() * 23;
    // Only in the beds and at the foot of the tree: the lawn is mown.
    const bedded = BEDS.some(
      ([bx, bz, w, d]) => Math.abs(x - bx) < w / 2 && Math.abs(z - bz) < d / 2,
    );
    const root = Math.hypot(x - TREE[0], z - TREE[2]);
    if (!bedded && (root < 0.9 || root > 1.7)) continue;
    const pad = PADS.A;
    if (x > pad.x0 - 6 && x < pad.x1 + 0.15 && z > pad.z0 - 0.1 && z < pad.z1 + 0.8) continue;
    if (Math.abs(z - 1.5) < 0.9 && x > -1) continue;
    const kind = Math.floor(grass() * 4);
    const h = [0.16, 0.26, 0.24, 0.24][kind] * (0.8 + grass() * 0.6);
    for (const turn of [0, Math.PI / 2]) {
      const g = new THREE.PlaneGeometry(h * 1.3, h);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + kind) / 4, 1 - uv.getY(k));
      g.rotateY(turn + i);
      g.translate(x, h / 2 - 0.01, z);
      // Lit like the ground they stand on.
      const n = g.attributes.normal;
      for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
      tufts.add("tufts", g, 0);
    }
  }
  settle(tufts, 0);

  const foregrounds = new Map<string, THREE.Mesh[]>();
  for (const [id, page] of Object.entries(STAGING))
    for (const mode of ["wide", "tall"] as const) {
      const shot = page[mode];
      foregrounds.set(
        `${id}:${mode}`,
        shot.foreground.map((f: Foreground) => {
          const [x, z] = foregroundFoot(shot, f);
          const mesh = standCard(
            "foreground",
            f.cell[0],
            f.cell[1],
            [x, f.foot, z],
            f.height,
            f.flip === true,
          );
          mesh.renderOrder = 3;
          mesh.visible = false;
          return mesh;
        }),
      );
    }
  let shown: THREE.Mesh[] = [];
  let strung = -1;
  const off = new THREE.Color();
  const bulbOn = new THREE.Color("#ffe6a6");

  return {
    group,
    sky,
    stars,
    moon,
    hills,
    hillLights,
    halos: fruitGlow.material,
    garlandHalos: garlandGlow.material,
    gate,
    light(levels, ambient) {
      for (const entry of lit.values()) {
        off.copy(ambient).multiplyScalar(entry.off);
        entry.material.color.copy(off).lerp(entry.on, levels[entry.lamp]);
      }
      garlandLit.value = levels.garland;
      const now = levels.garland + ambient.r * 10;
      if (now === strung) return;
      strung = now;
      off.copy(ambient).multiplyScalar(0.55);
      const color = new THREE.Color();
      for (let i = 0; i < string.bulbs.length; i++) {
        const k = THREE.MathUtils.smoothstep(
          levels.garland,
          order(i) * 0.72,
          order(i) * 0.72 + 0.28,
        );
        bulbs.setColorAt(i, color.copy(off).lerp(bulbOn, levels.garland > 0 ? k : 0));
      }
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    },
    frame(camera, pageId, tall) {
      const next = foregrounds.get(`${pageId}:${tall ? "tall" : "wide"}`) ?? [];
      if (next !== shown) {
        for (const mesh of shown) mesh.visible = false;
        for (const mesh of next) mesh.visible = true;
        shown = next;
      }
      const { x, z } = camera.position;
      for (const mesh of billboards)
        mesh.rotation.y = Math.atan2(x - mesh.position.x, z - mesh.position.z);
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
      });
      chairs.dispose();
      bulbs.dispose();
      placeholders.forEach((m) => m.dispose());
    },
  };
}
