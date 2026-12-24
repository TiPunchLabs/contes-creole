import * as THREE from "three";
import { makeHand, skinnedLimb, taper, type Arm, type Leg } from "@shared/mila/figure";
import { fbm } from "@shared/mila/noise";
import { createAdultHead, headSurface, type HeadShape } from "@shared/garden/adult-head";
import type { FaceRig } from "@shared/garden/face";
import { ringSurface, shoeSole, shoeUpper, skinArm, type Last } from "@shared/garden/joints";
import { createGarmentShadow, createSkirt, washed, type Wash } from "@shared/garden/paint";
import type { Dims, Figure, Step, Supple } from "@shared/garden/puppet";
import { GARMENT_BODY } from "./garments";
import { fuse, fuseTinted } from "./masonry";

const V3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const { clamp, smoothstep } = THREE.MathUtils;

/** A cut of clothes: height, half width, depth in front and behind (adult measures, hem last). */
type Cut = readonly (readonly [number, number, number, number])[];

/** A loose dress that falls from the shoulders to the calf. */
const DRESS: Cut = [
  [1.318, 0.058, 0.052, 0.054],
  [1.3, 0.092, 0.058, 0.062],
  [1.28, 0.134, 0.07, 0.072],
  [1.25, 0.168, 0.088, 0.084],
  [1.18, 0.17, 0.115, 0.092],
  [1.1, 0.162, 0.132, 0.095],
  [0.98, 0.162, 0.128, 0.1],
  [0.86, 0.178, 0.136, 0.122],
  [0.7, 0.198, 0.15, 0.146],
  [0.52, 0.222, 0.172, 0.17],
  [0.4, 0.24, 0.19, 0.188],
];

/** A blouse over a long skirt that opens down to the ankles. */
const LONG: Cut = [
  ...DRESS.slice(0, 6),
  [0.98, 0.158, 0.126, 0.102],
  [0.87, 0.172, 0.134, 0.122],
  [0.84, 0.166, 0.126, 0.118],
  [0.7, 0.184, 0.14, 0.138],
  [0.5, 0.208, 0.162, 0.162],
  [0.26, 0.24, 0.192, 0.19],
];

/** A blouse tucked in a straight skirt that stops under the knee. */
const STRAIGHT: Cut = [
  ...DRESS.slice(0, 5),
  [1.1, 0.158, 0.13, 0.094],
  [0.98, 0.15, 0.118, 0.096],
  [0.93, 0.15, 0.116, 0.1],
  [0.82, 0.172, 0.126, 0.126],
  [0.66, 0.184, 0.138, 0.138],
  [0.43, 0.192, 0.15, 0.15],
];

/** A top tucked in a full skirt that swings at the knee. */
const FLARED: Cut = [
  ...DRESS.slice(0, 5),
  [1.1, 0.156, 0.126, 0.094],
  [0.98, 0.146, 0.114, 0.096],
  [0.94, 0.146, 0.114, 0.098],
  [0.82, 0.182, 0.142, 0.136],
  [0.62, 0.222, 0.178, 0.174],
  [0.43, 0.25, 0.202, 0.2],
];

/** A short-sleeved shirt worn over the trousers. */
const SHIRT: Cut = [
  [1.318, 0.06, 0.054, 0.056],
  [1.3, 0.096, 0.06, 0.064],
  [1.28, 0.142, 0.072, 0.074],
  [1.25, 0.18, 0.09, 0.086],
  [1.18, 0.182, 0.114, 0.096],
  [1.08, 0.172, 0.122, 0.096],
  [0.95, 0.164, 0.122, 0.1],
  [0.82, 0.168, 0.122, 0.112],
  [0.7, 0.176, 0.128, 0.122],
];

/** A short top over high trousers. */
const SHORT: Cut = [
  ...SHIRT.slice(0, 5),
  [1.08, 0.166, 0.122, 0.096],
  [0.95, 0.158, 0.12, 0.1],
  [0.83, 0.168, 0.126, 0.112],
];

const CUTS = {
  dress: DRESS,
  long: LONG,
  straight: STRAIGHT,
  flared: FLARED,
  shirt: SHIRT,
  short: SHORT,
};

/** What the upper body wears. */
export interface Garment {
  color: string;
  /** A print repeated all over the cloth. */
  map?: THREE.Texture;
  /** A picture of the whole garment laid flat, sleeves included (`garment` in canvases.ts). */
  art?: THREE.Texture;
  cut?: keyof typeof CUTS;
}

export type ShoeCut = "plain" | "trainer" | "high" | "sandal" | "strap";

/** What a person of the quarter looks like. */
export interface Look {
  /** Hands held open instead of closed round something. */
  openHands?: boolean;
  /** Size against the adult measures (1 is 1.60 m tall). */
  size: number;
  /** Size of the head against the body's: over 1 for a child. */
  head: number;
  shape: HeadShape;
  skin: string;
  /** Width of the body and its clothes. */
  girth?: number;
  dress?: Garment;
  shirt?: Garment;
  /** Colour of the trousers, or of shorts stopping over the knee. */
  trousers?: string;
  shorts?: string;
  /** Cloth of the trousers' legs, drawn half way round from their outer side, when it is not plain. */
  legs?: THREE.Texture;
  /** Sleeves of the shirt: short unless said; long ones end on a cuff of the given colour. */
  sleeves?: "none" | { cloth: string; cuff: string };
  /** Colour of a small bag at the left hip (its strap is drawn on the garment). */
  bag?: string;
  shoes: string;
  /** Cut of the shoes: plain low ones, trainers, high-tops, sandals, or a strap over the instep. */
  cut?: ShoeCut;
  hair: THREE.Material;
  brow?: string;
  step: Step;
  /** How the back bends (heights in adult measures). */
  supple: Supple;
  /** How far the arms swing with the walk (metres of an adult); 0.15 by default. */
  swing?: number;
  /** What the head wears besides the hair of its shape (head space, metres of an adult head). */
  wear?(
    head: THREE.Group,
    paints: { skin: THREE.Material; flat(color: string): THREE.Material },
  ): void;
}

export interface Person extends Figure {
  face: FaceRig;
  dims: Dims;
  /** Opens the mouth to sing or speak (0..1). */
  sing(amount: number): void;
  /** Index fingers held out: right hand, left hand (anatomical). */
  point: { right: THREE.Object3D; left: THREE.Object3D };
}

/** A cut at a height: half width, front and back, eased between its measures. */
function cutAt(cut: Cut, y: number): [number, number, number] {
  let i = 0;
  while (i < cut.length - 2 && y < cut[i + 1][0]) i++;
  const [a, b] = [cut[i], cut[i + 1]];
  const u = clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
  // Rounded at the shoulders, straight in the fall of the cloth.
  const k = i < 4 ? Math.sin((u * Math.PI) / 2) ** 1.2 : u;
  return [1, 2, 3].map((n) => a[n] + (b[n] - a[n]) * k) as [number, number, number];
}

/**
 * The surface of a cut, with folds that open towards the hem. `flat` lays one picture round the whole
 * garment (its front at three quarters of the width) instead of repeating the cloth.
 */
function clothes(
  cut: Cut,
  size: number,
  girth: number,
  folds: number,
  flat: boolean,
): THREE.BufferGeometry {
  const top = cut[0][0];
  const hem = cut[cut.length - 1][0];
  const rows = 28;
  const across = 45;
  const g = ringSurface(
    Array.from({ length: rows + 1 }, (_, i) => {
      const y = top + ((hem - top) * i) / rows;
      const [wide, front, back] = cutAt(cut, y);
      const low = clamp((0.95 - y) / (0.95 - hem), 0, 1) * folds;
      const full = 1 + (girth - 1) * smoothstep(top - y, 0.02, 0.12);
      return Array.from({ length: across }, (_, j) => {
        const a = (j / (across - 1)) * Math.PI * 2;
        const fold =
          (1 +
            low *
              (0.03 * Math.sin(a * 7 + 0.6 + 0.5 * Math.sin(a * 2)) +
                0.015 * Math.sin(a * 12 + 1.9))) *
          full;
        const z = Math.sin(a);
        // A small open point at the neck.
        const neck =
          z > 0
            ? 0.045 *
              clamp((y - 1.22) / 0.098, 0, 1) *
              Math.exp(-(((Math.cos(a) * wide) / 0.03) ** 2))
            : 0;
        return V3(
          Math.cos(a) * wide * fold,
          y - neck,
          z * (z > 0 ? front : back) * fold,
        ).multiplyScalar(size);
      });
    }),
  );
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const aHem = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const round = (i % across) / (across - 1);
    const y = p.getY(i) / size;
    uv.set(
      flat
        ? [1 - round, (GARMENT_BODY * clamp(y - hem, 0, top - hem)) / (top - hem)]
        : [round * 3, p.getY(i) * 2.6],
      i * 2,
    );
    aHem[i] = clamp((0.86 - p.getY(i) / size) / (0.86 - hem), 0, 1);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aHem", new THREE.BufferAttribute(aHem, 1));
  return g;
}

/** Trousers above the legs: hips and seat, from under the shirt. */
function hipsGeometry(size: number, girth: number): THREE.BufferGeometry {
  return ringSurface(
    [
      [0.86, 0.13, 0.095],
      [0.78, 0.136, 0.098],
      [0.72, 0.14, 0.098],
      [0.68, 0.142, 0.096],
      [0.655, 0.1, 0.066],
      [0.645, 0.01, 0.01],
    ].map(([y, wide, deep]) =>
      Array.from({ length: 33 }, (_, j) => {
        const a = (j / 32) * Math.PI * 2;
        return V3(Math.cos(a) * wide * girth, y, Math.sin(a) * deep * girth).multiplyScalar(size);
      }),
    ),
  );
}

/** A short sleeve along the upper arm (bone space). */
function sleeve(size: number, wide: number, flat: boolean): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(
    [
      [0.001, -0.042],
      [0.02, -0.039],
      [0.037, -0.028],
      [0.049, -0.008],
      [0.055, 0.035],
      [0.057, 0.09],
      [0.062, 0.145],
      [0.058, 0.147],
      [0.05, 0.12],
    ].map(([r, y]) => new THREE.Vector2(r * wide * size, y * size)),
    22,
  );
  if (flat) {
    const { uv } = g.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setY(i, GARMENT_BODY + 0.02 + (0.96 - GARMENT_BODY) * uv.getY(i));
  }
  // Not on the trunk: the sleeve goes with the arm, whatever the back does.
  g.setAttribute(
    "aHem",
    new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(-1), 1),
  );
  return g;
}

/**
 * A covering modelled on a head (beard, headscarf): `cover` says where it is (0..1) for a direction
 * of the head, `full` how thick; elsewhere it stays under the skin.
 */
export function shell(
  shape: HeadShape,
  cover: (v: THREE.Vector3, angle: number) => number,
  full: (v: THREE.Vector3) => number,
  detail = 0.6,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, Math.round(110 * detail), Math.round(84 * detail));
  const p = g.attributes.position;
  const v = V3();
  const q = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = cover(v, Math.abs(Math.atan2(v.x, v.z)));
    headSurface(shape, v, q).addScaledVector(v, -0.007 + k * (0.007 + full(v)));
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A tuft of the curly mass of a puff or a bun. */
export function puff(radius: number, squash = 1): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(radius, 26, 20);
  const p = g.attributes.position;
  const v = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + (fbm(v.x * 38 + 5, v.y * 38 + v.z * 31, 2) - 0.5) * 0.22;
    p.setXYZ(i, v.x * k, v.y * k * squash, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Lets a face open its mouth: the lips part over a dark hollow that sits between them. */
export function rigVoice(face: FaceRig, dark: THREE.Material): (amount: number) => void {
  const [upper, lower] = face.lips;
  const half = upper.half * upper.mesh.scale.x;
  const rest = [upper.mesh.position.y, lower.mesh.position.y];
  const hollow = new THREE.Mesh(new THREE.SphereGeometry(half * 0.8, 16, 12), dark);
  hollow.position.copy(upper.mesh.position).lerp(lower.mesh.position, 0.5);
  hollow.scale.set(1, 0.1, 0.42);
  hollow.visible = false;
  upper.mesh.parent?.add(hollow);
  const middle = hollow.position.y;
  const depth = lower.mesh.position.z;
  return (amount) => {
    const k = clamp(amount, 0, 1);
    hollow.visible = k > 0.04;
    hollow.scale.y = 0.1 + 0.62 * k;
    hollow.position.y = middle - half * 0.2 * k;
    upper.mesh.position.y = rest[0] + half * 0.16 * k;
    lower.mesh.position.y = rest[1] - half * 0.5 * k;
    // The jaw drops on its hinge: the lower lip goes back as it goes down.
    lower.mesh.position.z = depth - half * 0.2 * k;
  };
}

/** An index finger held out over the curled ones of a hand (hand space), hidden until it points. */
export function addIndex(hand: THREE.Object3D, skin: THREE.Material): THREE.Object3D {
  const finger = taper(
    [V3(0.0135, 0.014, 0.004), V3(0.0135, 0.04, 0.004), V3(0.012, 0.064, 0.002)],
    [0.0074, 0.0068, 0.0056],
    skin,
    8,
    8,
  );
  finger.visible = false;
  hand.add(finger);
  return finger;
}

/** Four straight fingers and a thumb held apart, laid over the curled ones: a hand that drums. */
function openFingers(hand: THREE.Object3D, skin: THREE.Material): void {
  const open = new THREE.Group();
  for (let k = 0; k < 4; k++) {
    const x = -0.0165 + k * 0.011;
    const long = [0.052, 0.06, 0.058, 0.046][k];
    open.add(
      taper(
        [
          V3(x, 0.012, 0.002),
          V3(x * 1.15, 0.018 + long * 0.5, 0),
          V3(x * 1.35, 0.018 + long, 0.003),
        ],
        [0.0078, 0.0072, 0.0058],
        skin,
        8,
        8,
      ),
    );
  }
  open.add(
    taper(
      [V3(0.018, -0.008, 0.002), V3(0.034, 0.008, 0.004), V3(0.043, 0.026, 0.006)],
      [0.0088, 0.0078, 0.0062],
      skin,
      8,
      8,
    ),
  );
  fuse(open);
  hand.add(open);
}

/** Arms from the shoulder to the wrist, adult measures. */
const ARM = [0.043, 0.043, 0.039, 0.034, 0.0315, 0.032, 0.028, 0.022];
const SHOE: Last = {
  back: 0.0505,
  front: 0.1345,
  half: 0.039,
  ground: -0.048,
  sole: 0.012,
  heel: 0.056,
  instep: 0.05,
};

/** One shoe from the ankle. Every cut keeps the same sole on the ground, only what is over it changes. */
function shoe(
  cut: ShoeCut,
  last: Last,
  colors: Record<"leather" | "sole" | "skin" | "white", string>,
  paint: THREE.Material,
): THREE.Mesh {
  const paints = {
    leather: new THREE.MeshBasicMaterial({ color: colors.leather }),
    sole: new THREE.MeshBasicMaterial({ color: colors.sole }),
    skin: new THREE.MeshBasicMaterial({ color: colors.skin }),
    white: new THREE.MeshBasicMaterial({ color: colors.white }),
  };
  const out = new THREE.Group();
  const add = (g: THREE.BufferGeometry, paint: THREE.Material): void => {
    out.add(new THREE.Mesh(g, paint));
  };
  const sporty = cut === "trainer" || cut === "high";
  const thick = sporty ? 2.1 : cut === "sandal" ? 1.3 : 1;
  const under = { ...last, sole: last.sole * thick, half: last.half * (sporty ? 1.06 : 1) };
  add(shoeSole(under), sporty ? paints.white : paints.sole);
  const top = last.ground + under.sole;
  /** A band over the foot at `z`, `high` above the sole. */
  const band = (
    z: number,
    wide: number,
    high: number,
    paint: THREE.Material,
    thickness: number,
  ) => {
    const curve = new THREE.CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI;
        return V3(Math.cos(a) * wide, top - 0.004 + Math.sin(a) ** 0.8 * high, z);
      }),
    );
    add(new THREE.TubeGeometry(curve, 14, thickness, 6), paint);
  };
  const { half, front, instep } = last;
  if (cut === "sandal") {
    add(
      shoeUpper({ ...last, half: half * 0.86, heel: last.heel * 0.95, instep: instep * 0.8 }),
      paints.skin,
    );
    band(front * 0.52, half * 0.95, instep * 0.72, paints.leather, half * 0.13);
    band(front * 0.3, half * 0.9, instep * 0.95, paints.leather, half * 0.13);
    return fuseTinted(out, paint);
  }
  const high = cut === "high";
  add(
    shoeUpper({
      ...last,
      heel: last.heel * (high ? 1.75 : sporty ? 1.12 : cut === "strap" ? 0.8 : 1),
      instep: instep * (high ? 1.5 : sporty ? 1.2 : cut === "strap" ? 0.72 : 1),
    }),
    paints.leather,
  );
  if (cut === "strap") band(front * 0.24, half * 0.92, instep * 1.05, paints.leather, half * 0.12);
  if (sporty) {
    // Laces, and a white toe.
    for (const k of high ? [0.2, 0.32, 0.44, 0.56] : [0.3, 0.43, 0.56])
      band(
        front * k,
        half * 0.62,
        instep * ((high ? 1.72 : 1.32) - k * (high ? 1.25 : 0.75)),
        paints.white,
        half * 0.06,
      );
    const toe = new THREE.SphereGeometry(half * 0.82, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    toe.scale(1, 0.62, 0.6);
    toe.translate(0, top - 0.003, front * 0.78);
    add(toe, paints.white);
  }
  return fuseTinted(out, paint);
}

const SHOULDER = { x: 0.155, y: 1.206 } as const;
const HIP = 0.75;
const PIVOT = 0.88;

/**
 * Builds a person of the quarter on the plan of the garden's figures (skinned limbs, the same hands
 * and arm IK), from one set of adult measures and a look: every one has their own build, face, hair
 * and clothes. Still parts are fused by paint, so a group costs little to draw.
 */
export function createPerson(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  look: Look,
): Person {
  const s = look.size;
  const girth = look.girth ?? 1;
  const cut = CUTS[(look.dress ?? look.shirt)?.cut ?? (look.dress ? "dress" : "shirt")];
  const g = new THREE.Group();
  const pose = new THREE.Group();
  pose.position.y = PIVOT * s;
  g.add(pose);
  const inner = new THREE.Group();
  inner.position.y = -PIVOT * s;
  pose.add(inner);
  const body = new THREE.Group();
  inner.add(body);
  // Above the waist: arms, neck and head go with the bend of the back.
  const chest = new THREE.Group();
  body.add(chest);
  const flat = (color: string, gran = 0.25, brush = 0.7): THREE.MeshToonMaterial =>
    washed(wash, ramp, {
      color,
      gran,
      pool: 0.25,
      scale: 8,
      brush,
      vary: 0.15,
      ragged: brush < 0.5 ? 0.12 : 0.5,
      rim: 0.35,
    });
  const fine = (color: string): THREE.MeshToonMaterial => flat(color, 0, 0.12);
  const skin = flat(look.skin);
  const palm = flat(
    `#${new THREE.Color(look.skin).lerp(new THREE.Color("#c98d6c"), 0.22).getHexString()}`,
  );
  const skirt = createSkirt(look.dress ? 0.05 * s : 0);
  const worn: Garment = look.dress ?? look.shirt ?? { color: "#dddddd" };
  const laid = worn.art !== undefined;
  const fabric = washed(wash, ramp, {
    color: worn.color,
    map: worn.art ?? worn.map ?? cloth,
    side: THREE.DoubleSide,
    gran: 0.35,
    rim: 0.25,
    pool: 0.22,
    scale: 6,
    kind: "dress",
    skirt,
  });
  const garment = new THREE.Mesh(clothes(cut, s, girth, look.dress ? 1 : 0.25, laid), fabric);
  garment.customDepthMaterial = createGarmentShadow(skirt);
  body.add(garment);
  const pants = look.trousers ?? look.shorts;
  const denim = pants ? flat(pants, 0.4) : null;
  if (denim) {
    denim.side = THREE.DoubleSide;
    inner.add(new THREE.Mesh(hipsGeometry(s, girth), denim));
  }

  const pictured = (map: THREE.Texture | undefined): THREE.MeshToonMaterial | null =>
    map
      ? washed(wash, ramp, {
          map,
          side: THREE.DoubleSide,
          gran: 0.35,
          pool: 0.2,
          scale: 8,
          rim: 0.3,
        })
      : null;
  const striped = pictured(look.legs);
  const footwear = washed(wash, ramp, {
    vertexColors: true,
    color: "#ffffff",
    gran: 0.25,
    pool: 0.25,
    scale: 8,
    brush: 0.55,
    vary: 0.15,
    ragged: 0.5,
    rim: 0.35,
  });
  const colors = { leather: look.shoes, sole: "#6d5644", skin: look.skin, white: "#f6f2e8" };
  const last = Object.fromEntries(
    Object.entries(SHOE).map(([k, v]) => [k, v * s]),
  ) as unknown as Last;
  const legs: Leg[] = [-1, 1].map((sx) => {
    const long = look.trousers !== undefined;
    const radii = long
      ? [0.068, 0.075, 0.074, 0.068, 0.064, 0.061, 0.058, 0.056, 0.057]
      : [0.066, 0.06, 0.052, 0.045, 0.043, 0.046, 0.039, 0.03, 0.027];
    const limb = skinnedLimb(long && denim ? (striped ?? denim) : skin, {
      lens: [0.36 * s, 0.335 * s],
      axis: -1,
      radii: radii.map((r) => r * s),
    });
    if (striped) {
      const { position } = limb.mesh.geometry.attributes;
      const uv = new Float32Array(position.count * 2);
      for (let i = 0; i < position.count; i++) {
        const round = Math.abs(Math.atan2(position.getZ(i), position.getX(i) * sx)) / Math.PI;
        uv.set([round, 1 + position.getY(i) / (0.7 * s)], i * 2);
      }
      limb.mesh.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    }
    limb.mesh.position.set(sx * 0.08 * s, HIP * s, 0);
    inner.add(limb.mesh);
    const [hip, knee, ankle] = limb.bones;
    if (look.shorts && denim) {
      const leg = new THREE.CylinderGeometry(0.069 * s, 0.084 * s, 0.3 * s, 20, 4, true);
      leg.scale(0.9, 1, 1);
      leg.translate(0, -0.13 * s, 0);
      hip.add(new THREE.Mesh(leg, denim));
    }
    ankle.add(shoe(look.cut ?? "plain", last, colors, footwear));
    return { hip, knee, ankle, sx, prevC: 0 };
  });
  const neck = new THREE.Group();
  neck.add(
    taper(
      [V3(0, 1.255 * s, -0.01 * s), V3(0, 1.318 * s, 0), V3(0, 1.39 * s, 0.012 * s)],
      [0.064 * s, 0.047 * s, 0.046 * s],
      skin,
      8,
      14,
    ),
  );
  fuse(neck);
  chest.add(neck);
  const full = typeof look.sleeves === "object" ? look.sleeves : null;
  const armRadii = ARM.map((r) => r * s * (full ? 1.26 : 1));
  const linen = full ? flat(full.cloth) : null;
  const cuffs = full ? flat(full.cuff) : null;
  if (look.bag) {
    const bag = new THREE.SphereGeometry(0.075 * s, 18, 12);
    bag.scale(1, 0.82, 0.36);
    const pouch = new THREE.Mesh(bag, flat(look.bag));
    pouch.position.set(0.105 * s, 0.8 * s, 0.14 * s * girth);
    pouch.rotation.y = 0.5;
    body.add(pouch);
  }
  const fingers: THREE.Object3D[] = [];
  const arms: Arm[] = [-1, 1].map((sd) => {
    const L1 = 0.255 * s;
    const L2 = 0.225 * s;
    const x = SHOULDER.x * s * (1 + (girth - 1) * 0.6);
    const limb = skinnedLimb(linen ?? skin, { lens: [L1, L2], axis: 1, radii: armRadii });
    limb.mesh.position.set(sd * x, SHOULDER.y * s, 0);
    chest.add(limb.mesh);
    if (!look.sleeves)
      limb.bones[0].add(new THREE.Mesh(sleeve(s, look.dress ? 1 : 1.08, laid), fabric));
    if (cuffs) {
      const wrist = armRadii[armRadii.length - 1];
      const cuff = new THREE.CylinderGeometry(wrist * 1.12, wrist * 1.2, 0.045 * s, 18, 1, true);
      cuff.translate(0, L2 * 0.86, 0);
      limb.bones[1].add(new THREE.Mesh(cuff, cuffs));
    }
    const hand = makeHand(skin, palm);
    fuse(hand);
    if (look.openHands) openFingers(hand, skin);
    fingers.push(addIndex(hand, skin));
    hand.scale.setScalar(1.14 * Math.max(0.82, s));
    chest.add(hand);
    const arm: Arm = {
      sd,
      L1,
      L2,
      sh: limb.bones[0],
      el: limb.bones[1],
      hand,
      S: V3(sd * x, SHOULDER.y * s, 0),
    };
    skinArm(arm, armRadii);
    return arm;
  });

  const built = createAdultHead(
    {
      skin: washed(wash, ramp, {
        vertexColors: true,
        gran: 0.16,
        pool: 0.22,
        scale: 9,
        brush: 0.2,
        rim: 0.35,
        ragged: 0.12,
      }),
      ear: flat(look.skin, 0.18, 0.2),
      shade: fine(`#${new THREE.Color(look.skin).multiplyScalar(0.62).getHexString()}`),
      hair: look.hair,
      lash: fine("#22130d"),
      lid: fine("#4a2819"),
      white: fine("#efe7db"),
      iris: fine("#3b1d10"),
      pupil: fine("#080403"),
      shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
      brow: fine(look.brow ?? "#241610"),
      lipUpper: fine("#6b352b"),
      lipLower: fine("#8a4a3b"),
      gold: fine("#e9b949"),
    },
    look.skin,
    look.shape,
  );
  look.wear?.(built.head, { skin, flat: (color) => flat(color) });
  const moving = new Set<THREE.Object3D>([
    ...built.face.lips.map((l) => l.mesh),
    ...built.face.brows.map((b) => b.part),
    ...built.face.eyes.flatMap((e) => [e.open, ...(e.closed ? [e.closed] : [])]),
  ]);
  for (const eye of built.face.eyes) {
    const gaze = new Set(eye.gaze.map((p) => p.part));
    fuse(eye.open, (o) => gaze.has(o));
  }
  fuse(built.head, (o) => moving.has(o));
  const sing = rigVoice(built.face, fine("#3a1410"));
  const head = new THREE.Group();
  const reach = s * look.head;
  // The chin stays at its place over the neck, however large the head.
  head.position.set(0, 1.337 * s + 0.111 * reach, 0.02 * s);
  built.head.scale.setScalar(reach);
  head.add(built.head);
  chest.add(head);

  const scaled = (v: readonly [number, number, number]): [number, number, number] => [
    v[0] * s,
    v[1] * s,
    v[2] * s,
  ];
  const { step, supple } = look;
  const dims: Dims = {
    thigh: 0.36 * s,
    shin: 0.335 * s,
    pivot: PIVOT * s,
    hip: HIP * s,
    stride: 0.54 * s,
    restHand: scaled([0.225 * (1 + (girth - 1) * 0.8), 0.775, 0.045]),
    clasp: scaled([0.03, 0.935, 0.2]),
    swing: (look.swing ?? 0.15) * s,
    step: { ...step, ball: 0.13 * s, heel: 0.055 * s },
    supple: { ...supple, low: supple.low * s, high: supple.high * s, back: supple.back * s },
    sole: { front: 0.135 * s, back: 0.05 * s, half: 0.042 * s },
    arm: armRadii,
    radius(y, x, z) {
      const h = y / s;
      if (h > 1.03 || h < cut[cut.length - 1][0]) return 0;
      const [wide, front, back] = cutAt(cut, h);
      const r = Math.hypot(x, z) || 1;
      return (1.03 * s * girth) / Math.hypot(x / r / wide, z / r / (z > 0 ? front : back));
    },
  };
  return {
    g,
    pose,
    inner,
    body,
    chest,
    head,
    legs,
    arms,
    skirt,
    face: built.face,
    dims,
    sing,
    point: { right: fingers[0], left: fingers[1] },
  };
}
