// The terrace chairs and Man Yaya's trunk, drawn after the owner's photographs: a chair of light
// metal tube with a grey mesh sling, and a slatted wooden trunk bound with iron and brass studs.
import * as THREE from "three";
import { Masonry } from "@shared/people/masonry";

type Triple = readonly [number, number, number];

/** Colours of the two parts of a chair. */
export const CHAIR_COLORS = { frame: "#cbc4bb", sling: "#b4c0c8" } as const;
const TUBE = 0.0145;

/** A bent tube through some points. */
function tube(points: readonly Triple[], radius: number, bends = 14): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    "centripetal",
  );
  return new THREE.TubeGeometry(curve, bends, radius, 8);
}

/** Turns a thin box into stretched cloth: `shape` moves each of its points. */
function stretched(
  size: Triple,
  cuts: Triple,
  shape: (p: THREE.Vector3) => void,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(...size, ...cuts);
  const position = g.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    shape(p.fromBufferAttribute(position, i));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * A garden armchair, its sitter looking to +z: the seat at 0.45 m, the top of the back at 0.93 m
 * where the hands that move it take it. One geometry for the tubes, one for the mesh.
 */
export function chairGeometry(): { frame: THREE.BufferGeometry; sling: THREE.BufferGeometry } {
  const m = new Masonry();
  /** How far back the uprights lean at a height over the seat. */
  const back = (y: number): number => -0.205 - 0.15 * (y - 0.43);
  for (const s of [-1, 1]) {
    // Back leg and upright in one tube, its foot flared to the rear.
    m.add(
      "frame",
      tube(
        [
          [s * 0.222, 0, -0.3],
          [s * 0.22, 0.2, -0.24],
          [s * 0.218, 0.43, back(0.43)],
          [s * 0.214, 0.7, back(0.7)],
          [s * 0.21, 0.92, back(0.92)],
        ],
        TUBE,
      ),
    );
    m.bar("frame", [s * 0.246, 0, 0.215], [s * 0.246, 0.645, 0.205], TUBE, 8);
    // The arm: flat across the front leg, then back to the upright.
    m.add(
      "frame",
      tube(
        [
          [s * 0.246, 0.645, 0.212],
          [s * 0.245, 0.655, 0.05],
          [s * 0.232, 0.665, -0.14],
          [s * 0.216, 0.668, back(0.668)],
        ],
        TUBE * 1.12,
        10,
      ),
    );
    m.add("frame", new THREE.SphereGeometry(TUBE * 1.14, 8, 6).translate(s * 0.246, 0.645, 0.21));
    m.bar("frame", [s * 0.212, 0.436, 0.21], [s * 0.21, 0.436, back(0.43)], TUBE * 0.9, 8);
  }
  for (const [y, z] of [
    [0.418, 0.208],
    [0.418, back(0.43)],
  ])
    m.bar("frame", [-0.246, y, z], [0.246, y, z], TUBE * 0.9, 8);
  m.add(
    "sling",
    stretched([0.425, 0.009, 0.39], [8, 1, 6], (p) => {
      const u = p.x / 0.2125;
      p.y += 0.452 - 0.012 * (1 - u * u);
    }),
  );
  m.add(
    "sling",
    stretched([0.438, 0.43, 0.009], [8, 6, 1], (p) => {
      const u = p.x / 0.219;
      p.y += 0.715;
      // It wraps the uprights and bellies back a little between them.
      p.z += back(p.y) + 0.012 - 0.03 * (1 - u * u);
    }),
  );
  const parts = m.build(() => new THREE.MeshBasicMaterial());
  const [frame, sling] = ["frame", "sling"].map((name) => {
    const mesh = parts.getObjectByName(name) as THREE.Mesh;
    (mesh.material as THREE.Material).dispose();
    return mesh.geometry;
  });
  return { frame, sling };
}

/** Names of the trunk's paints. */
export type TrunkPaint = "board" | "slat" | "iron" | "brass" | "bench" | "linen" | "red" | "green";

const LENGTH = 0.74;
const DEPTH = 0.44;
const SIDE = 0.34;
/** Thickness of the lid, and how far it is thrown open (radians). */
const LID = { height: 0.075, open: 1.72 } as const;

/**
 * The old trunk, open, its front to +z, on a low bench (`bench` high) so that nobody has to bend to
 * the ground; folded linen up to `linen`, and two booklets left on it.
 */
export function buildTrunk(
  { bench: b, linen }: { bench: number; linen: number },
  paint: (name: TrunkPaint) => THREE.Material,
): THREE.Group {
  const material = (name: string): THREE.Material => paint(name as TrunkPaint);
  const [hx, hz] = [LENGTH / 2, DEPTH / 2];
  const m = new Masonry();
  /** A round-headed brass nail on a face looking along x or z. */
  const stud = (into: Masonry, at: Triple, radius = 0.0085): void => {
    into.add("brass", new THREE.SphereGeometry(radius, 8, 6).translate(...at));
  };

  m.box("bench", [0, b - 0.035, 0], [0.86, 0.035, 0.48]);
  for (const x of [-0.34, 0.34]) m.box("bench", [x, 0, 0], [0.05, b - 0.035, 0.38]);

  // The box: four boards, the bottom, a dark plinth all round.
  for (const z of [-hz + 0.0125, hz - 0.0125])
    m.box("board", [0, b, z], [LENGTH, SIDE, 0.025], 0, 2);
  for (const x of [-hx + 0.0125, hx - 0.0125])
    m.box("board", [x, b, 0], [0.025, SIDE, DEPTH - 0.05], 0, 2);
  m.box("board", [0, b + 0.01, 0], [LENGTH - 0.05, 0.02, DEPTH - 0.05]);
  for (const s of [-1, 1]) {
    m.box("slat", [0, b, s * (hz + 0.006)], [LENGTH + 0.03, 0.035, 0.014], 0, 2);
    m.box("slat", [s * (hx + 0.006), b, 0], [0.014, 0.035, DEPTH], 0, 2);
    // A slat at mid-height, the iron band under the rim, two upright straps.
    m.box("slat", [0, b + 0.165, s * (hz + 0.005)], [LENGTH, 0.028, 0.012], 0, 2);
    m.box("iron", [0, b + SIDE - 0.045, s * (hz + 0.002)], [LENGTH, 0.045, 0.008]);
    m.box("iron", [s * (hx + 0.002), b + SIDE - 0.045, 0], [0.008, 0.045, DEPTH]);
    for (const x of [-0.2, 0.2])
      m.box("iron", [x, b + 0.035, s * (hz + 0.002)], [0.03, SIDE - 0.08, 0.008]);
    for (let k = 0; k < 9; k++) stud(m, [-0.32 + k * 0.08, b + SIDE - 0.022, s * (hz + 0.007)]);
    for (const z of [-0.12, 0, 0.12]) stud(m, [s * (hx + 0.007), b + SIDE - 0.022, z]);
    for (const x of [-0.29, -0.1, 0.1, 0.29]) stud(m, [x, b + 0.179, s * (hz + 0.012)], 0.007);
    // Iron over the four upright edges.
    for (const z of [-1, 1]) {
      m.box("iron", [s * (hx + 0.003), b, z * (hz - 0.02)], [0.009, SIDE, 0.05]);
      m.box("iron", [s * (hx - 0.02), b, z * (hz + 0.003)], [0.05, SIDE, 0.009]);
      for (const y of [0.06, 0.13, 0.21])
        stud(m, [s * (hx + 0.008), b + y, z * (hz - 0.02)], 0.0055);
    }
    // The handle at each end: an oval plate, an iron ring that hangs from it.
    const plate = new THREE.CylinderGeometry(0.032, 0.032, 0.008, 18);
    plate.rotateZ(Math.PI / 2).scale(1, 1, 1.35);
    m.add("iron", plate.translate(s * (hx + 0.003), b + 0.225, 0));
    m.add(
      "iron",
      tube(
        [
          [s * (hx + 0.012), b + 0.232, -0.05],
          [s * (hx + 0.026), b + 0.205, -0.056],
          [s * (hx + 0.034), b + 0.172, -0.032],
          [s * (hx + 0.036), b + 0.165, 0],
          [s * (hx + 0.034), b + 0.172, 0.032],
          [s * (hx + 0.026), b + 0.205, 0.056],
          [s * (hx + 0.012), b + 0.232, 0.05],
        ],
        0.007,
        18,
      ),
    );
    m.bar(
      "iron",
      [s * (hx + 0.012), b + 0.232, -0.052],
      [s * (hx + 0.012), b + 0.232, 0.052],
      0.0085,
      8,
    );
    // The two clasps of the front, their hasps gone up with the lid.
    m.box("iron", [s * 0.2, b + 0.2, hz + 0.004], [0.075, 0.085, 0.01]);
    m.add(
      "iron",
      new THREE.SphereGeometry(0.02, 12, 8)
        .scale(1, 1.2, 0.6)
        .translate(s * 0.2, b + 0.245, hz + 0.014),
    );
    for (const dx of [-0.027, 0.027])
      for (const y of [0.212, 0.273]) stud(m, [s * 0.2 + dx, b + y, hz + 0.015], 0.0065);
  }

  m.box("linen", [0, b + 0.03, 0], [LENGTH - 0.055, linen - b - 0.03, DEPTH - 0.055]);
  m.box("red", [-0.2, linen, 0], [0.16, 0.022, 0.22], 0.2);
  m.box("green", [-0.18, linen + 0.022, 0.01], [0.155, 0.02, 0.215], -0.1);

  // The lid, drawn shut from its hinge at the back (y up, z to the front), then thrown open.
  const l = new Masonry();
  const h = LID.height;
  l.box("board", [0, h - 0.018, hz], [LENGTH, 0.018, DEPTH], 0, 2);
  for (const z of [0.0125, DEPTH - 0.0125])
    l.box("board", [0, 0, z], [LENGTH, h - 0.018, 0.025], 0, 2);
  for (const s of [-1, 1]) {
    l.box("board", [s * (hx - 0.0125), 0, hz], [0.025, h - 0.018, DEPTH - 0.05], 0, 2);
    l.box("iron", [s * (hx + 0.002), 0, hz], [0.008, 0.026, DEPTH]);
    for (const z of [0.1, 0.22, 0.34]) stud(l, [s * (hx + 0.007), 0.013, z]);
    // Iron caps on the corners, bands across the top.
    for (const z of [0.03, DEPTH - 0.03]) {
      l.box("iron", [s * (hx - 0.03), h - 0.012, z], [0.072, 0.018, 0.072]);
      l.box("iron", [s * (hx + 0.003), 0.02, z], [0.01, h - 0.018, 0.066]);
      stud(l, [s * (hx + 0.009), 0.05, z], 0.006);
      for (const dx of [0.012, 0.045]) stud(l, [s * (hx - dx), h + 0.006, z], 0.006);
    }
    l.box("iron", [s * 0.2, h - 0.002, hz], [0.03, 0.006, DEPTH]);
    // The hasp: it hangs from the front edge of the lid.
    l.box("iron", [s * 0.2, -0.035, DEPTH + 0.004], [0.034, 0.075, 0.007]);
    stud(l, [s * 0.2, 0.024, DEPTH + 0.009], 0.0065);
  }
  l.box("iron", [0, 0, DEPTH + 0.002], [LENGTH, 0.026, 0.008]);
  for (let k = 0; k < 9; k++) stud(l, [-0.32 + k * 0.08, 0.013, DEPTH + 0.007]);
  // Four slats along the top.
  for (const z of [0.035, 0.155, 0.285, DEPTH - 0.035])
    l.box("slat", [0, h, z], [LENGTH - 0.13, 0.013, 0.042], 0, 2);
  l.box("linen", [0, h - 0.024, hz], [LENGTH - 0.055, 0.006, DEPTH - 0.055]);

  const trunk = m.build(material);
  const lid = l.build(material);
  lid.position.set(0, b + SIDE, -hz);
  lid.rotation.x = -LID.open;
  trunk.add(lid);
  return trunk;
}
