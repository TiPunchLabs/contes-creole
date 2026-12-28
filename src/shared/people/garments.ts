// The clothes of the quarter, each painted flat in one piece. Marks and numbers are invented: no real
// brand appears on them.

import type { Draw } from "./canvases";
import type { Random } from "./types";

/** Share of a garment's canvas, from its foot, that covers the body; the sleeves take the rest. */
export const GARMENT_BODY = 0.86;

/** A garment laid flat: its canvas, and where its front and its back are on it. */
interface Flat {
  g: CanvasRenderingContext2D;
  w: number;
  /** Heights of the collar and of the hem. */
  top: number;
  hem: number;
  front: number;
  back: number;
}

/**
 * A garment painted in one piece, once round the body: ground colour, sleeves with their cuff, then
 * what `draw` puts on it.
 */
export const garment =
  (ground: string, sleeve: string, cuff: string, draw: (f: Flat) => void): Draw =>
  (g, w, h) => {
    const top = h * (1 - GARMENT_BODY);
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    draw({ g, w, top, hem: h, front: w * 0.75, back: w * 0.25 });
    g.fillStyle = sleeve;
    g.fillRect(0, 0, w, top - 1);
    g.fillStyle = cuff;
    g.fillRect(0, 0, w, top * 0.42);
  };

/** A height on a garment, 0 at the collar and 1 at the hem. */
const down = ({ top, hem }: Flat, k: number): number => top + (hem - top) * k;

/** Horizontal bands of a garment: colour, from, to. */
const bands = (f: Flat, list: readonly (readonly [string, number, number])[]): void => {
  for (const [color, a, b] of list) {
    f.g.fillStyle = color;
    f.g.fillRect(0, down(f, a), f.w, down(f, b) - down(f, a));
  }
};

/** A hibiscus seen from the front. */
function hibiscus(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: string,
  heart: string,
  turn = 0,
): void {
  g.fillStyle = petal;
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * Math.PI * 2) / 5;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.52, r * 0.52, r * 0.36, a, 0, 7);
    g.fill();
  }
  g.fillStyle = heart;
  g.beginPath();
  g.arc(x, y, r * 0.2, 0, 7);
  g.fill();
}

/** A long leaf with its rib. */
function frond(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  turn: number,
  color: string,
  rib: string,
): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-r, 0);
  g.quadraticCurveTo(0, -r * 0.62, r, 0);
  g.quadraticCurveTo(0, r * 0.62, -r, 0);
  g.fill();
  g.strokeStyle = rib;
  g.lineWidth = Math.max(1.5, r * 0.07);
  g.beginPath();
  g.moveTo(-r * 0.9, 0);
  g.lineTo(r * 0.85, 0);
  g.stroke();
  g.restore();
}

/** An invented mark: a sun over two waves. */
function sunMark(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  sun: string,
  sea: string,
): void {
  g.fillStyle = sun;
  g.beginPath();
  g.arc(x, y, r * 0.62, Math.PI, 0);
  g.fill();
  g.strokeStyle = sun;
  g.lineWidth = r * 0.13;
  for (let k = 1; k < 6; k++) {
    const a = Math.PI + (k * Math.PI) / 6;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    g.stroke();
  }
  g.strokeStyle = sea;
  g.lineWidth = r * 0.17;
  for (const k of [0.2, 0.5]) {
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      g.lineTo(x + (u * 2 - 1) * r, y + r * (k + 0.08 * Math.sin(u * Math.PI * 5)));
    }
    g.stroke();
  }
}

/** Spots spread over a garment, in staggered rows. */
const spread = (f: Flat, across: number, rows: number, from = 0): [number, number, number][] =>
  Array.from({ length: across * rows }, (_, i) => {
    const row = Math.floor(i / across);
    return [
      ((i % across) + 0.25 + 0.5 * (row % 2)) * (f.w / across),
      down(f, from + ((row + 0.5) / rows) * (1 - from)),
      i,
    ];
  });

/** A team shirt: raglan navy sleeves, a white band and the number 97 in front and behind. */
export const teamShirt = garment("#ef7a35", "#24406b", "#fff3df", (f) => {
  bands(f, [
    // The shoulders are of the sleeves' colour: one yoke from arm to arm.
    ["#24406b", 0, 0.16],
    ["#fff3df", 0.33, 0.68],
    ["#24406b", 0.3, 0.33],
    ["#24406b", 0.68, 0.71],
  ]);
  f.g.fillStyle = "#24406b";
  f.g.textAlign = "center";
  f.g.textBaseline = "middle";
  f.g.font = `900 ${(f.hem - f.top) * 0.33}px sans-serif`;
  for (const x of [f.front, f.back]) f.g.fillText("97", x, down(f, 0.515));
});

/** A T-shirt with a large sun over the sea on the chest. */
export const sunShirt = garment("#f3f0e2", "#1f8f8c", "#f3f0e2", (f) => {
  bands(f, [
    ["#1f8f8c", 0, 0.14],
    ["#1f8f8c", 0.86, 1],
    ["#f2a93b", 0.83, 0.86],
  ]);
  for (const x of [f.front, f.back])
    sunMark(f.g, x, down(f, 0.5), f.w * 0.115, "#ef6a4c", "#1f8f8c");
});

/** The strap of a bag worn across, from the right shoulder to the left hip, in front and behind. */
const strap = ({ g, w, top, hem, front, back }: Flat, color: string): void => {
  g.strokeStyle = color;
  g.lineWidth = w * 0.014;
  for (const [from, to] of [
    [front - w * 0.075, front + w * 0.085],
    [back + w * 0.075, back - w * 0.17],
  ]) {
    g.beginPath();
    g.moveTo(from, top);
    g.lineTo(to, hem);
    g.stroke();
  }
};

/** A white T-shirt with fine navy stripes, tucked in navy shorts. */
export const stripedShirt = garment("#fbf7ee", "#fbf7ee", "#26385a", (f) => {
  bands(f, [
    ["#26385a", 0, 0.05],
    ...Array.from({ length: 8 }, (_, i) => ["#26385a", 0.12 + i * 0.1, 0.152 + i * 0.1] as const),
    ["#26385a", 0.9, 1],
  ]);
});

/** A young man's navy T-shirt with the initials of TiPunchLabs, who make these books: a wink. */
export const letterShirt = garment("#22304f", "#22304f", "#22304f", (f) => {
  const { g, w } = f;
  g.fillStyle = "#f5693f";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `900 ${w * 0.115}px serif`;
  g.fillText("TPL", f.front, down(f, 0.33));
  for (const [x, y, size] of [
    [f.front, 0.49, 0.038],
    [f.back, 0.34, 0.042],
  ] as const) {
    g.font = `800 ${w * size}px sans-serif`;
    g.fillText("TiPunchLabs", x, down(f, y));
  }
  g.strokeStyle = "#f5693f";
  g.lineWidth = w * 0.005;
  g.beginPath();
  g.arc(f.front + w * 0.145, down(f, 0.23), w * 0.013, 0, 7);
  g.stroke();
  sunMark(g, f.back, down(f, 0.2), w * 0.04, "#f5693f", "#f5693f");
});

/** A pale polo shirt: soft collar, buttoned placket, coral edges. */
export const poloShirt = garment("#dfe3e6", "#dfe3e6", "#e86a4a", (f) => {
  const { g, w } = f;
  bands(f, [
    ["#f6f4ee", 0, 0.085],
    ["#e86a4a", 0.085, 0.1],
  ]);
  g.fillStyle = "#c9d0d5";
  g.fillRect(f.front - w * 0.013, down(f, 0.06), w * 0.026, down(f, 0.36) - down(f, 0.06));
  g.fillStyle = "#22304f";
  for (const k of [0.14, 0.22, 0.3]) {
    g.beginPath();
    g.arc(f.front, down(f, k), w * 0.006, 0, 7);
    g.fill();
  }
  sunMark(g, f.front + w * 0.075, down(f, 0.33), w * 0.024, "#e86a4a", "#22304f");
});

/** Row of dark embroidered lozenges, down from (x, y): `n` of them, each `r` high and wide. */
function lozenges(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  n: number,
  ink: string,
): void {
  for (let k = 0; k < n; k++) {
    const cy = y + (k + 0.5) * r * 2;
    for (const [size, color] of [
      [1, ink],
      [0.62, "#fdfbf5"],
      [0.36, ink],
    ] as const) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x, cy - r * size);
      g.lineTo(x + r * size, cy);
      g.lineTo(x, cy + r * size);
      g.lineTo(x - r * size, cy);
      g.fill();
    }
  }
}

/** The musician's white tunic: an embroidered band beside the open collar, small buttons. */
export const embroideredTunic = garment("#fdfbf5", "#fdfbf5", "#fdfbf5", (f) => {
  const { g, w } = f;
  const ink = "#2c3140";
  bands(f, [
    [ink, 0.045, 0.058],
    ["#ddd8cb", 0.965, 0.975],
  ]);
  const r = w * 0.021;
  const tall = down(f, 0.02) + r * 12;
  for (const s of [-1, 1]) lozenges(g, f.front + s * w * 0.048, down(f, 0.05), r, 6, ink);
  g.fillStyle = ink;
  for (const s of [-1, 1])
    for (const k of [0.02, 0.076])
      g.fillRect(f.front + s * w * k - 1, down(f, 0.05), 2, tall - down(f, 0.05));
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    g.arc(f.front, down(f, 0.12 + k * 0.09), w * 0.006, 0, 7);
    g.fill();
  }
  lozenges(g, f.back, down(f, 0.05), r, 3, ink);
});

/** Monsieur Jo's blue linen shirt: a collar, a buttoned front, fine pleats sewn on each side. */
export const linenShirt = garment("#6f9cc9", "#6f9cc9", "#5b87b5", (f) => {
  const { g, w } = f;
  g.fillStyle = "#8db4da";
  for (let k = 0; k < 60; k++) g.fillRect((k * w) / 60, f.top, w / 210, f.hem - f.top);
  g.fillStyle = "#4d78a6";
  for (const middle of [f.front, f.back])
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++)
        g.fillRect(middle + s * w * (0.07 + k * 0.012), down(f, 0.1), 2, f.hem - f.top);
  bands(f, [
    ["#86aed6", 0, 0.085],
    ["#4d78a6", 0.085, 0.097],
  ]);
  g.fillStyle = "#86aed6";
  g.fillRect(f.front - w * 0.016, down(f, 0.05), w * 0.032, f.hem);
  g.fillStyle = "#4d78a6";
  g.fillRect(f.front + w * 0.016, down(f, 0.05), 1.5, f.hem);
  g.fillStyle = "#f6f1e4";
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.arc(f.front, down(f, 0.16 + k * 0.14), w * 0.0065, 0, 7);
    g.fill();
  }
});

/** Leaves in a star, as on a cassava or a breadfruit twig. */
function leafStar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  turn: number,
  color: string,
  rib: string,
): void {
  for (let k = 0; k < 5; k++) {
    const a = turn + (k * Math.PI * 2) / 5;
    const [mx, my] = [x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58];
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(mx, my, r * 0.5, r * 0.27, a, 0, 7);
    g.fill();
    g.strokeStyle = rib;
    g.lineWidth = Math.max(1.2, r * 0.05);
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2);
    g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    g.stroke();
  }
}

/** Man Yaya's long white dress: large red and peach leaves, crossed over the chest, belted. */
export const yayaDress = garment("#fdf8f0", "#fdf8f0", "#d8402f", (f) => {
  const { g, w } = f;
  const waist = 0.36;
  const red = "#d8402f";
  const peach = "#f0ab86";
  // The cloth opens at the side seams as she walks: no leaf there.
  for (let row = 0; row < 7; row++)
    for (const half of [0, 0.5])
      (row % 2 ? [0.3, 0.7] : [0.2, 0.5, 0.8]).forEach((k, i) => {
        const first = row % 2 === 0 && i !== 1;
        const r = w * (first ? 0.058 : 0.05);
        const [x, y] = [(half + k / 2) * w, down(f, 0.1 + row * 0.14)];
        leafStar(g, x, y, r, i + row * 0.7, first ? red : peach, first ? "#f7c6ae" : "#fdf8f0");
      });
  // The two sides of the bodice cross in front.
  g.strokeStyle = red;
  g.lineWidth = w * 0.007;
  g.beginPath();
  g.moveTo(f.front + w * 0.07, f.top);
  g.lineTo(f.front - w * 0.055, down(f, waist));
  g.moveTo(f.front - w * 0.07, f.top);
  g.lineTo(f.front, down(f, waist * 0.46));
  g.stroke();
  bands(f, [
    [red, waist, waist + 0.035],
    [red, 0.985, 1],
  ]);
});

/** Madame Lise: a cream T-shirt tucked in a gathered burgundy skirt, under a linen apron. */
export const liseOutfit = garment("#f8ecd8", "#f8ecd8", "#e9d6b8", (f) => {
  const { g, w } = f;
  const waist = 0.43;
  bands(f, [
    ["#e9d6b8", 0, 0.035],
    ["#8f2238", waist, 1],
  ]);
  g.fillStyle = "#6f162a";
  for (let k = 0; k < 40; k++)
    g.fillRect(((k + 0.5) * w) / 40, down(f, waist), 2, (f.hem - f.top) * (k % 3 ? 0.09 : 0.2));
  const linen = "#8fb0a0";
  g.fillStyle = linen;
  const box = (x: number, a: number, b: number, half: number, r: number): void => {
    g.beginPath();
    g.roundRect(x - half, down(f, a), half * 2, down(f, b) - down(f, a), r);
    g.fill();
  };
  box(f.front, 0.15, waist + 0.02, w * 0.085, 8);
  box(f.front, waist - 0.02, 0.86, w * 0.16, 14);
  g.fillRect(0, down(f, waist - 0.02), w, (f.hem - f.top) * 0.03);
  for (const s of [-1, 1]) {
    g.fillRect(f.front + s * w * 0.066 - w * 0.011, f.top, w * 0.022, down(f, 0.17) - f.top);
    g.fillRect(f.back + s * w * 0.05 - w * 0.011, f.top, w * 0.022, down(f, waist) - f.top);
  }
  g.fillStyle = "#76998a";
  box(f.front, 0.54, 0.68, w * 0.075, 6);
  g.fillStyle = "#f4ead2";
  g.fillRect(f.front - w * 0.075, down(f, 0.54), w * 0.15, 3);
});

/** The neighbour's sleeveless top: pink and white flowers on black, a frill at the waist, a bag. */
export const flowerTop = garment("#1f1d28", "#1f1d28", "#1f1d28", (f) => {
  const { g, w } = f;
  for (const [x, y, i] of spread(f, 9, 6)) {
    if (i % 4 === 3) frond(g, x, y, w * 0.03, i * 1.3, "#5f8f6b", "#1f1d28");
    else
      hibiscus(g, x, y, w * (i % 2 ? 0.034 : 0.026), i % 2 ? "#ff6fa3" : "#fbe9ee", "#c22f63", i);
  }
  bands(f, [
    ["#1f1d28", 0, 0.04],
    ["#1f1d28", 0.72, 0.745],
  ]);
  strap(f, "#8a5638");
});

/** The new friend: a black top tucked in a full skirt, periwinkle under black lace flowers. */
export const laceOutfit = (rnd: Random): Draw =>
  garment("#23222c", "#23222c", "#23222c", (f) => {
    const { g, w } = f;
    const waist = 0.42;
    bands(f, [["#7f9fe6", waist, 1]]);
    // Lighter and darker folds, then the lace: open flowers joined by fine stems.
    for (let k = 0; k < 26; k++) {
      g.fillStyle = k % 2 ? "#a9c0f5" : "#6484d0";
      g.globalAlpha = 0.5;
      g.fillRect(((k + rnd() * 0.5) * w) / 26, down(f, waist), w / 70, f.hem);
    }
    g.globalAlpha = 1;
    const ink = "#23222c";
    for (const [x, y, i] of spread(f, 11, 5, waist + 0.03)) {
      hibiscus(g, x, y, w * 0.032, ink, "#a9c0f5", i + rnd());
      frond(g, x + w * 0.045, y + w * 0.012, w * 0.019, 0.6 + (i % 3), ink, "#7f9fe6");
      g.strokeStyle = ink;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + w * 0.03, y + w * 0.05, x + w * 0.045, y + w * 0.075);
      g.stroke();
    }
    bands(f, [
      [ink, waist - 0.01, waist + 0.03],
      [ink, 0.955, 1],
    ]);
    // The lace ends in small scallops.
    g.fillStyle = ink;
    for (let k = 0; k < 40; k++) {
      g.beginPath();
      g.arc(((k + 0.5) * w) / 40, down(f, 0.955), w / 84, 0, 7);
      g.fill();
    }
  });
/** The leg of tracksuit trousers, half way round (its outer side at the left): two white stripes. */
export const trackLeg: Draw = (g, w, h) => {
  g.fillStyle = "#26304a";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#f4f1ea";
  g.fillRect(0, 0, w * 0.05, h);
  g.fillRect(w * 0.1, 0, w * 0.06, h);
};
