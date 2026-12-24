import * as THREE from "three";
import {
  NINON_SHAPE,
  paintGreyHair,
  RELIEF,
  type HairCut,
  type HeadShape,
} from "@shared/garden/adult-head";
import { createMila, MILA_DIMS } from "@shared/garden/mila";
import { washed, type Wash } from "@shared/garden/paint";
import { CHILD_STEP, ELDER_STEP, type Dims, type Figure, type Step } from "@shared/garden/puppet";
import { MILA_SKIN } from "@shared/mila/figure";
import type { FaceRig } from "@shared/garden/face";
import { createRng } from "@shared/random";
import { painted, printed, type Draw } from "./canvases";
import {
  embroideredTunic,
  flowerTop,
  laceOutfit,
  letterShirt,
  linenShirt,
  liseOutfit,
  poloShirt,
  stripedShirt,
  sunShirt,
  teamShirt,
  trackLeg,
  yayaDress,
} from "./garments";
import { fuse } from "./masonry";
import { SIZE, type Name } from "./people";
import {
  addIndex,
  createPerson,
  puff,
  rigVoice,
  shell,
  type Garment,
  type Look,
  type Person,
} from "./person";
import type { Random } from "./types";

export interface Actor {
  figure: Figure;
  face: FaceRig;
  dims: Dims;
  sing(amount: number): void;
  point: Person["point"];
}

const { smoothstep } = THREE.MathUtils;

/** A grown-up's step: long, low and even, the shoulders turning against the hips. */
const ADULT_STEP: Step = {
  ...CHILD_STEP,
  front: 0.46,
  back: 0.68,
  lift: 0.015,
  strike: -0.31,
  off: 0.8,
  sway: 0.017,
  rest: 0.02,
  lean: 0.026,
  twist: 0.08,
  forward: 0.03,
  out: 0.13,
};

/** Everyone walks their own way: nobody's weight, shoulders and feet go quite like another's. */
const STEPS = {
  mila: { ...CHILD_STEP, twist: 0.085, sway: 0.012 },
  child: { ...CHILD_STEP, lift: 0.026, twist: 0.095 },
  guest: { ...CHILD_STEP, lift: 0.023, twist: 0.08, out: 0.08 },
  yaya: { ...ELDER_STEP, sway: 0.025, lean: 0.038, twist: 0.06 },
  jo: { ...ELDER_STEP, sway: 0.028, out: 0.24, lean: 0.034 },
  lise: { ...ELDER_STEP, back: 0.68, sway: 0.021, twist: 0.045, out: 0.12 },
  cousin: { ...ADULT_STEP, sway: 0.021, forward: 0.02 },
  player: { ...ADULT_STEP, out: 0.2, twist: 0.05 },
  neighbour: { ...ADULT_STEP, sway: 0.022, out: 0.08 },
  friend: { ...ADULT_STEP, sway: 0.022, out: 0.18 },
} as const satisfies Record<string, Step>;

/** Hair starting at the forehead and stopping at the ears and the nape. */
const crop =
  (thick: number, crown = thick): HairCut["full"] =>
  (v) =>
    thick + (crown - thick) * smoothstep(v.y, 0.1, 0.8);
const hairline =
  (front: number, nape = 0.36): HairCut["line"] =>
  (angle) =>
    front -
    0.18 * smoothstep(angle, 0.55, 1.15) -
    0.42 * smoothstep(angle, 1.15, 1.5) -
    nape * smoothstep(angle, 1.55, 2.9);

/** A relief with some of its features changed: `at` picks a feature by its rank in `RELIEF`. */
const features = (
  changes: Record<number, [number, number, number, number, number]>,
): HeadShape["relief"] => RELIEF.map((feature, i) => changes[i] ?? feature);

const child = (over: Partial<HeadShape>): HeadShape => ({
  ...NINON_SHAPE,
  skull: { wide: 0.08, tall: 0.103, front: 0.086, back: 0.098 },
  jaw: 0.1,
  // A child's face: rounder cheeks, a small nose, no hollow under the cheekbone.
  relief: features({
    3: [0.005, 0, -0.16, 0.1, 0.16],
    4: [0.0095, 0, -0.33, 0.12, 0.1],
    6: [0.004, 0.55, -0.3, 0.26, 0.2],
    7: [0.0018, 0.62, -0.5, 0.2, 0.18],
  }),
  fold: 0,
  foldShade: 0,
  eyes: 1.36,
  mouth: 0.95,
  earrings: false,
  detail: 0.42,
  ...over,
});

const adult = (over: Partial<HeadShape>): HeadShape => ({
  ...NINON_SHAPE,
  detail: 0.5,
  earrings: false,
  ...over,
});

/** Builds the whole cast. Only those of the page are drawn. */
export function createCast(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  rnd: Random,
): Record<Name, Actor> {
  const curls = (draw: (g: CanvasRenderingContext2D, size: number) => void): THREE.Material => {
    const map = painted(256, 256, (g, w) => draw(g, w), true);
    map.repeat.set(5, 3);
    return washed(wash, ramp, { map, gran: 0.25, pool: 0.15, scale: 9, rim: 0.5 });
  };
  const grey = curls((g, size) => paintGreyHair(g, size, rnd));
  const white = curls((g, size) => {
    paintGreyHair(g, size, rnd);
    g.globalAlpha = 0.62;
    g.fillStyle = "#f3efe6";
    g.fillRect(0, 0, size, size);
    g.globalAlpha = 1;
  });
  const dark = curls((g, size) => {
    g.fillStyle = "#1d1614";
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = ["#3a2c27", "#0f0b0a", "#4a3831"][i % 3];
      g.globalAlpha = 0.5;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(rnd() * size, rnd() * size, 3 + rnd() * 5, rnd() * 6, rnd() * 6 + 3);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  const cotton = (ground: string, marks: string[]): THREE.Texture =>
    painted(256, 256, printed(rnd, ground, marks), true);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const out = new THREE.Mesh(g, m);
    out.position.set(x, y, z);
    return out;
  };
  // Its own generator: the clothes do not change what is painted before or after them.
  const tailor = createRng(971);
  const sewn = (draw: Draw): Garment => ({ color: "#ffffff", art: painted(512, 384, draw) });
  /** The same, twice as fine: for small letters. */
  const lettered = (draw: Draw): Garment => ({ color: "#ffffff", art: painted(1024, 768, draw) });
  const make = (look: Look): Actor => {
    const person = createPerson(wash, ramp, cloth, look);
    return {
      figure: person,
      face: person.face,
      dims: person.dims,
      sing: person.sing,
      point: person.point,
    };
  };

  const built = createMila(wash, ramp, rnd);
  const milaSkin = washed(wash, ramp, {
    color: MILA_SKIN,
    gran: 0.25,
    pool: 0.25,
    scale: 9,
    brush: 0.7,
    vary: 0.15,
    rim: 0.35,
  });
  const fingers = built.arms.map((arm) => {
    fuse(arm.hand);
    return addIndex(arm.hand, milaSkin);
  });
  const hollow = washed(wash, ramp, { color: "#34110d", gran: 0, brush: 0.12, vary: 0.1 });
  const mila: Actor = {
    figure: built as Figure,
    face: built.face,
    dims: { ...MILA_DIMS, swing: 0.15, step: STEPS.mila },
    sing: rigVoice(built.face, hollow),
    point: {
      right: fingers[built.arms[0].sd < 0 ? 0 : 1],
      left: fingers[built.arms[0].sd < 0 ? 1 : 0],
    },
  };

  // Man Yaya: rounder and softer than Man Ninon, white hair drawn into a bun, a long white dress with red leaves.
  const yaya = make({
    size: SIZE.yaya,
    head: 1.02,
    girth: 1.1,
    skin: "#8a5539",
    shape: adult({
      skull: { wide: 0.081, tall: 0.108, front: 0.085, back: 0.098 },
      jaw: 0.07,
      relief: features({
        3: [0.0065, 0, -0.16, 0.12, 0.17],
        4: [0.0125, 0, -0.33, 0.145, 0.105],
        6: [0.0072, 0.56, -0.2, 0.25, 0.17],
        7: [0.0014, 0.62, -0.5, 0.2, 0.18],
      }),
      fold: 0.0032,
      foldShade: 0.34,
      eyes: 1.14,
      earrings: true,
      hair: { line: hairline(0.62, 0.3), full: crop(0.006, 0.011) },
      detail: 0.72,
    }),
    hair: white,
    brow: "#b3aca2",
    dress: { ...sewn(yayaDress), cut: "long" },
    shoes: "#b98a5e",
    step: STEPS.yaya,
    swing: 0.12,
    wear(head) {
      const bun = mesh(puff(0.047, 0.82), white, 0, 0.096, -0.066);
      bun.rotation.x = -0.5;
      const roll = mesh(new THREE.TorusGeometry(0.036, 0.013, 10, 28), white, 0, 0.082, -0.054);
      roll.rotation.x = Math.PI / 2 - 0.55;
      head.add(bun, roll);
    },
  });

  // Her grandson, Mila's cousin: a tall young man in a navy T-shirt and jeans.
  const cousin = make({
    size: SIZE.cousin,
    head: 0.95,
    girth: 0.94,
    skin: "#6a3d29",
    shape: adult({
      skull: { wide: 0.0735, tall: 0.112, front: 0.084, back: 0.1 },
      jaw: 0.14,
      fold: 0,
      foldShade: 0,
      hair: { line: hairline(0.56, 0.2), full: crop(0.005, 0.03) },
    }),
    hair: dark,
    shirt: lettered(letterShirt),
    trousers: "#7fa3c7",
    shoes: "#e9e4d8",
    cut: "trainer",
    step: STEPS.cousin,
  });

  // Monsieur Jo: white hair and beard, a blue linen shirt, sand-coloured trousers.
  const joShape = adult({
    skull: { wide: 0.0785, tall: 0.112, front: 0.086, back: 0.102 },
    jaw: 0.1,
    relief: features({
      0: [0.0052, 0.34, 0.25, 0.28, 0.09],
      4: [0.0155, 0, -0.35, 0.15, 0.115],
      5: [0.0085, 0.17, -0.395, 0.075, 0.07],
    }),
    fold: 0.0034,
    foldShade: 0.36,
    hair: { line: hairline(0.72, 0.36), full: crop(0.012, 0.02) },
  });
  const jo = make({
    size: SIZE.jo,
    head: 1.02,
    girth: 1.06,
    skin: "#5d3524",
    shape: joShape,
    hair: white,
    brow: "#d9d4ca",
    shirt: sewn(linenShirt),
    trousers: "#d3bd98",
    shoes: "#7c5a42",
    openHands: true,
    step: STEPS.jo,
    wear(head) {
      const beard = shell(
        joShape,
        (v, angle) => {
          // Full on the chin, thin up the jaw until it joins the hair at the temples.
          const low = smoothstep(
            -v.y,
            0.3 - 0.62 * smoothstep(angle, 0.75, 1.3),
            0.56 - 0.62 * smoothstep(angle, 0.75, 1.3),
          );
          const sides = 1 - smoothstep(angle, 1.35, 1.6);
          const lips = 1 - Math.exp(-(((v.x / 0.27) ** 2 + ((v.y + 0.6) / 0.075) ** 2) ** 2));
          return v.z > -0.1 ? low * sides * lips : 0;
        },
        (v) => 0.007 + 0.009 * smoothstep(-v.y, 0.6, 0.95),
      );
      head.add(mesh(beard, white));
    },
  });

  // Madame Lise: a headscarf knotted on the side, a cream T-shirt, a burgundy skirt and an apron.
  const liseShape = adult({
    skull: { wide: 0.077, tall: 0.108, front: 0.084, back: 0.098 },
    jaw: 0.12,
    relief: features({
      4: [0.0118, 0, -0.34, 0.13, 0.1],
      6: [0.0066, 0.6, -0.14, 0.22, 0.14],
      8: [0.0078, 0, -0.6, 0.32, 0.13],
    }),
    fold: 0.0016,
    foldShade: 0.18,
    earrings: true,
    hair: null,
    detail: 0.6,
  });
  const scarf = washed(wash, ramp, {
    map: cotton("#cf5b45", ["#f0b44a", "#f7e6c6", "#8c3a4a"]),
    side: THREE.DoubleSide,
    gran: 0.3,
    pool: 0.2,
    scale: 8,
    rim: 0.4,
  });
  const lise = make({
    size: SIZE.lise,
    head: 1.02,
    girth: 1.05,
    skin: "#7a452e",
    shape: liseShape,
    hair: scarf,
    dress: { ...sewn(liseOutfit), cut: "straight" },
    shoes: "#9a6a3f",
    cut: "sandal",
    step: STEPS.lise,
    wear(head) {
      const wrap = shell(
        liseShape,
        (v, angle) =>
          smoothstep(
            v.y - (0.42 - 0.3 * smoothstep(angle, 0.7, 1.4) - 0.3 * smoothstep(angle, 1.6, 2.8)),
            -0.02,
            0.07,
          ),
        (v) => 0.013 + 0.012 * smoothstep(v.y, 0.2, 0.9) + 0.003 * Math.sin(v.y * 24 + v.x * 7),
      );
      head.add(mesh(wrap, scarf));
      for (const [turn, size] of [
        [0.5, 1],
        [-0.7, 0.8],
      ]) {
        const ear = mesh(new THREE.SphereGeometry(0.036 * size, 16, 10), scarf, 0.052, 0.112, 0.03);
        ear.scale.set(0.5, 1.15, 0.3);
        ear.rotation.z = turn - 0.3;
        ear.position.x += Math.sin(-turn) * 0.022;
        ear.position.y += 0.018;
        head.add(ear);
      }
      head.add(mesh(new THREE.SphereGeometry(0.018, 12, 10), scarf, 0.05, 0.102, 0.032));
    },
  });

  // The accordionist: a straw hat, a moustache, a white embroidered tunic.
  const playerShape = adult({
    skull: { wide: 0.076, tall: 0.11, front: 0.085, back: 0.1 },
    jaw: 0.04,
    relief: features({
      3: [0.011, 0, -0.16, 0.1, 0.18],
      4: [0.0128, 0, -0.37, 0.12, 0.1],
      10: [0.0085, 0, -0.9, 0.36, 0.11],
    }),
    fold: 0.002,
    foldShade: 0.22,
    hair: { line: hairline(0.5, 0.3), full: crop(0.006) },
  });
  const player = make({
    size: SIZE.player,
    head: 0.98,
    girth: 1.02,
    skin: "#70412b",
    shape: playerShape,
    hair: grey,
    brow: "#3a302b",
    shirt: sewn(embroideredTunic),
    sleeves: { cloth: "#fdfbf5", cuff: "#2c3140" },
    trousers: "#5a5468",
    shoes: "#6d4d39",
    step: STEPS.player,
    wear(head, { flat }) {
      const straw = flat("#e2c487");
      const hat = new THREE.LatheGeometry(
        [
          [0.001, 0.105],
          [0.05, 0.103],
          [0.074, 0.092],
          [0.083, 0.02],
          [0.088, 0.004],
          [0.13, -0.008],
          [0.158, -0.002],
          [0.159, 0.003],
          [0.13, -0.001],
          [0.089, 0.012],
        ].map(([r, y]) => new THREE.Vector2(r, y)),
        44,
      );
      const crown = mesh(hat, straw, 0, 0.056, -0.008);
      straw.side = THREE.DoubleSide;
      crown.scale.z = 1.12;
      crown.rotation.x = -0.14;
      const band = mesh(
        new THREE.CylinderGeometry(0.0855, 0.0885, 0.02, 40, 1, true),
        flat("#8a4a3c"),
        0,
        0.076,
        -0.01,
      );
      band.scale.z = 1.12;
      band.rotation.x = -0.14;
      const lip = shell(
        playerShape,
        (v) => (v.z > 0 ? Math.exp(-(((v.x / 0.3) ** 2 + ((v.y + 0.5) / 0.052) ** 2) ** 2)) : 0),
        () => 0.006,
      );
      head.add(crown, band, mesh(lip, grey));
    },
  });

  // The three children of the courtyard, each their own size, hair and colour.
  const boy = make({
    size: SIZE.boy,
    head: 1.34,
    girth: 0.92,
    skin: "#7d4a31",
    shape: child({ hair: { line: hairline(0.52, 0.2), full: crop(0.006, 0.014) } }),
    hair: dark,
    shirt: sewn(teamShirt),
    shorts: "#4c6a86",
    shoes: "#d4503f",
    cut: "trainer",
    step: STEPS.child,
  });
  const tall = make({
    size: SIZE.tall,
    head: 1.22,
    girth: 0.88,
    skin: "#5f3725",
    shape: child({ eyes: 1.26, hair: { line: hairline(0.56, 0.3), full: crop(0.006, 0.01) } }),
    hair: dark,
    shirt: { ...sewn(stripedShirt), cut: "short" },
    shorts: "#26385a",
    bag: "#e2673f",
    shoes: "#3d8f97",
    cut: "high",
    step: STEPS.child,
    wear(head, { flat }) {
      // Long braids gathered at the nape.
      const bead = flat("#e8b04c");
      for (let k = -2; k <= 2; k++) {
        const x = k * 0.022;
        const braid = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x, 0.03, -0.1),
          new THREE.Vector3(x * 1.3, -0.05, -0.118),
          new THREE.Vector3(x * 1.5, -0.14, -0.1),
        ]);
        head.add(new THREE.Mesh(new THREE.TubeGeometry(braid, 10, 0.0105, 7), dark));
        head.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), bead, x * 1.5, -0.145, -0.1));
      }
    },
  });
  const small = make({
    size: SIZE.small,
    head: 1.5,
    girth: 0.95,
    skin: "#8c5a3c",
    shape: child({ hair: { line: hairline(0.5, 0.3), full: crop(0.02, 0.034) } }),
    hair: dark,
    shirt: sewn(sunShirt),
    shorts: "#d9634a",
    shoes: "#3fa79c",
    cut: "sandal",
    step: STEPS.child,
  });

  // The child at the gate: one high round puff, a yellow band, a black top and a lace skirt.
  const guest = make({
    size: SIZE.guest,
    head: 1.44,
    girth: 0.94,
    skin: "#7b4a33",
    shape: child({ eyes: 1.4, hair: { line: hairline(0.6, 0.3), full: crop(0.005, 0.009) } }),
    hair: dark,
    dress: { ...sewn(laceOutfit(tailor)), cut: "flared" },
    sleeves: "none",
    shoes: "#dfe3e6",
    cut: "trainer",
    step: STEPS.guest,
    wear(head, { flat }) {
      const top = mesh(puff(0.064), dark, 0, 0.138, -0.028);
      const band = mesh(
        new THREE.TorusGeometry(0.036, 0.011, 8, 24),
        flat("#f0b63e"),
        0,
        0.096,
        -0.018,
      );
      band.rotation.x = Math.PI / 2 - 0.2;
      head.add(top, band);
    },
  });

  // Two of the first guests.
  const neighbour = make({
    size: SIZE.neighbour,
    head: 1,
    skin: "#6f4029",
    shape: adult({
      jaw: 0.13,
      fold: 0.001,
      foldShade: 0.1,
      earrings: true,
      detail: 0.42,
      hair: { line: hairline(0.55, 0.36), full: crop(0.03, 0.05) },
    }),
    hair: dark,
    shirt: { ...sewn(flowerTop), cut: "short" },
    sleeves: "none",
    trousers: "#2f6db0",
    bag: "#7a4a30",
    shoes: "#3b2d28",
    cut: "sandal",
    step: STEPS.neighbour,
  });
  const friend = make({
    size: SIZE.friend,
    head: 0.96,
    girth: 1.08,
    skin: "#83512f",
    shape: adult({
      skull: { wide: 0.079, tall: 0.11, front: 0.085, back: 0.1 },
      jaw: 0.03,
      fold: 0.0018,
      foldShade: 0.2,
      detail: 0.42,
      hair: { line: hairline(0.76, 0.2), full: crop(0.006) },
    }),
    hair: grey,
    brow: "#4a403b",
    shirt: sewn(poloShirt),
    trousers: "#26304a",
    legs: painted(64, 16, trackLeg),
    shoes: "#6b5140",
    step: STEPS.friend,
  });

  return { mila, yaya, cousin, jo, lise, player, boy, tall, small, guest, neighbour, friend };
}
