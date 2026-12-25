# -*- coding: utf-8 -*-
"""Things that only stand in the pictures and are not for sale: dates, sweets, a glass, LED lights.

Run:  python3 props.py <folder>
"""
import math
import sys
from pathlib import Path

import manifold3d as mf
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "cults3d" / "tools"))
from girih import to_mesh  # noqa: E402


def spin(profile, n=72):
    return mf.Manifold.revolve(mf.CrossSection([np.array(profile, dtype=float)]), n)


def date(seed):
    """A dried date lying on its side, about 42 x 20 mm, with long folds in the skin."""
    phase = np.random.default_rng(seed).uniform(0, 2 * math.pi, 5)

    def fold(p):
        a, t = np.arctan2(p[:, 2], p[:, 1]), np.clip(p[:, 0], -1, 1)
        full = (1 - np.abs(t) ** 2.7) ** 0.5 / np.maximum((1 - t ** 2) ** 0.5, 1e-3)  # blunter ends than an ellipsoid
        k = np.minimum(full, 1.35)
        k = k * (1 - 0.055 * np.abs(np.sin(3.5 * a + phase[0] + 0.7 * np.sin(2.2 * t + phase[1]))) - 0.03 * np.abs(np.sin(6 * a + phase[2] + 1.3 * t)) + 0.02 * np.sin(3 * t + phase[3]))
        return np.stack([p[:, 0] * 21, p[:, 1] * k * 9.9, p[:, 2] * k * 9.2 + 0.7 * t ** 2], axis=1)
    return mf.Manifold.sphere(1, 128).warp_batch(fold).translate((0, 0, 8.6))


def cap():
    """The dry cap at the stem end of a date."""
    return spin([(0, -1.2), (4.6, -1.2), (4.2, 0.2), (1.6, 1.0), (1.3, 2.6), (0, 2.6)], 10).rotate((0, -90, 0)).translate((-20.6, 0, 9.1))


def flame(z, r=4.2, h=13):
    return spin([(0, z)] + [(r * math.sin(math.pi * t ** 0.62) + 0.01, z + h * t) for t in np.linspace(0.02, 0.985, 24)] + [(0, z + h)])


def sweet():
    """A wrapped sweet, about 34 mm long."""
    body = mf.Manifold.sphere(9.5, 64).scale((1.15, 1, 0.92))
    twist = spin([(0, 0), (2.2, 0), (7.6, 8), (6.8, 8.6), (0, 3)], 14).scale((1, 0.42, 1))
    return (body + twist.rotate((0, 90, 0)).translate((9.6, 0, 0)) + twist.rotate((0, -90, 0)).translate((-9.6, 0, 0))).translate((0, 0, 8.7))


PROPS = {
    "p1-date": lambda: date(1), "p2-date": lambda: date(5), "p3-date": lambda: date(9),
    "p4-tealight": lambda: spin([(0, 0), (18.4, 0), (18.4, 15.6), (17.4, 16.6), (3.4, 16.6), (2.6, 18), (0, 18)]),
    "p5-flame": lambda: flame(17.6),
    "p6-taper": lambda: spin([(0, 0), (11, 0), (10.2, 150), (9, 152), (0, 152)]),
    "p7-taperflame": lambda: flame(151.6, 4.4, 17),
    "p8-glass": lambda: spin([(0, 0), (29, 0), (30, 1), (34, 82), (32.4, 82), (28.6, 7), (0, 6)], 96),
    "p9-water": lambda: spin([(0, 6.2), (28.4, 7.2), (31, 62), (0, 62)], 96),
    "pa-sweet": sweet, "pb-datecap": cap,
}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, make in PROPS.items():
        to_mesh(make()).export(out / f"{name}.stl")
    print("OK", len(PROPS), "props")
