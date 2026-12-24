import * as THREE from "three";
import { fbm, vnoise } from "@shared/mila/noise";
import { arc } from "@shared/mila/figure";
import type { Rand } from "@shared/mila/textures";
import { rigBrow, rigEye, rigLip, type FaceRig } from "./face";

const V3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const { smoothstep, clamp } = THREE.MathUtils;

/** What makes one adult's face: its skull, its features and its age. */
export interface HeadShape {
  /** Half sizes of the head (metres). */
  skull: { wide: number; tall: number; front: number; back: number };
  /** How much the face narrows from the cheekbones to the chin. */
  jaw: number;
  relief: readonly (readonly [number, number, number, number, number])[];
  /** Depth of the smile line, and how dark it is drawn (0 on a young face). */
  fold: number;
  foldShade: number;
  /** Size of the open eyes and of the mouth. */
  eyes: number;
  mouth: number;
  earrings: boolean;
  /** Hair: where it starts, its thickness in a direction, how soft its edge is; null for none. */
  hair: HairCut | null;
  /** Fineness of the surfaces (1 for a close shot). */
  detail: number;
}

/** A close cut of hair modelled on the skull. */
export interface HairCut {
  /** Where the hair starts, as a height of the head for an angle round it (0 in front, π behind). */
  line(angle: number): number;
  /** Its thickness in a direction of the head (metres). */
  full(v: THREE.Vector3): number;
}

/**
 * The relief of a face: `[amount, x, y, spread x, spread y]`, in metres outwards at a direction of
 * the head (x is mirrored). Every feature is modelled in the one surface, none is stuck on it.
 */
export const RELIEF: readonly (readonly [number, number, number, number, number])[] = [
  // Brow bone and sockets.
  [0.0032, 0.34, 0.25, 0.26, 0.09],
  [-0.0068, 0.42, 0.07, 0.19, 0.12],
  // Nose: root, bridge, tip and wings.
  [0.0038, 0, 0.06, 0.1, 0.16],
  [0.0095, 0, -0.16, 0.105, 0.17],
  [0.0135, 0, -0.35, 0.125, 0.105],
  [0.0068, 0.155, -0.395, 0.07, 0.066],
  // Cheekbones, the hollow under them, the soft lower cheek.
  [0.0052, 0.6, -0.16, 0.24, 0.15],
  [-0.0024, 0.66, -0.5, 0.18, 0.16],
  // The mouth's mound, the dip under it, the chin.
  [0.0062, 0, -0.6, 0.3, 0.13],
  [-0.003, 0, -0.77, 0.2, 0.045],
  [0.006, 0, -0.9, 0.34, 0.1],
];

/** Her smile line: from the wing of the nose to beside the mouth (direction space). */
const FOLD = { from: [0.24, -0.4], to: [0.41, -0.66] } as const;

/** How near a direction of the face is to the smile line (0..1). */
function onFold(x: number, y: number): number {
  const [ax, ay] = FOLD.from;
  const [bx, by] = FOLD.to;
  const u = clamp(
    ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
    0,
    1,
  );
  const d = Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u);
  return Math.exp(-((d / 0.04) ** 2));
}

/** The surface of a head in a direction (unit vector). */
export function headSurface(shape: HeadShape, v: THREE.Vector3, out = V3()): THREE.Vector3 {
  const low = smoothstep(-v.y, 0.05, 1);
  // From the cheekbones down the face narrows to the jaw and the chin.
  const wide = shape.skull.wide * (1 - shape.jaw * low) * (1 - 0.05 * smoothstep(v.y, 0.3, 0.9));
  const deep = v.z > 0 ? shape.skull.front * (1 - 0.06 * low) : shape.skull.back * (1 - 0.3 * low);
  out.set(v.x * wide, v.y * shape.skull.tall, v.z * deep);
  if (v.z <= 0) return out;
  const facing = smoothstep(v.z, 0, 0.35);
  const x = Math.abs(v.x);
  let relief = -shape.fold * onFold(x, v.y);
  for (const [amount, cx, cy, sx, sy] of shape.relief) {
    const near = Math.exp(-(((x - cx) / sx) ** 2 + ((v.y - cy) / sy) ** 2));
    // A feature of the middle counts once, a paired one on each side.
    relief += amount * near;
  }
  relief *= facing;
  out.x += v.x * relief * 0.45;
  out.y += v.y * relief * 0.2;
  out.z += relief;
  return out;
}

/** A place on her face: a group standing on the surface, its z axis outwards. */
export function onFace(shape: HeadShape, x: number, y: number, lift: number): THREE.Group {
  const dir = (a: number, b: number): THREE.Vector3 =>
    V3(a, b, Math.sqrt(Math.max(0.0001, 1 - a * a - b * b)));
  const p = headSurface(shape, dir(x, y));
  const right = headSurface(shape, dir(x + 0.02, y))
    .sub(headSurface(shape, dir(x - 0.02, y)))
    .normalize();
  const upward = headSurface(shape, dir(x, y + 0.02))
    .sub(headSurface(shape, dir(x, y - 0.02)))
    .normalize();
  const out = right.clone().cross(upward).normalize();
  // Features turn with the cheek, but less than it does: a face is drawn, not wrapped.
  out.lerp(V3(0, 0, 1), 0.45).normalize();
  const across = V3(0, 1, 0).cross(out).normalize();
  const g = new THREE.Group();
  g.position.copy(p).addScaledVector(out, lift);
  g.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(across, out.clone().cross(across), out),
  );
  return g;
}

/** Where Man Ninon's hair starts, as a height of the head for an angle round it (0 in front, π behind). */
function hairline(angle: number): number {
  const temple = smoothstep(angle, 0.55, 1.15);
  const ear = smoothstep(angle, 1.15, 1.5);
  const nape = smoothstep(angle, 1.55, 2.9);
  return 0.6 - 0.2 * temple - 0.4 * ear - 0.34 * nape;
}

/** Man Ninon: an elderly woman, short natural hair fuller on the crown. */
export const NINON_SHAPE: HeadShape = {
  skull: { wide: 0.0745, tall: 0.111, front: 0.084, back: 0.101 },
  jaw: 0.15,
  relief: RELIEF,
  fold: 0.0028,
  foldShade: 0.32,
  eyes: 1.12,
  mouth: 1,
  earrings: true,
  hair: {
    line: hairline,
    full: (v) => 0.012 + 0.014 * smoothstep(v.y, 0.1, 0.8) + 0.007 * smoothstep(-v.z, 0, 0.8),
  },
  detail: 1,
};

/** Short natural hair, close at the temples and fuller above: one textured mass, softly uneven. */
function hairGeometry(shape: HeadShape, cut: HairCut): THREE.SphereGeometry {
  const g = new THREE.SphereGeometry(
    1,
    Math.round(120 * shape.detail),
    Math.round(90 * shape.detail),
  );
  const p = g.attributes.position;
  const v = V3();
  const q = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const angle = Math.abs(Math.atan2(v.x, v.z));
    const edge = v.y - cut.line(angle) + (fbm(v.x * 9 + 4, v.y * 9 + v.z * 7, 2) - 0.5) * 0.09;
    // Cut closer towards the nape and in front of the ears.
    const cover = smoothstep(edge, -0.03, 0.42 - 0.14 * smoothstep(v.y, 0.1, 0.5));
    const full = cut.full(v);
    const curls =
      (vnoise(v.x * 17 + 3, v.y * 17 + v.z * 13) - 0.5) * 0.0065 +
      (fbm(v.x * 5 + 1, v.z * 5 + v.y * 3, 2) - 0.5) * 0.006;
    headSurface(shape, v, q);
    // Off the hair the mass sinks under the skin: the hairline is where the two meet.
    q.addScaledVector(v, -0.006 + cover * (0.006 + full + curls));
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Paints grey hair: tight curls from charcoal to white. */
export function paintGreyHair(g: CanvasRenderingContext2D, size: number, rnd: Rand): void {
  const between = (a: number, b: number): number => a + (b - a) * rnd();
  g.fillStyle = "#7d7873";
  g.fillRect(0, 0, size, size);
  const tones = ["#a9a49d", "#c9c4bb", "#5d5854", "#8f8a84", "#4a4542"];
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = between(3, 8);
    g.strokeStyle = tones[Math.floor(rnd() * tones.length)];
    g.globalAlpha = between(0.35, 0.8);
    g.lineWidth = between(1.2, 2.6);
    g.beginPath();
    for (let a = 0; a < between(4, 8); a += 0.5)
      g.lineTo(x + Math.cos(a) * r * (a / 8 + 0.3), y + Math.sin(a) * r * (a / 8 + 0.3));
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Paints of her head. */
export interface HeadPaints {
  /** White, tinted by the vertex colours. */
  skin: THREE.Material;
  ear: THREE.Material;
  hair: THREE.Material;
  lash: THREE.Material;
  lid: THREE.Material;
  white: THREE.Material;
  iris: THREE.Material;
  pupil: THREE.Material;
  shine: THREE.Material;
  brow: THREE.Material;
  lipUpper: THREE.Material;
  lipLower: THREE.Material;
  gold: THREE.Material;
}

/** Builds an adult's head, centred on the skull, with what the face can move. */
export function createAdultHead(
  paints: HeadPaints,
  skinColor: string,
  shape: HeadShape = NINON_SHAPE,
): { head: THREE.Group; face: FaceRig } {
  const head = new THREE.Group();
  const add = <T extends THREE.Object3D>(o: T): T => {
    head.add(o);
    return o;
  };
  const g = new THREE.SphereGeometry(
    1,
    Math.round(144 * shape.detail),
    Math.round(108 * shape.detail),
  );
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const base = new THREE.Color(skinColor);
  const warm = new THREE.Color("#96503c");
  const deep = new THREE.Color("#4d2a1d");
  const tint = new THREE.Color();
  const v = V3();
  const q = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    headSurface(shape, v, q);
    p.setXYZ(i, q.x, q.y, q.z);
    const x = Math.abs(v.x);
    const front = v.z > 0 ? 1 : 0;
    const blush = Math.exp(-(((x - 0.58) / 0.22) ** 2 + ((v.y + 0.22) / 0.17) ** 2)) * front;
    const socket = Math.exp(-(((x - 0.42) / 0.19) ** 2 + ((v.y - 0.06) / 0.12) ** 2)) * front;
    const wing = Math.exp(-(((x - 0.24) / 0.05) ** 2 + ((v.y + 0.4) / 0.08) ** 2)) * front;
    tint
      .copy(base)
      .lerp(warm, blush * 0.3)
      .lerp(
        deep,
        Math.min(0.5, socket * 0.26 + onFold(x, v.y) * shape.foldShade * front + wing * 0.22),
      );
    tint.toArray(colors, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  add(new THREE.Mesh(g, paints.skin));
  if (shape.hair) add(new THREE.Mesh(hairGeometry(shape, shape.hair), paints.hair));

  const ball = (
    parent: THREE.Group,
    paint: THREE.Material,
    r: number,
    scale: [number, number, number],
    at: [number, number, number] = [0, 0, 0],
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), paint);
    mesh.scale.set(...scale);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };

  const mouth = add(onFace(shape, 0, -0.6, -0.0042));
  if (shape.mouth !== 1) mouth.scale.setScalar(shape.mouth);
  const lips = [
    ball(mouth, paints.lipUpper, 0.0165, [1.28, 0.27, 0.42], [0, 0.0032, 0.001]),
    ball(mouth, paints.lipLower, 0.0155, [1.18, 0.36, 0.46], [0, -0.0046, 0.0008]),
  ];
  // The nostrils' shade under the tip.
  for (const side of [-1, 1]) {
    const nostril = add(onFace(shape, side * 0.085, -0.45, -0.0012));
    ball(nostril, paints.lid, 0.0031, [1.35, 0.6, 0.6]);
  }

  const eyes: FaceRig["eyes"] = [];
  const brows: FaceRig["brows"] = [];
  for (const side of [-1, 1]) {
    const open = add(onFace(shape, side * 0.42, 0.05, -0.0022));
    open.scale.setScalar(shape.eyes);
    ball(open, paints.white, 0.0118, [1.22, 0.66, 0.5]);
    const iris = ball(open, paints.iris, 0.0071, [1, 1, 0.45], [0, 0.0003, 0.0036]);
    const pupil = ball(open, paints.pupil, 0.0036, [1, 1, 0.45], [0, 0.0003, 0.0056]);
    const shine = ball(open, paints.shine, 0.0014, [1, 1, 0.4], [0.0022, 0.0028, 0.0062]);
    // The upper lid rests on the iris; a softer line above it is the fold of the lid.
    open.add(
      arc(
        V3(-0.0162, 0.0004, 0.002),
        V3(0, 0.0142, 0.0068),
        V3(0.0162, 0.0006, 0.002),
        0.0019,
        paints.lash,
      ),
      arc(
        V3(-0.0172, 0.0052, 0.0005),
        V3(0, 0.0178, 0.0042),
        V3(0.0174, 0.0044, 0.0005),
        0.0011,
        paints.lid,
      ),
      arc(
        V3(-0.013, -0.0046, 0.002),
        V3(0, -0.0105, 0.005),
        V3(0.0135, -0.004, 0.002),
        0.0008,
        paints.lid,
      ),
    );
    const closed = add(onFace(shape, side * 0.42, 0.05, -0.0004));
    closed.scale.setScalar(shape.eyes);
    closed.add(
      arc(
        V3(-0.0155, 0.0006, 0.001),
        V3(0, -0.0072, 0.0042),
        V3(0.0155, 0.0006, 0.001),
        0.0018,
        paints.lash,
      ),
    );
    eyes.push(rigEye(open, [iris, pupil, shine], closed));
    const brow = add(onFace(shape, side * 0.41, 0.27, -0.0008));
    brow.add(
      arc(
        V3(-side * 0.0165, -0.0016, 0.0002),
        V3(side * 0.002, 0.0052, 0.0022),
        V3(side * 0.0185, -0.0018, -0.0014),
        0.0018,
        paints.brow,
      ),
    );
    brows.push(rigBrow(brow, side));

    const ear = add(new THREE.Group());
    ear.position.set(side * shape.skull.wide * 0.97, -0.006, -0.008);
    ear.rotation.set(-0.12, side * 0.32, side * -0.08);
    ball(ear, paints.ear, 0.0185, [0.34, 1.28, 0.78]);
    ball(ear, paints.lid, 0.009, [0.3, 1.25, 0.8], [side * 0.0048, 0.002, 0.003]);
    if (shape.earrings) ball(ear, paints.gold, 0.0036, [1, 1, 1], [side * 0.005, -0.021, 0.005]);
  }
  return { head, face: { eyes, brows, lips: lips.map(rigLip) } };
}
