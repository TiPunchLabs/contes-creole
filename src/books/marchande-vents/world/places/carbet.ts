// The second fall of the Carbet, after photographs: a green amphitheatre open on a white sky, the
// narrow fall in two steps and a bed of boulders. The
// water is a moving picture: `fx.water` is how far the fall has travelled, so that it can climb and
// come down again. The river takes no part in the magic: it always runs away from the foot of the fall.

import * as THREE from "three";
import { clamp } from "@shared/math";
import { floor, mesh, type Kit } from "../kit";
import { bushes, puffSprite, puffTexture } from "./land";
import { weathered } from "./rocks";
import type { Place } from "./types";

export const FALL = { x: 0.6, z: -16, top: 12.5, width: 1.25 } as const;
/** The ledge between the two steps of the fall. */
const LEDGE = 6.3;
/** Speed of the river, in the streaks' own measure. */
const FLOW = 2;

/** Streaks of white water, moving down as `uWater` grows. */
function waterMaterial(uWater: { value: number }, soft: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uWater },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uWater; varying vec2 vUv;
      float n(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
        float a=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);
        float b=fract(sin(dot(i+vec2(1,0),vec2(12.9,78.2)))*43758.5);
        float c=fract(sin(dot(i+vec2(0,1),vec2(12.9,78.2)))*43758.5);
        float d=fract(sin(dot(i+vec2(1,1),vec2(12.9,78.2)))*43758.5);
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){
        float y=vUv.y*13.+uWater;
        float streak=n(vec2(vUv.x*9.,y*.9))*.6+n(vec2(vUv.x*22.,y*2.1))*.4;
        float side=smoothstep(0.,.22,vUv.x)*smoothstep(1.,.78,vUv.x);
        float a=side*(${soft.toFixed(2)}+.75*smoothstep(.3,.75,streak));
        gl_FragColor=vec4(mix(vec3(.55,.68,.72),vec3(1.),smoothstep(.4,.8,streak)),a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
}

export function createCarbet(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;
  const uWater = { value: 0 };
  const uRiver = { value: 0 };

  // The wall: a curtain of basalt columns, hollowed where the water runs.
  const g = new THREE.PlaneGeometry(52, 17, 180, 40);
  g.translate(FALL.x, 8.5, FALL.z);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const dark = new THREE.Color("#33392f");
  const brown = new THREE.Color("#6a5a46");
  const moss = new THREE.Color("#3f5a2c");
  const color = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    // The rim dips to a notch where the water comes over.
    const rim = FALL.top + Math.min(5, Math.abs(x - FALL.x) * 0.55) + Math.sin(x * 1.7) * 0.35;
    const y = Math.min(p.getY(i), rim);
    p.setY(i, y);
    const column = Math.abs(Math.sin(x * 3.1 + Math.sin(x * 1.3) * 2)) ** 0.3;
    const groove = Math.exp(-(((x - FALL.x) / 1.5) ** 2));
    const lip = y > 13.4 ? (y - 13.4) * 0.9 : 0;
    const shelf = y > LEDGE ? Math.min(1.4, (y - LEDGE) * 2) : 0;
    const bulge = Math.sin(x * 0.45) * 1.1 + Math.sin(y * 0.8 + x) * 0.3 + column * 0.45;
    p.setZ(
      i,
      FALL.z -
        1 +
        bulge * (1 - groove * 0.8) -
        groove * 0.7 -
        lip -
        shelf * groove +
        Math.abs(x) * 0.2,
    );
    color.copy(dark).lerp(brown, column * (0.4 + 0.4 * Math.sin(y * 1.7 + x * 0.6)));
    const green = clamp(0.7 + Math.sin(x * 1.1 + y * 0.9) + Math.sin(x * 2.7 - y * 1.9), 0, 1);
    color.lerp(moss, green * (1 - groove * 0.85));
    colors.set([color.r, color.g, color.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  mesh(
    group,
    g,
    paint("#ffffff", {
      vertexColors: true,
      map: sheet("#e8e6e0", ["#777777", "#ffffff", "#a8a090"]),
      side: THREE.DoubleSide,
    }),
  );

  /** One step of the fall; its streaks keep the same pace whatever its height. */
  const falls: THREE.Mesh[] = [];
  const step = (x: number, from: number, to: number, z: number, wide: number, soft: number) => {
    const g = new THREE.PlaneGeometry(wide, to - from);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (from + uv.getY(i) * (to - from)) / FALL.top);
    const sheet = mesh(group, g, waterMaterial(uWater, soft), [x, (from + to) / 2, z]);
    sheet.renderOrder = 2;
    falls.push(sheet);
  };
  step(FALL.x + 0.55, LEDGE, FALL.top, FALL.z - 0.35, FALL.width * 0.8, 0.3);
  step(FALL.x, 0, LEDGE, FALL.z + 0.3, FALL.width, 0.3);
  step(FALL.x + 0.7, 0, LEDGE, FALL.z + 0.4, FALL.width * 0.35, 0.1);
  // The mossy shelf that breaks the fall.
  const shelfStone = paint("#8a9a62", {
    vertexColors: true,
    map: sheet("#dedad0", ["#665e50", "#ffffff", "#8c6f48"]),
  });
  for (const [dx, r] of [
    [-1.7, 0.75],
    [-0.8, 0.5],
    [1.5, 0.65],
    [2.3, 0.8],
  ])
    mesh(group, weathered(rnd, 0.1, 0), shelfStone, [
      FALL.x + dx,
      LEDGE - 0.2,
      FALL.z - 0.2,
    ]).scale.set(r, r * 0.55, r);

  // The bed of the river: earth, a stream and its stones.
  floor(
    group,
    paint("#6f6250", { map: sheet("#e0d8c8", ["#b9ad94", "#ffffff", "#a8b090"]) }),
    -26,
    26,
    -17,
    14,
    0,
    26,
  );
  const stream = new THREE.PlaneGeometry(2.6, 20);
  const uv = stream.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 1.6);
  mesh(
    group,
    stream,
    waterMaterial(uRiver, 0.34),
    [FALL.x + 0.2, 0.03, -6.5],
    [-Math.PI / 2, 0, 0],
  ).renderOrder = 1;
  const rocks = [
    paint("#cfc6b8", {
      vertexColors: true,
      map: sheet("#dedad0", ["#665e50", "#ffffff", "#8c6f48"]),
    }),
    paint("#e0c2a2", {
      vertexColors: true,
      map: sheet("#e2dbcd", ["#8a5a30", "#ffffff", "#5a5048"]),
    }),
  ];
  for (let i = 0; i < 260; i++) {
    const z = 3 - rnd() * 18;
    const x = FALL.x + (rnd() - 0.5) * (i < 190 ? 6.5 : 18);
    const r = 0.08 + rnd() * rnd() * 0.55;
    if (x < -0.4 && z > -3) continue;
    const rock = mesh(
      group,
      weathered(rnd, 0.1, 0),
      rocks[i % 2],
      [x, r * 0.25, z],
      [0, rnd() * 3, 0],
    );
    rock.scale.set(r, r * 0.6, r);
    rock.castShadow = true;
  }

  // The forest closes in on both sides and clothes the wall, leaving the sky open above.
  const greens = ["#2f5a26", "#46772e", "#5d9234", "#24481f"];
  bushes(
    kit,
    group,
    260,
    (i) => {
      const s = i % 2 ? 1 : -1;
      const z = -3 - rnd() * 12;
      const x = FALL.x + s * (4 + rnd() * 9);
      return { x, y: rnd() * rnd() * (Math.abs(x) - 2) * 0.8, z, r: 0.35 + rnd() * 0.6 };
    },
    greens,
    6,
  );
  bushes(
    kit,
    group,
    800,
    () => {
      const x = (rnd() - 0.5) * 46;
      const beside = Math.abs(x - FALL.x);
      const far = beside < 2.6 ? FALL.x + Math.sign(x - FALL.x || 1) * (2.6 + rnd() * 6) : x;
      const rim = FALL.top + Math.min(5, Math.abs(far - FALL.x) * 0.55);
      return {
        x: far,
        y: rnd() * (rim - 0.9),
        z: FALL.z + 0.4 + Math.abs(far) * 0.22,
        r: 0.3 + rnd() * 0.45,
      };
    },
    greens,
    4,
  );

  const map = puffTexture();
  const spray = Array.from({ length: 9 }, (_, i) => {
    const sprite = puffSprite(map, "#e8f4f6");
    group.add(sprite);
    return { sprite, x: (i - 4) * 0.34 };
  });
  // Spray where the fall breaks on the shelf: it hides the join of the two steps.
  const join = Array.from({ length: 6 }, (_, i) => {
    const sprite = puffSprite(map, "#eef7f8");
    sprite.position.set(
      FALL.x + 0.3 + (i - 2.5) * 0.24,
      LEDGE + 0.05 - (i % 2) * 0.25,
      FALL.z + 0.55,
    );
    group.add(sprite);
    return sprite;
  });
  // The burst of the great crash, in front of the foot of the fall.
  const burst = Array.from({ length: 14 }, (_, i) => {
    const sprite = puffSprite(map, "#f4fbfc");
    group.add(sprite);
    return { sprite, x: (((i * 5) % 14) - 6.5) * 0.42, high: 0.4 + ((i * 3) % 7) * 0.42 };
  });
  return {
    group,
    update(fx, clock, time) {
      for (const sheet of falls) sheet.scale.x = 1 + 0.7 * fx.splash;
      for (const [i, sprite] of join.entries()) {
        const swell = time ? Math.sin(time * 1.4 + i * 2.1) : 0;
        sprite.scale.set(0.95 + 0.12 * swell, 0.75 + 0.1 * swell, 1);
        sprite.material.opacity = 0.7;
      }
      for (const { sprite, x, high } of burst) {
        sprite.visible = fx.splash > 0.01;
        sprite.position.set(FALL.x + x * (0.6 + fx.splash), high * fx.splash * 1.3, FALL.z + 1.4);
        sprite.scale.setScalar(0.5 + 1.5 * fx.splash);
        sprite.material.opacity = 0.6 * fx.splash;
      }
      uWater.value = fx.water;
      uRiver.value = FLOW * (time || clock);
      for (const [i, { sprite, x }] of spray.entries()) {
        const swell = time ? Math.sin(time * 1.1 + i * 1.7) : 0;
        sprite.position.set(FALL.x + x, 0.45 + 0.12 * swell, FALL.z + 0.8);
        sprite.scale.setScalar(1.3 + 0.2 * swell);
        sprite.material.opacity = 0.4;
      }
    },
  };
}
