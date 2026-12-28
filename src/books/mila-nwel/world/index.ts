import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/spectral/400.css";
import "@fontsource/spectral/400-italic.css";
import "@fontsource/karla/600.css";
import "../theme.css";
import * as THREE from "three";
import { breath } from "@shared/breath";
import { defineWorld, type Lang, type Story } from "@app/contract";
import { loadGarden, treeUrl } from "@shared/garden/assets";
import { createDensity } from "@shared/garden/density";
import { applyMood } from "@shared/garden/face";
import { createFinish, finishQuality } from "@shared/garden/finish";
import { createHalo } from "@shared/garden/halo";
import { blendKeys, createMixedKey } from "@shared/garden/light";
import { createWash, softRamp } from "@shared/garden/paint";
import { applyPose, armDepth, type Pose } from "@shared/garden/puppet";
import type { Terrain } from "@shared/garden/terrain";
import { isPhone, TAP_MS, TAP_SLOP } from "@shared/gesture";
import { clamp, lerp } from "@shared/math";
import { createRng } from "@shared/random";
import { softSprite } from "@shared/three/soft-sprite";
import { EASY_FPS } from "@shared/three/pace";
import { createStage } from "@shared/three/stage";
import {
  CLIP,
  fitLens,
  STAGING,
  textShift,
  type Lens,
  type PageStaging,
  type Vec3,
} from "../staging";
import { createCast, type Actor } from "./cast";
import { KEYS } from "./keys";
import { createFrame, from as fromBody, PAGES, STATE, resetFrame, type Spot } from "./pages";
import { jointsOf } from "@shared/garden/trace";
import { NAMES, type Name } from "./people";
import { groundUnder, heightAt, TREE } from "@shared/quarter/plan";
import { CHACHA, createProps, KA, type Props } from "@shared/quarter/props";
import { SCORE } from "./score";
import { createQuarter, LAMPS, TEXTURES, type NwelAssets, type Quarter } from "@shared/quarter/set";
import { createSoundControl, type SoundControl } from "./sound";
import { ANSWERS, TOUCH_SECONDS, TOUCHABLES, touchAt, type Touchable } from "./touch";

/** Seconds the paper takes to lift when the tale opens. */
const LIFT = 0.5;
/** Seconds a page change lasts: the wash of the garden's tales; with reduced motion, a cross-fade. */
const WASH = { soak: 0.85, fade: 0.25 } as const;
/** Seconds the camera takes to slide when the reading text is hidden or shown. */
const CARD_SECONDS = 1.2;
/** The lens breathes by this much once settled (metres): depth stays alive while one reads. */
const DRIFT = 0.022;
/** Shares of its distance to the subject the camera leans by, at the edges of the screen. */
const LEAN = { x: 0.035, y: 0.018 } as const;
/** How fast it follows the pointer (per second). */
const LEAN_EASE = 2.6;
/** Smallest radius on the screen of what can be touched (CSS pixels): a fingertip. */
const REACH = 30;
/** Never touched yet: its gesture is long over. */
const NEVER: Record<Touchable, number> = {
  chacha: Infinity,
  ka: Infinity,
};

const easeInOut = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2;

/** Staging of each story page, in reading order. */
function stagingFor(story: Story): { id: string; staging: PageStaging }[] {
  return story.pages.map((page) => {
    const staging = STAGING[page.id];
    if (!staging || !PAGES[page.id]) {
      throw new Error(`mila-nwel: no staging for page "${page.id}"`);
    }
    return { id: page.id, staging };
  });
}

/** Where a subject lands on the screen: centre in shares of the view, radius in shares of its height. */
export interface Framed {
  x: number;
  y: number;
  r: number;
  front: boolean;
}

/** Said while the scene is prepared. */
const LOADING: Record<Lang, string> = {
  gcf: "Téras-la ka rivé…",
  fr: "La terrasse se dessine…",
  en: "The terrace is taking shape…",
  es: "La terraza se está dibujando…",
};

/** What a QA script may ask of the mounted world (never used by the app). */
export interface Probe {
  /** Jumps to a page (index) at an instant of its action and freezes the clock (see `keep`). */
  seek(page: number, seconds: number, left?: number, way?: number): void;
  /** Keeps the picture now on the screen as the page a change starts from. */
  keep(): void;
  /** Resumes the page's own clock. */
  resume(): void;
  /** Where everybody's head, hips and joints are at an instant of a page (world, metres). */
  trace(page: number, seconds: number): Record<string, Record<string, number[]>>;
  readonly scene: THREE.Scene;
  info(): {
    page: number;
    clock: number;
    seconds: number;
    veil: number;
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
    pixelRatio: number;
    /** The state of the tale: lamps lit, crown, grains in the air, chair, chacha and pages of the book. */
    lamps: Record<string, number>;
    crown: number;
    grains: number;
    chair: { x: number; z: number; yaw: number };
    /** Who is on the page. */
    cast: string[];
    /** Deepest point of each figure's arms inside their clothes (metres, 0 or less is clear). */
    arms: Record<string, number>;
    /** Lowest point of each shoe over the ground under it (metres): left foot, right foot. */
    feet: Record<string, number[]>;
    /** Distance from each hand given a task to the place it was sent to (metres). */
    reach: Record<string, number>;
    subjects: Record<string, Framed>;
  };
}

/** How late the chest, the free arms and the hems follow a movement (seconds). */
const FOLLOW = 0.16;

/** The Chanté Nwèl of the quarter: twelve pages between a terrace and the end of a street. */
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
    camera.near = CLIP.near;
    camera.far = CLIP.far;
    const veil = document.createElement("div");
    veil.className = "nwel-veil";
    const status = document.createElement("p");
    status.className = "nwel-status";
    status.setAttribute("role", "status");
    status.lang = ctx.story.lang;
    status.textContent = LOADING[ctx.story.lang];
    container.append(veil, status);
    let assets: NwelAssets | null = null;
    let quarter: Quarter | null = null;
    let finish: ReturnType<typeof createFinish> | null = null;
    let control: SoundControl | null = null;
    let unlisten = (): void => {};
    let disposed = false;
    const release = (): void => {
      if (disposed) return;
      disposed = true;
      unlisten();
      control?.dispose();
      quarter?.dispose();
      finish?.dispose();
      stage.dispose();
      assets?.dispose();
      veil.remove();
      status.remove();
    };
    try {
      assets = await loadGarden(
        "mila-nwel",
        { tree: treeUrl },
        TEXTURES,
        renderer.capabilities.getMaxAnisotropy(),
        ctx.loading,
      );
      const { cloth, grain } = assets.tex;
      const wash = createWash(grain);
      wash.uWind.value = calm ? 0 : 1;
      wash.uGold.value = 1;
      const ramp = softRamp();
      const built = createQuarter(
        assets,
        wash,
        ramp,
        renderer.getPixelRatio(),
        createRng(1224),
        STAGING,
      );
      quarter = built;
      await breath();
      const cast = await createCast(wash, ramp, cloth, createRng(31));
      await breath();
      const props = createProps(wash, ramp, cloth, createRng(13));
      const actors = NAMES.map((name) => [name, cast[name]] as const);
      const people = new THREE.Group();
      for (const [name, { figure }] of actors) {
        figure.g.name = name;
        figure.head.name = "head";
        people.add(figure.g);
      }
      people.name = "people";
      built.group.name = "set";
      props.group.name = "props";
      for (const [name, prop] of Object.entries(props))
        if (prop instanceof THREE.Object3D && prop !== props.group) prop.name = name;
      props.accordion.group.name = "accordion";
      props.book.group.name = "book";
      await breath();
      people.traverse((object) => {
        object.frustumCulled = false;
      });
      scene.add(built.group, people, props.group);
      const sheet = createFinish(
        renderer,
        scene,
        camera,
        grain,
        finishQuality(coarse, devicePixelRatio),
      );
      finish = sheet;

      // Lights: one sky, one sun or moon, and three warm sources shared with the painted layers.
      const hemi = new THREE.HemisphereLight();
      const sun = new THREE.DirectionalLight();
      const warm = [0, 1, 2].map(() => {
        const light = new THREE.PointLight("#ffc070", 0, 5, 0.75);
        scene.add(light);
        return light;
      });
      scene.add(hemi, sun, sun.target);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.035;
      // The box follows the place of the page (`focus`): one quarter's corner at a time.
      Object.assign(sun.shadow.camera, {
        left: -12,
        right: 12,
        top: 11,
        bottom: -11,
        near: 4,
        far: 62,
      });
      for (const root of [built.group, people, props.group]) {
        partByKind(root);
        root.traverse((object) => {
          if (
            !(object instanceof THREE.Mesh) ||
            !(object.material instanceof THREE.MeshToonMaterial)
          )
            return;
          object.receiveShadow = true;
          object.geometry.computeBoundingSphere();
          const radius = object.geometry.boundingSphere?.radius ?? 1;
          // Of a person, what a shadow on the ground shows: head, clothes and limbs.
          object.castShadow = object.name !== "ground" && radius > (root === people ? 0.1 : 0.05);
        });
      }

      const treeHalo = createHalo("#ffcf80");
      treeHalo.scale.setScalar(13);
      treeHalo.position.set(TREE[0], 3.6, TREE[2]);
      scene.add(treeHalo);
      // A grain of light: a bright heart, and the damp air it warms.
      const heart = new THREE.MeshBasicMaterial({ color: "#fff6d8" });
      const bead = new THREE.SphereGeometry(0.02, 12, 8);
      const grains = [0, 1, 2].map(() => {
        const core = new THREE.Mesh(bead, heart);
        const halo = createHalo("#ffc864");
        scene.add(core, halo);
        return { core, halo };
      });
      // Contact shadows: a soft dark disc under each figure, laid on the ground.
      const blot = new THREE.MeshBasicMaterial({
        map: (softSprite("#000000", 1, 1, false).material as THREE.SpriteMaterial).map,
        color: "#141c2c",
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const disc = new THREE.CircleGeometry(0.34, 24);
      const blobs = actors.map(([name]) => {
        const mesh = new THREE.Mesh(disc, blot);
        mesh.rotation.x = -Math.PI / 2;
        mesh.renderOrder = 1;
        mesh.scale.setScalar(name === "mila" ? 1 : cast[name].dims.pivot / 0.65);
        scene.add(mesh);
        return mesh;
      });
      /** The ground each foot meets, over the height its figure stands on. */
      const terrain: Terrain = { heightAt: (x, z, floor) => Math.max(0, heightAt(x, z) - floor) };

      const heard = createSoundControl(container, ctx.story.lang);
      control = heard;
      const { sound } = heard;
      /** What an instrument looks like when it waits to be touched; gone once the reader has. */
      const invite = createHalo("#ffd98a");
      // It sits in the middle of the instrument: it must shine through it.
      invite.material.depthTest = false;
      scene.add(invite);

      const state = createFrame();
      /** The page a moment earlier: what follows a movement is late by the difference. */
      const earlier = createFrame();
      const key = createMixedKey();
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
      /**
       * The page's clock for the ears: it always starts from 0, where a reader who asked for less
       * motion gets the page's last picture at once.
       */
      let listened = 0;
      let cue = 0;
      /** Seconds since each instrument was touched, and the sounds still to come. */
      const since = { ...NEVER };
      const before = { ...NEVER };
      let discovered = false;
      let inviting = 0;
      /** Where the pointer leans the camera (-1..1 each way), and where it has got to. */
      const leanGoal = new THREE.Vector2();
      const lean = new THREE.Vector2();
      const view = new THREE.Vector2();
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const look = new THREE.Vector3();
      const place = new THREE.Matrix4();
      const local = new THREE.Matrix4();
      const spin = new THREE.Quaternion();
      const euler = new THREE.Euler();
      const one = new THREE.Vector3(1, 1, 1);
      const scale = new THREE.Vector3();
      const handAt = new THREE.Vector3();
      const handTurn = new THREE.Quaternion();

      /** Puts an object at its spot: free in the world, at an ear, or in a hand as `held` says. */
      const put = (
        object: THREE.Object3D,
        spot: Spot,
        held: { turn: Vec3; shift: Vec3 } = { turn: [0, 0, 0], shift: [0, 0, 0] },
      ): void => {
        object.visible = spot !== null;
        if (!spot) return;
        if ("at" in spot) {
          object.position.set(...spot.at);
          object.rotation.set(...(spot.turn ?? ([0, 0, 0] as const)), "YXZ");
          return;
        }
        const person = cast["ear" in spot ? spot.ear : spot.by].figure;
        // Figures face +z: their left arm is the one on +x.
        const arm =
          person.arms.find(({ sd }) => sd > 0 === (spot.hand === "left")) ?? person.arms[0];
        const free = "ear" in spot ? null : spot;
        const [sx, sy, sz] = free?.shift ?? held.shift;
        local.compose(a.set(sx, sy, sz), spin.setFromEuler(euler.set(...held.turn)), one);
        if (free?.turn) local.multiply(place.makeRotationFromEuler(euler.set(...free.turn)));
        arm.hand.updateMatrixWorld(true);
        place.multiplyMatrices(arm.hand.matrixWorld, local);
        if ("ear" in spot && spot.taken < 1) {
          place.decompose(handAt, handTurn, scale);
          local.compose(
            a.set(-0.098, 0.03, 0.05),
            spin.setFromEuler(euler.set(-1.35, 0, 0.1)),
            one,
          );
          place.multiplyMatrices(person.head.matrixWorld, local);
          place.decompose(object.position, object.quaternion, scale);
          object.position.lerp(handAt, spot.taken);
          object.quaternion.slerp(handTurn, spot.taken);
          return;
        }
        place.decompose(object.position, object.quaternion, scale);
      };
      const STICK = { turn: [0, 0, -Math.PI / 2], shift: [0, 0.014, 0.02] } as const;
      const SLAB = { turn: [0, 0, 0], shift: [0, 0.035, 0.022] } as const;

      /** Builds the whole scene for the shown page at its clock. */
      const compose = (time: number): void => {
        const { id, staging } = pages[shown];
        const f = resetFrame(state);
        resetFrame(earlier);
        if (!calm && !frozen) {
          touchAt(since, f.touch);
          for (const name of TOUCHABLES) before[name] = since[name] - FOLLOW;
          touchAt(before, earlier.touch);
        }
        if (!calm && !frozen) {
          f.beyond = Math.max(0, listened - PAGES[id].seconds);
          earlier.beyond = Math.max(0, f.beyond - FOLLOW);
        }
        PAGES[id].run(clock, f);
        PAGES[id].run(Math.max(0, clock - FOLLOW), earlier);

        blendKeys(KEYS[f.keyFrom], KEYS[f.keyTo], f.keyMix, key);
        built.sky.uniforms.uTop.value.copy(key.top);
        built.sky.uniforms.uLow.value.copy(key.low);
        built.sky.uniforms.uCloud.value.copy(key.cloud);
        built.sky.uniforms.uCloudK.value = key.cloudK;
        built.hills.uniforms.uAmbient.value.copy(key.hills);
        built.hillLights.opacity = key.hillLights;
        built.stars.uniforms.uLit.value = f.stars;
        built.moon.position.set(...f.moon.at);
        built.moon.material.opacity = f.moon.glow;
        wash.uAmbient.value.copy(key.ambient);
        wash.uAir.value.copy(key.air);
        wash.uAirK.value = key.airK;
        wash.uTime.value = calm ? 0 : time;
        wash.uLit.value = f.crown;
        hemi.color.copy(key.hemiSky);
        hemi.groundColor.copy(key.hemiGround);
        hemi.intensity = key.hemi * Math.PI;
        sun.color.copy(key.sun);
        sun.intensity = key.sunK * Math.PI;
        sun.target.position.set(f.focus[0], heightAt(...f.focus), f.focus[1]);
        sun.position.copy(key.sunFrom).multiplyScalar(30).add(sun.target.position);
        built.light(f.lamps, key.ambient);
        built.gate.rotation.y = Math.PI + f.gate * 1.5;
        treeHalo.material.opacity = 0.6 * f.crown;

        actors.forEach(([name, actor], i) => {
          const p = f.cast[name];
          blobs[i].visible = p.visible;
          if (!p.visible) {
            actor.figure.g.visible = false;
            return;
          }
          p.y = groundUnder(p.x, p.z) + (f.hop[name] ?? 0);
          const beat = calm ? 0 : time + i * 1.7;
          actor.point.right.visible = f.point[name] === "right";
          actor.point.left.visible = f.point[name] === "left";
          const was = calm || !earlier.cast[name].visible ? p : earlier.cast[name];
          applyPose(actor.figure, actor.dims, p, beat, terrain, was);
          applyMood(actor.face, p.mood, beat);
          actor.sing(f.voice[name] ?? 0);
          blobs[i].position.set(p.x, heightAt(p.x, p.z) + 0.012, p.z);
        });

        put(props.chacha, f.chacha, STICK);
        props.rattles.forEach((rattle, i) =>
          put(rattle, f.rattles ? { by: i ? "friend" : "neighbour", hand: "right" } : null, STICK),
        );
        put(props.book.group, f.book.spot);
        props.book.show(f.book.spread, f.book.turn, f.book.line);
        props.book.open(f.book.open);
        props.slip.visible = f.book.slip;
        put(props.phone, f.phone.spot, SLAB);
        props.screen.color.setScalar(0.25 + 0.75 * f.phone.glow);
        props.feast.visible = f.feast && STATE[id].place === "A";
        put(props.trunk, f.trunk && onGround(f.trunk));
        put(props.chair, onGround(f.chair));
        put(props.ka, f.ka);
        put(props.stool, f.stool);
        put(props.tray, f.tray);
        put(props.baked, f.baked);
        put(props.fork, f.fork, STICK);
        put(props.pencil, f.pencil, STICK);
        props.accordion.group.visible = f.bellows !== null;
        if (f.bellows !== null) {
          const p = f.cast.player;
          props.accordion.group.position.copy(fromBody(p, 0, 1.13, 0.31));
          props.accordion.group.rotation.y = p.yaw;
          props.accordion.stretch(f.bellows);
        }

        f.grains.forEach((g, i) => {
          const { core, halo } = grains[i];
          core.visible = halo.visible = g.glow > 0.01;
          core.position.set(...g.at);
          core.scale.setScalar(Math.max(0.01, g.glow));
          halo.position.copy(core.position);
          halo.scale.setScalar(0.95 * g.glow + 0.1);
          halo.material.opacity = 0.75 * g.glow;
        });
        warm.forEach((light, i) => {
          const glow = f.glows[i] ?? { at: [0, -20, 0], k: 0, range: 1 };
          light.position.set(...(glow.at as [number, number, number]));
          light.intensity = glow.k * Math.PI;
          light.distance = glow.range;
          wash.uGlowPos.value[i].copy(light.position);
          wash.uGlowCol.value[i].set("#ffcf88").multiplyScalar(glow.k * 2.2);
          wash.uGlowRange.value[i] = glow.range;
        });

        // Camera: the page's lens for this screen shape, eased from its entry to its reading frame.
        renderer.getSize(view);
        const tall = view.x < view.y;
        const shot = tall ? staging.tall : staging.wide;
        const u =
          calm || shot.seconds === 0
            ? 1
            : easeInOut(clamp((clock - (shot.after ?? 0)) / shot.seconds, 0, 1));
        const between = (pick: (l: Lens) => Vec3, out: THREE.Vector3): THREE.Vector3 =>
          out.lerpVectors(a.set(...pick(shot.from)), b.set(...pick(shot.to)), u);
        between((l) => l.pos, camera.position);
        between((l) => l.look, look);
        camera.lookAt(look);
        if (!calm && !frozen) {
          const far = camera.position.distanceTo(look);
          camera.translateX(LEAN.x * far * lean.x);
          camera.translateY(LEAN.y * far * lean.y);
        }
        if (!calm) {
          camera.translateX(DRIFT * Math.sin(time * 0.37));
          camera.translateY(DRIFT * 0.6 * Math.sin(time * 0.29 + 1.3));
          camera.lookAt(look);
        }
        camera.fov = fitLens(lerp(shot.from.fov, shot.to.fov, u), view.x / view.y, tall);
        const shift = textShift(view.x, view.y);
        camera.setViewOffset(
          view.x,
          view.y,
          -view.x * shift.x * cardShift,
          -view.y * shift.y * cardShift,
          view.x,
          view.y,
        );
        camera.updateMatrixWorld();
        built.frame(camera, id, tall);
        const place = inviting > 0 ? toInvite() : null;
        invite.visible = place !== null;
        if (place) {
          invite.position.copy(place);
          invite.scale.setScalar(0.5);
          invite.material.opacity = inviting * (calm ? 0.4 : 0.32 + 0.16 * Math.sin(time * 2.2));
        }
      };

      const middle = new THREE.Vector3();
      /** The middle and the size of an instrument on the page; null when it is not there. */
      const instrument = (name: Touchable): { at: THREE.Vector3; radius: number } | null => {
        const object = props[name];
        if (!object.visible) return null;
        object.updateWorldMatrix(true, false);
        middle.set(0, name === "chacha" ? CHACHA.reach : 0, 0).applyMatrix4(object.matrixWorld);
        const radius = { chacha: CHACHA.radius * 1.5, ka: KA.length * 0.6 }[name];
        return { at: middle, radius };
      };
      const spotted = new THREE.Vector3();
      /** The one instrument that shows it can be touched: the page's own, the chacha last. */
      const toInvite = (): THREE.Vector3 | null => {
        for (const name of ["ka", "chacha"] as const) {
          const found = instrument(name);
          if (!found) continue;
          spotted.copy(found.at).project(camera);
          // A narrow screen may leave it out of the picture.
          if (Math.max(Math.abs(spotted.x), Math.abs(spotted.y)) < 0.94) return found.at;
        }
        return null;
      };

      /** The instrument under a point of the screen (CSS pixels of the canvas), or null. */
      const touched = (x: number, y: number): Touchable | null => {
        let best: Touchable | null = null;
        let nearest = 1;
        for (const name of TOUCHABLES) {
          const found = instrument(name);
          if (!found) continue;
          const depth = -spotted.copy(found.at).applyMatrix4(camera.matrixWorldInverse).z;
          if (depth <= camera.near) continue;
          spotted.copy(found.at).project(camera);
          const tan = Math.tan((camera.fov * Math.PI) / 360);
          const radius = Math.max(REACH, ((found.radius / depth / tan) * view.y) / 2);
          const away =
            Math.hypot(((spotted.x + 1) / 2) * view.x - x, ((1 - spotted.y) / 2) * view.y - y) /
            radius;
          if (away < nearest) [best, nearest] = [name, away];
        }
        return best;
      };

      /** Projects a sphere of the scene through the lens of the frame just composed. */
      const framed = (at: THREE.Vector3, radius: number): Framed => {
        const front = b.copy(at).applyMatrix4(camera.matrixWorldInverse).z < 0;
        look.setFromMatrixColumn(camera.matrixWorld, 1);
        b.copy(at).addScaledVector(look, radius).project(camera);
        const middle = at.clone().project(camera);
        const round = (v: number): number => Math.round(v * 1e4) / 1e4;
        return {
          x: round((middle.x + 1) / 2),
          y: round((1 - middle.y) / 2),
          r: round(Math.abs(b.y - middle.y) / 2),
          front,
        };
      };
      const corner = new THREE.Vector3();
      /** Lowest point of a figure's shoes over the ground under them. */
      const feetOf = ({ figure }: Actor): number[] =>
        figure.legs.map(({ ankle }) => {
          let low = Infinity;
          ankle.traverse((part) => {
            if (!(part instanceof THREE.Mesh)) return;
            const position = part.geometry.getAttribute("position");
            for (let v = 0; v < position.count; v++) {
              corner.fromBufferAttribute(position, v).applyMatrix4(part.matrixWorld);
              low = Math.min(low, corner.y - heightAt(corner.x, corner.z));
            }
          });
          return Math.round(low * 1e4) / 1e4;
        });
      const measure = (): Pick<
        ReturnType<Probe["info"]>,
        "arms" | "feet" | "reach" | "subjects"
      > => {
        const out: ReturnType<typeof measure> = { arms: {}, feet: {}, reach: {}, subjects: {} };
        for (const [name, actor] of actors) {
          const p: Pose = state.cast[name];
          if (!p.visible) continue;
          const { figure, dims } = actor;
          out.feet[name] = feetOf(actor);
          out.arms[name] = Math.max(
            ...figure.arms.map((arm) =>
              armDepth(arm, dims, (arm.sd > 0 ? p.right : p.left) !== null, figure),
            ),
          );
          out.subjects[`${name}Face`] = framed(
            figure.head.getWorldPosition(corner),
            name === "mila" ? 0.126 : 0.115,
          );
          for (const arm of figure.arms) {
            const side = arm.sd > 0 ? "Left" : "Right";
            const grip = arm.sd > 0 ? p.right : p.left;
            arm.hand.getWorldPosition(corner);
            if (grip)
              out.reach[`${name}${side}`] = Math.round(corner.distanceTo(grip.at) * 1e4) / 1e4;
            out.subjects[`${name}${side}Hand`] = framed(corner, 0.035);
          }
        }
        const things = {
          chacha: props.chacha,
          book: props.book.group,
          chair: props.chair,
          ka: props.ka,
          accordion: props.accordion.group,
          fork: props.fork,
          phone: props.phone,
          pencil: props.pencil,
        } satisfies Partial<Record<keyof Props | "book", THREE.Object3D>>;
        for (const [name, object] of Object.entries(things))
          if (object.visible) out.subjects[name] = framed(object.getWorldPosition(corner), 0.05);
        state.grains.forEach((g, i) => {
          if (g.glow > 0.05) out.subjects[`grain${i}`] = framed(corner.set(...g.at), 0.02);
        });
        return out;
      };

      /** Says on the canvas which page is shown and whether its action is over, for QA scripts. */
      const scores = pages.map(({ id }) => [...SCORE[id]].sort((p, q) => p.t - q.t));
      let published = "";
      const publish = (): void => {
        const { id } = pages[shown];
        const settled = veilLevel === 0 && washLeft === 0 && clock >= PAGES[id].seconds;
        const now = `${id} ${settled}`;
        if (now === published) return;
        published = now;
        stage.canvas.dataset.page = id;
        stage.canvas.dataset.settled = String(settled);
        stage.canvas.dataset.lit = LAMPS.filter((l) => state.lamps[l] > 0.5).join();
        stage.canvas.dataset.grains = String(state.grains.filter((g) => g.glow > 0.05).length);
      };

      const density = createDensity(
        () => renderer.getPixelRatio(),
        (ratio) => {
          renderer.setPixelRatio(ratio);
          for (const points of [built.stars, built.halos, built.garlandHalos])
            points.uniforms.uPixel.value = ratio;
        },
      );

      /** Plays what the page and the reader's touches make heard between two frames. */
      const listen = (dt: number): void => {
        const cues = scores[shown];
        listened += dt;
        for (; cue < cues.length && cues[cue].t <= listened; cue++) sound.play(cues[cue]);
        for (const name of TOUCHABLES) {
          const from = since[name];
          since[name] += dt;
          for (const answer of ANSWERS[name])
            if (from < answer.t && since[name] >= answer.t) sound.play(answer);
        }
      };

      /** Advances the page clock, the page-change wash and the text shift, then composes the frame. */
      const frame = (time: number, dt: number): void => {
        // Resizing clears the canvas, which a page wash copies: never while a page turns.
        density.tick(frozen || shown !== target || washLeft > 0, stage.fps);
        if (!frozen) {
          veilLevel = clamp(veilLevel - dt / LIFT, 0, 1);
          if (shown !== target) {
            // Whatever is on the screen becomes the picture the new page soaks through: quick turns
            // never stack, there is one wash at a time.
            sheet.hold();
            washWay = target > shown ? 1 : -1;
            washLeft = 1;
            shown = target;
            clock = calm ? PAGES[pages[shown].id].seconds : 0;
            listened = cue = 0;
            Object.assign(since, NEVER);
            sound.turn();
          } else {
            washLeft = Math.max(0, washLeft - dt / (calm ? WASH.fade : WASH.soak));
            clock = Math.min(clock + dt, PAGES[pages[shown].id].seconds);
          }
          listen(dt);
          lean.lerp(leanGoal, 1 - Math.exp(-dt * LEAN_EASE));
          // Once the page has played, its instrument glows a little, until the reader touches one.
          const waits = !discovered && washLeft === 0 && listened > PAGES[pages[shown].id].seconds;
          inviting = clamp(inviting + (waits ? dt : -dt * 3) / 1.5, 0, 1);
          const step = dt / CARD_SECONDS;
          cardShift = calm
            ? cardGoal
            : clamp(cardShift + Math.sign(cardGoal - cardShift) * step, 0, 1);
          if (Math.abs(cardGoal - cardShift) < step) cardShift = cardGoal;
          // Once the page has played, people only breathe: half the frames show it as well.
          stage.rest(
            washLeft === 0 &&
              clock >= PAGES[pages[shown].id].seconds &&
              cardShift === cardGoal &&
              lean.distanceTo(leanGoal) < 0.01 &&
              TOUCHABLES.every((name) => since[name] > TOUCH_SECONDS[name]),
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
      renderer.info.autoReset = false;
      let tick = 0;
      stage.start(frame, () => {
        renderer.info.reset();
        // Shadows skip frames, more of them on a phone: nothing here moves fast enough to tell.
        renderer.shadowMap.needsUpdate =
          frozen || tick++ % (coarse && stage.fps > EASY_FPS ? 4 : 2) === 0;
        sheet.render(washLeft, washWay, calm);
      });

      let press: { x: number; y: number; at: number; id: number } | null = null;
      const here = (e: PointerEvent): [number, number] => {
        const box = stage.canvas.getBoundingClientRect();
        return [e.clientX - box.left, e.clientY - box.top];
      };
      const onDown = (e: PointerEvent): void => {
        press =
          e.isPrimary && e.target === stage.canvas
            ? { x: e.clientX, y: e.clientY, at: e.timeStamp, id: e.pointerId }
            : null;
      };
      const onMove = (e: PointerEvent): void => {
        if (!e.isPrimary) return;
        if (e.pointerType === "mouse") {
          const { x, y } = stage.pointer(e);
          leanGoal.set(clamp(x, -1, 1), clamp(y, -1, 1));
          const over = e.target === stage.canvas ? touched(...here(e)) : null;
          stage.canvas.style.cursor = over ? "pointer" : "";
          stage.canvas.dataset.over = over ?? "";
        } else if (press?.id === e.pointerId) {
          // The scene follows the finger, as if it were pushed aside.
          leanGoal.set(
            clamp((press.x - e.clientX) / (view.x * 0.4), -1, 1),
            clamp((e.clientY - press.y) / (view.y * 0.4), -1, 1),
          );
        }
      };
      const onUp = (e: PointerEvent): void => {
        const start = press;
        if (!start || start.id !== e.pointerId) return;
        press = null;
        if (e.pointerType !== "mouse") leanGoal.set(0, 0);
        const tap =
          Math.hypot(e.clientX - start.x, e.clientY - start.y) <= TAP_SLOP &&
          e.timeStamp - start.at <= TAP_MS;
        const name = tap && !frozen && shown === target ? touched(...here(e)) : null;
        if (!name || since[name] < TOUCH_SECONDS[name]) return;
        since[name] = 0;
        discovered = true;
        stage.canvas.dataset.touched = name;
      };
      const onLeave = (e: PointerEvent): void => {
        if (e.type === "pointercancel") press = null;
        leanGoal.set(0, 0);
      };
      const listeners = {
        pointerdown: onDown,
        pointermove: onMove,
        pointerup: onUp,
        pointercancel: onLeave,
        pointerleave: onLeave,
      } as const;
      for (const [type, listener] of Object.entries(listeners))
        container.addEventListener(type, listener as EventListener);
      unlisten = () => {
        for (const [type, listener] of Object.entries(listeners))
          container.removeEventListener(type, listener as EventListener);
      };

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
          for (const [name, { figure }] of actors) {
            if (!state.cast[name].visible) continue;
            out[name] = jointsOf(figure);
          }
          return out;
        },
        info: () => ({
          page: shown,
          clock,
          seconds: PAGES[pages[shown].id].seconds,
          veil: veilLevel,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          pixelRatio: renderer.getPixelRatio(),
          lamps: { ...state.lamps },
          crown: state.crown,
          grains: state.grains.filter((g) => g.glow > 0.05).length,
          chair: { ...state.chair },
          cast: NAMES.filter((name: Name) => state.cast[name].visible),
          ...measure(),
        }),
      };

      return {
        setPage(index) {
          target = clamp(index, 0, pages.length - 1);
        },
        setStory(story) {
          heard.setLang(story.lang);
        },
        setCardHidden(hidden) {
          cardGoal = hidden ? 0 : 1;
        },
        dispose() {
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

/**
 * Gives skinned, instanced and plain meshes each their own twin of a material they share: a material
 * drawn by two kinds of mesh changes program at every change of kind, twice a frame and more.
 */
function partByKind(root: THREE.Object3D): void {
  const twins = new Map<THREE.Material, Map<string, THREE.Material>>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.Material)) return;
    const kind =
      object instanceof THREE.SkinnedMesh
        ? "skinned"
        : object instanceof THREE.InstancedMesh
          ? "instanced"
          : "plain";
    const own = object.material;
    const kinds = twins.get(own) ?? new Map<string, THREE.Material>();
    twins.set(own, kinds);
    if (!kinds.has(kind)) {
      const twin = kinds.size ? own.clone() : own;
      twin.onBeforeCompile = own.onBeforeCompile;
      twin.customProgramCacheKey = own.customProgramCacheKey;
      kinds.set(kind, twin);
    }
    object.material = kinds.get(kind);
  });
}

/** The spot of something that stands on the ground, turned as its seat is. */
function onGround(seat: { x: number; z: number; yaw: number }): Spot {
  return { at: [seat.x, heightAt(seat.x, seat.z), seat.z], turn: [0, seat.yaw, 0] };
}
