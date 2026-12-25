// What the reader may touch: Mila's chacha and Jo's drum. A touch answers with its sound
// and a short gesture, laid over the page's own; a page with no touch is unchanged.
import { pulse } from "@shared/garden/moves";
import type { Instrument } from "./score";

export const TOUCHABLES = ["chacha", "ka"] as const;
export type Touchable = (typeof TOUCHABLES)[number];

/** The gesture of each instrument at one instant after a touch; all zero at rest. */
export interface Touch {
  /** Tip of the wrist that shakes the chacha (-1..1). */
  chacha: number;
  /** Hold of the touch over the drummer's left hand (0..1), and how high it is then (0 on the skin). */
  ka: { k: number; lift: number };
}

/** Sounds of a touch, in seconds after it. */
export const ANSWERS: Record<Touchable, readonly { t: number; play: Instrument }[]> = {
  chacha: [
    { t: 0.14, play: "chacha" },
    { t: 0.4, play: "chacha" },
  ],
  ka: [
    { t: 0.24, play: "ka" },
    { t: 0.56, play: "ka" },
  ],
};

/** Seconds a touch lasts; the same instrument answers again only after it. */
export const TOUCH_SECONDS: Record<Touchable, number> = { chacha: 0.7, ka: 0.85 };

export const noTouch = (): Touch => ({ chacha: 0, ka: { k: 0, lift: 0 } });

/** Fills the gestures from the seconds since each instrument was touched (Infinity: never). */
export function touchAt(since: Record<Touchable, number>, out: Touch): Touch {
  const { chacha: c, ka: d } = since;
  out.chacha = pulse(c, 0, 0.14, 0.14, 0.27) + pulse(c, 0.26, 0.4, 0.4, 0.65);
  out.ka.k = pulse(d, 0, 0.1, 0.6, 0.8);
  out.ka.lift = pulse(d, 0, 0.11, 0.12, 0.24) + pulse(d, 0.26, 0.4, 0.42, 0.56);
  return out;
}
