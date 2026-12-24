import * as THREE from "three";
import type { Rand } from "@shared/mila/textures";
import type { Wash } from "@shared/garden/paint";

/** Fireflies of the garden, and the lights that leap from the crown to the stars (page 11). */
const FLIES = 70;
const LEAPS = 150;

const VERTEX = `
attribute vec4 aSeed; attribute float aLeap;
uniform float uTime; uniform float uFlies; uniform float uLeap; uniform float uPixel;
varying float vOn;
void main(){ vec3 p=position; float size;
  if(aLeap<.5){
    // A firefly wanders around its bush and glows by fits.
    float t=uTime*(.25+.2*aSeed.x);
    p+=vec3(sin(t+aSeed.y*6.3),.55*sin(t*1.3+aSeed.z*6.3),cos(t*.8+aSeed.w*6.3))*(.35+.4*aSeed.x);
    float beat=sin(uTime*(.6+.5*aSeed.z)+aSeed.w*6.3);
    vOn=uFlies*smoothstep(.1,.9,beat)*.85; size=5.5;
  } else {
    // A leap: out of the crown, up and outwards, slowing as it reaches the stars.
    float k=clamp((uLeap*1.7-aSeed.x*.7),0.,1.); float e=1.-(1.-k)*(1.-k);
    p+=vec3((aSeed.y-.5)*7.,9.+7.*aSeed.z,(aSeed.w-.5)*5.-3.)*e;
    p.x+=sin(e*5.+aSeed.y*6.3)*.4;
    vOn=smoothstep(0.,.08,k)*(1.-smoothstep(.62,1.,k)); size=7.+6.*aSeed.z;
  }
  vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
  gl_PointSize=min(size*uPixel*6./max(1.,-mv.z),uPixel*22.); }
`;

const FRAGMENT = `
varying float vOn;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(exp(-d*d*5.)*.55+smoothstep(.34,.1,d))*vOn*smoothstep(1.,.7,d);
  if(a<.004) discard; gl_FragColor=vec4(vec3(1.,.84,.42)*a,0.);
  #include <colorspace_fragment>
}
`;

export interface Motes {
  points: THREE.Points;
  /** `flies` 0..1 of the fireflies out tonight; `leap` 0 → 1 as the lights rise to the stars. */
  update(flies: number, leap: number): void;
  /** Keeps the lights their size on the screen when the picture's density changes. */
  setPixelRatio(ratio: number): void;
  dispose(): void;
}

/** Scatters the fireflies over the garden and packs the leaping lights in the crown around `crown`. */
export function createMotes(
  wash: Pick<Wash, "uTime">,
  rnd: Rand,
  crown: readonly [number, number, number],
  pixelRatio: number,
): Motes {
  const count = FLIES + LEAPS;
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const leaps = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    if (i < FLIES) {
      const r = 2.2 + rnd() * 8;
      position.set(
        [1.5 + Math.cos(a) * r, 0.35 + rnd() * 1.9, -1.5 + Math.sin(a) * r * 0.7],
        i * 3,
      );
    } else {
      const r = 0.6 + rnd() * 3.4;
      position.set(
        [crown[0] + Math.cos(a) * r, crown[1] + rnd() * 1.8 - r * 0.2, crown[2] + Math.sin(a) * r],
        i * 3,
      );
      leaps[i] = 1;
    }
    seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geometry.setAttribute("aLeap", new THREE.BufferAttribute(leaps, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: wash.uTime,
      uFlies: { value: 0 },
      uLeap: { value: 0 },
      uPixel: { value: pixelRatio },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 4;
  return {
    points,
    update(flies, leap) {
      points.visible = flies > 0.01 || (leap > 0 && leap < 1);
      material.uniforms.uFlies.value = flies;
      material.uniforms.uLeap.value = leap;
    },
    setPixelRatio(ratio) {
      material.uniforms.uPixel.value = ratio;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
