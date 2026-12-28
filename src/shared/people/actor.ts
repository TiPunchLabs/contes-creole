// A figure with its face and voice, as a world poses it.

import * as THREE from "three";
import type { FaceRig } from "@shared/garden/face";
import { createMila, MILA_DIMS } from "@shared/garden/mila";
import { washed, type Wash } from "@shared/garden/paint";
import type { Dims, Figure } from "@shared/garden/puppet";
import { MILA_SKIN } from "@shared/mila/figure";
import { fuse } from "./masonry";
import { addIndex, rigVoice, type Person } from "./person";
import type { Random } from "./types";

export interface Actor {
  figure: Figure;
  face: FaceRig;
  dims: Dims;
  sing(amount: number): void;
  point: Person["point"];
}

/** A built person as an actor. */
export function actorOf(person: Person): Actor {
  return {
    figure: person,
    face: person.face,
    dims: person.dims,
    sing: person.sing,
    point: person.point,
  };
}

/** Mila as the garden's tales draw her, with the index fingers and the mouth of the others. */
export function milaActor(wash: Wash, ramp: THREE.Texture, rnd: Random): Actor {
  const built = createMila(wash, ramp, rnd);
  const skin = washed(wash, ramp, {
    color: MILA_SKIN,
    gran: 0.25,
    pool: 0.25,
    scale: 9,
    brush: 0.7,
    vary: 0.15,
    rim: 0.35,
  });
  const fingers = built.arms.map((arm) => {
    fuse(arm.hand);
    return addIndex(arm.hand, skin);
  });
  const hollow = washed(wash, ramp, { color: "#34110d", gran: 0, brush: 0.12, vary: 0.1 });
  const left = built.arms[0].sd < 0 ? 1 : 0;
  return {
    figure: built as Figure,
    face: built.face,
    dims: MILA_DIMS,
    sing: rigVoice(built.face, hollow),
    point: { right: fingers[1 - left], left: fingers[left] },
  };
}
