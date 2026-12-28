// Pieces of the island that several places share: bushes of round leaves and soft white clouds.

import * as THREE from "three";
import { rosette, scatter, type Kit } from "../kit";

/** Bushes strewn over the ground: `spot` gives each one its place and its size. */
export function bushes(
  kit: Kit,
  parent: THREE.Object3D,
  count: number,
  spot: (i: number) => { x: number; y: number; z: number; r: number },
  tones: readonly string[] = ["#5c8a34", "#76a03c", "#4a7430", "#8aad44"],
): void {
  const shape = rosette(26, 1, 0.34, 0.35, kit.rnd);
  const leaf = kit.paint("#ffffff", { side: THREE.DoubleSide });
  scatter(parent, shape, leaf, count, (i, d, color) => {
    const { x, y, z, r } = spot(i);
    d.position.set(x, y + r * 0.35, z);
    d.rotation.y = kit.rnd() * 6.3;
    d.scale.set(r, r * (0.8 + kit.rnd() * 0.5), r);
    color.set(tones[i % tones.length]);
  });
}

/** A soft round picture, white at its heart. */
export function puffTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("marchande-vents: 2D canvas unavailable");
  const glow = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  glow.addColorStop(0, "rgba(255,255,255,0.95)");
  glow.addColorStop(0.55, "rgba(255,255,255,0.6)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One cloud puff as a sprite. */
export function puffSprite(map: THREE.Texture, color = "#ffffff"): THREE.Sprite {
  // The sheet's alpha says where the finish may brush and pool ink: a cloud lowers it, so that it
  // keeps its soft edge.
  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }),
  );
}
