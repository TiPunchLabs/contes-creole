import * as THREE from "three";
import { breath } from "@shared/breath";
import { hairline } from "@shared/garden/adult-head";
import { washed, type Wash } from "@shared/garden/paint";
import { CHILD_STEP, ELDER_STEP, type Step, type Supple } from "@shared/garden/puppet";
import { actorOf, milaActor, type Actor } from "@shared/people/actor";
import { adult, crop, curls, darkCurls } from "@shared/people/heads";
import { paintGreyHair } from "@shared/garden/adult-head";
import { HEROINE_SIZE, heroineLook } from "@shared/people/heroine";
import { createPerson, puff, type Look } from "@shared/people/person";
import type { Random } from "@shared/people/types";
import { createRng } from "@shared/random";

export type { Actor };

/** Everyone who appears in the tale. */
export const NAMES = [
  "naila",
  "seller",
  "mother",
  "mila",
  "vendorA",
  "vendorB",
  "vendorC",
  "walkerA",
  "walkerB",
  "touristB",
  "touristC",
  "touristD",
  "artisanA",
  "artisanB",
  "shopper",
  "touristE",
] as const;
export type Name = (typeof NAMES)[number];

/** Size of each against the adult measures (1 is 1.60 m tall). */
export const SIZE = {
  naila: HEROINE_SIZE,
  seller: 0.99,
  mother: 1.03,
  vendorA: 1.02,
  vendorB: 1,
  vendorC: 1.06,
  walkerA: 1.08,
  walkerB: 0.98,
  touristB: 1,
  touristC: 1.1,
  touristD: 1.02,
  artisanA: 1,
  artisanB: 1.04,
  shopper: 1.01,
  touristE: 1.02,
} as const;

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

const BACK: Supple = {
  low: 0.8,
  high: 1.12,
  round: 0.4,
  back: 0.24,
  turn: 0.06,
  drop: 0.028,
  rest: 13,
  stance: { ahead: 0.06, lean: 0.06 },
};

/** Builds the whole cast; only those of the page are drawn. */
export async function createCast(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  rnd: Random,
): Promise<Record<Name, Actor>> {
  const dark = darkCurls(wash, ramp, rnd);
  const grey = curls(wash, ramp, (g, size) => paintGreyHair(g, size, rnd));
  const paint = (color: string): THREE.Material =>
    washed(wash, ramp, { color, gran: 0.25, scale: 8, rim: 0.35 });
  const make = (look: Look): Actor => actorOf(createPerson(wash, ramp, cloth, look));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const out = new THREE.Mesh(g, m);
    out.position.set(x, y, z);
    return out;
  };

  const naila = make(heroineLook(SIZE.naila, dark, createRng(971)));

  await breath();
  // The seller of winds: short greying hair, glasses, a petrol blue blouse, unhurried.
  const seller = make({
    size: SIZE.seller,
    head: 1.04,
    girth: 1.12,
    skin: "#8a5539",
    shape: adult({
      skull: { wide: 0.081, tall: 0.108, front: 0.085, back: 0.098 },
      jaw: 0.07,
      corner: 0.004,
      chin: 0.0085,
      cheek: 0.0088,
      nose: { bridge: 0.011, tip: 0.0205, wide: 0.148, wing: 0.0098 },
      fold: 0.0028,
      foldShade: 0.3,
      eyes: 1.28,
      earrings: true,
      hair: { line: hairline(0.58), full: crop(0.012, 0.022) },
      detail: 0.72,
    }),
    hair: grey,
    brow: "#5a524a",
    shirt: { color: "#1f6170", cut: "shirt" },
    trousers: "#3b4a5c",
    shoes: "#7c5a42",
    cut: "sandal",
    step: ELDER_STEP,
    supple: { ...BACK, round: 0.45 },
    wear(head) {
      const rim = paint("#241c22");
      for (const x of [-0.033, 0.033])
        head.add(mesh(new THREE.TorusGeometry(0.021, 0.0032, 8, 28), rim, x, -0.006, 0.097));
      head.add(mesh(new THREE.BoxGeometry(0.022, 0.0045, 0.0045), rim, 0, 0.004, 0.1));
      for (const x of [-0.055, 0.055]) {
        const arm = mesh(new THREE.BoxGeometry(0.0045, 0.0045, 0.082), rim, x * 1.3, -0.002, 0.055);
        arm.rotation.y = x > 0 ? 0.28 : -0.28;
        head.add(arm);
      }
    },
  });

  const bun =
    (material: THREE.Material, radius = 0.046) =>
    (head: THREE.Group): void => {
      head.add(mesh(puff(radius, 0.85), material, 0, 0.082, -0.078));
    };
  const grown = (
    size: number,
    skin: string,
    hair: THREE.Material,
    shirt: string,
    trousers: string,
    wear?: Look["wear"],
    bag?: string,
  ): Look => ({
    size,
    head: 1,
    skin,
    shape: adult({
      eyes: 1.3,
      earrings: false,
      detail: 0.4,
      hair: { line: hairline(0.6), full: crop(0.012, 0.02) },
    }),
    hair,
    shirt: { color: shirt, cut: "shirt" },
    trousers,
    shoes: "#5d4436",
    step: ADULT_STEP,
    supple: BACK,
    wear,
    bag,
  });

  await breath();
  const mother = make({
    ...grown(SIZE.mother, "#7d4a31", dark, "#f3ede2", "#3f648c", bun(dark), "#c28f34"),
    shoes: "#d9d4c8",
    cut: "trainer",
  });
  await breath();
  const vendorA = make(
    grown(
      SIZE.vendorA,
      "#6a3d29",
      paint("#e0a23a"),
      "#c4556a",
      "#4f5a78",
      bun(paint("#e0a23a"), 0.07),
    ),
  );
  await breath();
  const vendorB = make(grown(SIZE.vendorB, "#70412b", grey, "#f1efe8", "#2f3f66"));
  const vendorC = make(
    grown(
      SIZE.vendorC,
      "#83512f",
      paint("#c85a2e"),
      "#d9a441",
      "#57503f",
      bun(paint("#c85a2e"), 0.06),
    ),
  );
  await breath();
  const walkerA = make(grown(SIZE.walkerA, "#5d3524", dark, "#a9cbe0", "#2e3447"));
  const walkerB = make(grown(SIZE.walkerB, "#8c5a3c", dark, "#d9654f", "#e8dcc4", bun(dark)));

  // Visitors dressed as holidaymakers: tee shirts, shorts, trainers, a bag across the shoulder, a
  // cap or bare head, sunglasses, a telephone to take pictures.
  const sunglasses = (head: THREE.Group): void => {
    const glass = paint("#23252c");
    for (const x of [-0.033, 0.033])
      head.add(mesh(new THREE.BoxGeometry(0.042, 0.024, 0.006), glass, x, -0.008, 0.099));
    head.add(mesh(new THREE.BoxGeometry(0.026, 0.004, 0.004), glass, 0, 0, 0.101));
    for (const x of [-0.07, 0.07])
      head.add(mesh(new THREE.BoxGeometry(0.004, 0.004, 0.085), glass, x, -0.002, 0.058));
  };
  const capWhite = (head: THREE.Group): void => {
    const felt = paint("#f4f2ea");
    const dome = mesh(
      new THREE.SphereGeometry(0.098, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      felt,
      0,
      0.052,
      -0.008,
    );
    dome.scale.set(1, 0.75, 1.08);
    head.add(dome, mesh(new THREE.BoxGeometry(0.1, 0.008, 0.075), felt, 0, 0.058, 0.115));
  };
  const straw = (head: THREE.Group): void => {
    for (const [top, bottom, high, y, color] of [
      [0.17, 0.175, 0.012, 0.07, "#d9b970"],
      [0.082, 0.102, 0.075, 0.11, "#d9b970"],
      [0.101, 0.104, 0.02, 0.088, "#8a5a34"],
    ] as const)
      head.add(mesh(new THREE.CylinderGeometry(top, bottom, high, 28), paint(color), 0, y, -0.015));
  };
  /** A rucksack on the back, its two straps over the shoulders. */
  const backpack = (actor: Actor, size: number, color: string): void => {
    const chest = actor.figure.chest ?? actor.figure.body;
    const bag = mesh(puff(0.13, 1.2), paint(color), 0, 1.08 * size, -0.19 * size);
    bag.scale.z = 0.65;
    chest.add(bag);
    for (const x of [-0.09, 0.09])
      chest.add(
        mesh(new THREE.BoxGeometry(0.03, 0.3, 0.012), paint(color), x * size, 1.17 * size, 0.118),
      );
  };
  /** Long hair falling to the shoulders. */
  const longHair =
    (color: string) =>
    (head: THREE.Group): void => {
      const locks = paint(color);
      const back = mesh(new THREE.SphereGeometry(0.095, 20, 16), locks, 0, -0.055, -0.052);
      back.scale.set(1.12, 1.5, 0.62);
      head.add(back);
      for (const x of [-0.082, 0.082]) {
        const lock = mesh(new THREE.SphereGeometry(0.035, 12, 12), locks, x, -0.07, -0.005);
        lock.scale.set(0.8, 2.3, 0.9);
        head.add(lock);
      }
    };
  const wears =
    (...items: ((head: THREE.Group) => void)[]) =>
    (head: THREE.Group): void =>
      items.forEach((item) => item(head));
  const phone = (head: THREE.Group): void => {
    head.add(mesh(new THREE.BoxGeometry(0.15, 0.076, 0.012), paint("#25262b"), 0, -0.012, 0.19));
    head.add(mesh(new THREE.SphereGeometry(0.01, 10, 8), paint("#9aa4b0"), 0.052, 0.01, 0.198));
  };
  const visitor = (
    size: number,
    skin: string,
    hair: string,
    tee: string,
    shorts: string,
    wear: Look["wear"],
    bag: string,
  ): Look => ({
    ...grown(size, skin, paint(hair), tee, shorts, wear, bag),
    trousers: undefined,
    shorts,
    shoes: "#f2f0ea",
    cut: "trainer",
  });
  await breath();
  const touristB = make(
    visitor(
      SIZE.touristB,
      "#f4ccb2",
      "#e0b35a",
      "#20b2aa",
      "#3f6aa0",
      wears(longHair("#e0b35a"), phone),
      "#e8647c",
    ),
  );
  await breath();
  const touristC = make(
    visitor(SIZE.touristC, "#eabb9c", "#4a3426", "#f5f5f2", "#c4552f", capWhite, "#2a2c33"),
  );
  const touristD = make(
    visitor(
      SIZE.touristD,
      "#f6d0b8",
      "#b0682f",
      "#7b5fc0",
      "#2f3440",
      wears(longHair("#b0682f"), sunglasses),
      "#f0b83e",
    ),
  );

  // The craft sellers in their madras head ties, and a woman doing her shopping.
  await breath();
  const artisanA = make(
    grown(
      SIZE.artisanA,
      "#7a4630",
      paint("#c4302b"),
      "#f4efe2",
      "#b0452f",
      bun(paint("#e8b73a"), 0.07),
    ),
  );
  const artisanB = make(grown(SIZE.artisanB, "#5f3826", paint("#f0ead8"), "#e8b73a", "#35506e"));
  await breath();
  const shopper = make(
    grown(SIZE.shopper, "#87553a", dark, "#3f8f6a", "#e3d3b0", bun(dark), "#b98a4e"),
  );

  // A visitor at the necklaces.
  await breath();
  const touristE = make(
    visitor(
      SIZE.touristE,
      "#f2c7ab",
      "#6a4228",
      "#f0a8b8",
      "#7fa6c8",
      wears(longHair("#6a4228"), straw, sunglasses),
      "#7a5230",
    ),
  );

  backpack(touristC, SIZE.touristC, "#f0b32e");
  backpack(touristB, SIZE.touristB, "#8a8f98");
  backpack(touristE, SIZE.touristE, "#8f2f4a");

  await breath();
  const mila = milaActor(wash, ramp, rnd);

  return {
    naila,
    seller,
    mother,
    mila,
    vendorA,
    vendorB,
    vendorC,
    walkerA,
    walkerB,
    touristB,
    touristC,
    touristD,
    artisanA,
    artisanB,
    shopper,
    touristE,
  };
}
