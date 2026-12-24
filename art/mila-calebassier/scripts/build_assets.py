"""Builds the 3D assets of « Mila et le calebassier magique » and exports them as GLB.

Usage (from the repository root):
    blender -b --factory-startup --python-exit-code 1 \
        -P art/mila-calebassier/scripts/build_assets.py -- [--blend] [--only tree,set,props]

Reads the master layout `src/books/mila-calebassier/world/layout.json`, writes
`src/shared/garden/assets/glb/tree.glb`,
`src/books/mila-calebassier/assets/glb/{set,props}.glb` and, with `--blend`,
`art/mila-calebassier/blend/mila_calebassier.blend`. Everything is seeded: same input, same files.

The GLB files carry geometry, UVs, vertex colours, material names, armatures, clips and sockets.
Their materials are placeholders: the web engine paints every surface by material name.
"""

from __future__ import annotations

import json
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, str(Path(__file__).parent))
from meshkit import Mesh, to_blender, yaw_point  # noqa: E402

ROOT = Path(__file__).resolve().parents[3]
BOOK = ROOT / "src/books/mila-calebassier"
LAYOUT = json.loads((BOOK / "world/layout.json").read_text())
OUT = BOOK / "assets/glb"
# The tree is shared by the tales of the garden, with where its fruits hang.
GARDEN = ROOT / "src/shared/garden/assets"
MASTER = ROOT / "art/mila-calebassier/textures/master"
FPS = 24

WHITE = (1.0, 1.0, 1.0, 1.0)

# Material name -> (preview colour, master texture or None). The engine keeps its own table.
MATERIALS = {
    "bark": ("#b9a48c", "bark"),
    "leaves": ("#8fae58", "leaves"),
    "gourd": ("#a9bf62", "gourd"),
    "wall_mila": ("#f3e2b8", "wall"),
    "wall_ninon": ("#f0cdbd", "wall"),
    "wall_in": ("#efe3cf", "wall"),
    "trim": ("#f7f1e6", "wall"),
    "roof": ("#c0766a", "roof"),
    "slab": ("#d9cdbb", "wall"),
    "floor": ("#cdb69c", "earth"),
    "louver": ("#e9efe9", None),
    "door": ("#5f8f86", None),
    "wood": ("#9a6f4d", "bark"),
    "oak": ("#d2a878", None),
    "metal": ("#3f6b5c", None),
    "ground": ("#b9c184", "ground"),
    "stone": ("#d8cdbd", "earth"),
    "hedge": ("#7f9a5c", "hedge"),
    "cloth": ("#efe6da", "cloth"),
    "bedding": ("#e9b9a6", "cloth"),
    "pillow": ("#f4eee4", "cloth"),
    "tufts": ("#7f9a5c", "tufts"),
    "room": ("#ffffff", "room"),
    "linen": ("#f1e7d6", "cloth"),
    "honey": ("#dcae57", "cloth"),
    "leaf": ("#5f8f5a", None),
    "book_red": ("#b8564e", None),
    "book_blue": ("#5b7f9a", None),
    "ceramic": ("#f1ede4", None),
    "bread": ("#d9a868", None),
    "lamp_metal": ("#6c7a80", None),
    "lamp_glass": ("#ffd99a", None),
    "rooster": ("#8a4b2c", None),
    "rooster_tail": ("#2f4a4a", None),
    "rooster_red": ("#c8483e", None),
    "rooster_beak": ("#e0b45c", None),
}


def hex_rgba(value: str) -> tuple[float, float, float, float]:
    """'#rrggbb' to linear-ish RGBA floats for Blender's preview materials."""
    value = value.lstrip("#")
    return tuple(((int(value[i : i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1.0,)


def make_materials() -> dict[str, bpy.types.Material]:
    """One named Principled material per surface, textured with the painted master when there is one."""
    out = {}
    for name, (colour, tex) in MATERIALS.items():
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = hex_rgba(colour)
        bsdf.inputs["Roughness"].default_value = 1.0
        path = MASTER / f"src_{tex}.png" if tex else None
        if path and path.exists():
            node = mat.node_tree.nodes.new("ShaderNodeTexImage")
            node.image = bpy.data.images.load(str(path), check_existing=True)
            mix = mat.node_tree.nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1.0
            mix.inputs[2].default_value = hex_rgba(colour)
            mat.node_tree.links.new(node.outputs["Color"], mix.inputs[1])
            mat.node_tree.links.new(mix.outputs[0], bsdf.inputs["Base Color"])
            if tex in ("leaves", "hedge", "tufts"):
                mat.node_tree.links.new(node.outputs["Alpha"], bsdf.inputs["Alpha"])
        out[name] = mat
    return out


def collection(name: str) -> bpy.types.Collection:
    """Creates a scene collection."""
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def empty(name: str, at, parent=None, col=None) -> bpy.types.Object:
    """Adds a named empty (a socket) at a web-engine point."""
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_size = 0.1
    obj.location = to_blender(at)
    (col or bpy.context.scene.collection).objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


# ============================================================================================ tree


def limb_path(rng, start: Vector, heading: float, rise: float, length: float, steps: int, droop: float) -> list[Vector]:
    """An irregular branch: it leaves at `rise` radians above the horizon, levels out and droops."""
    pts = [start.copy()]
    seg = length / steps
    for i in range(steps):
        t = (i + 1) / steps
        elev = rise * (1 - t) ** 1.3 - droop * t * t + rng.gauss(0, 0.07)
        heading += rng.gauss(0, 0.16)
        d = Vector((math.cos(elev) * math.sin(heading), math.sin(elev), math.cos(elev) * math.cos(heading)))
        pts.append(pts[-1] + d * seg)
    return pts


def taper(n: int, r0: float, r1: float) -> list[float]:
    """Radii thinning from `r0` to `r1` over `n` points."""
    return [r0 + (r1 - r0) * (i / (n - 1)) ** 0.8 for i in range(n)]


def leaf_card(mesh: Mesh, rng, at: Vector, along: Vector, size: float, bones: dict[str, float] | None = None) -> None:
    """A painted foliage card growing from `at`, roughly along `along`; colour R = sway, G = phase."""
    up = (along + Vector((rng.gauss(0, 0.5), rng.uniform(0.1, 0.9), rng.gauss(0, 0.5)))).normalized()
    # Cards face the south-east half of the garden, where every exterior lens stands: their width
    # runs across that view (with a wide scatter), so few are ever seen on edge.
    turn = rng.gauss(0, 0.6)
    across = Vector((0.86 * math.cos(turn) - 0.5 * math.sin(turn), rng.gauss(0, 0.15), -0.5 * math.cos(turn) - 0.86 * math.sin(turn)))
    side = (across - up * across.dot(up)).normalized()
    half = side * size * 0.5
    top = up * size
    tile = rng.randrange(4)
    u0, v0 = (tile % 2) * 0.5, 0.5 - (tile // 2) * 0.5
    phase = rng.random()
    base, tip = (0.0, phase, 0.0, 1.0), (1.0, phase, 0.0, 1.0)
    ids = mesh.quad(
        (at - half, at + half, at + half + top, at - half + top),
        "leaves",
        ((u0, v0), (u0 + 0.5, v0), (u0 + 0.5, v0 + 0.5), (u0, v0 + 0.5)),
        (base, base, tip, tip),
    )
    if bones:
        mesh.skin(ids, bones)


def knots(rng, depth: float, rings: int = 24):
    """Radius factors (at most 1) of an uneven limb: soft lengthwise ridges that drift along it."""
    waves = [(n, rng.uniform(0, math.tau), rng.uniform(-0.35, 0.35), rng.uniform(0.5, 1.0)) for n in (2, 3, 5)]
    swell = [rng.uniform(0.0, 0.35) for _ in range(rings)]

    def factor(i: int, a: float) -> float:
        wave = sum(w * (0.5 + 0.5 * math.cos(n * a + ph + turn * i)) for n, ph, turn, w in waves)
        return 1 - depth * min(1.0, 0.65 * wave / sum(w[3] for w in waves) + swell[i % rings])

    return factor


def gourd_profile(radius: float, stem: float) -> list[tuple[float, float]]:
    """Profile of a smooth round calabash hanging from the origin by a short stalk."""
    pts = [(0.0, 0.0), (0.006, 0.0), (0.005, -stem * 0.7), (0.016, -stem * 0.98)]
    for i in range(1, 15):
        a = i / 14 * math.pi
        pts.append((math.sin(a) * radius, -stem - radius * 0.94 * (1 - math.cos(a))))
    pts[-1] = (0.0, pts[-1][1])
    return pts


def add_gourd(mesh: Mesh, at: Vector, radius: float, col=WHITE, sides: int = 18, stem: float = 0.035) -> None:
    """One calabash hanging from `at` (its stalk's top)."""
    mesh.lathe(at, gourd_profile(radius, stem), "gourd", sides, col, tile=(1.0, 1.0))


# Reading lenses that show the crown (pages 2, 5, 11 and 12, wide then tall): see world/../staging.ts.
CROWN_EYES = tuple(
    Vector(p)
    for p in (
        (1.7, 1.0, 3.3), (0.5, 1.05, 4.3), (1.65, 1.02, 3.35), (0.9, 1.05, 3.5),
        (0.7, 0.95, 4.0), (-1.2, 1.15, 5.4), (4.0, 1.3, 1.7), (3.4, 1.3, 2.6),
    )
)  # fmt: skip


def hangs_clear(centre: Vector, radius: float, wood) -> bool:
    """Whether a fruit hangs free: air all round it, and no thick limb behind or before it in any
    lens, where it would look stuck on the wood. `wood` is a list of (point, radius) samples."""
    if any((centre - q).length < radius + r + 0.03 for q, r in wood):
        return False
    for eye in CROWN_EYES:
        to = centre - eye
        for q, r in wood:
            if r < 0.09:
                continue
            ray = q - eye
            if to.angle(ray) < math.atan((radius + 0.02) / to.length) + math.atan(r / ray.length):
                return False
    return True


def branch_weights(t: float, bones: int) -> dict[str, float]:
    """Skin weights at parameter `t` (0 root, 1 tip) of a branch with `bones` equal bones."""
    f = min(t * bones, bones - 1e-4)
    i = int(f)
    u = f - i
    # Each vertex follows its bone, blended with the previous one near the joint.
    k = max(0.0, 0.5 - u) / 0.5 * 0.5 if i > 0 else 0.0
    out = {f"b{i}": 1 - k}
    if k > 0:
        out[f"b{i - 1}"] = k
    return out


def bend_tip(pts: list[Vector], bones: int, axis: Vector, angles: list[float]) -> list[Vector]:
    """Joint positions of a branch after each bone turned by its angle about `axis` (world)."""
    joints = [pts[0].copy()]
    total = Matrix.Identity(3)
    for i in range(bones):
        total = Matrix.Rotation(angles[i], 3, axis) @ total
        a = pts[i * (len(pts) - 1) // bones]
        b = pts[(i + 1) * (len(pts) - 1) // bones]
        joints.append(joints[-1] + total @ (b - a))
    return joints


def active_branch(name: str, spec: dict, rng, col, mats, hang: float):
    """A low branch that bends down to offer a calabash: skinned mesh, armature, clip, socket."""
    root, tip, give = Vector(spec["root"]), Vector(spec["tip"]), Vector(spec["give"])
    bones, steps = 5, 20
    span = tip - root
    side = span.cross(Vector((0, 1, 0))).normalized()
    pts = []
    for i in range(steps + 1):
        t = i / steps
        arch = math.sin(t * math.pi) * 0.28
        wob = math.sin(t * 7.0 + rng.random()) * 0.06 * t
        pts.append(root + span * t + Vector((0, arch, 0)) + side * wob)
    more = random.Random(700 + ord(name))
    mesh = Mesh(f"branch_{name}")
    radii = taper(steps + 1, 0.105, 0.026)
    # The last hand's breadth thins to a twig: a branch, not a sawn beam, when the lens is close.
    radii[-3:] = [0.022, 0.014, 0.005]
    rings = mesh.tube(pts, radii, "bark", 10, tile=0.9, bumps=knots(more, 0.2))
    for i, ring in enumerate(rings):
        mesh.skin(ring, branch_weights(min(i, steps) / steps, bones))
    # Twigs and foliage ride the branch; the far half carries most of the leaves.
    for i in range(5, steps - 3, 2):
        t = i / steps
        w = branch_weights(t, bones)
        along = (pts[min(i + 1, steps)] - pts[i - 1]).normalized()
        # B comes down beside Man Ninon's head (page 12): its far half stays light, her face clear.
        bare = name == "B" and t > 0.5
        for _ in range(2 if t > 0.5 else 1):
            size = rng.uniform(0.75, 1.1) * (0.42 if bare else 1.0)
            leaf_card(mesh, rng, pts[i] + Vector((0, 0.02, 0)), along, size, w)
        if not bare:
            leaf_card(mesh, more, pts[i] + Vector((0, 0.02, 0)), along, more.uniform(0.6, 0.95), w)
    obj = mesh.build(col, mats)

    arm_data = bpy.data.armatures.new(f"rig_{name}")
    arm = bpy.data.objects.new(f"rig_{name}", arm_data)
    col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    parent = None
    for i in range(bones):
        bone = arm_data.edit_bones.new(f"b{i}")
        bone.head = to_blender(pts[i * steps // bones])
        bone.tail = to_blender(pts[(i + 1) * steps // bones])
        bone.parent = parent
        bone.use_connect = parent is not None
        parent = bone
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.parent = arm
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm

    # The bend: every bone turns about the same horizontal axis; the angle that brings the
    # hanging fruit's centre to the `give` height is found by bisection.
    axis = side if (Matrix.Rotation(0.3, 3, side) @ span).y < span.y else -side
    share = [0.12, 0.22, 0.26, 0.24, 0.16]
    lo, hi = 0.0, 2.2
    for _ in range(40):
        mid = (lo + hi) / 2
        y = bend_tip(pts, bones, axis, [mid * s for s in share])[-1].y - hang
        lo, hi = (mid, hi) if y > give.y else (lo, mid)
    full = (lo + hi) / 2
    rest_tip = pts[-1]
    bent_tip = bend_tip(pts, bones, axis, [full * s for s in share])[-1]

    socket = bpy.data.objects.new(f"socket_{name}", None)
    socket.empty_display_size = 0.08
    col.objects.link(socket)
    socket.parent = arm
    socket.parent_type = "BONE"
    socket.parent_bone = f"b{bones - 1}"
    bpy.context.view_layer.update()
    socket.matrix_world = Matrix.Translation(to_blender(rest_tip))

    arm.animation_data_create()
    action = bpy.data.actions.new(f"{name}_offer")
    arm.animation_data.action = action
    axis_b = Vector(to_blender(axis))
    frames = 2 * FPS
    for frame in range(0, frames + 1, 3):
        t = frame / frames
        ease = t * t * (3 - 2 * t)
        for i in range(bones):
            pb = arm.pose.bones[f"b{i}"]
            pb.rotation_mode = "QUATERNION"
            local_axis = pb.bone.matrix_local.to_3x3().inverted() @ axis_b
            # The far bones lag a little: the branch unrolls instead of turning like a lever.
            lag = max(0.0, min(1.0, ease * 1.25 - i * 0.06))
            pb.rotation_quaternion = Quaternion(local_axis, full * share[i] * lag)
            pb.keyframe_insert("rotation_quaternion", frame=frame + 1)
    track = arm.animation_data.nla_tracks.new()
    track.name = f"{name}_offer"
    track.strips.new(f"{name}_offer", 1, action)
    arm.animation_data.action = None
    return {"rest": list(rest_tip), "bent": list(bent_tip), "angle": full}


def build_tree(mats) -> dict:
    """The old calabash tree: trunk, irregular limbs, foliage cards, fruits in the branches only."""
    rng = random.Random(7)
    # What was added after the first build draws from its own source: the low branches, the roots and
    # the places the staging relies on stay exactly where they were.
    more = random.Random(70)
    col = collection("tree")
    spec = LAYOUT["tree"]
    at = Vector(spec["at"])
    mesh = Mesh("tree_static")
    h = spec["trunkHeight"]
    trunk = [at + Vector((math.sin(t * 2.2) * 0.12 * t, t * h, math.cos(t * 1.7) * 0.1 * t)) for t in [i / 8 for i in range(9)]]
    radii = [0.66, 0.5, 0.43, 0.4, 0.38, 0.37, 0.37, 0.39, 0.42]
    lobes = knots(more, 0.1)

    def buttress(i: int, a: float) -> float:
        """The foot of the trunk opens in five folds towards its roots; higher up it is only knotty."""
        low = max(0.0, 1 - i / 5) ** 1.5
        return lobes(i, a) * (1 - 0.3 * low * (0.5 - 0.5 * math.cos(5 * a + 0.8)) ** 1.5)

    mesh.tube([trunk[0] - Vector((0, 0.25, 0)), *trunk], [0.76, *radii], "bark", 30, tile=1.1, cap=True, bumps=buttress)
    fork = trunk[-1]
    info: dict = {"gourds": [], "limbs": 0}
    nodes = 0
    wood: list[tuple[Vector, float]] = []

    def grown(points: list[Vector], sizes: list[float]) -> None:
        """Remembers a limb as closely spaced samples, for the fruits to keep clear of."""
        for i in range(len(points) - 1):
            for k in range(6):
                wood.append((points[i].lerp(points[i + 1], k / 6), sizes[i] + (sizes[i + 1] - sizes[i]) * k / 6))

    grown(trunk, radii)
    twigs: list[tuple[Vector, float]] = []
    headings = [0.5, 1.5, 2.45, 3.3, 4.2, 5.2, 5.9, 0.1]
    for n, heading in enumerate(headings):
        length = rng.uniform(3.6, 5.0) if n < 7 else 3.2
        rise = rng.uniform(0.55, 0.95) if n < 7 else 1.35
        start = fork + Vector((math.sin(heading) * 0.2, rng.uniform(-0.45, 0.1), math.cos(heading) * 0.2))
        pts = limb_path(rng, start, heading, rise, length, 9, rng.uniform(0.1, 0.35))
        mesh.tube(pts, taper(10, 0.225, 0.045), "bark", 12, tile=0.9, bumps=knots(more, 0.2))
        info["limbs"] += 1
        grown(pts, taper(10, 0.225, 0.045))
        twigs += list(zip(pts, taper(10, 0.225, 0.045)))[4:]
        for i in range(3, 10):
            along = (pts[i] - pts[i - 1]).normalized()
            for _ in range(2):
                leaf_card(mesh, rng, pts[i], along, rng.uniform(0.9, 1.4))
            leaf_card(mesh, more, pts[i], along, more.uniform(0.8, 1.2))
            if i in (4, 6, 8):
                sub_heading = heading + rng.choice([-1, 1]) * rng.uniform(0.6, 1.1)
                sub = limb_path(rng, pts[i], sub_heading, rng.uniform(0.2, 0.7), rng.uniform(1.3, 2.3), 5, 0.3)
                mesh.tube(sub, taper(6, 0.085, 0.02), "bark", 7, tile=0.9, bumps=knots(more, 0.2))
                grown(sub, taper(6, 0.085, 0.02))
                twigs += list(zip(sub, taper(6, 0.085, 0.02)))[1:]
                for j in range(1, 6):
                    leaf_card(mesh, rng, sub[j], (sub[j] - sub[j - 1]).normalized(), rng.uniform(0.8, 1.25))
                    leaf_card(mesh, more, sub[j], (sub[j] - sub[j - 1]).normalized(), more.uniform(0.75, 1.1))
                rng.choice([3, 4])
                nodes += 1
            if i in (5, 7):
                nodes += 1
    # Crown fill: cards above the limbs so the canopy closes against the sky.
    for _ in range(46):
        a = rng.uniform(0, math.tau)
        r = math.sqrt(rng.random()) * spec["crownRadius"] * 0.8
        p = at + Vector((math.sin(a) * r, spec["top"] - 1.9 + rng.uniform(-0.6, 0.5) - r * 0.28, math.cos(a) * r))
        leaf_card(mesh, rng, p, Vector((math.sin(a), 0.4, math.cos(a))), rng.uniform(1.1, 1.6))
    # Surface roots; one long root crosses the path where Mila stumbles (page 9).
    cross = Vector(LAYOUT["roots"])
    for n in range(7):
        a = n / 7 * math.tau + 0.4
        end = at + Vector((math.sin(a), 0, math.cos(a))) * rng.uniform(1.6, 2.8)
        pts = [at + Vector((math.sin(a) * 0.45, 0.22, math.cos(a) * 0.45))]
        for i in range(1, 7):
            t = i / 6
            p = pts[0].lerp(end, t)
            p.y = 0.2 * (1 - t) ** 2 + 0.035
            p += Vector((math.cos(a), 0, -math.sin(a))) * math.sin(t * 5 + n) * 0.14
            pts.append(p)
        mesh.tube(pts, taper(7, 0.17, 0.035), "bark", 7, tile=0.9, squash=0.75, bumps=knots(more, 0.16))
    start = at + Vector((0.3, 0.2, 0.5))
    pts = []
    for i in range(13):
        t = i / 12
        p = start.lerp(cross + (cross - start).normalized() * 1.1, t)
        p.y = 0.16 * (1 - t) ** 2 + 0.03 + (0.035 * math.sin(t * 9) if 0.55 < t < 0.95 else 0)
        p += Vector((1, 0, -0.3)).normalized() * math.sin(t * 6.5) * 0.2
        pts.append(p)
    mesh.tube(pts, taper(13, 0.15, 0.035), "bark", 7, tile=0.9, squash=0.7, bumps=knots(more, 0.14))
    info["root_cross"] = [list(p) for p in pts[7:12]]
    mesh.build(col, mats)

    # Fruits hang in the branches and the canopy, never on the trunk; colour R = light group.
    gourds = Mesh("gourds")
    hero_r = 0.105
    # The first build shuffled its candidate nodes, and drew two numbers for each of thirteen fruits.
    rng.shuffle(list(range(nodes)))
    more.shuffle(twigs)
    centres: list[Vector] = []
    for p, r in twigs:
        size = hero_r * more.uniform(1.0, 1.3)
        stem = r + more.uniform(0.08, 0.16)
        centre = p - Vector((0, stem + size * 0.94, 0))
        flat = Vector((p.x - at.x, 0, p.z - at.z)).length
        if flat < 1.35 or centre.y < 2.35 or any((centre - q).length < 0.7 for q in centres):
            continue
        if any((p - Vector(spec[b]["tip"])).length < 1.0 for b in ("branchA", "branchB")):
            continue
        if not hangs_clear(centre, size, wood):
            continue
        group = len(centres) % 4
        centres.append(centre)
        add_gourd(gourds, p, size, (group / 3, more.random(), 0.0, 1.0), 16, stem)
        # The engine finds a fruit's heart by the hero's own drop below the recorded point.
        info["gourds"].append([round(c, 3) for c in centre + Vector((0, 0.05 + 0.035 + hero_r * 0.94, 0))])
        if len(centres) == 18:
            break
    for _ in range(26):
        rng.random()
    gourds.build(col, mats)

    hang = 0.035 + hero_r * 0.94
    info["A"] = active_branch("A", spec["branchA"], rng, col, mats, hang)
    info["B"] = active_branch("B", spec["branchB"], rng, col, mats, hang)
    return info


# ================================================================================== architecture


def wall(mesh: Mesh, a, b, y0: float, y1: float, thick: float, mat_out: str, mat_in: str, openings=(), scale: float = 2.0) -> None:
    """A thick wall from `a` to `b` (x, z in the local frame); its outside is on the right of a→b.

    `openings` are (start, width, sill, height) along the wall: both faces and the reveals are cut."""
    ax, az = a
    bx, bz = b
    length = math.hypot(bx - ax, bz - az)
    dx, dz = (bx - ax) / length, (bz - az) / length
    nx, nz = -dz, dx  # left of a→b is inside: outside normal is the opposite
    xs = sorted({0.0, length, *[o[0] for o in openings], *[o[0] + o[1] for o in openings]})
    ys = sorted({y0, y1, *[y0 + o[2] for o in openings], *[y0 + o[2] + o[3] for o in openings]})

    def hole(u0, u1, v0, v1) -> bool:
        return any(o[0] - 1e-6 <= u0 and u1 <= o[0] + o[1] + 1e-6 and y0 + o[2] - 1e-6 <= v0 and v1 <= y0 + o[2] + o[3] + 1e-6 for o in openings)

    def pt(u, v, inside):
        off = thick if inside else 0.0
        return (ax + dx * u + nx * off, v, az + dz * u + nz * off)

    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            u0, u1, v0, v1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            if hole(u0, u1, v0, v1):
                continue
            uv = ((u0 / scale, v0 / scale), (u1 / scale, v0 / scale), (u1 / scale, v1 / scale), (u0 / scale, v1 / scale))
            mesh.quad((pt(u1, v0, False), pt(u0, v0, False), pt(u0, v1, False), pt(u1, v1, False)), mat_out, uv[::-1][2:] + uv[::-1][:2])
            mesh.quad((pt(u0, v0, True), pt(u1, v0, True), pt(u1, v1, True), pt(u0, v1, True)), mat_in, uv)
    for o in openings:
        # The thickness of the wall, its faces turned into the opening.
        u0, u1, v0, v1 = o[0], o[0] + o[1], y0 + o[2], y0 + o[2] + o[3]
        mesh.quad((pt(u0, v0, True), pt(u0, v0, False), pt(u0, v1, False), pt(u0, v1, True)), "trim")
        mesh.quad((pt(u1, v0, False), pt(u1, v0, True), pt(u1, v1, True), pt(u1, v1, False)), "trim")
        mesh.quad((pt(u0, v1, True), pt(u0, v1, False), pt(u1, v1, False), pt(u1, v1, True)), "trim")
        if o[2] > 0:
            mesh.quad((pt(u0, v0, False), pt(u0, v0, True), pt(u1, v0, True), pt(u1, v0, False)), "trim")
    # Wall top and ends, so nothing is see-through from above.
    mesh.quad((pt(0, y1, False), pt(0, y1, True), pt(length, y1, True), pt(length, y1, False)), "trim")


def louvers(mesh: Mesh, centre, width: float, height: float, facing: str = "z") -> None:
    """A jalousie panel centred at `centre`: frame and tilted slats (ventilated opening)."""
    cx, cy, cz = centre
    n = max(4, int(height / 0.11))
    span = (width, 0.03) if facing == "z" else (0.03, width)
    mesh.box((cx, cy + height / 2 - 0.02, cz), (span[0], 0.04, span[1] + 0.02), "trim")
    mesh.box((cx, cy - height / 2 + 0.02, cz), (span[0], 0.04, span[1] + 0.02), "trim")
    for s in (-1, 1):
        if facing == "z":
            mesh.box((cx + s * (width / 2 - 0.02), cy, cz), (0.04, height, 0.05), "trim")
        else:
            mesh.box((cx, cy, cz + s * (width / 2 - 0.02)), (0.05, height, 0.04), "trim")
    for i in range(n):
        y = cy - height / 2 + (i + 0.5) * height / n
        lo, hi = y - 0.046, y + 0.046
        if facing == "z":
            x0, x1 = cx - width / 2 + 0.04, cx + width / 2 - 0.04
            mesh.quad(((x0, lo, cz + 0.028), (x1, lo, cz + 0.028), (x1, hi, cz - 0.028), (x0, hi, cz - 0.028)), "louver", double=True)
        else:
            z0, z1 = cz - width / 2 + 0.04, cz + width / 2 - 0.04
            mesh.quad(((cx + 0.02, lo, z1), (cx + 0.02, lo, z0), (cx - 0.02, hi, z0), (cx - 0.02, hi, z1)), "louver", double=True)


def room_cell(col: int, row: int):
    """Maps 0..1 across and up a cell of the bedroom atlas (four by two) to its UVs."""
    inset = 0.006
    return lambda u, v: ((col + inset + u * (1 - 2 * inset)) / 4, (1 - row + inset + v * (1 - 2 * inset)) / 2)


def furnish_bed(mesh: Mesh, x: float, fl: float, z: float) -> None:
    """Mila's bed: wooden frame and headboard, mattress, plump pillow, printed quilt over the sides.
    It keeps the outline of the plain bed the staging was set around."""
    mesh.box((x, fl + 0.2, z), (1.9, 0.2, 0.95), "oak")
    mesh.box((x, fl + 0.37, z), (1.88, 0.16, 0.93), "pillow", scale=0.8)
    head = x - 0.955
    mesh.box((head, fl + 0.56, z), (0.045, 0.72, 0.94), "oak")
    mesh.box((head, fl + 0.95, z), (0.07, 0.07, 1.04), "oak")
    for s in (-1, 1):
        mesh.box((head, fl + 0.5, z + s * 0.49), (0.075, 1.0, 0.075), "oak")
        mesh.box((x + 0.94, fl + 0.24, z + s * 0.45), (0.06, 0.48, 0.06), "oak")
    mesh.box((x + 0.94, fl + 0.36, z), (0.04, 0.2, 0.86), "oak")

    def sheet(nu: int, nv: int, point, mat: str, uv) -> None:
        """A smooth surface sampled on a grid; `point(u, v)` with u along x, v across."""
        ids = [[mesh.vert(point(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                cell = ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))
                mesh.face([ids[a][b] for a, b in cell], mat, [uv(a / nu, b / nv) for a, b in cell], True)

    def pillow(u: float, v: float):
        """Point of the pillow's upper side."""
        a, b = u * 2 - 1, v * 2 - 1
        puff = max(0.0, (1 - a**4) * (1 - b**4)) ** 0.5
        pinch = 1 - 0.06 * (a * b) ** 2
        return (x - 0.68 + a * 0.2 * pinch, fl + 0.46 + 0.13 * puff, z + b * 0.35 * pinch)

    sheet(10, 14, pillow, "pillow", lambda u, v: (u * 0.5, v * 0.9))

    def quilt(u: float, v: float):
        """Point of the quilt: up one side of the bed, over the top with a soft shoulder, down."""
        s = (v * 2 - 1) * 1.42
        side = 1 if s > 0 else -1
        over = max(0.0, abs(s) - 0.9)
        turn = min(1.0, over / 0.16)
        across = side * (min(abs(s), 0.9) / 0.9 * 0.465 + 0.04 * math.sin(turn * math.pi / 2))
        fall = 0.04 * (1 - math.cos(turn * math.pi / 2)) + max(0.0, over - 0.16) * 0.55
        crease = 0.012 * math.sin(u * 21 + v * 9) * math.sin(v * 17 + u * 5) + 0.02 * math.cos(s * 1.4)
        end = 0.3 * max(0.0, u - 0.9)
        wave = side * 0.01 * math.sin(u * 26) if over > 0.1 else 0.0
        return (x - 0.4 + u * 1.31, fl + 0.485 + crease - fall - end, z + across + wave)

    sheet(26, 30, quilt, "room", room_cell(0, 0))
    # A knitted blanket thrown across the foot of the bed, with its fringe.
    knit = room_cell(1, 1)

    def blanket(u: float, v: float):
        """Point of the blanket, a finger above the quilt; its edges are not quite straight."""
        px, py, pz = quilt(0.6 + u * 0.25 + 0.014 * math.sin(v * 7), 0.03 + v * 0.94)
        side = v * 2 - 1
        return (px, py + 0.016, pz + 0.014 * max(-1.0, min(1.0, side * 3)))

    sheet(8, 30, blanket, "room", lambda u, v: knit(v, u))
    for v, way in ((0.0, -1), (1.0, 1)):
        for i in range(15):
            top = blanket((i + 0.5) / 15, v)
            foot = (top[0] + 0.006 * math.sin(i * 2.4), top[1] - 0.055, top[2] + way * 0.004)
            mesh.tube([top, foot], [0.0042, 0.0026], "honey", 4)
    # The sheet folded back over the quilt, under the pillow.
    sheet(3, 24, lambda u, v: tuple(c + o for c, o in zip(quilt(0.02 + u * 0.12, v), (0.0, 0.012, 0.0))), "pillow", lambda u, v: (u * 0.2, v))

    def cushion(at, half: float, lean: float, turn: float, mat: str, uv) -> None:
        """A plump square cushion leaning back on the pillow, its face to the foot of the bed."""
        for face in (1, -1):

            def point(u: float, v: float, face=face):
                """Point of one of its two sides."""
                a, b = (u * 2 - 1) * face, v * 2 - 1
                puff = max(0.0, (1 - a**2) * (1 - b**2)) ** 0.55
                pull = 1 - 0.09 * (1 - abs(a * b))
                y, out, across = b * half * pull, face * puff * half * 0.42, -a * half * pull
                px, py = out * math.cos(lean) - y * math.sin(lean), y * math.cos(lean) + out * math.sin(lean)
                return (at[0] + px * math.cos(turn) - across * math.sin(turn), at[1] + py, at[2] + px * math.sin(turn) + across * math.cos(turn))

            sheet(9, 9, point, mat, uv)

    cushion((x - 0.55, fl + 0.7, z + 0.17), 0.17, 0.5, 0.12, "room", room_cell(3, 1))
    cushion((x - 0.44, fl + 0.66, z - 0.12), 0.14, 0.55, -0.2, "honey", lambda u, v: (u * 0.4, v * 0.4))


def frame(mesh: Mesh, centre, width: float, height: float, wall: str, cell, crop=(0.0, 0.0, 1.0, 1.0)) -> None:
    """A picture in a thin pale wooden frame: on the wall that faces +x (`wall` 'x') or -z ('z')."""
    cx, cy, cz = centre
    rim, deep = 0.016, 0.022

    def at(across: float, up: float, out: float):
        """Point of the frame: `across` to the right of who looks at it."""
        return (cx + out, cy + up, cz - across) if wall == "x" else (cx - across, cy + up, cz - out)

    def bar(across: float, up: float, w: float, h: float) -> None:
        """One side of the frame."""
        c = at(across, up, deep / 2)
        mesh.box(c, (deep, h, w) if wall == "x" else (w, h, deep), "oak")

    hw, hh = width / 2, height / 2
    for side in (-1, 1):
        bar(side * (hw - rim / 2), 0, rim, height)
        bar(0, side * (hh - rim / 2), width, rim)
    corners = ((-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh))
    u0, v0, u1, v1 = crop
    mesh.quad([at(a, b, 0.008) for a, b in corners], "room", [cell(u, v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])


def low_shelf(mesh: Mesh, x: float, fl: float, back: float, width: float = 0.5) -> None:
    """A low white shelf against the window wall, within a child's reach: a basket below, books
    above, a plant on top. `back` is the wall behind it; it opens towards -z."""
    deep, tall, board = 0.3, 0.72, 0.022
    z = back - deep / 2
    for side in (-1, 1):
        mesh.box((x + side * (width - board) / 2, fl + tall / 2, z), (board, tall, deep), "ceramic")
    for y in (0.05, 0.38, tall - board / 2):
        mesh.box((x, fl + y, z), (width, board, deep), "ceramic")
    mesh.box((x, fl + tall / 2, back - 0.006), (width, tall, 0.01), "ceramic")
    # A slightly flared basket: only its front and rim are ever seen.
    weave = room_cell(2, 1)
    w, h = width - 0.08, 0.24
    y0, y1, zf = fl + 0.063, fl + 0.063 + h, z - 0.137
    pts = ((x + w / 2 - 0.012, y0, zf + 0.012), (x - w / 2 + 0.012, y0, zf + 0.012), (x - w / 2, y1, zf), (x + w / 2, y1, zf))
    mesh.quad(pts, "room", [weave(u, v) for u, v in ((0, 0), (1, 0), (1, 0.75), (0, 0.75))])
    mesh.tube([(x - w / 2, y1, zf), (x + w / 2, y1, zf)], [0.011, 0.011], "honey", 6)
    mesh.box((x, y0 + h * 0.72, zf - 0.001), (0.085, 0.03, 0.004), "wood")
    # Books, a little uneven, and a small gourd.
    spines = ("book_red", "linen", "book_blue", "honey", "leaf", "book_red", "ceramic", "book_blue")
    at = x + width / 2 - 0.05
    for i, mat in enumerate(spines):
        thick, high = 0.026 + 0.009 * ((i * 5) % 3), 0.19 + 0.022 * ((i * 7) % 4)
        mesh.box((at - thick / 2, fl + 0.391 + high / 2, z - 0.03), (thick, high, 0.17), mat)
        at -= thick + 0.002
    mesh.lathe((x - width / 2 + 0.09, fl + 0.391, z - 0.04), [(0.0, 0.0), (0.034, 0.0), (0.05, 0.04), (0.04, 0.085), (0.0, 0.092)], "honey", 14)
    # A trailing plant in a white pot.
    pot = (x, fl + tall, z)
    mesh.lathe(pot, [(0.0, 0.0), (0.05, 0.0), (0.068, 0.11), (0.06, 0.11), (0.055, 0.095), (0.0, 0.095)], "linen", 18)
    for k in range(26):
        a = k * 2.4
        out = 0.03 + 0.0042 * k
        root = (pot[0], pot[1] + 0.09, pot[2])
        tip = (root[0] + math.cos(a) * out, root[1] + 0.17 - 0.0055 * k, root[2] + math.sin(a) * out * 0.8)
        mesh.tube([root, tip], [0.003, 0.002], "leaf", 4)
        # A broad blade that rises from the stem and bows over, folded along its rib.
        spread = (-math.sin(a), 0.0, math.cos(a))
        long, wide = 0.115 + 0.02 * math.sin(k * 1.7), 0.034
        ribs = []
        for u, half in ((0.0, 0.1), (0.3, 0.9), (0.6, 1.0), (0.85, 0.55), (1.0, 0.0)):
            mid = (tip[0] + math.cos(a) * long * u, tip[1] + 0.05 * u - 0.1 * u * u, tip[2] + math.sin(a) * long * u * 0.85)
            ribs.append([mesh.vert((mid[0] + spread[0] * wide * half * s, mid[1] + 0.012 * half * abs(s), mid[2] + spread[2] * wide * half * s)) for s in (-1, 0, 1)])
        for low, high in zip(ribs, ribs[1:]):
            for i in range(2):
                mesh.face((low[i], low[i + 1], high[i + 1], high[i]), "leaf", ((0, 0), (1, 0), (1, 1), (0, 1)), True)


def study_desk(mesh: Mesh, x: float, fl: float, back: float) -> None:
    """Mila's desk at her height, against the window wall: a pale top on splayed legs with a drawer,
    her drawing and pencils, a green reading lamp, and a chair pushed in from -z."""
    wide, deep, high = 0.86, 0.46, 0.6
    z = back - deep / 2 - 0.01
    front = z - deep / 2
    mesh.box((x, fl + high - 0.014, z), (wide, 0.028, deep), "oak")
    mesh.box((x, fl + high - 0.075, z + 0.02), (wide - 0.12, 0.094, deep - 0.1), "ceramic")
    mesh.box((x, fl + high - 0.075, front + 0.064), (0.09, 0.016, 0.018), "honey")
    for sx in (-1, 1):
        for sz in (-1, 1):
            top = (x + sx * (wide / 2 - 0.075), fl + high - 0.028, z + sz * (deep / 2 - 0.07))
            mesh.tube([top, (top[0] + sx * 0.04, fl, top[2] + sz * 0.035)], [0.021, 0.013], "oak", 8)
    desk = fl + high
    # A drawing in progress, two pencils beside it, the others in a pot.
    page = room_cell(2, 0)
    cx, cz, ca, sa = x + 0.06, z - 0.06, math.cos(0.14), math.sin(0.14)
    sheet = [(cx - (a * ca - b * sa), desk + 0.003, cz + (a * sa + b * ca)) for a, b in ((-0.12, -0.15), (0.12, -0.15), (0.12, 0.15), (-0.12, 0.15))]
    mesh.quad(sheet, "room", [page(u, v) for u, v in ((0.12, 0.02), (0.88, 0.02), (0.88, 0.98), (0.12, 0.98))])
    for i, mat in enumerate(("book_red", "leaf")):
        px = x - 0.11 - i * 0.025
        mesh.tube([(px, desk + 0.006, cz - 0.09), (px - 0.03, desk + 0.006, cz + 0.05)], [0.0048, 0.0048], mat, 6)
    jar = (x - 0.3, desk, z + 0.09)
    mesh.lathe(jar, [(0.0, 0.0), (0.034, 0.0), (0.036, 0.085), (0.031, 0.085), (0.03, 0.02), (0.0, 0.02)], "ceramic", 16)
    for k, mat in enumerate(("book_red", "honey", "leaf", "book_blue", "honey")):
        a = k * math.tau / 5
        mesh.tube([(jar[0], desk + 0.03, jar[2]), (jar[0] + math.cos(a) * 0.036, desk + 0.15 + 0.012 * (k % 3), jar[2] + math.sin(a) * 0.03)], [0.0048, 0.0048], mat, 6)
    # The reading lamp, switched off: tonight the calabash gives the light.
    foot = (x + 0.31, desk, z + 0.1)
    mesh.lathe(foot, [(0.0, 0.0), (0.066, 0.0), (0.066, 0.012), (0.012, 0.022), (0.0, 0.022)], "metal", 20)
    knee, wrist = (foot[0] + 0.05, desk + 0.2, foot[2] + 0.02), (foot[0] - 0.08, desk + 0.36, foot[2] - 0.03)
    mesh.tube([(foot[0], desk + 0.015, foot[2]), knee], [0.0075, 0.0075], "metal", 8)
    mesh.tube([knee, wrist], [0.0075, 0.0075], "metal", 8)
    for joint in (knee, wrist):
        mesh.box(joint, (0.022, 0.022, 0.022), "honey")
    mesh.tube([(wrist[0] + 0.012, wrist[1] + 0.012, wrist[2]), (wrist[0] - 0.03, wrist[1] - 0.03, wrist[2] - 0.006), (wrist[0] - 0.075, wrist[1] - 0.085, wrist[2] - 0.014)], [0.022, 0.042, 0.072], "metal", 18)
    # The chair, a little pulled out and turned.
    hx, hz, turn = x - 0.03, front - 0.1, 0.2
    ct, st = math.cos(turn), math.sin(turn)

    def at(a: float, y: float, b: float):
        """Point of the chair: `a` across, `b` towards the desk."""
        return (hx + a * ct + b * st, fl + y, hz - a * st + b * ct)

    seat = 0.36
    rows = []
    for y in (seat - 0.022, seat):
        rows.append([mesh.vert(at(0.185 * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), y, 0.175 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a)))) for a in (k / 28 * math.tau for k in range(28))])
    square = ((0, 0), (1, 0), (1, 1), (0, 1))
    for k in range(28):
        m = (k + 1) % 28
        mesh.face((rows[0][k], rows[1][k], rows[1][m], rows[0][m]), "ceramic", square, True)
    mesh.face(rows[1][::-1], "ceramic", [(k / 28, 0.5) for k in range(28)])
    mesh.face(rows[0], "ceramic", [(k / 28, 0.5) for k in range(28)])
    for side in (-1, 1):
        mesh.tube([at(side * 0.13, seat - 0.02, 0.12), at(side * 0.165, 0.0, 0.16)], [0.015, 0.01], "oak", 8)
        mesh.tube([at(side * 0.165, 0.0, -0.18), at(side * 0.15, seat, -0.145), at(side * 0.145, 0.68, -0.19)], [0.01, 0.015, 0.012], "oak", 8)
    # Its back: one curved slat.
    bows = []
    for k in range(11):
        q = k / 10 * 2 - 1
        bow = -0.188 - 0.03 * (1 - q * q)
        bows.append([mesh.vert(at(q * 0.165, y, bow + o)) for y, o in ((0.52, 0.008), (0.7, 0.0), (0.7, -0.018), (0.52, -0.01))])
    for one, two in zip(bows, bows[1:]):
        for i in range(4):
            j = (i + 1) % 4
            mesh.face((one[i], two[i], two[j], one[j]), "ceramic", square, True)
    for end in (bows[0], bows[-1][::-1]):
        mesh.face(end, "ceramic", square)


def round_rug(mesh: Mesh, x: float, y: float, z: float, r: float) -> None:
    """A round cotton rug, flat on the floor: a pale ground and one ring of colour near its edge."""
    n = 48
    radii = (0.0, r * 0.8, r * 0.87, r)
    rings = [[mesh.vert((x + math.cos(i / n * math.tau) * q, y, z + math.sin(i / n * math.tau) * q)) for i in range(n)] for q in radii]
    for (inner, outer), (q0, q1), mat in zip(zip(rings, rings[1:]), zip(radii, radii[1:]), ("linen", "honey", "linen")):
        for i in range(n):
            j = (i + 1) % n
            uv = [(math.cos(k / n * math.tau) * q, math.sin(k / n * math.tau) * q) for k, q in ((i, q0), (j, q0), (j, q1), (i, q1))]
            ids = (inner[i], inner[j], outer[j], outer[i])
            if q0 == 0:
                mesh.face(ids[1:], mat, uv[1:])
            else:
                mesh.face(ids, mat, uv)


def house(name: str, spec: dict, wall_mat: str, col, mats, bedroom: bool) -> dict:
    """A contemporary rendered-masonry house: raised slab, covered terrace on posts, metal roof with
    wide eaves, jalousie openings. Local frame: x along the façade, +z out of the façade."""
    w, h, d = spec["size"]
    td, fl = spec["terraceDepth"], spec["floor"]
    origin, yaw = spec["at"], spec["yaw"]
    mesh = Mesh(name).place(origin, yaw)
    t = 0.18
    hw, hd = w / 2, d / 2
    top = fl + h
    # Slab under the house and the terrace, with two steps down to the garden.
    mesh.box((0, fl / 2, td / 2), (w + 0.3, fl, d + td + 0.3), "slab", scale=2)
    mesh.box((1.2, fl / 4, hd + td + 0.45), (1.8, fl / 2, 0.5), "slab", scale=2)
    # Openings of the façade: bedroom window (left), door, living-room window (right).
    win_x, win_w, win_sill, win_h = -hw + 1.25, 1.3, 0.95, 1.15
    door_x, door_w = 0.7, 1.0
    facade = [(win_x - win_w / 2 + hw, win_w, win_sill, win_h), (door_x - door_w / 2 + hw, door_w, 0.0, 2.1), (hw + 2.35 - 0.6, 1.2, 0.95, 1.15)]
    wall(mesh, (hw, hd), (-hw, hd), fl, top, t, wall_mat, "wall_in", [(w - o[0] - o[1], o[1], o[2], o[3]) for o in facade])
    wall(mesh, (-hw, hd), (-hw, -hd), fl, top, t, wall_mat, "wall_in", [(d * 0.5 - 0.5, 1.0, 1.0, 1.0)])
    wall(mesh, (-hw, -hd), (hw, -hd), fl, top, t, wall_mat, "wall_in")
    wall(mesh, (hw, -hd), (hw, hd), fl, top, t, wall_mat, "wall_in", [(d * 0.5 - 0.5, 1.0, 1.0, 1.0)])
    louvers(mesh, (hw - 0.09, fl + 1.5, 0), 1.0, 1.0, "x")
    louvers(mesh, (-hw + 0.09, fl + 1.5, 0), 1.0, 1.0, "x")
    louvers(mesh, (2.35, fl + 0.95 + 0.575, hd - 0.09), 1.2, 1.15, "z")
    mesh.box((door_x, fl + 1.05, hd - 0.1), (door_w, 2.1, 0.05), "door")
    for y, tall in ((fl + 0.5, 0.62), (fl + 1.42, 0.92)):
        for dx in (-0.22, 0.22):
            mesh.box((door_x + dx, y, hd - 0.07), (0.32, tall, 0.03), "door")
    mesh.lathe((door_x + 0.41, fl + 1.02, hd - 0.075), [(0.0, 0.0), (0.012, 0.0), (0.012, 0.03), (0.026, 0.04), (0.026, 0.055), (0.0, 0.06)], "metal", 10, axis="z")
    # Roof: two slopes with eaves; the front slope runs on over the terrace, carried by posts.
    eave, ridge = 0.55, top + 1.15
    front, back = hd + td + 0.35, -hd - eave
    x0, x1 = -hw - eave, hw + eave
    y_front = top - 0.12
    y_back = top - 0.05
    for sign, z_edge, y_edge in ((1, front, y_front), (-1, back, y_back)):
        a, b = (x0, y_edge, z_edge), (x1, y_edge, z_edge)
        c, e = (x1, ridge, 0.0), (x0, ridge, 0.0)
        pts = (a, b, c, e) if sign > 0 else (b, a, e, c)
        slope = math.hypot(z_edge, ridge - y_edge)
        mesh.quad(pts, "roof", ((0, 0), ((x1 - x0) / 2.4, 0), ((x1 - x0) / 2.4, slope / 2.4), (0, slope / 2.4)))
        under = tuple((p[0], p[1] - 0.07, p[2]) for p in pts[::-1])
        mesh.quad(under, "trim")
        mesh.quad((under[0], under[3], pts[0], pts[1])[::-1] if sign > 0 else (pts[1], pts[0], under[3], under[0]), "trim")
    for sx in (-1, 1):
        x = sx * hw
        tri = [(x, top, hd), (x, top, -hd), (x, ridge - 0.07, 0.0)]
        ids = [mesh.vert(p) for p in (tri if sx > 0 else tri[::-1])]
        mesh.face(ids, wall_mat, ((0, 0), (d / 2, 0), (d / 4, 0.6)))
    for i in range(4):
        x = -hw + 0.15 + i * (w - 0.3) / 3
        mesh.box((x, fl + (y_front - 0.1 - fl) / 2, hd + td - 0.05), (0.2, y_front - 0.1 - fl, 0.2), "trim", scale=2)
    mesh.box((0, y_front - 0.16, hd + td - 0.05), (w + 0.2, 0.14, 0.22), "trim", scale=2)
    # The terrace is closed between its beam and the roof, at the front and at both ends.
    def under_roof(z: float) -> float:
        """Height of the roof's underside over the terrace."""
        return ridge + (y_front - ridge) * z / front - 0.07

    beam_y, beam_z = y_front - 0.2, hd + td - 0.05
    mesh.quad(((-hw, beam_y, beam_z), (hw, beam_y, beam_z), (hw, under_roof(beam_z), beam_z), (-hw, under_roof(beam_z), beam_z)), "trim", scale=2, double=True)
    for x in (-hw, hw):
        mesh.quad(((x, beam_y, hd), (x, beam_y, beam_z), (x, under_roof(beam_z), beam_z), (x, under_roof(hd), hd)), "trim", scale=2, double=True)
    info = {"window": [win_x, fl + win_sill + win_h / 2, hd], "floor": fl}
    if not bedroom:
        louvers(mesh, (win_x, fl + win_sill + win_h / 2, hd - 0.09), win_w, win_h, "z")
        mesh.build(col, mats)
        return info

    # Mila's bedroom behind the left window: partition, ceiling, floor finish, bed, bedside table.
    part_x = -hw + 3.5
    wall(mesh, (part_x, hd - t), (part_x, -hd + t), fl, top, 0.1, "wall_in", "wall_in")
    mesh.quad(((-hw + t, top - 0.02, hd - t), (part_x, top - 0.02, hd - t), (part_x, top - 0.02, -hd + t), (-hw + t, top - 0.02, -hd + t))[::-1], "wall_in", scale=2)
    mesh.quad(((-hw + t, fl + 0.005, hd - t), (part_x, fl + 0.005, hd - t), (part_x, fl + 0.005, -hd + t), (-hw + t, fl + 0.005, -hd + t)), "floor", scale=1.5)
    bed = (-hw + t + 1.0, 0.0, hd - 2.55)
    furnish_bed(mesh, bed[0], fl, bed[2])
    table = (-hw + t + 0.38, fl + 0.56, hd - 1.55)
    mesh.box((table[0], table[1] - 0.02, table[2]), (0.5, 0.04, 0.5), "oak")
    mesh.box((table[0], fl + (table[1] - fl) / 2 - 0.02, table[2]), (0.4, table[1] - fl - 0.04, 0.4), "oak")
    for y in (fl + 0.4, fl + 0.18):
        mesh.box((table[0] + 0.205, y, table[2]), (0.012, 0.18, 0.34), "ceramic")
        mesh.box((table[0] + 0.218, y, table[2]), (0.02, 0.022, 0.05), "honey")
    # Two books at the back of the table, behind the place of the calabash and of her hands.
    mesh.box((table[0] - 0.19, table[1] + 0.017, table[2] - 0.01), (0.1, 0.034, 0.22), "book_blue")
    mesh.box((table[0] - 0.195, table[1] + 0.048, table[2] + 0.012), (0.09, 0.028, 0.19), "book_red")
    # Three small pictures in a row over the table; her desk in the far corner, the island's hills
    # over it, and the shelf between the desk and the window.
    for i, across in enumerate((0.37, 0.0, -0.37)):
        frame(mesh, (-hw + t + 0.002, fl + 1.36, hd - 1.27 + across), 0.31, 0.43, "x", room_cell(3 - i, 0), (0.14, 0.0, 0.86, 1.0))
    low_shelf(mesh, win_x + 1.03, fl, hd - t)
    desk_x = win_x + 1.76
    study_desk(mesh, desk_x, fl, hd - t)
    frame(mesh, (desk_x, fl + 1.45, hd - t - 0.002), 0.5, 0.6, "z", room_cell(0, 1), (0.08, 0.0, 0.92, 1.0))
    round_rug(mesh, -hw + 1.95, fl + 0.0065, hd - 1.15, 0.66)
    # Window frame and sill inside, skirting along the walls.
    inner = hd - t - 0.012
    mid = fl + win_sill + win_h / 2
    for s in (-1, 1):
        mesh.box((win_x + s * (win_w / 2 + 0.035), mid, inner), (0.07, win_h + 0.14, 0.024), "trim")
    mesh.box((win_x, mid + win_h / 2 + 0.035, inner), (win_w, 0.07, 0.024), "trim")
    mesh.box((win_x, mid - win_h / 2 - 0.03, inner - 0.02), (win_w + 0.2, 0.05, 0.07), "trim")
    mesh.box(((part_x - hw + t) / 2, fl + 0.055, hd - t - 0.008), (part_x + hw - t, 0.1, 0.016), "trim")
    mesh.box((-hw + t + 0.008, fl + 0.055, 0), (0.016, 0.1, d - 2 * t), "trim")
    # Her curtains, half drawn: single faces turned to the garden, so the room itself never sees them.
    for side in (-1, 1):
        for i in range(10):
            fold = [(win_x + side * win_w / 2 * (1 - 0.62 * k / 10), hd - t + 0.012 + 0.018 * math.sin(k * 1.9)) for k in (i, i + 1)]
            (xa, za), (xb, zb) = fold if side < 0 else fold[::-1]
            mesh.quad(((xa, mid - win_h / 2, za), (xb, mid - win_h / 2, zb), (xb, mid + win_h / 2, zb), (xa, mid + win_h / 2, za)), "pillow")
    mesh.build(col, mats)
    # The two shutters of her window are separate objects hinged on the reveals, opening outwards.
    for side in (-1, 1):
        hinge_local = (win_x + side * win_w / 2, fl + win_sill + win_h / 2, hd - 0.03)
        sh = Mesh(f"shutter_{'L' if side < 0 else 'R'}")
        half = win_w / 2
        louvers(sh, (-side * half / 2, 0, 0), half - 0.01, win_h - 0.02, "z")
        obj = sh.build(col, mats)
        obj.location = to_blender(yaw_point(hinge_local, yaw, origin))
        obj.rotation_euler = (0, 0, math.radians(yaw))
    info.update(
        {
            "table": list(yaw_point((table[0], table[1], table[2]), yaw, origin)),
            "bed": list(yaw_point((bed[0], fl + 0.5, bed[2]), yaw, origin)),
            "room": [-hw + t, part_x, -hd + t, hd - t],
            "terrace": list(yaw_point((1.2, fl, hd + td / 2), yaw, origin)),
        }
    )
    return info


def stepping_stone(mesh: Mesh, rng, at, r: float, spin: float) -> None:
    """A flat stone set in the path: irregular rounded outline, worn edge, level with the ground."""
    n = 14
    waves = [(k, rng.uniform(0, math.tau), rng.uniform(0.03, 0.09)) for k in (2, 3, 4)]
    long = rng.uniform(1.0, 1.18)
    u0, v0 = rng.random(), rng.random()
    rings = []
    for scale, y in ((1.06, 0.002), (0.98, 0.019), (0.86, 0.025)):
        ring = []
        for k in range(n):
            a = k / n * math.tau
            rr = r * scale * (1 + sum(w * math.sin(m * a + ph) for m, ph, w in waves))
            dx, dz = math.sin(a) * rr * long, math.cos(a) * rr / long
            c, s = math.cos(spin), math.sin(spin)
            px, pz = dx * c + dz * s, -dx * s + dz * c
            ring.append((mesh.vert((at[0] + px, at[1] + y, at[2] + pz)), (u0 + px, v0 + pz)))
        rings.append(ring)
    for low, high in zip(rings, rings[1:]):
        for k in range(n):
            m = (k + 1) % n
            quad = (low[k], low[m], high[m], high[k])
            mesh.face([q[0] for q in quad], "stone", [q[1] for q in quad], True)
    mesh.face([q[0] for q in rings[-1]], "stone", [q[1] for q in rings[-1]], True)


# Lenses and spots where a figure stands (x, z): the undergrowth leaves them clear.
CLEARINGS = (
    (11.6, 6.1), (10.9, 5.5), (12.1, 7.4), (2.4, 4.4), (1.7, 3.3), (0.6, 4.6), (0.5, 4.3), (-0.5, 1.25), (-0.75, 0.85), (-1.1, 1.4),
    (9.3, 6.6), (10.5, 6.3), (1.75, 3.5), (0.9, 3.6), (3.1, 3.7), (3.6, 3.6), (2.4, 4.3), (3.3, 4.3), (2.9, 5.2), (2.9, 5.9), (1.1, 4.6),
    (-1.2, 5.4), (5.0, 2.9), (5.5, 3.4), (4.2, 4.3), (4.5, 4.8), (-2.4, -1.8), (-3.2, -0.8), (1.5, -1.6), (1.2, -0.8), (0.4, -1.5), (-0.4, -1.4), (-0.9, -1.35),
)


def undergrowth(col, mats, ground_y, path_dist) -> int:
    """Painted ferns and seedlings at the foot of the tree and of the hedges. The lawn and the edges
    of the path are kept mown: this is a garden someone tends. One mesh; its name keeps it out of what a foot can meet."""
    rng = random.Random(111)
    mesh = Mesh("ground_tufts")
    tree = LAYOUT["tree"]["at"]
    gx = LAYOUT["gate"]["at"][0]

    def on_floor(x: float, z: float) -> bool:
        """Inside a house or on its terrace."""
        for spec in (LAYOUT["milaHouse"], LAYOUT["ninonHouse"]):
            a = math.radians(spec["yaw"])
            dx, dz = x - spec["at"][0], z - spec["at"][2]
            lx, lz = dx * math.cos(a) - dz * math.sin(a), dx * math.sin(a) + dz * math.cos(a)
            if abs(lx) < spec["size"][0] / 2 + 0.3 and -spec["size"][2] / 2 - 0.2 < lz < spec["size"][2] / 2 + spec["terraceDepth"] + 0.75:
                return True
        return False

    def plant(x: float, z: float, cell: int, size: float) -> int:
        """One card, foot on the ground, leaning back a little, across the view of the lenses."""
        if path_dist(x, z) < 0.62 or on_floor(x, z) or abs(x - gx) < 0.22 or (gx < x < gx + 3.0 and z > -4):
            return 0
        if any(math.hypot(x - cx, z - cz) < 0.55 + size * 0.5 for cx, cz in CLEARINGS):
            return 0
        turn = rng.gauss(0.35, 0.35)
        ax, az = math.cos(turn) * size / 2, -math.sin(turn) * size / 2
        lean = size * rng.uniform(0.05, 0.3)
        y = ground_y(x, z) - 0.015
        bx, bz = -math.sin(turn) * lean, -math.cos(turn) * lean
        phase = rng.random()
        foot, top = (0.0, phase, 0.0, 1.0), (0.4, phase, 0.0, 1.0)
        u = cell / 4
        ua, ub = (u + 0.25, u) if rng.random() < 0.5 else (u, u + 0.25)
        mesh.quad(((x - ax, y, z - az), (x + ax, y, z + az), (x + ax + bx, y + size, z + az + bz), (x - ax + bx, y + size, z - az + bz)), "tufts", ((ua, 0), (ub, 0), (ub, 1), (ua, 1)), (foot, foot, top, top))
        return 1

    count = 0
    for _ in range(26):
        a, r = rng.uniform(0, math.tau), rng.uniform(0.8, 1.35)
        count += plant(tree[0] + math.sin(a) * r, tree[2] + math.cos(a) * r, rng.choice([0, 1, 2, 3]), rng.uniform(0.2, 0.34))
    for _ in range(45):
        count += plant(gx - rng.uniform(0.6, 0.95), rng.uniform(-10, 6.5), rng.choice([1, 2, 3]), rng.uniform(0.28, 0.5))
        count += plant(rng.uniform(-6.4, 7.2), -10.6 + rng.uniform(0.5, 0.95), rng.choice([1, 2, 3]), rng.uniform(0.35, 0.6))
    mesh.build(col, mats)
    return count


def build_set(mats) -> dict:
    """Ground, path, houses, gate, fences and hedges, terrace table, perch."""
    rng = random.Random(11)
    more = random.Random(110)
    col = collection("set")
    info: dict = {}
    path = [Vector((p[0], 0, p[1])) for p in LAYOUT["path"]]

    def path_dist(x: float, z: float) -> float:
        best = 1e9
        for a, b in zip(path, path[1:]):
            ab = b - a
            t = max(0.0, min(1.0, ((x - a.x) * ab.x + (z - a.z) * ab.z) / ab.length_squared))
            best = min(best, math.hypot(x - a.x - ab.x * t, z - a.z - ab.z * t))
        return best

    tree = Vector(LAYOUT["tree"]["at"])
    lane_x = LAYOUT["gate"]["at"][0] + 1.6
    ground = Mesh("ground")
    x0, x1, z0, z1, step = -34, 38, -30, 22, 0.5
    nx, nz = int((x1 - x0) / step), int((z1 - z0) / step)

    def ground_y(x: float, z: float) -> float:
        far = max(0.0, math.hypot(x - 1, z + 1) - 14)
        return 0.012 * far * far * (0.5 + 0.5 * math.sin(x * 0.21 + z * 0.13)) - 0.004 * far

    grid = {}
    for i in range(nx + 1):
        for j in range(nz + 1):
            x, z = x0 + i * step, z0 + j * step
            # The path's edge wanders: grass comes in here, feet have worn it wider there.
            wander = 0.16 * math.sin(x * 2.3 + z * 1.1) + 0.12 * math.sin(z * 3.7 - x * 1.9)
            earth = max(0.0, min(1.0, 1.5 - (path_dist(x, z) + wander * 0.6) / 0.62))
            earth = max(earth, max(0.0, min(1.0, 1.4 - abs(x - lane_x) / 1.5)) if x > LAYOUT["gate"]["at"][0] else 0.0)
            shade = max(0.0, 1 - math.hypot(x - tree.x, z - tree.z) / 5.5) * 0.55
            grid[i, j] = (ground.vert((x, ground_y(x, z), z)), (earth, shade, 0.0, 1.0), (x / 7.0, z / 7.0))
    for i in range(nx):
        for j in range(nz):
            corners = [grid[i, j + 1], grid[i + 1, j + 1], grid[i + 1, j], grid[i, j]]
            ground.face([c[0] for c in corners], "ground", [c[2] for c in corners], True, [c[1] for c in corners])
    ground.build(col, mats)

    props = Mesh("garden")
    # Stepping stones of the path: the ones the night hides (page 1) and the calabash reveals (page 4).
    stones = []
    travelled = 0.0
    for a, b in zip(path, path[1:]):
        seg = (b - a).length
        while travelled < seg:
            p = a.lerp(b, travelled / seg)
            side = Vector((-(b - a).z, 0, (b - a).x)).normalized()
            p += side * rng.uniform(-0.16, 0.16)
            r = rng.uniform(0.2, 0.3)
            spin = rng.random() * 6
            for _ in range(7):
                rng.random()
            stepping_stone(props, more, (p.x, ground_y(p.x, p.z), p.z), r, spin)
            stones.append([round(p.x, 2), round(p.z, 2)])
            travelled += rng.uniform(0.62, 0.78)
        travelled -= seg
    info["stones"] = len(stones)
    info["tufts"] = undergrowth(col, mats, ground_y, path_dist)

    # Gate: two rendered posts and an open leaf of plain vertical bars.
    g = LAYOUT["gate"]
    gx, _, gz = g["at"]
    half = g["width"] / 2
    for s in (-1, 1):
        props.box((gx, 0.7, gz + s * (half + 0.16)), (0.32, 1.4, 0.32), "trim", scale=2)
        props.box((gx, 1.43, gz + s * (half + 0.16)), (0.4, 0.07, 0.4), "slab", scale=2)
    leaf = Mesh("gate_leaf")
    wd, ht = g["width"] - 0.06, g["height"]
    for y in (0.12, ht - 0.03):
        leaf.box((0, y, -wd / 2), (0.04, 0.05, wd), "metal")
    for i in range(9):
        z = -wd * i / 8
        leaf.box((0, ht / 2 + 0.04, z), (0.028, ht - 0.1, 0.028), "metal")
    leaf_obj = leaf.build(col, mats)
    leaf_obj.location = to_blender((gx, 0, gz + half))
    leaf_obj.rotation_euler = (0, 0, math.radians(72))

    # East fence: low rendered wall with a hibiscus hedge behind it; north side: hedge only.
    fe = LAYOUT["fenceEast"]
    for za, zb in ((fe["from"][2], gz - half - 0.32), (gz + half + 0.32, fe["to"][2])):
        props.box((gx, 0.24, (za + zb) / 2), (0.2, 0.48, abs(zb - za)), "trim", scale=2)
        for off, height in ((-0.32, 1.25), (-0.5, 1.05)):
            x = gx + off
            length = abs(zb - za)
            props.quad(((x, 0, zb), (x, 0, za), (x, height, za), (x, height, zb)), "hedge", ((0, 0), (length / 4.5, 0), (length / 4.5, 1), (0, 1)), double=True)
    fn = LAYOUT["fenceNorth"]
    for off, height in ((0.0, 1.5), (0.25, 1.25)):
        z = fn["from"][2] + off
        length = fn["to"][0] - fn["from"][0]
        props.quad(((fn["from"][0], 0, z), (fn["to"][0], 0, z), (fn["to"][0], height, z), (fn["from"][0], height, z)), "hedge", ((0, 0), (length / 4.5, 0), (length / 4.5, 1), (0, 1)), double=True)
    # The rooster's perch behind the north hedge.
    px, py, pz = LAYOUT["perch"]
    props.box((px, py / 2, pz), (0.08, py, 0.08), "wood")
    props.box((px, py - 0.03, pz), (0.7, 0.05, 0.05), "wood")
    props.build(col, mats)

    info["milaHouse"] = house("house_mila", LAYOUT["milaHouse"], "wall_mila", col, mats, True)
    info["ninonHouse"] = house("house_ninon", LAYOUT["ninonHouse"], "wall_ninon", col, mats, False)

    # Terrace table: always there; the breakfast things are a separate object (dawn only).
    spec = LAYOUT["milaHouse"]
    fl = spec["floor"]
    local = (-1.6, fl, spec["size"][2] / 2 + spec["terraceDepth"] / 2)
    table = Mesh("terrace_table").place(spec["at"], spec["yaw"])
    tx, ty, tz = local
    table.box((tx, ty + 0.72, tz), (1.25, 0.04, 0.8), "wood")
    table.box((tx, ty + 0.62, tz), (1.31, 0.2, 0.86), "cloth", skip="yY")
    table.box((tx, ty + 0.745, tz), (1.31, 0.012, 0.86), "cloth")
    for sx in (-1, 1):
        for sz in (-1, 1):
            table.box((tx + sx * 0.55, ty + 0.35, tz + sz * 0.33), (0.05, 0.7, 0.05), "wood")
    seats = [(tx - 0.3, tz + 0.72, 0), (tx + 0.35, tz + 0.72, 0), (tx - 0.95, tz, 1)]
    for cx, cz, turned in seats:
        table.box((cx, ty + 0.44, cz), (0.42, 0.04, 0.42), "wood")
        for sx in (-1, 1):
            for sz in (-1, 1):
                table.box((cx + sx * 0.18, ty + 0.22, cz + sz * 0.18), (0.04, 0.44, 0.04), "wood")
        back = (cx - 0.2, ty + 0.72, cz) if turned else (cx, ty + 0.72, cz + 0.2)
        table.box(back, (0.04, 0.52, 0.42) if turned else (0.42, 0.52, 0.04), "wood")
    table.build(col, mats)
    food = Mesh("breakfast").place(spec["at"], spec["yaw"])
    top = ty + 0.752
    for cx, cz in ((tx - 0.3, tz + 0.2), (tx + 0.3, tz + 0.2), (tx - 0.42, tz - 0.12)):
        food.lathe((cx, top, cz), [(0.0, 0.0), (0.035, 0.0), (0.045, 0.07), (0.04, 0.07), (0.03, 0.012), (0.0, 0.012)], "ceramic", 12)
    food.lathe((tx + 0.12, top, tz - 0.12), [(0.0, 0.0), (0.13, 0.0), (0.15, 0.02), (0.0, 0.02)], "ceramic", 16)
    food.lathe((tx + 0.12, top + 0.02, tz - 0.12), [(0.0, 0.0), (0.09, 0.0), (0.1, 0.035), (0.06, 0.075), (0.0, 0.08)], "bread", 12)
    food.lathe((tx + 0.42, top, tz - 0.16), [(0.0, 0.0), (0.06, 0.0), (0.075, 0.1), (0.06, 0.2), (0.045, 0.24), (0.05, 0.26), (0.04, 0.26), (0.0, 0.03)], "ceramic", 14)
    food.build(col, mats)
    info["table"] = list(yaw_point((tx, top, tz), spec["yaw"], spec["at"]))
    info["seats"] = [list(yaw_point((cx, ty, cz), spec["yaw"], spec["at"])) for cx, cz, _ in seats]
    return info


# =========================================================================================== props


def build_props(mats) -> dict:
    """Hero calabash, Man Ninon's lantern and the rooster (rigged, two clips)."""
    col = collection("props")
    gourd = Mesh("gourd_hero")
    add_gourd(gourd, Vector((0, 0, 0)), 0.105, WHITE, 24)
    gourd.build(col, mats)

    lamp = Mesh("lamp")
    lamp.lathe((0, -0.3, 0), [(0.0, 0.0), (0.06, 0.0), (0.065, 0.03), (0.04, 0.06), (0.045, 0.075)], "lamp_metal", 12)
    lamp.lathe((0, -0.3, 0), [(0.04, 0.075), (0.055, 0.12), (0.05, 0.19), (0.032, 0.22)], "lamp_glass", 12)
    lamp.lathe((0, -0.3, 0), [(0.036, 0.22), (0.045, 0.23), (0.02, 0.26), (0.0, 0.265)], "lamp_metal", 12)
    arc = [(math.sin(a) * 0.075, -0.07 - math.cos(a) * -0.07 - 0.0, 0.0) for a in [i / 10 * math.pi - math.pi / 2 for i in range(11)]]
    arc = [(math.cos(t) * 0.075, -0.3 + 0.12 + math.sin(t) * 0.18, 0.0) for t in [i / 10 * math.pi for i in range(11)]]
    lamp.tube(arc, [0.004] * 11, "lamp_metal", 5, cap=False)
    lamp.build(col, mats)

    # Rooster, feet at the origin, facing +x.
    r = Mesh("rooster")
    body = [(0.0, -0.14), (0.05, -0.13), (0.085, -0.07), (0.095, 0.0), (0.08, 0.07), (0.045, 0.12), (0.0, 0.13)]
    rings = r.lathe((0, 0.25, 0), body, "rooster", 12, axis="z")
    for ring in rings:
        r.skin(ring, {"body": 1.0})
    # Lathe about +z: turn the body so its long axis runs along x.
    for ring in rings:
        for i in ring:
            v = r.verts[i]
            r.verts[i] = Vector((v.z, v.y, -v.x))
    neck = [(0.09, 0.3, 0), (0.13, 0.36, 0), (0.15, 0.42, 0)]
    rings = r.tube(neck, [0.05, 0.04, 0.034], "rooster", 8, cap=False)
    r.skin(rings[0], {"body": 1.0})
    r.skin(rings[1], {"neck": 1.0})
    r.skin(rings[2], {"head": 1.0})
    first = len(r.verts)
    r.lathe((0.155, 0.4, 0), [(0.0, 0.0), (0.03, 0.01), (0.04, 0.04), (0.03, 0.07), (0.0, 0.08)], "rooster", 10)
    r.tube([(0.185, 0.445, 0), (0.24, 0.43, 0)], [0.014, 0.002], "rooster_beak", 5, cap=False)
    for k in range(4):
        x = 0.125 + k * 0.022
        r.quad(((x, 0.475, 0), (x + 0.03, 0.475, 0), (x + 0.022, 0.515 - abs(k - 1.2) * 0.008, 0), (x + 0.004, 0.51, 0)), "rooster_red", double=True)
    r.quad(((0.175, 0.385, 0), (0.2, 0.42, 0), (0.185, 0.43, 0), (0.165, 0.41, 0)), "rooster_red", double=True)
    r.skin(range(first, len(r.verts)), {"head": 1.0})
    first = len(r.verts)
    for k in range(7):
        a = (k - 3) * 0.2
        base = Vector((-0.11, 0.3, a * 0.05))
        mid = base + Vector((-0.12, 0.16 + 0.03 * abs(k - 3), a * 0.25))
        end = mid + Vector((-0.11, -0.04 - 0.02 * abs(k - 3), a * 0.3))
        r.tube([base, mid, end], [0.022, 0.02, 0.004], "rooster_tail", 5, cap=False, squash=1.0)
    r.skin(range(first, len(r.verts)), {"tail": 1.0})
    first = len(r.verts)
    for s in (-1, 1):
        r.tube([(0.0, 0.15, s * 0.04), (0.01, 0.0, s * 0.045)], [0.008, 0.007], "rooster_beak", 5, cap=False)
        r.quad(((-0.08, 0.2, s * 0.09), (0.06, 0.2, s * 0.095), (0.05, 0.31, s * 0.085), (-0.09, 0.29, s * 0.08))[:: -s], "rooster_tail", double=True)
    r.skin(range(first, len(r.verts)), {"body": 1.0})
    obj = r.build(col, mats)
    arm_data = bpy.data.armatures.new("rig_rooster")
    arm = bpy.data.objects.new("rig_rooster", arm_data)
    col.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    spec = {"body": ((0, 0.16, 0), (0, 0.3, 0), None), "neck": ((0.09, 0.3, 0), (0.14, 0.39, 0), "body"), "head": ((0.14, 0.39, 0), (0.16, 0.47, 0), "neck"), "tail": ((-0.1, 0.3, 0), (-0.22, 0.42, 0), "body")}
    for name, (head, tail, parent) in spec.items():
        bone = arm_data.edit_bones.new(name)
        bone.head, bone.tail = to_blender(head), to_blender(tail)
        if parent:
            bone.parent = arm_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.parent = arm
    obj.modifiers.new("Armature", "ARMATURE").object = arm
    arm.animation_data_create()
    z_axis = Vector((0, 0, 1))  # web-engine z: the rooster nods and stretches in its x-y plane

    def clip(name: str, seconds: float, pose) -> None:
        action = bpy.data.actions.new(name)
        arm.animation_data.action = action
        frames = int(seconds * FPS)
        for frame in range(0, frames + 1, 2):
            t = frame / frames
            for bone, angle in pose(t).items():
                pb = arm.pose.bones[bone]
                pb.rotation_mode = "QUATERNION"
                local = pb.bone.matrix_local.to_3x3().inverted() @ Vector(to_blender(z_axis))
                pb.rotation_quaternion = Quaternion(local, angle)
                pb.keyframe_insert("rotation_quaternion", frame=frame + 1)
        track = arm.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 1, action)
        arm.animation_data.action = None

    def stir(t: float) -> dict[str, float]:
        k = math.sin(t * math.pi) ** 2
        return {"body": 0.08 * k * math.sin(t * 18), "neck": -0.25 * k, "head": 0.3 * k * math.sin(t * 9), "tail": 0.25 * k * math.sin(t * 14)}

    def crow(t: float) -> dict[str, float]:
        up = math.sin(min(1.0, t / 0.35) * math.pi / 2) * (1 - max(0.0, (t - 0.8) / 0.2) ** 2)
        return {"body": 0.28 * up, "neck": 0.5 * up, "head": 0.55 * up + 0.05 * up * math.sin(t * 40), "tail": -0.3 * up}

    clip("rooster_stir", 1.5, stir)
    clip("rooster_crow", 2.5, crow)
    return {"gourdRadius": 0.105, "gourdStem": 0.035}


def export(name: str, cols: list[str], out: Path = OUT) -> None:
    """Exports the named collections as one GLB (no cameras, no lights, NLA tracks as clips)."""
    bpy.ops.object.select_all(action="DESELECT")
    for cname in cols:
        for obj in bpy.data.collections[cname].all_objects:
            obj.select_set(True)
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out / f"{name}.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_materials="EXPORT",
        export_image_format="NONE",
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_frame_range=False,
        export_force_sampling=True,
        export_skins=True,
        export_cameras=False,
        export_lights=False,
    )


def main() -> None:
    """Builds every asset, exports the GLB files and writes the build report."""
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS
    bpy.context.scene.unit_settings.system = "METRIC"
    mats = make_materials()
    report = {"tree": build_tree(mats), "set": build_set(mats), "props": build_props(mats)}
    export("tree", ["tree"], GARDEN / "glb")
    export("set", ["set"])
    export("props", ["props"])
    (BOOK / "world/assets.json").write_text(json.dumps(report, indent=2) + "\n")
    fruits = {
        "gourds": report["tree"]["gourds"],
        "gourdRadius": report["props"]["gourdRadius"],
        "gourdStem": report["props"]["gourdStem"],
    }
    (GARDEN / "tree.json").write_text(json.dumps(fruits, indent=2) + "\n")
    if "--blend" in argv:
        blend = ROOT / "art/mila-calebassier/blend/mila_calebassier.blend"
        blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    stats = {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"}
    print("BUILD_OK", json.dumps(stats))


if __name__ == "__main__":
    main()
