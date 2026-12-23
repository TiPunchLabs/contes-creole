import * as THREE from "three";
import { buildMilaFigure, dressRadius, MILA_SKIN, type MilaFigure } from "@shared/mila/figure";
import { paintDress, paintHair, paintMadras, type Rand } from "@shared/mila/textures";
import { rigBrow, rigEye, rigLip, type FaceRig } from "./face";
import { ringSurface, shoeSole, shoeUpper, skinArm, type Last } from "./joints";
import { createSkirt, washed, type Skirt, type Wash } from "./paint";
import { CHILD_STEP, type Dims } from "./puppet";

/** Her arms, a little rounder at the shoulder, from there to the wrist. */
const ARM = [0.0335, 0.0318, 0.0285, 0.0255, 0.0245, 0.0235, 0.0208, 0.018];
const SHOULDER_X = 0.106;

/** How much narrower than it is deep her dress is at a height: her arms hang beside the bodice. */
const armhole = (y: number): number => 1 - 0.24 * THREE.MathUtils.smoothstep(y, 0.62, 0.84);

/** Takes in the sides of the bodice, from the armholes to where the skirt opens. */
function cutArmholes(dress: THREE.BufferGeometry): void {
  const p = dress.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * armhole(p.getY(i)));
  p.needsUpdate = true;
  dress.computeVertexNormals();
}

/** Radius of her dress at a height towards (x, z), as it is cut here. */
function milaDressRadius(y: number, x: number, z: number): number {
  const round = dressRadius(y);
  const r = Math.hypot(x, z);
  return r > 0 ? round / Math.hypot(x / r / armhole(y), z / r) : round;
}

/** Mila's measures, as built by the shared figure (body space). */
export const MILA_DIMS: Dims = {
  thigh: 0.245,
  shin: 0.222,
  pivot: 0.62,
  hip: 0.52,
  // A child's short quick step on planted feet: with shoes on, a sliding or sinking foot shows.
  stride: 0.37,
  restHand: [0.21, 0.66, 0.03],
  clasp: [0.028, 0.8, 0.185],
  swing: 0.11,
  step: CHILD_STEP,
  sole: { front: 0.113, back: 0.045, half: 0.036 },
  arm: ARM,
  radius: milaDressRadius,
};

/** Height of Mila's eyes above her feet. */
export const MILA_EYES = 1.12;

/** Her limbs are a fifth thicker than in the close underwater shots (see `limbs` below). */
const LIMBS = 1.2;
const SHOE: Last = {
  back: 0.045,
  front: 0.113,
  half: 0.033,
  ground: -0.045,
  sole: 0.01,
  heel: 0.044,
  instep: 0.044,
};

/**
 * Her neck, shoulders and upper chest in one piece (body space): height, half width, half depth and
 * middle. Its sides end inside the round of each arm, so that no edge of it shows at the shoulder.
 */
const SHOULDERS: readonly (readonly [number, number, number, number])[] = [
  [1.03, 0.034, 0.034, -0.016],
  [0.985, 0.033, 0.033, -0.012],
  [0.96, 0.036, 0.034, -0.009],
  [0.944, 0.048, 0.036, -0.006],
  [0.932, 0.074, 0.037, -0.004],
  [0.92, 0.1, 0.037, -0.002],
  [0.9, 0.106, 0.036, 0],
  [0.884, 0.098, 0.035, 0],
  [0.868, 0.076, 0.033, 0],
  [0.85, 0.056, 0.03, 0],
];

/** `SHOULDERS` at a height, eased between its measures: half width, half depth, middle. */
function shouldersAt(y: number): [number, number, number] {
  const last = SHOULDERS.length - 1;
  let i = 0;
  while (i < last - 1 && SHOULDERS[i + 1][0] > y) i++;
  const [from, to] = [SHOULDERS[i], SHOULDERS[i + 1]];
  const before = SHOULDERS[Math.max(0, i - 1)];
  const after = SHOULDERS[Math.min(last, i + 2)];
  const span = to[0] - from[0];
  const t = THREE.MathUtils.clamp((y - from[0]) / span, 0, 1);
  /** Cubic through the measures, with the slope of their neighbours at each. */
  const at = (k: 1 | 2 | 3): number => {
    const m0 = ((to[k] - before[k]) / (to[0] - before[0])) * span;
    const m1 = ((after[k] - from[k]) / (after[0] - from[0])) * span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * from[k] +
      (t3 - 2 * t2 + t) * m0 +
      (3 * t2 - 2 * t3) * to[k] +
      (t3 - t2) * m1
    );
  };
  return [at(1), at(2), at(3)];
}

/** Builds the surface of `SHOULDERS`. */
function shouldersGeometry(): THREE.BufferGeometry {
  const top = SHOULDERS[0][0];
  const low = SHOULDERS[SHOULDERS.length - 1][0];
  return ringSurface(
    Array.from({ length: 49 }, (_, i) => {
      const y = top + ((low - top) * i) / 48;
      const [wide, deep, mid] = shouldersAt(y);
      return Array.from({ length: 49 }, (_, j) => {
        const angle = (j / 48) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(angle) * wide, y, mid + Math.sin(angle) * deep);
      });
    }),
  );
}

/** Top of the bodice. */
const BODICE_TOP = 0.935;
const STRAP = { x: 0.056, half: 0.0095, thick: 0.0045, centre: 0.88, steps: 40 };

/** A flat strap laid over her shoulder, from the front of the bodice to its back. */
function strapGeometry(side: number, bodiceTop: number): THREE.BufferGeometry {
  /** Whether a point is inside her shoulders or her bodice. */
  const covered = (x: number, y: number, z: number): boolean => {
    if (y <= bodiceTop && Math.hypot(x, z) < milaDressRadius(y, x, z)) return true;
    const [wide, deep, mid] = shouldersAt(y);
    return Math.hypot(x / wide, (z - mid) / deep) < 1;
  };
  const { x: middle, half, thick, centre, steps } = STRAP;
  const from = 0.22;
  const angles = Array.from(
    { length: steps + 1 },
    (_, i) => from + ((Math.PI - 2 * from) * i) / steps,
  );
  const reach = angles.map((angle) => {
    let r = 0.02;
    for (const x of [middle - half, middle, middle + half])
      for (let d = 0.12; d > r; d -= 0.0005)
        if (covered(x, centre + Math.sin(angle) * d, Math.cos(angle) * d)) {
          r = d;
          break;
        }
    return r;
  });
  // Cloth under a little tension: it spans the hollows and rounds the corners.
  const near = (i: number): number[] => reach.slice(Math.max(0, i - 3), i + 4);
  const taut = reach.map((_, i) => Math.max(...near(i)));
  const laid = taut.map((_, i) => {
    const around = taut.slice(Math.max(0, i - 3), i + 4);
    return around.reduce((sum, r) => sum + r, 0) / around.length;
  });
  const rings = angles.map((angle, i) => {
    const under = laid[i] - 0.003;
    const over = laid[i] + thick;
    const section: [number, number][] = [
      [-half, under],
      [-half, over - 0.0015],
      [-half * 0.7, over],
      [half * 0.7, over],
      [half, over - 0.0015],
      [half, under],
      [-half, under],
    ];
    const ring = section.map(
      ([x, r]) =>
        new THREE.Vector3(side * (middle + x), centre + Math.sin(angle) * r, Math.cos(angle) * r),
    );
    return side > 0 ? ring : ring.reverse();
  });
  return ringSurface(rings);
}

/** A canvas painted once and used as a repeating colour texture. */
function canvasTexture(
  size: number,
  repeat: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("mila-calebassier: 2D canvas unavailable");
  draw(g, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/**
 * The Mila of the underwater tale, unchanged in build, colours and textures (same shared code and
 * painters), in this tale's watercolour materials: no rim light, the pigment grain and pooled edge
 * of every other surface of the garden.
 */
export function createMila(
  wash: Wash,
  ramp: THREE.Texture,
  rnd: Rand,
): MilaFigure & { face: FaceRig; skirt: Skirt } {
  // Her flounces stand wide of her legs: they only give way to a knee when she bends low.
  const skirt = createSkirt(0.066);
  const dress = canvasTexture(512, 1, (g, w, h) => paintDress(g, w, h, rnd));
  const madras = canvasTexture(64, 3, paintMadras);
  const hair = canvasTexture(512, 6, (g, w, h) => paintHair(g, w, h, rnd));
  const flat = (color: string, gran = 0.25, brush = 0.7): THREE.Material =>
    washed(wash, ramp, {
      color,
      gran,
      pool: 0.25,
      scale: 9,
      brush,
      vary: 0.15,
      ragged: brush < 0.5 ? 0.12 : 0.5,
      rim: 0.35,
    });
  /** Features of her face: drawn fine, almost untouched by the sheet's brush. */
  const fine = (color: string): THREE.Material => flat(color, 0, 0.12);
  const browPaint = fine("#1d100b");
  const upperLip = fine("#6e3129");
  const lowerLip = fine("#83402f");
  const skin = flat(MILA_SKIN);
  const upper = flat("#eadfc6", 0.3, 0.55);
  const sole = flat("#a8704e", 0.1);
  const band = flat("#d98d1f", 0.2, 0.55);
  const strapPaint = flat("#d98d1f");
  strapPaint.side = THREE.DoubleSide;
  const figure = buildMilaFigure({
    skin,
    skinLight: flat("#7b4630", 0.25, 0.45),
    dark: fine("#1c0e09"),
    lipUpper: upperLip,
    lipLower: lowerLip,
    white: fine("#f2ebe0"),
    hair: washed(wash, ramp, {
      rim: 0.6,
      map: hair,
      side: THREE.DoubleSide,
      gran: 0.2,
      pool: 0.1,
      scale: 9,
    }),
    dress: washed(wash, ramp, {
      map: dress,
      side: THREE.DoubleSide,
      gran: 0.3,
      pool: 0.2,
      scale: 7,
      kind: "dress",
      skirt,
      rim: 0.25,
    }),
    strap: strapPaint,
    head: washed(wash, ramp, {
      vertexColors: true,
      gran: 0.18,
      pool: 0.22,
      scale: 9,
      brush: 0.2,
      rim: 0.35,
      ragged: 0.12,
    }),
    nostril: fine("#3b1c12"),
    lidLine: fine("#4a2617"),
    iris: fine("#3b1d10"),
    pupil: fine("#050302"),
    shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    brow: browPaint,
    hoop: fine("#e9b949"),
    madras: washed(wash, ramp, { map: madras, side: THREE.DoubleSide, gran: 0.2, pool: 0.1 }),
    rand: (a, b) => a + (b - a) * rnd(),
    // In the garden she wears soft flat shoes of unbleached canvas with a band the colour of her
    // dress straps: pale, so they read at dusk and at night, and from the tale's own colours.
    shoes: {
      upper,
      sole,
      band,
    },
    // Seen small and far in this garden, her limbs are a fifth thicker than in the close underwater
    // shots: arms and legs keep a readable outline against the dress and the path.
    limbs: LIMBS,
  });
  // The joints of the shared build are balls and cut ends, made for a figure seen under water:
  // here her neck flows into her shoulders, her arms are closed and bend without a fold.
  for (const part of [...figure.body.children]) {
    const ball = part instanceof THREE.Mesh && part.geometry instanceof THREE.SphereGeometry;
    let strap = false;
    part.traverse((o) => {
      strap ||= o instanceof THREE.Mesh && o.material === strapPaint;
    });
    if (strap || (ball && part.material === skin)) part.removeFromParent();
  }
  const shoulders = new THREE.Mesh(shouldersGeometry(), skin);
  shoulders.castShadow = true;
  figure.body.add(shoulders);
  for (const side of [-1, 1])
    figure.body.add(new THREE.Mesh(strapGeometry(side, BODICE_TOP), strapPaint));
  for (const arm of figure.arms) {
    arm.S.x = arm.sd * SHOULDER_X;
    arm.sh.parent?.position.setX(arm.S.x);
    skinArm(arm, ARM);
  }
  figure.body.traverse((part) => {
    if (part instanceof THREE.Mesh && part.geometry.getAttribute("aHem"))
      cutArmholes(part.geometry);
  });
  for (const leg of figure.legs) {
    // Whole shoes in place of a bare foot showing through its shoe.
    for (const part of [...leg.ankle.children])
      if (!(part instanceof THREE.Mesh && part.material === band)) part.removeFromParent();
    leg.ankle.add(new THREE.Mesh(shoeUpper(SHOE), upper), new THREE.Mesh(shoeSole(SHOE), sole));
  }
  // Fuller puffs: the two rounds of her hair are her outline's signature at any size.
  for (const puff of figure.puffs) puff.scale.multiplyScalar(1.12);
  // In this tale Mila keeps her eyes open: she looks at the tree, the calabash, Man Ninon.
  // The closed eyes stand ready for a blink, without the sleeping mouth drawn with them.
  figure.open.visible = true;
  figure.closed.visible = true;
  const [mouth, ...openEyes] = figure.open.children;
  const [asleep, ...closedEyes] = figure.closed.children;
  asleep.visible = false;
  // Her mouth is her two lips: the dark line drawn over them by the shared figure is not shown.
  mouth.visible = false;
  const brows: THREE.Object3D[] = [];
  const lips: THREE.Mesh[] = [];
  figure.head.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === browPaint && o.parent) brows.push(o.parent);
    if (o instanceof THREE.Mesh && (o.material === upperLip || o.material === lowerLip))
      lips.push(o);
  });
  const face: FaceRig = {
    eyes: openEyes.map((eye, i) => rigEye(eye, eye.children.slice(1, 4), closedEyes[i])),
    lips: lips.map(rigLip),
    brows: brows.map((b, i) => rigBrow(b, i === 0 ? -1 : 1)),
  };
  return { ...figure, face, skirt };
}
