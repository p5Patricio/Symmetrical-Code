"""Japanese cherry blossom branch (Prunus serrulata 'Somei-yoshino'): UI/UX design service.

Real reference: gnarled dark brown-grey woody twig with 2-3 forks and short woody
spurs carrying umbel-like clusters of 5-petal blossoms and plump rosy-pink buds.
Each blossom has pale blush-pink to luminous snow-white obovate petals with a
crisp apical notch and deeper rose-pink throat, a crown of delicate pale filaments
tipped with golden anthers around a slender greenish pistil, and a small reddish
urn-shaped calyx with 5 pointed sepals on a slender pedicel.
"""

from __future__ import annotations

import math

import bpy
import numpy as np

import flora as F

PALETTE = {
    "petal_tip": "#fff4f7",
    "petal_mid": "#ffd6e3",
    "petal_blush": "#f7a4c2",
    "petal_base": "#cf356c",
    "bud_tip": "#ffd4e4",
    "bud_mid": "#ee7fa8",
    "bud_base": "#c53067",
    "calyx_light": "#b83f5b",
    "calyx_dark": "#6c1c31",
    "pedicel": "#783c3f",
    "stamen_base": "#f199b8",
    "stamen": "#fff7f9",
    "anther": "#ffd640",
    "anther_dark": "#e5940c",
    "pistil": "#99ba52",
    "branch_light": "#6c544c",
    "branch": "#3b2a26",
    "branch_dark": "#261a17",
}

ACCENT = "#df5b8b"


# ---------------------------------------------------------------------------
# Helpers local to sakura
# ---------------------------------------------------------------------------

def _basis(axis: np.ndarray, roll: float = 0.0) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    ez = np.asarray(axis, dtype=np.float64)
    ez = ez / (np.linalg.norm(ez) + 1e-12)
    ref = np.array([0.0, 0.0, 1.0]) if abs(ez[2]) < 0.94 else np.array([1.0, 0.0, 0.0])
    ex0 = np.cross(ref, ez)
    ex0 /= np.linalg.norm(ex0) + 1e-12
    ey0 = np.cross(ez, ex0)
    c, s = math.cos(roll), math.sin(roll)
    ex = ex0 * c + ey0 * s
    ey = -ex0 * s + ey0 * c
    return ex, ey, ez


def _to_world(verts: np.ndarray, origin: np.ndarray,
              ex: np.ndarray, ey: np.ndarray, ez: np.ndarray) -> np.ndarray:
    return (origin[None, :]
            + verts[:, 0:1] * ex[None, :]
            + verts[:, 1:2] * ey[None, :]
            + verts[:, 2:3] * ez[None, :])


def _sakura_petal_sheet(spec: F.PetalSpec, shape: F.PetalShape, *,
                        scale: float = 1.0, width_scale: float = 1.0,
                        notch_scale: float = 1.0,
                        rng: np.random.Generator | None = None):
    """Notched bilobed cherry-blossom petal sheet in local frame (+Z up, +Y outward).

    Top edge traces two smooth rounded lobes flanking a crisp sakura V-notch
    with zero tip pinching. `notch_scale` and `width_scale` tighten the furled
    bud silhouette into a sleek, seamless teardrop dome from every angle.
    """
    nu, nv = F.grid_size(spec)
    L = spec.length * scale
    W = spec.width * scale * width_scale
    t = np.linspace(0.0, 1.0, nv)
    u = np.linspace(-1.0, 1.0, nu)

    ku = 0.47 * math.pi
    x_top = (W * 0.5) * (np.sin(u * ku) / math.sin(ku))
    dome = 0.60 + 0.43 * np.cos(u * 0.485 * math.pi)
    notch_dip = (spec.notch * notch_scale) * np.exp(-((u / 0.16) ** 2))
    s_top = L * (dome - notch_dip)

    x_base = u * (W * spec.base_width * 0.5)
    w_env = np.sin(t * (math.pi * 0.5)) ** 0.82
    x_flat = x_base[None, :] * (1.0 - w_env[:, None]) + x_top[None, :] * w_env[:, None]
    s_flat = t[:, None] * s_top[None, :]

    ns = 64
    s_grid = np.linspace(0.0, 1.08 * L, ns)
    ds = s_grid[1] - s_grid[0]
    s_norm = np.clip(s_grid / max(L, 1e-6), 0.0, 1.1)
    alpha_grid = shape.tilt + shape.curl * (s_norm ** shape.curl_power)
    cy_grid = np.concatenate([[0.0], np.cumsum(np.sin(alpha_grid[:-1]) * ds)])
    cz_grid = np.concatenate([[0.0], np.cumsum(np.cos(alpha_grid[:-1]) * ds)])

    alpha = np.interp(s_flat, s_grid, alpha_grid)
    cy = np.interp(s_flat, s_grid, cy_grid)
    cz = np.interp(s_flat, s_grid, cz_grid)
    ny, nz = np.cos(alpha), -np.sin(alpha)

    half_w_row = np.maximum(np.abs(x_flat[:, -1:]), 1e-5)
    xn = x_flat / half_w_row
    wrap = max(shape.cup, 1e-4)
    R = half_w_row / wrap
    X = R * np.sin(xn * wrap)
    inward = R * (1.0 - np.cos(xn * wrap))
    s_frac = np.clip(s_flat / max(L, 1e-6), 0.0, 1.0)
    if spec.midrib:
        inward -= spec.midrib * L * np.exp(-(xn ** 2) / 0.22) * np.sin(math.pi * s_frac)
    if spec.ruffle:
        phase = 0.0 if rng is None else float(rng.uniform(0.0, 2.0 * math.pi))
        inward += (spec.ruffle * L
                   * np.sin(spec.ruffle_freq * math.pi * xn + phase)
                   * (np.abs(xn) ** 1.45) * (s_frac ** 1.35))

    Y = cy - inward * ny
    Z = cz - inward * nz

    if shape.twist:
        ang = shape.twist * s_frac
        dx, dy = X, Y - cy
        X = dx * np.cos(ang) - dy * np.sin(ang)
        Y = cy + dx * np.sin(ang) + dy * np.cos(ang)

    verts = np.stack([X, Y, Z], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a = j * nu + i
            faces.append((a, a + 1, a + nu + 1, a + nu))
    u_grid = np.broadcast_to((u + 1.0) * 0.5, (nv, nu))
    uv = np.stack([u_grid, s_frac], axis=-1).reshape(-1, 2)
    tt = s_frac.ravel()
    return verts, np.array(faces), uv, tt


def _petal_colors(spec: F.PetalSpec, uv: np.ndarray, shade: float = 1.0) -> np.ndarray:
    """Luminous sakura throat blush + pale pink-white blade + soft blush rim + fine veins."""
    v = uv[:, 1]
    u_abs = np.abs(uv[:, 0] * 2.0 - 1.0)
    col = F.ramp(spec.colors, v)
    if spec.edge_colors:
        edge = (u_abs ** 1.6) * np.clip(v * 1.35, 0.0, 1.0)
        # Subtle outer-lobe rim halo so notched tips read crisply on light backgrounds too.
        tip_rim = np.clip((v - 0.84) / 0.16, 0.0, 1.0) ** 2.0 * 0.22
        rim = np.clip(0.58 * edge + tip_rim, 0.0, 0.72)
        col = col * (1.0 - rim[:, None]) + F.ramp(spec.edge_colors, v) * rim[:, None]
    veins = 0.5 + 0.5 * np.cos(u_abs * 20.0)
    vein_mask = np.clip(1.0 - v * 1.45, 0.0, 1.0) ** 1.4
    pink_vein = F.hex_rgb(PALETTE["petal_base"])
    w = 0.18 * veins * vein_mask
    col = col * (1.0 - w[:, None]) + pink_vein[None, :] * w[:, None]
    return np.clip(col * shade, 0.0, 1.0)


def _gnarled_branch(part: F.Part, ctrl_points, r_start: float, r_end: float, *,
                    samples: int = 8, sides: int = 10, gnarl: float = 0.025,
                    rng: np.random.Generator, cap_start: bool = False,
                    cap_end: bool = True, flare_base: bool = False,
                    taper_start: bool = False, knots: list[float] | None = None):
    """Build a gnarled, woody cherry twig with organic ridges, nodal swells & lenticels."""
    pts = F.curve(ctrl_points, samples=samples)
    n = len(pts)
    s = np.linspace(0.0, 1.0, n)

    phase1 = rng.uniform(0, 2 * math.pi)
    phase2 = rng.uniform(0, 2 * math.pi)
    env = np.sin(math.pi * s) ** 0.65
    pts = pts.copy()
    pts[:, 0] += gnarl * env * (0.7 * np.sin(8.5 * s + phase1) + 0.3 * np.sin(19.0 * s + phase2))
    pts[:, 1] += gnarl * env * (0.7 * np.cos(7.0 * s + phase2) + 0.3 * np.cos(17.0 * s + phase1))
    pts[:, 2] += gnarl * 0.75 * env * np.sin(10.5 * s + phase1 * 0.6)

    radii = r_start * (1.0 - s) + r_end * s
    radii *= 1.0 + 0.10 * np.sin(15.0 * s + phase1) + 0.05 * np.cos(29.0 * s + phase2)
    if flare_base:
        radii += r_start * 0.30 * np.exp(-((s / 0.13) ** 2))
    if taper_start:
        radii[0] *= 0.64
        radii[1] *= 0.88
    if knots:
        for ks in knots:
            radii += r_start * 0.25 * np.exp(-(((s - ks) / 0.055) ** 2))

    v, f, uv, t = F.tube(pts, radii, sides=sides, cap=cap_end)

    body_n = n * sides
    ang = uv[:body_n, 0] * 2.0 * math.pi
    ridge = (1.0
             + 0.058 * np.sin(3.0 * ang + t[:body_n] * 11.0 + phase1)
             + 0.036 * np.cos(5.0 * ang - t[:body_n] * 21.0 + phase2))
    ring_centers = np.repeat(pts, sides, axis=0)
    v[:body_n] = ring_centers + (v[:body_n] - ring_centers) * ridge[:, None]

    if cap_start:
        tang0 = pts[1] - pts[0]
        tang0 /= np.linalg.norm(tang0) + 1e-12
        center0 = pts[0] - tang0 * (radii[0] * 0.22)
        ci = len(v)
        v = np.vstack([v, center0])
        uv = np.vstack([uv, [0.5, 0.0]])
        t = np.append(t, 0.0)
        cap_faces = [(i, (i + 1) % sides, ci, ci) for i in range(sides)]
        f = np.vstack([f, np.array(cap_faces, dtype=np.int64)])

    base_col = F.ramp([
        (0.0, PALETTE["branch_dark"]),
        (0.25, PALETTE["branch"]),
        (0.75, "#57413b"),
        (1.0, PALETTE["branch_light"]),
    ], t)
    lenticel = np.sin(uv[:, 1] * 85.0 + phase1) * np.sin(uv[:, 0] * 8.0 * math.pi + uv[:, 1] * 10.0)
    lenticel_mask = np.clip((lenticel - 0.45) / 0.55, 0.0, 1.0)
    light_bark = F.hex_rgb("#846b60")
    cols = base_col * (1.0 - 0.34 * lenticel_mask[:, None]) + light_bark[None, :] * (0.34 * lenticel_mask[:, None])
    part.add(v, f, uv, cols, t=np.zeros(len(v)), seed=float(rng.random()))
    return pts, radii


def _add_spur(branch_part: F.Part, base: np.ndarray, direction: np.ndarray,
              rng: np.random.Generator, scale: float = 1.0) -> np.ndarray:
    """Short woody brachyblast spur with overlapping reddish-brown bud scales."""
    d = direction / (np.linalg.norm(direction) + 1e-12)
    tip = base + d * (0.044 * scale)
    pts = F.curve([base - d * 0.015, (base + tip) * 0.5, tip], samples=3)
    radii = np.linspace(0.025 * scale, 0.017 * scale, len(pts))
    v, f, uv, t = F.tube(pts, radii, sides=7, cap=True)
    cols = F.ramp([(0.0, PALETTE["branch_dark"]), (1.0, "#563733")], t)
    branch_part.add(v, f, uv, cols, t=np.zeros(len(v)), seed=float(rng.random()))

    ex, ey, ez = _basis(d, rng.uniform(0, 2 * math.pi))
    scale_spec = F.PetalSpec(
        length=0.050 * scale, width=0.035 * scale, width_peak=0.45, tip=0.95,
        base_width=0.5, nu=4, nv=5,
        colors=[(0.0, "#402224"), (0.6, "#6f333b"), (1.0, "#914a52")],
        bloom=F.PetalShape(tilt=0.48, curl=0.18, cup=0.75),
    )
    for i in range(4):
        az = i * (math.pi * 0.5) + rng.uniform(-0.15, 0.15)
        sv, sf, suv, _ = F.petal_sheet(scale_spec, scale_spec.bloom)
        sv = F.place(sv, az, radius=0.013 * scale, height=-0.008 * scale)
        branch_part.add(_to_world(sv, tip, ex, ey, ez), sf, suv,
                        F.petal_colors(scale_spec, suv), t=np.zeros(len(sv)),
                        seed=float(rng.random()))
    return tip


def _add_pedicel(branch_part: F.Part, start: np.ndarray, end: np.ndarray,
                 axis: np.ndarray, rng: np.random.Generator, radius: float = 0.010):
    """Slender arching reddish-brown flower stalk from spur to blossom calyx."""
    mid = (start + end) * 0.5
    chord = end - start
    length = np.linalg.norm(chord)
    arch = np.array([0.0, 0.0, 0.11 * length]) - axis * (0.09 * length)
    attach = end - axis * 0.082
    pts = F.curve([start, mid + arch, attach], samples=5)
    radii = np.linspace(radius * 0.90, radius * 1.15, len(pts))
    v, f, uv, t = F.tube(pts, radii, sides=6, cap=False)
    cols = F.ramp([(0.0, "#573431"), (0.55, PALETTE["pedicel"]), (1.0, PALETTE["calyx_dark"])], t)
    branch_part.add(v, f, uv, cols, t=np.zeros(len(v)), seed=float(rng.random()))


def _add_calyx(calyx_part: F.Part, origin: np.ndarray,
               ex: np.ndarray, ey: np.ndarray, ez: np.ndarray, *,
               scale: float, rng: np.random.Generator, closed_only: bool = False):
    """Urn-shaped reddish hypanthium + 5 pointed sepals (clasping in bud, flared in bloom)."""
    prof = [
        (0.011 * scale, -0.102 * scale),
        (0.025 * scale, -0.075 * scale),
        (0.044 * scale, -0.036 * scale),
        (0.052 * scale, -0.005 * scale),
        (0.040 * scale, 0.010 * scale),
        (0.004 * scale, 0.004 * scale),
    ]
    v, f, uv, t = F.lathe(prof, segments=10)
    cols = F.ramp([
        (0.0, "#633436"),
        (0.35, PALETTE["calyx_dark"]),
        (0.85, PALETTE["calyx_light"]),
        (1.0, "#9e304c"),
    ], t)
    w = _to_world(v, origin, ex, ey, ez)
    calyx_part.add(w, f, uv, cols, t=np.zeros(len(v)), seed=float(rng.random()))

    sepal = F.PetalSpec(
        length=0.152 * scale, width=0.066 * scale, width_peak=0.26, tip=1.35,
        base_width=0.68, nu=5, nv=6,
        colors=[(0.0, PALETTE["calyx_dark"]), (0.52, PALETTE["calyx_light"]), (1.0, "#cf5470")],
        bloom=F.PetalShape(tilt=1.78, curl=0.45, curl_power=1.6, cup=0.52),
        bud=F.PetalShape(tilt=0.38, curl=-0.58, curl_power=1.2, cup=0.78),
    )
    for i in range(5):
        az = (i + 0.5) * (2.0 * math.pi / 5.0) + rng.normal(0.0, 0.04)
        open_shape = sepal.bud if closed_only else sepal.bloom
        bud_shape = F.PetalShape(tilt=0.28, curl=-0.62, curl_power=1.2, cup=0.84) if closed_only else sepal.bud
        vo, sf, suv, st = F.petal_sheet(sepal, open_shape)
        vb, _, _, _ = F.petal_sheet(sepal, bud_shape)
        vo = F.place(vo, az, radius=0.044 * scale, height=-0.006 * scale)
        vb = F.place(vb, az, radius=0.036 * scale, height=-0.006 * scale)
        calyx_part.add(
            _to_world(vo, origin, ex, ey, ez), sf, suv,
            F.petal_colors(sepal, suv),
            t=st * 0.25, seed=float(rng.random()),
            bud=_to_world(vb, origin, ex, ey, ez),
        )


def _add_open_blossom(petals: F.Part, calyx: F.Part, stamens: F.Part,
                      origin: np.ndarray, axis: np.ndarray, *,
                      scale: float, rng: np.random.Generator):
    """Add one complete 5-petal Somei-yoshino blossom with sleek sealed teardrop bud."""
    roll = float(rng.uniform(0.0, 2.0 * math.pi))
    ex, ey, ez = _basis(axis, roll)

    _add_calyx(calyx, origin, ex, ey, ez, scale=scale, rng=rng, closed_only=False)

    petal_spec = F.PetalSpec(
        length=0.365 * scale, width=0.282 * scale, width_peak=0.62, tip=0.62,
        base_width=0.14, notch=0.172, ruffle=0.011, ruffle_freq=2.6, midrib=0.018,
        nu=13, nv=15,
        colors=[
            (0.0, PALETTE["petal_base"]),
            (0.17, "#ef7aa6"),
            (0.45, PALETTE["petal_mid"]),
            (0.78, "#ffe7f0"),
            (1.0, PALETTE["petal_tip"]),
        ],
        edge_colors=[
            (0.0, PALETTE["petal_base"]),
            (0.42, PALETTE["petal_blush"]),
            (1.0, "#ffd2e3"),
        ],
        bloom=F.PetalShape(tilt=0.90, curl=0.30, curl_power=1.85, cup=0.74, twist=0.0),
        # Sleek teardrop bud: bows gently out (tilt=0.33), closes smoothly to a clean
        # pointed apex (curl=-0.99, width_scale=0.86) without pinching or crossing tips.
        bud=F.PetalShape(tilt=0.33, curl=-0.99, curl_power=1.24, cup=0.88, twist=0.15),
    )

    blossom_shade = float(rng.uniform(0.96, 1.03))
    for i in range(5):
        az = i * (2.0 * math.pi / 5.0) + rng.normal(0.0, 0.04)
        s_j = 1.0 + float(rng.normal(0.0, 0.035))
        sp = F.replace(petal_spec, length=petal_spec.length * s_j, width=petal_spec.width * s_j)
        open_sh = F.replace(
            sp.bloom,
            tilt=sp.bloom.tilt + float(rng.normal(0.0, 0.05)),
            curl=sp.bloom.curl + float(rng.normal(0.0, 0.05)),
            cup=sp.bloom.cup + float(rng.normal(0.0, 0.045)),
            twist=float(rng.normal(0.0, 0.035)),
        )
        bud_sh = F.replace(
            sp.bud,
            tilt=sp.bud.tilt + i * 0.014,
            curl=sp.bud.curl - i * 0.007,
            cup=sp.bud.cup - i * 0.015,
        )
        seed = float(rng.random())
        jrng = np.random.default_rng(int(seed * 1e6))
        vo, pf, puv, pt = _sakura_petal_sheet(sp, open_sh, scale=1.0, notch_scale=1.0, rng=jrng)
        vb, _, _, _ = _sakura_petal_sheet(
            sp, bud_sh, scale=0.60, width_scale=0.86, notch_scale=0.15, rng=None,
        )

        r_open = (0.026 + i * 0.0025) * scale
        r_bud = (0.015 + i * 0.0030) * scale
        h_open = (0.004 + i * 0.0012) * scale
        h_bud = (0.005 + i * 0.0010) * scale
        vo = F.place(vo, az, radius=r_open, height=h_open)
        vb = F.place(vb, az, radius=r_bud, height=h_bud)

        cols = _petal_colors(sp, puv, shade=blossom_shade)
        petals.add(
            _to_world(vo, origin, ex, ey, ez), pf, puv, cols,
            t=pt, seed=seed,
            bud=_to_world(vb, origin, ex, ey, ez),
        )

    # Central pistil (style + green stigma), tucked safely inside bud.
    p_h = 0.158 * scale
    p_lean = float(rng.uniform(0.0, 0.014)) * scale
    p_ang = float(rng.uniform(0.0, 2.0 * math.pi))
    p_open = F.curve([
        (0.0, 0.0, 0.0),
        (p_lean * 0.5 * math.cos(p_ang), p_lean * 0.5 * math.sin(p_ang), p_h * 0.55),
        (p_lean * math.cos(p_ang), p_lean * math.sin(p_ang), p_h),
    ], samples=3)
    p_bud = F.curve([
        (0.0, 0.0, 0.0),
        (0.0, 0.0, p_h * 0.24),
        (0.0, 0.0, p_h * 0.44),
    ], samples=3)
    p_rad = np.linspace(0.0068 * scale, 0.0044 * scale, len(p_open))
    p_rad[-1] = 0.0102 * scale
    pv, pf, puv, pt = F.tube(p_open, p_rad, sides=5, cap=True)
    pvb, _, _, _ = F.tube(p_bud, p_rad * 0.60, sides=5, cap=True)
    pcols = F.ramp([(0.0, "#7b9840"), (0.75, PALETTE["pistil"]), (1.0, "#d2ea7c")], pt)
    stamens.add(
        _to_world(pv, origin, ex, ey, ez), pf, puv, pcols,
        t=pt * 0.35, seed=float(rng.random()),
        bud=_to_world(pvb, origin, ex, ey, ez),
    )

    # 22 delicate pale filaments tipped with sparkling golden-amber anthers.
    n_stamens = 22
    for i in range(n_stamens):
        a = i * F.GOLDEN_ANGLE + rng.normal(0.0, 0.05)
        outer_ring = i >= 8
        r0 = (0.030 if outer_ring else 0.018) * scale + rng.uniform(0.0, 0.005 * scale)
        h = (0.168 if outer_ring else 0.128) * scale * rng.uniform(0.86, 1.12)
        spread = (0.086 if outer_ring else 0.044) * scale * rng.uniform(0.82, 1.18)

        def _st_pts(rr0, sp_r, hh):
            return F.curve([
                (rr0 * math.cos(a), rr0 * math.sin(a), 0.005 * scale),
                ((rr0 + sp_r * 0.52) * math.cos(a), (rr0 + sp_r * 0.52) * math.sin(a), hh * 0.62),
                ((rr0 + sp_r) * math.cos(a), (rr0 + sp_r) * math.sin(a), hh),
            ], samples=2)

        pts_open = _st_pts(r0, spread, h)
        pts_bud = _st_pts(r0 * 0.30, -r0 * 0.12, h * 0.34)
        radii = np.linspace(0.0034 * scale, 0.0024 * scale, len(pts_open))
        radii[-2:] = [0.0098 * scale, 0.0068 * scale]
        sv, sf, suv, st = F.tube(pts_open, radii, sides=4, cap=True)
        svb, _, _, _ = F.tube(pts_bud, radii * 0.50, sides=4, cap=True)
        scols = F.ramp([
            (0.0, PALETTE["stamen_base"]),
            (0.20, PALETTE["stamen"]),
            (0.74, "#fff8e6"),
            (0.82, PALETTE["anther"]),
            (1.0, PALETTE["anther_dark"]),
        ], st)
        stamens.add(
            _to_world(sv, origin, ex, ey, ez), sf, suv, scols,
            t=st * 0.55, seed=float(rng.random()),
            bud=_to_world(svb, origin, ex, ey, ez),
        )


def _add_closed_bud(petals: F.Part, calyx: F.Part, origin: np.ndarray,
                    axis: np.ndarray, *, scale: float, rng: np.random.Generator):
    """Plump, sealed rosy-pink cherry bud (tightens gently when bud=1.0)."""
    roll = float(rng.uniform(0.0, 2.0 * math.pi))
    ex, ey, ez = _basis(axis, roll)

    _add_calyx(calyx, origin, ex, ey, ez, scale=scale * 0.90, rng=rng, closed_only=True)

    bud_spec = F.PetalSpec(
        length=0.245 * scale, width=0.175 * scale, width_peak=0.56, tip=0.72,
        base_width=0.16, notch=0.04, ruffle=0.0, midrib=0.006,
        nu=7, nv=9,
        colors=[
            (0.0, PALETTE["bud_base"]),
            (0.35, PALETTE["bud_mid"]),
            (0.76, PALETTE["bud_tip"]),
            (1.0, "#ffe4ee"),
        ],
        edge_colors=[
            (0.0, PALETTE["bud_base"]),
            (0.55, PALETTE["bud_mid"]),
            (1.0, "#f6a9c4"),
        ],
        bloom=F.PetalShape(tilt=0.36, curl=-0.98, curl_power=1.24, cup=0.88, twist=0.15),
        bud=F.PetalShape(tilt=0.31, curl=-1.02, curl_power=1.24, cup=0.90, twist=0.17),
    )

    for i in range(5):
        az = i * (2.0 * math.pi / 5.0) + rng.normal(0.0, 0.03)
        seed = float(rng.random())
        o_sh = F.replace(bud_spec.bloom, tilt=bud_spec.bloom.tilt + i * 0.014, cup=bud_spec.bloom.cup - i * 0.015)
        b_sh = F.replace(bud_spec.bud, tilt=bud_spec.bud.tilt + i * 0.014, cup=bud_spec.bud.cup - i * 0.015)
        vo, pf, puv, pt = _sakura_petal_sheet(bud_spec, o_sh, scale=1.0, notch_scale=0.15)
        vb, _, _, _ = _sakura_petal_sheet(bud_spec, b_sh, scale=0.84, notch_scale=0.10)
        r0 = (0.016 + i * 0.0030) * scale
        vo = F.place(vo, az, radius=r0, height=(0.005 + i * 0.001) * scale)
        vb = F.place(vb, az, radius=r0 * 0.88, height=(0.004 + i * 0.001) * scale)
        petals.add(
            _to_world(vo, origin, ex, ey, ez), pf, puv,
            _petal_colors(bud_spec, puv),
            t=pt * 0.3, seed=seed,
            bud=_to_world(vb, origin, ex, ey, ez),
        )


# ---------------------------------------------------------------------------
# Species contract
# ---------------------------------------------------------------------------

def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    calyx = F.Part("Calyx", "calyx")
    stamens = F.Part("Stamens", "stamen")
    branch = F.Part("Branch", "branch")

    # Main gnarled cherry twig: sweeping diagonal S-curve, balanced bottom margin.
    main_ctrl = [
        (-0.74, -0.20, -0.47),
        (-0.40, -0.05, -0.20),
        (-0.04, 0.08, 0.07),
        (0.38, 0.16, 0.29),
        (0.76, 0.16, 0.48),
    ]
    main_pts, _ = _gnarled_branch(
        branch, main_ctrl, r_start=0.058, r_end=0.016,
        samples=9, sides=10, gnarl=0.026, rng=rng, cap_start=True, cap_end=True,
        taper_start=True, knots=[0.20, 0.48, 0.72, 0.88],
    )

    def _at(pts, frac):
        idx = min(len(pts) - 1, max(0, int(round(frac * (len(pts) - 1)))))
        return pts[idx]

    # Fork 1: upper-left rising branch off main (~34%).
    f1_base = _at(main_pts, 0.34)
    f1_ctrl = [
        f1_base,
        f1_base + np.array([-0.10, 0.16, 0.32]),
        f1_base + np.array([-0.08, 0.34, 0.66]),
        f1_base + np.array([0.04, 0.42, 0.94]),
    ]
    f1_pts, _ = _gnarled_branch(
        branch, f1_ctrl, r_start=0.036, r_end=0.013,
        samples=7, sides=9, gnarl=0.020, rng=rng, flare_base=True, cap_end=True,
        knots=[0.44, 0.78],
    )

    # Fork 2: forward-right sweeping branch off main (~50%) with a softer natural crotch angle.
    f2_base = _at(main_pts, 0.50)
    f2_ctrl = [
        f2_base,
        f2_base + np.array([0.24, -0.14, 0.02]),
        f2_base + np.array([0.52, -0.34, -0.10]),
        f2_base + np.array([0.70, -0.44, -0.18]),
    ]
    f2_pts, _ = _gnarled_branch(
        branch, f2_ctrl, r_start=0.033, r_end=0.013,
        samples=7, sides=9, gnarl=0.018, rng=rng, flare_base=True, cap_end=True,
        knots=[0.46, 0.84],
    )

    # Fork 3: graceful upper-mid sub-twig off main (~70%) with natural acute fork angle.
    f3_base = _at(main_pts, 0.70)
    f3_ctrl = [
        f3_base,
        f3_base + np.array([0.02, 0.16, 0.24]),
        f3_base + np.array([-0.08, 0.28, 0.48]),
    ]
    f3_pts, _ = _gnarled_branch(
        branch, f3_ctrl, r_start=0.024, r_end=0.011,
        samples=6, sides=8, gnarl=0.014, rng=rng, flare_base=True, cap_end=True,
        knots=[0.65],
    )

    # 8 open blossoms + 4 clearly visible rosy-pink buds.
    umbels = [
        # Lower-left cluster on main branch
        (main_pts, 0.20, (-0.2, -0.7, 0.5), [
            (True,  (-0.06, -0.23, 0.08), (-0.25, -0.78, 0.48), 0.84),
            (False, (0.22, -0.22, -0.06), (0.46, -0.70, 0.20),  0.96),
        ]),
        # Hero center-lower blossom pulled slightly forward in -Y
        (main_pts, 0.48, (-0.1, -0.75, 0.6), [
            (True,  (-0.02, -0.28, 0.07), (-0.26, -0.76, 0.58), 1.08),
        ]),
        # Left-mid profile blossom on Fork 1
        (f1_pts, 0.44, (-0.6, -0.3, 0.6), [
            (True,  (-0.14, -0.14, 0.06), (-0.82, -0.45, 0.36), 0.90),
        ]),
        # Upper-left open blossom + crowning Fork 1 tip bud
        (f1_pts, 0.78, (-0.2, -0.4, 0.85), [
            (True,  (0.06, -0.16, 0.16),  (-0.28, -0.68, 0.68), 0.94),
        ]),
        (f1_pts, 0.97, (-0.2, 0.1, 0.95), [
            (False, (-0.10, 0.04, 0.18),  (-0.34, -0.20, 0.92), 0.98),
        ]),
        # Hero right blossom on Fork 2 mid (nudged forward-down for zero tip intersection)
        (f2_pts, 0.48, (0.15, -0.65, 0.65), [
            (True,  (0.11, -0.21, 0.11),  (-0.10, -0.74, 0.66), 1.04),
        ]),
        # Fork 2 tip: crisp side-profile blossom + hanging rosy bud
        (f2_pts, 0.92, (0.45, -0.55, 0.15), [
            (True,  (0.18, -0.14, 0.04),  (0.76, -0.56, 0.32),  0.84),
            (False, (0.04, -0.20, -0.18), (0.35, -0.68, -0.56), 0.94),
        ]),
        # Upper-center crown blossom on Fork 3
        (f3_pts, 0.86, (0.0, -0.25, 0.95), [
            (True,  (0.02, -0.14, 0.18),  (-0.16, -0.56, 0.81), 0.95),
        ]),
        # Upper-right main branch tip: semi-profile blossom + clean terminal tip bud
        (main_pts, 0.86, (0.25, -0.35, 0.85), [
            (True,  (0.06, -0.18, 0.14),  (0.32, -0.64, 0.70),  0.88),
        ]),
        (main_pts, 0.98, (0.55, 0.10, 0.82), [
            (False, (0.18, 0.08, 0.18),   (0.76, -0.14, 0.63),  0.96),
        ]),
    ]

    for bpts, frac, sdir, items in umbels:
        anchor = _at(bpts, frac)
        spur_tip = _add_spur(branch, anchor, np.array(sdir, dtype=np.float64), rng)
        for is_open, off, axis_raw, sc in items:
            axis = np.asarray(axis_raw, dtype=np.float64)
            axis /= np.linalg.norm(axis) + 1e-12
            origin = spur_tip + np.asarray(off, dtype=np.float64)
            _add_pedicel(branch, spur_tip, origin, axis, rng, radius=0.0098 * (0.8 + 0.2 * sc))
            if is_open:
                _add_open_blossom(petals, calyx, stamens, origin, axis, scale=sc, rng=rng)
            else:
                _add_closed_bud(petals, calyx, origin, axis, scale=sc, rng=rng)

    return [petals, calyx, stamens, branch]


def materials():
    branch_mat = F.solid_material("M_SakuraBranch", roughness=0.76, sheen=0.10)
    nt = branch_mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.6, 1.6, 9.0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 16.0
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.68
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.36
    bump.inputs["Distance"].default_value = 0.018
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return {
        "petal": F.petal_material("M_SakuraPetal", subsurface=0.38, sheen=0.32, roughness=0.34, translucency=0.36, coat=0.06),
        "calyx": F.solid_material("M_SakuraCalyx", roughness=0.45, sheen=0.20, subsurface=0.14),
        "stamen": F.solid_material("M_SakuraStamen", roughness=0.40, subsurface=0.24),
        "branch": branch_mat,
    }
