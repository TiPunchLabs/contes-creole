// QA-only viewer for the tree's two characters (served by `vite` dev, never built): Konpè Lapen
// and Konpè Zanba as the tree scene builds them (`createLapen`, `createZanba`: same geometry,
// materials and pose code), under the scene's own lights and tone mapping, alone on a transparent
// background. `qa/characters.mjs` drives it to make the site's character pictures.
// window.__char.shot({ who, turn, react, seconds, size }) poses one character and returns a PNG
// data URL: `turn` is how far he is turned from the camera (radians), `react` his touched state
// (0 at rest, towards 0.5 at the top of his cheer), `seconds` the time simulated before the frame.
import * as THREE from "three";
import { createLapen } from "/src/tree/scene/critters/lapen.ts";
import { createCritterStates } from "/src/tree/scene/critters/wander.ts";
import { createZanba } from "/src/tree/scene/critters/zanba.ts";
import { EXPOSURE, LIGHTS } from "/src/tree/scene/palette.ts";

const canvas = document.createElement("canvas");
document.body.append(canvas);
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = EXPOSURE;

/** A scene lit as the tree's clearing is (landscape.ts), with one character in it. */
function stage(view) {
  const scene = new THREE.Scene();
  const { hemisphere, rim: sun, key: fill } = LIGHTS;
  scene.add(new THREE.HemisphereLight(hemisphere.sky, hemisphere.ground, hemisphere.intensity));
  const rim = new THREE.DirectionalLight(sun.color, sun.intensity);
  rim.position.set(-30, 26, 60);
  const key = new THREE.DirectionalLight(fill.color, fill.intensity);
  key.position.set(10, 20, -40);
  scene.add(rim, key, view.group);
  return scene;
}

const BUILD = { lapen: createLapen, zanba: createZanba };

/** Poses `who` and renders him, whole, in a square picture of `size` px. */
function shot({ who, turn = 0.4, react = 0, seconds = 3, size = 1536, side = 0.35, rise = 0.16 }) {
  const view = BUILD[who]();
  const scene = stage(view);
  const state = createCritterStates().find((c) => c.name === who);
  // As in the opening view: the camera stands on the -z side, the character faces it but for `turn`.
  state.pos = [0, 0];
  state.yaw = Math.PI + turn;
  state.wait = 99;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
  const eye = new THREE.Vector3(Math.sin(side) * 10, 10 * rise + 1, -Math.cos(side) * 10);
  const around = { camera: eye, teller: eye, other: eye, calm: false };
  const steps = Math.round(seconds * 60);
  for (let i = 0; i <= steps; i += 1) {
    // The cheer comes at the end, held at its height for the frame.
    state.react = i > steps - 12 ? react : 0;
    view.pose(state, i / 60, around);
  }
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(view.group);
  const centre = box.getCenter(new THREE.Vector3());
  // Far enough for the taller of his height and his width (seen at an angle) to fill the picture.
  const extent = box.getSize(new THREE.Vector3());
  const half = Math.max(extent.y, Math.hypot(extent.x, extent.z) * 0.86) / 2;
  const way = eye
    .clone()
    .sub(new THREE.Vector3(0, 1, 0))
    .normalize();
  const distance = (half * 1.12) / Math.tan((camera.fov * Math.PI) / 360) + half;
  camera.position.copy(centre).addScaledVector(way, distance);
  camera.lookAt(centre);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  canvas.style.width = canvas.style.height = "512px";
  renderer.render(scene, camera);
  const png = canvas.toDataURL("image/png");
  scene.remove(view.group);
  return png;
}

window.__char = {
  shot,
  renderer: () => {
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  },
};
