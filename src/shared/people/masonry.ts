import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A solid's size or place: x, y, z. */
type Triple = readonly [number, number, number];

/** Texture coordinates laid on each face from its own measures, `scale` repeats a metre. */
function faceUv(g: THREE.BufferGeometry, scale: number): void {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const [u, v] =
      ay > ax && ay > az
        ? [p.getX(i), p.getZ(i)]
        : ax > az
          ? [p.getZ(i), p.getY(i)]
          : [p.getX(i), p.getY(i)];
    uv.set([u * scale, v * scale], i * 2);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/**
 * Builds a place out of simple solids and ends with one mesh per paint: a whole house costs a few
 * draw calls. Solids are given in the current frame (`from`), a house's own front, for instance.
 */
export class Masonry {
  private readonly parts = new Map<string, THREE.BufferGeometry[]>();
  private frame = new THREE.Matrix4();

  /** Moves the frame solids are given in: its origin and its heading (degrees, 0 faces south). */
  from(x: number, z: number, yaw = 0, y = 0): this {
    this.frame = new THREE.Matrix4()
      .makeRotationY(THREE.MathUtils.degToRad(yaw))
      .setPosition(x, y, z);
    return this;
  }

  /** Adds a geometry (given in the frame) under a paint; `scale` lays the texture, 0 keeps its own. */
  add(paint: string, geometry: THREE.BufferGeometry, scale = 0.5): this {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (scale > 0) faceUv(g, scale);
    for (const name of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(this.frame);
    const list = this.parts.get(paint);
    if (list) list.push(g);
    else this.parts.set(paint, [g]);
    return this;
  }

  /** A box standing on `at` (middle of its foot), turned by `yaw` radians. */
  box(paint: string, at: Triple, size: Triple, yaw = 0, scale = 0.5): this {
    const g = new THREE.BoxGeometry(...size).toNonIndexed();
    if (scale > 0) faceUv(g, scale);
    g.translate(0, size[1] / 2, 0);
    if (yaw) g.rotateY(yaw);
    g.translate(...at);
    return this.add(paint, g, 0);
  }

  /** A round post or pot standing on `at`. */
  post(paint: string, at: Triple, height: number, low: number, high = low, sides = 14): this {
    const g = new THREE.CylinderGeometry(high, low, height, sides);
    g.translate(at[0], at[1] + height / 2, at[2]);
    return this.add(paint, g);
  }

  /** A bar between two points. */
  bar(paint: string, a: Triple, b: Triple, radius: number, sides = 6): this {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const g = new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), sides);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        to.clone().sub(from).normalize(),
      ),
    );
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(paint, g);
  }

  /** A low hipped roof over a rectangle whose middle is `at` (height of the eaves), with its fascia. */
  roof(
    paint: string,
    at: Triple,
    width: number,
    depth: number,
    rise: number,
    fascia: string,
  ): this {
    const [hx, hz] = [width / 2, depth / 2];
    const ridge = Math.max(0.05, Math.abs(hx - hz));
    const alongX = hx >= hz;
    const r1 = alongX ? [-ridge, 0] : [0, -ridge];
    const r2 = alongX ? [ridge, 0] : [0, ridge];
    const corners = [
      [-hx, -hz],
      [hx, -hz],
      [hx, hz],
      [-hx, hz],
    ];
    const pos: number[] = [];
    const uv: number[] = [];
    const face = (points: number[][], heights: number[], across: 0 | 1): void => {
      for (let k = 1; k < points.length - 1; k++)
        for (const i of [0, k, k + 1]) {
          pos.push(points[i][0], heights[i], points[i][1]);
          uv.push(points[i][across] * 0.7, points[i][1 - across] * 0.35);
        }
    };
    const [nw, ne, se, sw] = corners;
    if (alongX) {
      face([sw, se, r2, r1], [0, 0, rise, rise], 0);
      face([ne, nw, r1, r2], [0, 0, rise, rise], 0);
      face([se, ne, r2], [0, 0, rise], 1);
      face([nw, sw, r1], [0, 0, rise], 1);
    } else {
      face([se, ne, r1, r2], [0, 0, rise, rise], 1);
      face([nw, sw, r2, r1], [0, 0, rise, rise], 1);
      face([sw, se, r2], [0, 0, rise], 0);
      face([ne, nw, r1], [0, 0, rise], 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    g.translate(at[0], at[1] + 0.1, at[2]);
    this.add(paint, g, 0);
    return this.box(fascia, [at[0], at[1] - 0.04, at[2]], [width - 0.02, 0.15, depth - 0.02]);
  }

  /** The meshes of the place, one per paint, each named after it. */
  build(paint: (name: string) => THREE.Material): THREE.Group {
    const group = new THREE.Group();
    for (const [name, list] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list), paint(name));
      mesh.name = name;
      group.add(mesh);
      for (const g of list) g.dispose();
    }
    return group;
  }
}

/** Flattens the still meshes under `root` into one mesh per material (skinned parts are left). */
export function fuse(
  root: THREE.Object3D,
  keep: (o: THREE.Object3D) => boolean = () => false,
): void {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert();
  const byPaint = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const gone: THREE.Mesh[] = [];
  const visit = (o: THREE.Object3D): void => {
    if (o !== root && keep(o)) return;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh) && o !== root) {
      const g = (o.geometry as THREE.BufferGeometry).clone();
      if (o.children.length === 0) {
        g.applyMatrix4(home.clone().multiply(o.matrixWorld));
        const list = byPaint.get(o.material as THREE.Material);
        if (list) list.push(g);
        else byPaint.set(o.material as THREE.Material, [g]);
        gone.push(o);
      }
    }
    for (const child of o.children) visit(child);
  };
  visit(root);
  for (const mesh of gone) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const [material, list] of byPaint) {
    // Only what every piece has can be merged: index them all, drop the rest.
    const shared = Object.keys(list[0].attributes).filter((a) =>
      list.every((g) => g.attributes[a]),
    );
    const flat = list.map((g) => {
      const f = g.index ? g.toNonIndexed() : g;
      for (const a of Object.keys(f.attributes)) if (!shared.includes(a)) f.deleteAttribute(a);
      return f;
    });
    root.add(new THREE.Mesh(mergeGeometries(flat), material));
  }
}

/**
 * Flattens still meshes into a single one drawn with `paint` (vertex colours on): each piece keeps the
 * colour of its own material. Many small things of many colours then cost one draw call.
 */
export function fuseTinted(root: THREE.Object3D, paint: THREE.Material): THREE.Mesh {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert();
  const list: THREE.BufferGeometry[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const own = o.geometry as THREE.BufferGeometry;
    const g = own.index ? own.toNonIndexed() : own.clone();
    for (const name of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(home.clone().multiply(o.matrixWorld));
    const { r, g: green, b } = (o.material as THREE.MeshBasicMaterial).color;
    const { count } = g.attributes.position;
    const tint = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) tint.set([r, green, b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(tint, 3));
    if (!g.attributes.uv)
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    list.push(g);
    own.dispose();
  });
  const mesh = new THREE.Mesh(mergeGeometries(list), paint);
  for (const g of list) g.dispose();
  return mesh;
}
