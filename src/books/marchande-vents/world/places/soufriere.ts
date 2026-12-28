// La Soufrière from the foot of its dome, after the references of the kit: ravines down the flanks,
// rock needles on the crest, low vegetation, the tarred path to the boulder. The relief never
// moves: the magic is in the clouds alone.

import * as THREE from "three";
import { clamp, lerp } from "@shared/math";
import { bar, lump, mesh, type Kit } from "../kit";
import { bushes, puffSprite, puffTexture } from "./land";
import { weathered } from "./rocks";
import type { Place } from "./types";

const DOME = { x: 3, z: -62, radius: 46, height: 19 } as const;

/** Height of the dome over a point of its plan (metres). */
function domeAt(x: number, z: number): number {
  const dx = x - DOME.x;
  const dz = z - DOME.z;
  const a = Math.atan2(dz, dx);
  const r = Math.hypot(dx, dz) / (DOME.radius * (1 + 0.08 * Math.sin(a * 3 + 1)));
  if (r >= 1) return 0;
  const crest = DOME.height * Math.min(1, ((1 - r) / 0.78) ** 1.05);
  const ravine = Math.abs(Math.sin(a * 13 + 2.2 * Math.sin(a * 5) + r * 3)) ** 0.35;
  const rough =
    Math.sin(dx * 0.63) * Math.sin(dz * 0.71) * 0.7 + Math.sin(dx * 1.9 + dz * 1.3) * 0.25;
  return Math.max(0, crest - (1 - ravine) * 2.1 * Math.sin(r * Math.PI) + rough * (1 - r));
}

/** Where the path runs, as x for a distance z. */
const pathAt = (z: number): number => -1.3 + Math.sin(z * 0.16) * 1.6;

export function createSoufriere(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;

  const terrain = (
    w: number,
    d: number,
    cz: number,
    nx: number,
    nz: number,
    height: (x: number, z: number) => number,
    tint: (x: number, y: number, z: number, out: THREE.Color) => void,
  ): void => {
    const g = new THREE.PlaneGeometry(w, d, nx, nz);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, cz);
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const y = height(x, z);
      p.setY(i, y);
      tint(x, y, z, color);
      colors.set([color.r, color.g, color.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    mesh(
      group,
      g,
      paint("#ffffff", {
        vertexColors: true,
        map: sheet("#eeeeea", ["#ffffff", "#9a9a80", "#c8c6a8"]),
      }),
    ).receiveShadow = true;
  };
  const grass = new THREE.Color("#8cab34");
  const deep = new THREE.Color("#3f5f26");
  const rock = new THREE.Color("#7d7058");
  const earth = new THREE.Color("#8a817c");
  terrain(100, 80, DOME.z + 14, 230, 190, domeAt, (x, y, z, out) => {
    const up = clamp((y - DOME.height * 0.68) / 4, 0, 1);
    const patch = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) * Math.sin(z * 0.55);
    const hollow = clamp((domeAt(x + 0.9, z) + domeAt(x - 0.9, z)) / 2 - y, 0, 1);
    out.copy(grass).lerp(deep, clamp(patch * 0.6 + hollow * 1.6, 0, 1));
    out.lerp(rock, up * (0.7 + 0.3 * patch));
  });
  // The near ground: grass and the tarred path, which widens where the walkers stop.
  terrain(
    60,
    34,
    -6,
    200,
    110,
    () => 0.01,
    (x, _y, z, out) => {
      const wide = 2.6 * clamp((-7 - z) / 4, 0, 1) * clamp((z + 21) / 3, 0, 1);
      const off = Math.abs(x - pathAt(z)) - 0.06 * Math.sin(z * 2.3 + x) - wide;
      out.copy(deep).lerp(grass, 0.5 + 0.5 * Math.sin(x * 2.1) * Math.sin(z * 1.7));
      out.lerp(earth, clamp((1.25 - off) / 0.35, 0, 1));
    },
  );

  // The rocks of the crest, worn round; one pinnacle stands above them.
  const stone = paint("#c4ad94", { vertexColors: true });
  for (const [dx, h, r, taper] of [
    [-10.5, 7.4, 1.6, 0.55],
    [-7.6, 2, 2.2, 0.3],
    [-3, 1.4, 2.4, 0.25],
    [1.5, 1.8, 2.6, 0.25],
    [5.5, 1.1, 2.2, 0.25],
  ]) {
    const x = DOME.x + dx;
    const y = domeAt(x, DOME.z);
    const crag = mesh(group, weathered(rnd, 0.1, taper), stone, [x, y + h * 0.08, DOME.z]);
    crag.scale.set(r, h * 0.6, r * 0.9);
  }
  for (let i = 0; i < 40; i++) {
    const x = DOME.x + (rnd() - 0.5) * 20;
    const z = DOME.z + rnd() * 9;
    const r = 0.2 + rnd() * 0.35;
    mesh(group, weathered(rnd, 0.12, 0), stone, [x, domeAt(x, z), z]).scale.set(r, r * 0.6, r);
  }

  // The great boulder by the parking, and a small signpost.
  const boulder = mesh(group, weathered(rnd, 0.14, 0.15), stone, [pathAt(-15) - 3.4, 0.6, -15]);
  boulder.scale.set(1.6, 1, 1.3);
  bar(group, paint("#6b4a34"), [2.6, 0, -4], [2.6, 1.1, -4], 0.05);
  const board = paint("#2f8f8a");
  mesh(group, new THREE.BoxGeometry(0.5, 0.36, 0.05), board, [2.6, 1.2, -4]);
  // The way-mark of the trail: two strokes of paint.
  for (const [y, color] of [
    [1.25, "#fbf6e6"],
    [1.15, "#d8452f"],
  ] as const)
    mesh(group, new THREE.BoxGeometry(0.3, 0.06, 0.01), paint(color), [2.6, y, -3.97]);

  bushes(
    kit,
    group,
    260,
    () => {
      for (;;) {
        const x = (rnd() - 0.5) * 46;
        const z = 6 - rnd() * 30;
        if (Math.abs(x - pathAt(z)) < (z < -7 && z > -21 ? 4.6 : 1.8)) continue;
        const near = z > -2 && Math.abs(x) < 6;
        return { x, y: domeAt(x, z), z, r: near ? 0.12 + rnd() * 0.18 : 0.2 + rnd() * 0.4 };
      }
    },
    undefined,
    6,
  );
  bushes(
    kit,
    group,
    650,
    () => {
      const a = rnd() * Math.PI;
      const k = 0.35 + rnd() * 0.7;
      const x = DOME.x + Math.cos(a) * DOME.radius * k;
      const z = DOME.z + Math.sin(a) * DOME.radius * k;
      return { x, y: domeAt(x, z) - 0.2, z, r: 0.2 + rnd() * 0.3 };
    },
    ["#557a2e", "#6d9334", "#3f6428"],
    4,
  );
  const pebble = paint("#857a66");
  for (let i = 0; i < 70; i++) {
    const z = 6 - rnd() * 24;
    const side = rnd() < 0.5 ? -1 : 1;
    const r = 0.02 + rnd() * 0.035;
    mesh(group, lump(r, rnd, 0.3, 0), pebble, [pathAt(z) + side * rnd() * 1.3, r * 0.4, z]);
  }

  // Clouds: a few in the sky, those of the summit, and the gust they let out.
  const map = puffTexture();
  const crown = Array.from({ length: 16 }, () => {
    const sprite = puffSprite(map);
    group.add(sprite);
    return {
      sprite,
      x: (rnd() - 0.5) * 22,
      y: (rnd() - 0.5) * 2.4,
      z: rnd() * 4,
      s: 2.2 + rnd() * 3,
    };
  });
  for (let i = 0; i < 12; i++) {
    const sprite = puffSprite(map);
    const k = Math.floor(i / 6) * 3;
    sprite.position.set(-62 + k * 31 + rnd() * 9, 24 + (k % 3) * 8 + rnd() * 2, -115);
    sprite.scale.set(9 + rnd() * 8, 4 + rnd() * 3, 1);
    sprite.material.opacity = 0.75;
    group.add(sprite);
  }
  // Curls of white wind: flat spirals that travel out of the summit.
  const white = new THREE.MeshBasicMaterial({
    color: "#ffffff",
    transparent: true,
    depthWrite: false,
  });
  const curls = [0, 1, 2].map((i) => {
    const points = Array.from({ length: 60 }, (_, k) => {
      const u = k / 59;
      const turn = clamp((u - 0.62) / 0.38, 0, 1) * Math.PI * 2.4;
      const coil = 1.5 * (1 - clamp((u - 0.62) / 0.5, 0, 1));
      return new THREE.Vector3(
        u * (13 + i * 2) + Math.sin(turn) * coil,
        Math.sin(u * 5 + i) * 0.5 + (1 - Math.cos(turn)) * coil * (i === 1 ? -1 : 1),
        0,
      );
    });
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 120, 0.2 - i * 0.03, 6);
    return mesh(group, tube, white, [DOME.x + 2, DOME.height + 1 + i * 2.1 - 1.4, DOME.z + 6]);
  });

  return {
    group,
    update(fx, _clock, time) {
      const gather = 1 - 0.55 * fx.breath;
      for (const [i, p] of crown.entries()) {
        const drift = time ? Math.sin(time * 0.12 + i) * 0.5 : 0;
        const away = fx.gust * 7;
        p.sprite.position.set(
          DOME.x + p.x * gather + drift + away,
          DOME.height + 0.9 + p.y * gather + Math.sin(i) * 0.3,
          DOME.z + 2 + p.z,
        );
        p.sprite.scale.set(p.s * 1.5, p.s * 0.75, 1);
        p.sprite.material.opacity = lerp(0.55, 0.92, fx.breath) * (1 - 0.5 * fx.gust);
      }
      for (const [i, curl] of curls.entries()) {
        const k = clamp(fx.gust * 1.3 - i * 0.15, 0, 1);
        curl.visible = k > 0.01;
        const count = curl.geometry.index?.count ?? 0;
        curl.geometry.setDrawRange(0, Math.floor((count * k) / 36) * 36);
      }
      white.opacity = 0.92 * (1 - clamp((fx.gust - 0.75) * 2, 0, 0.45)) * (1 - fx.clear);
    },
  };
}
