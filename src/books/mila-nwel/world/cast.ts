import * as THREE from "three";
import { breath } from "@shared/breath";
import {
  hairline,
  NINON_SHAPE,
  paintGreyHair,
  type HairCut,
  type HeadShape,
} from "@shared/garden/adult-head";
import { createMila, MILA_DIMS } from "@shared/garden/mila";
import { washed, type Wash } from "@shared/garden/paint";
import {
  CHILD_STEP,
  ELDER_STEP,
  type Dims,
  type Figure,
  type Step,
  type Supple,
} from "@shared/garden/puppet";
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

/** A back that bends from the waist to under the arms (adult measures); each moves it their own way. */
const BACK: Supple = {
  low: 0.8,
  high: 1.12,
  round: 0.4,
  back: 0.24,
  turn: 0.07,
  drop: 0.028,
  rest: 13,
  stance: { ahead: 0.06, lean: 0.06 },
};
const SUPPLE = {
  child: { ...BACK, turn: 0.1, drop: 0.022, rest: 7.4 },
  guest: { ...BACK, turn: 0.09, drop: 0.024, rest: 9.7 },
  yaya: { ...BACK, round: 0.46, turn: 0.06, drop: 0.036, rest: 14 },
  jo: { ...BACK, round: 0.45, turn: 0.05, drop: 0.034, rest: 16 },
  lise: { ...BACK, turn: 0.075, drop: 0.04, rest: 12 },
  cousin: { ...BACK, turn: 0.06, drop: 0.026, rest: 11 },
  player: { ...BACK, turn: 0.055, drop: 0.026, rest: 12.6 },
  neighbour: { ...BACK, turn: 0.085, drop: 0.036, rest: 10.4 },
  friend: { ...BACK, turn: 0.055, drop: 0.024, rest: 13.7 },
} as const satisfies Record<keyof typeof STEPS, Supple>;

/** Hair starting at the forehead and stopping at the ears and the nape. */
const crop =
  (thick: number, crown = thick): HairCut["full"] =>
  (v) =>
    thick + (crown - thick) * smoothstep(v.y, 0.1, 0.8);

const child = (over: Partial<HeadShape>): HeadShape => ({
  ...NINON_SHAPE,
  // A child's face: a high forehead over low wide eyes, round cheeks, a short nose, a small chin.
  skull: { wide: 0.081, tall: 0.103, front: 0.084, back: 0.098 },
  jaw: 0.14,
  corner: 0.0012,
  chin: 0.0068,
  brow: 0.001,
  cheek: 0.0072,
  hollow: 0,
  nose: { bridge: 0.0052, tip: 0.0142, wide: 0.115, wing: 0.0062 },
  lips: 0.0052,
  plan: { eyes: -0.05, brows: 0.17, nose: -0.43, mouth: -0.63, apart: 0.43 },
  fold: 0,
  foldShade: 0,
  eyes: 1.5,
  mouth: 0.92,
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
export async function createCast(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  rnd: Random,
): Promise<Record<Name, Actor>> {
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
    dims: MILA_DIMS,
    sing: rigVoice(built.face, hollow),
    point: {
      right: fingers[built.arms[0].sd < 0 ? 0 : 1],
      left: fingers[built.arms[0].sd < 0 ? 1 : 0],
    },
  };

  await breath();
  // Man Yaya: rounder and softer than Man Ninon, white hair drawn into a bun, a long white dress with red leaves.
  const yaya = make({
    size: SIZE.yaya,
    head: 1.02,
    girth: 1.1,
    skin: "#8a5539",
    shape: adult({
      skull: { wide: 0.081, tall: 0.108, front: 0.085, back: 0.098 },
      jaw: 0.07,
      corner: 0.004,
      chin: 0.0085,
      cheek: 0.0088,
      hollow: 0.0012,
      nose: { bridge: 0.011, tip: 0.0205, wide: 0.148, wing: 0.0098 },
      fold: 0.0032,
      foldShade: 0.34,
      eyes: 1.26,
      earrings: true,
      hair: { line: hairline(0.62), full: crop(0.006, 0.011) },
      detail: 0.72,
    }),
    hair: white,
    brow: "#b3aca2",
    dress: { ...sewn(yayaDress), cut: "long" },
    shoes: "#b98a5e",
    step: STEPS.yaya,
    supple: SUPPLE.yaya,
    swing: 0.12,
    wear(head) {
      const bun = mesh(puff(0.047, 0.82), white, 0, 0.096, -0.066);
      bun.rotation.x = -0.5;
      const roll = mesh(new THREE.TorusGeometry(0.036, 0.013, 10, 28), white, 0, 0.082, -0.054);
      roll.rotation.x = Math.PI / 2 - 0.55;
      head.add(bun, roll);
    },
  });

  await breath();
  // Her grandson, Mila's cousin: a tall young man in a navy T-shirt and jeans.
  const cousin = make({
    size: SIZE.cousin,
    head: 0.95,
    girth: 0.94,
    skin: "#6a3d29",
    shape: adult({
      skull: { wide: 0.0735, tall: 0.112, front: 0.084, back: 0.1 },
      jaw: 0.14,
      corner: 0.006,
      chin: 0.0115,
      brow: 0.0042,
      cheek: 0.005,
      nose: { bridge: 0.0125, tip: 0.0205, wide: 0.132, wing: 0.0088 },
      fold: 0,
      foldShade: 0,
      hair: { line: hairline(0.56), full: crop(0.005, 0.03) },
    }),
    hair: dark,
    shirt: lettered(letterShirt),
    trousers: "#7fa3c7",
    shoes: "#e9e4d8",
    cut: "trainer",
    step: STEPS.cousin,
    supple: SUPPLE.cousin,
  });

  // Monsieur Jo: white hair and beard, a blue linen shirt, sand-coloured trousers.
  const joShape = adult({
    skull: { wide: 0.0785, tall: 0.112, front: 0.086, back: 0.102 },
    jaw: 0.1,
    corner: 0.006,
    chin: 0.0105,
    brow: 0.0056,
    nose: { bridge: 0.0145, tip: 0.0235, wide: 0.152, wing: 0.011 },
    fold: 0.0034,
    foldShade: 0.36,
    hair: { line: hairline(0.72), full: crop(0.012, 0.02) },
  });
  await breath();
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
    supple: SUPPLE.jo,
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
          return low * sides * lips * smoothstep(v.z, -0.12, 0.12);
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
    corner: 0.0044,
    cheek: 0.0078,
    nose: { bridge: 0.011, tip: 0.0195, wide: 0.134, wing: 0.0088 },
    lips: 0.0076,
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
  await breath();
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
    supple: SUPPLE.lise,
    wear(head) {
      const wrap = shell(
        liseShape,
        (v, angle) =>
          smoothstep(
            v.y - (0.42 - 0.3 * smoothstep(angle, 0.7, 1.4) - 0.72 * smoothstep(angle, 1.6, 2.4)),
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
    jaw: 0.1,
    corner: 0.006,
    chin: 0.0125,
    brow: 0.0046,
    nose: { bridge: 0.0148, tip: 0.0218, wide: 0.134, wing: 0.0094 },
    fold: 0.002,
    foldShade: 0.22,
    hair: { line: hairline(0.5), full: crop(0.006) },
  });
  await breath();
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
    supple: SUPPLE.player,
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

  await breath();
  // The three children of the courtyard, each their own size, hair and colour.
  const boy = make({
    size: SIZE.boy,
    head: 1.34,
    girth: 0.92,
    skin: "#7d4a31",
    shape: child({ hair: { line: hairline(0.52), full: crop(0.006, 0.014) } }),
    hair: dark,
    shirt: sewn(teamShirt),
    shorts: "#4c6a86",
    shoes: "#d4503f",
    cut: "trainer",
    step: STEPS.child,
    supple: SUPPLE.child,
  });
  await breath();
  const tall = make({
    size: SIZE.tall,
    head: 1.22,
    girth: 0.88,
    skin: "#5f3725",
    shape: child({ eyes: 1.4, hair: { line: hairline(0.56), full: crop(0.006, 0.01) } }),
    hair: dark,
    shirt: { ...sewn(stripedShirt), cut: "short" },
    shorts: "#26385a",
    shoes: "#3d8f97",
    cut: "high",
    step: STEPS.child,
    supple: SUPPLE.child,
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
  await breath();
  const small = make({
    size: SIZE.small,
    head: 1.5,
    girth: 0.95,
    skin: "#8c5a3c",
    shape: child({ hair: { line: hairline(0.5), full: crop(0.02, 0.034) } }),
    hair: dark,
    shirt: sewn(sunShirt),
    shorts: "#d9634a",
    shoes: "#3fa79c",
    cut: "sandal",
    step: STEPS.child,
    supple: SUPPLE.child,
  });

  await breath();
  // The child at the gate: one high round puff, a yellow band, a black top and a lace skirt.
  const guest = make({
    size: SIZE.guest,
    head: 1.44,
    girth: 0.94,
    skin: "#7b4a33",
    shape: child({ eyes: 1.54, hair: { line: hairline(0.6), full: crop(0.005, 0.009) } }),
    hair: dark,
    dress: { ...sewn(laceOutfit(tailor)), cut: "flared" },
    sleeves: "none",
    shoes: "#dfe3e6",
    cut: "trainer",
    step: STEPS.guest,
    supple: SUPPLE.guest,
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

  await breath();
  // Two of the first guests.
  const neighbour = make({
    size: SIZE.neighbour,
    head: 1,
    skin: "#6f4029",
    shape: adult({
      jaw: 0.13,
      cheek: 0.0074,
      nose: { bridge: 0.0095, tip: 0.0182, wide: 0.122, wing: 0.0078 },
      lips: 0.0072,
      eyes: 1.34,
      fold: 0.001,
      foldShade: 0.1,
      earrings: true,
      detail: 0.42,
      hair: { line: hairline(0.55), full: crop(0.03, 0.05) },
    }),
    hair: dark,
    shirt: { ...sewn(flowerTop), cut: "short" },
    sleeves: "none",
    trousers: "#2f6db0",
    bag: "#7a4a30",
    shoes: "#3b2d28",
    cut: "sandal",
    step: STEPS.neighbour,
    supple: SUPPLE.neighbour,
  });
  await breath();
  const friend = make({
    size: SIZE.friend,
    head: 0.96,
    girth: 1.08,
    skin: "#83512f",
    shape: adult({
      skull: { wide: 0.079, tall: 0.11, front: 0.085, back: 0.1 },
      jaw: 0.1,
      corner: 0.0058,
      chin: 0.0118,
      brow: 0.005,
      nose: { bridge: 0.0135, tip: 0.0215, wide: 0.148, wing: 0.0102 },
      fold: 0.0018,
      foldShade: 0.2,
      detail: 0.42,
      hair: { line: hairline(0.76), full: crop(0.006) },
    }),
    hair: grey,
    brow: "#4a403b",
    shirt: sewn(poloShirt),
    trousers: "#26304a",
    legs: painted(64, 16, trackLeg),
    shoes: "#6b5140",
    step: STEPS.friend,
    supple: SUPPLE.friend,
  });

  return { mila, yaya, cousin, jo, lise, player, boy, tall, small, guest, neighbour, friend };
}
