import * as THREE from "three";
import type { Figure } from "./puppet";

/** Where the head, the hips and the joints of a posed figure are (world, metres), by name. */
export type Joints = Record<string, number[]>;

const at = new THREE.Vector3();

/** Measures a posed figure, for the checks of gestures and contacts. */
export function jointsOf(figure: Figure): Joints {
  const place = (part: THREE.Object3D): number[] => part.getWorldPosition(at).toArray();
  const out: Joints = { head: place(figure.head), hips: place(figure.legs[0].hip) };
  for (const arm of figure.arms) {
    const side = arm.sd > 0 ? "left" : "right";
    out[`${side}Hand`] = place(arm.hand);
    out[`${side}Elbow`] = place(arm.el);
    out[`${side}Shoulder`] = place(arm.sh);
  }
  for (const leg of figure.legs) {
    const side = leg.sx > 0 ? "left" : "right";
    out[`${side}Hip`] = place(leg.hip);
    out[`${side}Knee`] = place(leg.knee);
    out[`${side}Ankle`] = place(leg.ankle);
  }
  return out;
}
