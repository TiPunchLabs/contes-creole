// The puppet either walks or sits. To go from one to the other without a jump, pose the figure
// standing, remember it, pose it seated, and mix the two: joints and the skirt that follows them.

import * as THREE from "three";
import type { Figure } from "@shared/garden/puppet";

interface Kept {
  object: THREE.Object3D;
  at: THREE.Vector3;
  turn: THREE.Quaternion;
}

/** Call with the figure posed standing; the returned function mixes it back into the seated pose. */
export function keepStanding(figure: Figure): (seated: number) => void {
  const joints: Kept[] = [];
  figure.g.traverse((object) => {
    joints.push({ object, at: object.position.clone(), turn: object.quaternion.clone() });
  });
  const { uHip, uKnee, uAnkle } = figure.skirt;
  const hems = [uHip, uKnee, uAnkle].map((u) => u.value.map((v) => v.clone()));
  return (seated) => {
    for (const { object, at, turn } of joints) {
      object.position.lerpVectors(at, object.position, seated);
      object.quaternion.slerpQuaternions(turn, object.quaternion.clone(), seated);
    }
    [uHip, uKnee, uAnkle].forEach((u, i) =>
      u.value.forEach((v, k) => v.lerpVectors(hems[i][k], v, seated)),
    );
    figure.g.updateMatrixWorld(true);
  };
}
