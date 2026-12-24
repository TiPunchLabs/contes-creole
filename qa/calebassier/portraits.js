// QA only: close portraits of the figures of a page, front, three quarters, profile and back, in the
// painted materials and an even light, so that the faces of both tales can be judged side by side.
import * as THREE from "three";

/** One renderer for all: a new one per head sometimes drew a head with another's paint. */
let renderer;

/** Renders one head; returns a PNG data URL of its four views. */
export function portrait(scene, figure, half, size = 420) {
  const head = figure.getObjectByName("head");
  const hidden = [];
  const hide = (o) => o.visible && (hidden.push(o), (o.visible = false));
  for (const o of scene.children) if (!o.isLight && o.name !== "people") hide(o);
  for (const o of figure.parent.children) if (o !== figure) hide(o);
  renderer ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setSize(size * 4, size);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  scene.updateMatrixWorld(true);
  const at = head.getWorldPosition(new THREE.Vector3());
  const turn = head.getWorldQuaternion(new THREE.Quaternion());
  const camera = new THREE.PerspectiveCamera(20, 1, 0.05, 6);
  // The back is what a page shows of whoever walks away.
  const VIEWS = [0, 0.75, Math.PI / 2, 2.5];
  renderer.compile(scene, camera);
  VIEWS.forEach((a, i) => {
    const way = new THREE.Vector3(Math.sin(a), 0.03, Math.cos(a)).applyQuaternion(turn);
    camera.position.copy(at).addScaledVector(way, half / Math.tan(THREE.MathUtils.degToRad(10)));
    camera.lookAt(at);
    renderer.setViewport(i * size, 0, size, size);
    renderer.setScissor(i * size, 0, size, size);
    renderer.setClearColor("#d9c7a8");
    // Twice: the first drawing only hands the paints over from the page's own renderer.
    for (let pass = 0; pass < 2; pass++) {
      renderer.clear();
      renderer.render(scene, camera);
    }
  });
  // The paints keep the brush in the alpha: the picture is read without it.
  const gl = renderer.getContext();
  const [w, h] = [size * 4, size];
  const raw = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  const image = new ImageData(w, h);
  for (let y = 0; y < h; y++)
    image.data.set(raw.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
  sheet.getContext("2d").putImageData(image, 0, 0);
  const url = sheet.toDataURL("image/png");
  for (const o of hidden) o.visible = true;
  return url;
}
