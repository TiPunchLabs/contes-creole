import "./fonts";
import "./overlay/overlay.css";
import * as THREE from "three";
import type { BubbleSegment, MountTree, TreeContext, TreeHandle } from "@app/contract";
import { bindSwipe, isPhone } from "@shared/gesture";
import { clamp, lerp, smoothstep } from "@shared/math";
import { createRng } from "@shared/random";
import { createStage, fitFov, type Stage } from "@shared/three/stage";
import { CLASSES_PAGE, RETURN_HASH, askedSlot, isInvitation, treeSlots } from "./invitation";
import { detectLite, readLiteEnv, scaleCount } from "./lite";
import { createTreeOverlay, type TellerBox } from "./overlay/overlay";
import { isShelfEvent, type ShelfAction } from "./overlay/shelf";
import { RANDOM_TALE_ACTION, RANDOM_TALE_NONE, eligibleTales, pickRandomTale } from "./random-tale";
import {
  cardT,
  climbStops,
  konteurSpot,
  lensShift,
  openingStage,
  ringCam,
  ringStop,
  shiftLens,
  treeCam,
} from "./scene/camera";
import { createCards, type CardView } from "./scene/cards";
import { createLapen } from "./scene/critters/lapen";
import type { CritterView, Surroundings } from "./scene/critters/parts";
import {
  TREE_OBSTACLE,
  createCritterStates,
  poke,
  stepCritters,
  type CritterName,
} from "./scene/critters/wander";
import { createZanba } from "./scene/critters/zanba";
import { FLORA_OBSTACLES } from "./scene/flora";
import { KONTEUR_OBSTACLES, createKonteur } from "./scene/konteur";
import { createLandscape } from "./scene/landscape";
import { EXPOSURE, FOG } from "./scene/palette";
import { createSky } from "./scene/sky";
import { createLightTree } from "./scene/tree";

type Speaker = "teller" | CritterName;

/** Kréyòl lines, then the French one; the line break stays at the end of the Kréyòl segment. */
const SAY: Record<Speaker, BubbleSegment[]> = {
  teller: [
    {
      lang: "gcf",
      text: "« Yé krik ! …… Yé mistikrik ! »\nChwazi on liv adan pyébwa a kont-la.\n",
    },
    { lang: "fr", text: "Choisis un livre dans l'arbre des contes." },
  ],
  lapen: [
    { lang: "gcf", text: "Mwen sé Konpè Lapen ! Piti, mé malen…\n" },
    { lang: "fr", text: "Je suis Compère Lapin : petit, mais malin !" },
  ],
  zanba: [
    { lang: "gcf", text: "Mwen sé Konpè Zanba ! Gwo, fò… é toujou fen !\n" },
    { lang: "fr", text: "Je suis Compère Zamba : gros, fort… et toujours affamé !" },
  ],
};
const DIVE_SECONDS = 1.7;
const TAP_DISTANCE = 8;
const TAP_MS = 600;
const BUBBLE_HOLD_MS = 4500;
/** Reach of the Konteur's lantern and fill light on the lawn, in metres. */
const LAMP_REACH = 4.2;
/** Pace of the decor's clock under reduced motion: leaves and lights barely drift. */
const CALM_PACE = 0.08;
/** Share of the screen's width a finger travels to turn the tree by one landmark. */
const DRAG_SPAN = 0.75;
/** How fast the camera closes on its target (per second): at rest, and under a finger. */
const EASE = 4.5;
const EASE_DRAG = 18;
/** Seconds the quiet show takes to turn once around the tree. */
const AMBIENT_TURN_SECONDS = 80;
/** Seconds the camera takes to pass from the quiet show to the visitor's view, or back. */
const BLEND_SECONDS = 0.9;
const CLIMB_KEYS_UP = ["ArrowUp", "ArrowLeft"];
const CLIMB_KEYS_DOWN = ["ArrowDown", "ArrowRight", " "];

type Pick =
  | { type: "teller" }
  | { type: "card"; index: number }
  | { type: "critter"; name: CritterName }
  | null;

/**
 * Mounts the Pyébwa a Konesans universe (v14): climb, hover, pick a card or the shelf, dive into a
 * book, or follow the invitation to classes from its slot at the top to the classes page.
 */
export const mountTree: MountTree = (container, ctx) => {
  const lite = detectLite(readLiteEnv());
  const stage = createStage(container, { exposure: EXPOSURE, maxPixelRatio: lite ? 1 : 1.5 });
  try {
    return buildTree(container, ctx, stage, lite);
  } catch (err) {
    stage.dispose();
    throw err;
  }
};

/** Builds scene, overlay and input on an existing stage; the caller disposes the stage on failure. */
function buildTree(
  container: HTMLElement,
  ctx: TreeContext,
  stage: Stage,
  lite: boolean,
): TreeHandle {
  const { scene, camera } = stage;
  const slots = treeSlots(ctx.books);
  const count = (n: number): number => scaleCount(n, lite);
  scene.fog = new THREE.FogExp2(FOG.color, FOG.density);
  scene.background = null;
  const rng = createRng(11);
  const landscape = createLandscape(rng, count);
  const tree = createLightTree(rng, { lite, count });
  const sky = createSky(rng, count);
  const konteur = createKonteur();
  const cards = createCards(slots, tree.tips);
  const critterRng = createRng(17);
  const aspect = container.clientWidth / (container.clientHeight || 1);
  const critters = createCritterStates(aspect < 1, konteurSpot(aspect));
  // Plants hide more than their trunk: their leaves count for the view, not only for the walk.
  const lawn = openingStage(
    () => camera.aspect,
    FLORA_OBSTACLES.map(([x, z, r]) => [x, z, r + 0.9] as const),
    () => stage.canvas.clientHeight,
  );
  /** On the stage and out of the Konteur's lamplight, which would bleach them. */
  const onStage = (x: number, z: number, r: number): boolean =>
    lawn(x, z, r) &&
    Math.hypot(x - konteur.group.position.x, z - konteur.group.position.z) > LAMP_REACH + r;
  const views: Record<CritterName, CritterView> = { lapen: createLapen(), zanba: createZanba() };
  const obstacles = [TREE_OBSTACLE, ...KONTEUR_OBSTACLES, ...FLORA_OBSTACLES];
  scene.add(
    landscape.group,
    tree.group,
    sky.group,
    konteur.group,
    cards.group,
    views.lapen.group,
    views.zanba.group,
  );
  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let calm = motion?.matches ?? false;
  /** Clock of the decor (wind, fireflies, sparkles, swinging cards): near still when calm. */
  let decor = 0;
  /** What each critter sees around it: the camera, the Konteur and the other one. */
  const around: Record<CritterName, Surroundings> = {
    lapen: {
      camera: camera.position,
      teller: konteur.group.position,
      other: views.zanba.group.position,
      calm,
    },
    zanba: {
      camera: camera.position,
      teller: konteur.group.position,
      other: views.lapen.group.position,
      calm,
    },
  };

  /**
   * On a smartphone the climb is a ring walked sideways (see `ringCam`): `t` and `target` then count
   * landmarks, without bounds; elsewhere they are the climb's progress, from 0 to 1.
   */
  const phone = isPhone();
  const stops = climbStops(slots.length);
  /** Where the card of slot `index` rests, in the unit of `t`. */
  const restAt = (index: number): number =>
    phone ? ringStop(index + 1, target, stops.length) : cardT(index, slots.length);
  let t = 0;
  let target = 0;
  /**
   * The quiet show: the opening view turns slowly about the trunk on its own (`turn`, in radians),
   * so the whole tree stays in the frame; nothing takes any input.
   */
  let ambient = ctx.ambient ?? false;
  let turn = 0;
  /** The pose the camera leaves when the show starts or ends, and how far it has left it. */
  const left = { angle: 0, radius: 0, y: 0, look: 0, shift: 0 };
  let blend = 1;
  let lastShift = 0;
  container.toggleAttribute("data-ambient", ambient);
  /** The landmark a sideways touch under way started from. */
  let dragFrom: number | null = null;
  // Back from the classes page: open on the invitation, then drop the hash so a reload starts low.
  if (location.hash === RETURN_HASH) {
    t = target = restAt(slots.length - 1);
    history.replaceState(null, "", location.pathname + location.search);
  }
  // A link from the site pages names its tale: open resting on that card.
  const asked = askedSlot(slots, location.search);
  if (asked >= 0) t = target = restAt(asked);
  let hover: number | null = null;
  let near = -1;
  /** Whose bubble is shown, and whose the pointer or the focus asked for. */
  let speaker: Speaker | null = null;
  let chosen: Speaker | null = null;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let held = false;
  let cardFocused = false;
  let tellerFocused = false;
  let tellerHovered = false;
  let active = true;
  let diving: { index: number; progress: number; resolve: (() => void) | null } | null = null;
  let down: { y: number; t: number; moved: number } | null = null;
  const pointer = { x: 0, y: 0 };
  const cam = new THREE.Vector3();
  const look = new THREE.Vector3();
  const dest = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  const feet = new THREE.Vector3();
  const head = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickable = [...cards.planes, konteur.plane, views.lapen.group, views.zanba.group];

  const climb = (dy: number): void => {
    target = phone ? target + dy * 0.0016 : clamp(target + dy * 0.00055, 0, 1);
  };
  /** A sideways finger turns the tree with it: the scene follows the finger. */
  const turnBy = (dx: number): void => {
    dragFrom ??= Math.round(target);
    target = dragFrom + clamp(dx / (container.clientWidth * DRAG_SPAN), -1, 1);
  };
  /** A swipe rests on the next landmark the way the finger went: one per gesture, without end. */
  const stride = (direction: 1 | -1): void => {
    target = (dragFrom ?? Math.round(target)) - direction;
    dragFrom = null;
    overlay.dismissHint();
  };
  /** A sideways touch that ends without a swipe gives the tree back to where it was. */
  const settle = (): void => {
    if (dragFrom !== null) target = dragFrom;
    dragFrom = null;
  };
  /** Leaves a quiet tree (no hovered card, no bubble) for the classes page. */
  const invite = (): void => {
    hover = null;
    setSpeaker(null);
    location.assign(CLASSES_PAGE);
  };
  const tales = eligibleTales(slots);
  /**
   * The storyteller's random tale: one of the eligible tales, opened like its own book (the
   * shell's dive straight to page 1). With none, he says so instead of navigating: his bubble
   * follows the hover or the focus like the hint, and a tap (no hover) holds it for 4.5 s.
   */
  const openRandom = (tapped = false): void => {
    if (!active || diving) return;
    const tale = pickRandomTale(slots, Math.random);
    if (!tale) {
      overlay.announce(RANDOM_TALE_NONE);
      setSpeaker("teller", tapped);
      return;
    }
    hover = null;
    ctx.onEnter(tale.id);
  };
  /** His lines, then what a click on him does (or that no tale can be opened). */
  const tellerLines: BubbleSegment[] = [
    ...SAY.teller,
    { lang: "fr", text: `\n${tales.length ? RANDOM_TALE_ACTION : RANDOM_TALE_NONE}` },
  ];
  /** Opens a slot: dives into its book, or goes to the classes page (the invitation never dives). */
  const enter = (index: number): void => {
    const slot = slots[index];
    if (!slot) return;
    if (isInvitation(slot)) invite();
    else ctx.onEnter(slot.id);
  };
  const onShelf = (index: number, action: ShelfAction): void => {
    if (!active || diving) return;
    if (action === "enter") enter(index);
    else target = restAt(index);
  };
  const overlay = createTreeOverlay(container, slots, {
    swipe: phone,
    onEnter: ctx.onEnter,
    onShelf,
    onCardFocus: (focused) => {
      cardFocused = focused;
    },
    onTeller: () => openRandom(),
    onTellerFocus: (focused) => {
      tellerFocused = focused;
      // A pointer still resting on him keeps his bubble when the focus moves on.
      setSpeaker(focused || tellerHovered ? "teller" : null);
    },
  });
  overlay.setTeller(tales.length ? RANDOM_TALE_ACTION : RANDOM_TALE_NONE, tales.length > 0);

  /** Screen anchor of a speaker's bubble. */
  const anchorOf = (who: Speaker) => () => {
    if (who === "teller") return stage.project(konteur.anchor(anchor));
    const view = views[who];
    anchor.copy(view.group.position);
    anchor.y += view.top;
    return stage.project(anchor);
  };
  /** Shows the bubble of `who`, or hides it; the storyteller's ends with his random-tale hint. */
  const showSpeaker = (who: Speaker | null): void => {
    if (who === speaker) return;
    speaker = who;
    if (!who) ctx.bubble.hide();
    else if (who === "teller") ctx.bubble.show(tellerLines, anchorOf(who));
    else ctx.bubble.show(SAY[who], anchorOf(who));
  };
  /** Asks for the bubble of `who` (and pokes a critter), or for none; `hold` keeps it for 4.5 s. */
  const setSpeaker = (who: Speaker | null, hold = false): void => {
    clearTimeout(holdTimer);
    held = hold;
    if (hold) {
      holdTimer = setTimeout(() => {
        held = false;
        setSpeaker(null);
      }, BUBBLE_HOLD_MS);
    }
    if (who && who !== "teller" && who !== chosen) {
      const state = critters.find((c) => c.name === who);
      if (state) poke(state);
    }
    chosen = who;
    showSpeaker(who);
  };
  const pick = (): Pick => {
    ndc.set(pointer.x, pointer.y);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickable, true)[0]?.object;
    if (!hit) return null;
    if (hit === konteur.plane) return { type: "teller" };
    for (let o: THREE.Object3D | null = hit; o; o = o.parent) {
      const who = o.userData.who as CritterName | undefined;
      if (who) return { type: "critter", name: who };
    }
    const index = cards.planes.indexOf(hit as THREE.Mesh);
    return index >= 0 ? { type: "card", index } : null;
  };
  const speakerOf = (p: Pick): Speaker | null =>
    p?.type === "teller" ? "teller" : p?.type === "critter" ? p.name : null;

  /** Follows a change of the reduced-motion preference while the tree is open. */
  const onMotion = (e: MediaQueryListEvent): void => {
    calm = e.matches;
    around.lapen.calm = around.zanba.calm = calm;
  };

  /** Whether an input event comes from the HUD's own controls (buttons, links, shelf). */
  const fromControl = (e: Event): boolean =>
    e.target instanceof Element && e.target.closest("button, a, .tree-shelf") !== null;

  const onWheel = (e: WheelEvent): void => {
    if (ambient || isShelfEvent(e.target)) return;
    e.preventDefault();
    if (active && !diving) climb(e.deltaY);
  };
  const onPointerDown = (e: PointerEvent): void => {
    down = ambient || fromControl(e) ? null : { y: e.clientY, t: performance.now(), moved: 0 };
  };
  const onPointerMove = (e: PointerEvent): void => {
    if (ambient) return;
    Object.assign(pointer, stage.pointer(e));
    if (!active || diving) return;
    if (phone && e.pointerType !== "mouse") return;
    if (down && e.pointerType !== "mouse") {
      const dy = down.y - e.clientY;
      down.y = e.clientY;
      down.moved += Math.abs(dy);
      climb(dy * 2.2);
      return;
    }
    if (e.pointerType !== "mouse") return;
    const p = pick();
    hover = p?.type === "card" ? p.index : null;
    tellerHovered = p?.type === "teller";
    container.style.cursor = p ? "pointer" : "default";
    const who = speakerOf(p);
    if (who) setSpeaker(who);
    else if (!held && !tellerFocused) setSpeaker(null);
  };
  const onPointerUp = (e: PointerEvent): void => {
    const d = down;
    down = null;
    if (!d || !active || diving) return;
    if (phone && e.pointerType !== "mouse") return;
    if (d.moved > TAP_DISTANCE || performance.now() - d.t > TAP_MS) return;
    tap(e);
  };
  /** A press on the scene: opens a card, asks the storyteller for a tale, or makes a critter speak. */
  const tap = (e: PointerEvent): void => {
    Object.assign(pointer, stage.pointer(e));
    const p = pick();
    if (p?.type === "card") enter(p.index);
    else if (p?.type === "teller") openRandom(e.pointerType !== "mouse");
    else if (p && e.pointerType !== "mouse") setSpeaker(speakerOf(p), true);
    else if (!p && e.pointerType !== "mouse") setSpeaker(null);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (!active || diving || ambient) return;
    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target instanceof Element &&
      e.target.closest("button, a")
    )
      return;
    if (CLIMB_KEYS_DOWN.includes(e.key)) {
      e.preventDefault();
      climb(140);
    } else if (CLIMB_KEYS_UP.includes(e.key)) {
      e.preventDefault();
      climb(-140);
    } else if (e.key === "Enter" && near >= 0) {
      enter(near);
    }
  };

  /** The storyteller's box on screen, or null when he is out of view. */
  const tellerOnStage = (): TellerBox | null => {
    const foot = stage.project(feet.copy(konteur.group.position));
    const top = stage.project(head.copy(konteur.group.position).setY(head.y + 1.75));
    const h = container.clientHeight;
    const w = container.clientWidth;
    if (!foot.visible || !top.visible || top.y > h || foot.y < 0 || foot.x < 0 || foot.x > w)
      return null;
    return { x: foot.x, top: top.y, bottom: Math.min(foot.y, h) };
  };

  /** Whether a projected x keeps the card and its label clear of the screen edges. */
  const onScreen = (x: number): boolean =>
    x > container.clientWidth * 0.12 && x < container.clientWidth * 0.88;

  const frame = (time: number, dt: number): void => {
    decor += dt * (calm ? CALM_PACE : 1);
    const parallax = calm ? 0.2 : 1;
    t += (target - t) * (1 - Math.exp(-dt * (dragFrom === null ? EASE : EASE_DRAG)));
    const high = stage.canvas.clientHeight;
    /** The climb value the cards and the HUD read. */
    let at = t;
    let shift: number;
    if (ambient) {
      turn += (dt * Math.PI * 2) / AMBIENT_TURN_SECONDS;
      treeCam(0, camera.aspect, cam, look, high);
      shift = lensShift(0, camera.aspect, high);
      at = 0;
      const angle = Math.atan2(cam.z, cam.x) + turn;
      const radius = Math.hypot(cam.x, cam.z);
      cam.set(Math.cos(angle) * radius, cam.y, Math.sin(angle) * radius);
    } else if (phone) ({ shift, t: at } = ringCam(t, stops, camera.aspect, cam, look, high));
    else {
      treeCam(t, camera.aspect, cam, look, high);
      shift = lensShift(t, camera.aspect, high);
    }
    if (blend < 1) {
      // Around the trunk, never through it: the two poses are blended as angle, radius and height.
      blend = Math.min(1, blend + dt / BLEND_SECONDS);
      const k = smoothstep(blend);
      const angle = Math.atan2(cam.z, cam.x);
      const delta = Math.atan2(Math.sin(angle - left.angle), Math.cos(angle - left.angle));
      const a = left.angle + delta * k;
      const r = lerp(left.radius, Math.hypot(cam.x, cam.z), k);
      cam.set(Math.cos(a) * r, lerp(left.y, cam.y, k), Math.sin(a) * r);
      look.y = lerp(left.look, look.y, k);
      shift = lerp(left.shift, shift, k);
    }
    lastShift = shift;
    konteur.place(camera.aspect);
    const fov = fitFov(50, camera.aspect);
    if (diving) {
      diving.progress = Math.min(1, diving.progress + dt / DIVE_SECONDS);
      const d = smoothstep(diving.progress);
      const card = cards.position(diving.index);
      dest.copy(cam).sub(card).normalize().multiplyScalar(-0.6).add(card);
      cam.lerp(dest, d);
      look.lerp(card, d);
      camera.fov = lerp(fov, 95, d);
      camera.updateProjectionMatrix();
      shift *= 1 - d;
    } else if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // After any change of the projection (a resize included), which resets it.
    shiftLens(camera, shift);
    camera.position.copy(cam);
    camera.position.x += pointer.x * 0.5 * parallax;
    camera.position.y += pointer.y * 0.3 * parallax;
    camera.lookAt(look);
    // Projections below use this frame's camera, not the last render's (stale right after resume).
    camera.updateMatrixWorld();
    landscape.update(decor);
    sky.update(decor, camera.position);
    tree.update(decor, !calm && (hover !== null || near >= 0));
    konteur.update(decor, camera.position, (tellerHovered || tellerFocused) && !diving);
    stepCritters(critters, dt, camera.position, obstacles, critterRng, onStage, calm);
    for (const c of critters) views[c.name].pose(c, time, around[c.name]);
    // A focused card answers like a hovered one: it grows and its halo brightens.
    const lit = hover ?? (cardFocused && near >= 0 ? near : null);
    const cardViews = cards.update(decor, at, lit, camera.position, stage.project);
    let best: CardView | null = null;
    for (const v of cardViews)
      if (v.visible && onScreen(v.x) && v.near > 0.35 && (!best || v.near > best.near)) best = v;
    near = best ? best.index : -1;
    const book = best ? slots[best.index] : undefined;
    const teller = tellerOnStage();
    // During the dive the entry points stay as they were, so the shell can hand the focus back to
    // the one that opened the tale on return.
    if (!diving)
      overlay.update(
        clamp(Math.abs(at), 0, 1),
        best && book
          ? {
              index: best.index,
              x: best.x,
              y: best.y,
              cy: best.cy,
              opacity: Math.min(1, (best.near - 0.35) * 3),
              book,
            }
          : null,
        near,
        teller,
      );
    if (diving && diving.progress >= 1 && diving.resolve) {
      diving.resolve();
      diving.resolve = null;
    }
  };

  container.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("pointerdown", onPointerDown);
  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKey);
  motion?.addEventListener("change", onMotion);
  const unbindSwipe = phone
    ? bindSwipe(container, {
        ignore: (target) =>
          !active ||
          diving !== null ||
          (target instanceof Element && target.closest("button, a, .tree-shelf") !== null),
        onSwipe: stride,
        onTap: tap,
        onDrag: turnBy,
        onDrop: settle,
      })
    : null;
  stage.start(frame);

  return {
    dive(bookId) {
      const index = Math.max(
        0,
        slots.findIndex((b) => b.id === bookId),
      );
      hover = null;
      return new Promise<void>((resolve) => {
        diving = { index, progress: 0, resolve };
        setSpeaker(null);
      });
    },
    pause() {
      active = false;
      setSpeaker(null);
      clearTimeout(holdTimer);
      stage.stop();
    },
    resume(fromBookId) {
      const index = fromBookId ? slots.findIndex((b) => b.id === fromBookId) : -1;
      if (index >= 0) t = target = restAt(index);
      dragFrom = null;
      diving = null;
      hover = null;
      tellerHovered = false;
      near = -1;
      active = true;
      stage.start(frame);
    },
    setAmbient(on) {
      if (on === ambient) return;
      left.angle = Math.atan2(cam.z, cam.x);
      left.radius = Math.hypot(cam.x, cam.z);
      left.y = cam.y;
      left.look = look.y;
      left.shift = lastShift;
      blend = 0;
      ambient = on;
      container.toggleAttribute("data-ambient", on);
      hover = null;
      tellerHovered = false;
      down = null;
      pointer.x = pointer.y = 0;
      container.style.cursor = "default";
      setSpeaker(null);
      // The show starts from the opening view; the visitor's view too, as on a fresh tree.
      turn = 0;
      if (!on) t = target = 0;
    },
    dispose() {
      setSpeaker(null);
      clearTimeout(holdTimer);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onPointerDown);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKey);
      motion?.removeEventListener("change", onMotion);
      unbindSwipe?.();
      overlay.dispose();
      stage.dispose();
    },
  };
}
