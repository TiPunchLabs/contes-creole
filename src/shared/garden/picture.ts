import * as THREE from "three";

/** Safari before 17 ignores how a bitmap is asked for: the colour under a cut-out would be lost. */
const oldSafari = (agent: string): boolean => {
  if (/chrome|android|crios|fxios/i.test(agent) || !/safari/i.test(agent)) return false;
  return Number(/Version\/(\d+)/.exec(agent)?.[1] ?? 0) < 17;
};

/**
 * Loads a picture as a texture, decoded aside: drawn from an `<img>`, it would be decoded while the
 * page waits, when it first goes to the graphics card.
 */
export async function loadPicture(url: string): Promise<THREE.Texture> {
  if (typeof createImageBitmap !== "function" || oldSafari(navigator.userAgent))
    return new THREE.TextureLoader().loadAsync(url);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const bitmap = await createImageBitmap(await answer.blob(), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const texture = new THREE.Texture(bitmap);
  texture.needsUpdate = true;
  return texture;
}
