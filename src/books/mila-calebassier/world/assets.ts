import type * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { loadGarden, TEXTURE_NAMES, treeUrl, type TextureName } from "@shared/garden/assets";
import propsUrl from "../assets/glb/props.glb?url";
import setUrl from "../assets/glb/set.glb?url";

export interface Assets {
  tree: GLTF;
  set: GLTF;
  props: GLTF;
  tex: Record<TextureName, THREE.Texture>;
  /** Frees the textures; the models' geometries belong to the scene they were added to. */
  dispose(): void;
}

/** Loads the tale's three GLB files and every painted texture (see `loadGarden`). */
export async function loadAssets(
  maxAnisotropy: number,
  onShare?: (share: number) => Promise<void>,
): Promise<Assets> {
  const { models, tex, dispose } = await loadGarden(
    "mila-calebassier",
    { tree: treeUrl, set: setUrl, props: propsUrl },
    TEXTURE_NAMES,
    maxAnisotropy,
    onShare,
  );
  return { ...models, tex, dispose };
}
