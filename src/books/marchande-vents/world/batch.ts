// The still things of a place, gathered to be drawn in one call a paint. A batched mesh keeps each
// geometry in its own frame, so the grain, fixed to the object, lands where it did, and each piece is
// still left out when it is out of sight.

import * as THREE from "three";

/** Whether `object` can be drawn with others, unmoved: a still, opaque, painted leaf of the tree. */
function still(object: THREE.Object3D, painted: (m: THREE.Material) => boolean): boolean {
  if (!(object instanceof THREE.Mesh) || object.children.length) return false;
  if (object instanceof THREE.InstancedMesh || object instanceof THREE.SkinnedMesh) return false;
  const { material } = object;
  return (
    !Array.isArray(material) &&
    painted(material) &&
    !material.transparent &&
    object.visible &&
    object.renderOrder === 0 &&
    object.matrixWorld.determinant() > 0
  );
}

/**
 * Replaces the still meshes under `root` by one batched mesh a paint and shadow role. What a place
 * moves is marked `userData.stirs` (with all it holds) and left alone.
 */
export function batchStill(root: THREE.Object3D, painted: (m: THREE.Material) => boolean): void {
  root.updateMatrixWorld(true);
  const groups = new Map<string, THREE.Mesh[]>();
  const visit = (object: THREE.Object3D): void => {
    if (object.userData.stirs) return;
    if (still(object, painted)) {
      const mesh = object as THREE.Mesh;
      const { attributes, index } = mesh.geometry;
      const key = [
        (mesh.material as THREE.Material).uuid,
        mesh.castShadow,
        mesh.receiveShadow,
        index !== null,
        Object.keys(attributes).sort().join(),
      ].join("|");
      const list = groups.get(key);
      if (list) list.push(mesh);
      else groups.set(key, [mesh]);
    }
    for (const child of object.children) visit(child);
  };
  visit(root);

  const toRoot = root.matrixWorld.clone().invert();
  const local = new THREE.Matrix4();
  const spent = new Set<THREE.BufferGeometry>();
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const geometries = [...new Set(meshes.map((m) => m.geometry))];
    const vertices = geometries.reduce((n, g) => n + g.attributes.position.count, 0);
    const indices = geometries.reduce((n, g) => n + (g.index?.count ?? 0), 0);
    const [first] = meshes;
    const batch = new THREE.BatchedMesh(
      meshes.length,
      vertices,
      indices,
      first.material as THREE.Material,
    );
    const ids = new Map(geometries.map((g) => [g, batch.addGeometry(g)]));
    for (const mesh of meshes) {
      const id = batch.addInstance(ids.get(mesh.geometry)!);
      batch.setMatrixAt(id, local.multiplyMatrices(toRoot, mesh.matrixWorld));
      spent.add(mesh.geometry);
      mesh.removeFromParent();
    }
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    root.add(batch);
  }
  // Never drawn: they only held what the batches now hold.
  for (const geometry of spent) geometry.dispose();
}
