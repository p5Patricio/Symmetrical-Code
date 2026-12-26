"""Procedural flower toolkit for Blender 5.3 (headless, data API only).

Every flower is assembled from numpy-generated parts:
  - petals: parametric sheets placed in whorls/spirals, with a "Bud" shape key
            (basis = full bloom, key = closed bud) so the web can scrub the bloom;
  - tubes:  stems, filaments, pistils (swept circles along a polyline);
  - lathes: receptacles, seed pods, centers (a 2D profile revolved around Z).

Conventions: Blender Z-up, 1 unit = 1 dm (so a flower is ~1-3 units tall), flower
facing +Z. Every part gets UVs, a "Col" color attribute (gradient), and the
custom attributes "_t" (0 at the petal base -> 1 at the tip, used by the web
shader to bend tips toward the cursor) and "_seed" (per-petal random in [0,1)).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, replace

import bpy
import numpy as np

GOLDEN_ANGLE = math.pi * (3.0 - math.sqrt(5.0))


# ---------------------------------------------------------------------------
# Color helpers
# ---------------------------------------------------------------------------

def hex_rgb(h: str) -> np.ndarray:
    h = h.lstrip("#")
    srgb = np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])
    # sRGB -> linear, because Blender color attributes (FLOAT_COLOR) are linear.
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def ramp(stops: list[tuple[float, str]], x: np.ndarray) -> np.ndarray:
    """Piecewise-linear color ramp. stops: [(pos, '#hex'), ...] sorted by pos."""
    pos = np.array([p for p, _ in stops])
    cols = np.array([hex_rgb(c) for _, c in stops])
    x = np.clip(x, pos[0], pos[-1])
    out = np.empty((x.size, 3))
    for ch in range(3):
        out[:, ch] = np.interp(x.ravel(), pos, cols[:, ch])
    return out


# ---------------------------------------------------------------------------
# Mesh assembly
# ---------------------------------------------------------------------------

@dataclass
class Part:
    """Accumulates vertices/faces for one mesh object (one material)."""

    name: str
    material: str
    verts: list[np.ndarray] = field(default_factory=list)
    bud: list[np.ndarray] = field(default_factory=list)  # same shape as verts, or empty
    faces: list[np.ndarray] = field(default_factory=list)
    uvs: list[np.ndarray] = field(default_factory=list)  # per-vertex (u, v)
    cols: list[np.ndarray] = field(default_factory=list)  # per-vertex linear rgb
    t: list[np.ndarray] = field(default_factory=list)
    seed: list[np.ndarray] = field(default_factory=list)
    count: int = 0

    def add(self, verts, faces, uvs, cols, t=None, seed=0.0, bud=None):
        n = len(verts)
        self.verts.append(np.asarray(verts, dtype=np.float64))
        self.bud.append(np.asarray(bud if bud is not None else verts, dtype=np.float64))
        self.faces.append(np.asarray(faces, dtype=np.int64) + self.count)
        self.uvs.append(np.asarray(uvs, dtype=np.float64))
        self.cols.append(np.asarray(cols, dtype=np.float64))
        self.t.append(np.zeros(n) if t is None else np.asarray(t, dtype=np.float64))
        self.seed.append(np.full(n, seed))
        self.count += n

    def has_bud(self) -> bool:
        return any(not np.allclose(v, b) for v, b in zip(self.verts, self.bud))


def build_object(part: Part, collection, materials: dict) -> bpy.types.Object:
    verts = np.concatenate(part.verts)
    faces = np.concatenate(part.faces)
    me = bpy.data.meshes.new(part.name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set("co", verts.astype(np.float32).ravel())
    nf = len(faces)
    me.loops.add(nf * 4)
    me.loops.foreach_set("vertex_index", faces.astype(np.int32).ravel())
    me.polygons.add(nf)
    me.polygons.foreach_set("loop_start", np.arange(0, nf * 4, 4, dtype=np.int32))
    me.update(calc_edges=True)
    me.validate(clean_customdata=False)

    loop_vi = faces.ravel()
    uv = np.concatenate(part.uvs)[loop_vi]
    uvl = me.uv_layers.new(name="UVMap")
    uvl.data.foreach_set("uv", uv.astype(np.float32).ravel())

    col = np.concatenate(part.cols)
    rgba = np.concatenate([col, np.ones((len(col), 1))], axis=1)
    ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    ca.data.foreach_set("color", rgba.astype(np.float32).ravel())
    me.color_attributes.active_color = ca
    me.color_attributes.render_color_index = me.color_attributes.active_color_index

    for attr, data in (("_t", part.t), ("_seed", part.seed)):
        a = me.attributes.new(attr, "FLOAT", "POINT")
        a.data.foreach_set("value", np.concatenate(data).astype(np.float32))

    me.polygons.foreach_set("use_smooth", np.ones(nf, dtype=bool))
    me.materials.append(materials[part.material])

    ob = bpy.data.objects.new(part.name, me)
    collection.objects.link(ob)

    if part.has_bud():
        ob.shape_key_add(name="Basis", from_mix=False)
        key = ob.shape_key_add(name="Bud", from_mix=False)
        key.data.foreach_set("co", np.concatenate(part.bud).astype(np.float32).ravel())
        key.value = 0.0
    return ob


# ---------------------------------------------------------------------------
# Petal sheet
# ---------------------------------------------------------------------------

@dataclass
class PetalShape:
    """Pose-dependent shape of a petal; interpolated between bud and bloom."""

    tilt: float = 0.6         # angle from the vertical axis at the base (rad)
    curl: float = 0.4         # extra bend accumulated toward the tip (rad, + = outward)
    curl_power: float = 2.0   # where the curl concentrates (higher = nearer the tip)
    cup: float = 0.9          # wrap angle of the petal edge around its midline (rad)
    twist: float = 0.0        # twist around the petal's own axis (rad)

    def lerp(self, other: "PetalShape", k: float) -> "PetalShape":
        return PetalShape(*[a + (b - a) * k for a, b in zip(
            (self.tilt, self.curl, self.curl_power, self.cup, self.twist),
            (other.tilt, other.curl, other.curl_power, other.cup, other.twist))])


@dataclass
class PetalSpec:
    length: float = 1.0
    width: float = 0.5
    width_peak: float = 0.55   # where along the length the petal is widest (0..1)
    tip: float = 1.0           # >1 sharper tip, <1 rounder
    base_width: float = 0.08   # claw width as a fraction of `width`
    notch: float = 0.0         # heart-shaped tip notch depth (sakura)
    ruffle: float = 0.0        # edge waviness amplitude (length units)
    ruffle_freq: float = 6.0
    midrib: float = 0.0        # crease depth along the center line
    nu: int = 13
    nv: int = 22
    colors: list = field(default_factory=lambda: [(0.0, "#ffffff"), (1.0, "#ffffff")])
    edge_colors: list | None = None  # optional ramp blended toward the edges
    bloom: PetalShape = field(default_factory=PetalShape)
    bud: PetalShape = field(default_factory=lambda: PetalShape(tilt=0.12, curl=0.0, cup=1.6))


def _width_profile(spec: PetalSpec, t: np.ndarray) -> np.ndarray:
    a = math.log(0.5) / math.log(max(1e-3, min(0.999, spec.width_peak)))
    body = np.sin(np.pi * np.clip(t, 0, 1) ** a) ** spec.tip
    w = spec.width * np.maximum(body, spec.base_width * (1 - t) ** 2)
    return w


# Petal grid density multiplier, set by build.py --density. Odd column counts keep
# a vertex row on the midrib.
DENSITY = 1.0


def _scaled(n: int, odd: bool) -> int:
    if DENSITY == 1.0:
        return n
    if odd:
        return max(3, int(round((n - 1) * DENSITY / 2)) * 2 + 1)
    return max(2, int(round((n - 1) * DENSITY)) + 1)


def scaled_grid(nu: int, nv: int) -> tuple[int, int]:
    """Grid size after the density multiplier, for species with their own petal builders."""
    return _scaled(nu, odd=True), _scaled(nv, odd=False)


def grid_size(spec: "PetalSpec") -> tuple[int, int]:
    """(nu, nv) actually used for a petal grid after the density multiplier."""
    return scaled_grid(spec.nu, spec.nv)


def petal_sheet(spec: PetalSpec, shape: PetalShape, rng: np.random.Generator | None = None,
                jitter: np.ndarray | None = None):
    """Return (verts[nv*nu,3], faces, uv, t) in the petal's local frame.

    Local frame: base at origin, the petal rises along +Z, width along X, and its
    back faces +Y (outward). `shape.tilt` leans it toward +Y.
    """
    nu, nv = grid_size(spec)
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    L = spec.length
    ds = L / (nv - 1)

    # Centerline in the YZ plane: angle from vertical grows with curl.
    alpha = shape.tilt + shape.curl * t ** shape.curl_power
    cy = np.concatenate([[0.0], np.cumsum(np.sin(alpha[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.cos(alpha[:-1]) * ds)])
    # Outward normal of the centerline (perpendicular to the tangent).
    ny, nz = np.cos(alpha), -np.sin(alpha)

    half_w = _width_profile(spec, t) / 2.0
    if spec.notch > 0:
        # Pull the tip center down to carve a heart-shaped notch.
        notch = spec.notch * L * np.exp(-((u[None, :]) ** 2) / 0.08) * np.clip((t[:, None] - 0.82) / 0.18, 0, 1) ** 2
    else:
        notch = np.zeros((nv, nu))

    # Roll the cross-section onto a circle: `cup` is the wrap angle (rad) at the
    # petal edge, so strong cupping curls the sheet instead of folding it through.
    xn = u[None, :]
    wrap = max(shape.cup, 1e-4)
    R = half_w[:, None] / wrap
    X = R * np.sin(xn * wrap)
    inward = R * (1.0 - np.cos(xn * wrap))
    inward -= spec.midrib * L * np.exp(-(xn ** 2) / 0.18) * np.sin(np.pi * t[:, None])
    if spec.ruffle:
        phase = 0.0 if rng is None else rng.uniform(0, 2 * np.pi)
        inward += spec.ruffle * L * np.sin(spec.ruffle_freq * np.pi * xn + phase) * (np.abs(xn) ** 1.5) * t[:, None] ** 1.2
    if jitter is not None:
        inward += jitter
    # Move points back along the centerline for the notch.
    s_shift = -notch
    Y = cy[:, None] - inward * ny[:, None] + s_shift * np.sin(alpha)[:, None]
    Z = cz[:, None] - inward * nz[:, None] + s_shift * np.cos(alpha)[:, None]

    if shape.twist:
        ang = shape.twist * t[:, None]
        # Twist the cross-section around the centerline (approximate, in X/Y).
        dx, dy = X, Y - cy[:, None]
        X = dx * np.cos(ang) - dy * np.sin(ang)
        Y = cy[:, None] + dx * np.sin(ang) + dy * np.cos(ang)

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    uv = np.stack(np.meshgrid((u + 1) / 2, t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nu)
    return verts, np.array(faces), uv, tt


def place(verts: np.ndarray, azimuth: float, radius: float = 0.0, height: float = 0.0,
          roll: float = 0.0) -> np.ndarray:
    """Rotate a local petal around Z to `azimuth` and push it out by `radius`."""
    v = verts.copy()
    if roll:
        c, s = math.cos(roll), math.sin(roll)
        v[:, 0], v[:, 2] = v[:, 0] * c - v[:, 2] * s, v[:, 0] * s + v[:, 2] * c
    v[:, 1] += radius
    v[:, 2] += height
    # Local +Y (outward) must point to `azimuth`: rotate by (azimuth - 90deg).
    a = azimuth - math.pi / 2
    c, s = math.cos(a), math.sin(a)
    x, y = v[:, 0].copy(), v[:, 1].copy()
    v[:, 0] = x * c - y * s
    v[:, 1] = x * s + y * c
    return v


def petal_colors(spec: PetalSpec, uv: np.ndarray, shade: float = 1.0) -> np.ndarray:
    col = ramp(spec.colors, uv[:, 1])
    if spec.edge_colors:
        edge = np.abs(uv[:, 0] * 2 - 1) ** 2
        col = col * (1 - edge[:, None]) + ramp(spec.edge_colors, uv[:, 1]) * edge[:, None]
    return col * shade


def add_whorl(part: Part, spec: PetalSpec, count: int, *, radius=0.0, height=0.0,
              offset=0.0, bloom_k=1.0, bud_k=1.0, size_jitter=0.06, angle_jitter=0.05,
              spiral=False, rng=None, shade=1.0, bud_radius=None):
    """Add `count` petals around the axis; spiral=True uses the golden angle."""
    rng = rng or np.random.default_rng(7)
    for i in range(count):
        az = offset + (i * GOLDEN_ANGLE if spiral else i * 2 * math.pi / count)
        az += rng.normal(0, angle_jitter)
        s = 1.0 + rng.normal(0, size_jitter)
        sp = replace(spec, length=spec.length * s, width=spec.width * s)
        open_shape = spec.bud.lerp(spec.bloom, bloom_k)
        bud_shape = spec.bud.lerp(spec.bloom, 1 - bud_k)
        open_shape = replace(open_shape, tilt=open_shape.tilt + rng.normal(0, 0.04))
        seed = float(rng.random())
        jitter_rng = np.random.default_rng(int(seed * 1e6))
        v_open, faces, uv, tt = petal_sheet(sp, open_shape, jitter_rng)
        v_bud, _, _, _ = petal_sheet(sp, bud_shape, np.random.default_rng(int(seed * 1e6)))
        part.add(place(v_open, az, radius, height), faces, uv, petal_colors(sp, uv, shade),
                 tt, seed, bud=place(v_bud, az, radius * 0.6 if bud_radius is None else bud_radius, height))


# ---------------------------------------------------------------------------
# Tubes and lathes
# ---------------------------------------------------------------------------

def tube(path: np.ndarray, radii, sides: int = 8, cap: bool = True):
    """Sweep a circle along `path` (N,3). Returns verts, faces, uv, t."""
    path = np.asarray(path, dtype=np.float64)
    n = len(path)
    radii = np.broadcast_to(np.asarray(radii, dtype=np.float64), (n,))
    tang = np.gradient(path, axis=0)
    tang /= np.linalg.norm(tang, axis=1, keepdims=True) + 1e-12
    ref = np.array([0.0, 0.0, 1.0]) if abs(tang[0][2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    normal = np.cross(tang[0], ref)
    normal /= np.linalg.norm(normal)
    verts, uvs = [], []
    ang = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    for k in range(n):
        # Parallel transport the frame to avoid twisting.
        normal = normal - tang[k] * np.dot(normal, tang[k])
        normal /= np.linalg.norm(normal) + 1e-12
        binorm = np.cross(tang[k], normal)
        ring = path[k] + radii[k] * (np.cos(ang)[:, None] * normal + np.sin(ang)[:, None] * binorm)
        verts.append(ring)
        uvs.append(np.stack([ang / (2 * np.pi), np.full(sides, k / (n - 1))], axis=1))
    verts = np.concatenate(verts)
    uvs = np.concatenate(uvs)
    faces = []
    for k in range(n - 1):
        for i in range(sides):
            a, b = k * sides + i, k * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    t = np.repeat(np.linspace(0, 1, n), sides)
    if cap:
        # Close the end with a fan collapsed to the last ring's center point.
        center = path[-1] + tang[-1] * radii[-1] * 0.6
        ci = len(verts)
        verts = np.vstack([verts, center])
        uvs = np.vstack([uvs, [0.5, 1.0]])
        t = np.append(t, 1.0)
        last = (n - 1) * sides
        for i in range(sides):
            faces.append((last + i, last + (i + 1) % sides, ci, ci))
    return verts, np.array(faces), uvs, t


def lathe(profile: list[tuple[float, float]], segments: int = 48):
    """Revolve [(radius, z), ...] around Z. Returns verts, faces, uv, t."""
    prof = np.asarray(profile, dtype=np.float64)
    m = len(prof)
    ang = np.linspace(0, 2 * np.pi, segments, endpoint=False)
    verts = np.stack([
        (prof[:, 0][:, None] * np.cos(ang)[None, :]),
        (prof[:, 0][:, None] * np.sin(ang)[None, :]),
        np.repeat(prof[:, 1][:, None], segments, axis=1),
    ], axis=-1).reshape(-1, 3)
    faces = []
    for k in range(m - 1):
        for i in range(segments):
            a, b = k * segments + i, k * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    uv = np.stack(np.meshgrid(ang / (2 * np.pi), np.linspace(0, 1, m)), axis=-1).reshape(-1, 2)
    t = np.repeat(np.linspace(0, 1, m), segments)
    return verts, np.array(faces), uv, t


def curve(points, samples: int = 16) -> np.ndarray:
    """Catmull-Rom through control points -> dense polyline."""
    p = np.asarray(points, dtype=np.float64)
    p = np.vstack([p[0] * 2 - p[1], p, p[-1] * 2 - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for s in np.linspace(0, 1, samples, endpoint=False):
            s2, s3 = s * s, s * s * s
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s2
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * s3))
    out.append(p[-2])
    return np.array(out)


# ---------------------------------------------------------------------------
# Materials (Cycles stills; the web rebuilds its own materials from attributes)
# ---------------------------------------------------------------------------

def petal_material(name: str, *, subsurface=0.25, sheen=0.35, roughness=0.42,
                   translucency=0.25, coat=0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Subsurface Weight"].default_value = subsurface
    bsdf.inputs["Subsurface Scale"].default_value = 0.02
    bsdf.inputs["Sheen Weight"].default_value = sheen
    bsdf.inputs["Sheen Roughness"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = coat
    # Thin petals glow when backlit: mix in a translucent lobe tinted by the color.
    trans = nt.nodes.new("ShaderNodeBsdfTranslucent")
    nt.links.new(attr.outputs["Color"], trans.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = translucency
    nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
    nt.links.new(trans.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    # Fine veins as bump from a stretched wave texture along the petal (UV v).
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 18.0
    wave.inputs["Distortion"].default_value = 3.0
    wave.inputs["Detail"].default_value = 2.0
    uvn = nt.nodes.new("ShaderNodeUVMap")
    nt.links.new(uvn.outputs["UV"], wave.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def solid_material(name: str, *, roughness=0.55, sheen=0.0, subsurface=0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Sheen Weight"].default_value = sheen
    bsdf.inputs["Subsurface Weight"].default_value = subsurface
    bsdf.inputs["Subsurface Scale"].default_value = 0.01
    return mat


# ---------------------------------------------------------------------------
# Scene, render, export
# ---------------------------------------------------------------------------

def reset_scene() -> bpy.types.Collection:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.scale_length = 1.0
    col = bpy.data.collections.new("Flower")
    scene.collection.children.link(col)
    return col


def frame_bounds(objects) -> tuple[np.ndarray, np.ndarray]:
    pts = []
    for ob in objects:
        co = np.empty(len(ob.data.vertices) * 3, dtype=np.float32)
        ob.data.vertices.foreach_get("co", co)
        pts.append(co.reshape(-1, 3))
    pts = np.concatenate(pts)
    return pts.min(axis=0), pts.max(axis=0)


def setup_studio(objects, *, frame=None, elevation_deg=42.0, azimuth_deg=-35.0, lens=70.0,
                 key_color=(1.0, 0.96, 0.9), rim_color=(0.75, 0.85, 1.0)):
    scene = bpy.context.scene
    lo, hi = frame_bounds(frame or objects)
    center = (lo + hi) / 2
    size = float(np.linalg.norm(hi - lo))

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = lens
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    el, az = math.radians(elevation_deg), math.radians(azimuth_deg)
    dist = size * 1.05 * (lens / 50.0)
    direction = np.array([math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el)])
    cam.location = center + direction * dist
    look = center - np.array(cam.location)
    cam.rotation_euler = _look_rotation(look)
    scene.camera = cam

    def area(name, loc, energy, color, sz):
        ld = bpy.data.lights.new(name, "AREA")
        ld.energy = energy * size * size
        ld.color = color
        ld.size = sz * size
        lo_ = bpy.data.objects.new(name, ld)
        lo_.location = center + np.array(loc) * size
        lo_.rotation_euler = _look_rotation(center - np.array(lo_.location))
        scene.collection.objects.link(lo_)

    area("Key", (-1.1, -1.2, 1.4), 38, key_color, 0.9)
    area("Fill", (1.4, -0.8, 0.5), 9, (0.95, 0.95, 1.0), 1.2)
    area("Rim", (0.4, 1.5, 1.1), 55, rim_color, 0.6)
    area("Under", (0.0, -0.4, -1.2), 4, key_color, 1.0)

    world = bpy.data.worlds.new("World")
    world.color = (0.02, 0.022, 0.03)
    scene.world = world
    return cam


def _look_rotation(direction):
    from mathutils import Vector
    return Vector(direction).to_track_quat("-Z", "Y").to_euler()


def render_still(path: str, *, res=1200, samples=192):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "CUDA"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "CUDA"
        scene.cycles.device = "GPU"
    except TypeError:
        scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    try:
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def export_glb(path: str, objects):
    for ob in bpy.context.scene.objects:
        ob.select_set(ob in objects)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_attributes=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_morph=True,
        export_morph_normal=False,  # the bud pose shades fine with the open normals
        export_materials="PLACEHOLDER",
        export_cameras=False,
        export_lights=False,
    )
    compact_glb(path)


_COMPONENTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
_DTYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}


def compact_glb(path: str):
    """Shrink vertex data in place with KHR_mesh_quantization (loaded natively by three):
    COLOR_0 -> normalized uint8, NORMAL -> normalized int8 (padded to 4 bytes),
    TEXCOORD_0 -> normalized uint16. Every buffer view is rewritten tightly packed."""
    import json as _json
    import struct

    raw = open(path, "rb").read()
    jlen = struct.unpack_from("<I", raw, 12)[0]
    gltf = _json.loads(raw[20:20 + jlen])
    blen = struct.unpack_from("<I", raw, 20 + jlen)[0]
    binary = raw[28 + jlen:28 + jlen + blen]
    views = gltf["bufferViews"]

    def read(view_index, offset, count, ctype, kind):
        view = views[view_index]
        n = _COMPONENTS[kind]
        dtype = np.dtype(_DTYPES[ctype])
        stride = view.get("byteStride", dtype.itemsize * n)
        start = view.get("byteOffset", 0) + offset
        rows = [np.frombuffer(binary, dtype, n, start + i * stride) for i in range(count)] \
            if stride != dtype.itemsize * n else None
        if rows is not None:
            return np.array(rows)
        return np.frombuffer(binary, dtype, count * n, start).reshape(count, n)

    convert = {}
    for mesh in gltf["meshes"]:
        for prim in mesh["primitives"]:
            for name, acc in prim["attributes"].items():
                if name in ("COLOR_0", "NORMAL", "TEXCOORD_0"):
                    convert[acc] = name

    out = bytearray()
    new_views = []

    def emit(data: bytes, stride=None, target=None):
        while len(out) % 4:
            out.append(0)
        view = {"buffer": 0, "byteOffset": len(out), "byteLength": len(data)}
        if stride:
            view["byteStride"] = stride
        if target:
            view["target"] = target
        out.extend(data)
        new_views.append(view)
        return len(new_views) - 1

    for index, acc in enumerate(gltf["accessors"]):
        kind, ctype, count = acc["type"], acc["componentType"], acc["count"]
        if "bufferView" in acc:
            target = views[acc["bufferView"]].get("target")
            data = read(acc["bufferView"], acc.get("byteOffset", 0), count, ctype, kind)
            name = convert.get(index)
            if name == "COLOR_0" and ctype in (5126, 5123):
                scale = 255.0 if ctype == 5126 else 255.0 / 65535.0
                q = np.clip(np.round(data.astype(np.float64) * scale), 0, 255).astype(np.uint8)
                acc.update(componentType=5121, normalized=True)
                acc["bufferView"] = emit(q.tobytes(), stride=4, target=target)
            elif name == "NORMAL" and ctype == 5126:
                q = np.zeros((count, 4), np.int8)
                q[:, :3] = np.clip(np.round(data * 127.0), -127, 127)
                acc.update(componentType=5120, normalized=True)
                acc["bufferView"] = emit(q.tobytes(), stride=4, target=target)
                acc.pop("min", None), acc.pop("max", None)
            elif name == "TEXCOORD_0" and ctype == 5126 and data.min() >= 0 and data.max() <= 1:
                q = np.round(data * 65535.0).astype(np.uint16)
                acc.update(componentType=5123, normalized=True)
                acc["bufferView"] = emit(q.tobytes(), stride=4, target=target)
                acc.pop("min", None), acc.pop("max", None)
            else:
                stride = data.dtype.itemsize * _COMPONENTS[kind]
                acc["bufferView"] = emit(np.ascontiguousarray(data).tobytes(),
                                         stride=stride if target == 34962 and stride % 4 == 0 else None,
                                         target=target)
            acc.pop("byteOffset", None)
        sparse = acc.get("sparse")
        if sparse:
            for key, ctype_key, kind_key in (("indices", sparse["indices"]["componentType"], "SCALAR"),
                                             ("values", ctype, kind)):
                part = sparse[key]
                data = read(part["bufferView"], part.get("byteOffset", 0), sparse["count"], ctype_key, kind_key)
                part["bufferView"] = emit(np.ascontiguousarray(data).tobytes())
                part.pop("byteOffset", None)

    gltf["bufferViews"] = new_views
    while len(out) % 4:
        out.append(0)
    gltf["buffers"] = [{"byteLength": len(out)}]
    for key in ("extensionsUsed", "extensionsRequired"):
        names = set(gltf.get(key, [])) | {"KHR_mesh_quantization"}
        gltf[key] = sorted(names)
    js = _json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(path, "wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, total))
        fh.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        fh.write(struct.pack("<II", len(out), 0x004E4942) + bytes(out))
