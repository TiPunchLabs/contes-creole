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
import { blendKeys, createMixedKey } from "@shared/garden/light";
import { createWash, skyMaterial, softRamp } from "@shared/garden/paint";
import { applyPose, type Pose } from "@shared/garden/puppet";
import type { Terrain } from "@shared/garden/terrain";
import { isPhone } from "@shared/gesture";
import { clamp, lerp } from "@shared/math";
import { createRng } from "@shared/random";
import { TEXTURES } from "@shared/quarter/set";
import { jointsOf } from "@shared/garden/trace";
import { softSprite } from "@shared/three/soft-sprite";
import { createStage } from "@shared/three/stage";
import { batchStill } from "./batch";
import {
  CLIP,
  fitLens,
  STAGING,
  textShift,
  type Lens,
  type PageStaging,
  type Vec3,
} from "../staging";
import { createCast, NAMES, type Actor, type Name } from "./cast";
import { DROPS } from "./fx";
import { KEYS } from "./keys";
import { createKit, lump, mesh, type P3 } from "./kit";
import { createFrame, groundOf, PAGES, play, resetFrame, type PlaceName, type Spot } from "./pages";
import { createCanal } from "./places/canal";
import { createCarbet } from "./places/carbet";
import { createDumanoir } from "./places/dumanoir";
import { createMarket } from "./places/market";
import { createPointe } from "./places/pointe";
import { createPortal, type Portal } from "./places/portal";
import { createSoufriere } from "./places/soufriere";
import type { Place } from "./places/types";
import { createLap } from "./lap";
import { createSachets, TALL } from "./sachets";
import { keepStanding } from "./settle";
import { createThreads } from "./threads";

/** Seconds the paper takes to lift when the tale opens. */
const LIFT = 0.5;
/** Seconds a page change lasts: the wash of the garden's tales; with reduced motion, a cross-fade. */
const WASH = { soak: 0.85, fade: 0.25 } as const;
/** Seconds the camera takes to slide when the reading text is hidden or shown. */
const CARD_SECONDS = 1.2;
/** The lens breathes by this much once settled (metres). */
const DRIFT = 0.012;
/** How late the chest, the free arms and the hems follow a movement (seconds). */
const FOLLOW = 0.16;
/** How far (m) a part may leave its resting shape: a turned lip, or a limb posed by bones or shader. */
const REACH = { rigid: 0.25, supple: 1.4 } as const;

const easeInOut = (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2;

/** Staging of each story page, in reading order. */
function stagingFor(story: Story): { id: string; staging: PageStaging }[] {
  return story.pages.map((page) => {
    const staging = STAGING[page.id];
    if (!staging || !PAGES[page.id]) {
      throw new Error(`marchande-vents: no staging for page "${page.id}"`);
    }
    return { id: page.id, staging };
  });
}

/** Said while the scene is prepared. */
const LOADING: Record<Lang, string> = {
  gcf: "Maché-la ka rivé…",
  fr: "Le marché se dessine…",
  en: "The market is taking shape…",
  es: "El mercado se está dibujando…",
};

/** What a QA script may ask of the mounted world (never used by the app). */
export interface Probe {
  /** Jumps to a page (index) at an instant of its action and freezes the clock. */
  seek(page: number, seconds: number): void;
  resume(): void;
  /** Where everybody's joints are at an instant of a page, without drawing it. */
  trace(page: number, seconds: number): Record<string, Record<string, number[]>>;
  readonly scene: THREE.Scene;
  info(): {
    page: number;
    clock: number;
    seconds: number;
    place: string;
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
    cast: string[];
    /** Head of each figure shown, in shares of the view. */
    heads: Record<string, { x: number; y: number }>;
  };
}

/** The twelve pages of the winds, from the market of Basse-Terre to Mila's gate. */
export default defineWorld({
  async mount(container, ctx) {
    const pages = stagingFor(ctx.story);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const stage = createStage(container, { maxPixelRatio: isPhone() ? 1 : coarse ? 1.5 : 2 });
    const { scene, camera, renderer } = stage;
    renderer.toneMapping = THREE.NoToneMapping;
    stage.canvas.setAttribute("aria-hidden", "true");
    camera.near = CLIP.near;
    camera.far = CLIP.far;
    const mist = document.createElement("div");
    mist.className = "vents-mist";
    const veil = document.createElement("div");
    veil.className = "vents-veil";
    const status = document.createElement("p");
    status.className = "vents-status";
    status.setAttribute("role", "status");
    status.lang = ctx.story.lang;
    status.textContent = LOADING[ctx.story.lang];
    container.append(mist, veil, status);
    let assets: Awaited<ReturnType<typeof loadGarden<"tree", (typeof TEXTURES)[number]>>> | null =
      null;
    let portal: Portal | null = null;
    let finish: ReturnType<typeof createFinish> | null = null;
    let threads: ReturnType<typeof createThreads> | null = null;
    let disposed = false;
    const release = (): void => {
      if (disposed) return;
      disposed = true;
      portal?.dispose();
      threads?.dispose();
      finish?.dispose();
      stage.dispose();
      assets?.dispose();
      mist.remove();
      veil.remove();
      status.remove();
    };
    try {
      assets = await loadGarden(
        "marchande-vents",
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
      const kit = createKit(wash, ramp, createRng(1105));
      const built: Record<Exclude<PlaceName, "portal">, Place> = {
        market: createMarket(kit),
        soufriere: createSoufriere(kit),
        carbet: createCarbet(kit),
        dumanoir: createDumanoir(kit),
        pointe: createPointe(kit),
        canal: createCanal(kit),
      };
      await breath();
      const court = createPortal(assets, wash, ramp, renderer.getPixelRatio(), createRng(1224));
      portal = court;
      await breath();
      const cast = await createCast(wash, ramp, cloth, createRng(31));
      await breath();
      const actors = NAMES.map((name) => [name, cast[name]] as const);
      const people = new THREE.Group();
      for (const [name, { figure }] of actors) {
        figure.g.name = name;
        figure.head.name = "head";
        people.add(figure.g);
      }

      // The lock the gust pulls loose from the child's puff.
      const lock = new THREE.Group();
      mesh(
        lock,
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [0, 0, 0],
              [0.035, -0.015, 0.012],
              [0.05, -0.06, 0.022],
              [0.035, -0.09, 0.028],
              [0.05, -0.11, 0.03],
            ].map((p) => new THREE.Vector3(...(p as P3))),
          ),
          24,
          0.0055,
          6,
        ),
        kit.paint("#241814"),
      );
      lock.position.set(0.055, 0.075, 0.075);
      cast.naila.figure.head.add(lock);
      const lap = createLap(cast.naila.figure);

      // Things the pages move from place to place.
      const things = new THREE.Group();
      const sachets = createSachets(kit);
      for (const s of sachets) {
        s.group.name = "sachet";
        things.add(s.group);
      }
      const orange = kit.paint("#e8962e", { map: kit.sheet("#ffd9a0", ["#c9691a", "#7a8a2a"]) });
      const stalk = kit.paint("#6f7a34");
      const pumpkins = [0, 1].map(() => {
        const g = new THREE.Group();
        const body = mesh(g, lump(0.13, createRng(5), 0.05, 3), orange);
        body.scale.y = 0.72;
        mesh(g, new THREE.CylinderGeometry(0.012, 0.022, 0.05, 8), stalk, [0, 0.11, 0]);
        things.add(g);
        return g;
      });
      const bead = new THREE.SphereGeometry(1, 16, 12);
      const water = new THREE.MeshBasicMaterial({
        color: "#cfefff",
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      });
      const glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
      const drops = Array.from({ length: DROPS }, () => {
        const drop = mesh(things, bead, water);
        mesh(drop, bead, glint, [-0.35, 0.4, 0.75]).scale.setScalar(0.26);
        drop.renderOrder = 7;
        return drop;
      });
      const wind = createThreads();
      threads = wind;
      things.add(wind.group);

      const sky = skyMaterial(assets.tex.sky);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 20), sky);
      dome.frustumCulled = false;
      dome.renderOrder = -1;

      const places = Object.values(built).map((p) => p.group);
      // Named as in the other garden tales, for qa/contacts.mjs.
      const set = new THREE.Group();
      set.name = "set";
      set.add(...places, court.group);
      people.name = "people";
      things.name = "props";
      scene.add(dome, set, people, things);
      const sheet = createFinish(
        renderer,
        scene,
        camera,
        grain,
        finishQuality(coarse, devicePixelRatio),
      );
      finish = sheet;

      const hemi = new THREE.HemisphereLight();
      const sun = new THREE.DirectionalLight();
      scene.add(hemi, sun, sun.target);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      sun.castShadow = true;
      sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.035;
      Object.assign(sun.shadow.camera, {
        left: -9,
        right: 9,
        top: 8,
        bottom: -8,
        near: 4,
        far: 62,
      });
      for (const root of [...places, court.group, people, things]) {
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
          // The roofs of the market would put the whole of it in the dark: light falls through them.
          const under = root === built.market.group && object.geometry.type === "BoxGeometry";
          object.castShadow = !under && radius > (root === people ? 0.1 : 0.06) && radius < 12;
        });
      }

      // Only after the shadow roles, which read each shape as it was built.
      for (const place of places) batchStill(place, kit.painted);
      for (const place of places) partByKind(place);
      boundFigures(people);

      // Contact shadows: a soft dark disc under each figure.
      const blot = new THREE.MeshBasicMaterial({
        map: (softSprite("#000000", 1, 1, false).material as THREE.SpriteMaterial).map,
        color: "#2a2430",
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const disc = new THREE.CircleGeometry(0.34, 24);
      const blobs = actors.map(([name]) => {
        const blob = mesh(scene, disc, blot, [0, 0, 0], [-Math.PI / 2, 0, 0]);
        blob.renderOrder = 1;
        blob.scale.setScalar(cast[name].dims.pivot / 0.7);
        return blob;
      });

      const state = createFrame();
      const earlier = createFrame();
      const key = createMixedKey();
      let target = ctx.page;
      let shown = ctx.page;
      const restOf = (i: number): number => {
        const page = PAGES[pages[i].id];
        return calm ? (page.rest ?? page.seconds) : 0;
      };
      let clock = restOf(shown);
      let beyond = 0;
      let frozen = false;
      let veilLevel = 1;
      let washLeft = 0;
      let washWay = 1;
      let cardShift = 1;
      let cardGoal = 1;
      // The mist is a layer of the page, outside the wash: it is eased, never cut.
      let mistGoal = 0;
      let mistShown = 0;
      const view = new THREE.Vector2();
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const look = new THREE.Vector3();
      const corner = new THREE.Vector3();

      const held = new THREE.Vector3();
      const wrist = new THREE.Vector3();
      const armOf = (by: Name, hand: "right" | "left") => {
        // Figures face +z: their left arm is the one on +x.
        const { arms } = cast[by].figure;
        return arms.find(({ sd }) => sd > 0 === (hand === "left")) ?? arms[0];
      };

      /** Where the neck of a bag sits when a hand holds it: between the fingers, clear of the arm. */
      const neckOf = (by: Name, hand: "right" | "left"): THREE.Vector3 => {
        const { hand: palm } = armOf(by, hand);
        palm.updateWorldMatrix(true, true);
        palm.getWorldPosition(wrist);
        palm.localToWorld(held.set(0, 0.05, 0));
        const away = Math.hypot(held.x - wrist.x, held.z - wrist.z) || 1;
        held.x += ((held.x - wrist.x) / away) * 0.035;
        held.z += ((held.z - wrist.z) / away) * 0.035;
        return held;
      };

      /** Puts a bag at its spot: free in the world, on its way to a hand, or held by its neck. */
      const put = (object: THREE.Object3D, spot: Spot): void => {
        object.visible = spot !== null;
        if (!spot) return;
        object.rotation.set(0, 0, spot.tip ?? 0);
        object.scale.setScalar(spot.size ?? 1);
        if (!("by" in spot)) {
          object.position.set(...spot.at);
          return;
        }
        object.position.copy(neckOf(spot.by, spot.hand));
        object.position.y -= TALL * 0.8;
        if (spot.from) object.position.lerp(a.set(...spot.from), 1 - (spot.k ?? 1));
      };

      /** Builds the whole scene for the shown page at its clock. */
      const compose = (time: number): void => {
        const { id, staging } = pages[shown];
        const page = PAGES[id];
        const f = resetFrame(state);
        resetFrame(earlier);
        f.beyond = earlier.beyond = beyond;
        play(page, clock, f);
        // The same picture a moment ago, for what follows late.
        earlier.beyond = Math.max(0, beyond - FOLLOW);
        play(page, Math.max(0, clock - Math.max(0, FOLLOW - beyond)), earlier);

        const inCourt = f.place === "portal";
        for (const [name, place] of Object.entries(built)) {
          place.group.visible = name === f.place;
          if (name === f.place) place.update(f.fx, clock, calm ? 0 : time);
        }
        court.group.visible = inCourt;
        dome.visible = !inCourt;

        blendKeys(KEYS[f.key], KEYS[f.key], 0, key);
        sky.uniforms.uTop.value.copy(key.top);
        sky.uniforms.uLow.value.copy(key.low);
        sky.uniforms.uCloud.value.copy(key.cloud);
        sky.uniforms.uCloudK.value = key.cloudK;
        wash.uAmbient.value.copy(key.ambient);
        wash.uAir.value.copy(key.air);
        wash.uAirK.value = key.airK;
        wash.uTime.value = calm ? 0 : time;
        wash.uWind.value = calm ? 0 : f.fx.wind;
        hemi.color.copy(key.hemiSky);
        hemi.groundColor.copy(key.hemiGround);
        hemi.intensity = key.hemi * Math.PI;
        sun.color.copy(key.sun);
        sun.intensity = key.sunK * Math.PI;
        const girl = f.cast.naila;
        sun.target.position.set(girl.x, 0, girl.z - 1);
        sun.position.copy(key.sunFrom).multiplyScalar(30).add(sun.target.position);

        actors.forEach(([name, actor], i) => {
          const p: Pose = f.cast[name];
          blobs[i].visible = p.visible;
          if (!p.visible) {
            actor.figure.g.visible = false;
            return;
          }
          const ground = groundOf(f.place, p.x, p.z);
          p.y = ground + (f.hop[name] ?? 0);
          const beat = calm ? 0 : time + i * 1.7;
          actor.point.right.visible = f.point[name] === "right";
          actor.point.left.visible = f.point[name] === "left";
          const was = calm || !earlier.cast[name].visible ? p : earlier.cast[name];
          const terrain: Terrain = {
            heightAt: (x, z, floor) => Math.max(0, groundOf(f.place, x, z) - floor),
          };
          let mix: ((seated: number) => void) | null = null;
          const seated = f.settling[name];
          if (seated !== undefined && seated < 1) {
            applyPose(actor.figure, actor.dims, { ...p, sit: null, lean: 0 }, beat, undefined, {
              ...was,
              sit: null,
              lean: 0,
            });
            mix = keepStanding(actor.figure);
          }
          applyPose(actor.figure, actor.dims, p, beat, terrain, was);
          mix?.(seated ?? 1);
          if (seated !== undefined && seated > 0) {
            // Sitting down and getting up, the blend of the two poses must not sink her feet.
            actor.figure.g.updateMatrixWorld(true);
            const joints = jointsOf(actor.figure);
            // The floor her feet are on: the paving while she sits on a step.
            const low = Math.min(joints.leftAnkle[1], joints.rightAnkle[1]) - p.y;
            actor.figure.g.position.y += Math.max(0, 0.033 - low);
          }
          if (name === "naila") lap(p.sit ? (seated ?? 1) : 0);
          applyMood(actor.face, p.mood, beat);
          actor.sing(f.voice[name] ?? 0);
          blobs[i].position.set(p.x, ground + 0.012, p.z);
        });

        lock.visible = f.fx.lock > 0;
        lock.scale.setScalar(f.fx.lock);
        lock.rotation.z = calm ? 0 : f.fx.lock * 0.18 * Math.sin(time * 2.3);
        f.sachets.forEach((s, i) => {
          put(sachets[i].group, s.spot);
          sachets[i].set(s.untie, s.puff, s.spot !== null && "by" in s.spot);
        });
        pumpkins.forEach((g, i) => {
          const at = f.pumpkins[i];
          g.visible = at !== null;
          if (at) g.position.set(...at);
        });
        drops.forEach((drop, i) => {
          const d = f.fx.drops[i];
          drop.visible = d !== undefined && d.r > 0.001;
          if (!d) return;
          drop.position.set(...(d.at as P3));
          drop.scale.set(d.r, d.r * 1.15, d.r);
          if (!d.to) return;
          // The tip of the index finger, the drop resting on it.
          const finger = cast[d.to.by].point[d.to.hand];
          finger.updateWorldMatrix(true, false);
          finger.localToWorld(b.set(0.012, 0.07, 0.002));
          b.y += d.r * 0.9;
          drop.position.lerp(b, d.to.k);
        });
        wind.set(f.threads, calm ? 0 : time);
        mistGoal = f.fx.mist;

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
        let fov = lerp(shot.from.fov, shot.to.fov, u);
        // Further steps of a longer move, one after the other.
        for (const step of (tall ? staging.thenTall : staging.thenWide) ?? []) {
          const v = calm ? 1 : easeInOut(clamp((clock - step.after) / step.seconds, 0, 1));
          camera.position.lerp(a.set(...step.to.pos), v);
          look.lerp(a.set(...step.to.look), v);
          fov = lerp(fov, step.to.fov, v);
        }
        camera.lookAt(look);
        // The pages that must hold their frame keep it: page 8 is the fixed beach.
        if (!calm && !frozen && id !== "p08") {
          camera.translateX(DRIFT * Math.sin(time * 0.37));
          camera.translateY(DRIFT * 0.6 * Math.sin(time * 0.29 + 1.3));
          camera.lookAt(look);
        }
        camera.fov = fitLens(fov, view.x / view.y, tall);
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
        if (inCourt) court.frame(camera, tall);
      };

      /** Says on the canvas which page is shown and whether its action is over, for QA scripts. */
      let published = "";
      const publish = (): void => {
        const { id } = pages[shown];
        const settled =
          veilLevel === 0 &&
          washLeft === 0 &&
          clock >= restOf(shown) &&
          (calm || clock >= PAGES[id].seconds);
        const now = `${id} ${settled}`;
        if (now === published) return;
        published = now;
        stage.canvas.dataset.page = id;
        stage.canvas.dataset.settled = String(settled);
      };

      const density = createDensity(
        () => renderer.getPixelRatio(),
        (ratio) => renderer.setPixelRatio(ratio),
      );

      // The story runs on the time that really passed: a slow machine draws fewer pictures of it,
      // it does not tell it slower.
      const frame = (time: number, _dt: number, elapsed: number): void => {
        density.tick(frozen || shown !== target || washLeft > 0, stage.fps);
        if (!frozen) {
          veilLevel = clamp(veilLevel - elapsed / LIFT, 0, 1);
          if (shown !== target) {
            sheet.hold();
            washWay = target > shown ? 1 : -1;
            washLeft = 1;
            shown = target;
            clock = restOf(shown);
            beyond = 0;
          } else {
            washLeft = Math.max(0, washLeft - elapsed / (calm ? WASH.fade : WASH.soak));
            const { seconds } = PAGES[pages[shown].id];
            // What the clock cannot take, past the end of the action, goes to the wait beyond it.
            const next = calm ? clock : clock + elapsed;
            if (!calm) beyond += Math.max(0, next - Math.max(clock, seconds));
            if (!calm) clock = Math.min(next, seconds);
          }
          const step = elapsed / CARD_SECONDS;
          cardShift = calm
            ? cardGoal
            : clamp(cardShift + Math.sign(cardGoal - cardShift) * step, 0, 1);
          if (Math.abs(cardGoal - cardShift) < step) cardShift = cardGoal;
          const lively = PAGES[pages[shown].id].lively === true;
          stage.rest(!lively && washLeft === 0 && beyond > 0 && cardShift === cardGoal);
        }
        veil.style.opacity = String(veilLevel);
        compose(time);
        const step = frozen || calm ? 1 : elapsed * 1.2;
        mistShown += clamp(mistGoal - mistShown, -step, step);
        mist.style.opacity = mistShown.toFixed(3);
        publish();
      };

      compose(0);
      await sheet.warm(Object.values(assets.tex));
      status.remove();
      renderer.info.autoReset = false;
      let tick = 0;
      stage.start(frame, () => {
        renderer.info.reset();
        renderer.shadowMap.needsUpdate = frozen || tick++ % (coarse ? 4 : 2) === 0;
        sheet.render(washLeft, washWay, calm);
      });

      const probe: Probe = {
        scene,
        seek(page, seconds) {
          target = shown = clamp(Math.round(page), 0, pages.length - 1);
          clock = clamp(seconds, 0, PAGES[pages[shown].id].seconds);
          beyond = Math.max(0, seconds - clock);
          frozen = true;
          cardShift = cardGoal;
          veilLevel = 0;
          washLeft = 0;
        },
        resume() {
          frozen = false;
        },
        trace(page, seconds) {
          target = shown = page;
          clock = clamp(seconds, 0, PAGES[pages[shown].id].seconds);
          beyond = Math.max(0, seconds - clock);
          frozen = true;
          compose(clock);
          const out: ReturnType<Probe["trace"]> = {};
          for (const [name, { figure }] of actors) {
            if (state.cast[name].visible) out[name] = jointsOf(figure);
          }
          return out;
        },
        info() {
          const heads: Record<string, { x: number; y: number }> = {};
          const visible = NAMES.filter((name: Name) => state.cast[name].visible);
          for (const name of visible) {
            const actor: Actor = cast[name];
            actor.figure.head.getWorldPosition(corner).project(camera);
            heads[name] = { x: (corner.x + 1) / 2, y: (1 - corner.y) / 2 };
          }
          return {
            page: shown,
            clock,
            seconds: PAGES[pages[shown].id].seconds,
            place: state.place,
            calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            geometries: renderer.info.memory.geometries,
            textures: renderer.info.memory.textures,
            cast: visible,
            heads,
          };
        },
      };

      return {
        setPage(index) {
          target = clamp(index, 0, pages.length - 1);
        },
        setStory(story) {
          status.lang = story.lang;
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
 * Lets the parts of the figures be left out when they are out of sight, of the lens or of the sun:
 * each sphere is widened by what a pose may move past the shape it was built in.
 */
function boundFigures(people: THREE.Object3D): void {
  const widened = new Set<THREE.BufferGeometry>();
  people.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.frustumCulled = true;
    const posed = object instanceof THREE.SkinnedMesh || object instanceof THREE.InstancedMesh;
    const reach = posed || object.customDepthMaterial ? REACH.supple : REACH.rigid;
    if (!posed && widened.has(object.geometry)) return;
    object.geometry.computeBoundingSphere();
    const sphere = object.geometry.boundingSphere!.clone();
    sphere.radius += reach;
    if (!posed) {
      object.geometry.boundingSphere = sphere;
      widened.add(object.geometry);
      return;
    }
    // These two carry a sphere of their own, which the frustum reads in place of the geometry's.
    if (object instanceof THREE.InstancedMesh) object.computeBoundingSphere();
    const own = object instanceof THREE.InstancedMesh ? object.boundingSphere! : sphere;
    if (object instanceof THREE.InstancedMesh) own.radius += reach;
    (object as THREE.SkinnedMesh).boundingSphere = own;
  });
}

/**
 * Gives batched, skinned, instanced and plain meshes each their own twin of a material they share: a material
 * drawn by two kinds of mesh changes program at every change of kind.
 */
function partByKind(root: THREE.Object3D): void {
  const twins = new Map<THREE.Material, Map<string, THREE.Material>>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.Material)) return;
    const kind =
      object instanceof THREE.BatchedMesh
        ? "batched"
        : object instanceof THREE.SkinnedMesh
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
