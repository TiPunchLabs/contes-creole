// The castle of foam, after the dossier's page 08: two turrets and a taller keep with pointed roofs,
// windows, an arched door and a crenellated wall, rising from the sea on the back of a wave. It is
// water: pale, lit from above, and it fades as it falls.

import * as THREE from "three";
import { lump, mesh, type P3 } from "../kit";
import type { Random } from "@shared/people/types";

/** How much larger than a metre's model the castle is drawn, so that it reads from the beach. */
export const CASTLE_SIZE = 1.35;

export interface Castle {
  group: THREE.Group;
  /** The froth boils while the castle stands. */
  churn(time: number): void;
  /** Every material of the castle, to fade together. */
  fade(opacity: number): void;
}

const SHADE = new THREE.Color("#7fc4d8");
const LIGHT = new THREE.Color("#ffffff");
const SUN = new THREE.Vector3(0.55, 0.7, 0.45).normalize();

/** Bakes a soft light into the colours, so that the white shapes keep their volume. */
function lit(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = g.attributes.normal;
  const colors = new Float32Array(n.count * 3);
  const normal = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const k = normal.fromBufferAttribute(n, i).dot(SUN) * 0.6 + 0.55;
    color.copy(SHADE).lerp(LIGHT, THREE.MathUtils.clamp(k, 0, 1));
    colors.set([color.r, color.g, color.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return g;
}

/** A round-headed opening, flat, its foot at the origin. */
function arch(wide: number, tall: number): THREE.BufferGeometry {
  const half = wide / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, tall - half);
  shape.absarc(0, tall - half, half, Math.PI, 0, true);
  shape.lineTo(half, 0);
  return new THREE.ShapeGeometry(shape);
}

export function createCastle(rnd: Random): Castle {
  const group = new THREE.Group();
  const body = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  const hollow = new THREE.MeshBasicMaterial({ color: "#3f93ad", transparent: true });
  const froth = new THREE.MeshBasicMaterial({ color: "#f6feff", transparent: true });
  const part = (g: THREE.BufferGeometry, at: P3, turn: P3 = [0, 0, 0]): void => {
    mesh(group, lit(g), body, at, turn);
  };
  const boiling: THREE.Mesh[] = [];
  const foam = (x: number, y: number, z: number, r: number): void => {
    boiling.push(mesh(group, lump(r, rnd, 0.3, 1), froth, [x, y, z]));
  };
  const merlons = (x: number, y: number, z: number, r: number, count: number): void => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      part(
        new THREE.BoxGeometry(0.09, 0.12, 0.09),
        [x + Math.cos(a) * r, y + 0.06, z + Math.sin(a) * r],
        [0, -a, 0],
      );
    }
  };
  /** A tapering tower: balcony, windows, a pointed roof and a plume of spray at its tip. */
  const tower = (x: number, z: number, r: number, tall: number): void => {
    part(new THREE.CylinderGeometry(r, r * 1.35, tall, 24), [x, tall / 2, z]);
    part(new THREE.CylinderGeometry(r * 1.3, r * 1.08, 0.12, 24), [x, tall + 0.04, z]);
    merlons(x, tall + 0.1, z, r * 1.18, 10);
    const roof = r * 3;
    part(new THREE.ConeGeometry(r * 1.15, roof, 24), [x, tall + 0.1 + roof / 2, z]);
    mesh(group, arch(r * 0.6, r * 1.25), hollow, [x, tall - r * 1.9, z + r * 1.07]);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      const out = rnd() * 0.16;
      foam(
        x + Math.cos(a) * out,
        tall + 0.1 + roof + rnd() * 0.18 - out * 0.5,
        z + Math.sin(a) * out,
        0.018 + rnd() * 0.028,
      );
    }
  };
  tower(0, 0, 0.34, 1.75);
  tower(-1.05, 0.12, 0.23, 1.15);
  tower(1.05, 0.12, 0.23, 1.3);
  // The wall between them, its battlements and its door.
  part(new THREE.BoxGeometry(2.1, 0.85, 0.42), [0, 0.425, 0.18]);
  part(new THREE.BoxGeometry(1.3, 0.1, 0.56), [0, 0.9, 0.18]);
  for (let i = 0; i < 7; i++)
    part(new THREE.BoxGeometry(0.11, 0.13, 0.56), [-0.57 + i * 0.19, 1.01, 0.18]);
  mesh(group, arch(0.46, 0.66), hollow, [0, 0, 0.4]);
  // Froth heaped where the castle leaves the wave.
  for (let i = 0; i < 260; i++) {
    const x = (rnd() - 0.5) * 3.2;
    const y = rnd() * rnd() * 0.4;
    // The doorway stays open.
    if (Math.abs(x) < 0.27 && y > 0.1) continue;
    foam(x, y, 0.12 + rnd() * 0.45, 0.05 + rnd() * 0.09);
  }
  return {
    group,
    churn(time) {
      boiling.forEach((puff, i) => puff.scale.setScalar(1 + 0.3 * Math.sin(time * 3.4 + i * 1.7)));
    },
    fade(opacity) {
      body.opacity = 0.95 * opacity;
      hollow.opacity = 0.9 * opacity;
      froth.opacity = opacity;
    },
  };
}
