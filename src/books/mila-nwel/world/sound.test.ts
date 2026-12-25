// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSoundControl, readMuted } from "./sound";

/** An AudioNode, or a parameter, that takes anything it is told. */
const anything = (): unknown =>
  new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : anything()),
    set: () => true,
    apply: () => anything(),
  });

/** A context the browser holds back until `resume` is called from a gesture. */
class HeldContext extends EventTarget {
  static last: HeldContext;
  static gesture = false;
  state = "suspended";
  sampleRate = 100;
  currentTime = 0;
  destination = {};
  oscillators = 0;
  constructor() {
    super();
    HeldContext.last = this;
  }
  createBuffer = (_: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
  createOscillator = () => (this.oscillators++, anything());
  createGain = anything;
  createBiquadFilter = anything;
  createBufferSource = anything;
  createConvolver = anything;
  createDynamicsCompressor = anything;
  createStereoPanner = anything;
  set(state: string): void {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
  resume = async () => void (HeldContext.gesture && this.set("running"));
  suspend = async () => this.set("suspended");
  close = vi.fn(async () => this.set("closed"));
}

const mount = () => {
  const container = document.createElement("div");
  document.body.append(container);
  const control = createSoundControl(container, "fr");
  return { container, control, button: container.querySelector<HTMLButtonElement>(".nwel-sound") };
};

describe("the sound of the tale", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    HeldContext.gesture = false;
    document.body.replaceChildren();
  });

  it("has no button and stays silent without WebAudio", () => {
    vi.stubGlobal("AudioContext", undefined);
    const { control, button } = mount();
    expect(button).toBeNull();
    expect(() => {
      control.sound.play({ play: "ka" });
      control.sound.turn();
      control.setLang("es");
      control.dispose();
    }).not.toThrow();
  });

  it("loses what is played while held back, and wakes at the first gesture", () => {
    vi.stubGlobal("AudioContext", HeldContext);
    const { control, button } = mount();
    const before = HeldContext.last.oscillators;
    control.sound.play({ play: "ka" });
    expect(HeldContext.last.oscillators).toBe(before);
    expect(button?.getAttribute("aria-label")).toBe("Remettre le son");
    HeldContext.gesture = true;
    window.dispatchEvent(new Event("pointerup"));
    expect(button?.getAttribute("aria-label")).toBe("Couper le son");
    control.sound.play({ play: "ka" });
    expect(HeldContext.last.oscillators).toBeGreaterThan(before);
    control.dispose();
    expect(HeldContext.last.close).toHaveBeenCalledOnce();
    expect(document.querySelector(".nwel-sound")).toBeNull();
  });

  it("turns the sound on when the button itself is the first gesture, then off, and remembers", () => {
    vi.stubGlobal("AudioContext", HeldContext);
    const { control, button } = mount();
    HeldContext.gesture = true;
    button?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    button?.click();
    expect(control.sound.on).toBe(true);
    expect(readMuted()).toBe(false);
    button?.click();
    expect(control.sound.on).toBe(false);
    expect(readMuted()).toBe(true);
    window.dispatchEvent(new Event("pointerdown"));
    expect(control.sound.on).toBe(false);
    control.setLang("en");
    expect(button?.getAttribute("aria-label")).toBe("Turn the sound on");
    control.dispose();
  });
});
