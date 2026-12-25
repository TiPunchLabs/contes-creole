// The song of the tale and everything that is heard on each page, as data: when, on which
// instrument, how high. The gestures of `pages.ts` read their beats here, so that a hand and its
// sound can never part. The melody is an original one, hummed without words: change `SONG` to change
// it everywhere. Only the chacha, the ka, the voices and the three grains of light are heard (owner's
// ruling of 2026-12-24): no ambience, and the other instruments are played in silence.

/** Pitches in semitones from the tonic, lengths in units (a quaver). */
type Line = readonly (readonly [pitch: number, units: number])[];

/** The carol, line by line, one note a syllable (French words). */
export const SONG = {
  /** « Dans la nuit de Noël… »: its first three notes are the ones Man Yaya still knows. */
  night: [
    [-5, 1],
    [0, 1],
    [4, 1],
    [5, 1],
    [4, 1],
    [2, 2],
  ],
  /** « … une voix m'appelle »: left open on the third, it waits for its answer. */
  call: [
    [2, 1],
    [4, 1],
    [5, 1],
    [7, 1],
    [4, 2],
  ],
  /** « J'arrive ! » */
  answer: [
    [7, 1],
    [12, 2],
  ],
  /** « J'ai gardé ma chaise pour toi »: Mila's own verse, heard on page 11 only. */
  chair: [
    [7, 1],
    [9, 1],
    [7, 1],
    [5, 1],
    [4, 1],
    [5, 1],
    [2, 2],
  ],
  /** « Viens t'asseoir à côté de moi »: the song comes home. */
  beside: [
    [2, 1],
    [4, 1],
    [5, 1],
    [7, 1],
    [5, 1],
    [4, 1],
    [2, 1],
    [0, 2],
  ],
} as const satisfies Record<string, Line>;

export type Singer = "yaya" | "mila" | "lise" | "jo" | "child";
export type Instrument = "hum" | "chacha" | "rattle" | "ka" | "chime";

/** One sound of a page. */
export interface Cue {
  /** Second of the page's own clock. */
  t: number;
  play: Instrument;
  /** Semitones from the tonic. */
  pitch?: number;
  /** Seconds, for the instruments that hold their notes. */
  length?: number;
  /** Share of the instrument's own loudness (1 when absent). */
  gain?: number;
  singer?: Singer;
}

/** Instants of the strikes, shared with the gestures. */
export const BEATS = {
  p03: { hum: [0.6, 1.2, 1.8], chacha: [2.9, 3.6, 4.3] },
  p05: {
    knee: [0.6, 1.3, 2.0, 3.0, 3.7],
    fast: [2.2, 2.45, 2.7, 2.95, 3.2],
    chacha: [6.1, 6.9, 7.7, 8.5],
    ka: [6.3, 7.1, 7.9, 8.7],
  },
  p06: { fork: [0.9, 1.7, 2.5, 3.3] },
  p07: { chacha: [6.4, 7.4, 8.4] },
  p08: { chacha: [3.2, 4.9, 5.7] },
  p09: { chacha: [1.4, 2.8, 4.2, 5.6, 7, 8.4] },
  p11: { ka: [11, 11.7, 12.4, 13.1, 13.8] },
} as const;

/** The same sound at several instants. */
const at = (times: readonly number[], play: Instrument, gain = 1): Cue[] =>
  times.map((t) => ({ t, play, gain }));

/** Hums lines one after the other from `t`, at `unit` seconds a unit. */
function sing(
  singer: Singer,
  t: number,
  unit: number,
  lines: readonly (keyof typeof SONG)[],
  gain = 1,
): Cue[] {
  let now = t;
  return lines.flatMap((name) =>
    SONG[name].map(([pitch, units]) => {
      const cue: Cue = { t: now, play: "hum", singer, pitch, length: units * unit, gain };
      now += units * unit;
      return cue;
    }),
  );
}

/** One of the three grains of light: a small bell, two octaves over the voices. */
const chime = (t: number, pitch: number, gain = 1): Cue => ({
  t,
  play: "chime",
  pitch: pitch + 24,
  gain,
});
/** The three notes everybody knows. */
const THREE = [SONG.night[0][0], SONG.night[1][0], SONG.night[2][0]] as const;

/** The two guests at the gate, heard from the terrace: her chacha, then his palm (`firstGuests`). */
const GATE: Cue[] = [
  ...at(
    Array.from({ length: 21 }, (_, i) => 0.21 + (i * Math.PI) / 7.5),
    "rattle",
    0.5,
  ),
  ...at(
    Array.from({ length: 11 }, (_, i) => ((i + 1) * Math.PI - 0.6) / 3.75),
    "rattle",
  ),
];

/** Where the walk of page 9 sings the carol, twice. */
const WALK = { t: 0.33, unit: 1 / 3 } as const;
const VERSE = 16 * WALK.unit;

/** Everything heard on each page; an empty one is silent. Page 4 has no voice: nobody remembers the rest of the song. */
export const SCORE: Record<string, readonly Cue[]> = {
  p01: GATE,
  p02: [],
  p03: [
    ...BEATS.p03.hum.map((t, i): Cue => ({
      t,
      play: "hum",
      singer: "yaya",
      pitch: THREE[i],
      length: 0.45,
    })),
    ...at(BEATS.p03.chacha, "chacha"),
    ...BEATS.p03.chacha.map((t, i) => chime(t + 0.05, THREE[i])),
  ],
  p04: [8.4, 9.1, 9.8].map((t, i) => chime(t, THREE[i], 0.5)),
  p05: [
    ...at(BEATS.p05.fast, "chacha", 0.7),
    ...at(BEATS.p05.chacha, "chacha"),
    ...at(BEATS.p05.ka, "ka"),
    chime(9.2, THREE[0]),
  ],
  p06: [...sing("lise", 4.9, 2 / 3, ["night"]), chime(6.3, THREE[1], 0.8)],
  p07: [
    ...sing("yaya", 6.57, 1 / 3, ["night", "call"]),
    ...at(BEATS.p07.chacha, "chacha", 0.6),
    chime(8.15, THREE[2], 0.8),
  ],
  p08: [
    ...sing("mila", 3.05, 0.3, ["answer"]),
    ...sing("child", 4.75, 0.42, ["answer"], 0.8),
    ...sing("child", 5.0, 0.42, ["answer"], 0.6),
    ...sing("child", 5.25, 0.42, ["answer"], 0.6),
    ...at(BEATS.p08.chacha, "chacha", 0.7),
  ],
  p09: [0, 1]
    .flatMap((verse) => {
      const t = WALK.t + verse * VERSE;
      const u = WALK.unit;
      return [
        ...sing("yaya", t, u, ["night", "call", "answer"], 0.5),
        ...sing("mila", t, u, ["night", "call", "answer"], 0.42),
        ...sing("jo", t + 0.03, u, ["night", "call"], 0.35),
      ];
    })
    .concat(at(BEATS.p09.chacha, "chacha", 0.6)),
  p10: [],
  p11: [
    ...sing("mila", 4.42, 0.27, ["chair", "beside"]),
    ...sing("child", 9.4, 0.32, ["answer"]),
    ...at(BEATS.p11.ka, "ka", 0.8),
    ...sing("yaya", 11, 0.35, ["beside"], 0.7),
    ...sing("mila", 11, 0.35, ["beside"], 0.6),
    ...sing("jo", 11.03, 0.35, ["beside"], 0.5),
    // The children come in a note late.
    ...sing("child", 11.05, 0.35, ["beside"], 0.4).slice(1),
  ],
  p12: [],
};
