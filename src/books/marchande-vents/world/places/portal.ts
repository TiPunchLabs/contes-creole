// Mila's courtyard, the very one of « Mila et le cantique oublié », in its morning light: the yellow
// wall, the grey slats of the gate, the table and the white chair with its coral cushion.

import * as THREE from "three";
import { blendKeys, createMixedKey } from "@shared/garden/light";
import type { Wash } from "@shared/garden/paint";
import type { Random } from "@shared/people/types";
import { heightAt } from "@shared/quarter/plan";
import { createProps } from "@shared/quarter/props";
import { createQuarter, type NwelAssets } from "@shared/quarter/set";
import { KEYS } from "../keys";

/** Where the chair stands: between the two friends and the wall. */
const CHAIR = { x: 5.45, z: 3.75, yaw: 2.2 } as const;

export interface Portal {
  group: THREE.Group;
  /** Lays the morning on the courtyard and turns its standing cards to the lens. */
  frame(camera: THREE.PerspectiveCamera, tall: boolean): void;
  dispose(): void;
}

export function createPortal(
  assets: NwelAssets,
  wash: Wash,
  ramp: THREE.Texture,
  pixelRatio: number,
  rnd: Random,
): Portal {
  const quarter = createQuarter(assets, wash, ramp, pixelRatio, rnd);
  const group = new THREE.Group();
  group.add(quarter.group);
  const { chair } = createProps(wash, ramp, assets.tex.cloth, rnd);
  chair.position.set(CHAIR.x, heightAt(CHAIR.x, CHAIR.z), CHAIR.z);
  chair.rotation.y = CHAIR.yaw;
  group.add(chair);
  const key = createMixedKey();
  blendKeys(KEYS.yard, KEYS.yard, 0, key);
  quarter.sky.uniforms.uTop.value.copy(key.top);
  quarter.sky.uniforms.uLow.value.copy(key.low);
  quarter.sky.uniforms.uCloud.value.copy(key.cloud);
  quarter.sky.uniforms.uCloudK.value = key.cloudK;
  quarter.hills.uniforms.uAmbient.value.copy(key.hills);
  quarter.hillLights.opacity = 0;
  quarter.stars.uniforms.uLit.value = 0;
  quarter.moon.material.opacity = 0;
  quarter.gate.rotation.y = Math.PI + 1.5;
  quarter.light({ A: 0, C: 0, D: 0, E: 0, garland: 0, town: 0 }, key.ambient);
  return {
    group,
    frame: (camera, tall) => quarter.frame(camera, "p12", tall),
    dispose: () => quarter.dispose(),
  };
}
