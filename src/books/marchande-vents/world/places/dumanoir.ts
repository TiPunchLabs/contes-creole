// The Dumanoir avenue at Capesterre-Belle-Eau: two double rows of very tall royal palms along a
// straight road that runs to its vanishing point, grass on both sides, a hedge on the left, a ditch
// and fields on the right. The child stays on the grass.

import * as THREE from "three";
import { clamp } from "@shared/math";
import { box, floor, mesh, type Kit } from "../kit";
import { bushes, puffSprite, puffTexture } from "./land";
import { crownGeometry, SHAFT, shaftGeometry, trunkGeometry } from "./royal-palm";
import type { Place } from "./types";

/** The palm that waits for its invitation: left of the road, near the child. */
export const STILL = { x: -4.5, z: -3.3 } as const;

interface Palm {
  palm: THREE.Group;
  crown: THREE.Group;
  /** Distance from the first, for the dance to travel. */
  far: number;
  still: boolean;
}

export function createDumanoir(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;
  const side = paint("#ffffff", {
    map: sheet("#86a843", ["#5f8a2c", "#b6c85a", "#4a7428"]),
  });
  floor(group, side, -60, 6.8, -160, 14, 0, 4);
  floor(group, side, 10.4, 60, -160, 14, 0, 4);
  // The ditch that follows the road on its right.
  const ditch = new THREE.PlaneGeometry(3.6, 174, 8, 1);
  ditch.rotateX(-Math.PI / 2);
  ditch.translate(8.6, 0, -73);
  const bank = ditch.attributes.position;
  for (let i = 0; i < bank.count; i++)
    bank.setY(i, -0.7 * Math.sin((Math.PI * (bank.getX(i) - 6.8)) / 3.6));
  ditch.computeVertexNormals();
  mesh(group, ditch, side).receiveShadow = true;
  const earth = paint("#ffffff", { map: sheet("#b3a06a", ["#8f7c4c", "#cdbb85", "#788048"]) });
  for (const s of [-1, 1]) floor(group, earth, s * 2.2 - 0.18, s * 2.2 + 0.18, -160, 14, 0.008, 2);
  floor(
    group,
    paint("#ffffff", { map: sheet("#6f6c70", ["#55525a", "#8a868a", "#605d66"]) }),
    -2.2,
    2.2,
    -160,
    14,
    0.012,
    3,
  );
  const line = paint("#efeee6");
  for (let z = 10; z > -150; z -= 3) box(group, line, [0, 0.013, z], [0.13, 0.006, 1.5]);

  const bark = sheet("#8f8880", ["#777068", "#a8a299", "#67615a"], (g, w, h) => {
    // The scars of the fallen fronds, ring above ring.
    for (let y = 4; y < h; y += 16) {
      g.fillStyle = "rgba(62,54,46,0.24)";
      g.fillRect(0, y + rnd() * 3, w, 2.5);
      g.fillStyle = "rgba(214,210,200,0.2)";
      g.fillRect(0, y + 5, w, 2);
    }
  });
  bark.repeat.set(2, 3);
  const trunk = paint("#ffffff", { map: bark });
  const sleeve = paint("#ffffff", { map: sheet("#74a63a", ["#5c8c2c", "#97c050", "#86b040"]) });
  const husk = paint("#93744a");
  const leaf = paint("#ffffff", { side: THREE.DoubleSide, vertexColors: true });
  const wood = trunkGeometry();
  const stem = shaftGeometry();
  const collar = new THREE.CylinderGeometry(0.17, 0.165, 0.16, 12);
  const heads = [false, true, false].map((dead) => crownGeometry(rnd, dead));
  const palms: Palm[] = [];
  /** `height` is the trunk's; `size` is that of the head and of the girth, 1 when grown. */
  const plant = (
    x: number,
    z: number,
    height: number,
    size: number,
    still: boolean,
  ): THREE.Group => {
    // Each palm turns about its own foot, so that the young one can bow with its whole trunk.
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    group.add(palm);
    mesh(palm, wood, trunk).scale.set(size, height, size);
    mesh(palm, collar, husk, [0, height, 0]).scale.setScalar(size);
    mesh(palm, stem, sleeve, [0, height, 0]).scale.setScalar(size);
    const crown = new THREE.Group();
    crown.position.set(0, height + (SHAFT - 0.08) * size, 0);
    const head = mesh(crown, heads[palms.length % 3], leaf, [0, 0, 0], [0, rnd() * 6.3, 0]);
    head.scale.setScalar(size);
    palm.add(crown);
    palm.userData.stirs = true;
    palms.push({ palm, crown, far: Math.max(0, -z) + Math.abs(x), still });
    return palm;
  };
  // The one that waits is young: its crown stays in the frame with the child.
  plant(STILL.x, STILL.z, 2.1, 0.66, true);
  // One open row on each side, its crowns apart against the sky, and a few palms of a second row.
  for (let i = 0; i < 22; i++) {
    for (const s of [-1, 1]) {
      const z = 1.4 - i * 5.8 - (s > 0 ? 1.7 : 0) + (rnd() - 0.5) * 0.9;
      // The near row opens where the child stands and where the still palm is.
      if (s > 0 || i >= 2) {
        plant(s * (3.5 + rnd() * 0.25), z, 6.6 + rnd() * 2.6, 0.94, false);
      }
      if (i >= 2 && (i + (s > 0 ? 1 : 0)) % 3 === 0) {
        plant(s * (6.2 + rnd() * 0.6), z - 2.6, 6 + rnd() * 3, 0.9, false);
      }
    }
  }
  // Young palms in the fields, far off on the right.
  for (let i = 0; i < 26; i++) {
    const palm = plant(12 + rnd() * 26, -14 - rnd() * 100, 1 + rnd() * 2, 0.55, false);
    palm.rotation.z = (rnd() - 0.5) * 0.12;
    palms.pop();
    // These ones never dance.
    delete palm.userData.stirs;
  }
  // The thick hedge behind the child's side, and lower clumps out in the fields.
  bushes(
    kit,
    group,
    520,
    (i) => ({
      x: -8.2 - rnd() * 2.4,
      y: (i % 4) * 0.3,
      z: 8 - (i / 520) * 110 - rnd() * 2,
      r: 0.45 + rnd() * 0.5,
    }),
    undefined,
    6,
  );
  bushes(
    kit,
    group,
    150,
    (i) => {
      const s = i % 2 ? 1 : -1;
      return { x: s * (13 + rnd() * 22), y: 0, z: 8 - rnd() * 130, r: 0.6 + rnd() * 1.4 };
    },
    undefined,
    4,
  );
  // The trees that close the view, where the road is lost.
  bushes(
    kit,
    group,
    90,
    (i) => ({
      x: -45 + i + rnd() * 2,
      y: 0,
      z: -148 - rnd() * 10,
      r: 2 + rnd() * 2.5,
    }),
    undefined,
    3,
  );
  // Tufts of grass on the verges.
  bushes(
    kit,
    group,
    900,
    () => ({
      x: (rnd() < 0.5 ? -1 : 1) * (2.5 + rnd() * 4.2),
      y: -0.06,
      z: 8 - rnd() * 34,
      r: 0.06 + rnd() * 0.06,
    }),
    ["#8ab040", "#6c9a34", "#a4bc4c"],
    4,
  );
  const map = puffTexture();
  for (let i = 0; i < 24; i++) {
    const sprite = puffSprite(map);
    const k = Math.floor(i / 6);
    sprite.position.set(-60 + k * 40 + rnd() * 9, 14 + (k % 2) * 12 + rnd() * 3, -140);
    sprite.scale.set(12 + rnd() * 10, 6 + rnd() * 3, 1);
    sprite.material.opacity = 0.75;
    group.add(sprite);
  }

  return {
    group,
    update(fx, clock, time) {
      for (const { palm, crown, far, still } of palms) {
        if (still) {
          // It bows after her, towards her side of the road, and rises again.
          palm.rotation.z = -0.22 * fx.bow;
          crown.rotation.set(0, 0, -0.45 * fx.bow);
          continue;
        }
        // The dance travels from palm to palm down the avenue.
        const reached = clamp(clock * 1.7 - far / 9, 0, 1) * fx.dance;
        const beat = (time || clock) * 2.4 - far * 0.19;
        // The whole palm sways from its foot, and its crown swings a beat later.
        palm.rotation.z = 0.05 * reached * Math.sin(beat);
        crown.rotation.set(
          0.08 * reached * Math.cos(beat),
          0,
          0.24 * reached * Math.sin(beat - 0.7),
        );
      }
    },
  };
}
