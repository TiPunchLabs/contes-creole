import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

/** First two bytes of a gzip file. */
const GZIP = [0x1f, 0x8b] as const;

/**
 * The bytes of a file, unpacked when it is a gzip: the build packs the models, which the host
 * sends as they are (vite.config.ts `packedModels`); in dev they are plain.
 */
export async function unpack(file: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new Uint8Array(file, 0, Math.min(2, file.byteLength));
  if (head[0] !== GZIP[0] || head[1] !== GZIP[1]) return file;
  if (typeof DecompressionStream === "function") {
    const stream = new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).arrayBuffer();
  }
  // Safari before 16.4.
  const { gunzipSync } = await import("three/addons/libs/fflate.module.js");
  return new Uint8Array(gunzipSync(new Uint8Array(file))).buffer;
}

/** Loads a GLB file, packed or not. */
export async function loadModel(url: string): Promise<GLTF> {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  return new GLTFLoader().parseAsync(await unpack(await answer.arrayBuffer()), "");
}
