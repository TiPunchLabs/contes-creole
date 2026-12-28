import * as THREE from "three";
import { isPhone } from "../gesture";
import { disposeObject } from "./dispose";
import { coveredFps, EASY_FPS, FULL_FPS, isDue } from "./pace";

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface Stage {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  project(point: THREE.Vector3): ScreenPoint;
  pointer(event: PointerEvent): { x: number; y: number };
  /**
   * Starts the loop; `render` replaces the default `renderer.render(scene, camera)`. `dt` is a
   * simulation step, never over 50 ms; `elapsed` is the time that really passed, for a story that
   * must keep its pace on a slow machine (0 on the first picture and after the page was held).
   */
  start(frame: (time: number, dt: number, elapsed: number) => void, render?: () => void): void;
  stop(): void;
  /** Pictures drawn a second, at most, for now. */
  readonly fps: number;
  /** Draws at the easy pace while hardly anything moves (a phone always does). */
  rest(on: boolean): void;
  dispose(): void;
}

const BASE_FOV = 50;
const MIN_ASPECT = 1.25;
const MAX_FOV = 78;
/** Seconds of story one picture carries at most (4 a second); past it the page stalled. */
const MAX_ELAPSED = 0.25;

/**
 * Vertical FOV for `aspect`: `base` on wide screens, widened on narrow (portrait) ones so the
 * horizontal view stays the one `MIN_ASPECT` would give, up to `MAX_FOV`.
 */
export function fitFov(base: number, aspect: number): number {
  if (aspect >= MIN_ASPECT) return base;
  const half = Math.atan((Math.tan((base * Math.PI) / 360) * MIN_ASPECT) / aspect);
  return Math.min(MAX_FOV, (half * 360) / Math.PI);
}

export interface StageOptions {
  /** Tone-mapping exposure (default 1.15, the v13 value). */
  exposure?: number;
  /** Upper bound of the device pixel ratio (default 1.5). */
  maxPixelRatio?: number;
}

/** Full-size canvas with the v13 renderer settings and a pausable render loop. Throws without WebGL. */
export function createStage(container: HTMLElement, options: StageOptions = {}): Stage {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  container.append(canvas);
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      // Every world draws through its own post-processing: the canvas only receives a flat sheet.
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
  } catch (err) {
    canvas.remove();
    throw err;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, options.maxPixelRatio ?? 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure ?? 1.15;
  const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 600);
  const scene = new THREE.Scene();
  const projected = new THREE.Vector3();
  const t0 = performance.now();
  let width = 1;
  let height = 1;
  let raf = 0;
  let last = 0;
  /** When the story was last moved on; 0 while nothing of it is seen. */
  let since = 0;
  const hold = (): void => {
    if (document.visibilityState === "hidden") since = 0;
  };
  const fullPace = isPhone() ? EASY_FPS : FULL_FPS;
  let fps = fullPace;

  const resize = (): void => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = fitFov(BASE_FOV, camera.aspect);
    camera.updateProjectionMatrix();
  };

  const stop = (): void => {
    document.removeEventListener("visibilitychange", hold);
    cancelAnimationFrame(raf);
    raf = 0;
  };

  return {
    canvas,
    renderer,
    scene,
    camera,
    project: (point) => {
      projected.copy(point).project(camera);
      return {
        x: ((projected.x + 1) / 2) * width,
        y: ((1 - projected.y) / 2) * height,
        visible: projected.z < 1,
      };
    },
    pointer: (event) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return { x: 0, y: 0 };
      return {
        x: ((event.clientX - r.left) / r.width) * 2 - 1,
        y: -(((event.clientY - r.top) / r.height) * 2 - 1),
      };
    },
    start: (frame, render) => {
      stop();
      last = since = 0;
      document.addEventListener("visibilitychange", hold);
      const loop = (now: number): void => {
        raf = requestAnimationFrame(loop);
        const pace = coveredFps(canvas, fps);
        if (pace === 0) since = 0;
        if (last && !isDue(now - last, pace)) return;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        const elapsed = since ? Math.min(MAX_ELAPSED, (now - since) / 1000) : 0;
        last = since = now;
        resize();
        frame((now - t0) / 1000, dt, elapsed);
        if (render) render();
        else renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(loop);
    },
    stop,
    get fps() {
      return fps;
    },
    rest: (on) => {
      fps = on ? EASY_FPS : fullPace;
    },
    dispose: () => {
      stop();
      disposeObject(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
