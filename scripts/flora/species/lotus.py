"""Sacred lotus (Nelumbo nucifera): AWS cloud service.

Real reference: 14-30 tepals in a loose spiral, broad and boat-shaped, cream-white
at the base blushing to rose-pink at the tips; a flat-topped obconical seed pod
(receptacle) in chartreuse with sunken seed pits; a dense ring of slender golden
stamens; stem rising from water with a large peltate leaf.
"""

import math

import numpy as np

import flora as F

PALETTE = {
    "tip": "#d93a7c",
    "blush": "#ee86b2",
    "cream": "#fdeef4",
    "base": "#fff8ee",
    "pod": "#c9d64a",
    "pod_dark": "#8ea52b",
    "stamen": "#f6c445",
    "anther": "#e9a722",
    "stem": "#4f7a3a",
    "leaf": "#3f7d3c",
    "leaf_light": "#7fb35a",
}

ACCENT = "#e2528a"


def build(rng: np.random.Generator):
    petals = F.Part("Petals", "petal")
    center = F.Part("Center", "pod")
    stamens = F.Part("Stamens", "stamen")
    stem = F.Part("Stem", "stem")

    tepal = F.PetalSpec(
        length=1.5, width=1.05, width_peak=0.6, tip=0.75, base_width=0.22,
        ruffle=0.01, ruffle_freq=2.5, midrib=0.02, nu=19, nv=26,
        colors=[(0.0, PALETTE["base"]), (0.45, PALETTE["cream"]), (0.78, PALETTE["blush"]), (1.0, PALETTE["tip"])],
        edge_colors=[(0.0, PALETTE["cream"]), (0.55, PALETTE["blush"]), (1.0, PALETTE["tip"])],
        bloom=F.PetalShape(tilt=0.82, curl=-0.42, curl_power=2.0, cup=0.75),
        bud=F.PetalShape(tilt=0.3, curl=-0.8, curl_power=1.15, cup=1.7),
    )
    # Three tiers: inner petals stay more upright, outer ones open wide.
    tiers = [
        (5, 0.88, 0.5, 0.26, 0.08),   # count, scale, bloom_k, radius, height
        (7, 1.0, 0.85, 0.33, 0.03),
        (8, 1.04, 1.25, 0.38, 0.0),
    ]
    offset = 0.0
    for tier, (count, scale, bloom_k, radius, height) in enumerate(tiers):
        spec = F.replace(tepal, length=tepal.length * scale, width=tepal.width * scale)
        F.add_whorl(petals, spec, count, radius=radius, height=height, offset=offset,
                    bloom_k=bloom_k, spiral=False, rng=rng, angle_jitter=0.06,
                    bud_radius=0.1 + 0.07 * tier)
        offset += math.pi / count
    # Two sepal-like outer tepals drooping, greener at the base.
    outer = F.replace(tepal, length=1.25, width=0.8,
                      colors=[(0.0, "#d8e6b0"), (0.5, PALETTE["cream"]), (1.0, PALETTE["blush"])],
                      bloom=F.PetalShape(tilt=1.2, curl=-0.4, cup=0.8))
    F.add_whorl(petals, outer, 3, radius=0.42, height=-0.08, offset=0.4, bloom_k=1.0, rng=rng)

    # Seed pod: flat top, sides tapering down (obconical).
    prof = [(0.0, 0.62), (0.2, 0.62), (0.33, 0.615), (0.37, 0.59), (0.36, 0.5),
            (0.3, 0.32), (0.22, 0.14), (0.15, 0.02), (0.12, -0.05)]
    v, f, uv, t = F.lathe(prof, segments=56)
    cols = F.ramp([(0.0, PALETTE["pod"]), (0.5, PALETTE["pod"]), (1.0, PALETTE["pod_dark"])], t)
    center.add(v, f, uv, cols, t)
    # Seed pits: small domes on the flat top (one center + two rings).
    seeds = [(0.0, 0.0)] + [(0.13, a) for a in np.linspace(0, 2 * np.pi, 7, endpoint=False)] + \
            [(0.25, a + 0.2) for a in np.linspace(0, 2 * np.pi, 12, endpoint=False)]
    for r, a in seeds:
        sv, sf, suv, st = F.lathe([(0.0, 0.645), (0.025, 0.64), (0.036, 0.628), (0.034, 0.618)], segments=10)
        sv[:, 0] += r * math.cos(a)
        sv[:, 1] += r * math.sin(a)
        center.add(sv, sf, suv, F.ramp([(0, "#a6b93a"), (1, PALETTE["pod_dark"])], st), st)

    # Stamens: ~110 slender filaments ringing the pod, arching outward.
    n = 110
    for i in range(n):
        a = i * F.GOLDEN_ANGLE
        r0 = 0.36 + rng.uniform(0, 0.05)
        h = 0.32 + rng.uniform(-0.04, 0.06)
        spread = rng.uniform(0.18, 0.34)
        def stamen_path(sp, hh):
            return F.curve([
                (r0 * math.cos(a), r0 * math.sin(a), 0.02),
                ((r0 + sp * 0.4) * math.cos(a), (r0 + sp * 0.4) * math.sin(a), hh * 0.6),
                ((r0 + sp) * math.cos(a), (r0 + sp) * math.sin(a), hh),
            ], samples=4)
        pts = stamen_path(spread, h)
        radii = np.linspace(0.008, 0.006, len(pts))
        radii[-3:] = [0.016, 0.018, 0.012]  # anther tip
        v, f, uv, t = F.tube(pts, radii, sides=5)
        # In the bud the stamens stand upright and tucked against the pod.
        vb, _, _, _ = F.tube(stamen_path(-0.05, h * 0.7), radii, sides=5)
        vb[:, :2] *= 0.45
        cols = F.ramp([(0.0, "#f3e6a0"), (0.7, PALETTE["stamen"]), (1.0, PALETTE["anther"])], t)
        stamens.add(v, f, uv, cols, t, seed=float(rng.random()), bud=vb)

    # Stem: gently curved, down and slightly back.
    pts = F.curve([(0, 0, 0.0), (0.04, 0.05, -1.6), (0.12, 0.22, -3.6), (0.3, 0.5, -6.0)], samples=10)
    v, f, uv, t = F.tube(pts, np.linspace(0.11, 0.13, len(pts)), sides=12, cap=False)
    stem.add(v, f, uv, F.ramp([(0, "#7ea24a"), (1, PALETTE["stem"])], t), t)

    return [petals, center, stamens, stem]


def materials():
    return {
        "petal": F.petal_material("M_LotusPetal", subsurface=0.3, sheen=0.25, roughness=0.4, translucency=0.3),
        "pod": F.solid_material("M_LotusPod", roughness=0.6, sheen=0.2),
        "stamen": F.solid_material("M_LotusStamen", roughness=0.5, subsurface=0.2),
        "stem": F.solid_material("M_LotusStem", roughness=0.55, sheen=0.3),
    }
