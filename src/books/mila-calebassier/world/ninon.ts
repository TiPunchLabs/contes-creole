import * as THREE from "three";
import { makeHand, skinnedLimb, taper, type Arm, type Leg } from "@shared/mila/figure";
import type { Rand } from "@shared/mila/textures";
import type { FaceRig } from "@shared/garden/face";
import { shoeSole, shoeUpper, skinArm, type Last } from "@shared/garden/joints";
import { createAdultHead, paintGreyHair } from "@shared/garden/adult-head";
import { createGarmentShadow, createSkirt, washed, type Wash } from "@shared/garden/paint";
import { ELDER_STEP, type Dims, type Figure } from "@shared/garden/puppet";

const V3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/**
 * The cut of her dress, hem last: height, half width, depth in front and behind, and how far the
 * middle sits forward (body space). A woman's trunk, wider than it is deep, upright, with a waist.
 */
const CUT: readonly (readonly [number, number, number, number, number])[] = [
  [1.318, 0.058, 0.05, 0.052, 0.006],
  [1.3, 0.09, 0.056, 0.06, 0.003],
  [1.28, 0.132, 0.068, 0.07, 0],
  [1.25, 0.165, 0.085, 0.08, -0.002],
  [1.19, 0.166, 0.108, 0.086, 0],
  [1.12, 0.152, 0.126, 0.085, 0.002],
  [1.05, 0.144, 0.115, 0.08, 0.003],
  [0.985, 0.136, 0.101, 0.079, 0.002],
  [0.92, 0.149, 0.11, 0.094, -0.002],
  [0.83, 0.17, 0.12, 0.118, -0.005],
  [0.7, 0.18, 0.129, 0.13, -0.004],
  [0.54, 0.194, 0.146, 0.147, 0],
  [0.4, 0.211, 0.166, 0.167, 0],
  [0.34, 0.219, 0.174, 0.175, 0],
];
const WAIST = 0.985;
const HEM = CUT[CUT.length - 1][0];

/** The cut at a height, eased between its measures. */
function cutAt(y: number): { wide: number; front: number; back: number; mid: number } {
  let i = 0;
  while (i < CUT.length - 2 && y < CUT[i + 1][0]) i++;
  const at = (k: number): readonly number[] => CUT[Math.min(CUT.length - 1, Math.max(0, k))];
  const [p, a, b, n] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const u = THREE.MathUtils.clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
  const curve = (k: number): number => {
    const span = b[0] - a[0];
    const from = i > 0 ? ((b[k] - p[k]) / (b[0] - p[0])) * span : b[k] - a[k];
    const to = i < CUT.length - 2 ? ((n[k] - a[k]) / (n[0] - a[0])) * span : b[k] - a[k];
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * a[k] +
      (u3 - 2 * u2 + u) * from +
      (3 * u2 - 2 * u3) * b[k] +
      (u3 - u2) * to
    );
  };
  return { wide: curve(1), front: curve(2), back: curve(3), mid: curve(4) };
}

/** A point of the dress at a height and an angle round her (0 on her left, a quarter turn in front). */
function onDress(y: number, angle: number, ease = 1): THREE.Vector3 {
  const { wide, front, back, mid } = cutAt(y);
  const x = Math.cos(angle);
  const z = Math.sin(angle);
  // Soft folds open under the waist, deeper towards the hem; none of them the twin of another.
  const low = THREE.MathUtils.clamp((WAIST - 0.06 - y) / 0.55, 0, 1);
  const fold =
    1 +
    low *
      (0.024 * Math.sin(angle * 7 + 0.6 + 0.5 * Math.sin(angle * 2)) +
        0.013 * Math.sin(angle * 12 + 1.9 + low));
  return V3(x * wide * fold * ease, y, mid + z * (z > 0 ? front : back) * fold * ease);
}

/** Radius of her dress at a height towards (x, z): what her arms stay clear of. */
export function ninonDressRadius(y: number, x: number, z: number): number {
  // An upper arm rests against her side: only what is under the bust keeps it away.
  if (y > 1.03 || y < HEM) return 0;
  const { wide, front, back, mid } = cutAt(y);
  const r = Math.hypot(x, z) || 1;
  const deep = z > 0 ? front + mid : back - mid;
  return 1.03 / Math.hypot(x / r / wide, z / r / deep);
}

/** Her arms from the shoulder to the wrist. */
const ARM = [0.042, 0.042, 0.038, 0.033, 0.0305, 0.0315, 0.027, 0.021];

/** Man Ninon's measures (body space): an elderly woman, a head and a half taller than Mila. */
export const NINON_DIMS: Dims = {
  thigh: 0.36,
  shin: 0.335,
  pivot: 0.88,
  hip: 0.75,
  // An older woman's step: unhurried, both feet long on the ground (see `plantedWalk`).
  stride: 0.52,
  restHand: [0.232, 0.775, 0.045],
  clasp: [0.03, 0.935, 0.19],
  swing: 0.12,
  step: { ...ELDER_STEP, sway: 0.024, lean: 0.035 },
  // Upright and slim: her back takes its share of a stoop, her hips little.
  supple: {
    low: 0.8,
    high: 1.12,
    round: 0.44,
    back: 0.22,
    turn: 0.065,
    drop: 0.034,
    rest: 13,
  },
  sole: { front: 0.135, back: 0.05, half: 0.042 },
  arm: ARM,
  radius: ninonDressRadius,
};

const SHOULDER = { x: 0.15, y: 1.206 } as const;
const HEAD_Y = 1.448;
const SHOE: Last = {
  back: 0.0505,
  front: 0.1345,
  half: 0.038,
  ground: -0.048,
  sole: 0.012,
  heel: 0.058,
  instep: 0.05,
};
const SKIN = "#74432e";

/** A mesh of rows of points, each row going round her. */
function skin(rows: THREE.Vector3[][]): THREE.BufferGeometry {
  const across = rows[0].length;
  const index: number[] = [];
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < across - 1; j++) {
      const a = i * across + j;
      const b = a + across;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry().setFromPoints(rows.flat());
  const uv = rows.flatMap((row, i) =>
    row.flatMap((_, j) => [(j / (across - 1)) * 2, (i / (rows.length - 1)) * 1.6]),
  );
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Closes the shading of a surface that goes all the way round: its first and last points are one. */
function sew(g: THREE.BufferGeometry, across: number): THREE.BufferGeometry {
  const n = g.attributes.normal;
  const v = V3();
  for (let a = 0; a < n.count; a += across) {
    const b = a + across - 1;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

/** Marks how much of the hem's movement each point of the cloth takes. */
function hemmed(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const { position } = g.attributes;
  const hem = new Float32Array(position.count);
  for (let i = 0; i < hem.length; i++)
    hem[i] = THREE.MathUtils.clamp((WAIST - 0.1 - position.getY(i)) / (WAIST - 0.1 - HEM), 0, 1);
  g.setAttribute("aHem", new THREE.BufferAttribute(hem, 1));
  return g;
}

/** Lowers the front of the neckline to a small open point. */
function openNeck(p: THREE.Vector3): THREE.Vector3 {
  const top = THREE.MathUtils.clamp((p.y - 1.2) / 0.118, 0, 1);
  if (top > 0 && p.z > 0) p.y -= 0.05 * top * Math.exp(-((p.x / 0.03) ** 2));
  return p;
}

/** A band of the dress between two heights, all round her, a little off the cloth. */
function band(top: number, bottom: number, rows: number, ease = 1): THREE.BufferGeometry {
  const across = 97;
  const lines = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: across }, (_, j) =>
      openNeck(onDress(top + ((bottom - top) * i) / rows, (j / (across - 1)) * Math.PI * 2, ease)),
    ),
  );
  return hemmed(sew(skin(lines), across));
}

/** A small flat collar, open in front. */
function collarGeometry(): THREE.BufferGeometry {
  const rows = [
    { y: 1.322, out: 0.98 },
    { y: 1.331, out: 1.06 },
    { y: 1.318, out: 1.2 },
    { y: 1.297, out: 1.16 },
  ].map(({ y, out }, i) =>
    Array.from({ length: 49 }, (_, j) => {
      const opening = 0.16 + 0.07 * i;
      const angle = Math.PI / 2 + opening + (j / 48) * (Math.PI * 2 - 2 * opening);
      // Its two points come down a little in front.
      const tip = Math.exp(-((Math.min(j, 48 - j) / 5) ** 2)) * i * 0.006;
      return onDress(Math.min(y, 1.318), angle, out).setY(y - tip);
    }),
  );
  return hemmed(skin(rows));
}

/** A short set-in sleeve along the upper arm (bone space): rounded on the shoulder, loose at its hem. */
function sleeveGeometry(): THREE.LatheGeometry {
  const profile = [
    [0.001, -0.04],
    [0.018, -0.0375],
    [0.034, -0.028],
    [0.046, -0.01],
    [0.0525, 0.03],
    [0.0535, 0.08],
    [0.0565, 0.125],
    [0.058, 0.14],
    [0.0545, 0.141],
    [0.048, 0.12],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(profile, 28);
  g.setAttribute(
    "aHem",
    new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(-1), 1),
  );
  return g;
}

/**
 * Man Ninon: built on the plan of the shared Mila figure (skinned limbs, the same hands and arm IK)
 * so the two stand in one drawing, with an adult's own proportions and her own face. An elegant
 * older woman of today: short natural grey hair, a coral cotton shirt dress tied at the waist, light
 * closed shoes. No folklore costume, nothing overdrawn (brief, spec 02).
 */
export function createNinon(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  rnd: Rand,
): Figure & { face: FaceRig } {
  const g = new THREE.Group();
  const pose = new THREE.Group();
  pose.position.y = NINON_DIMS.pivot;
  g.add(pose);
  const inner = new THREE.Group();
  inner.position.y = -NINON_DIMS.pivot;
  pose.add(inner);
  const body = new THREE.Group();
  inner.add(body);
  // Above the waist: arms, neck and head go with the bend of her back; the dress bends by itself.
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
  /** Her face: drawn fine, almost untouched by the sheet's brush. */
  const fine = (color: string): THREE.MeshToonMaterial => flat(color, 0, 0.12);
  const skinM = flat(SKIN);
  const skinL = flat("#85523a");
  const skirt = createSkirt(0.048);
  const cotton = (color: string): THREE.MeshToonMaterial =>
    washed(wash, ramp, {
      color,
      map: cloth,
      side: THREE.DoubleSide,
      gran: 0.4,
      rim: 0.25,
      pool: 0.22,
      scale: 6,
      kind: "dress",
      skirt,
    });
  const dressM = cotton("#d9837a");
  const trimM = cotton("#b9615c");
  // Light closed walking shoes of soft sand-coloured leather, pale against her skin and the path so
  // they read at dusk and at night; a darker collar and sole draw the shoe.
  const leather = flat("#cfbf9f", 0.3, 0.55);
  const trim = flat("#8a6f55", 0.15, 0.5);
  const sole = flat("#6d5644", 0.1);

  const buttons = washed(wash, ramp, {
    color: "#efe2cb",
    gran: 0.1,
    brush: 0.4,
    scale: 8,
    kind: "dress",
    skirt,
  });
  body.add(
    new THREE.Mesh(band(CUT[0][0], HEM, 64), dressM),
    // A belt of the same cotton draws the waist.
    new THREE.Mesh(band(WAIST + 0.014, WAIST - 0.016, 3, 1.035), trimM),
    new THREE.Mesh(collarGeometry(), trimM),
  );
  for (const y of [1.25, 1.18, 1.11, 1.04]) {
    // Sewn in the dress: each bends with the cloth it is on.
    const button = new THREE.SphereGeometry(0.0062, 10, 8).scale(1, 1, 0.5);
    const { x, y: up, z } = onDress(y, Math.PI / 2, 1.01);
    body.add(new THREE.Mesh(hemmed(button.translate(x, up, z)), buttons));
  }

  for (const part of body.children)
    if (part instanceof THREE.Mesh) part.customDepthMaterial = createGarmentShadow(skirt);

  const legs: Leg[] = [];
  for (const sx of [-1, 1]) {
    const limb = skinnedLimb(skinM, {
      lens: [NINON_DIMS.thigh, NINON_DIMS.shin],
      axis: -1,
      radii: [0.066, 0.061, 0.053, 0.045, 0.044, 0.048, 0.041, 0.031, 0.027],
      // The calf's round behind, the shin straight in front.
      offsets: (t) => -0.011 * Math.exp(-(((t - 0.66) / 0.1) ** 2)),
    });
    limb.mesh.position.set(sx * 0.078, NINON_DIMS.hip, 0);
    inner.add(limb.mesh);
    const [hip, knee, ankle] = limb.bones;
    // A low closed shoe in one piece, a fine collar round the ankle and a flat sole.
    ankle.add(new THREE.Mesh(shoeUpper(SHOE), leather), new THREE.Mesh(shoeSole(SHOE), sole));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0285, 0.0042, 8, 24), trim);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.011, 0);
    ankle.add(collar);
    const leg: Leg = { hip, knee, ankle, sx, prevC: 0 };
    legs.push(leg);
  }
  chest.add(
    taper(
      [V3(0, 1.255, -0.012), V3(0, 1.315, -0.002), V3(0, 1.385, 0.012)],
      [0.062, 0.044, 0.044],
      skinM,
      12,
      18,
    ),
  );
  const arms: Arm[] = [-1, 1].map((sd) => {
    const L1 = 0.255;
    const L2 = 0.225;
    const limb = skinnedLimb(skinM, {
      lens: [L1, L2],
      axis: 1,
      radii: ARM,
    });
    limb.mesh.position.set(sd * SHOULDER.x, SHOULDER.y, 0);
    chest.add(limb.mesh);
    // The sleeve rides the upper arm.
    limb.bones[0].add(new THREE.Mesh(sleeveGeometry(), dressM));
    const hand = makeHand(skinM, skinL);
    hand.scale.setScalar(1.12);
    chest.add(hand);
    const arm: Arm = {
      sd,
      L1,
      L2,
      sh: limb.bones[0],
      el: limb.bones[1],
      hand,
      S: V3(sd * SHOULDER.x, SHOULDER.y, 0),
    };
    skinArm(arm, ARM);
    return arm;
  });

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const sheet = canvas.getContext("2d");
  if (!sheet) throw new Error("mila-calebassier: 2D canvas unavailable");
  paintGreyHair(sheet, 256, rnd);
  const curls = new THREE.CanvasTexture(canvas);
  curls.colorSpace = THREE.SRGBColorSpace;
  curls.wrapS = curls.wrapT = THREE.RepeatWrapping;
  curls.repeat.set(5, 3);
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
      ear: flat(SKIN, 0.18, 0.2),
      shade: fine("#54301f"),
      hair: washed(wash, ramp, { map: curls, gran: 0.25, pool: 0.15, scale: 9, rim: 0.5 }),
      lash: fine("#22130d"),
      lid: fine("#4a2819"),
      white: fine("#efe7db"),
      iris: fine("#3b1d10"),
      pupil: fine("#080403"),
      shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
      brow: fine("#7f7870"),
      lipUpper: fine("#6b352b"),
      lipLower: fine("#824537"),
      gold: fine("#e9b949"),
    },
    SKIN,
  );
  const head = new THREE.Group();
  // Carried upright, over the shoulders.
  head.position.set(0, HEAD_Y, 0.02);
  head.add(built.head);
  chest.add(head);
  return { g, pose, inner, body, chest, head, legs, arms, skirt, face: built.face };
}
