// The local craft of the market: bottles of punch with their madras caps, necklaces hung from wooden
// racks, straw hats, baskets and little heaps of spice; and a pigeon by the little tree.

import * as THREE from "three";
import { painted } from "@shared/people/canvases";
import { bar, box, lump, mesh, scatter, type Kit, type P3 } from "../kit";

/** The stalls that carry craft: their middle and what lies on them. */
export const CRAFT_STALLS = [
  { x: 6.2, z: 0, wares: "punch", own: true },
  { x: 6.2, z: -3.2, wares: "necklaces", own: false },
  { x: 6.2, z: -6.4, wares: "baskets", own: false },
  { x: -4, z: 0, wares: "punch", own: true },
] as const;

const PUNCH = ["#f3e6c4", "#f08a1d", "#d8455f", "#8a4a1e", "#f2c230", "#8fae3a", "#b3243a"];
const BEADS = ["#e8b73a", "#c4302b", "#f4efe2", "#2f7d6d", "#e8b73a", "#3b4f9a", "#e06a2c"];

/** Where the seller holds a necklace out to his customer: the middle of its top. */
export const SHOWN: P3 = [5.3, 1.34, -3.3];

/** A madras check: bands of warm colours crossing. */
function plaid(ground: string, a: string, b: string): THREE.Texture {
  return painted(256, 256, (g, w) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, w);
    for (const [color, at, wide] of [
      [a, 20, 34],
      [b, 78, 12],
      ["#ffffff", 100, 5],
    ] as const) {
      g.fillStyle = color;
      g.globalAlpha = 0.65;
      for (let k = at; k < w; k += 128) {
        g.fillRect(k, 0, wide, w);
        g.fillRect(0, k, w, wide);
      }
    }
    g.globalAlpha = 1;
  });
}

export interface Crafts {
  update(time: number): void;
}

export function buildCrafts(kit: Kit, group: THREE.Group, top: number): Crafts {
  const { paint, rnd } = kit;
  const wood = paint("#8a623c");
  const straw = paint("#d9b970");
  const madras = [paint("#c4302b"), paint("#e8b73a"), paint("#2f6d8a")];
  const label = paint("#fbf6e6");
  const cloths = [
    paint("#ffffff", { map: plaid("#2f5fa8", "#1d3c74", "#e8b73a"), side: THREE.DoubleSide }),
    paint("#ffffff", { map: plaid("#e8a52a", "#c4302b", "#2f7d4a"), side: THREE.DoubleSide }),
  ];
  /** A cloth over a stall, hanging a little over its front. */
  const cloth = (x: number, z: number, k: number): void => {
    box(group, cloths[k % 2], [x, top, z + 0.02], [1.94, 0.008, 0.82]);
    box(group, cloths[k % 2], [x, top - 0.24, z + 0.43], [1.94, 0.25, 0.008]);
  };
  const tag = paint("#3fc9a8");
  const price = (x: number, y: number, z: number): void => {
    bar(group, wood, [x, y - 0.1, z], [x, y, z], 0.005);
    mesh(group, new THREE.CircleGeometry(0.055, 10), tag, [x, y + 0.04, z + 0.008]);
  };

  const glass = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.042, 0],
      [0.045, 0.02],
      [0.045, 0.15],
      [0.018, 0.2],
      [0.016, 0.26],
      [0.019, 0.27],
      [0, 0.27],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    14,
  );
  const punch = PUNCH.map((c) => paint(c));
  const bottles = (x: number, z: number): void => {
    // Two rows, the back one on a little step.
    box(group, wood, [x, top, z - 0.17], [1.6, 0.09, 0.18]);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 13; i++) {
        const at: P3 = [x - 0.72 + i * 0.12, top + (row ? 0 : 0.09), z - 0.17 + row * 0.25];
        const k = (i + row * 3) % PUNCH.length;
        mesh(group, glass, punch[k], at);
        mesh(group, new THREE.CylinderGeometry(0.047, 0.047, 0.055, 14, 1, true), label, [
          at[0],
          at[1] + 0.09,
          at[2],
        ]);
        mesh(group, new THREE.ConeGeometry(0.034, 0.04, 10), madras[(i + row) % 3], [
          at[0],
          at[1] + 0.285,
          at[2],
        ]);
      }
  };

  const bead = new THREE.SphereGeometry(1, 8, 6);
  const beadPaint = paint("#ffffff");
  /** A rack of two posts and a bar, necklaces hanging from it. */
  const necklaces = (x: number, z: number): void => {
    for (const s of [-1, 1])
      bar(group, wood, [x + s * 0.62, top, z], [x + s * 0.62, 1.72, z], 0.025);
    bar(group, wood, [x - 0.66, 1.7, z], [x + 0.66, 1.7, z], 0.022);
    const each = 34;
    scatter(group, bead, beadPaint, 8 * each, (i, d, color) => {
      const n = Math.floor(i / each);
      const a = ((i % each) / each) * Math.PI * 2;
      const long = 0.2 + (n % 3) * 0.09;
      d.position.set(
        x - 0.52 + n * 0.15 + Math.sin(a) * 0.055,
        1.68 - long + Math.cos(a) * long,
        z + 0.02 + (n % 2) * 0.02,
      );
      d.scale.setScalar(0.017);
      color.set(BEADS[(n + (i % 5 === 0 ? 2 : 0)) % BEADS.length]);
    });
  };

  const basket = (x: number, y: number, z: number, r: number): void => {
    mesh(group, new THREE.CylinderGeometry(r, r * 0.72, r * 1.1, 18, 1, true), wood, [
      x,
      y + r * 0.55,
      z,
    ]);
    mesh(
      group,
      new THREE.TorusGeometry(r, r * 0.12, 6, 24),
      straw,
      [x, y + r * 1.1, z],
      [Math.PI / 2, 0, 0],
    );
  };
  const hat = (x: number, y: number, z: number): void => {
    mesh(group, new THREE.CylinderGeometry(0.17, 0.18, 0.015, 24), straw, [x, y, z]);
    mesh(group, new THREE.CylinderGeometry(0.085, 0.105, 0.09, 20), straw, [x, y + 0.05, z]);
    mesh(group, new THREE.CylinderGeometry(0.108, 0.11, 0.025, 20), madras[0], [x, y + 0.025, z]);
  };
  const baskets = (x: number, z: number): void => {
    [-0.65, -0.3, 0.05].forEach((dx, i) => {
      basket(x + dx, top, z, 0.14);
      // Spices heaped in each.
      mesh(group, lump(0.11, rnd, 0.25, 1), paint(["#c4502a", "#d9a020", "#6e4a2c"][i]), [
        x + dx,
        top + 0.15,
        z,
      ]).scale.y = 0.55;
    });
    for (let i = 0; i < 4; i++) hat(x + 0.55, top + 0.01 + i * 0.05, z - 0.05);
    hat(x + 0.85, top + 0.01, z + 0.18);
  };

  for (const [i, { x, z, wares }] of CRAFT_STALLS.entries()) {
    cloth(x, z, i);
    if (wares !== "baskets") {
      price(x - 0.4, top + 0.42, z + 0.3);
      price(x + 0.45, top + 0.42, z + 0.3);
    }
    if (wares === "punch") bottles(x, z);
    else if (wares === "necklaces") {
      necklaces(x + 0.2, z - 0.3);
      bottles(x, z + 0.04);
    } else baskets(x, z);
  }
  // The necklace held out: a loop of beads hanging from the seller's two hands.
  scatter(group, bead, beadPaint, 40, (i, d, color) => {
    const a = (i / 40) * Math.PI * 2;
    d.position.set(SHOWN[0] + Math.sin(a) * 0.1, SHOWN[1] - 0.14 + Math.cos(a) * 0.14, SHOWN[2]);
    d.scale.setScalar(0.019);
    color.set(BEADS[i % 4 === 0 ? 1 : 0]);
  });
  // Parasols over the sellers, red crates at the foot of the stalls.
  const pole = paint("#b9bcc0");
  for (const [x, z, color] of [
    [-5, -4.8, "#c8303a"],
    [-5.1, -11.2, "#f2c22e"],
    [5.2, -9.6, "#1f8f86"],
    [-5, -17.6, "#c8303a"],
  ] as const) {
    bar(group, pole, [x, 0, z], [x, 2.65, z], 0.022);
    mesh(
      group,
      new THREE.ConeGeometry(1.15, 0.42, 12, 1, true),
      paint(color, { side: THREE.DoubleSide }),
      [x, 2.6, z],
    );
  }
  const crate = paint("#c4362e");
  const slot = paint("#7a1f1c");
  for (const [x, z, high] of [
    [-4.95, -2.4, 3],
    [-3.3, -8.9, 2],
    [4.55, -5.6, 2],
    [-4.8, 0.8, 2],
  ])
    for (let k = 0; k < high; k++) {
      box(group, crate, [x, k * 0.2, z], [0.46, 0.18, 0.34]);
      box(group, slot, [x, k * 0.2 + 0.07, z + 0.172], [0.36, 0.04, 0.004]);
    }
  // Big baskets and hats set down on the paving before the craft stalls.
  for (const [x, z] of [
    [5.5, 0.75],
    [6.75, -2.45],
    [-3.3, 0.75],
  ]) {
    basket(x, 0, z, 0.24);
    hat(x, 0.27, z);
  }

  const grey = paint("#8b8f99");
  const neck = paint("#4f6a70");
  const beak = paint("#d98a5a");
  // One, pecking at the foot of the little tree.
  const bird = new THREE.Group();
  bird.position.set(0.3, 0, -10.2);
  bird.rotation.y = -0.9;
  mesh(bird, new THREE.SphereGeometry(0.075, 14, 10), grey, [0, 0.11, 0]).scale.set(
    0.85,
    0.8,
    1.35,
  );
  mesh(bird, new THREE.ConeGeometry(0.045, 0.11, 8), grey, [0, 0.12, -0.13], [-1.75, 0, 0]);
  for (const s of [-1, 1]) bar(bird, beak, [s * 0.025, 0, 0], [s * 0.025, 0.06, 0], 0.007);
  const head = new THREE.Group();
  head.userData.stirs = true;
  head.position.set(0, 0.14, 0.07);
  mesh(head, new THREE.SphereGeometry(0.042, 10, 8), neck, [0, 0.035, 0.015]);
  mesh(head, new THREE.ConeGeometry(0.012, 0.04, 6), beak, [0, 0.03, 0.068], [Math.PI / 2, 0, 0]);
  bird.add(head);
  group.add(bird);

  return {
    update(time) {
      head.rotation.x = Math.max(0, Math.sin(time * 3.1)) * 1.3;
    },
  };
}
