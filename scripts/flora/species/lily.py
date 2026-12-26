"""Madonna lily / Azucena (Lilium candidum): enterprise software service.

Real reference: pure luminous white funnelform trumpet with 6 tepals (3 narrower
outer sepals + 3 broader inner petals) flaring and recurving gracefully at the
tips; sunlit lime-chartreuse and warm cream glow deep in the nectary throat,
grading to silky porcelain white at the mid-blade and cool white at the tips;
6 long arching filaments tipped with plump versatile golden-ochre anthers;
slender curved pistil crowned by a 3-lobed velvety chartreuse stigma; green
stem with narrow spiraling lanceolate leaves.
"""

from __future__ import annotations

import math

import bpy
import numpy as np

import flora as F

PALETTE = {
    "tip": "#f1f8ff",           # crisp cool luminous white at recurved tips
    "petal": "#ffffff",         # pure radiant porcelain white
    "cream": "#fffef0",         # warm sunlit ivory transition
    "throat": "#d8ee70",        # sunlit chartreuse-cream throat glow
    "nectary": "#86bd24",       # fresh lime-green nectary furrow
    "outer_base": "#77ae2c",    # celadon-green outer keel base
    "outer_keel": "#e6f1ba",    # subtle celadon along outer dorsal rib
    "filament_base": "#98c63e",
    "filament": "#f8fbe9",
    "filament_tip": "#f9e08a",
    "anther_dark": "#8a3000",   # rich rust-amber pollen cleft
    "anther": "#e07206",        # saturated warm orange-ochre
    "anther_gold": "#fab81a",   # vibrant golden pollen crest
    "anther_hi": "#ffdc4e",     # sunlit golden pollen edge
    "ovary": "#669e24",
    "style_base": "#8ebd3a",
    "style": "#d4e98c",
    "stigma": "#bad94c",
    "stigma_tip": "#edf4a8",
    "stem_top": "#6ba036",
    "stem": "#356826",
    "leaf_base": "#27521d",
    "leaf": "#3d762b",
    "leaf_tip": "#659e40",
}

# Warm golden-ochre from the anthers; >= 4.5:1 contrast on dark backgrounds.
ACCENT = "#f0b429"

# Camera in build.py sits at elevation 42 deg, azimuth -35 deg => polar angle -125 deg.
CAM_AZIMUTH = math.radians(-125.0)
CAM_ELEV = math.radians(42.0)
CAM_VEC = np.array([
    math.cos(CAM_ELEV) * math.cos(CAM_AZIMUTH),
    math.cos(CAM_ELEV) * math.sin(CAM_AZIMUTH),
    math.sin(CAM_ELEV),
])

# Rotate the 6-tepal rosette by +30 deg relative to the camera so two front tepals
# open a balanced window into the glowing chartreuse throat and left/right silhouettes
# sit symmetrically inside the square render frame with generous margin.
FLOWER_AZ = CAM_AZIMUTH + math.radians(30.0)


# ---------------------------------------------------------------------------
# Custom geometry helpers (species-local)
# ---------------------------------------------------------------------------

def _lily_tepal_width(t: np.ndarray, width: float, width_peak: float,
                      tip_pow: float, base_frac: float) -> np.ndarray:
    """Botanical ovate-lanceolate tepal width profile with slender trumpet claw and soft point."""
    a = math.log(0.5) / math.log(max(1e-3, min(0.999, width_peak)))
    body = np.sin(np.pi * np.clip(t, 0.0, 1.0) ** a) ** tip_pow
    tip_taper = 1.0 - 0.14 * np.clip((t - 0.84) / 0.16, 0.0, 1.0) ** 1.6
    body = body * tip_taper
    claw = base_frac * (1.0 - t) ** 1.85
    return width * np.maximum(body, claw)


def _solve_closed_bud_centerline(length: float, bud_radius: float, bulge: float,
                                 tip_target_r: float, nv: int):
    """Build a smooth fusiform (spindle) bud centerline converging cleanly to tip_target_r."""
    t = np.linspace(0.0, 1.0, nv)
    ds = length / (nv - 1)
    base_shape = bulge * np.sin(np.pi * (t ** 0.86)) * np.cos(math.pi * 0.80 * t)
    k_lo, k_hi = -0.2, 1.0
    target_cy = tip_target_r - bud_radius
    for _ in range(20):
        k = 0.5 * (k_lo + k_hi)
        alpha = base_shape - k * (t ** 1.12)
        cy_end = float(np.sum(np.sin(alpha[:-1]) * ds))
        if cy_end > target_cy:
            k_lo = k
        else:
            k_hi = k
    k = 0.5 * (k_lo + k_hi)
    alpha = base_shape - k * (t ** 1.12)
    cy = np.concatenate([[0.0], np.cumsum(np.sin(alpha[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.cos(alpha[:-1]) * ds)])
    return alpha, cy, cz


def _lily_tepal_sheet(
    *,
    length: float,
    width: float,
    width_peak: float,
    tip_pow: float,
    base_frac: float,
    # Bloom centerline parameters
    tilt: float,
    curl: float,
    curl_power: float,
    tip_recurve: float,
    twist: float,
    # Cross-section cupping & sculpture
    base_cup: float,
    mid_cup: float,
    tip_reflex: float,
    midrib_depth: float,
    ruffle: float,
    ruffle_freq: float,
    # Bud pose parameters
    bud_radius: float,
    bud_tip_r: float,
    bud_length_scale: float,
    bud_width_scale: float,
    bud_bulge: float,
    bud_cup: float,
    bud_keel: float,
    bud_twist: float,
    nu: int = 25,
    nv: int = 36,
    phase: float = 0.0,
    is_outer: bool = False,
):
    """Build bloom and bud vertex arrays for one sculpted Madonna lily tepal in local frame."""
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    xn = u[None, :]
    tn = t[:, None]

    # --- BLOOM POSE ---
    ds = length / (nv - 1)
    # Harmonious trumpet funnel -> lush open chalice -> graceful recurved upper third.
    alpha = (
        tilt
        + curl * (t ** curl_power)
        + tip_recurve * np.clip((t - 0.56) / 0.44, 0.0, 1.0) ** 2.1
    )
    cy = np.concatenate([[0.0], np.cumsum(np.sin(alpha[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.cos(alpha[:-1]) * ds)])
    ny, nz = np.cos(alpha), -np.sin(alpha)

    half_w = _lily_tepal_width(t, width, width_peak, tip_pow, base_frac) / 2.0

    cup_t = (
        base_cup * np.exp(-((t / 0.45) ** 2))
        + mid_cup * np.sin(np.pi * np.clip((t - 0.16) / 0.72, 0.0, 1.0))
        - tip_reflex * np.clip((t - 0.56) / 0.44, 0.0, 1.0) ** 1.5
    )

    X = np.empty((nv, nu), dtype=np.float64)
    inward = np.empty((nv, nu), dtype=np.float64)
    for j in range(nv):
        c = cup_t[j]
        hw = half_w[j]
        if abs(c) > 1e-3 and hw > 1e-5:
            R = hw / c
            X[j] = R * np.sin(u * c)
            inward[j] = R * (1.0 - np.cos(u * c))
        else:
            X[j] = hw * u
            inward[j] = 0.0

    # Central nectary furrow (inside) / structural dorsal keel (outside).
    midrib_env = np.sin(np.pi * (t ** 0.70)) * (1.20 - 0.52 * t)
    inward -= midrib_depth * length * np.exp(-(xn ** 2) / 0.085) * midrib_env[:, None]

    # Delicate parallel longitudinal veining flutes.
    flute_env = np.sin(np.pi * t) ** 1.2
    inward += 0.0044 * length * np.cos(4.0 * np.pi * xn) * (xn ** 2) * flute_env[:, None]

    # Soft organic margin undulation in the flaring upper blade.
    if ruffle > 0.0:
        r_env = np.sin(np.pi * np.clip((t - 0.28) / 0.68, 0.0, 1.0)) ** 1.4
        wave1 = np.sin(ruffle_freq * np.pi * xn + phase + 2.4 * tn)
        wave2 = 0.45 * np.sin((ruffle_freq * 1.65) * np.pi * xn - 1.2 * phase + 3.9 * tn)
        inward += ruffle * length * (wave1 + wave2) * (np.abs(xn) ** 1.8) * r_env[:, None]

    Y = cy[:, None] - inward * ny[:, None]
    Z = cz[:, None] - inward * nz[:, None]

    if twist:
        ang = twist * (t[:, None] ** 1.4)
        dx, dy = X, Y - cy[:, None]
        X = dx * np.cos(ang) - dy * np.sin(ang)
        Y = cy[:, None] + dx * np.sin(ang) + dy * np.cos(ang)

    v_bloom = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)

    # --- BUD POSE ---
    L_bud = length * bud_length_scale
    alpha_b, cy_b, cz_b = _solve_closed_bud_centerline(
        L_bud, bud_radius, bud_bulge, bud_tip_r, nv
    )
    ny_b, nz_b = np.cos(alpha_b), -np.sin(alpha_b)

    half_wb = _lily_tepal_width(
        t, width * bud_width_scale, 0.46, tip_pow * 1.05, base_frac * 0.90
    ) / 2.0
    cup_b = bud_cup * (0.72 + 0.28 * np.sin(np.pi * t))

    Xb = np.empty((nv, nu), dtype=np.float64)
    inward_b = np.empty((nv, nu), dtype=np.float64)
    for j in range(nv):
        c = max(cup_b[j], 1e-3)
        hw = half_wb[j]
        if hw > 1e-5:
            R = hw / c
            Xb[j] = R * np.sin(u * c)
            inward_b[j] = R * (1.0 - np.cos(u * c))
        else:
            Xb[j] = 0.0
            inward_b[j] = 0.0

    keel_env = np.sin(np.pi * (t ** 0.80))
    inward_b -= bud_keel * L_bud * np.exp(-(xn ** 2) / 0.13) * keel_env[:, None]

    Yb = cy_b[:, None] - inward_b * ny_b[:, None]
    Zb = cz_b[:, None] - inward_b * nz_b[:, None]

    if bud_twist:
        ang_b = bud_twist * (t[:, None] ** 1.45) * (1.0 - 0.35 * t[:, None])
        dx, dy = Xb, Yb - cy_b[:, None]
        Xb = dx * np.cos(ang_b) - dy * np.sin(ang_b)
        Yb = cy_b[:, None] + dx * np.sin(ang_b) + dy * np.cos(ang_b)

    v_bud = np.stack([Xb, Yb, Zb], axis=-1).reshape(-1, 3)

    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    uv = np.stack(np.meshgrid((u + 1.0) / 2.0, t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nu)

    # Luminous botanical color gradient:
    # Sunlit chartreuse-lime deep in the throat -> warm cream -> radiant porcelain white
    # -> cool crisp white at tips and edges.
    u_abs = np.abs(uv[:, 0] * 2.0 - 1.0)
    v_t = uv[:, 1]
    base_col = F.ramp([
        (0.00, PALETTE["outer_base"] if is_outer else PALETTE["nectary"]),
        (0.16, PALETTE["throat"]),
        (0.38, PALETTE["cream"]),
        (0.58, PALETTE["petal"]),
        (0.84, PALETTE["petal"]),
        (1.00, PALETTE["tip"]),
    ], v_t)

    nectary_mask = np.exp(-((u_abs / 0.28) ** 2)) * np.clip(1.0 - v_t / 0.56, 0.0, 1.0) ** 1.2
    nectary_col = F.ramp([
        (0.0, PALETTE["outer_base"] if is_outer else PALETTE["nectary"]),
        (0.45, PALETTE["throat"]),
        (1.0, PALETTE["cream"]),
    ], np.clip(v_t / 0.56, 0.0, 1.0))
    col = base_col * (1.0 - 0.82 * nectary_mask[:, None]) + nectary_col * (0.82 * nectary_mask[:, None])

    if is_outer:
        keel_tint = np.exp(-((u_abs / 0.22) ** 2)) * np.clip(1.0 - v_t / 0.80, 0.0, 1.0) ** 1.4
        keel_col = F.hex_rgb(PALETTE["outer_keel"])
        col = col * (1.0 - 0.32 * keel_tint[:, None]) + keel_col * (0.32 * keel_tint[:, None])

    edge_mask = (u_abs ** 1.55) * np.clip((v_t - 0.05) / 0.22, 0.0, 1.0)
    edge_col = F.ramp([
        (0.0, PALETTE["cream"]),
        (0.24, PALETTE["petal"]),
        (0.75, PALETTE["petal"]),
        (1.0, PALETTE["tip"]),
    ], v_t)
    col = col * (1.0 - 0.68 * edge_mask[:, None]) + edge_col * (0.68 * edge_mask[:, None])

    return v_bloom, v_bud, np.array(faces), uv, tt, col


def _bilobed_anther(length: float = 0.36, width: float = 0.106, thickness: float = 0.074,
                    ns: int = 16, nc: int = 18):
    """Create a plump, versatile bilobed lily anther centered at origin along local X."""
    s = np.linspace(-1.0, 1.0, ns)
    ang = np.linspace(0.0, 2.0 * math.pi, nc, endpoint=False)

    env = np.sqrt(np.clip(1.0 - s ** 2, 0.0, 1.0)) ** 0.76
    bend = 0.026 * length * (1.0 - s ** 2)

    bilobe = 1.0 - 0.34 * (np.sin(ang) ** 2) * (0.45 + 0.55 * np.abs(np.sin(ang)))
    rx = (width * 0.5) * bilobe
    rz = (thickness * 0.5) * (1.0 - 0.14 * np.cos(2.0 * ang))

    X = np.repeat((s * length * 0.5)[:, None], nc, axis=1)
    Y = env[:, None] * (rx[None, :] * np.cos(ang)[None, :])
    Z = env[:, None] * (rz[None, :] * np.sin(ang)[None, :]) + bend[:, None]

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(ns - 1):
        for i in range(nc):
            a = j * nc + i
            b = j * nc + (i + 1) % nc
            faces.append((a, b, b + nc, a + nc))

    uv = np.stack(np.meshgrid(ang / (2.0 * math.pi), (s + 1.0) * 0.5), axis=-1).reshape(-1, 2)
    t_param = np.full(len(verts), 0.96, dtype=np.float64)

    cleft = np.abs(np.sin(ang))
    c_row = F.ramp([
        (0.00, PALETTE["anther_hi"]),
        (0.26, PALETTE["anther_gold"]),
        (0.64, PALETTE["anther"]),
        (0.92, PALETTE["anther_dark"]),
        (1.00, PALETTE["anther_dark"]),
    ], cleft)
    cols = np.tile(c_row, (ns, 1))
    top_glow = np.clip(np.sin(ang), 0.0, 1.0) ** 1.3
    gold_rgb = F.hex_rgb(PALETTE["anther_hi"])
    top_mask = np.tile(top_glow, ns)[:, None] * 0.34
    cols = cols * (1.0 - top_mask) + gold_rgb * top_mask
    return verts, np.array(faces), uv, t_param, cols


def _transform_anther(verts: np.ndarray, pos: np.ndarray, axis_dir: np.ndarray,
                      up_hint: np.ndarray) -> np.ndarray:
    """Orient local-X anther along `axis_dir` at `pos`."""
    x_ax = axis_dir / (np.linalg.norm(axis_dir) + 1e-12)
    z_ax = up_hint - x_ax * np.dot(up_hint, x_ax)
    if np.linalg.norm(z_ax) < 1e-6:
        z_ax = np.array([0.0, 0.0, 1.0])
    z_ax /= np.linalg.norm(z_ax)
    y_ax = np.cross(z_ax, x_ax)
    rot = np.stack([x_ax, y_ax, z_ax], axis=1)
    return verts @ rot.T + pos


def _stigma_lobe(scale: float = 1.0, ns: int = 12, nc: int = 14):
    """One plump rounded velvety cushion lobe of the 3-lobed lily stigma."""
    s = np.linspace(0.0, 1.0, ns)
    ang = np.linspace(0.0, 2.0 * math.pi, nc, endpoint=False)
    rad = np.sin(np.pi * (s ** 0.62)) * 0.054 * scale
    z = (s * 0.084 - 0.012) * scale
    X = rad[:, None] * np.cos(ang)[None, :]
    Y = rad[:, None] * np.sin(ang)[None, :] * 0.86 + 0.036 * scale
    Z = np.repeat(z[:, None], nc, axis=1)
    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(ns - 1):
        for i in range(nc):
            a = j * nc + i
            b = j * nc + (i + 1) % nc
            faces.append((a, b, b + nc, a + nc))
    uv = np.stack(np.meshgrid(ang / (2.0 * math.pi), s), axis=-1).reshape(-1, 2)
    t = np.repeat(s, nc)
    cols = F.ramp([
        (0.0, PALETTE["style_base"]),
        (0.45, PALETTE["stigma"]),
        (1.0, PALETTE["stigma_tip"]),
    ], t)
    return verts, np.array(faces), uv, t, cols


def _lance_leaf(length: float, width: float, tilt: float, droop: float,
                cup: float = 0.60, twist: float = 0.0, nu: int = 11, nv: int = 20):
    """Narrow spiraling lanceolate stem leaf of Lilium candidum."""
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    ds = length / (nv - 1)
    alpha = tilt + droop * (t ** 1.35)
    cy = np.concatenate([[0.0], np.cumsum(np.sin(alpha[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.cos(alpha[:-1]) * ds)])
    ny, nz = np.cos(alpha), -np.sin(alpha)

    half_w = _lily_tepal_width(t, width, 0.30, 1.18, 0.34) / 2.0
    xn = u[None, :]
    wrap = max(cup, 1e-3)
    R = half_w[:, None] / wrap
    X = R * np.sin(xn * wrap)
    inward = R * (1.0 - np.cos(xn * wrap))
    inward -= 0.020 * length * np.exp(-(xn ** 2) / 0.14) * np.sin(np.pi * t[:, None])

    Y = cy[:, None] - inward * ny[:, None]
    Z = cz[:, None] - inward * nz[:, None]

    if twist:
        ang = twist * (t[:, None] ** 1.2)
        dx, dy = X, Y - cy[:, None]
        X = dx * np.cos(ang) - dy * np.sin(ang)
        Y = cy[:, None] + dx * np.sin(ang) + dy * np.cos(ang)

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    uv = np.stack(np.meshgrid((u + 1.0) / 2.0, t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nu)
    cols = F.ramp([
        (0.0, PALETTE["leaf_base"]),
        (0.45, PALETTE["leaf"]),
        (1.0, PALETTE["leaf_tip"]),
    ], uv[:, 1])
    mid = np.exp(-(((uv[:, 0] * 2.0 - 1.0) / 0.18) ** 2))
    mid_col = F.hex_rgb(PALETTE["leaf_tip"])
    cols = cols * (1.0 - 0.26 * mid[:, None]) + mid_col * (0.26 * mid[:, None])
    return verts, np.array(faces), uv, tt, cols


# ---------------------------------------------------------------------------
# Flower assembly
# ---------------------------------------------------------------------------

def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    stamens = F.Part("Stamens", "filament")
    anthers = F.Part("Anthers", "anther")
    pistil = F.Part("Pistil", "pistil")
    stem = F.Part("Stem", "stem")

    # 1. Six tepals: 3 broader inner petals + 3 sleeker outer sepals.
    # Balanced lateral reach keeps the entire bloom centered cleanly inside the frame
    # with breathing room on all four sides and zero clipping across bud -> bloom.
    for i in range(3):
        # --- INNER TEPALS (broader petals) ---
        az_in = FLOWER_AZ + math.pi / 3.0 + i * (2.0 * math.pi / 3.0) + rng.normal(0.0, 0.015)
        scale_in = 1.0 + rng.normal(0.0, 0.012)
        seed_in = float(rng.random())
        bud_r_in = 0.044
        v_open, v_bud, faces, uv, tt, cols = _lily_tepal_sheet(
            length=2.26 * scale_in,
            width=0.98 * scale_in,
            width_peak=0.57,
            tip_pow=0.78,
            base_frac=0.14,
            tilt=0.12 + rng.normal(0.0, 0.008),
            curl=1.03,
            curl_power=1.80,
            tip_recurve=0.53,
            twist=float(rng.normal(0.0, 0.032)),
            base_cup=0.88,
            mid_cup=0.16,
            tip_reflex=0.22,
            midrib_depth=0.028,
            ruffle=0.020,
            ruffle_freq=3.0,
            bud_radius=bud_r_in,
            bud_tip_r=0.002,
            bud_length_scale=0.95,
            bud_width_scale=0.55,
            bud_bulge=0.31,
            bud_cup=1.42,
            bud_keel=0.014,
            bud_twist=0.16,
            phase=seed_in * 2.0 * math.pi,
            is_outer=False,
        )
        petals.add(
            F.place(v_open, az_in, radius=0.068, height=0.03),
            faces, uv, cols, tt, seed_in,
            bud=F.place(v_bud, az_in, radius=bud_r_in, height=0.03),
        )

        # --- OUTER TEPALS (sleeker sepals) ---
        az_out = FLOWER_AZ + i * (2.0 * math.pi / 3.0) + rng.normal(0.0, 0.015)
        scale_out = 1.0 + rng.normal(0.0, 0.012)
        seed_out = float(rng.random())
        bud_r_out = 0.074
        v_open, v_bud, faces, uv, tt, cols = _lily_tepal_sheet(
            length=2.14 * scale_out,
            width=0.82 * scale_out,
            width_peak=0.53,
            tip_pow=0.86,
            base_frac=0.19,
            tilt=0.16 + rng.normal(0.0, 0.008),
            curl=1.02,
            curl_power=1.74,
            tip_recurve=0.53,
            twist=float(rng.normal(0.0, 0.030)),
            base_cup=0.86,
            mid_cup=0.14,
            tip_reflex=0.23,
            midrib_depth=0.034,
            ruffle=0.013,
            ruffle_freq=2.6,
            bud_radius=bud_r_out,
            bud_tip_r=0.006,
            bud_length_scale=1.04,
            bud_width_scale=0.77,
            bud_bulge=0.37,
            bud_cup=1.52,
            bud_keel=0.026,
            bud_twist=0.16,
            phase=seed_out * 2.0 * math.pi,
            is_outer=True,
        )
        petals.add(
            F.place(v_open, az_out, radius=0.118, height=0.0),
            faces, uv, cols, tt, seed_out,
            bud=F.place(v_bud, az_out, radius=bud_r_out, height=0.0),
        )

    # 2. Six long arching filaments + plump versatile golden-ochre anthers.
    cam_dir_xy = np.array([math.cos(CAM_AZIMUTH), math.sin(CAM_AZIMUTH), 0.0])
    cam_right = np.array([-math.sin(CAM_AZIMUTH), math.cos(CAM_AZIMUTH), 0.0])

    for i in range(6):
        is_inner_stamen = (i % 2 == 1)
        az = FLOWER_AZ + i * (math.pi / 3.0) + rng.normal(0.0, 0.024)
        ca, sa = math.cos(az), math.sin(az)
        seed = float(rng.random())

        frontness = max(0.0, float(ca * cam_dir_xy[0] + sa * cam_dir_xy[1]))
        r0 = 0.054
        r_mid = 0.172 + (0.028 if not is_inner_stamen else 0.0)
        r_tip = 0.46 + rng.uniform(-0.02, 0.035) + (0.035 if not is_inner_stamen else 0.0) - 0.035 * frontness
        h_tip = 1.58 + rng.uniform(-0.035, 0.045) + (0.045 if is_inner_stamen else 0.0) + 0.09 * frontness

        pts_bloom = F.curve([
            (r0 * ca, r0 * sa, 0.06),
            (0.086 * ca, 0.086 * sa, 0.56),
            (r_mid * ca, r_mid * sa, 1.12),
            (r_tip * ca, r_tip * sa, h_tip),
        ], samples=6)

        # Bud filament: straight, compact, nested cleanly inside the closed bud.
        r_bud_base = 0.034
        r_bud_tip = 0.050 if is_inner_stamen else 0.062
        h_bud = 1.04 if is_inner_stamen else 1.16
        pts_bud = F.curve([
            (r_bud_base * ca, r_bud_base * sa, 0.06),
            (r_bud_base * 1.08 * ca, r_bud_base * 1.08 * sa, h_bud * 0.36),
            (r_bud_tip * 0.90 * ca, r_bud_tip * 0.90 * sa, h_bud * 0.72),
            (r_bud_tip * ca, r_bud_tip * sa, h_bud),
        ], samples=6)

        radii = np.linspace(0.020, 0.010, len(pts_bloom))
        v_open, faces, uv, t_f = F.tube(pts_bloom, radii, sides=8, cap=True)
        v_bud, _, _, _ = F.tube(pts_bud, radii * 0.84, sides=8, cap=True)
        cols_f = F.ramp([
            (0.0, PALETTE["filament_base"]),
            (0.26, PALETTE["filament"]),
            (0.84, PALETTE["filament"]),
            (1.0, PALETTE["filament_tip"]),
        ], t_f)
        stamens.add(v_open, faces, uv, cols_f, t_f, seed, bud=v_bud)

        # Plump bilobed versatile golden-ochre anther balanced at filament tip.
        av, af, auv, at, acols = _bilobed_anther(
            length=0.35 + rng.uniform(-0.015, 0.015),
            width=0.106,
            thickness=0.074,
        )
        radial = np.array([ca, sa, 0.0])
        tangent = np.array([-sa, ca, 0.0])

        # Project cleanly orthogonal to the 3D camera ray whenever an anther would
        # otherwise foreshorten end-on, so all 6 showcase their full bilobed form.
        bloom_axis = tangent * 0.84 + radial * 0.12 + np.array([0.0, 0.0, 0.52])
        bloom_axis /= np.linalg.norm(bloom_axis)
        proj = float(np.dot(bloom_axis, CAM_VEC))
        if abs(proj) > 0.34:
            bloom_axis = bloom_axis - (proj * 0.92) * CAM_VEC
            bloom_axis /= np.linalg.norm(bloom_axis)
        if bloom_axis[2] < 0.28:
            bloom_axis = bloom_axis + np.array([0.0, 0.0, 0.42])
            bloom_axis /= np.linalg.norm(bloom_axis)

        bloom_up = np.array([0.0, 0.0, 1.0]) + radial * 0.35
        av_bloom = _transform_anther(av, pts_bloom[-1], bloom_axis, bloom_up)

        bud_axis = np.array([0.0, 0.0, 1.0]) + bloom_axis * 0.14
        bud_up = radial
        av_bud = _transform_anther(
            av * 0.74,
            pts_bud[-1] + np.array([0.0, 0.0, 0.12]),
            bud_axis,
            bud_up,
        )
        anthers.add(av_bloom, af, auv, acols, at, seed, bud=av_bud)

    # 3. Pistil: 3-ribbed green ovary, gracefully curved style, velvety 3-lobed stigma.
    ov_prof = [
        (0.042, 0.02), (0.062, 0.09), (0.066, 0.26),
        (0.058, 0.42), (0.040, 0.50), (0.031, 0.56),
    ]
    ov_v, ov_f, ov_uv, ov_t = F.lathe(ov_prof, segments=24)
    ov_ang = np.arctan2(ov_v[:, 1], ov_v[:, 0])
    flute = 1.0 + 0.09 * np.cos(3.0 * (ov_ang - FLOWER_AZ))
    ov_v[:, 0] *= flute
    ov_v[:, 1] *= flute
    ov_cols = F.ramp([(0.0, PALETTE["ovary"]), (0.76, PALETTE["ovary"]), (1.0, PALETTE["style_base"])], ov_t)
    pistil.add(ov_v, ov_f, ov_uv, ov_cols, ov_t * 0.24)

    # Subtle forward-centered arch keeps the 3-lobed stigma crisply separated from all 6 anthers!
    sweep_dir = (cam_dir_xy * 0.35 + cam_right * 0.25)
    sweep_dir /= np.linalg.norm(sweep_dir)
    style_pts_bloom = F.curve([
        (0.0, 0.0, 0.50),
        (0.02 * sweep_dir[0], 0.02 * sweep_dir[1], 0.96),
        (0.06 * sweep_dir[0], 0.06 * sweep_dir[1], 1.46),
        (0.09 * sweep_dir[0], 0.09 * sweep_dir[1], 1.88),
    ], samples=6)
    style_pts_bud = F.curve([
        (0.0, 0.0, 0.50),
        (0.0, 0.0, 0.84),
        (0.0, 0.0, 1.18),
        (0.0, 0.0, 1.48),
    ], samples=6)
    style_radii = np.linspace(0.032, 0.026, len(style_pts_bloom))
    style_radii[-2:] = [0.032, 0.042]
    sv_open, sf, suv, st = F.tube(style_pts_bloom, style_radii, sides=12, cap=True)
    sv_bud, _, _, _ = F.tube(style_pts_bud, style_radii * 0.88, sides=12, cap=True)
    s_cols = F.ramp([
        (0.0, PALETTE["ovary"]),
        (0.32, PALETTE["style_base"]),
        (0.75, PALETTE["style"]),
        (1.0, PALETTE["stigma"]),
    ], st)
    pistil.add(sv_open, sf, suv, s_cols, 0.24 + 0.72 * st, bud=sv_bud)

    tip_bloom = style_pts_bloom[-1]
    tip_bud = style_pts_bud[-1]
    for k in range(3):
        la = FLOWER_AZ + k * (2.0 * math.pi / 3.0)
        lv, lf, luv, lt, lcols = _stigma_lobe(scale=1.30)
        ca, sa = math.cos(la), math.sin(la)
        lv_rot = lv.copy()
        lv_rot[:, 0] = lv[:, 0] * ca - lv[:, 1] * sa
        lv_rot[:, 1] = lv[:, 0] * sa + lv[:, 1] * ca
        lv_open = lv_rot + tip_bloom - np.array([0.0, 0.0, 0.012])
        lv_bud = lv_rot * 0.70 + tip_bud - np.array([0.0, 0.0, 0.008])
        pistil.add(lv_open, lf, luv, lcols, np.full(len(lv), 0.98), bud=lv_bud)

    # 4. Seamless pedicel/receptacle taper, curved slender stem & airy spiraling lance leaves.
    rec_prof_open = [
        (0.064, -0.26), (0.068, -0.14), (0.082, -0.05),
        (0.098, 0.01), (0.102, 0.05), (0.072, 0.09), (0.042, 0.11),
    ]
    rec_prof_bud = [
        (0.064, -0.26), (0.066, -0.14), (0.072, -0.05),
        (0.076, 0.01), (0.072, 0.05), (0.058, 0.09), (0.036, 0.11),
    ]
    rv, rf, ruv, rt = F.lathe(rec_prof_open, segments=28)
    rv_bud, _, _, _ = F.lathe(rec_prof_bud, segments=28)
    rcols = F.ramp([
        (0.0, PALETTE["stem"]),
        (0.45, PALETTE["stem_top"]),
        (0.85, PALETTE["outer_base"]),
        (1.0, PALETTE["nectary"]),
    ], rt)
    stem.add(rv, rf, ruv, rcols, rt * 0.05, bud=rv_bud)

    stem_pts = F.curve([
        (0.0, 0.0, -0.22),
        (0.04, 0.05, -0.98),
        (0.11, 0.14, -1.88),
        (0.14, 0.24, -2.90),
    ], samples=10)
    stem_radii = np.linspace(0.064, 0.082, len(stem_pts))
    stv, stf, stuv, stt = F.tube(stem_pts, stem_radii, sides=14, cap=False)
    stcols = F.ramp([(0.0, PALETTE["stem_top"]), (0.35, PALETTE["stem"]), (1.0, PALETTE["leaf_base"])], stt)
    stem.add(stv, stf, stuv, stcols, stt * 0.1)

    leaf_specs = [
        # (stem_frac, az_offset_deg, length, width, tilt, droop, twist)
        # Spreading lanceolate leaves fan naturally off the stem below the pedicel collar.
        (0.16, -68.0, 0.90, 0.17, 0.84, 0.50,  0.14),
        (0.25,  72.0, 1.08, 0.19, 0.88, 0.54, -0.15),
        (0.36, 205.0, 1.18, 0.21, 0.92, 0.56,  0.12),
        (0.48, -86.0, 1.26, 0.22, 0.96, 0.58, -0.14),
        (0.60,  44.0, 1.32, 0.23, 0.98, 0.60,  0.10),
        (0.72, 168.0, 1.36, 0.24, 1.02, 0.62, -0.12),
    ]
    n_stem = len(stem_pts)
    for frac, az_deg, l_len, l_wid, l_tilt, l_droop, l_twist in leaf_specs:
        idx = min(n_stem - 1, max(0, int(frac * (n_stem - 1))))
        anchor = stem_pts[idx]
        az_l = CAM_AZIMUTH + math.radians(az_deg)
        lv, lf, luv, lt, lcols = _lance_leaf(l_len, l_wid, l_tilt, l_droop, cup=0.62, twist=l_twist)
        lv_placed = F.place(lv, az_l, radius=float(stem_radii[idx]) * 0.55, height=0.0)
        lv_placed += anchor
        stem.add(lv_placed, lf, luv, lcols, lt * 0.3, seed=float(rng.random()))

    return [petals, stamens, anthers, pistil, stem]


# ---------------------------------------------------------------------------
# Cycles materials (radiant silky porcelain white & plush golden pollen)
# ---------------------------------------------------------------------------

def _lily_petal_material(name: str) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")

    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Roughness"].default_value = 0.38
    bsdf.inputs["Subsurface Weight"].default_value = 0.34
    bsdf.inputs["Subsurface Scale"].default_value = 0.038
    if "Subsurface Radius" in bsdf.inputs:
        bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.97, 0.86)
    bsdf.inputs["Sheen Weight"].default_value = 0.45
    bsdf.inputs["Sheen Roughness"].default_value = 0.34
    bsdf.inputs["Coat Weight"].default_value = 0.02
    bsdf.inputs["Coat Roughness"].default_value = 0.45
    if "Emission Color" in bsdf.inputs and "Emission Strength" in bsdf.inputs:
        nt.links.new(attr.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.085

    trans = nt.nodes.new("ShaderNodeBsdfTranslucent")
    nt.links.new(attr.outputs["Color"], trans.inputs["Color"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = 0.18
    nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
    nt.links.new(trans.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])

    uvn = nt.nodes.new("ShaderNodeUVMap")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 24.0
    wave.inputs["Distortion"].default_value = 2.0
    wave.inputs["Detail"].default_value = 2.0
    nt.links.new(uvn.outputs["UV"], wave.inputs["Vector"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.055
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def _pollen_material(name: str) -> bpy.types.Material:
    mat = F.solid_material(name, roughness=0.82, sheen=0.65, subsurface=0.14)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 115.0
    noise.inputs["Detail"].default_value = 6.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def materials():
    return {
        "petal": _lily_petal_material("M_LilyPetal"),
        "filament": F.solid_material("M_LilyFilament", roughness=0.38, sheen=0.18, subsurface=0.28),
        "anther": _pollen_material("M_LilyAnther"),
        "pistil": F.solid_material("M_LilyPistil", roughness=0.45, sheen=0.38, subsurface=0.24),
        "stem": F.solid_material("M_LilyStem", roughness=0.44, sheen=0.22, subsurface=0.18),
    }
