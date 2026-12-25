# -*- coding: utf-8 -*-
"""Gap-free layouts for the five girih tiles, found by search and checked by area.

Run:  python3 layouts.py <out.json>
Every layout: {"name", "count": {kind: n}, "tiles": [{"kind", "x", "y", "rot"}]} in millimetres.
"""
import json
import math
import random
import sys
from collections import Counter, defaultdict

import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

from girih import EDGE, GIRIH, attach, girih_field, polygon, turn

BASE = {k: polygon(a, EDGE) for k, a in GIRIH.items()}
key = lambda v: (round(float(v[0]), 2) + 0.0, round(float(v[1]), 2) + 0.0)


class Patch:
    """Tiles around a central decagon, five-fold symmetric."""

    def __init__(self):
        self.tiles, self.angle, self.edges = [], defaultdict(int), defaultdict(int)
        self.put("decagon", turn(BASE["decagon"], 0))

    def put(self, kind, p, sign=1):
        if sign > 0:
            self.tiles.append((kind, p, Polygon(p)))
        for i, a in enumerate(GIRIH[kind]):
            self.angle[key(p[i])] += sign * a
            self.edges[key((p[i] + p[(i + 1) % len(p)]) / 2)] += sign

    def drop(self, n):
        for _ in range(n):
            kind, p, _s = self.tiles.pop()
            self.put(kind, p, -1)

    def fits(self, kind, p):
        for i, a in enumerate(GIRIH[kind]):
            left = 360 - self.angle[key(p[i])] - a
            if left < 0 or left == 36 or self.edges[key((p[i] + p[(i + 1) % len(p)]) / 2)] > 1:
                return False
        s = Polygon(p)
        return all(s.distance(q) > 1e-6 or s.intersection(q).area < 1e-2 for _, _, q in self.tiles)

    def place(self, kind, p):
        """Place a tile and its four turned copies; return how many went in, 0 if they clash."""
        done = 0
        for k in range(5):
            q = turn(p, 72 * k)
            if self.fits(kind, q):
                self.put(kind, q)
                done += 1
            else:
                self.drop(done)
                return 0
        return done

    def open_corner(self, radius):
        best = None
        for _, p, _s in self.tiles:
            for v in p:
                r = float(np.hypot(*v))
                if r < radius and self.angle[key(v)] < 360 and (best is None or r < best[0] - 1e-6):
                    best = (r, v)
        return best and best[1]

    def host_edge(self, v):
        for _, p, _s in self.tiles:
            for i in range(len(p)):
                if key(v) in (key(p[i]), key(p[(i + 1) % len(p)])) and self.edges[key((p[i] + p[(i + 1) % len(p)]) / 2)] == 1:
                    return p, i


def search(seed, radius, weights, budget=1500):
    rnd, patch, steps = random.Random(seed), Patch(), [0]

    def go():
        steps[0] += 1
        if steps[0] > budget:
            return False
        v = patch.open_corner(radius)
        if v is None:
            return True
        host = patch.host_edge(v)
        kinds = sorted(BASE, key=lambda k: rnd.random() ** (1 / weights[k]), reverse=True)
        for kind in kinds:
            seen = set()
            for j in rnd.sample(range(len(BASE[kind])), len(BASE[kind])):
                p = attach(BASE[kind], j, *host)
                mark = key(p.mean(axis=0)) + (round(float(np.abs(p).sum()), 1),)
                if mark in seen:
                    continue
                seen.add(mark)
                n = patch.place(kind, p)
                if n:
                    if go():
                        return True
                    patch.drop(n)
        return False

    return patch if go() else None


def pack(name, tiles):
    out = []
    for kind, p in tiles:
        b, e = BASE[kind], p[1] - p[0]
        rot = math.degrees(math.atan2(e[1], e[0]) - math.atan2(*(b[1] - b[0])[::-1]))
        c = Polygon(p).centroid
        out.append({"kind": kind, "x": round(c.x, 3), "y": round(c.y, 3), "rot": round(rot % 360, 2)})
    shapes = [Polygon(p) for _, p in tiles]
    whole = unary_union([s.buffer(1e-4, join_style="mitre") for s in shapes])
    holes = sum(Polygon(r).area for g in (whole.geoms if hasattr(whole, "geoms") else [whole]) for r in g.interiors)
    assert abs(whole.area - sum(s.area for s in shapes)) < 2 and holes < 1, f"{name}: gaps or overlaps"
    return {"name": name, "count": dict(Counter(k for k, _ in tiles)), "tiles": out}


if __name__ == "__main__":
    result = []
    field = [("decagon" if len(t) == 10 else "bowtie", t) for t in girih_field(EDGE, 200) if np.hypot(*t.mean(axis=0)) < 175]
    result.append(pack("decagons and bow ties", field))
    dec = BASE["decagon"]
    result.append(pack("decagon rosette", [("decagon", dec)] + [("pentagon", attach(BASE["pentagon"], 0, dec, i)) for i in range(10)]))
    weights = {"decagon": 0.8, "pentagon": 1.0, "hexagon": 1.6, "bowtie": 1.2, "rhombus": 0.9}
    star = search(1, 128, weights)  # seed 1: the most compact outline that uses all five kinds
    result.append(pack("five-tile star", [(k, p) for k, p, _ in star.tiles]))
    for r in result:
        print(r["name"], r["count"])
    json.dump(result, open(sys.argv[1], "w"), indent=0)
