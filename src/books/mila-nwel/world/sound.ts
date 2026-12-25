// The sound of the tale: the band (instruments.ts) on the page shown, and the button that silences it.
import type { Lang } from "@app/contract";
import { createBand } from "./instruments";
import type { Cue } from "./score";

export interface Sound {
  /** False when the browser has no WebAudio: nothing will ever be heard. */
  readonly able: boolean;
  /** Whether something can be heard now. */
  readonly on: boolean;
  /** Plays one cue on the page shown; lost, never kept for later, while nothing can be heard. */
  play(cue: Omit<Cue, "t">): void;
  /** Another page: whatever the last one was playing dies away. */
  turn(): void;
  setMuted(muted: boolean): void;
  dispose(): void;
}

const MASTER = 0.8;
/** Seconds the notes of a page left take to die away. */
const FADE = 0.35;
const SILENT: Sound = {
  able: false,
  on: false,
  play: () => {},
  turn: () => {},
  setMuted: () => {},
  dispose: () => {},
};

/**
 * Opens the sound of the tale. A browser keeps it suspended until the reader's first gesture;
 * `onChange` is told whenever it starts or stops being heard. `button` is the control whose own
 * presses must not be taken for that first gesture.
 */
export function createSound(
  onChange: () => void,
  isButton: (target: EventTarget | null) => boolean,
): Sound {
  const Context = globalThis.AudioContext;
  if (!Context) return SILENT;
  let ctx: AudioContext;
  try {
    ctx = new Context();
  } catch {
    return SILENT;
  }
  const band = createBand(ctx);
  let muted = false;
  let disposed = false;

  const master = ctx.createGain();
  master.gain.value = MASTER;
  const guard = ctx.createDynamicsCompressor();
  guard.threshold.value = -12;
  guard.ratio.value = 8;
  master.connect(guard).connect(ctx.destination);
  const newBus = (): GainNode => {
    const g = ctx.createGain();
    g.connect(master);
    return g;
  };
  let bus = newBus();

  const running = (): boolean => !muted && !disposed && ctx.state === "running";

  const resume = (): void => void ctx.resume().catch(() => {});
  /** The first gesture anywhere wakes the sound; a finger only counts once it lifts. */
  const wake = (e: Event): void => {
    if (!muted && ctx.state !== "running" && !isButton(e.target)) resume();
  };
  const WAKERS = ["pointerdown", "pointerup", "keydown"] as const;
  for (const type of WAKERS) window.addEventListener(type, wake, true);
  /** A tab nobody looks at is silent. */
  const onVisible = (): void => {
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (!muted) resume();
  };
  document.addEventListener("visibilitychange", onVisible);
  ctx.addEventListener("statechange", onChange);
  resume();

  return {
    able: true,
    get on() {
      return running();
    },
    play(cue) {
      if (running()) band.play(cue, bus);
    },
    turn() {
      const left = bus;
      bus = newBus();
      const now = ctx.currentTime;
      left.gain.setValueAtTime(1, now);
      left.gain.linearRampToValueAtTime(0, now + FADE);
      setTimeout(() => left.disconnect(), FADE * 1000 + 100);
    },
    setMuted(next) {
      muted = next;
      master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.08);
      if (!muted) resume();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const type of WAKERS) window.removeEventListener(type, wake, true);
      document.removeEventListener("visibilitychange", onVisible);
      ctx.removeEventListener("statechange", onChange);
      void ctx.close().catch(() => {});
    },
  };
}

const STORAGE_KEY = "mila-nwel:muted";

/** The reader's saved choice; not muted when storage is unavailable. */
export function readMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Saves the choice; kept for this visit only when storage is blocked. */
function storeMuted(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
  } catch {
    // Storage blocked (private mode): the choice lasts until the page closes.
  }
}

const NOTE = `<path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/>`;
const ICON_ON = `<svg viewBox="0 0 24 24" aria-hidden="true">${NOTE}</svg>`;
const ICON_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true">${NOTE}<path d="M3 3l18 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const LABELS: Record<Lang, { on: string; off: string }> = {
  gcf: { on: "Woumété son-la", off: "Koupé son-la" },
  fr: { on: "Remettre le son", off: "Couper le son" },
  en: { on: "Turn the sound on", off: "Turn the sound off" },
  es: { on: "Activar el sonido", off: "Quitar el sonido" },
};

export interface SoundControl {
  readonly sound: Sound;
  setLang(lang: Lang): void;
  dispose(): void;
}

/**
 * The sound of the tale and its button. The button shows what is heard, not what was asked: while
 * the browser still holds the sound back it reads as off, and pressing it turns the sound on.
 */
export function createSoundControl(container: HTMLElement, lang: Lang): SoundControl {
  const button = document.createElement("button");
  let current = lang;
  const sound = createSound(
    () => render(),
    (target) => target instanceof Node && button.contains(target),
  );
  /** Syncs the icon and the accessible name with what is heard. */
  function render(): void {
    const { on } = sound;
    button.lang = current;
    button.setAttribute("aria-label", LABELS[current][on ? "off" : "on"]);
    button.innerHTML = on ? ICON_ON : ICON_OFF;
    button.dataset.on = String(on);
  }
  if (sound.able) {
    button.type = "button";
    button.className = "nwel-sound";
    // Pressing it is not a touch on the scene behind.
    const stop = (e: Event): void => e.stopPropagation();
    button.addEventListener("pointerdown", stop);
    button.addEventListener("pointerup", stop);
    button.addEventListener("click", () => {
      const muted = sound.on;
      storeMuted(muted);
      sound.setMuted(muted);
      render();
    });
    sound.setMuted(readMuted());
    render();
    container.append(button);
  }
  return {
    sound,
    setLang(next) {
      current = next;
      if (sound.able) render();
    },
    dispose() {
      sound.dispose();
      button.remove();
    },
  };
}
