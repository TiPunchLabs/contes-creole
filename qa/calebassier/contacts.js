// QA only: finds what a person of a garden tale passes through. A person is the segments inside their
// body (limbs, spine, spokes of the trunk and of the head); a segment that crosses the surface of
// somebody else, of an object, of a branch or of the set is a contact.
import * as THREE from "three";

const CELL = 0.5;
const HEAD = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
  [0, 1, 0],
  [0.6, 0.7, 0],
  [-0.6, 0.7, 0],
  [0, 0.7, 0.6],
  [0, 0.7, -0.6],
];
/** Half a thigh and half a hand, against the length of the thigh. */
const OWN = 0.27;
const at = (a) => new THREE.Vector3(...a);
const mix = (a, b, k) => a.clone().lerp(b, k);

/** Segments inside one person: [part, from, to]. */
function segments(j) {
  const v = Object.fromEntries(Object.entries(j).map(([k, a]) => [k, at(a)]));
  const hips = mix(v.leftHip, v.rightHip, 0.5);
  const neck = mix(v.leftShoulder, v.rightShoulder, 0.5);
  const tall = neck.distanceTo(hips);
  const out = [["trunk", hips, mix(neck, v.head, 0.9)]];
  for (const side of ["left", "right"]) {
    out.push([`${side} arm`, v[`${side}Shoulder`], v[`${side}Elbow`]]);
    // A hand touches what it holds: the forearm stops short of it.
    out.push([`${side} arm`, v[`${side}Elbow`], mix(v[`${side}Elbow`], v[`${side}Hand`], 0.72)]);
    out.push([`${side} leg`, v[`${side}Hip`], v[`${side}Knee`]]);
    out.push([`${side} leg`, v[`${side}Knee`], mix(v[`${side}Knee`], v[`${side}Ankle`], 0.8)]);
  }
  // Spokes as wide as the body itself: chest, waist, hips, and the knees in their skirt or trousers.
  for (const [k, wide] of [
    [-0.55, 0.26],
    [0.1, 0.3],
    [0.55, 0.27],
    [0.9, 0.24],
  ]) {
    // Astride a seat there is nothing between the knees; each leg has its own segments.
    if (k < 0 && v.leftKnee.distanceTo(v.rightKnee) > tall * 0.8) continue;
    for (let i = 0; i < 8; i++) {
      const from =
        k < 0 ? hips.clone().lerp(mix(v.leftKnee, v.rightKnee, 0.5), -k * 1.6) : mix(hips, neck, k);
      const a = (i * Math.PI) / 4;
      const r = tall * wide;
      out.push([
        "trunk",
        from,
        from.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)),
      ]);
    }
  }
  // The skull and the hair on it.
  const r = tall * 0.24;
  for (const [x, y, z] of HEAD)
    out.push(["head", v.head, v.head.clone().add(new THREE.Vector3(x, y, z).multiplyScalar(r))]);
  return out;
}

/** Shortest distance between two segments, sampled: a limb is short. */
function gap(a, b, c, d) {
  const line = new THREE.Line3(c, d);
  let least = Infinity;
  for (let i = 0; i <= 8; i++) {
    const p = mix(a, b, i / 8);
    least = Math.min(least, p.distanceTo(line.closestPointToPoint(p, true, new THREE.Vector3())));
  }
  return least;
}

/** What a person's own hands and forearms sink into: a thigh or a shin, thicker than they are apart. */
function* ownContacts(j) {
  const v = Object.fromEntries(Object.entries(j).map(([k, a]) => [k, at(a)]));
  const thigh = v.leftHip.distanceTo(v.leftKnee);
  for (const side of ["left", "right"]) {
    const [elbow, wrist] = [v[`${side}Elbow`], v[`${side}Hand`]];
    // The hand goes on from the wrist, about a third of a forearm.
    const palm = mix(elbow, wrist, 1.2);
    for (const leg of ["left", "right"]) {
      const [hip, knee, ankle] = ["Hip", "Knee", "Ankle"].map((k) => v[leg + k]);
      if (gap(elbow, palm, hip, knee) < thigh * OWN) yield `${side} hand > own ${leg} thigh`;
      if (gap(elbow, palm, knee, ankle) < thigh * OWN * 0.85)
        yield `${side} hand > own ${leg} shin`;
    }
  }
}

/** The triangles of the set, in cells of the plan, so that a segment only meets those near it. */
function gridOf(root, met) {
  const cells = new Map();
  const [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3());
  const m = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.name === "ground") return;
    for (let up = o; up; up = up.parent) if (!up.visible || up.userData.moves) return;
    const g = o.geometry;
    const p = g.attributes.position;
    if (!p) return;
    for (
      let i = 0;
      i < (o.isInstancedMesh ? o.count : o.isBatchedMesh ? o.instanceCount : 1);
      i++
    ) {
      m.copy(o.matrixWorld);
      if (o.isInstancedMesh || o.isBatchedMesh) {
        const own = new THREE.Matrix4();
        o.getMatrixAt(i, own);
        m.multiply(own);
      }
      // A batch holds its geometries end to end: each instance reads its own stretch.
      const range = o.isBatchedMesh ? o.getGeometryRangeAt(o.getGeometryIdAt(i)) : null;
      const first = range ? range.start : 0;
      const n = range ? range.count : g.index ? g.index.count : p.count;
      for (let t = first; t < first + n; t += 3) {
        [a, b, c].forEach((v, k) =>
          v.fromBufferAttribute(p, g.index ? g.index.getX(t + k) : t + k).applyMatrix4(m),
        );
        const low = Math.min(a.y, b.y, c.y);
        const [x0, x1] = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x)];
        const [z0, z1] = [Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)];
        if (low > met.max.y || x1 < met.min.x || x0 > met.max.x) continue;
        if (z1 < met.min.z || z0 > met.max.z || x1 - x0 > 30) continue;
        const tri = [
          a.clone(),
          b.clone(),
          c.clone(),
          `${o.parent?.name || ""}/${o.name || o.material.name || o.id}`,
        ];
        for (let x = Math.floor(x0 / CELL); x <= x1 / CELL; x++)
          for (let z = Math.floor(z0 / CELL); z <= z1 / CELL; z++) {
            const key = x * 1000 + z;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(tri);
          }
      }
    }
  });
  return cells;
}

const ray = new THREE.Ray();
const hit = new THREE.Vector3();
/** Whether a segment crosses a triangle of the set; its name, or null. */
function crosses(cells, from, to) {
  const long = from.distanceTo(to);
  ray.set(from, to.clone().sub(from).normalize());
  const seen = new Set();
  for (const p of [from, to]) {
    const key = Math.floor(p.x / CELL) * 1000 + Math.floor(p.z / CELL);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [a, b, c, name] of cells.get(key) ?? [])
      if (ray.intersectTriangle(a, b, c, false, hit) && hit.distanceTo(from) < long) return name;
  }
  return null;
}

/** Contacts of a page, looked for `rate` times a second: { "who part > what": [first, last] }. */
export function contacts(api, page, rate) {
  api.seek(page, 0);
  const { seconds } = api.info();
  const [set, people, props] = ["set", "people", "props"].map((n) => api.scene.getObjectByName(n));
  // Only what is near the way of somebody is looked at.
  const met = new THREE.Box3();
  for (let t = 0; t <= seconds; t += 0.5)
    for (const j of Object.values(api.trace(page, t)))
      for (const a of Object.values(j)) met.expandByPoint(at(a));
  met.expandByScalar(0.6);
  const cells = gridOf(set, met);
  /** What moves within the set: bending branches, shutters, a fruit, a lamp, the rooster. */
  const movers = [];
  set.traverse((o) => {
    if (o.userData.moves) o.name = o.userData.moves;
    if (o.userData.moves || o.isSkinnedMesh) movers.push(o);
  });
  const found = {};
  const caster = new THREE.Raycaster();
  const box = new THREE.Box3();
  for (let t = 0; t <= seconds; t += 1 / rate) {
    const joints = api.trace(page, t);
    api.scene.updateMatrixWorld(true);
    const note = (key) => {
      found[key] ??= [t, t];
      found[key][1] = t;
    };
    const solid = [...people.children, ...(props?.children ?? []), ...movers].filter(
      (o) => o.visible,
    );
    // What is carried stays out of the walls too.
    for (const o of props?.children ?? movers) {
      if (
        !o.visible ||
        !["ka", "accordion", "baked", "chacha", "fruit", "gift", "lamp"].includes(o.name)
      )
        continue;
      box.setFromObject(o);
      const [low, high] = [box.min.clone(), box.max.clone()].map((v) =>
        mix(v, box.getCenter(hit), 0.3),
      );
      for (const [from, to] of [
        [low, high],
        [new THREE.Vector3(high.x, low.y, low.z), new THREE.Vector3(low.x, high.y, high.z)],
      ]) {
        const wall = crosses(cells, from, to);
        if (wall) note(`${o.name} > set ${wall}`);
      }
    }
    for (const [name, j] of Object.entries(joints)) {
      for (const own of ownContacts(j)) note(`${name} ${own}`);
      const parts = segments(j);
      const near = solid.filter((o) => {
        if (o.name === name) return false;
        // Boxes of people from their joints; a skinned mesh has none of its own.
        if (joints[o.name]) return at(joints[o.name].hips).distanceTo(at(j.hips)) < 1.6;
        // A bent branch has moved away from its geometry: its bones say where it is.
        if (o.isSkinnedMesh) return true;
        return box.setFromObject(o).distanceToPoint(at(j.hips)) < 1.2;
      });
      for (const o of near)
        o.traverse((m) => m.isSkinnedMesh && (m.computeBoundingSphere(), m.computeBoundingBox()));
      for (const [part, from, to] of parts) {
        const wall = crosses(cells, from, to);
        if (wall) note(`${name} ${part} > set ${wall}`);
        caster.set(from, to.clone().sub(from).normalize());
        caster.far = from.distanceTo(to);
        for (const o of near)
          if (caster.intersectObject(o, true).some((h) => h.object.visible))
            note(`${name} ${part} > ${o.name || `prop ${o.id}`}`);
      }
    }
  }
  return Object.entries(found).map(([k, [a, b]]) => `${k} ${a.toFixed(1)}-${b.toFixed(1)}s`);
}
