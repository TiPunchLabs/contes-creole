import * as THREE from "three";
import { taper } from "@shared/mila/figure";
import { createRng } from "@shared/random";
import { washed, type Wash } from "@shared/garden/paint";
import { lerp } from "@shared/math";
import {
  bookPage,
  drumSkin,
  engravedShell,
  foldLine,
  gourdShell,
  painted,
  phoneScreen,
} from "./canvases";
import { fuse, fuseTinted, Masonry } from "./masonry";
import { TABLE } from "./plan";
import { chairGeometry } from "./set";
import type { Random } from "./types";

const V3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Size of a page of the songbook (metres). */
export const PAGE = { width: 0.155, height: 0.215 } as const;
/** Radius of the chacha's shell and the distance from the grip to its middle. */
export const CHACHA = { radius: 0.056, reach: 0.118 } as const;
/** The ka: radius and length. */
export const KA = { radius: 0.19, length: 0.52 } as const;

/** The drummer's low bench: height of its seat, width and depth. */
export const STOOL = { seat: 0.36, wide: 0.42, deep: 0.27 } as const;

/** The old trunk: height of the bench under it, and of the folded linen the books lie on. */
export const TRUNK = { bench: 0.18, linen: 0.46 } as const;

/** What the two open pages show. */
export type Spread = "song" | "blank" | "verse";

export interface Songbook {
  group: THREE.Group;
  /** Closed (0) to open flat (1). */
  open(k: number): void;
  /** The pages shown, the leaf being turned (0 on the right, 1 laid on the left), the line in the fold. */
  show(spread: Spread, turn: number, line: number): void;
}

export interface Props {
  group: THREE.Group;
  chacha: THREE.Group;
  /** Two more rattles, each engraved its own way, played by the guests. */
  rattles: THREE.Group[];
  book: Songbook;
  phone: THREE.Group;
  screen: THREE.MeshBasicMaterial;
  trunk: THREE.Group;
  /** What the table is laid with, in the coordinates of the terrace. */
  feast: THREE.Mesh;
  chair: THREE.Group;
  ka: THREE.Group;
  /** The low bench the drummer sits on. */
  stool: THREE.Group;
  accordion: { group: THREE.Group; stretch(half: number): void };
  /** The tray of pasties Lise works on, the one from the oven, and her fork. */
  tray: THREE.Group;
  baked: THREE.Group;
  fork: THREE.Group;
  pencil: THREE.Group;
  /** The scrap of paper that sticks out of the book (N03). */
  slip: THREE.Mesh;
}

/** A page's surface: a sheet that rises from the seam and lies down towards its edge. */
function sheetGeometry(side: number): THREE.BufferGeometry {
  const { width, height } = PAGE;
  const g = new THREE.PlaneGeometry(width, height, 14, 1);
  g.rotateX(-Math.PI / 2);
  g.translate((side * width) / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getX(i)) / width;
    p.setY(i, 0.0112 + 0.008 * Math.sin(Math.PI * Math.min(1, u * 1.15) ** 0.6));
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A meal to share: a plate at each place, three dishes down the middle, something to drink and nibble
 * for the grown-ups at one end and for the children at the other. The place of the songbook and that of
 * Lise's pasties stay free.
 */
function layTable(paint: THREE.Material): THREE.Mesh {
  const m = new Masonry();
  const ball = (name: string, x: number, y: number, z: number, r: number, flat = 1): void => {
    const g = new THREE.SphereGeometry(r, 10, 7);
    g.scale(1, flat, 1);
    g.translate(x, y, z);
    m.add(name, g);
  };
  /** Points of a heap: evenly spread over a disc, higher in the middle. */
  const heap = (n: number, r: number): [number, number, number][] =>
    Array.from({ length: n }, (_, i) => {
      const d = Math.sqrt((i + 0.5) / n);
      return [Math.cos(i * 2.4) * d * r, 1 - d * d, Math.sin(i * 2.4) * d * r];
    });

  const places: readonly (readonly [number, number, number])[] = [
    [2.55, 5.6, 1],
    [3.15, 5.6, 1],
    [3.75, 5.6, 1],
    [4.35, 5.6, 1],
    [4.95, 5.6, 1],
    [2.75, 6.2, -1],
    [3.55, 6.2, -1],
  ];
  for (const [x, z, side] of places) {
    m.post("plate", [x, 0, z], 0.012, 0.07, 0.118, 28);
    m.post("rim", [x, 0.0125, z], 0.002, 0.112, 0.112, 28);
    m.post("plate", [x, 0.0145, z], 0.002, 0.1, 0.1, 28);
    m.box("napkin", [x - side * 0.175, 0, z], [0.07, 0.008, 0.15], 0.06);
    m.box("metal", [x - side * 0.175, 0.008, z], [0.012, 0.004, 0.17], 0.06, 0);
  }

  // A salad, a gratin in its oven dish, a round loaf cut on its board.
  m.post("bowl", [2.98, 0, 5.9], 0.085, 0.075, 0.145, 26);
  heap(20, 0.115).forEach(([x, up, z], i) =>
    ball(
      i % 5 === 0 ? "tomato" : i % 5 === 3 ? "corn" : "leaf",
      2.98 + x,
      0.082 + up * 0.035,
      5.9 + z,
      i % 5 ? 0.034 : 0.022,
      0.6,
    ),
  );
  m.box("dish", [3.36, 0, 5.92], [0.24, 0.055, 0.17], 0.12);
  m.box("gratin", [3.36, 0.05, 5.92], [0.215, 0.012, 0.145], 0.12);
  heap(9, 0.075).forEach(([x, , z]) =>
    ball("crust", 3.36 + x * 1.2, 0.062, 5.92 + z * 0.8, 0.02, 0.25),
  );
  m.box("board", [4.2, 0, 5.92], [0.3, 0.014, 0.16], -0.15);
  const loaf = new THREE.SphereGeometry(0.075, 18, 12);
  loaf.scale(1.05, 0.72, 0.85);
  loaf.translate(4.14, 0.055, 5.92);
  m.add("crust", loaf);
  for (let k = 0; k < 3; k++) {
    const slice = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 18);
    slice.rotateZ(Math.PI / 2 - 0.35);
    slice.scale(1, 0.75, 1);
    slice.translate(4.235 + k * 0.028, 0.045, 5.91);
    m.add("gratin", slice);
  }

  // For the grown-ups: a carafe of sorrel cordial, stemmed glasses, olives and small toasts.
  m.post("sorrel", [2.36, 0, 5.8], 0.15, 0.052, 0.045, 20);
  m.post("clear", [2.36, 0.15, 5.8], 0.085, 0.042, 0.026, 20);
  m.post("board", [2.36, 0.235, 5.8], 0.02, 0.02, 0.022, 12);
  for (const [x, z] of [
    [2.5, 5.83],
    [2.46, 5.93],
    [2.35, 5.95],
  ]) {
    m.post("clear", [x, 0, z], 0.004, 0.03, 0.03, 16);
    m.post("clear", [x, 0, z], 0.075, 0.004, 0.004, 6);
    m.post("sorrel", [x, 0.075, z], 0.03, 0.012, 0.028, 16);
    m.post("clear", [x, 0.105, z], 0.03, 0.028, 0.03, 16);
  }
  m.box("board", [2.72, 0, 5.86], [0.19, 0.01, 0.13], 0.2);
  for (let k = 0; k < 6; k++) {
    const [x, z] = [2.665 + (k % 3) * 0.055, 5.83 + Math.floor(k / 3) * 0.055];
    m.post("gratin", [x, 0.01, z], 0.008, 0.02, 0.02, 12);
    ball(k % 2 ? "tomato" : "leaf", x, 0.022, z, 0.012, 0.7);
  }

  // For the children: orange juice, bright tumblers with a straw, a bowl of popcorn, some fruit.
  m.post("juice", [2.36, 0, 6.12], 0.13, 0.055, 0.06, 20);
  m.post("clear", [2.36, 0.13, 6.12], 0.035, 0.06, 0.064, 20);
  for (const [x, z, tone] of [
    [2.5, 6.09, "cupA"],
    [2.48, 6.2, "cupB"],
    [2.37, 6.25, "cupC"],
  ] as const) {
    m.post(tone, [x, 0, z], 0.08, 0.026, 0.032, 16);
    m.bar("china", [x - 0.008, 0.03, z], [x + 0.022, 0.13, z + 0.01], 0.0035, 6);
  }
  m.post("cupB", [3.14, 0, 6.18], 0.06, 0.06, 0.095, 22);
  heap(24, 0.078).forEach(([x, up, z], i) =>
    ball(i % 4 ? "china" : "corn", 3.14 + x, 0.06 + up * 0.03, 6.18 + z, 0.017, 0.85),
  );

  const paints: Record<string, string> = {
    china: "#fbf7ee",
    plate: "#cfe0d8",
    rim: "#c9973f",
    napkin: "#a9303a",
    metal: "#c4c9cc",
    bowl: "#d8b58a",
    leaf: "#6fa04c",
    tomato: "#d8493a",
    corn: "#f0c659",
    dish: "#4f8592",
    gratin: "#eabf72",
    crust: "#b8773c",
    board: "#a8734a",
    sorrel: "#a3203a",
    clear: "#dfe8ea",
    juice: "#f2a234",
    cupA: "#4aa7a0",
    cupB: "#ef7f5c",
    cupC: "#f3c44a",
  };
  const laid = m.build((name) => new THREE.MeshBasicMaterial({ color: paints[name] }));
  const parts = laid.children.map((o) => (o as THREE.Mesh).material as THREE.Material);
  const table = fuseTinted(laid, paint);
  for (const part of parts) part.dispose();
  return table;
}

/** Builds every object the characters handle, each with its origin where it is held or set down. */
export function createProps(
  wash: Wash,
  ramp: THREE.Texture,
  cloth: THREE.Texture,
  rnd: Random,
): Props {
  const paint = (
    color: string,
    map: THREE.Texture | null = null,
    extra: Parameters<typeof washed>[2] = {},
  ): THREE.MeshToonMaterial =>
    washed(wash, ramp, { color, map, gran: 0.25, scale: 6, brush: 0.6, rim: 0.2, ...extra });
  const twoSided = { side: THREE.DoubleSide } as const;
  const wood = paint("#b98457", null, { gran: 0.5, scale: 1.6 });
  const darkWood = paint("#7a5138", null, { gran: 0.5 });
  const bark = paint("#8a5a3a", null, { gran: 0.45 });
  const metal = paint("#c4c9cc", null, { gran: 0.1 });
  const rope = paint("#ead9b4", null, { gran: 0.2 });
  const group = new THREE.Group();

  /** A rattle: a dry gourd on a stick, held at the origin, its head up. */
  const rattle = (shell: THREE.Material, wide = 1, tall = 1.08, uneven = 0): THREE.Group => {
    const out = new THREE.Group();
    const stick = taper(
      [V3(0, -0.055, 0), V3(0, 0.02, 0), V3(0, 0.075, 0)],
      [0.0125, 0.0105, 0.012],
      darkWood,
      8,
      10,
    );
    const head = new THREE.Mesh(new THREE.SphereGeometry(CHACHA.radius, 40, 28), shell);
    // A calabash is never quite round: fuller at the bottom, dented on one side.
    const p = head.geometry.attributes.position;
    for (let i = 0; uneven > 0 && i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i) / CHACHA.radius, p.getZ(i)];
      const k = 1 - uneven * y + uneven * 0.5 * Math.sin(Math.atan2(z, x) * 2 + y * 2);
      p.setXYZ(i, x * k, p.getY(i), z * k);
    }
    head.geometry.computeVertexNormals();
    head.scale.set(wide, tall, wide);
    head.position.y = CHACHA.reach;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), darkWood);
    knob.position.y = CHACHA.reach + CHACHA.radius * tall;
    out.add(stick, head, knob);
    fuse(out, (o) => o === head);
    return out;
  };
  const chacha = rattle(paint("#ffffff", painted(512, 256, gourdShell(rnd)), { brush: 0.35 }));
  const carver = createRng(2512);
  const carved = (motif: "teeth" | "leaves"): THREE.Material =>
    paint("#ffffff", painted(512, 256, engravedShell(carver, motif)), { brush: 0.35 });
  const rattles = [
    rattle(carved("teeth"), 1.14, 1.05, 0.07),
    rattle(carved("leaves"), 0.92, 1.36, 0.13),
  ];

  // The songbook: two covers, two blocks of pages, a leaf that turns, a slip and the line in the fold.
  const cover = paint("#8a5b43", cloth, twoSided);
  const block = paint("#e9d8b0", null, twoSided);
  const page = (sheet: Parameters<typeof bookPage>[1], left = false): THREE.MeshToonMaterial =>
    paint("#ffffff", painted(320, 448, bookPage(rnd, sheet, left)), {
      ...twoSided,
      brush: 0.3,
      gran: 0.05,
      vary: 0.1,
      pool: 0,
    });
  const paper = {
    songLeft: page("song", true),
    title: page("title"),
    blankLeft: page("blank", true),
    blank: page("blank"),
    verse: page("verse"),
  };
  const bookGroup = new THREE.Group();
  const halves = [-1, 1].map((side) => {
    const hinge = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE.width + 0.008, 0.004, PAGE.height + 0.012),
      cover,
    );
    board.position.set((side * (PAGE.width + 0.006)) / 2, 0.002, 0);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE.width - 0.004, 0.006, PAGE.height - 0.004),
      block,
    );
    pages.position.set((side * PAGE.width) / 2, 0.007, 0);
    const sheet = new THREE.Mesh(sheetGeometry(side), side < 0 ? paper.songLeft : paper.blank);
    hinge.add(board, pages, sheet);
    bookGroup.add(hinge);
    return { hinge, sheet, side };
  });
  const leafGeometry = sheetGeometry(1);
  const leafRest = Float32Array.from(leafGeometry.attributes.position.array);
  const leaf = new THREE.Group();
  const recto = new THREE.Mesh(leafGeometry, paper.verse);
  recto.material = paint("#ffffff", paper.verse.map, {
    brush: 0.2,
    gran: 0.05,
    pool: 0,
    vary: 0.1,
  });
  const verso = new THREE.Mesh(
    leafGeometry,
    paint("#ffffff", paper.blankLeft.map, {
      side: THREE.BackSide,
      brush: 0.2,
      gran: 0.05,
      pool: 0,
      vary: 0.1,
    }),
  );
  leaf.add(recto, verso);
  leaf.position.y = 0.0016;
  bookGroup.add(leaf);
  const lineMaterial = new THREE.MeshBasicMaterial({
    map: painted(512, 48, foldLine(rnd)),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(PAGE.height * 0.62, 0.015), lineMaterial);
  // Written along the seam, on the rise of the blank page.
  line.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.03);
  line.position.set(0.022, 0.0212, 0.004);
  line.renderOrder = 2;
  bookGroup.add(line);
  const slip = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), paper.title);
  slip.rotation.set(-Math.PI / 2, 0, 0.12);
  slip.position.set(0.1, 0.021, -PAGE.height * 0.47);
  bookGroup.add(slip);
  const book: Songbook = {
    group: bookGroup,
    open(k) {
      // Closed, the left half lies over the right one.
      halves[0].hinge.rotation.z = -(1 - k) * (Math.PI - 0.02);
      halves[0].hinge.position.y = (1 - k) * 0.026;
      halves[0].sheet.visible = halves[1].sheet.visible = k > 0.05;
      leaf.visible &&= k > 0.9;
    },
    show(spread, turn, ink) {
      halves[0].sheet.material = turn >= 1 ? paper.blankLeft : paper.songLeft;
      halves[1].sheet.material = spread === "song" ? paper.title : paper.blank;
      leaf.visible = spread === "verse" && turn < 1;
      if (leaf.visible) {
        leaf.rotation.z = turn * Math.PI;
        // In the air the leaf bends behind the finger that carries it.
        const p = leafGeometry.attributes.position;
        const bow = Math.sin(Math.PI * turn);
        for (let i = 0; i < p.count; i++) {
          const x = leafRest[i * 3];
          const u = x / PAGE.width;
          p.setXYZ(
            i,
            x * (1 - 0.1 * bow * u),
            lerp(leafRest[i * 3 + 1], 0.004, turn) - 0.055 * bow * u * u,
            leafRest[i * 3 + 2],
          );
        }
        p.needsUpdate = true;
        leafGeometry.computeVertexNormals();
      }
      lineMaterial.opacity = ink;
      line.visible = ink > 0.01;
    },
  };

  const phone = new THREE.Group();
  const screen = new THREE.MeshBasicMaterial({ map: painted(128, 256, phoneScreen) });
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(0.074, 0.15, 0.009),
    paint("#2c3038", null, { gran: 0.05 }),
  );
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.138), screen);
  glass.position.z = 0.0052;
  phone.add(slab, glass);

  // The old trunk: boards, iron corners, a lid open on its hinge, two booklets left inside.
  const trunk = new THREE.Group();
  {
    const m = new Masonry();
    // It stands on a low bench, so that nobody has to bend to the ground.
    const b = TRUNK.bench;
    m.box("b", [0, b - 0.035, 0], [0.86, 0.035, 0.44]);
    for (const x of [-0.34, 0.34]) m.box("b", [x, 0, 0], [0.05, b - 0.035, 0.36]);
    for (const z of [-0.21, 0.21]) m.box("w", [0, b, z], [0.74, 0.34, 0.025]);
    for (const x of [-0.36, 0.36]) m.box("w", [x, b, 0], [0.025, 0.34, 0.42]);
    m.box("w", [0, b + 0.01, 0], [0.72, 0.02, 0.4]);
    for (const x of [-0.365, 0.365])
      for (const z of [-0.215, 0.215]) m.box("i", [x, b, z], [0.05, 0.35, 0.05]);
    m.box("i", [0, b + 0.24, 0.227], [0.09, 0.08, 0.02]);
    const lid = new THREE.BoxGeometry(0.76, 0.05, 0.45);
    lid.translate(0, 0.025, 0.225);
    lid.rotateX(-1.85);
    lid.translate(0, b + 0.35, -0.22);
    m.add("w", lid);
    m.box("l", [0, b + 0.05, 0], [0.69, TRUNK.linen - b - 0.05, 0.38]);
    m.box("p", [-0.2, TRUNK.linen, 0], [0.16, 0.022, 0.22], 0.2);
    m.box("c", [-0.18, TRUNK.linen + 0.022, 0.01], [0.155, 0.02, 0.215], -0.1);
    const paints: Record<string, THREE.Material> = {
      w: darkWood,
      b: wood,
      i: paint("#8d8478", null, { gran: 0.3 }),
      p: paint("#a8654c", cloth),
      c: paint("#7f8f6e", cloth),
      l: paint("#e7c9ad", cloth),
    };
    trunk.add(m.build((name) => paints[name]));
  }

  // The thirteenth chair: the same as the others, with a coral cushion to know it by.
  const chair = new THREE.Group();
  const cushion = new THREE.SphereGeometry(0.2, 24, 12);
  cushion.scale(1, 0.16, 1);
  cushion.translate(0, 0.475, 0.0);
  chair.add(
    new THREE.Mesh(chairGeometry(), wood),
    new THREE.Mesh(cushion, paint("#e0705a", cloth)),
  );

  // The ka: a barrel of staves, its skin at the end of its z axis, held by ropes and pegs.
  const ka = new THREE.Group();
  {
    const { radius, length } = KA;
    const barrel = new THREE.LatheGeometry(
      Array.from({ length: 13 }, (_, i) => {
        const u = i / 12;
        return new THREE.Vector2(
          radius * (0.86 + 0.14 * Math.sin(Math.PI * (0.12 + 0.76 * u))),
          (u - 0.5) * length,
        );
      }),
      40,
    );
    barrel.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(barrel, bark);
    bark.side = THREE.DoubleSide;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.93, 40),
      paint("#ffffff", painted(256, 256, drumSkin(rnd)), { pool: 0, brush: 0.4 }),
    );
    face.position.z = length / 2 + 0.004;
    const hoop = (z: number, r: number, thick: number, mat: THREE.Material): THREE.Mesh => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 8, 44), mat);
      ring.position.z = z;
      return ring;
    };
    ka.add(
      m,
      face,
      hoop(length / 2 - 0.004, radius * 0.94, 0.013, rope),
      hoop(length / 2 - 0.075, radius * 0.985, 0.008, darkWood),
      hoop(-length / 2 + 0.05, radius * 0.95, 0.009, darkWood),
    );
    const lace = new Masonry();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const b = a + Math.PI / 12;
      const at = (angle: number, r: number, z: number): [number, number, number] => [
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        z,
      ];
      lace.bar(
        "r",
        at(a, radius * 0.97, length / 2 - 0.01),
        at(b, radius * 1.01, length / 2 - 0.15),
        0.0045,
        5,
      );
      lace.bar(
        "r",
        at(b, radius * 1.01, length / 2 - 0.15),
        at(a + Math.PI / 6, radius * 0.97, length / 2 - 0.01),
        0.0045,
        5,
      );
    }
    ka.add(lace.build(() => rope));
    fuse(ka);
  }

  // The drummer's bench: a plank on two boards and a rail.
  const stool = new THREE.Group();
  {
    const { seat, wide, deep } = STOOL;
    const board = (w: number, h: number, d: number, x: number, y: number): THREE.Mesh => {
      const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood);
      part.position.set(x, y, 0);
      return part;
    };
    stool.add(
      board(wide, 0.035, deep, 0, seat - 0.0175),
      ...[-1, 1].map((s) =>
        board(0.032, seat - 0.035, deep * 0.86, s * (wide / 2 - 0.055), (seat - 0.035) / 2),
      ),
      board(wide - 0.11, 0.05, 0.026, 0, seat * 0.42),
    );
  }

  // The accordion: two rigid boxes, a bellows between them that alone stretches.
  const accordion = new THREE.Group();
  const lacquer = paint("#a83a34", null, { gran: 0.12, pool: 0.35 });
  const BOX = { w: 0.105, h: 0.29, d: 0.17 } as const;
  const boxes = [-1, 1].map((side) => {
    const m = new Masonry();
    m.box("red", [0, -BOX.h / 2, 0], [BOX.w, BOX.h, BOX.d]);
    m.box("trim", [side * -0.045, -BOX.h / 2 - 0.004, 0], [0.018, BOX.h + 0.008, BOX.d + 0.008]);
    m.box("trim", [side * 0.02, -0.09, BOX.d / 2], [0.05, 0.18, 0.006]);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < (side > 0 ? 3 : 2); c++) {
        const button = new THREE.SphereGeometry(0.0075, 8, 6);
        button.translate(side * 0.006 + side * c * 0.017, -0.072 + r * 0.03, BOX.d / 2 + 0.006);
        m.add("button", button);
      }
    const paints: Record<string, THREE.Material> = {
      red: lacquer,
      trim: paint("#e8d7b4", null, { gran: 0.1 }),
      button: paint("#fbf6ea", null, { gran: 0 }),
    };
    const box = m.build((name) => paints[name]);
    accordion.add(box);
    return box;
  });
  const FOLDS = 9;
  const bellows = new THREE.BufferGeometry();
  {
    const pos: number[] = [];
    const ring = (i: number): [number, number, number][] => {
      const out = i % 2 ? 1 : 0.86;
      const [y, z] = [(BOX.h / 2) * out, (BOX.d / 2) * out];
      const x = i / (FOLDS * 2) - 0.5;
      return [
        [x, -y, -z],
        [x, -y, z],
        [x, y, z],
        [x, y, -z],
      ];
    };
    for (let i = 0; i < FOLDS * 2; i++) {
      const [a, b] = [ring(i), ring(i + 1)];
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        pos.push(...a[k], ...b[k], ...a[n], ...a[n], ...b[k], ...b[n]);
      }
    }
    bellows.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    bellows.computeVertexNormals();
  }
  const pleats = new THREE.Mesh(
    bellows,
    paint("#d9a24a", null, { ...twoSided, gran: 0.2, pool: 0.45 }),
  );
  accordion.add(pleats);

  /** A tray of half-moon pasties; `raw` ones are pale, the last one waits for the fork. */
  const trayOf = (tone: string): THREE.Group => {
    const out = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.28), metal);
    plate.position.y = 0.006;
    const dough = paint(tone, null, { gran: 0.4, pool: 0.3 });
    const pasty = (x: number, z: number, turn: number): THREE.Group => {
      const p = new THREE.Group();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.047, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        dough,
      );
      dome.scale.set(1, 0.52, 0.7);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.007, 28), dough);
      edge.scale.z = 0.74;
      edge.position.y = 0.004;
      p.add(dome, edge);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.005, 0.013), dough);
        tooth.position.set(Math.cos(a) * 0.052, 0.0085, Math.sin(a) * 0.052 * 0.74);
        tooth.rotation.y = -a + Math.PI / 2;
        p.add(tooth);
      }
      p.position.set(x, 0.012, z);
      p.rotation.y = turn;
      return p;
    };
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        out.add(pasty(-0.13 + i * 0.13, -0.065 + j * 0.13, 0.2 * (i - j)));
    out.add(plate);
    fuse(out);
    return out;
  };
  const tray = trayOf("#f2dfb6");
  const baked = trayOf("#d99a4c");

  // A fork held by its handle at the origin, its teeth down.
  const fork = new THREE.Group();
  {
    const m = new Masonry();
    m.bar("m", [0, 0.05, 0], [0, -0.075, 0], 0.0042, 6);
    m.box("m", [0, -0.094, 0], [0.021, 0.022, 0.004]);
    for (let k = 0; k < 4; k++) m.box("m", [-0.0085 + k * 0.0057, -0.13, 0], [0.0026, 0.04, 0.003]);
    fork.add(m.build(() => metal));
  }

  // A pencil, its point down at the origin.
  const pencil = new THREE.Group();
  {
    const point = new THREE.Mesh(new THREE.ConeGeometry(0.0046, 0.018, 7), rope);
    point.rotation.x = Math.PI;
    point.position.y = 0.009;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0046, 0.0046, 0.12, 7),
      paint("#e0862f", null, { gran: 0.05 }),
    );
    body.position.y = 0.078;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0016, 0.006, 6), darkWood);
    lead.rotation.x = Math.PI;
    lead.position.y = 0.003;
    const end = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.012, 8),
      paint("#c9574a", null, { gran: 0 }),
    );
    end.position.y = 0.144;
    pencil.add(point, body, lead, end);
  }

  const feast = layTable(paint("#ffffff", null, { vertexColors: true, gran: 0.15 }));
  feast.position.y = TABLE.top + 0.004;
  group.add(
    feast,
    chacha,
    ...rattles,
    bookGroup,
    phone,
    trunk,
    chair,
    ka,
    stool,
    accordion,
    tray,
    baked,
    fork,
    pencil,
  );
  for (const child of group.children)
    child.traverse((o) => {
      o.frustumCulled = false;
    });
  return {
    group,
    chacha,
    rattles,
    book,
    phone,
    screen,
    trunk,
    feast,
    chair,
    ka,
    stool,
    accordion: {
      group: accordion,
      stretch(half) {
        boxes.forEach((box, i) => box.position.setX((i === 0 ? -1 : 1) * (half + BOX.w / 2)));
        pleats.scale.x = half * 2;
      },
    },
    tray,
    baked,
    fork,
    pencil,
    slip,
  };
}
