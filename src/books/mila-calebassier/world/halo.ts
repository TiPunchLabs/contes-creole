import * as THREE from "three";

/**
 * Light in the damp air around a lamp or a calabash: a bright heart and a long tail that reaches
 * nothing before the sprite ends, so no disc shows against a dark wall.
 */
export function createHalo(color: THREE.ColorRepresentation): THREE.Sprite {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.min(1, Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2));
      const tail = (1 - d) ** 3;
      // A little noise under one step of value keeps the long gradient from banding.
      const v =
        255 * (0.62 * Math.exp(-d * d * 26) + 0.38 * tail) + (((x * 7 + y * 13) % 11) / 11 - 0.5);
      data.set(
        [255, 255, 255, Math.max(0, Math.min(255, Math.round(d >= 1 ? 0 : v)))],
        (y * size + x) * 4,
      );
    }
  }
  const map = new THREE.DataTexture(data, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}
