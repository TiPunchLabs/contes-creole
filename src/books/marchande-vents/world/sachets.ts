// The little clear bags of wind: the same pouch and tie on the stall, in a hand and in the air.

import * as THREE from "three";
import { mesh, type Kit } from "./kit";

/** The five winds in their order on the stall (grey, blue, green, white, ochre), then the child's own. */
export const TIES = ["#646a74", "#2f6fd1", "#3f9a4a", "#f7f5ee", "#e3a13a", "#f0d67a"] as const;

/** Height of a pouch (metres). */
export const TALL = 0.22;

/** Clear film: nearly nothing seen from the front, a bright edge and two glints. */
function filmMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){
      vec4 at=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=-at.xyz; vP=position;
      gl_Position=projectionMatrix*at; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){
        vec3 n=normalize(vN); float edge=pow(1.-abs(dot(n,normalize(vV))),1.6);
        float glint=smoothstep(.9,.98,abs(dot(n,normalize(vec3(-.55,.35,.75)))))*.7;
        float crease=smoothstep(.86,1.,sin(vP.x*95.+vP.y*38.))*.22;
        float a=clamp(.16+.7*edge+glint+crease,0.,.92);
        gl_FragColor=vec4(mix(vec3(.82,.9,.94),vec3(1.),edge+glint),a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export interface Sachet {
  group: THREE.Group;
  /** `untie` 0 knotted, 1 the tie hanging loose and the neck open; `puff` how full of air. */
  set(untie: number, puff: number, held?: boolean): void;
}

export function createSachets(kit: Kit): Sachet[] {
  const film = filmMaterial();
  const lathe = (points: [number, number][]): THREE.LatheGeometry =>
    new THREE.LatheGeometry(
      points.map(([r, y]) => new THREE.Vector2(r, y)),
      28,
    );
  const body = lathe([
    [0.001, 0.004],
    [0.07, 0],
    [0.083, 0.03],
    [0.074, 0.09],
    [0.046, 0.14],
    [0.018, 0.168],
  ]);
  const neck = lathe([
    [0.018, 0],
    [0.027, 0.028],
    [0.045, 0.056],
  ]);
  const ring = new THREE.TorusGeometry(0.021, 0.0065, 8, 24);
  // A soft strand, hanging from the neck.
  const tail = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.032, 0.012),
      new THREE.Vector3(0, -0.07, 0.008),
    ]),
    12,
    0.0035,
    6,
  );
  return TIES.map((color) => {
    const group = new THREE.Group();
    const flat = new THREE.Group();
    flat.scale.z = 0.66;
    group.add(flat);
    const pouch = mesh(flat, body, film);
    const top = mesh(flat, neck, film, [0, 0.166, 0]);
    pouch.renderOrder = top.renderOrder = 5;
    const paint = kit.paint(color);
    const knot = mesh(group, ring, paint, [0, 0.168, 0], [Math.PI / 2, 0, 0]);
    const tails = [-1, 1].map((s) => mesh(group, tail, paint, [s * 0.016, 0.168, 0.012]));
    return {
      group,
      set(untie, puff, held = false) {
        pouch.scale.set(1 + 0.45 * puff, 1 + 0.15 * puff, 1 + 0.6 * puff);
        const flare = held ? 0.25 : 1.1;
        top.scale.set(1 + flare * untie, 1, 1 + flare * untie);
        // Once undone the ring is gone: two loose strands, as fine as before, hang down the film.
        knot.visible = untie < 0.45;
        knot.scale.set(1 + 0.6 * untie, 1 + 0.6 * untie, 1);
        tails.forEach((t, i) => {
          const s = i ? 1 : -1;
          t.position.set(s * (0.016 + 0.006 * untie), 0.168, 0.012 + 0.014 * untie);
          t.rotation.set(-0.3 * untie, 0, s * (0.55 - 0.25 * untie));
          t.scale.y = 1 + 0.35 * untie;
        });
      },
    };
  });
}
