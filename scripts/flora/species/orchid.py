"""Phalaenopsis orchid (moth orchid): artificial intelligence service.

Real reference: an arching inflorescence (flower spike) emerging from a compact
basal rosette of 2 broad, fleshy, dark-green leaves; 3 zygomorphic (bilaterally
symmetric) open flowers staggered along the arching spike plus 2 small round
buds at the tip. Each flower has 3 ovate-elliptic sepals, 2 broad rounded
lateral petals in vivid magenta-violet (#b0148c / #d43fae) with darker radiating
veins toward the center, a sculpted 3-lobed deep-magenta labellum with curling
apical tendrils and a golden-yellow callus, and a small pearl-white column.
"""

from __future__ import annotations

import math

import numpy as np

import flora as F

PALETTE = {
    "petal_throat": "#48023a",
    "petal_deep": "#7a0762",
    "petal_vein": "#4b023d",
    "petal_mid": "#b0148c",
    "petal_bright": "#d43fae",
    "petal_rim": "#ec78d0",
    "lip_dark": "#520339",
    "lip_mid": "#8f0969",
    "lip_bright": "#c21890",
    "callus": "#ffcb1f",
    "callus_deep": "#e48808",
    "column": "#fffafd",
    "column_blush": "#dfadd6",
    "bud_green": "#4c6f34",
    "bud_plum": "#87136d",
    "stem_base": "#1f441d",
    "stem_mid": "#315a28",
    "stem_tip": "#4e3d46",
    "leaf_dark": "#0c2813",
    "leaf_mid": "#17401f",
    "leaf_light": "#2c612f",
}

ACCENT = "#c4249b"


# ---------------------------------------------------------------------------
# Local geometry & transform helpers
# ---------------------------------------------------------------------------

def _normalize(v: np.ndarray) -> np.ndarray:
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


def _flower_frame(forward: np.ndarray, up_hint: np.ndarray | None = None):
    """Build an orthonormal right-handed (right, up, forward) basis."""
    fwd = _normalize(np.asarray(forward, dtype=np.float64))
    up_ref = np.array([0.0, 0.0, 1.0]) if up_hint is None else _normalize(np.asarray(up_hint, dtype=np.float64))
    if abs(np.dot(fwd, up_ref)) > 0.96:
        up_ref = np.array([0.0, 1.0, 0.0])
    right = _normalize(np.cross(fwd, up_ref))
    up = _normalize(np.cross(right, fwd))
    if np.dot(up, up_ref) < 0:
        up = -up
        right = -right
    return right, up, fwd


def _to_world(verts: np.ndarray, origin: np.ndarray, right: np.ndarray,
              up: np.ndarray, fwd: np.ndarray, scale: float = 1.0) -> np.ndarray:
    """Transform flower-local (X=right, Y=up, Z=forward) points to world space."""
    v = verts * scale
    return (origin[None, :]
            + v[:, 0:1] * right[None, :]
            + v[:, 1:2] * up[None, :]
            + v[:, 2:3] * fwd[None, :])


def _quad_faces(nv: int, nu: int) -> np.ndarray:
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    return np.array(faces, dtype=np.int64)


def _orchid_petal_colors(uv: np.ndarray, *, is_lateral_petal: bool = True,
                         shade: float = 1.0) -> np.ndarray:
    """Vivid magenta-violet Phalaenopsis gradient with crisp dark radiating veins."""
    u = uv[:, 0] * 2.0 - 1.0  # -1..1 across petal width
    t = uv[:, 1]              # 0 base -> 1 tip

    # Vivid magenta-violet (#b0148c -> #d43fae) with rich dark throat and luminous rim
    stops = [
        (0.00, PALETTE["petal_throat"]),
        (0.13, PALETTE["petal_deep"]),
        (0.42, PALETTE["petal_mid"]),
        (0.82, PALETTE["petal_bright"]),
        (1.00, PALETTE["petal_rim"]),
    ]
    col = F.ramp(stops, t)

    # Soft luminous lilac-magenta glow along the outer edge
    edge_band = np.clip((np.abs(u) - 0.76) / 0.24, 0.0, 1.0) ** 1.7 * np.clip((t - 0.16) / 0.84, 0.0, 1.0)
    rim_col = F.hex_rgb(PALETTE["petal_rim"])
    col = col * (1.0 - 0.26 * edge_band[:, None]) + rim_col[None, :] * (0.26 * edge_band[:, None])

    # Crisp dark-magenta radiating venation strongest near the center/throat
    n_veins = 12.0 if is_lateral_petal else 8.0
    fan = u * n_veins * (0.72 + 0.36 * t - 0.08 * t ** 2)
    primary = np.abs(np.cos(math.pi * fan)) ** 9.0
    secondary = np.abs(np.cos(math.pi * fan * 2.0 + 0.45)) ** 13.0
    cross_v = 0.5 + 0.5 * np.sin(math.pi * t * 16.0 + np.abs(u) * 5.0)
    vein_mask = np.clip(primary + 0.30 * secondary * (0.65 + 0.35 * cross_v), 0.0, 1.0)

    radial_fade = np.exp(-((t - 0.17) / 0.48) ** 2) * (1.0 - 0.42 * np.abs(u) ** 2.0)
    radial_fade *= np.clip(t / 0.04, 0.0, 1.0)
    vein_strength = (0.78 if is_lateral_petal else 0.62) * vein_mask * radial_fade

    vein_col = F.hex_rgb(PALETTE["petal_vein"])
    col = col * (1.0 - vein_strength[:, None]) + vein_col[None, :] * vein_strength[:, None]

    # Deep velvet shadow right at the basal throat
    throat = np.exp(-((t / 0.14) ** 2)) * np.exp(-((u / 0.66) ** 2))
    throat_col = F.hex_rgb(PALETTE["petal_throat"])
    col = col * (1.0 - 0.52 * throat[:, None]) + throat_col[None, :] * (0.52 * throat[:, None])

    return col * shade


def _orchid_sheet(spec: F.PetalSpec, shape: F.PetalShape, *,
                  side_asym: float = 0.0, falcate: float = 0.0,
                  bud_scale: float = 1.0, wave_amp: float = 0.0):
    """Build a sculpted orchid sepal/petal sheet in petal-local coords."""
    verts, faces, uv, tt = F.petal_sheet(spec, shape)
    nu, nv = F.grid_size(spec)
    v = verts.reshape(nv, nu, 3)
    t = np.linspace(0.0, 1.0, nv)[:, None]
    u = np.linspace(-1.0, 1.0, nu)[None, :]

    if side_asym != 0.0:
        lobe = 1.0 + side_asym * np.tanh(u * 1.35) * np.sin(math.pi * t) ** 0.85
        v[:, :, 0] *= lobe

    if falcate != 0.0:
        v[:, :, 0] += falcate * spec.length * (t ** 1.6)

    if wave_amp != 0.0:
        undul = wave_amp * spec.length * np.sin(2.4 * math.pi * t + 0.5) * (np.abs(u) ** 1.8) * np.sin(math.pi * t)
        v[:, :, 1] += undul

    v *= bud_scale
    return v.reshape(-1, 3), faces, uv, tt


def _build_labellum(origin: np.ndarray, right: np.ndarray, up: np.ndarray,
                    fwd: np.ndarray, scale: float, part: F.Part, seed: float):
    """Add a sculpted 3-lobed Phalaenopsis labellum (lip) + tendrils + yellow callus."""

    def xform(pts):
        return _to_world(pts, origin, right, up, fwd, scale)

    # --- 1. Central Mid-Lobe (sculpted kite/anchor shield curving forward & down) ---
    nu, nv = 15, 18
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    T, U = np.meshgrid(t, u, indexing="ij")

    w_mid = 0.120 * (np.sin(math.pi * np.clip(T, 0, 1) ** 0.82) ** 0.78) + 0.024 * (1.0 - T) ** 1.6
    w_mid *= 0.86 + 0.24 * np.sin(math.pi * T)

    cz = 0.030 + 0.278 * T - 0.035 * T ** 3
    cy = -0.026 - 0.034 * T - 0.092 * T ** 2.0

    keel = 0.020 * np.exp(-((U / 0.28) ** 2)) * np.sin(math.pi * T)
    cup = -0.022 * (U ** 2) * (0.35 + 0.65 * T)

    X = w_mid * U
    Y = cy + keel + cup
    Z = cz - 0.015 * (U ** 2) * T
    v_open = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)

    cz_b = 0.030 + 0.115 * T
    cy_b = -0.014 - 0.012 * T + 0.016 * T ** 2
    v_bud = np.stack([0.38 * w_mid * U, cy_b + 0.008 * (U ** 2), cz_b], axis=-1).reshape(-1, 3)

    faces = _quad_faces(nv, nu)
    uv = np.stack([(U + 1.0) * 0.5, T], axis=-1).reshape(-1, 2)
    tt = T.ravel()

    col = F.ramp([
        (0.00, PALETTE["callus_deep"]),
        (0.16, PALETTE["lip_dark"]),
        (0.55, PALETTE["lip_mid"]),
        (1.00, PALETTE["lip_bright"]),
    ], tt)
    keel_hi = np.exp(-((U.ravel() / 0.24) ** 2)) * np.clip(1.0 - tt * 1.4, 0.0, 1.0)
    col = col * (1.0 - 0.44 * keel_hi[:, None]) + F.hex_rgb(PALETTE["callus"])[None, :] * (0.44 * keel_hi[:, None])

    part.add(xform(v_open), faces, uv, col, tt, seed, bud=xform(v_bud))

    # --- 2. Two Erect Flared Lateral Lobes (framing the white column) ---
    for sign in (-1.0, 1.0):
        nu_l, nv_l = 13, 16
        tl = np.linspace(0.0, 1.0, nv_l)
        ul = np.linspace(-1.0, 1.0, nu_l)
        Tl, Ul = np.meshgrid(tl, ul, indexing="ij")

        wl = 0.094 * (np.sin(math.pi * Tl ** 0.74) ** 0.64) + 0.028 * (1.0 - Tl) ** 1.5

        cx = sign * (0.024 + 0.106 * np.sin(math.pi * 0.55 * Tl) + 0.018 * Tl ** 2.0)
        cy = -0.036 + 0.178 * (Tl ** 1.05)
        cz = 0.058 + 0.092 * Tl - 0.036 * Tl ** 2

        Xl = cx + sign * (0.028 * Ul * Tl - 0.016 * (Ul ** 2) * (0.3 + 0.7 * Tl))
        Yl = cy + 0.016 * Ul * Tl
        Zl = cz + wl * Ul * 0.92
        v_lo = np.stack([Xl, Yl, Zl], axis=-1).reshape(-1, 3)

        cx_b = sign * (0.014 + 0.036 * np.sin(math.pi * 0.65 * Tl))
        cy_b = -0.018 + 0.072 * Tl
        cz_b = 0.036 + 0.058 * Tl
        v_lb = np.stack([cx_b - sign * 0.008 * (Ul ** 2), cy_b, cz_b + 0.44 * wl * Ul], axis=-1).reshape(-1, 3)

        f_l = _quad_faces(nv_l, nu_l)
        if sign < 0:
            f_l = f_l[:, ::-1]

        uv_l = np.stack([(Ul + 1.0) * 0.5, Tl], axis=-1).reshape(-1, 2)
        tt_l = Tl.ravel()

        col_l = F.ramp([
            (0.00, PALETTE["callus"]),
            (0.36, "#f4aa16"),
            (0.54, PALETTE["lip_dark"]),
            (0.82, PALETTE["lip_mid"]),
            (1.00, PALETTE["lip_bright"]),
        ], tt_l)
        u_flat = Ul.ravel()
        spots = (np.sin(tt_l * 24.0) * np.cos(u_flat * 10.0) > 0.35).astype(np.float64)
        spot_zone = np.exp(-(((tt_l - 0.28) / 0.18) ** 2))
        spot_mix = 0.60 * spots * spot_zone
        col_l = col_l * (1.0 - spot_mix[:, None]) + F.hex_rgb(PALETTE["lip_dark"])[None, :] * spot_mix[:, None]

        part.add(xform(v_lo), f_l, uv_l, col_l, tt_l, seed, bud=xform(v_lb))

    # --- 3. Two Delicate Apical Tendrils / Cirrhi ---
    for sign in (-1.0, 1.0):
        pts_open = F.curve([
            (sign * 0.015, -0.140, 0.270),
            (sign * 0.066, -0.160, 0.314),
            (sign * 0.112, -0.126, 0.328),
            (sign * 0.104, -0.080, 0.310),
        ], samples=5)
        pts_bud = F.curve([
            (sign * 0.005, -0.014, 0.136),
            (sign * 0.018, -0.008, 0.150),
            (sign * 0.026,  0.004, 0.154),
            (sign * 0.020,  0.014, 0.146),
        ], samples=5)
        radii = np.linspace(0.010, 0.0022, len(pts_open))
        vo, ft, uvt, ttt = F.tube(pts_open, radii, sides=6, cap=True)
        vb, _, _, _ = F.tube(pts_bud, radii * 0.62, sides=6, cap=True)
        col_t = F.ramp([(0.0, PALETTE["lip_mid"]), (0.65, PALETTE["petal_bright"]), (1.0, "#f5bee2")], ttt)
        part.add(xform(vo), ft, uvt, col_t, ttt, seed, bud=xform(vb))

    # --- 4. Vivid Golden-Yellow Bilobed Callus ---
    for sign in (-1.0, 1.0):
        prof = [
            (0.000, 0.000),
            (0.024, 0.009),
            (0.035, 0.029),
            (0.032, 0.049),
            (0.019, 0.065),
            (0.000, 0.070),
        ]
        vc, fc, uvc, tc = F.lathe(prof, segments=14)
        v_o = np.empty_like(vc)
        v_o[:, 0] = vc[:, 0] * 0.88 + sign * 0.027
        v_o[:, 1] = vc[:, 2] * 1.05 - 0.054
        v_o[:, 2] = vc[:, 1] * 1.44 + 0.093

        v_b = np.empty_like(vc)
        v_b[:, 0] = vc[:, 0] * 0.46 + sign * 0.012
        v_b[:, 1] = vc[:, 2] * 0.50 - 0.022
        v_b[:, 2] = vc[:, 1] * 0.66 + 0.054

        col_c = F.ramp([
            (0.00, PALETTE["lip_dark"]),
            (0.18, PALETTE["callus_deep"]),
            (0.55, PALETTE["callus"]),
            (1.00, "#ffea70"),
        ], tc)
        part.add(xform(v_o), fc, uvc, col_c, tc, seed, bud=xform(v_b))


def _build_column(origin: np.ndarray, right: np.ndarray, up: np.ndarray,
                  fwd: np.ndarray, scale: float, part: F.Part, seed: float):
    """Add the small pearl-white column (gynostemium) and rounded anther cap."""

    def xform(pts):
        return _to_world(pts, origin, right, up, fwd, scale)

    pts_open = F.curve([
        (0.0, 0.018, 0.000),
        (0.0, 0.050, 0.058),
        (0.0, 0.056, 0.122),
        (0.0, 0.040, 0.168),
    ], samples=5)
    pts_bud = F.curve([
        (0.0, 0.008, 0.000),
        (0.0, 0.022, 0.030),
        (0.0, 0.024, 0.062),
        (0.0, 0.018, 0.088),
    ], samples=5)
    s_arr = np.linspace(0.0, 1.0, len(pts_open))
    radii = 0.027 + 0.011 * np.sin(math.pi * s_arr ** 0.85) - 0.008 * s_arr ** 2
    vo, f, uv, tt = F.tube(pts_open, radii, sides=12, cap=True)
    vb, _, _, _ = F.tube(pts_bud, radii * 0.56, sides=12, cap=True)
    vo[:, 1] = 0.035 + (vo[:, 1] - 0.035) * 0.84
    vb[:, 1] = 0.016 + (vb[:, 1] - 0.016) * 0.84

    col = F.ramp([
        (0.00, PALETTE["column_blush"]),
        (0.28, "#f7e3f3"),
        (0.62, PALETTE["column"]),
        (1.00, "#fffdf9"),
    ], tt)
    part.add(xform(vo), f, uv, col, tt, seed, bud=xform(vb))

    cap_prof = [
        (0.000, 0.000),
        (0.022, 0.007),
        (0.027, 0.020),
        (0.019, 0.032),
        (0.000, 0.037),
    ]
    vc, fc, uvc, tc = F.lathe(cap_prof, segments=12)
    v_ao = np.empty_like(vc)
    v_ao[:, 0] = vc[:, 0] * 1.04
    v_ao[:, 1] = vc[:, 1] * 0.84 + 0.043
    v_ao[:, 2] = vc[:, 2] * 1.15 + 0.150

    v_ab = np.empty_like(vc)
    v_ab[:, 0] = vc[:, 0] * 0.56
    v_ab[:, 1] = vc[:, 1] * 0.48 + 0.020
    v_ab[:, 2] = vc[:, 2] * 0.62 + 0.078

    col_a = F.ramp([(0.0, "#f5ecd8"), (0.5, "#fffcf5"), (1.0, "#fff8e8")], tc)
    part.add(xform(v_ao), fc, uvc, col_a, tc, seed, bud=xform(v_ab))


def _build_orchid_flower(origin: np.ndarray, forward: np.ndarray, up_hint: np.ndarray,
                         scale: float, petals: F.Part, labellum: F.Part, column: F.Part,
                         rng: np.random.Generator):
    """Assemble one complete zygomorphic Phalaenopsis flower with round bud morph."""
    right, up, fwd = _flower_frame(forward, up_hint)

    def xform(pts):
        return _to_world(pts, origin, right, up, fwd, scale)

    # --- OUTER WHORL: 3 Softly Ovate-Elliptic Sepals (outer round shell in Bud=1.0) ---
    dorsal_spec = F.PetalSpec(
        length=0.58, width=0.39, width_peak=0.47, tip=0.72, base_width=0.22,
        midrib=0.004, nu=19, nv=24,
        bloom=F.PetalShape(tilt=1.40, curl=0.20, curl_power=2.2, cup=0.26),
        bud=F.PetalShape(tilt=0.80, curl=-1.80, curl_power=1.05, cup=1.46),
    )
    seed_d = float(rng.random())
    vo_d, f_d, uv_d, t_d = _orchid_sheet(dorsal_spec, dorsal_spec.bloom, wave_amp=0.006)
    vb_d, _, _, _ = _orchid_sheet(dorsal_spec, dorsal_spec.bud, bud_scale=0.68)
    vo_d = F.place(vo_d, math.pi / 2.0, radius=0.024, height=-0.022)
    vb_d = F.place(vb_d, math.pi / 2.0, radius=0.016, height=0.000)
    petals.add(xform(vo_d), f_d, uv_d, _orchid_petal_colors(uv_d, is_lateral_petal=False, shade=0.95),
               t_d, seed_d, bud=xform(vb_d))

    # Two Lateral Sepals: smooth silky teardrop-oval silhouette (clean unclipped tips)
    lat_sep_spec = F.PetalSpec(
        length=0.56, width=0.34, width_peak=0.45, tip=0.82, base_width=0.20,
        midrib=0.004, nu=19, nv=24,
        bloom=F.PetalShape(tilt=1.40, curl=0.08, curl_power=2.2, cup=0.20),
        bud=F.PetalShape(tilt=0.82, curl=-1.83, curl_power=1.05, cup=1.48),
    )
    for sign in (-1.0, 1.0):
        az_open = -math.pi / 2.0 + sign * 0.60
        az_bud = -math.pi / 2.0 + sign * 1.02
        seed_s = float(rng.random())
        vo_s, f_s, uv_s, t_s = _orchid_sheet(lat_sep_spec, lat_sep_spec.bloom,
                                             falcate=-sign * 0.012, wave_amp=0.005)
        vb_s, _, _, _ = _orchid_sheet(lat_sep_spec, lat_sep_spec.bud, bud_scale=0.68)
        vo_s = F.place(vo_s, az_open, radius=0.024, height=-0.028)
        vb_s = F.place(vb_s, az_bud, radius=0.017, height=-0.002)
        petals.add(xform(vo_s), f_s, uv_s, _orchid_petal_colors(uv_s, is_lateral_petal=False, shade=0.92),
                   t_s, seed_s, bud=xform(vb_s))

    # --- INNER WHORL: 2 Broad, Round Lateral Petals ("Moth Wings") ---
    lat_pet_spec = F.PetalSpec(
        length=0.59, width=0.68, width_peak=0.50, tip=0.48, base_width=0.15,
        midrib=0.003, nu=29, nv=28,
        bloom=F.PetalShape(tilt=1.28, curl=0.24, curl_power=2.2, cup=0.20),
        bud=F.PetalShape(tilt=0.68, curl=-1.68, curl_power=1.05, cup=1.55),
    )
    for sign in (-1.0, 1.0):
        az_open = math.pi / 2.0 - sign * 1.38
        az_bud = math.pi / 2.0 - sign * 1.57
        seed_p = float(rng.random())
        vo_p, f_p, uv_p, t_p = _orchid_sheet(lat_pet_spec, lat_pet_spec.bloom,
                                             side_asym=sign * 0.08, wave_amp=0.009)
        bud_pet_spec = F.replace(lat_pet_spec, width=0.44)
        vb_p, _, _, _ = _orchid_sheet(bud_pet_spec, lat_pet_spec.bud, bud_scale=0.58)
        vo_p = F.place(vo_p, az_open, radius=0.020, height=0.016)
        vb_p = F.place(vb_p, az_bud, radius=0.008, height=0.006)
        petals.add(xform(vo_p), f_p, uv_p, _orchid_petal_colors(uv_p, is_lateral_petal=True, shade=1.0),
                   t_p, seed_p, bud=xform(vb_p))

    _build_labellum(origin, right, up, fwd, scale, labellum, float(rng.random()))
    _build_column(origin, right, up, fwd, scale, column, float(rng.random()))


def _build_tip_bud(origin: np.ndarray, forward: np.ndarray, up_hint: np.ndarray,
                   scale: float, petals: F.Part, rng: np.random.Generator):
    """Build a plump closed round orchid bud at the tip of the arching spike."""
    right, up, fwd = _flower_frame(forward, up_hint)

    def xform(pts, s):
        return _to_world(pts, origin, right, up, fwd, s)

    bud_spec = F.PetalSpec(
        length=0.56, width=0.38, width_peak=0.46, tip=0.70, base_width=0.24,
        midrib=0.003, nu=13, nv=16,
        bloom=F.PetalShape(tilt=0.82, curl=-1.82, curl_power=1.05, cup=1.48),
        bud=F.PetalShape(tilt=0.76, curl=-1.84, curl_power=1.05, cup=1.52),
    )
    angles = [math.pi / 2.0, -math.pi / 2.0 - 1.04, -math.pi / 2.0 + 1.04]
    for idx, az in enumerate(angles):
        vo, f, uv, t = _orchid_sheet(bud_spec, bud_spec.bloom, bud_scale=0.70)
        vb, _, _, _ = _orchid_sheet(bud_spec, bud_spec.bud, bud_scale=0.62)
        r_off = 0.014 + 0.003 * idx
        vo = F.place(vo, az, radius=r_off, height=0.0)
        vb = F.place(vb, az, radius=r_off * 0.85, height=0.0)
        col = F.ramp([
            (0.00, PALETTE["bud_green"]),
            (0.22, "#6a4c56"),
            (0.52, PALETTE["bud_plum"]),
            (0.86, PALETTE["petal_mid"]),
            (1.00, PALETTE["petal_bright"]),
        ], uv[:, 1])
        petals.add(xform(vo, scale), f, uv, col, t, float(rng.random()), bud=xform(vb, scale * 0.92))


def _add_fleshy_leaf(part: F.Part, origin: np.ndarray, azimuth: float,
                     length: float, width: float, arch: float, droop: float,
                     twist: float = 0.0, roll: float = 0.0, seed: float = 0.0):
    """Add a sculpted broad, fleshy, rounded-tip dark-green Phalaenopsis paddle leaf."""
    nv = 30
    nc = 24
    t = np.linspace(0.0, 1.0, nv)
    theta = np.linspace(0.0, 2.0 * math.pi, nc, endpoint=False)

    ds = length / (nv - 1)
    # Gentle, elegant open arch that showcases the broad upper blade face
    pitch = arch - droop * (t ** 1.75)
    cy = np.concatenate([[0.0], np.cumsum(np.cos(pitch[:-1]) * ds)])
    cz = np.concatenate([[0.0], np.cumsum(np.sin(pitch[:-1]) * ds)])
    ny = -np.sin(pitch)
    nz = np.cos(pitch)

    # Classic broad Phalaenopsis obovate-oblong paddle: smooth analytical rounded tip
    body = np.sin(math.pi * np.clip(t, 0.0, 1.0) ** 0.58) ** 0.36
    # Smooth elliptical rounding right at the apex (no abrupt pinch)
    tip_round = np.sqrt(np.clip(1.0 - np.clip((t - 0.80) / 0.20, 0.0, 1.0) ** 2, 0.0, 1.0))
    w = width * (0.20 * (1.0 - t) ** 2.2 + 0.94 * body) * np.where(t > 0.80, 0.28 + 0.72 * tip_round, 1.0)
    w[-1] = 0.003
    half_w = w * 0.5

    # Fleshy leathery blade thickness (substantial and smooth, tapered cleanly at margins)
    thick = (0.015 * (1.0 - 0.45 * t) + 0.006) * np.sin(math.pi * np.clip(t * 0.96 + 0.02, 0.0, 1.0)) ** 0.28
    thick[-1] = 0.002

    cx_n = np.cos(theta)[None, :]
    sn = np.sin(theta)[None, :]

    # Shallow, open midrib furrow + gentle outward arch of the broad blade cheeks
    # so the camera looks right into the lush concave upper leaf face (never a tall V-wall!)
    mid_furrow = -0.032 * width * np.exp(-((cx_n / 0.26) ** 2)) * np.sin(math.pi * np.clip(t[:, None] * 0.92 + 0.05, 0.0, 1.0))
    open_cup = 0.042 * width * (np.abs(cx_n) ** 1.4) * (1.0 - 0.55 * t[:, None])
    cheek_relax = -0.026 * width * (cx_n ** 4) * (0.35 + 0.65 * t[:, None])
    edge_taper = 1.0 - 0.55 * (cx_n ** 4)
    keel = np.where(sn < 0, 1.18 + 0.55 * np.exp(-((cx_n / 0.20) ** 2)), 0.88)

    local_z = thick[:, None] * sn * keel * edge_taper + mid_furrow + open_cup + cheek_relax
    local_x = half_w[:, None] * cx_n

    # Organic roll & gentle twist turning the broad dark-green upper surface toward the viewer
    ang = roll + twist * (t[:, None] ** 1.15)
    lx = local_x * np.cos(ang) - local_z * np.sin(ang)
    lz = local_x * np.sin(ang) + local_z * np.cos(ang)
    local_x, local_z = lx, lz

    X = local_x
    Y = cy[:, None] + local_z * ny[:, None]
    Z = cz[:, None] + local_z * nz[:, None]

    a = azimuth - math.pi / 2.0
    ca, sa = math.cos(a), math.sin(a)
    Xw = X * ca - Y * sa + origin[0]
    Yw = X * sa + Y * ca + origin[1]
    Zw = Z + origin[2]

    verts = np.stack([Xw, Yw, Zw], axis=-1).reshape(-1, 3)

    faces = []
    for j in range(nv - 1):
        for i in range(nc):
            i2 = (i + 1) % nc
            a0 = j * nc + i
            b0 = j * nc + i2
            faces.append((a0, b0, b0 + nc, a0 + nc))
    faces = np.array(faces, dtype=np.int64)

    uv = np.stack(np.meshgrid(theta / (2.0 * math.pi), t), axis=-1).reshape(-1, 2)
    tt = np.repeat(t, nc)

    # Lush, rich dark emerald-forest green with crisp lighter central midrib line
    col = F.ramp([
        (0.00, PALETTE["leaf_dark"]),
        (0.22, PALETTE["leaf_mid"]),
        (0.75, "#1f4e27"),
        (1.00, "#14381b"),
    ], tt)
    is_upper = np.tile((np.sin(theta) > 0.0).astype(np.float64), nv)
    c_flat = np.tile(np.cos(theta), nv)
    mid_band = np.exp(-((c_flat / 0.11) ** 2)) * is_upper
    col = col * (1.0 - 0.34 * mid_band[:, None]) + F.hex_rgb(PALETTE["leaf_light"])[None, :] * (0.34 * mid_band[:, None])
    # Subtle parallel monocot veins
    stripes = (0.5 + 0.5 * np.cos(c_flat * 20.0)) * 0.07 * is_upper
    col *= (1.0 + stripes[:, None])
    # Rich shadow at edges and underside
    margin_dark = (np.abs(c_flat) ** 3.6) * 0.22
    under_dark = (1.0 - is_upper) * 0.30
    col *= (1.0 - margin_dark[:, None]) * (1.0 - under_dark[:, None])

    part.add(verts, faces, uv, col, tt, seed)


def _add_bract(part: F.Part, pos: np.ndarray, tangent: np.ndarray,
               out_dir: np.ndarray, length: float = 0.085, width: float = 0.05):
    """Add a small triangular botanical node bract clasping the flower spike."""
    fwd = _normalize(tangent)
    out = _normalize(out_dir - fwd * np.dot(out_dir, fwd))
    side = _normalize(np.cross(fwd, out))

    nu, nv = 5, 6
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)
    T, U = np.meshgrid(t, u, indexing="ij")
    w = width * (1.0 - T) ** 0.85
    pts = (pos[None, None, :]
           + (T * length)[:, :, None] * fwd[None, None, :]
           + (0.020 + 0.020 * T ** 1.4 - 0.008 * U ** 2)[:, :, None] * out[None, None, :]
           + (w * 0.5 * U)[:, :, None] * side[None, None, :])
    verts = pts.reshape(-1, 3)
    faces = _quad_faces(nv, nu)
    uv = np.stack([(U + 1.0) * 0.5, T], axis=-1).reshape(-1, 2)
    tt = T.ravel()
    col = F.ramp([(0.0, PALETTE["stem_mid"]), (0.7, "#526038"), (1.0, "#644850")], tt)
    part.add(verts, faces, uv, col, tt)


# ---------------------------------------------------------------------------
# Main flower assembly
# ---------------------------------------------------------------------------

def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    labellum = F.Part("Labellum", "labellum")
    column = F.Part("Column", "column")
    leaves = F.Part("Leaves", "leaf")
    stem = F.Part("Stem", "stem")

    # Studio camera views from ~(-0.43, -0.61, +0.67); screen-right is ~(+0.82, -0.57, 0).
    # Graceful calligraphic arch rising from basal rosette, sweeping smoothly over top
    # and tapering diagonally downward-outward to 2 small round tip buds.
    base_pos = np.array([-0.54, 0.36, -1.24])

    spike_ctrl = np.array([
        base_pos,
        [-0.60,  0.40, -0.44],
        [-0.48,  0.34,  0.50],
        [-0.08,  0.14,  1.04],
        [ 0.36, -0.10,  0.86],
        [ 0.66, -0.26,  0.22],
        [ 0.80, -0.34, -0.34],
    ])
    spike_pts = F.curve(spike_ctrl, samples=12)
    n_sp = len(spike_pts)
    s_vals = np.linspace(0.0, 1.0, n_sp)
    spike_radii = 0.042 * (1.0 - s_vals) ** 0.72 + 0.012
    vs, fs, uvs, ts = F.tube(spike_pts, spike_radii, sides=12, cap=True)
    stem_col = F.ramp([
        (0.00, PALETTE["stem_base"]),
        (0.48, PALETTE["stem_mid"]),
        (0.80, "#435536"),
        (1.00, PALETTE["stem_tip"]),
    ], ts)
    stem.add(vs, fs, uvs, stem_col, ts)

    def spike_at(s: float):
        idx = int(round(np.clip(s, 0.0, 1.0) * (n_sp - 1)))
        i0 = max(0, idx - 1)
        i1 = min(n_sp - 1, idx + 1)
        tang = _normalize(spike_pts[i1] - spike_pts[i0])
        return spike_pts[idx].copy(), tang

    for s_node, br_dir in [(0.15, np.array([-0.4, -0.8, 0.2])),
                           (0.29, np.array([0.6, -0.6, 0.2]))]:
        p_n, t_n = spike_at(s_node)
        _add_bract(stem, p_n, t_n, br_dir, length=0.09, width=0.052)

    cam_face = _normalize(np.array([-0.43, -0.61, 0.40]))

    # 3 Open Flowers spaced cleanly along the graceful arch with generous 3D clearance
    # so zero petals touch or intersect between neighboring flowers!
    flower_specs = [
        # Flower 1: hero bloom on upper-left rise of the arch (cleanly forward-left)
        (0.41, np.array([-0.18, -0.34, -0.05]),
         _normalize(cam_face + np.array([-0.16, -0.06,  0.10])),
         np.array([-0.08, 0.0, 1.0]), 0.82),
        # Flower 2: upper-right-center bloom high along the arch crest (clear depth separation)
        (0.60, np.array([ 0.07, -0.22,  0.11]),
         _normalize(cam_face + np.array([ 0.05, -0.08,  0.08])),
         np.array([ 0.06, 0.0, 1.0]), 0.76),
        # Flower 3: lower-right cascading bloom cleanly separated below Flower 2
        (0.76, np.array([ 0.04, -0.28, -0.14]),
         _normalize(cam_face + np.array([ 0.14, -0.08, -0.08])),
         np.array([ 0.14, -0.04, 1.0]), 0.69),
    ]

    for s_f, ped_off, fwd, up_h, sc in flower_specs:
        p_node, tang = spike_at(s_f)
        fl_origin = p_node + ped_off
        ped_mid = p_node + ped_off * 0.55 + np.array([0.0, 0.0, 0.032]) - fwd * 0.032
        ped_end = fl_origin - fwd * 0.015
        ped_pts = F.curve([p_node, ped_mid, ped_end], samples=6)
        sp = np.linspace(0.0, 1.0, len(ped_pts))
        ped_rad = 0.019 - 0.004 * sp + 0.009 * np.exp(-(((sp - 0.88) / 0.18) ** 2))
        vp, fp, uvp, tp = F.tube(ped_pts, ped_rad, sides=8, cap=True)
        ped_col = F.ramp([
            (0.00, PALETTE["stem_mid"]),
            (0.65, "#53633f"),
            (1.00, "#6e465c"),
        ], tp)
        stem.add(vp, fp, uvp, ped_col, tp)
        _add_bract(stem, p_node, tang, ped_off, length=0.068, width=0.040)

        _build_orchid_flower(fl_origin, fwd, up_h, sc, petals, labellum, column, rng)

    # --- 2 Small Plump Round Buds along the calligraphic diagonal tip of the spike ---
    bud_specs = [
        # Bud 1: medium-small plump bud branching gently inward-downward
        (0.90, np.array([-0.12, -0.16, -0.10]),
         _normalize(cam_face + np.array([0.06, -0.12, -0.45])),
         np.array([0.15, 0.0, 1.0]), 0.56),
        # Bud 2: smaller terminal bud sweeping gracefully outward-downward at tip
        (1.00, np.array([ 0.08, -0.10, -0.12]),
         _normalize(np.array([0.28, -0.35, -0.82])),
         np.array([0.15, 0.0, 1.0]), 0.40),
    ]
    for s_b, ped_off, fwd, up_h, sc in bud_specs:
        p_node, tang = spike_at(s_b)
        b_origin = p_node + ped_off
        ped_mid = p_node + ped_off * 0.52 + np.array([0.0, 0.0, 0.018])
        ped_pts = F.curve([p_node, ped_mid, b_origin - fwd * 0.008], samples=5)
        sp = np.linspace(0.0, 1.0, len(ped_pts))
        ped_rad = 0.014 - 0.003 * sp + 0.006 * np.exp(-(((sp - 0.85) / 0.2) ** 2))
        vp, fp, uvp, tp = F.tube(ped_pts, ped_rad, sides=7, cap=True)
        ped_col = F.ramp([(0.0, PALETTE["stem_tip"]), (1.0, PALETTE["bud_green"])], tp)
        stem.add(vp, fp, uvp, ped_col, tp)
        _add_bract(stem, p_node, tang, ped_off, length=0.048, width=0.030)
        _build_tip_bud(b_origin, fwd, up_h, sc, petals, rng)

    # --- Compact Basal Leaf Sheath + 2 Broad Fleshy Dark-Green Paddle Leaves ---
    crown_prof = [
        (0.000, -0.055),
        (0.064, -0.045),
        (0.076,  0.005),
        (0.064,  0.085),
        (0.044,  0.165),
        (0.039,  0.210),
    ]
    vc, fc, uvc, tc = F.lathe(crown_prof, segments=20)
    vc += base_pos[None, :]
    leaves.add(vc, fc, uvc, F.ramp([(0.0, PALETTE["leaf_dark"]), (1.0, PALETTE["stem_base"])], tc), tc)

    # Leaf 1: broad fleshy paddle leaf sweeping forward-right, showing its lush
    # open concave upper blade and crisp central midrib crease!
    _add_fleshy_leaf(
        leaves,
        origin=base_pos + np.array([0.02, -0.02, 0.01]),
        azimuth=-1.10,
        length=1.18,
        width=0.52,
        arch=0.20,
        droop=0.38,
        twist=-0.10,
        roll=0.22,
        seed=float(rng.random()),
    )
    # Leaf 2: opposing broad fleshy paddle leaf sweeping forward-left in balanced rosette
    _add_fleshy_leaf(
        leaves,
        origin=base_pos + np.array([-0.02, 0.02, 0.045]),
        azimuth=2.68,
        length=1.04,
        width=0.47,
        arch=0.24,
        droop=0.44,
        twist=0.12,
        roll=-0.22,
        seed=float(rng.random()),
    )

    return [petals, labellum, column, leaves, stem]


def materials():
    petal = F.petal_material(
        "M_OrchidPetal", subsurface=0.30, sheen=0.40, roughness=0.50,
        translucency=0.26, coat=0.0,
    )
    labellum = F.petal_material(
        "M_OrchidLabellum", subsurface=0.24, sheen=0.48, roughness=0.44,
        translucency=0.12, coat=0.0,
    )
    column = F.solid_material("M_OrchidColumn", roughness=0.38, sheen=0.20, subsurface=0.25)
    # Rich dark emerald fleshy leaves with subtle botanical wax (low sheen -> no chalky wash)
    leaf = F.solid_material("M_OrchidLeaf", roughness=0.48, sheen=0.04, subsurface=0.04)
    bsdf = next(n for n in leaf.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Coat Weight"].default_value = 0.03
    bsdf.inputs["Coat Roughness"].default_value = 0.42
    stem = F.solid_material("M_OrchidStem", roughness=0.46, sheen=0.10, subsurface=0.06)
    return {
        "petal": petal,
        "labellum": labellum,
        "column": column,
        "leaf": leaf,
        "stem": stem,
    }
