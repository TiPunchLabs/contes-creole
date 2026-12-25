// The instruments of the Chanté Nwèl, all synthesized with WebAudio (no recording): one call plays
// one cue of the score. They know nothing of pages or of the clock, so a QA script can render them
// offline.
import { createRng } from "@shared/random";
import type { Cue, Singer } from "./score";

/** The tonic: D4. */
const TONIC = 293.66;
const hertz = (pitch: number): number => TONIC * 2 ** (pitch / 12);

/** How a voice hums: octaves over the score, colour of the mouth (hertz), share of its loudness. */
const VOICES: Record<Singer, { octave: number; mouth: number; gain: number }> = {
  yaya: { octave: 0, mouth: 620, gain: 1 },
  lise: { octave: 0, mouth: 780, gain: 1 },
  mila: { octave: 0, mouth: 1050, gain: 0.9 },
  child: { octave: 0, mouth: 1250, gain: 0.8 },
  jo: { octave: -1, mouth: 480, gain: 1.1 },
};

export interface Band {
  /** Plays a cue now (or at `when`, in the context's time) into `out`. */
  play(cue: Omit<Cue, "t">, out: AudioNode, when?: number): void;
}

/** Builds the band on a live or an offline context. */
export function createBand(ctx: BaseAudioContext): Band {
  const rnd = createRng(1225);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 2 - 1;

  const filter = (type: BiquadFilterType, frequency: number, q = 0.7): BiquadFilterNode => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
  };
  /** A gain that rises in `attack` seconds, then falls to nothing at `length`. */
  const struck = (t: number, peak: number, attack: number, length: number): GainNode => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    return g;
  };
  /** A gain that swells, holds and dies away after `length`. */
  const held = (
    t: number,
    peak: number,
    attack: number,
    length: number,
    release: number,
  ): GainNode => {
    const g = ctx.createGain();
    const full = t + Math.min(attack, length * 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, full);
    g.gain.linearRampToValueAtTime(peak * 0.75, t + length);
    g.gain.linearRampToValueAtTime(0, t + length + release);
    return g;
  };
  const tone = (
    type: OscillatorType,
    frequency: number,
    t: number,
    end: number,
  ): OscillatorNode => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.start(t);
    o.stop(end);
    return o;
  };
  /** A burst of noise through a filter. */
  const hiss = (
    t: number,
    peak: number,
    attack: number,
    length: number,
    through: BiquadFilterNode,
    out: AudioNode,
  ): void => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source
      .connect(through)
      .connect(struck(t, peak, attack, length))
      .connect(out);
    source.start(t, rnd() * 1.4, length + 0.05);
  };

  /** A closed mouth: a soft reed through two resonances, a little vibrato once the note is set. */
  const hum = (
    singer: Singer,
    pitch: number,
    length: number,
    gain: number,
    t: number,
    out: AudioNode,
  ): void => {
    const voice = VOICES[singer];
    const f = hertz(pitch + 12 * voice.octave);
    const release = 0.16;
    const end = t + length + release + 0.02;
    const env = held(t, 0.2 * gain * voice.gain, 0.07, length * 0.94, release);
    const warm = filter("lowpass", voice.mouth, 0.9);
    const nose = filter("peaking", 260, 1.2);
    nose.gain.value = 5;
    warm.connect(nose).connect(env).connect(out);
    const vibrato = tone("sine", 4.8 + rnd() * 0.6, t, end);
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(9, t + Math.max(0.2, length));
    vibrato.connect(depth);
    for (const [type, share, cents] of [
      ["triangle", 0.8, 0],
      ["sawtooth", 0.32, 4],
    ] as const) {
      const o = tone(type, f, t, end);
      // The voice slides up into its note.
      o.detune.setValueAtTime(cents - 45, t);
      o.detune.linearRampToValueAtTime(cents, t + 0.07);
      depth.connect(o.detune);
      const level = ctx.createGain();
      level.gain.value = share;
      o.connect(level).connect(warm);
    }
  };

  /** Dry seeds against a gourd: a rush, then the knock as they land. */
  const seeds = (t: number, gain: number, colour: number, out: AudioNode): void => {
    hiss(t, 0.3 * gain, 0.012, 0.11, filter("bandpass", colour, 1.1), out);
    hiss(t + 0.045, 0.13 * gain, 0.008, 0.09, filter("bandpass", colour * 1.25, 1.6), out);
  };

  /** An open hand on a skin. */
  const skin = (t: number, gain: number, f: number, length: number, out: AudioNode): void => {
    const o = tone("sine", f * 1.7, t, t + length + 0.05);
    o.frequency.setValueAtTime(f * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    o.connect(struck(t, 0.6 * gain, 0.004, length)).connect(out);
    // The rim's ring: what a telephone's small loudspeaker can still give of a drum.
    tone("triangle", f * 2.3, t, t + length + 0.05)
      .connect(struck(t, 0.22 * gain, 0.003, length * 0.6))
      .connect(out);
    hiss(t, 0.35 * gain, 0.002, 0.05, filter("lowpass", f * 9, 0.6), out);
  };

  const chime = (pitch: number, gain: number, t: number, out: AudioNode): void => {
    for (const [times, share, length] of [
      [1, 1, 2.4],
      [2.01, 0.28, 1.3],
      [3.02, 0.1, 0.7],
    ] as const)
      tone("sine", hertz(pitch) * times, t, t + length + 0.05)
        .connect(struck(t, 0.085 * share * gain, 0.008, length))
        .connect(out);
  };

  return {
    play(cue, out, when = ctx.currentTime) {
      const { gain = 1, length = 0.5, pitch = 0 } = cue;
      switch (cue.play) {
        case "hum":
          return hum(cue.singer ?? "yaya", pitch, length, gain, when, out);
        case "chacha":
          return seeds(when, gain, 5200, out);
        case "rattle":
          // The guests are at the gate: further away, duller.
          return seeds(when, 1.1 * gain, 3600, out);
        case "ka":
          return skin(when, gain, 92, 0.42, out);
        case "chime":
          return chime(pitch, gain, when, out);
      }
    },
  };
}
