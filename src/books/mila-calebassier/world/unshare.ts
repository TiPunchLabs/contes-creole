import * as THREE from "three";

/**
 * Gives the skinned meshes their own copy of a paint they share with still ones. Drawn in turn with
 * one material, the two kinds make three.js look the shader up again at every switch. The same
 * holds for the material three.js casts shadows with, so they get their own depth materials too;
 * the returned function frees those.
 */
export function unshare(root: THREE.Object3D): () => void {
  const still = new Set<THREE.Material>();
  const skinned: THREE.SkinnedMesh[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh) skinned.push(object);
    else if (object instanceof THREE.Mesh) still.add(object.material as THREE.Material);
  });
  const copies = new Map<THREE.Material, THREE.Material>();
  const depths = new Map<THREE.Material, THREE.MeshDepthMaterial>();
  for (const mesh of skinned) {
    const material = mesh.material as THREE.Material;
    // One for each paint: three.js writes the paint's cut-out map into the one it is given.
    let depth = depths.get(material);
    if (!depth) depths.set(material, (depth = new THREE.MeshDepthMaterial()));
    mesh.customDepthMaterial = depth;
    if (!still.has(material)) continue;
    let copy = copies.get(material);
    if (!copy) {
      copy = material.clone();
      // The paint is written into the shader here, which `clone` leaves behind.
      copy.onBeforeCompile = material.onBeforeCompile;
      copy.customProgramCacheKey = material.customProgramCacheKey;
      copies.set(material, copy);
    }
    mesh.material = copy;
  }
  return () => depths.forEach((depth) => depth.dispose());
}
