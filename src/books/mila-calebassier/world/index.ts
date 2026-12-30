import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/400-italic.css";
import "@fontsource/karla/600.css";
import "../theme.css";
import * as THREE from "three";
import { defineWorld, type Lang, type Story } from "@app/contract";
import { isPhone } from "@shared/gesture";
import { clamp, lerp } from "@shared/math";
import { createRng } from "@shared/random";
import { softSprite } from "@shared/three/soft-sprite";
import { createHalo } from "@shared/garden/halo";
import { createStage } from "@shared/three/stage";
import { fitLens, STAGING, textShift, type Lens, type PageStaging, type Vec3 } from "../staging";
import { loadAssets, type Assets } from "./assets";
import report from "./assets.json";
import { createDensity } from "@shared/garden/density";
import { applyMood } from "@shared/garden/face";
import { createFinish, finishQuality } from "@shared/garden/finish";
import { createGarden, GOURD_DROP, GOURD_R, type Garden } from "./garden";
import { createMixedKey, mixKeys } from "./keys";
import LAYOUT from "./layout.json";
import { createMila, MILA_DIMS } from "@shared/garden/mila";
import { createMotes } from "./motes";
import { createNinon, NINON_DIMS } from "./ninon";
import { unshare } from "./unshare";
import { createWash, MAX_FRUITS, softRamp } from "@shared/garden/paint";
import { jointsOf, type Joints } from "@shared/garden/trace";
import { createTerrain, highestUnderSole } from "@shared/garden/terrain";
import { createFrame, PAGES, resetFrame, type Anchor, type Carry, type Places } from "./pages";
import {
  applyPose,
  armDepth,
  frontOf,
  type Dims,
  type Figure,
  type Grip,
  type Pose,
} from "@shared/garden/puppet";

/** How late the chest, the free arms and the hems follow a movement (seconds). */
const FOLLOW = 0.16;
/** Seconds the paper takes to lift when the tale opens. */
const LIFT = 0.5;
/**
 * Seconds a page change lasts: the page just left stays on the sheet while the new one soaks
 * through it (see `finish.ts`); with reduced motion, a short even cross-fade.
 */
const WASH = { soak: 0.85, fade: 0.25 } as const;
/** Seconds the camera takes to slide when the reading text is hidden or shown. */
const CARD_SECONDS = 1.2;
/** How Man Ninon carries the fruit she is given, and her lantern (body space). */
const NINON_CARRY: Carry = { side: 0, height: 1.02, forward: 0.3 };
// The lantern is carried by her right arm (body +x): out to that side, never across her body.
const LAMP_HAND: Carry = { side: 0.3, height: 0.98, forward: 0.3 };
/** Reach of the warm lights on the painted layers (metres). */
const GLOW_RANGE = [5.2, 5.6, 9] as const;
/** How far behind its light a halo is drawn (metres): figures stand before it, whole. */
const HALO_BACK = { open: 0.55, table: 0.17 } as const;
/** The lens breathes by this much once settled (metres): depth stays alive while one reads. */
const DRIFT = 0.022;
/** Distance from a shutter's hinge to the edge where the two leaves meet. */
const SHUTTER_EDGE = 0.6;

const easeInOut = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2;

/** Mila's house local point (x along the façade, z out of it) to world x and z. */
function housePoint(x: number, z: number): [number, number] {
  const a = THREE.MathUtils.degToRad(LAYOUT.milaHouse.yaw);
  const [ox, , oz] = LAYOUT.milaHouse.at;
  return [ox + x * Math.cos(a) + z * Math.sin(a), oz - x * Math.sin(a) + z * Math.cos(a)];
}

/** A staging point in world space (house-local points are turned and moved with the house). */
function worldPoint(p: Vec3, space: PageStaging["space"], out: THREE.Vector3): THREE.Vector3 {
  if (space === "garden") return out.set(p[0], p[1], p[2]);
  const [x, z] = housePoint(p[0], p[2]);
  return out.set(x, p[1], z);
}

/** Staging of each story page, in reading order. */
function stagingFor(story: Story): { id: string; staging: PageStaging }[] {
  return story.pages.map((page) => {
    const staging = STAGING[page.id];
    if (!staging || !PAGES[page.id]) {
      throw new Error(`mila-calebassier: no staging for page "${page.id}"`);
    }
    return { id: page.id, staging };
  });
}

/**
 * Where something the reader must see lands on the screen: centre as fractions of the view from
 * its top left corner, radius as a fraction of the view's height; `front` is false behind the lens.
 */
export interface Framed {
  x: number;
  y: number;
  r: number;
  front: boolean;
}

/** The subjects of a frame, keyed by name; a figure or a prop that is not shown has no entry. */
export type Subjects = Record<string, Framed>;

/** How high above her floor a solid still counts as under a shoe, for the QA measure (metres). */
const STEP_REACH = 0.4;
/** Radius of a head, a hand and the lantern for the framing checks (metres). */
const SUBJECT_R = { milaFace: 0.126, ninonFace: 0.115, hand: 0.035, lamp: 0.07 } as const;

/** Said while the scene is prepared. */
const LOADING: Record<Lang, string> = {
  gcf: "Jaden-la ka rivé…",
  fr: "Le jardin se dessine…",
  en: "The garden is taking shape…",
  es: "El jardín se está dibujando…",
};

/** What a QA script may ask of the mounted world (never used by the app). */
export interface Probe {
  /**
   * Jumps to a page (index) at an instant of its action and freezes the clock. `left` (default 0)
   * leaves that share of the picture kept by `keep()` over it: an instant of a page change.
   */
  seek(page: number, seconds: number, left?: number, way?: number): void;
  /** Keeps the picture now on the screen as the page a change starts from. */
  keep(): void;
  /** Resumes the page's own clock. */
  resume(): void;
  /** Where the joints of those on a page are at an instant (world, metres). */
  trace(page: number, seconds: number): Record<string, Joints>;
  /** The scene graph, for inspection. */
  readonly scene: THREE.Scene;
  /**
   * Share (0..1) of each subject that is really drawn in the frame just shown: the picture is
   * rendered with and without it, and the pixels it changes are counted against the pixels it
   * covers when drawn alone. Whatever hides it counts (a painted cut-out with its transparency, a
   * wall, another figure). A subject that covers almost nothing on the screen has no entry.
   */
  visibility(): Record<string, number>;
  /** Height above y = 0 of the highest solid of the set (ground excepted) at a place, 0 if none. */
  solidAt(x: number, z: number): number;
  /** Shows the two figures alone, flat black on bare paper: their outlines (design captures). */
  setSilhouette(on: boolean): void;
  /** Uses grey proxies instead of the painted materials (layout captures). */
  setGraybox(on: boolean): void;
  info(): {
    page: number;
    clock: number;
    seconds: number;
    veil: number;
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
    heroOwner: Anchor;
    heroCount: number;
    hero: number[];
    lit: number;
    stars: number;
    shutters: number;
    /**
     * Deepest point of each figure's arms inside her clothes, in metres (0 or less: clear, with
     * the air of `ARM_AIR`); null when she is not on the page.
     */
    arms: { mila: number | null; ninon: number | null };
    /**
     * Each foot of each figure shown (left, then right): where its ankle is on the ground plan
     * (world x, z), the lowest and highest point of the foot and its shoe above the ground the
     * figure stands on (metres; negative: through the ground), and how far its toes point down
     * (radians), with the figure's heading (a foot turns with her when she turns on the spot), and
     * against the set's solids, measured on every vertex of the shoe's own meshes (heel, toe, sides,
     * sole and upper): `over` is the highest root, step or other solid under any of them, `sunk`
     * how far the deepest of them is below the solid's surface over it (0 or less: the whole shoe is
     * clear of every solid). `ankle` is what a single reading under the ankle alone gives. `near` is the highest
     * solid under the sole or within 6 cm of it: what a foot in the air is being lifted over.
     */
    feet: Record<
      string,
      {
        x: number;
        z: number;
        low: number;
        top: number;
        pitch: number;
        yaw: number;
        over: number;
        sunk: number;
        ankle: number;
        near: number;
      }[]
    >;
    /** The fruit, faces, hands and lantern as the lens frames them this instant. */
    subjects: Subjects;
    /** Mila's hands on the hero calabash (0 free, 1 holding), the gift in Man Ninon's (0..1). */
    hold: number;
    gift: number;
  };
}

/** The garden of the old calabash tree: twelve pages staged in one master layout. */
export default defineWorld({
  async mount(container, ctx) {
    const pages = stagingFor(ctx.story);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const stage = createStage(container, { maxPixelRatio: isPhone() ? 1 : coarse ? 1.5 : 2 });
    const { scene, camera, renderer } = stage;
    // Painted colours are shown as painted: no filmic curve between the washes and the screen.
    renderer.toneMapping = THREE.NoToneMapping;
    // The tale is read in the text card; the picture is not announced.
    stage.canvas.setAttribute("aria-hidden", "true");
    camera.near = 0.1;
    camera.far = 400;
    const veil = document.createElement("div");
    veil.className = "calebassier-veil";
    const status = document.createElement("p");
    status.className = "calebassier-status";
    status.setAttribute("role", "status");
    status.lang = ctx.story.lang;
    status.textContent = LOADING[ctx.story.lang];
    container.append(veil, status);
    let assets: Assets | null = null;
    let garden: Garden | null = null;
    let finish: ReturnType<typeof createFinish> | null = null;
    let disposed = false;
    let freeDepths = (): void => {};
    const release = (): void => {
      if (disposed) return;
      disposed = true;
      freeDepths();
      garden?.dispose();
      finish?.dispose();
      stage.dispose();
      assets?.dispose();
      veil.remove();
      status.remove();
    };
    try {
      assets = await loadAssets(renderer.capabilities.getMaxAnisotropy(), ctx.loading);
      const wash = createWash(assets.tex.grain);
      wash.uWind.value = calm ? 0 : 1;
      const ramp = softRamp();
      const built = createGarden(assets, wash, ramp, renderer.getPixelRatio());
      garden = built;
      wash.uRoot.value.set(...(LAYOUT.tree.at as [number, number, number]));
      const fruits = report.tree.gourds.slice(0, MAX_FRUITS);
      fruits.forEach(([x, y, z], i) =>
        wash.uFruits.value[i].set(x, y - 0.05 - GOURD_DROP, z, (i % 4) / 3),
      );
      wash.uFruitCount.value = fruits.length;
      const rnd = createRng(31);
      const mila = createMila(wash, ramp, rnd);
      const ninon = createNinon(wash, ramp, assets.tex.cloth, rnd);
      // The figures are always in the shot; their parts are never culled one by one.
      for (const figure of [mila.g, ninon.g]) {
        figure.traverse((object) => {
          object.frustumCulled = false;
        });
      }
      const people = new THREE.Group();
      people.name = "people";
      for (const [name, figure] of [
        ["mila", mila],
        ["ninon", ninon],
      ] as const) {
        figure.g.name = name;
        figure.head.name = "head";
        people.add(figure.g);
      }
      built.group.name = "set";
      // What moves of itself is met where it is, not where it was built.
      Object.entries({
        fruit: built.hero,
        gift: built.gift,
        lamp: built.lamp,
        leftShutter: built.shutters.left,
        rightShutter: built.shutters.right,
      }).forEach(([name, object]) => {
        object.userData.moves = name;
      });
      scene.add(built.group, people);
      freeDepths = unshare(scene);
      const quality = finishQuality(coarse, devicePixelRatio);
      const sheet = createFinish(renderer, scene, camera, assets.tex.grain, quality);
      finish = sheet;

      // Lights: one sky, one sun or moon, and three warm sources shared with the painted layers.
      const hemi = new THREE.HemisphereLight();
      const sun = new THREE.DirectionalLight();
      const warm = [0, 1, 2].map(() => {
        // A slow falloff: hands on the fruit are not burnt out, the ground a few steps away is still lit.
        const light = new THREE.PointLight("#ffc070", 0, 5, 0.75);
        scene.add(light);
        return light;
      });
      scene.add(hemi, sun, sun.target);
      // One shadow map for the sun or the moon: the crown dapples the ground, the eaves shade the
      // walls, the figures stand on the grass. Painted cut-outs neither cast nor take it.
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.035;
      Object.assign(sun.shadow.camera, {
        left: -15,
        right: 15,
        top: 13,
        bottom: -13,
        near: 4,
        far: 62,
      });
      sun.target.position.set(0.5, 0, -2.5);
      for (const root of [built.group, mila.g, ninon.g]) {
        root.traverse((object) => {
          if (
            !(object instanceof THREE.Mesh) ||
            !(object.material instanceof THREE.MeshToonMaterial)
          )
            return;
          object.receiveShadow = true;
          // A nostril or a lash casts nothing one could see: only the parts that shape a shadow do.
          object.geometry.computeBoundingSphere();
          const radius = object.geometry.boundingSphere?.radius ?? 1;
          object.castShadow = object.name !== "ground" && radius > 0.03;
        });
      }
      const heroHalo = createHalo("#ffb04a");
      const lampHalo = createHalo("#ff9c3c");
      const treeHalo = createHalo("#ffcf80");
      treeHalo.scale.setScalar(12);
      treeHalo.position.set(LAYOUT.tree.at[0], 3.6, LAYOUT.tree.at[2]);
      scene.add(heroHalo, lampHalo, treeHalo);
      const sparks = createSparks();
      scene.add(sparks.points);
      const [tx, , tz] = LAYOUT.tree.at;
      const motes = createMotes(wash, createRng(47), [tx, 4, tz], renderer.getPixelRatio());
      scene.add(motes.points);
      // Contact shadows: a soft dark disc under each figure, laid on the ground.
      const blob = (): THREE.Mesh => {
        const tex = (softSprite("#000000", 1, 1, false).material as THREE.SpriteMaterial).map;
        const mesh = new THREE.Mesh(
          new THREE.CircleGeometry(0.34, 24),
          new THREE.MeshBasicMaterial({
            map: tex,
            color: "#141c2c",
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          }),
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.renderOrder = 1;
        scene.add(mesh);
        return mesh;
      };
      const milaShadow = blob();
      const ninonShadow = blob();
      ninonShadow.scale.setScalar(1.35);

      // Fixed places: where each branch holds its fruit when bent, measured on the exported rig.
      const bentSocket = (branch: Garden["branchA"]): THREE.Vector3 => {
        branch.action.time = branch.action.getClip().duration;
        built.mixer.update(0);
        built.group.updateMatrixWorld(true);
        const p = branch.socket.getWorldPosition(new THREE.Vector3());
        branch.action.time = 0;
        built.mixer.update(0);
        p.y -= GOURD_DROP;
        return p;
      };
      const places: Places = {
        giveA: bentSocket(built.branchA),
        giveB: bentSocket(built.branchB),
        floor: LAYOUT.milaHouse.floor + 0.005,
        house: housePoint,
        houseYaw: THREE.MathUtils.degToRad(LAYOUT.milaHouse.yaw),
        root: [1.6, 2.22],
      };
      const tableTop = new THREE.Vector3(
        ...(report.set.milaHouse.table as [number, number, number]),
      );
      tableTop.y += GOURD_R * 0.96;

      // Solids a foot can run into: everything Blender built except the ground itself and the fruits
      // (painted cut-outs are flat pictures and are checked on the ground plan by the unit tests).
      const solids: THREE.Object3D[] = [];
      built.group.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object instanceof THREE.SkinnedMesh) return;
        if (object.geometry.getAttribute("position").count < 24) return;
        if (/^(ground|gourds|gourd_hero|lamp|rooster)/.test(object.name)) return;
        if (object.material instanceof THREE.ShaderMaterial) return;
        if (object.geometry.type !== "BufferGeometry") return;
        solids.push(object);
      });
      // Their triangles near the ground, in world space, as one height field (the set does not
      // move; the shutters and the gate leaf are not something a foot meets).
      const low: number[] = [];
      const corner = new THREE.Vector3();
      built.group.updateMatrixWorld(true);
      for (const solid of solids) {
        const mesh = solid as THREE.Mesh;
        const position = mesh.geometry.getAttribute("position");
        const index = mesh.geometry.getIndex();
        const count = index ? index.count : position.count;
        for (let t = 0; t + 2 < count; t += 3) {
          const tri: number[] = [];
          let lowest = Infinity;
          for (let k = 0; k < 3; k++) {
            corner
              .fromBufferAttribute(position, index ? index.getX(t + k) : t + k)
              .applyMatrix4(mesh.matrixWorld);
            tri.push(corner.x, corner.y, corner.z);
            lowest = Math.min(lowest, corner.y);
          }
          if (lowest < 1.2) low.push(...tri);
        }
      }
      const terrain = createTerrain(new Float32Array(low));
      /** Highest solid within 0.6 m above `floor` at a place, as a height above `floor`. */
      const solidOver = (x: number, z: number, floor: number): number =>
        terrain.heightAt(x, z, floor);
      const frameState = createFrame();
      /** The page a moment earlier: what follows a movement is late by the difference. */
      const earlier = createFrame();
      const key = createMixedKey();
      let story = ctx.story;
      let target = ctx.page;
      let shown = ctx.page;
      let clock = calm ? PAGES[pages[shown].id].seconds : 0;
      let frozen = false;
      let veilLevel = 1;
      /** What remains of the page just left over the page shown (1 → 0), and the way it was turned. */
      let washLeft = 0;
      let washWay = 1;
      let cardShift = 1;
      let cardGoal = 1;
      let graybox = false;
      let heroOwner: Anchor = "branch";
      const view = new THREE.Vector2();
      const from = new THREE.Vector3();
      const to = new THREE.Vector3();
      const look = new THREE.Vector3();
      const heroAt = new THREE.Vector3();
      const giftAt = new THREE.Vector3();
      const lampAt = new THREE.Vector3();
      const scratch = new THREE.Vector3();
      const grey = new THREE.MeshLambertMaterial({ color: "#b9b6b0" });
      const painted = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
      const ink = new THREE.MeshBasicMaterial({ color: "#15131c" });
      const inked = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
      const hiddenForInk = new Map<THREE.Object3D, boolean>();

      /**
       * A carried point in world space: `carry` in the body space of a figure standing in `p`. A
       * fruit, given with her measures, is kept in front of her clothes.
       */
      const carried = (p: Pose, dims: Dims | null, c: Carry, out: THREE.Vector3): THREE.Vector3 => {
        const clear = dims ? frontOf(dims, p, c.side, c.height, GOURD_R) : 0;
        const forward = Math.max(c.forward, clear);
        const s = Math.sin(p.yaw);
        const co = Math.cos(p.yaw);
        return out.set(
          p.x + c.side * co + forward * s,
          p.y + c.height,
          p.z - c.side * s + forward * co,
        );
      };
      /** Where an anchor holds the hero calabash's centre this frame. */
      const anchorPoint = (anchor: Anchor, out: THREE.Vector3): THREE.Vector3 => {
        if (anchor === "table") return out.copy(tableTop);
        if (anchor === "carry") return carried(frameState.mila, MILA_DIMS, frameState.carry, out);
        built.branchA.socket.getWorldPosition(out);
        out.y -= GOURD_DROP;
        return out;
      };
      /** Both hands of a figure on a fruit at `centre`, blended in from her resting hands. */
      const holdFruit = (p: Pose, centre: THREE.Vector3, amount: number): void => {
        if (amount <= 0.001) return;
        const s = Math.sin(p.yaw);
        const co = Math.cos(p.yaw);
        // Cupped under the fruit's sides, a little towards her: the shell stays in view.
        const reach = GOURD_R + 0.031;
        const grip = (sd: number): Grip => ({
          at: new THREE.Vector3(
            centre.x + sd * reach * co * 0.86 - 0.035 * s,
            centre.y - 0.058,
            centre.z - sd * reach * s * 0.86 - 0.035 * co,
          ),
          k: amount,
          face: centre.clone(),
          up: [0, 0.55, 1],
          pole: [0.34, -0.2, -0.12],
        });
        p.left = grip(-1);
        p.right = grip(1);
      };

      /** Builds the whole scene for the shown page at its clock. */
      const compose = (time: number): void => {
        const { id, staging } = pages[shown];
        const script = PAGES[id];
        const f = resetFrame(frameState);
        script.run(clock, f, places);
        script.run(Math.max(0, clock - FOLLOW), resetFrame(earlier), places);

        mixKeys(f.keyFrom, f.keyTo, f.keyMix, key);
        built.sky.uniforms.uTop.value.copy(key.top);
        built.sky.uniforms.uLow.value.copy(key.low);
        built.sky.uniforms.uCloud.value.copy(key.cloud);
        built.sky.uniforms.uCloudK.value = key.cloudK;
        built.hills.uniforms.uAmbient.value.copy(key.hills);
        built.hillLights.opacity = key.hillLights;
        built.stars.uniforms.uLit.value = f.stars;
        wash.uAmbient.value.copy(key.ambient);
        wash.uAir.value.copy(key.air);
        wash.uAirK.value = key.airK;
        wash.uTime.value = calm ? 0 : time;
        wash.uShimmer.value = f.shimmer * f.gourd.glow;
        wash.uLit.value = f.lit;
        wash.uGold.value = f.gold;
        wash.uHome.value = f.home;
        wash.uRun.value = f.run;
        wash.uRunK.value = f.runK;
        motes.update(f.flies * f.lit * f.gold, f.leap);
        hemi.color.copy(key.hemiSky);
        hemi.groundColor.copy(key.hemiGround);
        hemi.intensity = key.hemi * Math.PI;
        sun.color.copy(key.sun);
        sun.intensity = key.sunK * Math.PI;
        sun.position.copy(key.sunFrom).multiplyScalar(30).add(sun.target.position);

        // Branches first: the sockets say where their fruits hang.
        const clipA = built.branchA.action;
        const clipB = built.branchB.action;
        clipA.time = f.branchA * clipA.getClip().duration;
        clipB.time = f.branchB * clipB.getClip().duration;
        const { stir, crow } = built.rooster;
        stir.setEffectiveWeight(f.stir >= 0 ? 1 : 0);
        crow.setEffectiveWeight(f.crow >= 0 ? 1 : 0);
        stir.time = Math.max(0, f.stir) * stir.getClip().duration * 0.999;
        crow.time = Math.max(0, f.crow) * crow.getClip().duration * 0.999;
        // `getWorldPosition` brings the sockets up to date; the renderer does the rest, once.
        built.mixer.update(0);

        // Hero calabash: one instance, moved between its anchors; hands follow it, not the reverse.
        anchorPoint(f.gourd.from, from);
        anchorPoint(f.gourd.to, to);
        heroAt.lerpVectors(from, to, f.gourd.k);
        heroOwner = f.gourd.k >= 0.5 ? f.gourd.to : f.gourd.from;
        built.hero.position.set(heroAt.x, heroAt.y + GOURD_DROP, heroAt.z);
        built.heroGlow.value = f.gourd.glow * f.gold;
        holdFruit(f.mila, heroAt, f.hold);
        // The dawn gift: on branch B until the tree lets it down into Man Ninon's hands.
        built.branchB.socket.getWorldPosition(from);
        from.y -= GOURD_DROP;
        carried(f.ninon, NINON_DIMS, NINON_CARRY, to);
        giftAt.lerpVectors(from, to, f.gift.k);
        built.gift.position.set(giftAt.x, giftAt.y + GOURD_DROP, giftAt.z);
        holdFruit(f.ninon, giftAt, f.gift.hold);
        if (f.lamp > 0 && f.ninon.visible) {
          carried(f.ninon, null, LAMP_HAND, lampAt);
          f.ninon.right = {
            at: lampAt.clone(),
            face: lampAt.clone().add(scratch.set(0, -1, 0)),
            up: [0, 0, 1],
            pole: [0.36, -0.2, -0.2],
          };
          built.lamp.position.copy(lampAt);
          // Hung from her hand, it swings a little behind her steps.
          const steps = (f.ninon.walked / NINON_DIMS.stride) * Math.PI;
          const going = clamp((f.ninon.walked - earlier.ninon.walked) / 0.08, 0, 1);
          built.lamp.rotation.set(0.07 * Math.sin(steps - 0.6) * going, f.ninon.yaw, 0.03 * going);
        }
        built.lamp.visible = f.lamp > 0 && f.ninon.visible;
        // Shutters, and her hands on their meeting edges while she closes or opens them.
        const open = f.shutters * 1.95;
        built.shutters.left.rotation.y = built.shutters.yaw - open;
        built.shutters.right.rotation.y = built.shutters.yaw + open;
        if (f.shut > 0.001) {
          const s = Math.sin(f.mila.yaw);
          const co = Math.cos(f.mila.yaw);
          const hold = (leaf: THREE.Object3D, sd: number): Grip => {
            leaf.updateMatrixWorld(true);
            // A hand's width back from the meeting edge, so her two hands stay apart.
            const edge = leaf.localToWorld(
              new THREE.Vector3(-sd * (SHUTTER_EDGE - 0.13), -0.12, 0),
            );
            return {
              at: edge,
              k: f.shut,
              face: edge.clone().add(scratch.set(s, 0, co)),
              up: [0, 1, 0.2],
              pole: [0.34, -0.2, -0.08],
            };
          };
          // She faces out of the façade: her left hand is on the house's left leaf, her right on
          // the right one. Crossed, her arms would cut through her own chest.
          f.mila.left = hold(built.shutters.left, -1);
          f.mila.right = hold(built.shutters.right, 1);
        }
        const was = (now: Pose, then: Pose): Pose => (calm || !then.visible ? now : then);
        applyPose(
          mila as Figure,
          MILA_DIMS,
          f.mila,
          calm ? 0 : time,
          terrain,
          was(f.mila, earlier.mila),
        );
        applyPose(
          ninon,
          NINON_DIMS,
          f.ninon,
          calm ? 0 : time + 2,
          terrain,
          was(f.ninon, earlier.ninon),
        );
        applyMood(mila.face, f.mila.mood, calm ? 0 : time);
        applyMood(ninon.face, f.ninon.mood, calm ? 0 : time + 5);
        milaShadow.visible = f.mila.visible;
        milaShadow.position.set(f.mila.x, f.mila.y + 0.03, f.mila.z);
        ninonShadow.visible = f.ninon.visible;
        ninonShadow.position.set(f.ninon.x, f.ninon.y + 0.03, f.ninon.z);

        built.breakfast.visible = f.breakfast;

        // Warm sources: the hero calabash, the lantern, the tree's own glow.
        const glow = f.gourd.glow * f.gold;
        const sources: [THREE.Vector3, number][] = [
          [heroAt, 0.34 * glow],
          [lampAt.clone().setY(lampAt.y - 0.14), built.lamp.visible ? 0.42 * f.lamp : 0],
          [
            scratch.set(LAYOUT.tree.at[0], 3.4, LAYOUT.tree.at[2]).clone(),
            0.2 * f.lit * f.gold + 0.4 * f.treeGlow,
          ],
        ];
        sources.forEach(([at, k], i) => {
          warm[i].position.copy(at);
          warm[i].intensity = k * Math.PI;
          warm[i].distance = GLOW_RANGE[i];
          wash.uGlowPos.value[i].copy(at);
          wash.uGlowCol.value[i].set("#ffcf88").multiplyScalar(k * 2.2);
          wash.uGlowRange.value[i] = GLOW_RANGE[i];
        });
        heroHalo.scale.setScalar(1.2 + 1.8 * glow);
        heroHalo.material.opacity = 0.42 * glow;
        lampHalo.visible = built.lamp.visible;
        lampHalo.scale.setScalar(2.4 * f.lamp);
        treeHalo.material.opacity = 0.1 * f.lit * f.gold + 0.3 * f.treeGlow;
        sparks.update(heroAt, f.sparks, calm ? 0 : time);

        // Camera: the page's lens for this screen shape, eased from its entry to its reading frame.
        renderer.getSize(view);
        const tall = view.x < view.y;
        const shot = tall ? staging.tall : staging.wide;
        const u =
          calm || shot.seconds === 0
            ? 1
            : easeInOut(clamp((clock - (shot.after ?? 0)) / shot.seconds, 0, 1));
        const lens = (pick: (l: Lens) => Vec3, out: THREE.Vector3): THREE.Vector3 => {
          worldPoint(pick(shot.from), staging.space, from);
          worldPoint(pick(shot.to), staging.space, to);
          return out.lerpVectors(from, to, u);
        };
        lens((l) => l.pos, camera.position);
        lens((l) => l.look, look);
        camera.lookAt(look);
        if (!calm) {
          camera.translateX(DRIFT * Math.sin(time * 0.37));
          camera.translateY(DRIFT * 0.6 * Math.sin(time * 0.29 + 1.3));
          camera.lookAt(look);
        }
        // Halos hang behind their light, seen from the lens: they never cut through a face.
        const behind = (halo: THREE.Sprite, at: THREE.Vector3, back: number): void => {
          halo.position.copy(at).sub(camera.position).setLength(back).add(at);
        };
        behind(heroHalo, heroAt, heroOwner === "table" ? HALO_BACK.table : HALO_BACK.open);
        behind(lampHalo, scratch.copy(lampAt).setY(lampAt.y - 0.15), HALO_BACK.open);
        // A screen narrower than its design frame keeps that frame's horizontal view: a tall phone
        // shows what a 9:16 one shows from side to side, never less.
        camera.fov = fitLens(lerp(shot.from.fov, shot.to.fov, u), view.x / view.y, tall);
        const shift = textShift(view.x, view.y);
        const dx = -view.x * shift.x * cardShift;
        const dy = -view.y * shift.y * cardShift;
        camera.setViewOffset(view.x, view.y, dx, dy, view.x, view.y);
        camera.updateMatrixWorld();
        built.frame(camera, id, tall);
      };

      const centre = new THREE.Vector3();
      const edge = new THREE.Vector3();
      const lensUp = new THREE.Vector3();
      /** Projects a sphere of the scene through the lens of the frame just composed. */
      const framed = (at: THREE.Vector3, radius: number): Framed => {
        const front = edge.copy(at).applyMatrix4(camera.matrixWorldInverse).z < 0;
        lensUp.setFromMatrixColumn(camera.matrixWorld, 1);
        edge.copy(at).addScaledVector(lensUp, radius).project(camera);
        centre.copy(at).project(camera);
        const round = (v: number): number => Math.round(v * 1e4) / 1e4;
        return {
          x: round((centre.x + 1) / 2),
          y: round((1 - centre.y) / 2),
          r: round(Math.abs(edge.y - centre.y) / 2),
          front,
        };
      };
      /** The fruit, the faces, the hands and the lantern on the screen, for the framing checks. */
      const subjects = (): Subjects => {
        const out: Subjects = { hero: framed(heroAt, GOURD_R) };
        if (frameState.gift.k > 0) out.gift = framed(giftAt, GOURD_R);
        if (built.lamp.visible) out.lamp = framed(lampAt, SUBJECT_R.lamp);
        const figures = [
          ["mila", mila as Figure, frameState.mila, SUBJECT_R.milaFace],
          ["ninon", ninon, frameState.ninon, SUBJECT_R.ninonFace],
        ] as const;
        for (const [name, figure, pose, head] of figures) {
          if (!pose.visible) continue;
          out[`${name}Face`] = framed(figure.head.getWorldPosition(scratch), head);
          for (const arm of figure.arms) {
            const side = arm.sd > 0 ? "Right" : "Left";
            out[`${name}${side}Hand`] = framed(arm.hand.getWorldPosition(scratch), SUBJECT_R.hand);
          }
        }
        return out;
      };

      const footBox = new THREE.Box3();
      const partBox = new THREE.Box3();
      const toes = new THREE.Vector3();
      /** The feet of the figures shown, measured on the meshes carried by each ankle. */
      const feet = (): Probe["info"] extends () => infer I
        ? I extends { feet: infer F }
          ? F
          : never
        : never => {
        const out: Record<
          string,
          {
            x: number;
            z: number;
            low: number;
            top: number;
            pitch: number;
            yaw: number;
            over: number;
            sunk: number;
            ankle: number;
            near: number;
          }[]
        > = {};
        const figures = [
          ["mila", mila as Figure, frameState.mila, MILA_DIMS],
          ["ninon", ninon, frameState.ninon, NINON_DIMS],
        ] as const;
        for (const [name, figure, pose, dims] of figures) {
          if (!pose.visible) continue;
          out[name] = figure.legs.map((leg) => {
            footBox.makeEmpty();
            let over = 0;
            let sunk = -Infinity;
            for (const part of leg.ankle.children) {
              footBox.union(partBox.setFromObject(part));
              if (!(part instanceof THREE.Mesh)) continue;
              const position = part.geometry.getAttribute("position");
              for (let v = 0; v < position.count; v++) {
                corner.fromBufferAttribute(position, v).applyMatrix4(part.matrixWorld);
                // Solids a foot can step on or over; a table top above is not under the shoe.
                const h = terrain.heightAt(corner.x, corner.z, pose.y, STEP_REACH);
                if (h <= 0) continue;
                over = Math.max(over, h);
                sunk = Math.max(sunk, h - (corner.y - pose.y));
              }
            }
            leg.ankle.getWorldPosition(scratch);
            toes.set(0, 0, 1).transformDirection(leg.ankle.matrixWorld);
            return {
              x: scratch.x,
              z: scratch.z,
              low: footBox.min.y - pose.y,
              top: footBox.max.y - pose.y,
              pitch: Math.asin(clamp(-toes.y, -1, 1)),
              yaw: pose.yaw,
              over,
              sunk: over > 0 ? sunk : 0,
              ankle: terrain.heightAt(scratch.x, scratch.z, pose.y, STEP_REACH),
              near: dims.sole
                ? highestUnderSole(
                    terrain,
                    dims.sole,
                    scratch.x,
                    scratch.z,
                    Math.sin(pose.yaw),
                    Math.cos(pose.yaw),
                    pose.y,
                    0.06,
                    STEP_REACH,
                  )
                : 0,
            };
          });
        }
        return out;
      };

      /** The objects behind the subjects' names (see `subjects`). */
      const subjectObjects = (): Record<string, THREE.Object3D> => {
        const out: Record<string, THREE.Object3D> = { hero: built.hero };
        if (frameState.gift.k > 0) out.gift = built.gift;
        if (built.lamp.visible) out.lamp = built.lamp;
        const figures = [
          ["mila", mila as Figure, frameState.mila],
          ["ninon", ninon, frameState.ninon],
        ] as const;
        for (const [name, figure, pose] of figures) {
          if (!pose.visible) continue;
          out[`${name}Face`] = figure.head;
          for (const arm of figure.arms)
            out[`${name}${arm.sd > 0 ? "Right" : "Left"}Hand`] = arm.hand;
        }
        return out;
      };
      /** Renders the scene as the lens sees it into a small float picture and returns its pixels. */
      const snapshot = (target: THREE.WebGLRenderTarget): Float32Array => {
        const pixels = new Float32Array(target.width * target.height * 4);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, pixels);
        return pixels;
      };
      const visibility = (): Record<string, number> => {
        renderer.getSize(view);
        const width = 480;
        const height = Math.max(1, Math.round((width * view.y) / view.x));
        const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType });
        const colour = renderer.getClearColor(new THREE.Color());
        const alpha = renderer.getClearAlpha();
        const out: Record<string, number> = {};
        try {
          renderer.setClearColor(0x000000, 0);
          const whole = snapshot(target);
          for (const [name, object] of Object.entries(subjectObjects())) {
            // Without the subject: the pixels that change are the ones it shows on.
            object.visible = false;
            const without = snapshot(target);
            object.visible = true;
            // The subject alone (its own layer): the pixels it would cover with nothing before it.
            object.traverse((part) => part.layers.set(1));
            camera.layers.set(1);
            const alone = snapshot(target);
            camera.layers.set(0);
            object.traverse((part) => part.layers.set(0));
            let covered = 0;
            let shown = 0;
            for (let i = 0; i < alone.length; i += 4) {
              if (alone[i + 3] < 0.02) continue;
              covered++;
              const change = Math.max(
                Math.abs(whole[i] - without[i]),
                Math.abs(whole[i + 1] - without[i + 1]),
                Math.abs(whole[i + 2] - without[i + 2]),
              );
              if (change > 0.002) shown++;
            }
            if (covered >= 12) out[name] = Math.round((shown / covered) * 1000) / 1000;
          }
        } finally {
          renderer.setRenderTarget(null);
          renderer.setClearColor(colour, alpha);
          target.dispose();
        }
        return out;
      };

      /**
       * Says on the canvas which page is shown, who holds the hero calabash, whether the page's
       * action is over and where the lens puts the fruit, faces and hands: a few attributes, written
       * only when the state or the screen changes, for QA scripts to wait on and to measure.
       */
      let published = "";
      const publish = (): void => {
        const id = pages[shown].id;
        const settled = veilLevel === 0 && washLeft === 0 && clock >= PAGES[id].seconds;
        const state = `${id} ${heroOwner} ${settled ? "settled" : "moving"} ${view.x}x${view.y} ${cardShift}`;
        if (state === published) return;
        published = state;
        stage.canvas.dataset.page = id;
        stage.canvas.dataset.hero = heroOwner;
        stage.canvas.dataset.settled = String(settled);
        stage.canvas.dataset.framing = JSON.stringify({
          hold: frameState.hold,
          gift: frameState.gift.hold,
          subjects: subjects(),
        });
      };

      const density = createDensity(
        () => renderer.getPixelRatio(),
        (ratio) => {
          renderer.setPixelRatio(ratio);
          for (const points of [built.stars, built.halos]) points.uniforms.uPixel.value = ratio;
          motes.setPixelRatio(ratio);
        },
      );

      /** Advances the page clock, the page-change wash and the text shift, then composes the frame. */
      const frame = (time: number, _dt: number, elapsed: number): void => {
        // Resizing clears the canvas, which a page wash copies: never while a page turns.
        density.tick(frozen || shown !== target || washLeft > 0, stage.fps);
        if (!frozen) {
          // The story keeps its pace on a slow machine: it advances by the time really passed.
          veilLevel = clamp(veilLevel - elapsed / LIFT, 0, 1);
          if (shown !== target) {
            // Whatever is on the screen now, a change still under way included, becomes the picture
            // the new page soaks through: quick turns never stack, there is one wash at a time.
            sheet.hold();
            washWay = target > shown ? 1 : -1;
            washLeft = 1;
            shown = target;
            clock = calm ? PAGES[pages[shown].id].seconds : 0;
          } else {
            washLeft = Math.max(0, washLeft - elapsed / (calm ? WASH.fade : WASH.soak));
            clock = Math.min(clock + elapsed, PAGES[pages[shown].id].seconds);
          }
          const step = elapsed / CARD_SECONDS;
          cardShift = calm
            ? cardGoal
            : clamp(cardShift + Math.sign(cardGoal - cardShift) * step, 0, 1);
          if (Math.abs(cardGoal - cardShift) < step) cardShift = cardGoal;
          // Once the page has played, people only breathe: half the frames show it as well.
          stage.rest(
            washLeft === 0 && clock >= PAGES[pages[shown].id].seconds && cardShift === cardGoal,
          );
        }
        veil.style.opacity = String(veilLevel);
        compose(time);
        publish();
      };

      // Every shader is compiled before the paper lifts, so the first page change does not stall.
      compose(0);
      await sheet.warm(Object.values(assets.tex));
      status.remove();
      // The finish renders in several passes: the counters are read over a whole frame.
      renderer.info.autoReset = false;
      let tick = 0;
      stage.start(frame, () => {
        renderer.info.reset();
        // Shadows are drawn every other frame: nothing in this garden moves fast enough to tell.
        renderer.shadowMap.needsUpdate = frozen || tick++ % 2 === 0;
        sheet.render(washLeft, washWay, calm);
      });

      const probe: Probe = {
        scene,
        keep() {
          sheet.hold();
        },
        seek(page, seconds, left = 0, way = 1) {
          target = shown = clamp(Math.round(page), 0, pages.length - 1);
          clock = clamp(seconds, 0, PAGES[pages[shown].id].seconds);
          frozen = true;
          cardShift = cardGoal;
          veilLevel = 0;
          washLeft = clamp(left, 0, 1);
          washWay = way;
        },
        resume() {
          frozen = false;
        },
        trace(page, seconds) {
          target = shown = page;
          clock = clamp(seconds, 0, PAGES[pages[shown].id].seconds);
          frozen = true;
          compose(clock);
          const out: ReturnType<Probe["trace"]> = {};
          if (frameState.mila.visible) out.mila = jointsOf(mila);
          if (frameState.ninon.visible) out.ninon = jointsOf(ninon);
          return out;
        },
        visibility,
        solidAt: (x, z) => solidOver(x, z, 0),
        setSilhouette(on) {
          if (on === inked.size > 0) return;
          for (const child of scene.children) {
            if (child !== mila.g && child !== ninon.g) {
              if (on) hiddenForInk.set(child, child.visible);
              else child.visible = hiddenForInk.get(child) ?? child.visible;
              if (on) child.visible = false;
            }
          }
          scene.background = on ? new THREE.Color("#f4ecdc") : null;
          for (const figure of [mila.g, ninon.g]) {
            figure.traverse((object) => {
              if (!(object instanceof THREE.Mesh)) return;
              if (on) {
                inked.set(object, object.material);
                object.material = ink;
              } else {
                const mat = inked.get(object);
                if (mat) object.material = mat;
              }
            });
          }
          if (!on) {
            inked.clear();
            hiddenForInk.clear();
          }
        },
        setGraybox(on) {
          if (on === graybox) return;
          graybox = on;
          scene.traverse((object) => {
            if (!(object instanceof THREE.Mesh) || object.material instanceof THREE.ShaderMaterial)
              return;
            if (object.material instanceof THREE.MeshBasicMaterial) return;
            if (on) {
              painted.set(object, object.material);
              object.material = grey;
            } else {
              const mat = painted.get(object);
              if (mat) object.material = mat;
            }
          });
        },
        info() {
          let heroCount = 0;
          scene.traverse((object) => {
            if (object === built.hero && object.visible) heroCount++;
          });
          return {
            page: shown,
            clock,
            seconds: PAGES[pages[shown].id].seconds,
            veil: veilLevel,
            calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            geometries: renderer.info.memory.geometries,
            textures: renderer.info.memory.textures,
            heroOwner,
            heroCount,
            hero: heroAt.toArray(),
            lit: frameState.lit,
            stars: frameState.stars,
            shutters: frameState.shutters,
            arms: {
              mila: deepest(mila as Figure, MILA_DIMS, frameState.mila),
              ninon: deepest(ninon, NINON_DIMS, frameState.ninon),
            },
            feet: feet(),
            subjects: subjects(),
            hold: frameState.hold,
            gift: frameState.gift.hold,
          };
        },
      };

      return {
        setPage(index) {
          target = clamp(index, 0, pages.length - 1);
        },
        setStory(next) {
          story = next;
          void story;
        },
        setCardHidden(hidden) {
          cardGoal = hidden ? 0 : 1;
        },
        dispose() {
          grey.dispose();
          ink.dispose();
          sparks.dispose();
          motes.dispose();
          sun.dispose();
          release();
        },
        probe,
      };
    } catch (err) {
      release();
      throw err;
    }
  },
});

/** The worst arm of a posed figure against her clothes (see `armDepth`); null when hidden. */
function deepest(figure: Figure, dims: Dims, pose: Pose): number | null {
  if (!pose.visible) return null;
  return Math.max(
    ...figure.arms.map((arm) =>
      armDepth(arm, dims, (arm.sd > 0 ? pose.right : pose.left) !== null),
    ),
  );
}

/** Tiny warm sparks turning slowly on the calabash's shell (page 5). */
function createSparks(): {
  points: THREE.Points;
  update(centre: THREE.Vector3, amount: number, time: number): void;
  dispose(): void;
} {
  const count = 16;
  const base: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    base.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const material = new THREE.PointsMaterial({
    color: "#ffd98a",
    size: 0.034,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  // A round soft grain of light, where a bare point would be a white square on a phone.
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      { float d=length(gl_PointCoord-.5)*2.; diffuseColor.a*=exp(-d*d*4.)*smoothstep(1.,.6,d); }`,
    );
  };
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  const axis = new THREE.Vector3(0.3, 1, 0.2).normalize();
  const p = new THREE.Vector3();
  return {
    points,
    update(centre, amount, time) {
      points.visible = amount > 0.01;
      if (!points.visible) return;
      material.opacity = amount;
      const position = geometry.attributes.position;
      base.forEach((b, i) => {
        p.copy(b).applyAxisAngle(axis, time * 0.5 + Math.sin(time * 0.7 + i) * 0.25);
        position.setXYZ(
          i,
          centre.x + p.x * (GOURD_R + 0.012),
          centre.y + p.y * (GOURD_R + 0.012),
          centre.z + p.z * (GOURD_R + 0.012),
        );
      });
      position.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
