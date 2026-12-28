import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { batchStill } from "./batch";

const paint = new THREE.MeshToonMaterial();
const own = (m: THREE.Material): boolean => m === paint;

/** A painted box at `x`, under `parent`. */
function box(parent: THREE.Object3D, x: number, material: THREE.Material = paint): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  mesh.position.x = x;
  parent.add(mesh);
  return mesh;
}
const batchesOf = (root: THREE.Object3D): THREE.BatchedMesh[] =>
  root.children.filter((o): o is THREE.BatchedMesh => o instanceof THREE.BatchedMesh);

describe("batchStill", () => {
  it("draws still meshes of a paint together, each where it stood", () => {
    const root = new THREE.Group();
    root.position.set(10, 0, 0);
    const nested = new THREE.Group();
    nested.position.y = 2;
    root.add(nested);
    box(root, 1);
    box(nested, 3);
    batchStill(root, own);
    const [batch] = batchesOf(root);
    expect(batch.instanceCount).toBe(2);
    const at = [0, 1].map((i) =>
      new THREE.Vector3()
        .setFromMatrixPosition(batch.getMatrixAt(i, new THREE.Matrix4()))
        .toArray(),
    );
    expect(at).toContainEqual([1, 0, 0]);
    expect(at).toContainEqual([3, 2, 0]);
    expect(nested.children).toHaveLength(0);
  });

  it("leaves alone what moves, what is unpainted, transparent or alone of its shadow role", () => {
    const root = new THREE.Group();
    const moving = new THREE.Group();
    moving.userData.stirs = true;
    root.add(moving);
    const kept = [
      box(moving, 0),
      box(moving, 1),
      box(root, 2, new THREE.MeshBasicMaterial()),
      box(root, 3, new THREE.MeshBasicMaterial()),
      box(root, 4),
    ];
    kept[4].castShadow = true;
    box(root, 5);
    batchStill(root, own);
    expect(batchesOf(root)).toHaveLength(0);
    for (const mesh of kept) expect(mesh.parent).not.toBeNull();
  });

  it("keeps the shadow role of what it gathers", () => {
    const root = new THREE.Group();
    for (const mesh of [box(root, 0), box(root, 1)]) mesh.castShadow = mesh.receiveShadow = true;
    batchStill(root, own);
    const [batch] = batchesOf(root);
    expect([batch.castShadow, batch.receiveShadow]).toEqual([true, true]);
  });
});
