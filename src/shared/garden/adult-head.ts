import * as THREE from "three";
import { fbm, vnoise } from "@shared/mila/noise";
import { arc, taper } from "@shared/mila/figure";
import type { Rand } from "@shared/mila/textures";
import { rigBrow, rigEye, rigLip, type FaceRig } from "./face";

const V3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const { smoothstep, clamp } = THREE.MathUtils;

/** Heights of the features, as directions of the head (−1 under the chin, 1 on the crown). */
export interface FacePlan {
  eyes: number;
  brows: number;
  /** Under the nose. */
  nose: number;
  mouth: number;
  /** How far each eye is from the middle. */
  apart: number;
}

/** A nose, modelled in the face: heights in metres, widths as directions of the head. */
export interface NoseShape {
  bridge: number;
  tip: number;
  wide: number;
  wing: number;
}

/** What makes one face: its skull, its features and its age. Reliefs are in metres. */
export interface HeadShape {
  /** Half sizes of the head (metres). */
  skull: { wide: number; tall: number; front: number; back: number };
  /** How much the face narrows from the cheekbones to the chin (0..1). */
  jaw: number;
  /** The corner of the jaw under the ear, and how far the chin comes forward. */
  corner: number;
  chin: number;
  /** The brow bone, the cheekbones (or a child's round cheeks), and the hollow under them. */
  brow: number;
  cheek: number;
  hollow: number;
  nose: NoseShape;
  /** The mound the lips sit on. */
  lips: number;
  plan: FacePlan;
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

/** How near a direction of the face is to the smile line, from the wing of the nose to the mouth. */
function onFold({ nose, plan }: HeadShape, x: number, y: number): number {
  const [ax, ay] = [nose.wide * 1.75, plan.nose + 0.03];
  const [bx, by] = [0.41, plan.mouth - 0.05];
  const u = clamp(
    ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2),
    0,
    1,
  );
  const d = Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u);
  return Math.exp(-((d / 0.045) ** 2));
}

/** A round relief: 1 at its middle, gone past its spreads. */
const mound = (x: number, y: number, cx: number, cy: number, sx: number, sy: number): number =>
  Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));

/** The nose at a direction: a ridge from between the eyes to the tip, cut short under it, two wings. */
function noseAt({ nose, plan }: HeadShape, x: number, y: number): number {
  const tip = 0.2;
  const u = (y - plan.nose) / (plan.eyes + 0.06 - plan.nose);
  const near = Math.exp(-(((u - tip) / (u > tip ? 0.24 : 0.15)) ** 2));
  const ridge =
    u > tip
      ? nose.bridge * (1 - 0.62 * (u - tip)) * (1 - smoothstep(u, 0.85, 1.4))
      : nose.bridge * near;
  const wide = nose.wide * (0.6 + 0.4 * near);
  return (
    (ridge + (nose.tip - nose.bridge) * near) * Math.exp(-((x / wide) ** 2.4)) +
    nose.wing * mound(x, y, nose.wide * 1.22, plan.nose + 0.055, 0.058, 0.062)
  );
}

/** The surface of a head in a direction (unit vector). Every feature is modelled in it, none stuck on. */
export function headSurface(shape: HeadShape, v: THREE.Vector3, out = V3()): THREE.Vector3 {
  const { skull, plan } = shape;
  const x = Math.abs(v.x);
  const low = smoothstep(-v.y, 0.05, 1);
  // From the cheekbones down the face narrows to the jaw and the chin; behind, to the nape.
  const wide = skull.wide * (1 - shape.jaw * low) * (1 - 0.05 * smoothstep(v.y, 0.3, 0.9));
  const deep = v.z > 0 ? skull.front * (1 - 0.04 * low) : skull.back * (1 - 0.46 * low);
  // The underside is a plane from the chin to the neck, not the end of an egg.
  const under = 1 - 0.07 * smoothstep(-v.y, 0.8, 1);
  out.set(v.x * wide, v.y * skull.tall * under, v.z * deep + 0.02 * low * low);
  const corner = shape.corner * mound(v.y, v.z, -0.56, 0.24, 0.24, 0.34) * smoothstep(x, 0.4, 0.8);
  out.x += Math.sign(v.x) * corner;
  out.y -= corner * 0.55;
  if (v.z <= 0) return out;
  const y = v.y;
  const relief =
    (shape.brow * mound(x, y, 0.36, plan.brows - 0.03, 0.27, 0.085) -
      0.0074 * mound(x, y, plan.apart, plan.eyes + 0.01, 0.19, 0.115) +
      noseAt(shape, x, y) +
      shape.cheek * mound(x, y, 0.57, plan.eyes - 0.24, 0.24, 0.16) -
      shape.hollow * mound(x, y, 0.66, plan.mouth + 0.08, 0.17, 0.15) +
      shape.lips * mound(x, y, 0, plan.mouth, 0.29, 0.12) -
      0.0024 * mound(x, y, 0, (plan.mouth - 0.92) / 2 + 0.01, 0.2, 0.05) +
      shape.chin * mound(x, y, 0, -0.9, 0.3, 0.12) -
      shape.fold * onFold(shape, x, y)) *
    smoothstep(v.z, 0, 0.35);
  out.x += v.x * relief * 0.4;
  out.y += v.y * relief * 0.15;
  out.z += relief;
  return out;
}

/** A direction of the face from its place seen from the front. */
const faceDir = (x: number, y: number): THREE.Vector3 =>
  V3(x, y, Math.sqrt(Math.max(0.0001, 1 - x * x - y * y)));

/** A sphere of directions whose rings close in on the face: its features are small, the skull is not. */
export function faceSphere(detail: number): THREE.BufferGeometry {
  const across = Math.round(56 + 56 * detail);
  const rings = Math.round(44 + 40 * detail);
  const g = new THREE.SphereGeometry(1, across, rings);
  const p = g.attributes.position;
  for (let i = 0; i <= rings; i++) {
    const away = Math.PI * (i / rings) ** 1.7;
    for (let j = 0; j <= across; j++) {
      const a = (j / across) * Math.PI * 2;
      // Its poles are the tip of the face and the back of the skull; the seam is up, under the hair.
      p.setXYZ(
        i * (across + 1) + j,
        -Math.sin(away) * Math.sin(a),
        Math.sin(away) * Math.cos(a),
        Math.cos(away),
      );
    }
  }
  return g;
}

/** A place on her face: a group standing on the surface, its z axis outwards. */
export function onFace(
  shape: HeadShape,
  x: number,
  y: number,
  lift: number,
  /** How much a feature keeps facing ahead instead of turning with the cheek (0..1). */
  ahead = 0.45,
): THREE.Group {
  const p = headSurface(shape, faceDir(x, y));
  const right = headSurface(shape, faceDir(x + 0.02, y))
    .sub(headSurface(shape, faceDir(x - 0.02, y)))
    .normalize();
  const upward = headSurface(shape, faceDir(x, y + 0.02))
    .sub(headSurface(shape, faceDir(x, y - 0.02)))
    .normalize();
  const out = right.clone().cross(upward).normalize();
  out.lerp(V3(0, 0, 1), ahead).normalize();
  const across = V3(0, 1, 0).cross(out).normalize();
  const g = new THREE.Group();
  g.position.copy(p).addScaledVector(out, lift);
  g.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(across, out.clone().cross(across), out),
  );
  return g;
}

/** A lip (metres): `up` and `down` from its line, laid round the face; an upper one has its bow. */
export function lipGeometry(
  half: number,
  up: number,
  down: number,
  deep: number,
  bow: number,
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 28, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const dip = y > 0 ? 1 - bow * Math.exp(-((x / 0.16) ** 2)) : 1;
    p.setXYZ(i, x * half, y * (y > 0 ? up : down) * dip, z * deep - 7.5 * (x * half) ** 2);
  }
  g.computeVertexNormals();
  return g;
}

/** A strip of skin between two curves, rounded over what is under it (an eyelid). */
export function lidGeometry(
  edge: [THREE.Vector3, THREE.Vector3, THREE.Vector3],
  crease: [THREE.Vector3, THREE.Vector3, THREE.Vector3],
  round: number,
): THREE.BufferGeometry {
  const [a, b] = [edge, crease].map((c) => new THREE.QuadraticBezierCurve3(...c));
  const across = 16;
  const rows = 4;
  const g = new THREE.PlaneGeometry(1, 1, across, rows);
  const p = g.attributes.position;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= across; j++) {
      const k = 1 - i / rows;
      const q = a.getPoint(j / across).lerp(b.getPoint(j / across), k);
      q.z += round * Math.sin(Math.PI * k) * Math.sin((Math.PI * j) / across);
      p.setXYZ(i * (across + 1) + j, q.x, q.y, q.z);
    }
  g.computeVertexNormals();
  return g;
}

/**
 * Where a short cut starts, as a height of the head for an angle round it (0 in front, π behind):
 * `front` on the forehead, over the ear, then down behind it to `nape`, where the neck begins.
 */
export const hairline =
  (front: number, nape = -0.72): HairCut["line"] =>
  (angle) => {
    const temple = front - 0.18 * smoothstep(angle, 0.55, 1.15);
    const ear = temple + (Math.min(temple, 0.02) - temple) * smoothstep(angle, 1.15, 1.5);
    return ear + (nape - ear) * smoothstep(angle, 1.62, 2.3);
  };

/** Man Ninon: an elderly woman, short natural hair fuller on the crown. */
export const NINON_SHAPE: HeadShape = {
  skull: { wide: 0.0755, tall: 0.111, front: 0.083, back: 0.1 },
  jaw: 0.17,
  corner: 0.0052,
  chin: 0.0095,
  brow: 0.0032,
  cheek: 0.0062,
  hollow: 0.0032,
  nose: { bridge: 0.0125, tip: 0.0205, wide: 0.13, wing: 0.0085 },
  lips: 0.0062,
  plan: { eyes: 0.05, brows: 0.27, nose: -0.42, mouth: -0.62, apart: 0.42 },
  fold: 0.0028,
  foldShade: 0.32,
  eyes: 1.27,
  mouth: 1,
  earrings: true,
  hair: {
    line: hairline(0.6),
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
    // Behind the ears it keeps its thickness almost to its edge, or the nape would look shaved.
    const fade = 0.42 - 0.14 * smoothstep(v.y, 0.1, 0.5) - 0.24 * smoothstep(angle, 1.5, 2.1);
    const cover = smoothstep(edge, -0.03, fade);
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
  /** Her skin in one tone: ears and lids. */
  ear: THREE.Material;
  /** The shade inside an ear. */
  shade: THREE.Material;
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
  const { plan, nose } = shape;
  const g = faceSphere(shape.detail);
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
    const blush = mound(x, v.y, 0.56, plan.eyes - 0.26, 0.22, 0.17) * front;
    const shade =
      0.24 * mound(x, v.y, plan.apart, plan.eyes + 0.01, 0.19, 0.12) +
      0.26 * mound(x, v.y, nose.wide * 1.75, plan.nose + 0.03, 0.05, 0.08) +
      0.34 * mound(x, v.y, 0, plan.nose - 0.035, nose.wide * 1.2, 0.035) +
      0.2 * mound(x, v.y, 0, plan.mouth - 0.13, 0.17, 0.04) +
      shape.foldShade * onFold(shape, x, v.y);
    tint
      .copy(base)
      .lerp(warm, blush * 0.34)
      .lerp(deep, Math.min(0.5, shade * front));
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

  const mouth = add(onFace(shape, 0, plan.mouth, -0.0012, 0.9));
  if (shape.mouth !== 1) mouth.scale.setScalar(shape.mouth);
  const lips = [
    new THREE.Mesh(lipGeometry(0.0225, 0.0058, 0.0026, 0.0042, 0.3), paints.lipUpper),
    new THREE.Mesh(lipGeometry(0.0205, 0.0026, 0.0072, 0.0036, 0), paints.lipLower),
  ];
  lips[0].position.y = 0.0014;
  lips[1].position.set(0, -0.0014, -0.0008);
  mouth.add(...lips);
  // The nostrils' shade, under the tip.
  for (const side of [-1, 1]) {
    const nostril = add(onFace(shape, side * nose.wide * 0.72, plan.nose - 0.012, -0.0009, 0));
    ball(nostril, paints.lid, 0.0033, [1.3, 0.62, 0.5]);
  }

  const eyes: FaceRig["eyes"] = [];
  const brows: FaceRig["brows"] = [];
  for (const side of [-1, 1]) {
    const open = add(onFace(shape, side * plan.apart, plan.eyes, -0.0026, 0.3));
    open.scale.setScalar(shape.eyes);
    ball(open, paints.white, 0.0118, [1.24, 0.7, 0.5]);
    const iris = ball(open, paints.iris, 0.0074, [1, 1, 0.45], [0, 0.0003, 0.0036]);
    const pupil = ball(open, paints.pupil, 0.0038, [1, 1, 0.45], [0, 0.0003, 0.0056]);
    const shine = ball(open, paints.shine, 0.0015, [1, 1, 0.4], [0.0022, 0.0028, 0.0063]);
    // The upper lid is skin rolled over the eye: the lashes are its edge, its fold is above them.
    // The outer corner sits a little higher and further back than the inner one.
    const corner = (x: number, y: number, z: number): THREE.Vector3 =>
      V3(x, y + (x * side > 0 ? 0.0012 : -0.0008), z - (x * side > 0 ? 0.0016 : 0));
    const edge: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [
      corner(-0.0158, 0.0002, 0.0018),
      V3(-side * 0.001, 0.0138, 0.0076),
      corner(0.0158, 0.0002, 0.0018),
    ];
    const crease: typeof edge = [
      corner(-0.0176, 0.003, -0.0008),
      V3(0, 0.0206, 0.0036),
      corner(0.0176, 0.003, -0.0008),
    ];
    open.add(
      new THREE.Mesh(lidGeometry(edge, crease, 0.0014), paints.ear),
      arc(...edge, 0.0017, paints.lash),
      arc(...crease, 0.0009, paints.lid),
      arc(
        corner(-0.0135, -0.0046, 0.0018),
        V3(0, -0.0112, 0.0052),
        corner(0.0135, -0.0046, 0.0018),
        0.0008,
        paints.lid,
      ),
    );
    const closed = add(onFace(shape, side * plan.apart, plan.eyes, -0.0004, 0.3));
    closed.scale.setScalar(shape.eyes);
    const shut: typeof edge = [
      corner(-0.0155, 0.0002, 0.0012),
      V3(0, -0.0076, 0.0062),
      corner(0.0155, 0.0002, 0.0012),
    ];
    closed.add(
      new THREE.Mesh(lidGeometry(shut, crease, 0.0034), paints.ear),
      arc(...shut, 0.0017, paints.lash),
    );
    eyes.push(rigEye(open, [iris, pupil, shine], closed));

    // A brow lies on the bone from end to end: its points are taken on the face itself.
    const brow = add(onFace(shape, side * plan.apart, plan.brows, 0));
    brow.updateMatrix();
    const local = brow.matrix.clone().invert();
    const line = [
      [-0.2, -0.018],
      [-0.09, 0.012],
      [0.05, 0.03],
      [0.2, -0.012],
    ].map(([along, up]) => {
      const dir = faceDir(side * (plan.apart + along), plan.brows + up);
      return headSurface(shape, dir).addScaledVector(dir, 0.0014).applyMatrix4(local);
    });
    brow.add(taper(line, [0.0016, 0.0029, 0.0026, 0.0008], paints.brow, 14, 7, false));
    brows.push(rigBrow(brow, side));

    // An ear: its rim, open towards the cheek, its bowl and its lobe.
    const ear = add(new THREE.Group());
    ear.position.set(side * shape.skull.wide * 0.985, plan.eyes * shape.skull.tall - 0.014, -0.008);
    ear.rotation.set(0, side * (Math.PI / 2 - 0.42), 0);
    const back = side;
    ball(ear, paints.ear, 0.0165, [0.74, 1.2, 0.26]);
    ball(ear, paints.shade, 0.0098, [0.72, 1.2, 0.3], [-back * 0.0012, 0.001, 0.0028]);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.0152, 0.0031, 8, 22, Math.PI * 1.5),
      paints.ear,
    );
    rim.rotation.z = (back > 0 ? 0 : Math.PI) - Math.PI * 0.75;
    const turned = new THREE.Group();
    turned.scale.set(0.74, 1.2, 1);
    turned.position.z = 0.002;
    turned.add(rim);
    ear.add(turned);
    ball(ear, paints.ear, 0.0056, [0.95, 1.1, 0.6], [-back * 0.004, -0.0178, 0.0014]);
    if (shape.earrings) ball(ear, paints.gold, 0.0036, [1, 1, 1], [-back * 0.004, -0.0215, 0.005]);
  }
  return { head, face: { eyes, brows, lips: lips.map(rigLip) } };
}
