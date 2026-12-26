"""Sunflower (Helianthus annuus): web & mobile development service.

Real reference: 21-34 golden-yellow ray florets in 2 slightly offset rows;
large central disc packed with hundreds of tiny disc florets in a Vogel /
golden-angle Fibonacci spiral (deep espresso-brown unopened center surrounded
by a glowing ring of amber-gold blooming florets); imbricated green phyllaries
(bracts) cupping behind the rays; thick hairy green stem with one large
cordate (heart-shaped) serrated leaf.
"""

from __future__ import annotations

import math

import bpy
import numpy as np

import flora as F

PALETTE = {
    "ray_deep": "#b05200",
    "ray_base": "#dd8200",
    "ray_mid": "#f5b800",
    "ray_bright": "#ffc60a",
    "ray_tip": "#ffd23f",
    "disc_void": "#120904",
    "disc_dark": "#1d1007",
    "disc_center": "#2b1a0e",
    "disc_bronze": "#703208",
    "disc_amber": "#d97804",
    "disc_pollen": "#ffbc14",
    "bract_dark": "#1f4214",
    "bract_mid": "#34631e",
    "bract_tip": "#4b7d29",
    "stem_dark": "#2a501a",
    "stem_light": "#4d7a2d",
    "hair": "#b9cf96",
    "leaf_dark": "#224a17",
    "leaf_mid": "#386b24",
    "leaf_light": "#4f8631",
    "leaf_vein": "#73ab46",
}

ACCENT = "#f5b800"

R_DISC = 0.74


def _disc_z(r: float | np.ndarray) -> float | np.ndarray:
    """Gentle flat-topped cushion dome for the central capitulum."""
    u = np.clip(r / R_DISC, 0.0, 1.0)
    return 0.045 + 0.135 * (1.0 - u ** 2.4)


def _disc_slope(r: float) -> float:
    """Outward tilt angle (rad) of the disc surface normal at radius r."""
    u = min(max(r / R_DISC, 0.0), 1.0)
    dz_dr = -0.135 * 2.4 * (u ** 1.4) / R_DISC
    return math.atan(-dz_dr)


def _ray_pleat(spec: F.PetalSpec, rng: np.random.Generator) -> np.ndarray:
    """Soft twin longitudinal veins characteristic of velvety sunflower ray florets."""
    nu, nv = F.grid_size(spec)
    t = np.linspace(0.0, 1.0, nv)[:, None]
    u = np.linspace(-1.0, 1.0, nu)[None, :]
    L = spec.length
    pleat = 0.0055 * L * np.cos(2.4 * np.pi * u) * (np.sin(np.pi * t) ** 0.9)
    phase = float(rng.uniform(0.0, 2.0 * np.pi))
    wave = 0.005 * L * np.sin(1.8 * np.pi * t + phase) * (u ** 2) * (t ** 1.15)
    return pleat + wave


def _add_ray_row(part: F.Part, spec: F.PetalSpec, count: int, *,
                 radius: float, bud_radius: float, height: float, bud_height: float,
                 offset: float, shade: float, rng: np.random.Generator):
    """Add one offset whorl of ray florets with gentle veining and bud morph."""
    for i in range(count):
        az = offset + i * (2.0 * math.pi / count) + float(rng.normal(0.0, 0.022))
        scale_l = 1.0 + float(rng.normal(0.0, 0.05))
        scale_w = 1.0 + float(rng.normal(0.0, 0.04))
        sp = F.replace(spec, length=spec.length * scale_l, width=spec.width * scale_w)

        # Controlled tilt jitter prevents mid-blade collisions between inner and outer rows.
        open_shape = F.replace(
            sp.bloom,
            tilt=sp.bloom.tilt + float(rng.normal(0.0, 0.036)),
            curl=sp.bloom.curl + float(rng.normal(0.0, 0.065)),
            twist=float(rng.normal(0.0, 0.095)),
        )
        bud_shape = F.replace(
            sp.bud,
            tilt=sp.bud.tilt + float(rng.normal(0.0, 0.01)),
            curl=sp.bud.curl + float(rng.normal(0.0, 0.015)),
            twist=0.0,
        )

        seed = float(rng.random())
        jitter = _ray_pleat(sp, np.random.default_rng(int(seed * 1e6)))
        v_open, faces, uv, tt = F.petal_sheet(sp, open_shape, jitter=jitter)
        v_bud, _, _, _ = F.petal_sheet(sp, bud_shape, jitter=jitter * 0.35)

        cols = F.petal_colors(sp, uv, shade * (0.94 + 0.12 * float(rng.random())))
        part.add(
            F.place(v_open, az, radius, height),
            faces,
            uv,
            cols,
            tt,
            seed=seed,
            bud=F.place(v_bud, az, bud_radius, bud_height),
        )


def _build_disc_cushion(part: F.Part):
    """Dark velvety base dome tucked tightly under the Fibonacci florets."""
    nr, nseg = 12, 44
    r_vals = np.linspace(0.0, R_DISC * 0.985, nr)
    profile = [(float(r), float(_disc_z(r)) - 0.015) for r in r_vals]
    profile.append((R_DISC * 0.985, 0.005))
    v, f, uv, t = F.lathe(profile, segments=nseg)

    rad = np.linalg.norm(v[:, :2], axis=1) / R_DISC
    cols = F.ramp([
        (0.0, PALETTE["disc_void"]),
        (0.62, PALETTE["disc_dark"]),
        (0.86, "#3a1b08"),
        (1.0, PALETTE["disc_void"]),
    ], rad)
    part.add(v, f, uv, cols, t=np.zeros(len(v)))


def _add_fibonacci_florets(part: F.Part, rng: np.random.Generator, count: int = 920):
    """Populate the central disc with 920 3D florets in a Vogel golden-angle spiral."""
    sides = 5
    ang = np.linspace(0.0, 2.0 * math.pi, sides, endpoint=False)
    cos_a = np.cos(ang)
    sin_a = np.sin(ang)

    base_faces = []
    for k in range(2):
        for s in range(sides):
            a = k * sides + s
            b = k * sides + (s + 1) % sides
            base_faces.append((a, b, b + sides, a + sides))
    base_faces = np.array(base_faces, dtype=np.int64)
    uv_unit = np.stack(
        np.meshgrid(ang / (2.0 * math.pi), np.array([0.0, 0.65, 1.0])),
        axis=-1,
    ).reshape(-1, 2)
    t_unit = np.repeat(np.array([0.0, 0.62, 1.0]), sides)

    c_void = F.hex_rgb(PALETTE["disc_void"])
    c_dark = F.hex_rgb(PALETTE["disc_dark"])
    c_center = F.hex_rgb(PALETTE["disc_center"])
    c_warm_bud = F.hex_rgb("#46230e")
    c_bronze = F.hex_rgb(PALETTE["disc_bronze"])
    c_amber = F.hex_rgb(PALETTE["disc_amber"])
    c_pollen = F.hex_rgb(PALETTE["disc_pollen"])
    c_gold_tip = F.hex_rgb("#ffda38")

    def smoothstep(edge0: float, edge1: float, x: float) -> float:
        k = min(max((x - edge0) / (edge1 - edge0), 0.0), 1.0)
        return k * k * (3.0 - 2.0 * k)

    for i in range(count):
        frac = (i + 0.5) / count
        u_r = math.sqrt(frac)
        r = R_DISC * 0.992 * u_r
        theta = i * F.GOLDEN_ANGLE

        cx = r * math.cos(theta)
        cy = r * math.sin(theta)
        cz = float(_disc_z(r)) - 0.014

        u_eff = u_r + float(rng.normal(0.0, 0.022))

        w_bloom = smoothstep(0.60, 0.74, u_eff) * (1.0 - 0.42 * smoothstep(0.88, 0.98, u_eff))
        w_trans = smoothstep(0.48, 0.64, u_eff) * (1.0 - w_bloom)

        jitter = float(rng.uniform(0.88, 1.14))
        h = (0.040 + 0.012 * u_r + 0.046 * w_bloom + 0.014 * w_trans) * jitter
        r0 = 0.0205 - 0.002 * w_bloom
        r1 = 0.0245 + 0.002 * w_trans - 0.001 * w_bloom
        r2 = 0.0045 + 0.014 * w_bloom + 0.003 * w_trans

        rings_r = np.array([r0, r1, r2])
        rings_z = np.array([0.0, h * 0.64, h])
        star_amp = 0.16 * w_bloom
        star = 1.0 + star_amp * ((np.arange(sides) % 2) * 2 - 1)
        rx = rings_r[:, None] * cos_a[None, :]
        ry = rings_r[:, None] * sin_a[None, :]
        rx[2] *= star
        ry[2] *= star
        rz = np.repeat(rings_z[:, None], sides, axis=1)
        loc = np.stack([rx, ry, rz], axis=-1).reshape(-1, 3)

        tilt = _disc_slope(r) * 0.78
        ct, st = math.cos(tilt), math.sin(tilt)
        lx = loc[:, 0] * ct + loc[:, 2] * st
        ly = loc[:, 1]
        lz = -loc[:, 0] * st + loc[:, 2] * ct

        ca, sa = math.cos(theta), math.sin(theta)
        wx = cx + lx * ca - ly * sa
        wy = cy + lx * sa + ly * ca
        wz = cz + lz
        verts = np.stack([wx, wy, wz], axis=-1)

        col_base = (1.0 - w_bloom) * c_void + w_bloom * (0.50 * c_dark + 0.50 * c_bronze)
        col_mid = (
            (1.0 - w_bloom - w_trans) * c_center
            + w_trans * (0.45 * c_warm_bud + 0.55 * c_bronze)
            + w_bloom * (0.30 * c_bronze + 0.70 * c_amber)
        )
        col_tip = (
            (1.0 - w_bloom - w_trans) * (0.68 * c_center + 0.32 * c_warm_bud)
            + w_trans * (0.38 * c_bronze + 0.62 * c_amber)
            + w_bloom * (0.40 * c_pollen + 0.60 * c_gold_tip)
        )
        shade = 0.84 + 0.30 * float(rng.random())
        ring_cols = np.array([col_base, col_mid, col_tip]) * shade
        cols = np.repeat(ring_cols, sides, axis=0)

        part.add(verts, base_faces, uv_unit, cols, t=t_unit * 0.12, seed=float(rng.random()))


def _build_receptacle_and_stem(part: F.Part, rng: np.random.Generator):
    """Fleshy green involucre cup, thick fluted stem, and fine hispid hairs."""
    # Fuller rounded involucre bowl eliminates any underside gap during half-open bud morph.
    cup_prof = [
        (R_DISC * 1.00, -0.01),
        (R_DISC * 1.03, -0.08),
        (R_DISC * 0.98, -0.17),
        (R_DISC * 0.76, -0.26),
        (R_DISC * 0.46, -0.34),
        (0.21, -0.40),
        (0.165, -0.47),
    ]
    cv, cf, cuv, ct = F.lathe(cup_prof, segments=32)
    ccols = F.ramp([
        (0.0, PALETTE["bract_dark"]),
        (0.5, PALETTE["bract_mid"]),
        (1.0, PALETTE["stem_dark"]),
    ], ct)
    part.add(cv, cf, cuv, ccols, t=np.zeros(len(cv)))

    # Thick gently S-curved stem extending cleanly past the bottom frame edge.
    stem_pts = F.curve([
        (0.0, 0.0, -0.41),
        (0.02, 0.04, -1.38),
        (0.06, 0.11, -2.80),
        (0.11, 0.19, -4.70),
    ], samples=8)
    n_pts = len(stem_pts)
    t_s = np.linspace(0.0, 1.0, n_pts)
    radii = 0.162 - 0.020 * np.sin(math.pi * t_s) + 0.014 * t_s
    sv, sf, suv, st = F.tube(stem_pts, radii, sides=16, cap=False)

    flute_ang = suv[:, 0] * 2.0 * math.pi
    flute = 1.0 + 0.030 * np.cos(8.0 * flute_ang)
    center_rep = np.repeat(stem_pts, 16, axis=0)
    sv = center_rep + (sv - center_rep) * flute[:, None]

    scols = F.ramp([
        (0.0, PALETTE["stem_dark"]),
        (0.28, PALETTE["stem_light"]),
        (1.0, PALETTE["stem_dark"]),
    ], st)
    part.add(sv, sf, suv, scols, t=np.zeros(len(sv)))

    # Fine hispid trichome hairs along the visible upper stem.
    hair_sides = 4
    h_ang = np.linspace(0.0, 2.0 * math.pi, hair_sides, endpoint=False)
    h_faces = np.array([
        (i, (i + 1) % hair_sides, (i + 1) % hair_sides + hair_sides, i + hair_sides)
        for i in range(hair_sides)
    ], dtype=np.int64)
    h_uv = np.stack(np.meshgrid(h_ang / (2.0 * math.pi), [0.0, 1.0]), axis=-1).reshape(-1, 2)
    h_t = np.repeat([0.0, 1.0], hair_sides)
    h_cols = F.ramp([(0.0, PALETTE["stem_light"]), (1.0, PALETTE["hair"])], h_t)

    n_hairs = 125
    for i in range(n_hairs):
        s_frac = float(rng.uniform(0.01, 0.54))
        idx = min(int(s_frac * (n_pts - 1)), n_pts - 2)
        local_k = s_frac * (n_pts - 1) - idx
        c = stem_pts[idx] * (1.0 - local_k) + stem_pts[idx + 1] * local_k
        rad = float(radii[idx] * (1.0 - local_k) + radii[idx + 1] * local_k)

        az = i * F.GOLDEN_ANGLE + float(rng.uniform(-0.18, 0.18))
        nrm = np.array([math.cos(az), math.sin(az), 0.0])
        base = c + nrm * (rad * 0.95)
        length = float(rng.uniform(0.028, 0.056))
        tilt_z = float(rng.uniform(0.12, 0.55))
        direction = nrm + np.array([0.0, 0.0, tilt_z])
        direction /= np.linalg.norm(direction)
        tip = base + direction * length

        u_axis = np.array([-math.sin(az), math.cos(az), 0.0])
        v_axis = np.cross(direction, u_axis)
        v_axis /= np.linalg.norm(v_axis) + 1e-12
        r_base, r_tip = 0.0052, 0.0008
        ring0 = base + r_base * (np.cos(h_ang)[:, None] * u_axis + np.sin(h_ang)[:, None] * v_axis)
        ring1 = tip + r_tip * (np.cos(h_ang)[:, None] * u_axis + np.sin(h_ang)[:, None] * v_axis)
        hv = np.vstack([ring0, ring1])
        part.add(hv, h_faces, h_uv, h_cols, t=np.zeros(len(hv)))


def _add_heart_leaf(stem_part: F.Part, leaf_part: F.Part):
    """Build one large smooth cordate (heart-shaped) serrated sunflower leaf."""
    leaf_az = math.radians(-48.0)
    ca, sa = math.cos(leaf_az), math.sin(leaf_az)

    def to_world(pts: np.ndarray, attach: np.ndarray) -> np.ndarray:
        out = np.empty_like(pts)
        out[:, 0] = attach[0] + pts[:, 1] * ca - pts[:, 0] * sa
        out[:, 1] = attach[1] + pts[:, 1] * sa + pts[:, 0] * ca
        out[:, 2] = attach[2] + pts[:, 2]
        return out

    attach = np.array([0.021, 0.041, -1.32])
    pet_local = F.curve([
        (0.0, 0.06, 0.0),
        (0.0, 0.32, 0.04),
        (0.0, 0.60, 0.01),
        (0.0, 0.85, -0.06),
    ], samples=6)
    pet_world = to_world(pet_local, attach)
    pet_radii = np.linspace(0.052, 0.025, len(pet_world))
    pv, pf, puv, pt = F.tube(pet_world, pet_radii, sides=10, cap=True)
    pcols = F.ramp([(0.0, PALETTE["stem_dark"]), (1.0, PALETTE["leaf_vein"])], pt)
    stem_part.add(pv, pf, puv, pcols, t=np.zeros(len(pv)))

    # Smooth curvilinear heart-shaped (cordate) blade with deep rounded basal lobes.
    nu, nv = 21, 34
    s = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    abs_u = np.abs(u)[None, :]

    length = 1.44
    max_half_w = 0.74

    theta_c = math.pi * s
    x_raw = np.sin(theta_c) ** 0.82 * (1.0 + 0.34 * np.sin(theta_c) * (1.0 - s))
    x_raw /= np.max(x_raw)
    serr_env = np.clip((s - 0.16) / 0.12, 0.0, 1.0) * np.clip((0.96 - s) / 0.12, 0.0, 1.0)
    serr = 1.0 + 0.044 * serr_env * np.sin(18.0 * math.pi * s)
    x_edge = max_half_w * x_raw * serr

    # Deeper cordate sinus wraps gracefully back around the petiole attachment.
    y_edge = length * (s ** 1.20 - 0.42 * np.sin(math.pi * s) * ((1.0 - s) ** 2.45))
    y_midrib = length * (s ** 1.12)

    blend = abs_u ** 1.45
    X_flat = x_edge[:, None] * u[None, :]
    Y_flat = y_midrib[:, None] * (1.0 - blend) + y_edge[:, None] * blend

    y_norm = np.clip(Y_flat / length, -0.30, 1.0)
    Z_arch = -0.32 * length * np.maximum(y_norm, 0.0) ** 1.65 + 0.07 * np.minimum(y_norm, 0.0)

    S = s[:, None]
    cup = 0.12 * (abs_u ** 1.35) * (np.sin(math.pi * S) ** 0.65)
    midrib = -0.026 * np.exp(-(u[None, :] ** 2) / 0.015) * (1.0 - 0.55 * S) * np.clip(S / 0.08, 0.0, 1.0)
    vein_phase = 6.5 * math.pi * (np.maximum(y_norm, 0.0) - 0.34 * abs_u)
    veins = -0.013 * (np.cos(vein_phase) ** 2) * (1.0 - np.exp(-(u[None, :] ** 2) / 0.022)) * np.sin(math.pi * S)
    Z = Z_arch + cup + midrib + veins

    roll = math.radians(17.0)
    cr, sr = math.cos(roll), math.sin(roll)
    Xr = X_flat * cr - Z * sr
    Zr = X_flat * sr + Z * cr

    blade_origin = pet_local[-1] + np.array([0.0, -0.01, 0.008])
    local_verts = np.stack([Xr, Y_flat, Zr], axis=-1).reshape(-1, 3) + blade_origin
    verts = to_world(local_verts, attach)

    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    uv = np.stack(np.meshgrid((u + 1.0) / 2.0, s), axis=-1).reshape(-1, 2)
    tt = np.repeat(s, nu)

    base_col = F.ramp([
        (0.0, PALETTE["leaf_dark"]),
        (0.45, PALETTE["leaf_mid"]),
        (0.85, PALETTE["leaf_light"]),
        (1.0, PALETTE["leaf_mid"]),
    ], tt)
    u_c = uv[:, 0] * 2.0 - 1.0
    mid_mask = np.exp(-(u_c ** 2) / 0.015) * (1.0 - 0.48 * tt)
    lat_mask = (np.cos(6.5 * math.pi * (tt - 0.34 * np.abs(u_c))) ** 6) * 0.34 * np.sin(math.pi * tt)
    vein_mask = np.clip(mid_mask + lat_mask, 0.0, 1.0)[:, None]
    vein_col = F.hex_rgb(PALETTE["leaf_vein"])
    cols = base_col * (1.0 - 0.55 * vein_mask) + vein_col * (0.55 * vein_mask)

    leaf_part.add(verts, np.array(faces, dtype=np.int64), uv, cols, t=tt * 0.4, seed=0.42)


def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    disc = F.Part("Disc", "disc")
    florets = F.Part("Florets", "floret")
    bracts = F.Part("Bracts", "bract")
    stem = F.Part("Stem", "stem")
    leaf = F.Part("Leaf", "leaf")

    # 34 golden ray florets in 2 cleanly separated offset rows (17 inner + 17 outer).
    # Scaled slightly in linear albedo (shade 0.78 / 0.73) so bright key-lit faces stay in
    # AgX's peak chroma zone: pure luminous sunflower gold (#f5b800 -> #ffd23f) with zero washout.
    ray_inner = F.PetalSpec(
        length=1.08, width=0.34, width_peak=0.40, tip=0.88, base_width=0.14,
        ruffle=0.007, ruffle_freq=2.6, midrib=0.007, nu=11, nv=16,
        colors=[
            (0.0, PALETTE["ray_deep"]),
            (0.16, PALETTE["ray_base"]),
            (0.45, PALETTE["ray_mid"]),
            (0.78, PALETTE["ray_bright"]),
            (1.0, PALETTE["ray_tip"]),
        ],
        edge_colors=[
            (0.0, PALETTE["ray_base"]),
            (0.48, PALETTE["ray_mid"]),
            (1.0, PALETTE["ray_tip"]),
        ],
        bloom=F.PetalShape(tilt=1.30, curl=0.38, curl_power=1.75, cup=0.26),
        bud=F.PetalShape(tilt=-0.03, curl=-1.68, curl_power=1.10, cup=0.52),
    )
    ray_outer = F.replace(
        ray_inner,
        length=1.16, width=0.37, width_peak=0.42,
        colors=[
            (0.0, "#a04800"),
            (0.20, PALETTE["ray_base"]),
            (0.48, PALETTE["ray_mid"]),
            (0.80, PALETTE["ray_bright"]),
            (1.0, PALETTE["ray_tip"]),
        ],
        bloom=F.PetalShape(tilt=1.50, curl=0.44, curl_power=1.65, cup=0.22),
        bud=F.PetalShape(tilt=0.03, curl=-1.65, curl_power=1.14, cup=0.48),
    )
    _add_ray_row(petals, ray_inner, 17, radius=0.69, bud_radius=0.67,
                 height=0.055, bud_height=0.065, offset=0.0, shade=0.78, rng=rng)
    _add_ray_row(petals, ray_outer, 17, radius=0.73, bud_radius=0.71,
                 height=-0.012, bud_height=0.035, offset=math.pi / 17.0, shade=0.73, rng=rng)

    # Central capitulum disc cushion + 920 Fibonacci spiral 3D disc florets.
    _build_disc_cushion(disc)
    _add_fibonacci_florets(florets, rng, count=920)

    # Green phyllaries (bracts) in 2 imbricated whorls behind the rays.
    bract_inner = F.PetalSpec(
        length=0.96, width=0.41, width_peak=0.36, tip=1.32, base_width=0.52,
        ruffle=0.004, ruffle_freq=2.0, midrib=0.014, nu=9, nv=14,
        colors=[
            (0.0, PALETTE["bract_dark"]),
            (0.55, PALETTE["bract_mid"]),
            (1.0, PALETTE["bract_tip"]),
        ],
        edge_colors=[
            (0.0, PALETTE["bract_dark"]),
            (0.65, "#3c7023"),
            (1.0, "#598f32"),
        ],
        bloom=F.PetalShape(tilt=1.58, curl=0.56, curl_power=1.65, cup=0.32),
        bud=F.PetalShape(tilt=0.14, curl=-1.56, curl_power=1.02, cup=0.46),
    )
    bract_outer = F.replace(
        bract_inner,
        length=1.02, width=0.43,
        bloom=F.PetalShape(tilt=1.74, curl=0.64, curl_power=1.55, cup=0.28),
        bud=F.PetalShape(tilt=0.20, curl=-1.42, curl_power=1.06, cup=0.42),
    )
    F.add_whorl(bracts, bract_inner, 16, radius=0.70, bud_radius=0.77, height=-0.055,
                offset=0.10, bloom_k=1.0, bud_k=1.0, size_jitter=0.04, angle_jitter=0.02, rng=rng)
    F.add_whorl(bracts, bract_outer, 16, radius=0.66, bud_radius=0.79, height=-0.11,
                offset=0.10 + math.pi / 16.0, bloom_k=1.0, bud_k=1.0,
                size_jitter=0.05, angle_jitter=0.02, shade=0.90, rng=rng)

    # Thick hairy green stem + receptacle + one big heart-shaped leaf.
    _build_receptacle_and_stem(stem, rng)
    _add_heart_leaf(stem, leaf)

    return [petals, disc, florets, bracts, stem, leaf]


def _ray_material(name: str) -> bpy.types.Material:
    """Saturated velvety golden ray material tuned for AgX chroma retention."""
    mat = F.petal_material(name, subsurface=0.16, sheen=0.10, roughness=0.54, translucency=0.20)
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if "Sheen Tint" in bsdf.inputs:
        bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.72, 0.05, 1.0)
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.16
    return mat


def _textured_stem_material(name: str) -> bpy.types.Material:
    """Fleshy stem material with subtle fibrous noise bump and backlit hair sheen."""
    mat = F.solid_material(name, roughness=0.62, sheen=0.40, subsurface=0.08)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 38.0
    noise.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def materials():
    return {
        "petal": _ray_material("M_SunflowerRay"),
        "disc": F.solid_material("M_SunflowerDisc", roughness=0.92, sheen=0.08),
        "floret": F.solid_material("M_SunflowerFloret", roughness=0.72, sheen=0.20, subsurface=0.06),
        "bract": F.petal_material(
            "M_SunflowerBract", subsurface=0.14, sheen=0.22, roughness=0.52, translucency=0.10
        ),
        "stem": _textured_stem_material("M_SunflowerStem"),
        "leaf": F.petal_material(
            "M_SunflowerLeaf", subsurface=0.18, sheen=0.20, roughness=0.46, translucency=0.16
        ),
    }
