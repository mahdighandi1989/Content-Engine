# -*- coding: utf-8 -*-
"""Measure any folder of STL files and write specs.json next to them.

Run:  python3 measure.py <stl folder> [numbers] [--fresh]       needs trimesh, and prusa-slicer on the PATH
A file that has not changed since the last run keeps its numbers; --fresh measures it again.
Works for any STL set, so it can also check models that were made elsewhere.

For every file: size, volume, watertight, number of bodies, filament, time, and whether the slicer
would add supports. Profile: PrusaSlicer defaults with a 0.4 mm nozzle, 0.2 mm layers, 3 walls,
20 % infill, PLA at 1.24 g/cm3 and a 180 x 180 mm bed.
"""
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import trimesh

ARGS = ["--nozzle-diameter", "0.4", "--layer-height", "0.2", "--first-layer-height", "0.2", "--perimeters", "3",
        "--fill-density", "20%", "--filament-density", "1.24", "--bed-shape", "0x0,180x0,180x180,0x180", "--center", "90,90"]


def mesh_facts(stl):
    m = trimesh.load(stl)
    return {
        "size_mm": [round(float(x), 1) for x in m.bounds[1] - m.bounds[0]],
        "volume_cm3": round(float(m.volume) / 1000, 1),
        "triangles": int(len(m.faces)),
        "watertight": bool(m.is_watertight and m.is_winding_consistent),
        "bodies": int(m.body_count),
    }


def slice_it(stl, extra, tmp):
    out = Path(tmp) / (stl.stem + ("-s" if extra else "") + ".gcode")
    p = subprocess.run(["prusa-slicer", "--export-gcode", *ARGS, *extra, "-o", str(out), str(stl)], capture_output=True, text=True, timeout=300)
    log = (p.stdout + p.stderr).strip()
    if p.returncode or not out.exists():
        raise RuntimeError(f"{stl.name}: {log[-400:]}")
    return out.read_text(encoding="utf-8", errors="ignore"), log


def one(stl, tmp):
    r = mesh_facts(stl)
    g, log = slice_it(stl, [], tmp)
    s, _ = slice_it(stl, ["--support-material"], tmp)  # the slicer decides where it would add supports
    h, m, _sec = (int(re.search(rf"(\d+){u}", t).group(1)) if re.search(rf"(\d+){u}", t) else 0 for t in [re.search(r"estimated printing time \(normal mode\) = (.+)", g).group(1)] for u in "hms")
    r |= {"pla_g": round(float(re.search(r"filament used \[g\] = ([\d.]+)", g).group(1)), 1), "minutes": h * 60 + m, "layers": g.count(";LAYER_CHANGE"),
          "supports": ";TYPE:Support material" in s,
          "warnings": [w.strip() for w in log.splitlines() if re.search(r"warn|error|repair|loose|stability|collaps", w, re.I)]}
    r["ok"] = r["watertight"] and r["bodies"] == 1 and not r["supports"] and not r["warnings"]
    return stl.name, r


def print_of(stl):
    return hashlib.sha256(stl.read_bytes()).hexdigest()[:16]


if __name__ == "__main__":
    folder, more = Path(sys.argv[1]), sys.argv[2:]
    store, only = folder / "specs.json", [a for a in more if not a.startswith("--")]
    old = json.loads(store.read_text(encoding="utf-8")) if store.exists() and "--fresh" not in more else {}
    files = sorted(folder.glob("*.stl"))
    todo = [f for f in files if old.get(f.name, {}).get("sha256") != print_of(f) and (not only or f.name[:2] in only)]
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as pool:
        new = {n: r | {"sha256": print_of(folder / n)} for n, r in pool.map(lambda f: one(f, tmp), todo)}
    old = json.loads(store.read_text(encoding="utf-8")) if store.exists() else {}  # another run may have finished meanwhile
    specs = {f.name: new.get(f.name) or old.get(f.name) for f in files if f.name in new or f.name in old}
    for name, r in specs.items():
        if name in new:
            print("OK " if r["ok"] else "LOOK", name, r["size_mm"], f"{r['pla_g']} g, {r['minutes']} min, supports={r['supports']}, watertight={r['watertight']}, bodies={r['bodies']}", *r["warnings"])
    store.write_text(json.dumps(specs, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(new)} measured, {len(specs) - len(new)} unchanged")
    sys.exit(0 if all(r.get("ok") for r in specs.values()) else 1)
