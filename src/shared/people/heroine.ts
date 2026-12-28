// The child who comes to the gate at the end of « Mila et le cantique oublié »: the same girl, in the
// same clothes, is the heroine of « La marchande mystérieuse ».

import * as THREE from "three";
import { CHILD_STEP } from "@shared/garden/puppet";
import { painted } from "./canvases";
import { laceOutfit } from "./garments";
import { child, crop } from "./heads";
import { hairline } from "@shared/garden/adult-head";
import { puff, type Look } from "./person";
import type { Random } from "./types";

/** Her size against the adult measures (about 1.14 m). */
export const HEROINE_SIZE = 0.71;

/** One high round puff, a yellow band, a black top, a blue lace skirt and white trainers. */
export function heroineLook(size: number, hair: THREE.Material, tailor: Random): Look {
  return {
    size,
    head: 1.44,
    girth: 0.94,
    skin: "#7b4a33",
    shape: child({ eyes: 1.54, hair: { line: hairline(0.6), full: crop(0.005, 0.009) } }),
    hair,
    dress: { color: "#ffffff", art: painted(512, 384, laceOutfit(tailor)), cut: "flared" },
    sleeves: "none",
    shoes: "#dfe3e6",
    cut: "trainer",
    step: { ...CHILD_STEP, lift: 0.023, twist: 0.08, out: 0.08 },
    supple: {
      low: 0.8,
      high: 1.12,
      round: 0.4,
      back: 0.24,
      turn: 0.09,
      drop: 0.024,
      rest: 9.7,
      stance: { ahead: 0.06, lean: 0.06 },
    },
    wear(head, { flat }) {
      const top = new THREE.Mesh(puff(0.064), hair);
      top.position.set(0, 0.138, -0.028);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 24), flat("#f0b63e"));
      band.position.set(0, 0.096, -0.018);
      band.rotation.x = Math.PI / 2 - 0.2;
      head.add(top, band);
    },
  };
}
