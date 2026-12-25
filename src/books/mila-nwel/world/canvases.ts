import * as THREE from "three";
import type { Random } from "./types";

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** A canvas painted once and used as a colour texture. */
export function painted(width: number, height: number, draw: Draw, repeat = false): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("mila-nwel: 2D canvas unavailable");
  draw(g, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft uneven blots over an area: nothing painted by hand is flat. */
export function blots(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  rnd: Random,
  tones: readonly string[],
  count: number,
  size: number,
  alpha = 0.12,
): void {
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = size * (0.4 + rnd());
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, tones[i % tones.length]);
    blot.addColorStop(1, "transparent");
    g.globalAlpha = alpha * (0.5 + rnd());
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.globalAlpha = 1;
}

/** Ribbed roofing sheet, pale: each roof gives it its colour. */
export const roofSheet =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#e9e9ea";
    g.fillRect(0, 0, w, h);
    blots(g, w, h, rnd, ["#8d93a3", "#ffffff", "#b9a99c"], 26, w * 0.3, 0.35);
    for (let i = 0; i < 8; i++) {
      const x = (i / 8) * w;
      g.fillStyle = "rgba(60,66,88,.42)";
      g.fillRect(x, 0, w * 0.016, h);
      g.fillStyle = "rgba(255,255,255,.4)";
      g.fillRect(x + w * 0.018, 0, w * 0.02, h);
    }
  };

/** Large pale floor tiles and their joints. */
export const floorTiles =
  (rnd: Random): Draw =>
  (g, w, h) => {
    const tones = ["#e6d8c6", "#eadfce", "#dfd0bd", "#e8dac9"];
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = tones[i * 2 + j];
        g.fillRect((i * w) / 2, (j * h) / 2, w / 2, h / 2);
      }
    blots(g, w, h, rnd, ["#b79f8a", "#fff8ec", "#a7a0ad"], 30, w * 0.22, 0.3);
    g.fillStyle = "rgba(128,108,98,.6)";
    for (const k of [0, 0.5]) {
      g.fillRect(k * w, 0, w * 0.012, h);
      g.fillRect(0, k * h, w, h * 0.012);
    }
  };

/** A living room seen through a bay: a lamp, a sofa, shelves, all in one warm wash. */
export const livingRoom =
  (rnd: Random): Draw =>
  (g, w, h) => {
    const wall = g.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, "#f7cf86");
    wall.addColorStop(0.7, "#eab068");
    wall.addColorStop(1, "#b9794a");
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.72, h * 0.36, 0, w * 0.72, h * 0.36, w * 0.5);
    glow.addColorStop(0, "rgba(255,246,206,.95)");
    glow.addColorStop(1, "rgba(255,226,150,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    // Shelves with books, a frame on the wall.
    g.fillStyle = "#a86a43";
    g.fillRect(w * 0.08, h * 0.3, w * 0.24, h * 0.022);
    g.fillRect(w * 0.08, h * 0.46, w * 0.24, h * 0.022);
    const books = ["#8c4a3c", "#5b7466", "#d98c4a", "#6b5a7c", "#c26a55"];
    for (let i = 0; i < 9; i++) {
      g.fillStyle = books[i % books.length];
      const tall = h * (0.07 + rnd() * 0.035);
      g.fillRect(w * (0.09 + i * 0.024), h * (i < 5 ? 0.3 : 0.46) - tall, w * 0.019, tall);
    }
    g.fillStyle = "#fbe9c4";
    g.fillRect(w * 0.42, h * 0.2, w * 0.13, h * 0.17);
    g.fillStyle = "#8aa287";
    g.fillRect(w * 0.44, h * 0.25, w * 0.09, h * 0.09);
    // Lamp and sofa.
    g.fillStyle = "#7c4d38";
    g.fillRect(w * 0.715, h * 0.4, w * 0.012, h * 0.4);
    g.fillStyle = "#fff6d8";
    g.beginPath();
    g.moveTo(w * 0.67, h * 0.42);
    g.lineTo(w * 0.77, h * 0.42);
    g.lineTo(w * 0.745, h * 0.3);
    g.lineTo(w * 0.695, h * 0.3);
    g.fill();
    g.fillStyle = "#94604c";
    g.beginPath();
    g.roundRect(w * 0.16, h * 0.62, w * 0.48, h * 0.26, 14);
    g.fill();
    g.fillStyle = "#c98a62";
    g.beginPath();
    g.roundRect(w * 0.13, h * 0.74, w * 0.54, h * 0.16, 12);
    g.fill();
    blots(g, w, h, rnd, ["#7a3f2a", "#fff0c4", "#c96f3c"], 26, w * 0.16, 0.2);
  };

/** The back wall of a lit kitchen: warm plaster over a band of small glazed tiles. */
export const kitchenWall =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#f7dfb0";
    g.fillRect(0, 0, w, h);
    blots(g, w, h, rnd, ["#e9b878", "#fff3d6"], 26, w * 0.2, 0.22);
    const [top, tall, side] = [h * 0.45, h * 0.24, w / 34];
    const tones = ["#7fae9c", "#6d9f90", "#93bda9", "#5f9187", "#a9cbb6", "#79a894"];
    for (let y = 0; y * side < tall; y++)
      for (let x = 0; x < 34; x++) {
        g.fillStyle = tones[Math.floor(rnd() * tones.length)];
        g.fillRect(x * side + 0.8, top + y * side + 0.8, side - 1.6, side - 1.6);
      }
  };

/** A five-pointed star. */
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void {
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = turn + (k / 10) * Math.PI * 2;
    const d = k % 2 ? r * 0.44 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}

/** Top of the Christmas cloth: small gold stars strewn on white cotton. */
export const clothTop =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#fbf7ef";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = (((i % 6) + 0.25 + 0.5 * rnd()) / 6) * w;
      const y = ((Math.floor(i / 6) + 0.25 + 0.5 * rnd()) / 6) * h;
      g.fillStyle = ["#d9a93f", "#e6bf62", "#c9962f"][i % 3];
      star(g, x, y, w * (0.009 + 0.007 * rnd()), rnd() * 6);
    }
  };

/**
 * One length of the falling side of the cloth, from the edge of the table down: stars, a swag of fir
 * and red baubles hung from a red bow, a red band under it. It joins itself on both sides.
 */
export const clothSide =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#fbf7ef";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d9a93f";
    for (const [x, y] of [
      [0.08, 0.12],
      [0.24, 0.24],
      [0.18, 0.05],
      [0.78, 0.22],
      [0.92, 0.1],
      [0.7, 0.07],
    ])
      star(g, x * w, y * h, w * 0.016, x * 9);
    /** Height of the swag: lowest between two bows. */
    const swag = (x: number): number =>
      h * (0.52 + 0.09 * Math.cos((x / w - 0.5) * Math.PI * 2) * -1);
    g.fillStyle = "#b9232b";
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) g.lineTo(x, swag(x) + h * 0.05);
    g.lineTo(w, h);
    g.fill();
    g.fillStyle = "#e0b04a";
    for (let i = 0; i < 9; i++)
      star(g, ((i + 0.5) / 9) * w, h * (0.82 + 0.1 * rnd()), w * 0.013, rnd() * 6);
    g.lineCap = "round";
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w;
      const y = swag(x) + (rnd() - 0.5) * h * 0.11;
      const a = rnd() * Math.PI * 2;
      const long = w * (0.02 + 0.022 * rnd());
      g.strokeStyle = ["#2f5a3d", "#3f7049", "#24472f", "#5a8757"][i % 4];
      g.lineWidth = 2.4;
      for (const off of [-w, 0, w]) {
        g.beginPath();
        g.moveTo(x + off, y);
        g.lineTo(x + off + Math.cos(a) * long, y + Math.sin(a) * long);
        g.stroke();
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12) * w;
      const y = swag(x) + (rnd() - 0.5) * h * 0.09;
      const r = w * (0.014 + 0.012 * rnd());
      g.fillStyle = i % 4 === 3 ? "#dba944" : "#c9252e";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,255,255,.5)";
      g.beginPath();
      g.arc(x - r * 0.3, y - r * 0.35, r * 0.26, 0, 7);
      g.fill();
    }
    // The bow: two tails, two loops, a knot.
    const [x, y, u] = [w / 2, h * 0.3, w * 0.12];
    g.fillStyle = "#b51f28";
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + side * u * 0.95, y + u * 1.65);
      g.lineTo(x + side * u * 0.5, y + u * 1.5);
      g.lineTo(x + side * u * 0.25, y + u * 1.75);
      g.fill();
    }
    for (const side of [-1, 1]) {
      g.fillStyle = "#d22c34";
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(
        x + side * u * 0.5,
        y - u,
        x + side * u * 1.5,
        y - u * 0.9,
        x + side * u * 1.25,
        y,
      );
      g.bezierCurveTo(x + side * u * 1.3, y + u * 0.6, x + side * u * 0.5, y + u * 0.5, x, y);
      g.fill();
      g.strokeStyle = "#8f161f";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + side * u * 0.2, y);
      g.quadraticCurveTo(x + side * u * 0.7, y - u * 0.3, x + side * u * 1.05, y - u * 0.2);
      g.stroke();
    }
    g.fillStyle = "#a81b24";
    g.beginPath();
    g.ellipse(x, y, u * 0.24, u * 0.3, 0, 0, 7);
    g.fill();
  };

/** Printed cotton for a dress or a headscarf: a few brush marks on a ground colour. */
export const printed =
  (rnd: Random, ground: string, marks: readonly string[]): Draw =>
  (g, w, h) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = marks[i % marks.length];
      g.globalAlpha = 0.75 + 0.25 * rnd();
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, w * 0.035, w * 0.016, rnd() * 6, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    blots(g, w, h, rnd, ["#00000055", "#ffffff"], 16, w * 0.2, 0.2);
  };

/** The faces of the old songbook. */
export type Sheet = "song" | "title" | "blank" | "verse";

/** A small star drawn by hand, one arm longer than the others: the one on the chacha. */
export function crookedStar(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  line: number,
): void {
  const arms = [1, 0.86, 1.24, 0.92, 1.06];
  const turn = -Math.PI / 2 + 0.2;
  const tip = (i: number): [number, number] => {
    const a = turn + (i * Math.PI * 2) / 5;
    return [x + Math.cos(a) * r * arms[i % 5], y + Math.sin(a) * r * arms[i % 5]];
  };
  g.lineWidth = line;
  g.lineJoin = "round";
  g.beginPath();
  [0, 2, 4, 1, 3].forEach((i, k) => (k === 0 ? g.moveTo(...tip(i)) : g.lineTo(...tip(i))));
  g.closePath();
  g.stroke();
}

/**
 * A page of the songbook. The writing is strokes no one can read: the words are in the reading
 * text, in the reader's language, and the picture never says anything else.
 */
export const bookPage =
  (rnd: Random, sheet: Sheet, left = false): Draw =>
  (g, w, h) => {
    g.fillStyle = sheet === "blank" || sheet === "verse" ? "#f4e8cc" : "#ecdcb8";
    g.fillRect(0, 0, w, h);
    blots(
      g,
      w,
      h,
      rnd,
      ["#b98f55", "#fff8e2", "#a98a62"],
      26,
      w * 0.3,
      sheet === "blank" ? 0.05 : 0.12,
    );
    g.strokeStyle = "#5a3d2c";
    g.lineCap = "round";
    /** One slanted handwritten line. */
    const line = (y: number, from: number, to: number, size: number): void => {
      let x = from * w;
      while (x < to * w) {
        const word = Math.min(to * w - x, size * (2 + rnd() * 5));
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < word; k += size * 0.55)
          g.quadraticCurveTo(
            x + k + size * 0.34,
            y - size * (0.5 + rnd() * 0.8),
            x + k + size * 0.5,
            y + (rnd() - 0.5) * size * 0.2,
          );
        g.stroke();
        x += word + size * 1.1;
      }
    };
    if (sheet === "title") {
      g.lineWidth = 3;
      line(h * 0.2, 0.2, 0.82, 17);
      g.lineWidth = 1.8;
      for (let i = 0; i < 9; i++) line(h * (0.36 + i * 0.062), 0.14, 0.55 + 0.3 * rnd(), 9);
    }
    if (sheet === "song") {
      g.lineWidth = 1.8;
      for (let v = 0; v < 3; v++)
        for (let i = 0; i < 4; i++)
          line(h * (0.12 + v * 0.29 + i * 0.056), 0.12, 0.6 + 0.28 * rnd(), 9);
    }
    if (sheet === "verse") {
      g.strokeStyle = "#39465f";
      g.lineWidth = 3.2;
      [0.26, 0.4, 0.54].forEach((y, i) => line(h * y, 0.12, [0.84, 0.76, 0.86][i], 17));
      // The dot of an i, drawn as the star of the chacha.
      crookedStar(g, w * 0.7, h * 0.455, w * 0.05, 3);
    }
    // The shade of the seam, on the spine's side.
    const [seam, inwards] = left ? [w, -w * 0.16] : [0, w * 0.16];
    const fold = g.createLinearGradient(seam, 0, seam + inwards, 0);
    fold.addColorStop(0, "rgba(96,66,40,.5)");
    fold.addColorStop(1, "rgba(96,66,40,0)");
    g.fillStyle = fold;
    g.fillRect(left ? w * 0.84 : 0, 0, w * 0.16, h);
  };

/** The tiny sentence in the fold: one slanted line along the seam, on nothing. */
export const foldLine =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.strokeStyle = "#2f1c12";
    g.lineCap = "round";
    g.lineWidth = h * 0.09;
    for (let x = w * 0.03; x < w * 0.96; x += h * 0.38) {
      if (rnd() < 0.16) continue;
      g.beginPath();
      g.moveTo(x, h * 0.62);
      g.quadraticCurveTo(x + h * 0.16, h * (0.05 + 0.3 * rnd()), x + h * 0.3, h * 0.6);
      g.stroke();
    }
  };

/** A dry gourd: straw to brown, spotted, with fine cracks, and the crooked star cut in it. */
export const gourdShell =
  (rnd: Random): Draw =>
  (g, w, h) => {
    const ground = g.createLinearGradient(0, 0, 0, h);
    ground.addColorStop(0, "#b8813d");
    ground.addColorStop(0.5, "#d9a452");
    ground.addColorStop(1, "#a06c34");
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    blots(g, w, h, rnd, ["#7e5024", "#f0c878", "#8f5c2a"], 46, w * 0.07, 0.5);
    // The star is on the middle of the shell; its cut is pale with a dark lip.
    g.strokeStyle = "#5e3818";
    crookedStar(g, w * 0.5, h * 0.5, h * 0.17, h * 0.034);
    g.strokeStyle = "#fbe6b4";
    crookedStar(g, w * 0.502, h * 0.506, h * 0.17, h * 0.016);
  };

/** Another dried calabash: browner, blotched, its engraved bands cut down to the pale flesh. */
export const engravedShell =
  (rnd: Random, motif: "teeth" | "leaves"): Draw =>
  (g, w, h) => {
    const teeth = motif === "teeth";
    const ground = g.createLinearGradient(0, 0, 0, h);
    ground.addColorStop(0, "#5b3419");
    ground.addColorStop(0.5, teeth ? "#8a5327" : "#a5692f");
    ground.addColorStop(1, "#4c2b16");
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    blots(g, w, h, rnd, ["#3f2412", "#c58a46", "#6b3d1c"], 40, w * 0.07, 0.5);
    g.strokeStyle = g.fillStyle = "#f3dcae";
    g.lineWidth = h * 0.022;
    for (const y of [0.33, 0.67]) {
      g.beginPath();
      g.moveTo(0, y * h);
      g.lineTo(w, y * h);
      g.stroke();
    }
    const count = teeth ? 12 : 8;
    const step = w / count;
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * step;
      g.beginPath();
      if (teeth) {
        g.moveTo(x - step * 0.42, h * 0.62);
        g.lineTo(x, h * 0.39);
        g.lineTo(x + step * 0.42, h * 0.62);
        g.fill();
      } else {
        g.ellipse(x, h * 0.5, step * 0.17, h * 0.12, 0.5, 0, 7);
        g.fill();
      }
    }
  };

/** A generic list on a phone's screen: lines and a bar, no logo. */
export const phoneScreen: Draw = (g, w, h) => {
  g.fillStyle = "#e9f0f6";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#6d86ac";
  g.fillRect(0, 0, w, h * 0.12);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = i === 2 ? "#e6b877" : "#b4c1d2";
    g.beginPath();
    g.roundRect(w * 0.1, h * (0.18 + i * 0.11), w * (0.8 - (i % 3) * 0.16), h * 0.055, 6);
    g.fill();
  }
};

/** The skin of the ka: stretched hide, worn pale where the hands strike. */
export const drumSkin =
  (rnd: Random): Draw =>
  (g, w, h) => {
    const skin = g.createRadialGradient(w / 2, h / 2, w * 0.06, w / 2, h / 2, w * 0.5);
    skin.addColorStop(0, "#f7e6c0");
    skin.addColorStop(0.75, "#e6cd9b");
    skin.addColorStop(1, "#b38d5c");
    g.fillStyle = skin;
    g.fillRect(0, 0, w, h);
    blots(g, w, h, rnd, ["#a9824e", "#fff6de"], 24, w * 0.14, 0.3);
  };

/** Painted boards laid flat one over the other, as on a timber house. */
export const boards =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    const count = 14;
    for (let k = 0; k < count; k++) {
      const y = (k / count) * h;
      const shade = 236 + Math.floor(rnd() * 19);
      g.fillStyle = `rgb(${shade},${shade},${shade})`;
      g.fillRect(0, y, w, h / count);
      g.fillStyle = "rgba(70,50,60,.34)";
      g.fillRect(0, y + h / count - 3, w, 3);
      g.fillStyle = "rgba(255,255,255,.6)";
      g.fillRect(0, y, w, 2);
    }
  };

/** Pierced concrete blocks, the holes left clear. */
export const claustra: Draw = (g, w, h) => {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "destination-out";
  const u = w / 12;
  for (const [x, y, a, b] of [
    [1.2, 1.2, 3.2, 3.2],
    [7.6, 1.2, 3.2, 3.2],
    [1.2, 7.6, 3.2, 3.2],
    [7.6, 7.6, 3.2, 3.2],
    [4.9, 2.6, 2.2, 2.6],
    [4.9, 6.8, 2.2, 2.6],
    [2.6, 4.9, 2.4, 2.2],
    [7, 4.9, 2.4, 2.2],
  ])
    g.fillRect(x * u, y * u, a * u, b * u);
  g.globalCompositeOperation = "source-over";
};

/** Pale planks seen along their grain: a few seams, fine wavering veins, a knot or two. */
export const woodGrain =
  (rnd: Random): Draw =>
  (g, w, h) => {
    g.fillStyle = "#fbf1e2";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const y = rnd() * h;
      const [bend, turns] = [1 + rnd() * 3, 1 + Math.floor(rnd() * 2)];
      g.strokeStyle = rnd() < 0.7 ? "#b9834f" : "#fffaf0";
      g.globalAlpha = 0.12 + rnd() * 0.22;
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath();
      // Whole turns, so that the texture repeats without a seam.
      for (let x = 0; x <= w; x += 8)
        g.lineTo(x, y + bend * Math.sin((x / w) * Math.PI * 2 * turns + i));
      g.stroke();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = "#8a5a34";
    for (const y of [0.02, 0.35, 0.69]) g.fillRect(0, y * h, w, 1.6);
    g.globalAlpha = 1;
  };
