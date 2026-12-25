import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import treeUrl from "./assets/glb/tree.glb?url";
import barkUrl from "./assets/tex/rt_bark.webp";
import clothUrl from "./assets/tex/rt_cloth.webp";
import earthUrl from "./assets/tex/rt_earth.webp";
import foregroundUrl from "./assets/tex/rt_foreground.webp";
import gardenUrl from "./assets/tex/rt_garden.webp";
import gourdUrl from "./assets/tex/rt_gourd.webp";
import grainUrl from "./assets/tex/rt_grain.webp";
import groundUrl from "./assets/tex/rt_ground.webp";
import hedgeUrl from "./assets/tex/rt_hedge.webp";
import hillsUrl from "./assets/tex/rt_hills.webp";
import hillsLightsUrl from "./assets/tex/rt_hills_lights.webp";
import leavesUrl from "./assets/tex/rt_leaves.webp";
import roofUrl from "./assets/tex/rt_roof.webp";
import roomUrl from "./assets/tex/rt_room.webp";
import skyUrl from "./assets/tex/rt_sky.webp";
import tuftsUrl from "./assets/tex/rt_tufts.webp";
import wallUrl from "./assets/tex/rt_wall.webp";
import { isPhone } from "../gesture";
import { loadModel } from "./model";
import { loadPicture } from "./picture";

/** The old calabash tree, with its two rigged low branches. */
export { treeUrl };

/** Painted textures, by the name the painter gave them (`art/.../paint_layers.py`). */
const TEXTURES = {
  bark: { url: barkUrl, repeat: true, data: false },
  cloth: { url: clothUrl, repeat: true, data: false },
  earth: { url: earthUrl, repeat: true, data: false },
  foreground: { url: foregroundUrl, repeat: false, data: false },
  garden: { url: gardenUrl, repeat: false, data: false },
  gourd: { url: gourdUrl, repeat: true, data: false },
  grain: { url: grainUrl, repeat: true, data: true },
  ground: { url: groundUrl, repeat: true, data: false },
  hedge: { url: hedgeUrl, repeat: true, data: false },
  hills: { url: hillsUrl, repeat: true, data: false },
  hillsLights: { url: hillsLightsUrl, repeat: true, data: false },
  leaves: { url: leavesUrl, repeat: false, data: false },
  roof: { url: roofUrl, repeat: true, data: false },
  room: { url: roomUrl, repeat: false, data: false },
  sky: { url: skyUrl, repeat: true, data: true },
  tufts: { url: tuftsUrl, repeat: false, data: false },
  wall: { url: wallUrl, repeat: true, data: false },
} as const;

/** The large sheets at half their size, for smartphones (`art/.../phone_textures.py`). */
const PHONE_SHEETS = import.meta.glob<string>("./assets/tex/*.phone.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export type TextureName = keyof typeof TEXTURES;
export const TEXTURE_NAMES = Object.keys(TEXTURES) as TextureName[];

/** Frees a texture, and its picture where the browser holds it apart. */
const discard = (texture: THREE.Texture): void => {
  texture.dispose();
  const image: unknown = texture.image;
  if (typeof ImageBitmap === "function" && image instanceof ImageBitmap) image.close();
};

/** Where the smartphone's sheet of a texture is, if it has one. */
const phoneSheet = (name: TextureName): string => `./assets/tex/rt_${name}.phone.webp`;

export interface GardenAssets<M extends string, T extends TextureName> {
  models: Record<M, GLTF>;
  tex: Record<T, THREE.Texture>;
  /** Frees the textures; the models' geometries belong to the scene they were added to. */
  dispose(): void;
}

/**
 * Loads a tale's GLB files and the painted textures it names. Rejects with the name of the first
 * file that fails, and frees what had loaded. `onShare`
 * hears the share of the files that have arrived, from 0 to 1. Colour textures are sRGB, wash maps and grain are data.
 */
export async function loadGarden<M extends string, T extends TextureName>(
  tale: string,
  models: Record<M, string>,
  names: readonly T[],
  maxAnisotropy: number,
  onShare: (share: number) => Promise<void> = async () => undefined,
): Promise<GardenAssets<M, T>> {
  const phone = isPhone();
  const loaded: THREE.Texture[] = [];
  const model = (name: M): Promise<GLTF> =>
    loadModel(models[name]).catch((err: unknown) => {
      throw new Error(`${tale}: ${name}.glb failed to load`, { cause: err });
    });
  const texture = async (name: T): Promise<THREE.Texture> => {
    const spec = TEXTURES[name];
    let tex: THREE.Texture;
    try {
      tex = await loadPicture((phone && PHONE_SHEETS[phoneSheet(name)]) || spec.url);
    } catch (err) {
      throw new Error(`${tale}: texture "${name}" failed to load`, { cause: err });
    }
    loaded.push(tex);
    tex.colorSpace = spec.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = spec.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(4, maxAnisotropy);
    // glTF UVs have their origin at the top of the image.
    tex.flipY = false;
    return tex;
  };
  const byName = <K extends string, V>(keys: readonly K[], values: V[]): Record<K, V> =>
    Object.fromEntries(keys.map((key, i) => [key, values[i]])) as Record<K, V>;
  try {
    const modelNames = Object.keys(models) as M[];
    const total = modelNames.length + names.length;
    let arrived = 0;
    const counted = async <V>(file: Promise<V>): Promise<V> => {
      const value = await file;
      arrived += 1;
      if (arrived < total) void onShare(arrived / total);
      return value;
    };
    void onShare(0);
    const [built, painted] = await Promise.all([
      Promise.all(modelNames.map((name) => counted(model(name)))),
      Promise.all(names.map((name) => counted(texture(name)))),
    ]);
    await onShare(1);
    return {
      models: byName(modelNames, built),
      tex: byName(names, painted),
      dispose: () => loaded.forEach(discard),
    };
  } catch (err) {
    loaded.forEach(discard);
    throw err;
  }
}
