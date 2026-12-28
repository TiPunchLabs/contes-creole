// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";

const rendered = vi.hoisted(() => vi.fn());

vi.mock("three", async (importOriginal) => {
  const THREE = await importOriginal<typeof import("three")>();
  /** WebGL-free stand-in recording draw calls. */
  class FakeRenderer {
    outputColorSpace = "";
    toneMapping = 0;
    toneMappingExposure = 1;
    render = rendered;
    pixelRatio = 0;
    /** Records the requested pixel ratio. */
    setPixelRatio(ratio: number): void {
      this.pixelRatio = ratio;
    }
    /** No-op. */
    setSize(): void {}
    /** No-op. */
    dispose(): void {}
    /** No-op. */
    forceContextLoss(): void {}
  }
  return { ...THREE, WebGLRenderer: FakeRenderer };
});

describe("createStage render hook", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Runs one animation frame of a freshly started stage. */
  async function oneFrame(render?: () => void): Promise<void> {
    let tick: FrameRequestCallback = () => {};
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => ((tick = cb), 1));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const { createStage } = await import("./stage");
    const stage = createStage(document.createElement("div"));
    stage.start(() => {}, render);
    tick(16);
  }

  it("renders the scene itself by default", async () => {
    rendered.mockClear();
    await oneFrame();
    expect(rendered).toHaveBeenCalledTimes(1);
  });

  it("lets a world take over rendering", async () => {
    rendered.mockClear();
    const custom = vi.fn();
    await oneFrame(custom);
    expect(custom).toHaveBeenCalledTimes(1);
    expect(rendered).not.toHaveBeenCalled();
  });
});

describe("createStage options", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the historical defaults", async () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const { createStage } = await import("./stage");
    const stage = createStage(document.createElement("div"));
    expect(stage.renderer.toneMappingExposure).toBe(1.15);
    expect((stage.renderer as unknown as { pixelRatio: number }).pixelRatio).toBe(1.5);
  });

  it("applies exposure and pixel-ratio cap", async () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const { createStage } = await import("./stage");
    const stage = createStage(document.createElement("div"), { exposure: 1.05, maxPixelRatio: 1 });
    expect(stage.renderer.toneMappingExposure).toBe(1.05);
    expect((stage.renderer as unknown as { pixelRatio: number }).pixelRatio).toBe(1);
  });
});

describe("createStage story time", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** A started stage whose screen ticks when told, with what each picture was given. */
  async function running() {
    let tick: FrameRequestCallback = () => {};
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => ((tick = cb), 1));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const { createStage } = await import("./stage");
    const stage = createStage(document.createElement("div"));
    const steps: { dt: number; elapsed: number }[] = [];
    stage.start((_time, dt, elapsed) => steps.push({ dt, elapsed }));
    return { stage, steps, tick: (now: number) => tick(now) };
  }
  const told = (steps: { elapsed: number }[]) => steps.reduce((sum, s) => sum + s.elapsed, 0);

  it.each([60, 30, 20, 10, 5])("keeps the story's pace at %i pictures a second", async (hz) => {
    const { steps, tick } = await running();
    for (let i = 0; i <= 10 * hz; i++) tick(1000 + (i * 1000) / hz);
    expect(told(steps)).toBeCloseTo(10, 6);
    expect(Math.max(...steps.map((s) => s.dt))).toBeLessThanOrEqual(0.05);
  });

  it("does not move the story while the world is covered", async () => {
    const { stage, steps, tick } = await running();
    tick(1000);
    tick(1033);
    stage.canvas.parentElement?.setAttribute("data-cover", "hidden");
    tick(1066);
    tick(9000);
    stage.canvas.parentElement?.removeAttribute("data-cover");
    tick(9033);
    expect(steps.at(-1)?.elapsed).toBe(0);
    expect(told(steps)).toBeCloseTo(0.033, 6);
  });

  it("does not move the story across a stay in the background", async () => {
    const { steps, tick } = await running();
    const visibility = vi.spyOn(document, "visibilityState", "get");
    tick(1000);
    tick(1033);
    visibility.mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    visibility.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    tick(60000);
    expect(steps.at(-1)?.elapsed).toBe(0);
    expect(told(steps)).toBeCloseTo(0.033, 6);
  });

  it("caps what one stalled picture carries", async () => {
    const { steps, tick } = await running();
    tick(1000);
    tick(4000);
    expect(steps.at(-1)?.elapsed).toBe(0.25);
  });
});
