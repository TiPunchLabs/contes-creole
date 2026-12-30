import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { unshare } from "./unshare";

describe("unshare", () => {
  it("gives a skinned mesh its own copy of a paint a still mesh uses, and its own shadow", () => {
    const paint = new THREE.MeshToonMaterial();
    paint.onBeforeCompile = () => {};
    const geometry = new THREE.BufferGeometry();
    const still = new THREE.Mesh(geometry, paint);
    const skinned = new THREE.SkinnedMesh(geometry, paint);
    const root = new THREE.Group().add(still, skinned);

    unshare(root);

    expect(still.material).toBe(paint);
    expect(skinned.material).not.toBe(paint);
    expect((skinned.material as THREE.Material).onBeforeCompile).toBe(paint.onBeforeCompile);
    expect(skinned.customDepthMaterial).toBeInstanceOf(THREE.MeshDepthMaterial);
    expect(still.customDepthMaterial).toBeUndefined();
  });

  it("leaves a paint only skinned meshes use as it is", () => {
    const paint = new THREE.MeshToonMaterial();
    const skinned = new THREE.SkinnedMesh(new THREE.BufferGeometry(), paint);

    unshare(new THREE.Group().add(skinned));

    expect(skinned.material).toBe(paint);
  });
});
