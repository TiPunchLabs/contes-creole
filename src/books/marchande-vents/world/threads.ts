// Threads of wind: a fine ribbon drawn from one point towards another, undulating. They show where a
// voice comes from and where a bag's wind goes.

import * as THREE from "three";
import { clamp } from "@shared/math";
import type { P3 } from "./kit";

export interface Thread {
  from: P3;
  to: P3;
  /** How far it has travelled (0..1); past 1 its tail leaves too (2 is gone). */
  k: number;
  color: string;
  /** Size of its undulation (metres). */
  wave?: number;
}

const SEGMENTS = 64;

export interface Threads {
  group: THREE.Group;
  set(list: readonly Thread[], time: number): void;
  dispose(): void;
}

export function createThreads(count = 8): Threads {
  const group = new THREE.Group();
  const lines = Array.from({ length: count }, () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * 6), 3),
    );
    const index: number[] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const line = new THREE.Mesh(geometry, material);
    line.frustumCulled = false;
    line.renderOrder = 6;
    group.add(line);
    return line;
  });
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  return {
    group,
    set(list, time) {
      for (const [n, line] of lines.entries()) {
        const thread = list[n];
        const head = thread ? clamp(thread.k, 0, 1) : 0;
        const tail = thread ? clamp(thread.k - 1, 0, 1) : 0;
        line.visible = head - tail > 0.01;
        if (!line.visible) continue;
        line.material.color.set(thread.color);
        a.set(...thread.from);
        b.set(...thread.to);
        const length = a.distanceTo(b);
        const wave = thread.wave ?? 0.08;
        const position = line.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i <= SEGMENTS; i++) {
          const u = tail + ((head - tail) * i) / SEGMENTS;
          const swing = Math.sin(u * Math.PI);
          p.lerpVectors(a, b, u);
          p.y += Math.sin(u * 11 - time * 2.4) * wave * swing;
          p.z += Math.cos(u * 8 - time * 1.9) * wave * swing;
          const half =
            (0.0022 + 0.0014 * length) * Math.sin((0.08 + (0.84 * i) / SEGMENTS) * Math.PI);
          position.setXYZ(i * 2, p.x, p.y - half, p.z);
          position.setXYZ(i * 2 + 1, p.x, p.y + half, p.z);
        }
        position.needsUpdate = true;
      }
    },
    dispose() {
      for (const line of lines) {
        line.geometry.dispose();
        line.material.dispose();
      }
    },
  };
}
