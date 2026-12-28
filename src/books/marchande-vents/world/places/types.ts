import type * as THREE from "three";
import type { Fx } from "../fx";

export interface Place {
  group: THREE.Group;
  /** Sets what moves, from the page's effects, its clock and the running time (0 when still). */
  update(fx: Fx, clock: number, time: number): void;
}
