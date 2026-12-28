// The Pointe des Châteaux from the beach, after the dossier's page 08 and photographs: the rock
// needles standing in the sea, a low rocky shelf, the green headland with its small white cross. The
// castle of foam rises offshore and lasts one wave; nothing built moves.

import * as THREE from "three";
import { clamp, lerp } from "@shared/math";
import { bar, floor, lump, mesh, type Kit, type P3 } from "../kit";
import { weathered } from "./rocks";
import { CASTLE_SIZE, createCastle } from "./castle";
import { bushes, puffSprite, puffTexture } from "./land";
import type { Place } from "./types";

/** The middle of the wave that builds the castle. */
export const WAVE: P3 = [-7.4, 0, -11];

/** x of the water's edge for a distance z: the beach widens towards the lens. */
const shoreAt = (z: number): number => -1.2 + z * 0.22 + Math.sin(z * 0.5) * 0.35;

/** The sea: bands of blue with lines of foam that run to the shore. */
function seaMaterial(uTime: { value: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: `varying vec3 vAt; void main(){ vAt=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vAt,1.); }`,
    fragmentShader: `uniform float uTime; varying vec3 vAt;
      float n(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.-2.*f);
        float a=fract(sin(dot(i,vec2(12.9,78.2)))*43758.5);
        float b=fract(sin(dot(i+vec2(1,0),vec2(12.9,78.2)))*43758.5);
        float c=fract(sin(dot(i+vec2(0,1),vec2(12.9,78.2)))*43758.5);
        float d=fract(sin(dot(i+vec2(1,1),vec2(12.9,78.2)))*43758.5);
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
      void main(){
        float shore=-1.2+vAt.z*.22+sin(vAt.z*.5)*.35;
        float out_=max(0.,shore-vAt.x);
        vec3 c=mix(vec3(.55,.80,.74),vec3(.08,.56,.62),smoothstep(.4,4.,out_));
        c=mix(c,vec3(.02,.22,.47),smoothstep(5.,17.,out_));
        float run=out_*.95+uTime*.55+n(vAt.xz*.22)*3.;
        float back=smoothstep(.62,1.,sin(run));
        c=mix(c,c*vec3(.55,.7,.82),back*smoothstep(2.,6.,out_));
        c+=smoothstep(.72,.9,n(vec2(vAt.x*1.3,vAt.z*.55)+uTime*.25))*.09;
        float lace=n(vec2(vAt.x*3.1-uTime*.3,vAt.z*2.2))*.6+n(vAt.xz*7.)*.4;
        float surf=1.-smoothstep(.2,2.4+.4*sin(uTime*.9+vAt.z*.6),out_);
        c=mix(c,vec3(.96,.99,1.),surf*smoothstep(.42,.62,lace));
        float crest=smoothstep(.9,1.,sin(run+.7))*smoothstep(.5,.7,lace)*(1.-smoothstep(5.,9.,out_));
        c=mix(c,vec3(.93,.98,1.),crest*.8);
        float edge=1.-smoothstep(.04,.32+.14*sin(uTime*.9+vAt.z),out_);
        c=mix(c,vec3(.97,.99,1.),edge);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function createPointe(kit: Kit): Place {
  const group = new THREE.Group();
  const { paint, sheet, rnd } = kit;
  const uTime = { value: 0 };
  floor(
    group,
    paint("#ffffff", { map: sheet("#f0d9ac", ["#e6cc98", "#f8e7c2"]), gran: 0.12 }),
    -20,
    40,
    -46,
    16,
    -0.02,
    19,
  );
  const sea = new THREE.PlaneGeometry(1, 1, 1, 60);
  sea.rotateX(-Math.PI / 2);
  const sp = sea.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const z = -40 - sp.getZ(i) * -112;
    const near = THREE.MathUtils.clamp(z, -96, 16);
    sp.setXYZ(i, sp.getX(i) < 0 ? -160 : near > -36 ? shoreAt(near) : 60, 0, near);
  }
  mesh(group, sea, seaMaterial(uTime), [0, 0.02, 0]);
  const far = new THREE.PlaneGeometry(400, 120);
  far.rotateX(-Math.PI / 2);
  mesh(group, far, seaMaterial(uTime), [-140, 0.01, -150]);

  const stone = paint("#ffffff", { vertexColors: true });
  const rock = (at: P3, size: P3, rough = 0.2, taper = 0): void => {
    mesh(group, weathered(rnd, rough, taper), stone, at).scale.set(...size);
  };
  // The needles stand in the sea, each ringed with foam.
  const surf = new THREE.MeshBasicMaterial({ color: "#eef9fb", transparent: true, opacity: 0.85 });
  const collar = (x: number, z: number, r: number): void => {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const puff = mesh(group, lump(0.5 + rnd() * 0.7, rnd, 0.3, 1), surf, [
        x + Math.cos(a) * r,
        0,
        z + Math.sin(a) * r,
      ]);
      puff.scale.y = 0.16;
    }
  };
  /** A pinnacle: one worn shaft rounded towards its head, on a broader foot. */
  const needle = (x: number, z: number, wide: number, tall: number, green: boolean): void => {
    rock([x, tall * 0.42, z], [wide * 0.72, tall * 0.62, wide * 0.66], 0.14, 0.55);
    rock([x + wide * 0.2, tall * 0.08, z], [wide, tall * 0.24, wide * 0.85], 0.16, 0.2);
    collar(x, z, wide * 1.05);
    if (!green) return;
    bushes(
      kit,
      group,
      60,
      () => {
        const a = rnd() * Math.PI * 2;
        const u = 0.25 + rnd() * 0.45;
        const r = wide * (1 - 0.7 * u);
        return {
          x: x + Math.cos(a) * r * 0.8,
          y: tall * u,
          z: z + Math.abs(Math.sin(a)) * r * 0.8,
          r: 0.4 + rnd() * 0.4,
        };
      },
      ["#4f7a2e", "#6d9334"],
      3,
    );
  };
  needle(-27, -44, 3.8, 8, true);
  needle(-19.5, -42, 1.5, 5, false);
  needle(-14.5, -43, 2.4, 3.6, false);
  needle(-12, -41, 1.3, 2.2, false);
  needle(-9, -42, 2.2, 2.6, false);
  // The low rocky shelf that ties them to the headland, broken and washed.
  for (let i = 0; i < 90; i++) {
    const x = -7 + rnd() * 17;
    const z = -34 - rnd() * 7 - Math.max(0, -x) * 0.4;
    const r = 0.3 + rnd() * rnd() * 1.3;
    rock([x, r * 0.12, z], [r * 1.3, r * 0.55, r], 0.16);
    if (i % 4 === 0) collar(x, z, r * 0.9);
  }
  // The headland: a peak that carries the cross, and a long ridge behind the beach.
  const hills = [
    [5, -44, 9, 7.6, 7],
    [15, -41, 13, 6.4, 8],
    [27, -36, 14, 9, 10],
  ] as const;
  for (const [x, z, rx, ry, rz] of hills) rock([x, -0.4, z], [rx, ry, rz], 0.07);
  bushes(
    kit,
    group,
    2600,
    (i) => {
      const [cx, cz, rx, ry, rz] = hills[i % 3];
      const a = rnd() * Math.PI;
      const b = 0.12 + rnd() * 1.2;
      return {
        x: cx + Math.cos(a) * Math.sin(b) * rx,
        y: Math.cos(b) * ry - 0.7,
        z: cz + Math.sin(a) * Math.sin(b) * rz,
        r: 0.4 + rnd() * 0.45,
      };
    },
    ["#4f7a2e", "#6d9334", "#8aa23e", "#3f6a2c"],
    4,
  );
  const wood = paint("#f6f3ea");
  bar(group, wood, [4.6, 6.9, -43], [4.6, 9.4, -43], 0.11);
  bar(group, wood, [3.95, 8.75, -43], [5.25, 8.75, -43], 0.09);
  // Wrack left by the tide.
  const wrack = paint("#6e4a2c");
  for (let i = 0; i < 150; i++) {
    const z = 5 - rnd() * 16;
    const bit = mesh(group, lump(0.02 + rnd() * 0.035, rnd, 0.6, 0), wrack, [
      shoreAt(z) + 1.6 + rnd() * rnd() * 5,
      0,
      z,
    ]);
    bit.scale.set(1.8, 0.2, 1);
  }
  for (let i = 0; i < 70; i++) {
    const z = -rnd() * 30;
    const r = 0.06 + rnd() * 0.35;
    rock(
      [shoreAt(z) + 5.5 + rnd() * 3 + (z < -12 ? -3 : 3), r * 0.3, z - 8],
      [r, r * 0.6, r],
      0.15,
    );
  }
  bushes(
    kit,
    group,
    120,
    () => ({
      x: 9 + rnd() * 12,
      y: 0,
      z: -6 - rnd() * 28,
      r: 0.5 + rnd() * 0.7,
    }),
    undefined,
    5,
  );
  // Footprints in the wet sand.
  const print = paint("#c9a46c");
  for (let i = 0; i < 18; i++) {
    const oval = mesh(group, new THREE.CircleGeometry(0.055, 12), print, [
      1.9 + (i % 2) * 0.14 + i * 0.03,
      0.001,
      4.5 - i * 0.27,
    ]);
    oval.rotation.x = -Math.PI / 2;
    oval.scale.y = 1.7;
  }

  const map = puffTexture();
  for (let i = 0; i < 40; i++) {
    const sprite = puffSprite(map);
    const k = Math.floor(i / 8);
    sprite.position.set(-80 + k * 34 + rnd() * 16, 27 + (k % 3) * 8 + rnd() * 5, -150);
    sprite.scale.set(14 + rnd() * 14, 7 + rnd() * 5, 1);
    sprite.material.opacity = 0.85;
    group.add(sprite);
  }

  // The wave: a long ridge of water with its crest of foam.
  const wave = new THREE.Group();
  wave.position.set(...WAVE);
  wave.rotation.y = 0.22;
  group.add(wave);
  // Half a long ellipsoid: the ridge dies away at both ends.
  const water = new THREE.SphereGeometry(0.8, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const glassy = paint("#3fb2b4", { side: THREE.DoubleSide });
  const body = mesh(wave, water, glassy);
  body.userData.stirs = true;
  const foam = new THREE.MeshBasicMaterial({
    color: "#f4fdff",
    transparent: true,
    depthWrite: false,
  });
  const crest = Array.from({ length: 90 }, (_, i) => {
    const b = mesh(wave, lump(0.11 + rnd() * 0.12, rnd, 0.35, 1), foam);
    b.userData = { x: -2.7 + (i / 89) * 5.4, z: rnd() * 0.3, up: rnd() };
    return b;
  });

  const castle = createCastle(rnd);
  castle.group.position.set(WAVE[0], 0.4, WAVE[2]);
  castle.group.rotation.y = 0.3;
  group.add(castle.group);

  const spray = Array.from({ length: 160 }, () => {
    const b = mesh(group, new THREE.SphereGeometry(0.035, 6, 5), foam);
    b.userData = {
      x: (rnd() - 0.5) * 4,
      y: 0.3 + rnd() * 3.4,
      z: (rnd() - 0.5) * 0.7,
      v: rnd(),
    };
    return b;
  });

  return {
    group,
    update(fx, clock, time) {
      uTime.value = time;
      const swell = fx.swell;
      body.scale.set(3.4, 0.12 + 0.8 * swell, 0.5 + 0.6 * swell);
      for (const b of crest) {
        const { x, z, up } = b.userData as { x: number; z: number; up: number };
        const roll = time ? Math.sin(time * 3 + x * 4) * 0.04 : 0;
        const along = Math.sqrt(Math.max(0, 1 - (x / 2.75) ** 2));
        b.position.set(x, (0.1 + 0.62 * swell) * (0.9 + up * 0.2) * along + roll, z + 0.1);
        b.scale.setScalar((0.25 + 0.9 * swell * (1 - 0.3 * up)) * (0.4 + 0.6 * along));
      }
      const up = clamp(fx.castle, 0, 1);
      const down = clamp(fx.castleFall, 0, 1);
      castle.group.visible = up > 0.01 && down < 0.99;
      castle.group.scale.set(1 + down * 0.2, up * (1 - 0.85 * down), 1).multiplyScalar(CASTLE_SIZE);
      castle.fade(1 - down);
      castle.churn(time);
      foam.opacity = 0.96;
      for (const b of spray) {
        const { x, y, z, v } = b.userData as { x: number; y: number; z: number; v: number };
        const leap = down > 0 ? down : up > 0.8 ? (up - 0.8) * (time ? (clock + v) % 1 : v) : 0;
        b.visible = leap > 0.01 && down < 0.97;
        const fall = down > 0 ? Math.max(0.05, y * (1 - down * down) + down * 0.8 * v) : y + leap;
        b.position.set(
          WAVE[0] + x * lerp(0.7, 1.35, down),
          WAVE[1] + 0.45 + fall,
          WAVE[2] + z + down * v * 0.6,
        );
      }
    },
  };
}
