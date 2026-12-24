import * as THREE from "three";

/** What a face can move: her eyes, her mouth and her brows, found on the built figure. */
export interface FaceRig {
  eyes: {
    /** The open eye, and the closed one shown in its place (without it the eye is flattened). */
    open: THREE.Object3D;
    closed: THREE.Object3D | null;
    /** Iris, pupil and glint, slid together over the white. */
    gaze: { part: THREE.Object3D; at: THREE.Vector3 }[];
    height: number;
  }[];
  /** Her lips, each with its resting shape: the smile bends them, nothing is drawn over them. */
  lips: { mesh: THREE.Mesh; rest: Float32Array; half: number; bent: number }[];
  brows: { part: THREE.Object3D; at: THREE.Vector3; turn: number; side: number }[];
}

/** What a face says at one instant. */
export interface Mood {
  /** Where the eyes look, against the head: −1 … 1 to her left, −1 … 1 up. */
  gazeX: number;
  gazeY: number;
  /** −1 worried, 0 calm, 1 smiling. */
  smile: number;
  /** −1 brows knit, 1 brows raised in wonder. */
  brows: number;
  /** Lids held down (0..1): asleep, or eyes lowered. */
  lids: number;
}

/** A calm face looking ahead. */
export function restMood(): Mood {
  return { gazeX: 0, gazeY: 0, smile: 0.35, brows: 0, lids: 0 };
}

/** Records the resting place of an eye's moving parts. */
export function rigEye(
  open: THREE.Object3D,
  parts: THREE.Object3D[],
  closed: THREE.Object3D | null = null,
): FaceRig["eyes"][number] {
  return {
    open,
    closed,
    gaze: parts.map((part) => ({ part, at: part.position.clone() })),
    height: open.scale.y,
  };
}

/** Records the resting shape of a lip; its geometry belongs to this face alone. */
export function rigLip(mesh: THREE.Mesh): FaceRig["lips"][number] {
  const { array } = mesh.geometry.getAttribute("position");
  mesh.geometry.computeBoundingBox();
  const half = mesh.geometry.boundingBox?.max.x ?? 1;
  return { mesh, rest: Float32Array.from(array), half, bent: 0 };
}

/** How far the corners of the lips go up in a full smile, and how much wider they get. */
const SMILE = { lift: 0.0072, widen: 0.12 } as const;

/** Bends a lip to a smile (1) or a worried mouth (−1): its corners rise or fall, its middle stays. */
function bendLip(lip: FaceRig["lips"][number], smile: number): void {
  const amount = smile > 0 ? smile : smile * 0.6;
  if (Math.abs(amount - lip.bent) < 1e-3) return;
  lip.bent = amount;
  const { mesh, rest, half } = lip;
  const position = mesh.geometry.getAttribute("position");
  const wide = 1 + SMILE.widen * Math.max(0, amount);
  for (let i = 0; i < position.count; i++) {
    const x = rest[i * 3];
    const corner = (x / half) ** 2;
    position.setXYZ(
      i,
      x * wide,
      rest[i * 3 + 1] + (SMILE.lift * amount * (corner - 0.25)) / mesh.scale.y,
      rest[i * 3 + 2],
    );
  }
  position.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
}

/** Records the resting place of a brow; `side` is −1 on her right, 1 on her left. */
export function rigBrow(part: THREE.Object3D, side: number): FaceRig["brows"][number] {
  return { part, at: part.position.clone(), turn: part.rotation.z, side };
}

/** Length of a blink in seconds, and the mean time between two. */
const BLINK = { seconds: 0.16, every: 3.7 } as const;

/** Whether the lids are down at `time`: one blink per slot, at an uneven moment of the slot. */
function blinking(time: number): boolean {
  const slot = Math.floor(time / BLINK.every);
  const at = (0.2 + 0.7 * Math.abs((Math.sin(slot * 12.9898) * 43758.5453) % 1)) * BLINK.every;
  const t = time - slot * BLINK.every;
  return t > at && t < at + BLINK.seconds;
}

/** Puts a mood on a face; `time` 0 (reduced motion) neither blinks nor lets the eyes wander. */
export function applyMood(rig: FaceRig, mood: Mood, time: number): void {
  const shut = mood.lids > 0.6 || (time > 0 && blinking(time));
  const slot = Math.floor(time / 1.9);
  const stray = time > 0 ? 0.12 : 0;
  const gx = THREE.MathUtils.clamp(mood.gazeX + stray * Math.sin(slot * 7.3), -1, 1);
  const gy = THREE.MathUtils.clamp(mood.gazeY + stray * 0.6 * Math.sin(slot * 4.1), -1, 1);
  for (const eye of rig.eyes) {
    if (eye.closed) {
      eye.open.visible = !shut;
      eye.closed.visible = shut;
    } else eye.open.scale.y = eye.height * (shut ? 0.16 : 1);
    for (const { part, at } of eye.gaze)
      part.position.set(at.x + gx * 0.0065, at.y + gy * 0.0026, at.z - Math.abs(gx) * 0.0008);
  }
  for (const lip of rig.lips) bendLip(lip, THREE.MathUtils.clamp(mood.smile, -1, 1));
  for (const brow of rig.brows) {
    brow.part.position.copy(brow.at);
    brow.part.position.y += 0.006 * mood.brows;
    brow.part.rotation.z = brow.turn - brow.side * 0.32 * Math.min(0, mood.brows) * -1;
  }
}
