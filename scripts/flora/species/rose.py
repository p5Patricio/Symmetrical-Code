"""Hybrid tea garden rose (Rosa x hybrida): cybersecurity service.

Real reference: deep velvet crimson petals in a dense high-centered phyllotactic
spiral (40 petals), innermost petals tightly furled around a high cone, mid and
outer petals opening into a lush goblet with smoothly reflexed tips and saddle-
curved rolled upper edges; urn-shaped green hip with 5 pointed sepals that hug
the closed bud cleanly and reflex in bloom; short thorny stem with recurved
mahogany-crimson prickles and serrated trifoliate rose leaves.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import bpy
import numpy as np

import flora as F

# Many petals already: a lighter density keeps the model under ~2 MB.
DENSITY = 1.25

PALETTE = {
    "core": "#2d0309",
    "deep": "#7a0f1f",
    "crimson": "#c8102e",
    "velvet_hi": "#dc1838",
    "edge": "#500712",
    "sepal_base": "#2a4e1f",
    "sepal_mid": "#406d2c",
    "sepal_tip": "#6b2227",
    "hip": "#355b24",
    "stem": "#2b4a1f",
    "stem_dark": "#1c3214",
    "thorn_base": "#59181f",
    "thorn_tip": "#9e363c",
    "leaf_dark": "#143012",
    "leaf_mid": "#234b1b",
    "leaf_vein": "#3b6b2a",
    "leaf_edge": "#541c1c",
}

ACCENT = "#c8102e"


# ---------------------------------------------------------------------------
# Custom rose petal geometry (signed circular wrap: cupped belly -> rolled lip)
# ---------------------------------------------------------------------------

@dataclass
class RosePetalPose:
    tilt: float
    curl: float
    curl_power: float
    cup: float
    rollback: float = 0.0      # negative transverse curvature at upper lip (edges roll back)
    twist: float = 0.0
    tip_arch: float = 0.0      # subtle soft central crest (never spiky)


def _smoothstep(edge0: float, edge1: float, x: np.ndarray) -> np.ndarray:
    s = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return s * s * (3.0 - 2.0 * s)


def _signed_circular_wrap(half_w: np.ndarray, xn: np.ndarray, wrap: np.ndarray):
    """Map transverse coordinate xn in [-1, 1] onto a circular arc of signed angle `wrap`.

    Positive `wrap` cups edges inward (+inward); negative `wrap` rolls edges
    smoothly backward (-inward). Uses Taylor expansion near wrap == 0 for smooth
    inflection with zero pinching or creases.
    """
    ang = xn * wrap
    small = np.abs(wrap) < 1e-3
    safe_wrap = np.where(small, 1.0, wrap)
    R = half_w / safe_wrap
    X_circ = R * np.sin(ang)
    inw_circ = R * (1.0 - np.cos(ang))
    X_lin = half_w * xn * (1.0 - (ang ** 2) / 6.0)
    inw_lin = half_w * (xn ** 2) * wrap * 0.5
    X = np.where(small, X_lin, X_circ)
    inward = np.where(small, inw_lin, inw_circ)
    return X, inward


def _rose_petal_sheet(
    length: float,
    width: float,
    pose: RosePetalPose,
    *,
    width_peak: float = 0.62,
    tip: float = 0.48,
    base_width: float = 0.21,
    ruffle: float = 0.008,
    ruffle_freq: float = 2.5,
    nu: int = 18,
    nv: int = 23,
    phase: float = 0.0,
    asymmetry: float = 0.0,
):
    """Build a smooth rose petal sheet in local coordinates (+Z up, +Y outward)."""
    nu, nv = F.scaled_grid(nu, nv)
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    ds = length / (nv - 1)

    alpha = pose.tilt + pose.curl * (t ** pose.curl_power)
    cy = np.concatenate([[0.0], np.cumsum(np.sin(alpha[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.cos(alpha[:-1]) * ds)])
    ny, nz = np.cos(alpha), -np.sin(alpha)

    # Broad obovate rose-petal outline with plush, full rounded crown and generous base coverage.
    a = math.log(0.5) / math.log(max(1e-3, min(0.999, width_peak)))
    body = np.sin(np.pi * np.clip(t, 0.0, 1.0) ** a) ** tip
    half_w = 0.5 * width * np.maximum(body, base_width * (1.0 - t) ** 1.65)

    xn = u[None, :]
    tn = t[:, None]

    # Smooth differential-geometry saddle transition:
    # lower belly cups inward (+pose.cup), upper margin rolls smoothly backward (-pose.rollback).
    rb_mask = _smoothstep(0.48, 0.96, tn)
    wrap = pose.cup * (1.0 - 0.74 * rb_mask * min(1.0, pose.rollback * 1.15)) - pose.rollback * 1.18 * rb_mask
    X, inward = _signed_circular_wrap(half_w[:, None], xn, wrap)

    # Extra gentle outward curl on the upper velvet lip for rich 3D depth.
    if pose.rollback > 0.0:
        lip_curl = _smoothstep(0.60, 1.0, tn) ** 1.55
        inward -= pose.rollback * length * 0.068 * lip_curl * (0.4 + 0.6 * (xn ** 2))

    # Subtle soft central crest along the upper crown (no sharp points).
    s_shift = np.zeros((nv, nu))
    if pose.tip_arch > 0.0:
        center_crest = np.exp(-(xn ** 2) / 0.38) * _smoothstep(0.65, 1.0, tn)
        s_shift += pose.tip_arch * length * 0.042 * center_crest

    # Subtle organic undulation + natural asymmetry.
    if ruffle > 0.0:
        inward += (
            ruffle
            * length
            * np.sin(ruffle_freq * np.pi * xn + phase)
            * (np.abs(xn) ** 1.6)
            * (tn ** 1.5)
        )
    if asymmetry != 0.0:
        inward += asymmetry * length * 0.016 * xn * (tn ** 1.3)

    Y = cy[:, None] - inward * ny[:, None] + s_shift * np.sin(alpha)[:, None]
    Z = cz[:, None] - inward * nz[:, None] + s_shift * np.cos(alpha)[:, None]

    if pose.twist != 0.0:
        ang = pose.twist * (tn ** 1.1)
        dx, dy = X, Y - cy[:, None]
        X = dx * np.cos(ang) - dy * np.sin(ang)
        Y = cy[:, None] + dx * np.sin(ang) + dy * np.cos(ang)

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            idx = j * nu + i
            faces.append((idx, idx + 1, idx + nu + 1, idx + nu))
    uv = np.stack(np.meshgrid((u + 1.0) * 0.5, t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nu)
    return verts, np.array(faces), uv, tt


def _rose_petal_colors(uv: np.ndarray, radial_p: float, rng: np.random.Generator) -> np.ndarray:
    """Deep velvet crimson gradient: dark claret heart -> glowing crimson -> rich dark edge."""
    t = uv[:, 1]
    edge = np.abs(uv[:, 0] * 2.0 - 1.0) ** 2.3
    tip_rim = _smoothstep(0.76, 1.0, t)

    body_stops = [
        (0.0, PALETTE["core"]),
        (0.18, PALETTE["deep"]),
        (0.52, PALETTE["crimson"]),
        (0.82, PALETTE["velvet_hi"]),
        (1.0, PALETTE["deep"]),
    ]
    edge_stops = [
        (0.0, PALETTE["core"]),
        (0.28, PALETTE["deep"]),
        (0.72, PALETTE["edge"]),
        (1.0, PALETTE["core"]),
    ]
    col = F.ramp(body_stops, t)
    ecol = F.ramp(edge_stops, t)
    rim_mix = np.clip(0.52 * edge + 0.36 * tip_rim * (0.45 + 0.55 * edge), 0.0, 0.82)
    col = col * (1.0 - rim_mix[:, None]) + ecol * rim_mix[:, None]

    # Deep velvet shadow in the heart, luminous crimson across mid-outer whorls, rich ruby rim.
    depth_shade = 0.68 + 0.44 * (radial_p ** 0.65) - 0.08 * (radial_p ** 3.0) + rng.uniform(-0.025, 0.025)
    return np.clip(col * depth_shade, 0.0, 1.0)


# ---------------------------------------------------------------------------
# Serrated rose leaflets & recurved thorns
# ---------------------------------------------------------------------------

def _serrated_leaflet(
    length: float,
    width: float,
    *,
    arch: float = 0.46,
    v_fold: float = 0.16,
    teeth: int = 10,
    tooth_depth: float = 0.14,
    nu: int = 9,
    nv: int = 28,
):
    """Build a smooth, botanically serrated rose leaflet (+Y forward, +Z up)."""
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    ds = length / (nv - 1)

    pitch = 0.14 - arch * (t ** 1.45)
    cy = np.concatenate([[0.0], np.cumsum(np.cos(pitch[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.sin(pitch[:-1]) * ds)])

    a = math.log(0.5) / math.log(0.43)
    base_w = np.sin(np.pi * np.clip(t, 0.0, 1.0) ** a) ** 0.86
    serr_mask = _smoothstep(0.08, 0.16, t) * (1.0 - _smoothstep(0.86, 0.95, t))
    saw = (t * teeth) % 1.0
    tooth = np.where(saw < 0.72, saw / 0.72, (1.0 - saw) / 0.28)
    half_w = 0.5 * width * base_w * (1.0 + tooth_depth * serr_mask * tooth)

    xn = u[None, :]
    X = half_w[:, None] * xn
    z_off = v_fold * half_w[:, None] * (np.abs(xn) ** 1.15) - 0.08 * half_w[:, None] * (xn ** 2)

    Y = cy[:, None] - z_off * np.sin(pitch)[:, None]
    Z = cz[:, None] + z_off * np.cos(pitch)[:, None]

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            idx = j * nu + i
            faces.append((idx, idx + 1, idx + nu + 1, idx + nu))
    uv = np.stack(np.meshgrid((u + 1.0) * 0.5, t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nu)

    edge = np.abs(uv[:, 0] * 2.0 - 1.0)
    vein = np.exp(-((uv[:, 0] * 2.0 - 1.0) ** 2) / 0.04)
    col = F.ramp([(0.0, PALETTE["leaf_dark"]), (0.55, PALETTE["leaf_mid"]), (1.0, PALETTE["leaf_dark"])], tt)
    vein_col = F.hex_rgb(PALETTE["leaf_vein"])
    edge_col = F.hex_rgb(PALETTE["leaf_edge"])
    col = col * (1.0 - 0.28 * vein[:, None]) + vein_col * (0.28 * vein[:, None])
    edge_mix = np.clip((edge ** 3.6) * 0.75, 0.0, 0.75)
    col = col * (1.0 - edge_mix[:, None]) + edge_col * edge_mix[:, None]
    return verts, np.array(faces), uv, col, tt


def _transform_points(verts: np.ndarray, origin, yaw: float, pitch: float = 0.0, roll: float = 0.0) -> np.ndarray:
    """Rotate local (+Y forward, +Z up, +X right) points and translate to `origin`."""
    v = verts.copy()
    if roll:
        c, s = math.cos(roll), math.sin(roll)
        v[:, 0], v[:, 2] = v[:, 0] * c - v[:, 2] * s, v[:, 0] * s + v[:, 2] * c
    if pitch:
        c, s = math.cos(pitch), math.sin(pitch)
        v[:, 1], v[:, 2] = v[:, 1] * c - v[:, 2] * s, v[:, 1] * s + v[:, 2] * c
    if yaw:
        c, s = math.cos(yaw), math.sin(yaw)
        v[:, 0], v[:, 1] = v[:, 0] * c - v[:, 1] * s, v[:, 0] * s + v[:, 1] * c
    v += np.asarray(origin, dtype=np.float64)
    return v


def _add_compound_leaf(
    part: F.Part,
    origin: np.ndarray,
    yaw: float,
    *,
    scale: float = 1.0,
    pitch: float = -0.10,
    roll: float = 0.0,
    bud_pitch_delta: float = 0.24,
    rng: np.random.Generator,
):
    """Add a trifoliate serrated rose leaf (rachis + 3 leaflets) with subtle bud tuck."""
    rachis_len = 0.66 * scale

    def make_leaf_pose(p_ang: float):
        r_pts = F.curve(
            [
                (0.0, 0.0, 0.0),
                (0.0, rachis_len * 0.48, 0.04 * scale),
                (0.0, rachis_len, -0.04 * scale),
            ],
            samples=5,
        )
        r_rad = np.linspace(0.022 * scale, 0.012 * scale, len(r_pts))
        rv, rf, ruv, rt = F.tube(r_pts, r_rad, sides=6, cap=True)
        rv = _transform_points(rv, origin, yaw, pitch=p_ang, roll=roll)

        lv0, lf0, luv0, lcol0, lt0 = _serrated_leaflet(
            0.78 * scale, 0.46 * scale, arch=0.46, v_fold=0.16, teeth=10,
        )
        lv0 = _transform_points(lv0, r_pts[-1] - np.array([0.0, 0.02 * scale, 0.0]), 0.0, pitch=-0.10)
        lv0 = _transform_points(lv0, origin, yaw, pitch=p_ang, roll=roll)

        lat_anchor = r_pts[len(r_pts) // 2]
        lat_data = []
        for side in (-1.0, 1.0):
            lv, lf, luv, lcol, lt = _serrated_leaflet(
                0.56 * scale, 0.34 * scale, arch=0.38, v_fold=0.14, teeth=8,
            )
            lv = _transform_points(
                lv,
                lat_anchor + np.array([side * 0.02 * scale, 0.0, 0.0]),
                side * 1.02,
                pitch=-0.06,
                roll=side * 0.20,
            )
            lv = _transform_points(lv, origin, yaw, pitch=p_ang, roll=roll)
            lat_data.append((lv, lf, luv, lcol, lt))

        return (rv, rf, ruv, rt), (lv0, lf0, luv0, lcol0, lt0), lat_data

    (rv, rf, ruv, rt), (lv0, lf0, luv0, lcol0, lt0), lat_bloom = make_leaf_pose(pitch)
    (rv_b, _, _, _), (lv0_b, _, _, _, _), lat_bud = make_leaf_pose(pitch + bud_pitch_delta)

    seed = float(rng.random())
    rcol = F.ramp([(0.0, PALETTE["thorn_base"]), (0.3, PALETTE["stem"]), (1.0, PALETTE["leaf_mid"])], rt)
    part.add(rv, rf, ruv, rcol, rt * 0.35, seed=seed, bud=rv_b)
    part.add(lv0, lf0, luv0, lcol0, 0.25 + 0.75 * lt0, seed=seed, bud=lv0_b)
    for (lv, lf, luv, lcol, lt), (lv_b, _, _, _, _) in zip(lat_bloom, lat_bud):
        part.add(lv, lf, luv, lcol, 0.20 + 0.80 * lt, seed=seed, bud=lv_b)


def _rose_thorn(length: float = 0.21, base_z: float = 0.15, base_x: float = 0.036):
    """Build a laterally compressed, downward-hooked rose prickle (+Y out, -Z hook)."""
    nv = 9
    sides = 8
    t = np.linspace(0.0, 1.0, nv)
    ang = np.linspace(0.0, 2.0 * np.pi, sides, endpoint=False)

    cy = length * (t ** 0.90)
    cz = -length * 0.58 * (t ** 2.15)
    dy = np.gradient(cy)
    dz = np.gradient(cz)
    nlen = np.hypot(dy, dz) + 1e-12
    ny, nz = -dz / nlen, dy / nlen

    rx = base_x * ((1.0 - t) ** 1.50)
    rz = base_z * ((1.0 - t) ** 1.70)
    rx[-1] = 0.001
    rz[-1] = 0.001

    verts = []
    uvs = []
    for k in range(nv):
        cx_ring = rx[k] * np.cos(ang)
        cn_ring = rz[k] * np.sin(ang)
        px = cx_ring
        py = cy[k] + cn_ring * ny[k] - 0.015 * (1.0 - t[k])
        pz = cz[k] + cn_ring * nz[k]
        verts.append(np.stack([px, py, pz], axis=-1))
        uvs.append(np.stack([ang / (2.0 * np.pi), np.full(sides, t[k])], axis=-1))

    verts = np.concatenate(verts)
    uvs = np.concatenate(uvs)
    faces = []
    for k in range(nv - 1):
        for i in range(sides):
            a = k * sides + i
            b = k * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))

    tip_pt = np.array([[0.0, cy[-1] + 0.004, cz[-1] - 0.004]])
    ci = len(verts)
    verts = np.vstack([verts, tip_pt])
    uvs = np.vstack([uvs, [0.5, 1.0]])
    last = (nv - 1) * sides
    for i in range(sides):
        faces.append((last + i, last + (i + 1) % sides, ci, ci))

    tt = np.append(np.repeat(t, sides), 1.0)
    cols = F.ramp(
        [(0.0, PALETTE["stem"]), (0.18, PALETTE["thorn_base"]), (0.72, PALETTE["thorn_tip"]), (1.0, "#ba4e47")],
        tt,
    )
    return verts, np.array(faces), uvs, cols, tt


# ---------------------------------------------------------------------------
# Main species builder
# ---------------------------------------------------------------------------

def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    sepals = F.Part("Sepals", "sepal")
    leaves = F.Part("Leaves", "leaf")
    stem = F.Part("Stem", "stem")

    # 1. Rose petals: 40 petals in a balanced high-centered phyllotactic spiral.
    n_petals = 40
    base_offset = 0.78
    for i in range(n_petals):
        p = i / (n_petals - 1)
        az = base_offset + i * F.GOLDEN_ANGLE + rng.normal(0.0, 0.022)
        jitter = 1.0 + rng.normal(0.0, 0.024)

        length = (0.86 + 0.36 * (p ** 0.72) - 0.04 * (p ** 3.0)) * jitter
        width = (0.62 + 0.62 * (p ** 0.78) - 0.03 * (p ** 3.0)) * jitter

        # Tight, gap-free radial seating at the hip with strictly monotonic bud->bloom clearance.
        r_bloom = 0.040 + 0.278 * (p ** 1.06)
        r_bud = 0.025 + 0.172 * (p ** 1.08)
        height = 0.17 * (1.0 - p ** 0.85)

        # Bloom pose: silky coiled heart -> lush goblet -> reflexed saddle-rolled outer rosette.
        tilt_b = 0.04 + 0.86 * (p ** 1.28) + float(rng.normal(0.0, 0.015))
        curl_b = -0.34 + 1.46 * (p ** 1.40) + float(rng.normal(0.0, 0.018))
        cpow_b = 2.42 - 0.30 * p
        cup_b = 1.92 - 1.22 * (p ** 0.90)
        rb_b = 0.84 * (max(0.0, (p - 0.26) / 0.74) ** 1.25)
        twist_b = 0.25 * ((1.0 - p) ** 2.2)
        arch_b = 0.12 * (p ** 1.3)

        bloom_pose = RosePetalPose(
            tilt=tilt_b,
            curl=curl_b,
            curl_power=cpow_b,
            cup=cup_b,
            rollback=rb_b,
            twist=twist_b,
            tip_arch=arch_b,
        )

        # Pointed-ovoid closed rosebud cleanly cradled inside the 5 sepals.
        bud_pose = RosePetalPose(
            tilt=0.03 + 0.185 * (p ** 1.08),
            curl=-0.24 - 0.44 * (p ** 1.08),
            curl_power=1.32,
            cup=1.96 - 0.50 * (p ** 0.95),
            rollback=0.0,
            twist=0.24 * ((1.0 - p) ** 1.5),
            tip_arch=0.0,
        )

        phase = float(rng.uniform(0.0, 2.0 * np.pi))
        asym = float(rng.normal(0.0, 0.20))
        ruff = 0.005 + 0.009 * p

        v_open, faces, uv, tt = _rose_petal_sheet(
            length, width, bloom_pose,
            ruffle=ruff, ruffle_freq=2.5, nu=18, nv=23, phase=phase, asymmetry=asym,
        )
        v_bud, _, _, _ = _rose_petal_sheet(
            length, width, bud_pose,
            ruffle=ruff * 0.20, ruffle_freq=2.5, nu=18, nv=23, phase=phase, asymmetry=asym * 0.2,
        )
        cols = _rose_petal_colors(uv, p, rng)
        seed = float(rng.random())
        petals.add(
            F.place(v_open, az, r_bloom, height),
            faces,
            uv,
            cols,
            tt,
            seed=seed,
            bud=F.place(v_bud, az, r_bud, height),
        )

    # Dark crimson inner core deep inside the spiral heart (prevents any light leak).
    core_prof = [(0.0, 0.34), (0.045, 0.30), (0.065, 0.15), (0.055, 0.0)]
    cv, cf, cuv, ct = F.lathe(core_prof, segments=14)
    petals.add(cv, cf, cuv, F.ramp([(0.0, PALETTE["core"]), (1.0, "#1d0206")], ct), np.zeros(len(cv)))

    # 2. Seamless urn-shaped green rose hip + 5 pointed sepals hugging snugly outside the bud.
    hip_prof = [
        (0.236, 0.00),
        (0.248, -0.055),
        (0.238, -0.145),
        (0.188, -0.255),
        (0.112, -0.355),
        (0.072, -0.43),
    ]
    hv, hf, huv, ht = F.lathe(hip_prof, segments=28)
    hcol = F.ramp([(0.0, PALETTE["sepal_base"]), (0.55, PALETTE["hip"]), (1.0, PALETTE["stem"])], ht)
    sepals.add(hv, hf, huv, hcol, np.zeros(len(hv)))

    sepal_spec = F.PetalSpec(
        length=1.22,
        width=0.34,
        width_peak=0.25,
        tip=1.40,
        base_width=0.66,
        ruffle=0.008,
        ruffle_freq=2.4,
        midrib=0.016,
        nu=10,
        nv=17,
        colors=[
            (0.0, PALETTE["sepal_base"]),
            (0.55, PALETTE["sepal_mid"]),
            (0.86, PALETTE["sepal_base"]),
            (1.0, PALETTE["sepal_tip"]),
        ],
        edge_colors=[
            (0.0, PALETTE["sepal_base"]),
            (0.65, PALETTE["sepal_mid"]),
            (1.0, PALETTE["sepal_tip"]),
        ],
        # In bloom: reflexed gracefully outward/downward below the crimson petals.
        bloom=F.PetalShape(tilt=1.40, curl=0.46, curl_power=1.65, cup=0.34),
        # In bud: clasping snugly around the ovoid crimson bud with clean positive clearance.
        bud=F.PetalShape(tilt=0.34, curl=-0.63, curl_power=1.38, cup=0.50),
    )
    F.add_whorl(
        sepals,
        sepal_spec,
        5,
        radius=0.232,
        height=-0.032,
        offset=0.28,
        bloom_k=1.0,
        bud_k=1.0,
        size_jitter=0.035,
        angle_jitter=0.025,
        spiral=False,
        rng=rng,
        bud_radius=0.244,
    )

    # 3. Short gracefully curved stem with protective recurved thorns.
    stem_pts = F.curve(
        [
            (0.0, 0.0, -0.39),
            (0.03, 0.02, -0.96),
            (-0.02, 0.07, -1.56),
            (-0.07, 0.13, -2.18),
        ],
        samples=8,
    )
    stem_rad = np.linspace(0.070, 0.084, len(stem_pts))
    sv, sf, suv, st = F.tube(stem_pts, stem_rad, sides=12, cap=False)
    scol = F.ramp([(0.0, PALETTE["hip"]), (0.35, PALETTE["stem"]), (1.0, PALETTE["stem_dark"])], st)
    stem.add(sv, sf, suv, scol, np.zeros(len(sv)))

    def stem_at(s: float):
        idx_f = s * (len(stem_pts) - 1)
        i0 = min(int(idx_f), len(stem_pts) - 2)
        frac = idx_f - i0
        pos = stem_pts[i0] * (1.0 - frac) + stem_pts[i0 + 1] * frac
        rad = float(stem_rad[i0] * (1.0 - frac) + stem_rad[i0 + 1] * frac)
        return pos, rad

    # 7 recurved thorns spiraling down the stem; several aligned to hero silhouette edges (+0.96, -2.18).
    thorn_layout = [
        (0.18, -2.18, 0.21),
        (0.29, 0.96, 0.21),
        (0.41, -0.55, 0.20),
        (0.52, -2.20, 0.22),
        (0.64, 0.94, 0.21),
        (0.76, 2.35, 0.20),
        (0.87, -2.05, 0.19),
    ]
    for s_pos, yaw, t_len in thorn_layout:
        pos, rad = stem_at(s_pos)
        out_dir = np.array([-math.sin(yaw), math.cos(yaw), 0.0])
        tv, tf, tuv, tcol, tt = _rose_thorn(length=t_len, base_z=t_len * 0.72, base_x=0.036)
        tv = _transform_points(tv, pos + out_dir * (rad * 0.80), yaw)
        stem.add(tv, tf, tuv, tcol, np.zeros(len(tv)))

    # 4. Three serrated compound rose leaves framing the lower bloom and thorny stem.
    leaf_layout = [
        (0.30, -0.92, 0.90, 0.00, -0.26),
        (0.48, 1.32, 0.96, -0.06, 0.30),
        (0.66, -2.52, 0.86, -0.08, 0.18),
    ]
    for s_pos, yaw, sc, pitch, roll in leaf_layout:
        pos, rad = stem_at(s_pos)
        out_dir = np.array([-math.sin(yaw), math.cos(yaw), 0.0])
        _add_compound_leaf(
            leaves,
            pos + out_dir * (rad * 0.75),
            yaw,
            scale=sc,
            pitch=pitch,
            roll=roll,
            bud_pitch_delta=0.24,
            rng=rng,
        )

    return [petals, sepals, leaves, stem]


def materials():
    # Deep crimson velvet: matte plush body, saturated ruby-crimson grazing sheen, warm backlight glow.
    petal_mat = F.petal_material(
        "M_RosePetal",
        subsurface=0.25,
        sheen=0.90,
        roughness=0.72,
        translucency=0.18,
        coat=0.0,
    )
    nt = petal_mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Sheen Roughness"].default_value = 0.50
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.12
    if "Sheen Tint" in bsdf.inputs:
        try:
            bsdf.inputs["Sheen Tint"].default_value = (1.0, 0.09, 0.15, 1.0)
        except TypeError:
            pass
    for node in nt.nodes:
        if node.type == "TEX_WAVE":
            node.inputs["Scale"].default_value = 30.0
            node.inputs["Distortion"].default_value = 4.5
        elif node.type == "BUMP":
            node.inputs["Strength"].default_value = 0.032

    # Rich botanical dark-green satin foliage (zero harsh mirror glare on any leaflet).
    leaf_mat = F.petal_material(
        "M_RoseLeaf",
        subsurface=0.10,
        sheen=0.04,
        roughness=0.44,
        translucency=0.08,
        coat=0.04,
    )
    lnt = leaf_mat.node_tree
    lbsdf = next(n for n in lnt.nodes if n.type == "BSDF_PRINCIPLED")
    if "Specular IOR Level" in lbsdf.inputs:
        lbsdf.inputs["Specular IOR Level"].default_value = 0.16
    if "Coat Roughness" in lbsdf.inputs:
        lbsdf.inputs["Coat Roughness"].default_value = 0.38
    for node in lnt.nodes:
        if node.type == "BUMP":
            node.inputs["Strength"].default_value = 0.032

    return {
        "petal": petal_mat,
        "sepal": F.solid_material("M_RoseSepal", roughness=0.52, sheen=0.22, subsurface=0.10),
        "leaf": leaf_mat,
        "stem": F.solid_material("M_RoseStem", roughness=0.46, sheen=0.12, subsurface=0.06),
    }
