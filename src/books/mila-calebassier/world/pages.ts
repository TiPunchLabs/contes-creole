import * as THREE from "three";
import { clamp, lerp } from "@shared/math";
import type { KeyName } from "./keys";
import {
  armPole,
  curve,
  dance,
  facing,
  feel,
  leaving,
  pulse,
  ramp,
  reaching,
  route,
  stand,
  stroll,
} from "@shared/garden/moves";
import { restPose, type Pose } from "@shared/garden/puppet";

/** Where the hero calabash can be: on its branch, in Mila's hands, on her bedside table. */
export type Anchor = "branch" | "carry" | "table";

/** How a figure carries a fruit: its centre in her body space (x to her left, z forward). */
export interface Carry {
  side: number;
  height: number;
  forward: number;
}

/**
 * The whole state of the tale at one instant of one page. A page's timeline fills it from the
 * page's own clock only, so any page can be entered directly, left and entered again.
 */
export interface Frame {
  keyFrom: KeyName;
  keyTo: KeyName;
  keyMix: number;
  mila: Pose;
  ninon: Pose;
  /** Hero calabash: it sits at `from`, moves to `to` as `k` goes 0 → 1; never two of it. */
  gourd: { from: Anchor; to: Anchor; k: number; glow: number };
  /** Mila's hands on the hero calabash (0 free, 1 holding). */
  hold: number;
  carry: Carry;
  /** Bend of the low branches (0 at rest, 1 offering the fruit). */
  branchA: number;
  branchB: number;
  /** The fruit the tree gives at dawn: 0 on branch B, 1 in Man Ninon's hands; her hands on it. */
  gift: { k: number; hold: number };
  /** Bedroom shutters: 0 closed, 1 open; Mila's hands on them (0..1). */
  shutters: number;
  shut: number;
  /** Golden reflections on the bedroom walls (0..1). */
  shimmer: number;
  /** Calabashes in the branches: share that is lit, and their look (0 green, 1 lit gold). */
  lit: number;
  gold: number;
  /** Share of the stars that shine. */
  stars: number;
  /** The light running up the trunk (page 11). */
  treeGlow: number;
  /** The light running through the wood: its front (metres from the roots) and its strength. */
  run: number;
  runK: number;
  /** Lamps lit inside the houses (0..1). */
  home: number;
  /** Fireflies out in the garden (0..1); lights leaping from the crown to the stars (0 → 1). */
  flies: number;
  leap: number;
  /** Man Ninon's lantern (0 absent, else its brightness). */
  lamp: number;
  /** Rooster clips, as progress 0..1 (−1 when not playing). */
  stir: number;
  crow: number;
  /** Sparks dancing on the calabash's shell (page 5). */
  sparks: number;
  breakfast: boolean;
}

/** Fixed places of the garden the timelines refer to (the world measures them once at mount). */
export interface Places {
  /** Centre of the hero calabash when branch A offers it, and of the gift when branch B does. */
  giveA: THREE.Vector3;
  giveB: THREE.Vector3;
  /** Floor height of Mila's house. */
  floor: number;
  /** Mila's house local point (x along the façade, z out of it) to world x, z. */
  house(x: number, z: number): [number, number];
  /** Heading of the façade's outward normal. */
  houseYaw: number;
  /** Where the page-9 root crosses the path, as distance along `P9`. */
  root: [number, number];
}

export { route, turn, type Route } from "@shared/garden/moves";

/** Creates a frame; `resetFrame` gives it the tale's resting state. */
export function createFrame(): Frame {
  return resetFrame({ mila: restPose(), ninon: restPose() } as Frame);
}

/** Puts a frame back to the resting state every page starts from. */
export function resetFrame(f: Frame): Frame {
  f.keyFrom = "night";
  f.keyTo = "night";
  f.keyMix = 0;
  Object.assign(f.mila, restPose());
  Object.assign(f.ninon, restPose(), { visible: false });
  f.gourd = { from: "branch", to: "branch", k: 0, glow: 1 };
  f.hold = 0;
  f.carry = { side: 0, height: 0.85, forward: 0.24 };
  f.branchA = 0;
  f.branchB = 0;
  f.gift = { k: 0, hold: 0 };
  f.shutters = 1;
  f.shut = 0;
  f.shimmer = 0;
  f.lit = 1;
  f.gold = 1;
  f.stars = 1;
  f.treeGlow = 0;
  f.run = 0;
  f.runK = 0;
  f.home = 0.8;
  f.flies = 1;
  f.leap = 0;
  f.lamp = 0;
  f.stir = -1;
  f.crow = -1;
  f.sparks = 0;
  f.breakfast = false;
  return f;
}

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;
// Routes of the garden (x, z), all on the stepping-stone path of the master layout.
// She stops in the gate's opening as both lenses see it, not behind its post.
const P1_COME = route([
  [5.15, 1.62],
  [6.9, 1.2],
]);
const P1_GO = leaving(
  route([
    [6.9, 1.2],
    [5.4, 1.68],
    [4.8, 1.7],
  ]),
  P1_COME.at(P1_COME.length).yaw,
);
/** Man Ninon turns round to the child who comes. */
const P1_NINON = curve({ x: 8.72, z: 2.08, yaw: 1.9 }, { x: 8.42, z: 1.86, yaw: WEST + 0.25 });
const P2 = reaching(
  route([
    [1.05, 1.35],
    [-0.7, 0.95],
    [-1.55, 0.05],
  ]),
  facing(-1.55, 0.05, 1.4, -1.1),
);
const P4_MILA = reaching(
  route([
    [7.15, 1.75],
    [8.3, 1.8],
    [9.6, 1.45],
    [10.55, 0.75],
  ]),
  1.95,
  0.4,
);
// Man Ninon turns round first, then both go; at her step she comes round to the child as she stops.
const P4_NINON = reaching(
  leaving(
    route([
      [8.35, 1.2],
      [9.9, 0.75],
      [11.05, -0.05],
    ]),
    WEST + 0.3,
  ),
  -0.35,
);
const P5_COME = reaching(
  route([
    [2.1, 1.57],
    [0.75, 1.45],
  ]),
  WEST + 0.6,
);
// A few steps the way she faces at the end of page 5 (heading WEST + 0.4): feet that stay where
// they land cannot walk one way while the body faces another.
const P5_GO = leaving(
  route([
    [0.75, 1.45],
    [0.474, 1.567],
  ]),
  WEST + 0.6,
  0.2,
);
export const P9 = route([
  [-0.7, 1.0],
  [0.5, 1.28],
  [1.2, 1.45],
  [2.4, 1.66],
]);
const P10_NINON = route([
  // North of the open gate leaf, with room for the lamp in her hand.
  [7.3, 1.22],
  [6, 1.36],
  [4.75, 1.72],
]);
const P10_BACK_MILA = leaving(
  route([
    [3.5, 1.65],
    [2.3, 1.5],
  ]),
  EAST,
);
const P10_BACK_NINON = leaving(
  route([
    [4.75, 1.72],
    [3.5, 1.98],
  ]),
  P10_NINON.at(P10_NINON.length).yaw,
);

export interface PageScript {
  /** Length of the page's action in seconds; after it the scene holds its last state. */
  seconds: number;
  run(t: number, f: Frame, at: Places): void;
}

/**
 * Mila's standing spot under branch A, facing the fruit (pages 3 and 11): a little aslant, where the
 * leaves of the bent branch hang clear of her hair.
 */
function underBranchA(f: Frame, at: Places): void {
  const yaw = EAST - 0.52;
  stand(f.mila, at.giveA.x - 0.34 * Math.sin(yaw), at.giveA.z - 0.34 * Math.cos(yaw), yaw);
}

/*
 * Held against her (pages 8 to 11): the fruit sits in front of her belly, just outside the dress,
 * at 0.68 m and 0.3 m forward. Nearer or higher and it would sink into the flounces or rise to her
 * shoulder, and her hands, kept clear of the dress, would leave the shell.
 */
/** The carry that puts the fruit exactly where the bent branch holds it. */
const OFFER: Carry = { side: 0, height: 1.0, forward: 0.34 };

/** The twelve pages, in reading order. */
export const PAGES: Record<string, PageScript> = {
  // Dusk at the gate: Man Ninon hesitates, Mila comes, promises a light and sets off for the tree.
  p01: {
    seconds: 11.5,
    run(t, f) {
      f.keyFrom = f.keyTo = "dusk";
      f.lit = 0.14;
      f.stars = 0.08;
      f.ninon.visible = true;
      stroll(f.ninon, P1_NINON, t, 2.5, 4.7);
      // She bends a little towards the child who speaks to her, and nods as it is settled.
      f.ninon.lean = 0.07 * pulse(t, 4.2, 5.2, 6.4, 7.6);
      // Hands joined while she hesitates; they part as the child speaks to her.
      f.ninon.clasp = 1 - ramp(t, 4.4, 5.4);
      f.ninon.headYaw = pulse(t, 0.3, 1.2, 1.8, 2.8) * 0.5 - pulse(t, 1.8, 2.8, 3.2, 4) * 0.3;
      f.ninon.headPitch =
        0.12 +
        0.1 * ramp(t, 3.4, 4.6) +
        0.1 * pulse(t, 5.9, 6.2, 6.3, 6.8) -
        0.08 * ramp(t, 7, 8.4);
      const eased = ramp(t, 4.4, 5.6);
      feel(f.ninon, { smile: lerp(-0.5, 0.7, eased), brows: lerp(-0.8, 0.2, eased), gazeY: -0.4 });
      feel(f.mila, { smile: 0.8, brows: 0.4, gazeY: 0.5 });
      if (t < 6.2) {
        stroll(f.mila, P1_COME, t, 0.2, 4);
        f.mila.headPitch = -0.2 * ramp(t, 2.6, 3.8);
        // The child leans into what she says, up on her good reasons.
        f.mila.lean = 0.06 * pulse(t, 3.8, 4.8, 5.4, 6.2);
        // "Attendez-moi": an open hand raised towards her.
        const wave = pulse(t, 4.1, 4.8, 5.5, 6.2);
        if (wave > 0) {
          const { x, z } = f.mila;
          f.mila.right = {
            at: new THREE.Vector3(x + 0.24, 1.02, z - 0.13),
            face: new THREE.Vector3(x + 0.7, 1.12, z),
            up: [0, 1, 0.2],
            pole: armPole(1),
            k: wave,
          };
        }
      } else {
        stroll(f.mila, P1_GO, t, 6.3, 11.3);
        // A last look at her over the shoulder.
        f.mila.headYaw = 0.45 * pulse(t, 8.4, 9, 9.4, 10.2);
      }
    },
  },
  // The tree at nightfall: Mila walks under it while its calabashes light up one group at a time.
  p02: {
    seconds: 10.5,
    run(t, f) {
      f.keyFrom = "dusk";
      f.keyTo = "night";
      f.keyMix = ramp(t, 1, 7.5);
      f.lit = lerp(0.14, 1, ramp(t, 1.5, 7));
      f.stars = lerp(0.08, 1, ramp(t, 3, 8.5));
      stroll(f.mila, P2, t, 0, 7);
      // Her back follows her eyes up into the branches.
      f.mila.lean = -0.07 * ramp(t, 5.8, 7.8);
      // The light has reached the crown: her hands come together.
      f.mila.clasp = ramp(t, 7.6, 9);
      f.mila.headPitch = -0.55 * ramp(t, 2.6, 5);
      f.mila.headYaw = 0.35 * pulse(t, 7, 7.9, 8.6, 9.9);
      const wonder = ramp(t, 2.4, 4.6);
      feel(f.mila, { smile: lerp(0.3, 1, wonder), brows: wonder, gazeY: 0.8 * wonder });
    },
  },
  // The promise: branch A bends to her hands, she takes the fruit, the branch goes back up.
  p03: {
    seconds: 11,
    run(t, f, at) {
      underBranchA(f, at);
      f.mila.lean = 0.09 * pulse(t, 2.2, 3.4, 4.8, 6.6) - 0.05 * pulse(t, 6.8, 7.8, 8.8, 9.8);
      const back = 0.45 * ramp(t, 5.6, 8.2);
      f.branchA = ramp(t, 0.6, 3.2) * (1 - back);
      f.hold = ramp(t, 2.6, 3.8);
      const k = ramp(t, 4.4, 5.8);
      f.gourd = { from: "branch", to: "carry", k, glow: 1 };
      // Her hands meet the fruit where the branch holds it, then bring it to her chest.
      f.carry = {
        side: 0,
        height: lerp(OFFER.height, 0.9, ramp(t, 5.8, 7.2)),
        forward: lerp(OFFER.forward, 0.24, ramp(t, 5.8, 7.2)),
      };
      f.mila.headPitch =
        lerp(-0.42, 0.1, ramp(t, 2.2, 3.6)) -
        0.4 * pulse(t, 6.6, 7.6, 8.8, 9.4) +
        0.16 * pulse(t, 9.6, 10, 10.3, 10.8);
      // She turns her face a little out of profile as she answers the tree.
      f.mila.headYaw = -0.3 * ramp(t, 6.4, 8);
      feel(f.mila, {
        smile: lerp(0.5, 1, ramp(t, 3.4, 5)) - 0.5 * pulse(t, 6.8, 7.4, 8.8, 9.4),
        brows: 1 - 0.6 * ramp(t, 8.8, 10),
        gazeY: lerp(0.8, -0.3, ramp(t, 2.2, 3.6)) + pulse(t, 6.6, 7.4, 8.8, 9.4),
      });
    },
  },
  // A light for two: from the gate to Man Ninon's house, at the old lady's pace.
  p04: {
    seconds: 12,
    run(t, f) {
      f.ninon.visible = true;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 1 };
      f.hold = 1;
      f.carry = { side: 0.1, height: 0.9, forward: 0.22 };
      stroll(f.mila, P4_MILA, t, 2.2, 10);
      stroll(f.ninon, P4_NINON, t, 1.1, 10.4);
      f.ninon.clasp = 1 - ramp(t, 0.6, 1.4) + ramp(t, 10.6, 11.6);
      f.mila.headYaw = 0.35 * (1 - ramp(t, 2, 3.2)) + 0.4 * ramp(t, 8.6, 9.8);
      f.mila.headPitch = -0.22 * (1 - ramp(t, 2, 3.2)) - 0.25 * ramp(t, 8.6, 9.8);
      f.ninon.headYaw = -0.5 * ramp(t, 7.6, 9.4);
      f.ninon.headPitch = 0.22 * ramp(t, 3, 4) * (1 - ramp(t, 7.6, 9)) + 0.2 * ramp(t, 8, 9.6);
      // At her step they stop and turn to each other over the light: "Quelle belle lumière".
      const met = ramp(t, 9.6, 11);
      f.ninon.headYaw *= 1 - met;
      f.ninon.lean = 0.08 * met;
      f.mila.headYaw = lerp(f.mila.headYaw, 0.1, met);
      feel(f.mila, { smile: 0.9, brows: 0.4, gazeY: 0.5 * ramp(t, 8.4, 9.6) });
      feel(f.ninon, { smile: 0.8, brows: 0.4, gazeY: -0.5 });
    },
  },
  // Just for tonight: she stops, watches the sparks on the shell, glances at the tree, turns home.
  p05: {
    seconds: 10,
    run(t, f) {
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 1 };
      f.hold = 1;
      f.sparks = ramp(t, 2.4, 4);
      if (t < 7.8) {
        stroll(f.mila, P5_COME, t, 0, 3.3);
        f.mila.lean = 0.07 * ramp(t, 2.8, 3.8) * (1 - pulse(t, 4.8, 5.6, 6.2, 7));
        f.carry = { side: 0, height: lerp(0.9, 0.97, ramp(t, 2.4, 3.6)), forward: 0.25 };
        f.mila.headPitch = 0.34 * ramp(t, 2.6, 3.6) - 0.5 * pulse(t, 4.8, 5.6, 6.2, 7);
        f.mila.headYaw = 0.22 * ramp(t, 2.6, 3.6) - 1.1 * pulse(t, 4.8, 5.6, 6.2, 7);
        feel(f.mila, {
          smile: lerp(0.5, 0.95, ramp(t, 2.6, 3.8)) - 1.1 * pulse(t, 4.7, 5.4, 6.2, 7),
          brows: 0.8 * ramp(t, 2.6, 3.6) - 1.3 * pulse(t, 4.7, 5.4, 6.2, 7),
          gazeY: -0.6 * ramp(t, 2.6, 3.6) + 0.8 * pulse(t, 4.8, 5.6, 6.2, 7),
          gazeX: -0.7 * pulse(t, 4.6, 5.1, 6.4, 7),
        });
      } else {
        stroll(f.mila, P5_GO, t, 8.2, 10);
        f.mila.lean = 0.07;
        f.carry = { side: 0, height: 0.97, forward: 0.25 };
        f.mila.headPitch = 0.3;
        f.mila.headYaw = 0.22;
        feel(f.mila, { smile: 0.95, brows: 0.8, gazeY: -0.6 });
      }
    },
  },
  // Her bedroom: the calabash by the bed, the walls turning gold, the shutters pulled closed.
  p06: {
    seconds: 12,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "inside";
      const yaw = at.houseYaw;
      const side = route([at.house(-1.55, 1.25), at.house(-2.5, 1.1)]);
      const toWindow = route([at.house(-2.5, 1.1), at.house(-2.45, 1.92)]);
      f.mila.y = at.floor;
      if (t < 4.6) {
        stroll(f.mila, reaching(side, yaw + WEST, 0.4), t, 0, 2.4);
        // She sets it down with her whole back, not from the ends of her arms.
        f.mila.lean = 0.12 * pulse(t, 2.2, 3.4, 3.8, 4.8);
      } else {
        stroll(f.mila, leaving(toWindow, yaw + WEST, 0.7), t, 4.6, 7);
        if (t > 9.4) {
          const [ax, az] = at.house(-2.45, 1.92);
          const [bx, bz] = at.house(-2.2, 1.68);
          const round = curve({ x: ax, z: az, yaw }, { x: bx, z: bz, yaw: yaw - 2.1 });
          stroll(f.mila, round, t, 9.6, 11.6);
        }
      }
      f.gourd = { from: "carry", to: "table", k: ramp(t, 2.3, 3.7), glow: 1 };
      f.hold = 1 - ramp(t, 3.5, 4.3);
      f.carry = { side: 0, height: 0.88, forward: lerp(0.24, 0.36, ramp(t, 2, 3)) };
      f.shutters = 1 - ramp(t, 6.9, 8.8);
      // She leans out, takes the two leaves as they come round and draws them together.
      f.shut = pulse(t, 6.9, 8.1, 8.8, 9.8);
      f.mila.lean = 0.2 * pulse(t, 6.6, 7.4, 8.8, 9.4);
      f.shimmer = ramp(t, 3.3, 5.2);
      f.mila.headPitch = 0.3 * pulse(t, 2, 3, 4, 4.6) + 0.2 * ramp(t, 9.4, 10.4);
      feel(f.mila, { smile: 0.9, brows: 0.3, gazeY: -0.4 });
      f.home = 0;
      f.stars = 1 - 0.08 * ramp(t, 9.6, 10.6);
    },
  },
  // The night without paths: stars, calabashes, flowers and gate go out, group after group.
  p07: {
    seconds: 10,
    run(t, f) {
      f.keyFrom = "night";
      f.keyTo = "dark";
      f.keyMix = ramp(t, 1, 8.5);
      f.stars = lerp(0.92, 0.1, ramp(t, 0.4, 7));
      f.lit = lerp(1, 0.06, ramp(t, 1.4, 8.6));
      f.home = 0.8 * (1 - ramp(t, 2, 6.5));
      f.mila.visible = false;
      f.shutters = 0;
      // Her little moon trembles behind the closed shutters.
      const tremble = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 2.3);
      f.gourd = {
        from: "table",
        to: "table",
        k: 1,
        glow: lerp(0.95, 0.4 + 0.25 * tremble, ramp(t, 5, 8.5)),
      };
    },
  },
  // What Mila had kept: she opens the shutters on an emptied night, then takes the calabash back.
  p08: {
    seconds: 13,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "inside";
      f.stars = 0.1;
      f.lit = 0.06;
      const yaw = at.houseYaw;
      f.home = 0;
      f.mila.y = at.floor;
      // Away from the window and round to the bedside in one curve.
      const [wx, wz] = at.house(-2.45, 1.92);
      const [bx, bz] = at.house(-2.52, 1.12);
      const back = curve({ x: wx, z: wz, yaw }, { x: bx, z: bz, yaw: yaw + WEST });
      stroll(f.mila, back, t, 6.8, 9.6);
      f.shutters = ramp(t, 0.8, 2.8);
      // Both hands push the leaves apart, then she leans on the sill to look out.
      f.shut = pulse(t, 0, 0.95, 1.5, 2.6);
      f.shimmer = 0.45;
      f.mila.lean = 0.2 * pulse(t, 0.2, 0.8, 1.5, 2.2) + 0.16 * pulse(t, 2.8, 3.6, 6.4, 7);
      f.mila.headYaw = -0.6 * pulse(t, 3.2, 4, 4.4, 5) + 0.6 * pulse(t, 4.6, 5.4, 5.8, 6.4);
      f.mila.headPitch = -0.38 * pulse(t, 5.8, 6.4, 6.8, 7.2) + 0.3 * ramp(t, 9.6, 10.6);
      const tremble = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 2.3);
      feel(f.mila, {
        smile: lerp(0.2, -0.7, ramp(t, 2.6, 4)) + 0.5 * ramp(t, 11.4, 12.6),
        brows: lerp(0.4, -0.9, ramp(t, 3, 5)),
        gazeY: -0.5 * ramp(t, 9, 10),
      });
      f.hold = ramp(t, 9.8, 10.8);
      f.gourd = { from: "table", to: "carry", k: ramp(t, 10.8, 11.8), glow: 0.5 + 0.2 * tremble };
      f.carry = {
        side: 0,
        height: lerp(0.86, 0.68, ramp(t, 11.2, 12.4)),
        forward: lerp(0.34, 0.3, ramp(t, 11.2, 12.4)),
      };
    },
  },
  // One step after another: she trips on the root, holds the fruit against her, goes on slowly.
  p09: {
    seconds: 12.8,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "dark";
      f.stars = 0.1;
      f.lit = 0.05;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 0.42 };
      f.hold = 1;
      const [before, after] = at.root;
      if (t < 5) stroll(f.mila, P9, t, 0, 5, 0, before);
      else if (t < 6.3) stroll(f.mila, P9, t, 5, 6.3, before, after);
      else stroll(f.mila, P9, t, 7.6, 12.4, after, after + 0.85);
      // The foot catches: she pitches forward, bends, and draws the calabash in.
      const trip = pulse(t, 4.9, 5.4, 6, 7.2);
      f.mila.lean = 0.5 * trip;
      f.mila.crouch = 0.38 * trip;
      f.carry = {
        side: 0,
        height: lerp(0.68, 0.66, trip),
        forward: lerp(0.3, 0.28, ramp(t, 4.9, 5.6)),
      };
      f.mila.headPitch = 0.24 + 0.2 * trip;
      // She searches the dark on both sides before she trusts the next stone.
      f.mila.headYaw =
        0.4 * pulse(t, 1, 1.8, 2.8, 3.8) -
        0.35 * pulse(t, 8.6, 9.4, 10.2, 11) +
        0.12 * ramp(t, 11.2, 12.4);
      feel(f.mila, { smile: -0.5 + 0.4 * ramp(t, 10.8, 12.4), brows: -0.9, gazeY: -0.4 });
      f.home = 0;
    },
  },
  // The light given back: Man Ninon comes from the gate with her lamp, and they turn to the tree.
  p10: {
    seconds: 13,
    run(t, f) {
      f.keyFrom = f.keyTo = "dark";
      f.stars = 0.1;
      f.lit = 0.05;
      f.ninon.visible = true;
      f.lamp = 1;
      f.gourd = { from: "carry", to: "carry", k: 1, glow: 0.42 };
      f.hold = 1;
      f.carry = { side: 0, height: 0.68, forward: 0.3 };
      if (t < 8.6) {
        stand(f.mila, 3.5, 1.65, EAST);
        stroll(f.ninon, P10_NINON, t, 0.6, 5);
        // The old lady comes down to the child's height, and the child leans in.
        f.ninon.lean = 0.13 * pulse(t, 4.8, 6, 7.4, 8.5);
        f.mila.lean = 0.05 * pulse(t, 5.8, 6.8, 7.6, 8.5);
        f.mila.headPitch = lerp(0.3, -0.2, ramp(t, 1.4, 2.6)) + 0.5 * pulse(t, 5.8, 6.6, 7.4, 8.2);
        f.ninon.headPitch = 0.22 * ramp(t, 4, 5.2);
        // "À mon tour": her free hand opens towards the child.
        const open = pulse(t, 5.2, 6.1, 7.6, 8.5);
        if (open > 0) {
          const at = new THREE.Vector3(f.ninon.x - 0.46, 1.06, f.ninon.z - 0.18);
          f.ninon.left = {
            at,
            face: at.clone().add(new THREE.Vector3(-0.1, 0.5, 0.3)),
            up: [0, 0.1, 1],
            pole: armPole(1),
            k: open,
          };
        }
      } else {
        stroll(f.mila, P10_BACK_MILA, t, 8.6, 12.8);
        stroll(f.ninon, P10_BACK_NINON, t, 9.6, 13);
        f.ninon.headPitch = 0.15;
      }
      const comfort = ramp(t, 6.6, 8.6);
      feel(f.mila, {
        smile: lerp(-0.7, 0.5, comfort),
        brows: lerp(-1, 0.2, comfort),
        gazeY: lerp(-0.3, 0.6, ramp(t, 1.6, 2.6)) - 1.1 * pulse(t, 5.8, 6.6, 7.4, 8.2),
      });
      feel(f.ninon, { smile: 0.8, brows: 0.3, gazeY: -0.6 });
      f.home = 0;
    },
  },
  // Before the rooster crows: the fruit goes back, light runs up the trunk and out to the stars.
  p11: {
    seconds: 14,
    run(t, f, at) {
      f.keyFrom = "dark";
      f.keyTo = "night";
      f.keyMix = ramp(t, 7.4, 10.5);
      underBranchA(f, at);
      f.ninon.visible = true;
      f.lamp = 1 - 0.5 * ramp(t, 8, 10);
      stand(f.ninon, at.giveA.x - 1.2, at.giveA.z + 1.0, facing(-1.2, 1.0, 0.5, 0));
      f.ninon.headPitch = -0.3 * ramp(t, 7, 9);
      f.ninon.lean = -0.05 * ramp(t, 7, 9);
      f.mila.lean = 0.09 * pulse(t, 2.6, 4.4, 6, 7.4) - 0.07 * ramp(t, 7.4, 9.4);
      f.stir = t > 0.3 && t < 1.8 ? (t - 0.3) / 1.5 : -1;
      f.crow = t > 11.6 ? clamp((t - 11.6) / 2.4, 0, 1) : -1;
      const up = ramp(t, 6.8, 9.2);
      f.branchA = ramp(t, 2.4, 5) * (1 - up);
      const k = ramp(t, 5, 6.2);
      f.gourd = { from: "carry", to: "branch", k, glow: lerp(0.42, 1, ramp(t, 6, 7.2)) };
      f.hold = 1 - ramp(t, 6.2, 7);
      f.carry = {
        side: 0,
        height: lerp(0.68, OFFER.height, ramp(t, 1.4, 3)),
        forward: lerp(0.3, OFFER.forward, ramp(t, 1.4, 3)),
      };
      f.treeGlow = pulse(t, 6.8, 7.8, 9, 10.5);
      // Trunk first, then the limbs, then the crown; from there the lights leap to the stars.
      f.run = lerp(-0.6, 9.5, ramp(t, 6.4, 9.8));
      // A glow stays in the wood once the light has gone up to the stars.
      f.runK = ramp(t, 6.4, 6.9) * (1 - 0.65 * ramp(t, 9.4, 11.4));
      f.leap = clamp((t - 8.4) / 4.4, 0, 1);
      f.home = 0.8 * ramp(t, 9.5, 12);
      const joy = ramp(t, 6.6, 8.4);
      feel(f.mila, {
        smile: lerp(-0.3, 1, joy),
        brows: lerp(-0.6, 1, joy),
        gazeY: lerp(0, 0.8, joy),
      });
      feel(f.ninon, { smile: lerp(0.3, 1, joy), brows: joy, gazeY: 0.7 * joy });
      f.lit = lerp(0.05, 1, ramp(t, 7.6, 10));
      f.stars = lerp(0.1, 1, ramp(t, 9, 11.6));
      // From the fruit she turns to the trunk as the light runs up it.
      f.mila.headYaw = -0.25 * ramp(t, 1.6, 3) + 0.45 * ramp(t, 7, 8.4);
      f.mila.headPitch = lerp(0.2, -0.1, ramp(t, 1.4, 3)) - 0.42 * ramp(t, 6.6, 8.6);
      // Her hands, empty now, come together; the light rocks them both.
      f.mila.clasp = ramp(t, 8, 9.4);
      const beat = Math.min(t, this.seconds);
      dance(f.mila, beat, ramp(t, 9, 10.6), 0.5, 9);
      dance(f.ninon, beat, 0.8 * ramp(t, 9.4, 11), 0.5, 9.4);
    },
  },
  // What stays in the hands: at dawn the tree lowers a green calabash to Man Ninon.
  p12: {
    seconds: 13,
    run(t, f, at) {
      f.keyFrom = f.keyTo = "dawn";
      f.gold = 0;
      f.lit = 0;
      f.stars = 0;
      f.breakfast = true;
      f.gourd = { from: "branch", to: "branch", k: 1, glow: 0 };
      f.ninon.visible = true;
      const nx = at.giveB.x - 0.47;
      const nz = at.giveB.z;
      // Beyond the long root, which lies between the two of them.
      const mx = nx - 0.96;
      const mz = nz + 0.8;
      const up = ramp(t, 5.4, 7.8);
      f.branchB = ramp(t, 0.8, 3.4) * (1 - up);
      f.gift = { k: ramp(t, 4.4, 5.6), hold: ramp(t, 2.8, 4) };
      // The fruit received, she turns to the child, both faces and the calabash open to the lens:
      // the two of them stay there, over the green fruit, with the set table behind them.
      const turned = ramp(t, 6.8, 8.6);
      stroll(
        f.ninon,
        curve({ x: nx, z: nz, yaw: EAST }, { x: nx - 0.02, z: nz + 0.16, yaw: 0.15 }),
        t,
        6.6,
        9,
      );
      const fx = f.ninon.x + 0.3 * Math.sin(f.ninon.yaw);
      const fz = f.ninon.z + 0.3 * Math.cos(f.ninon.yaw);
      stand(
        f.mila,
        mx,
        mz,
        facing(mx, mz, lerp(at.giveB.x, fx, turned), lerp(at.giveB.z, fz, turned)),
      );
      f.ninon.headPitch =
        lerp(-0.32, 0.12, ramp(t, 2.4, 3.6)) + 0.14 * turned - 0.1 * ramp(t, 10.6, 11.6);
      f.ninon.headYaw = -0.55 * ramp(t, 8.2, 9.4);
      f.ninon.lean = 0.06 * pulse(t, 2.6, 3.8, 4.8, 6.4) + 0.05 * turned;
      f.mila.lean = -0.05 * pulse(t, 0.6, 2, 4.6, 6) + 0.06 * turned;
      f.mila.clasp = pulse(t, 1.4, 2.6, 8.6, 9.8);
      f.mila.headPitch = lerp(-0.34, 0.12, ramp(t, 4.4, 6.4)) - 0.34 * ramp(t, 8.6, 9.8);
      f.mila.headYaw = -0.2 * turned;
      feel(f.ninon, { smile: 0.9, brows: 0.4, gazeY: lerp(0.4, -0.6, ramp(t, 2.4, 3.6)) });
      feel(f.mila, { smile: 1, brows: 0.6, gazeY: lerp(0.6, 0.3, turned) });
      f.home = 0;
      f.flies = 0;
    },
  },
};
