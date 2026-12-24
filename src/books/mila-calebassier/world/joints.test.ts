import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Arm } from "@shared/mila/figure";
import { shoeSole, shoeUpper, skinArm, type Last } from "@shared/garden/joints";

const SHOE: Last = {
  back: 0.045,
  front: 0.113,
  half: 0.033,
  ground: -0.045,
  sole: 0.01,
  heel: 0.044,
  instep: 0.044,
};

/** Signed volume of a surface: positive when it is closed and its faces look outwards. */
function volume(g: THREE.BufferGeometry): number {
  const p = g.attributes.position;
  const index = g.getIndex();
  if (!index) throw new Error("no index");
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let sum = 0;
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(p, index.getX(i));
    b.fromBufferAttribute(p, index.getX(i + 1));
    c.fromBufferAttribute(p, index.getX(i + 2));
    sum += a.dot(b.cross(c)) / 6;
  }
  return sum;
}

describe("limbs and shoes in one piece", () => {
  it("skins an arm that is closed, faces outwards and bends on both bones", () => {
    const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
    const sh = new THREE.Bone();
    const el = new THREE.Bone();
    mesh.add(sh);
    sh.add(el);
    const arm: Arm = {
      sd: 1,
      L1: 0.145,
      L2: 0.135,
      sh,
      el,
      hand: new THREE.Group(),
      S: new THREE.Vector3(),
    };
    skinArm(arm, [0.03, 0.025, 0.02]);
    const g = mesh.geometry;
    // Seen from outside, not through its far side.
    expect(volume(g)).toBeGreaterThan(Math.PI * 0.02 ** 2 * 0.28);
    g.computeBoundingBox();
    expect(g.boundingBox?.min.y).toBeCloseTo(-0.03, 4);
    expect(g.boundingBox?.max.y).toBeCloseTo(0.3, 4);
    const w = g.attributes.skinWeight;
    expect([w.getX(0), w.getY(0)]).toEqual([1, 0]);
    expect([w.getX(w.count - 1), w.getY(w.count - 1)]).toEqual([0, 1]);
  });

  it("builds shoes that face outwards", () => {
    expect(volume(shoeUpper(SHOE))).toBeGreaterThan(0);
    expect(volume(shoeSole(SHOE))).toBeGreaterThan(0);
  });
});
