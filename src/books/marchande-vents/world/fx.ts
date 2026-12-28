// What a page asks of its place, beyond the people and the sachets. A page's timeline writes it from
// its own clock; a place only reads it.

import type { Name } from "./cast";
import type { P3 } from "./kit";

/** A held point of someone: the neck of a bag, or the tip of an index finger. */
export interface Hold {
  by: Name;
  hand: "right" | "left";
  /** How far from where it was to the hand (0..1). */
  k: number;
}

export interface Drop {
  at: P3;
  r: number;
  /** A drop that goes to a fingertip, or sits on it. */
  to?: Hold;
}

/** Most drops any page asks for at once. */
export const DROPS = 40;

export interface Fx {
  /** White air over the whole picture (0..1). */
  mist: number;
  /** The mountain holds its breath: its clouds draw close (0..1). */
  breath: number;
  /** A gust out of the summit: how far it has gone (0 none, 1 gone). */
  gust: number;
  /** The loose lock in the child's hair (0 none, 1 out). */
  lock: number;
  /** Distance the water of the falls has travelled, in metres: it falls as this grows. */
  water: number;
  /** How hard the wind blows on hems, locks and leaves (1: the usual stir). */
  wind: number;
  /** The white curls of the mountain's sneeze clear away (0..1). */
  clear: number;
  /** The fall bursts into spray at its foot (0..1). */
  splash: number;
  /** Loose drops of water. */
  drops: Drop[];
  /** Palms: how much they dance (0..1), and the bow of the one that waited (0..1). */
  dance: number;
  bow: number;
  /** The wave: its swell, the towers of foam on it, and their fall back into the sea. */
  swell: number;
  castle: number;
  castleFall: number;
}

export function restFx(): Fx {
  return {
    mist: 0,
    breath: 0,
    gust: 0,
    lock: 0,
    water: 0,
    wind: 1,
    clear: 0,
    splash: 0,
    drops: [],
    dance: 0,
    bow: 0,
    swell: 0,
    castle: 0,
    castleFall: 0,
  };
}
