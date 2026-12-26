"""Build one flower: blender -b --factory-startup --python-exit-code 1 -P scripts/flora/build.py -- lotus

Outputs:
  brand/flora/<name>.blend          source scene (for inspection)
  public/flora/<name>.glb           web model (morph target "Bud", attributes _t/_seed, COLOR_0)
  brand/flora/<name>.png            Cycles still (transparent), converted to WebP by
                                    scripts/flora/stills.mjs
Flags after "--": <name> [--no-render] [--samples N] [--res N] [--density X]
"""

import argparse
import importlib
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(HERE, "species")]

import flora as F  # noqa: E402


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("name")
    p.add_argument("--no-render", action="store_true")
    p.add_argument("--samples", type=int, default=192)
    p.add_argument("--res", type=int, default=1200)
    p.add_argument("--density", type=float, default=None,
                   help="petal grid density multiplier (default: the species DENSITY, else 1.6)")
    p.add_argument("--bud", type=float, default=0.0, help="render with the Bud shape key at this value")
    args = p.parse_args(argv)

    species = importlib.import_module(args.name)
    F.DENSITY = args.density if args.density is not None else getattr(species, "DENSITY", 1.6)
    col = F.reset_scene()
    mats = species.materials()
    parts = species.build(np.random.default_rng(20261208))
    objects = [F.build_object(part, col, mats) for part in parts]

    os.makedirs(os.path.join(ROOT, "brand", "flora"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "flora"), exist_ok=True)
    glb = os.path.join(ROOT, "public", "flora", f"{args.name}.glb")
    F.export_glb(glb, objects)

    tris = sum(sum(len(pl.vertices) - 2 for pl in ob.data.polygons) for ob in objects)
    lo, hi = F.frame_bounds(objects)
    report = {
        "name": args.name,
        "objects": [ob.name for ob in objects],
        "tris": tris,
        "dimensions": [round(float(x), 3) for x in (hi - lo)],
        "glb_bytes": os.path.getsize(glb),
        "shape_keys": {ob.name: [k.name for k in ob.data.shape_keys.key_blocks] for ob in objects if ob.data.shape_keys},
    }

    if not args.no_render:
        frame = [ob for ob in objects if ob.name != "Stem"] or objects
        F.setup_studio(objects, frame=frame)
        for ob in objects:
            if ob.data.shape_keys:
                ob.data.shape_keys.key_blocks["Bud"].value = args.bud
        suffix = f"-bud{int(args.bud * 100)}" if args.bud else ""
        png = os.path.join(ROOT, "brand", "flora", f"{args.name}{suffix}.png")
        F.render_still(png, res=args.res, samples=args.samples)
        report["still"] = png

    import bpy
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "brand", "flora", f"{args.name}.blend"))
    print("@@JSON@@" + json.dumps(report))


main()
