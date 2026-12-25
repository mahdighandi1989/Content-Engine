# -*- coding: utf-8 -*-
"""Girih & Islamic star patterns: 13 parametric, print-ready models (millimetres).

Geometry
  * The five girih tiles share one edge length; every strap crosses an edge at its
    midpoint at 54 degrees (Lu & Steinhardt, Science 315, 2007).
  * Straps inside a tile come from the polygons-in-contact method (Hankin / Kaplan):
    two rays leave each edge midpoint and stop where the cheapest pair meets.

Run:  python3 girih.py <output folder>      needs numpy, shapely, trimesh, manifold3d
"""
import math
import sys
from pathlib import Path

import manifold3d as mf
import numpy as np
import trimesh
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

GIRIH = {
    "decagon": [144] * 10,
    "pentagon": [108] * 5,
    "hexagon": [72, 144, 144, 72, 144, 144],
    "bowtie": [72, 72, 216, 72, 72, 216],
    "rhombus": [72, 108, 72, 108],
}


# ---------------------------------------------------------------- polygons
def ngon(n):
    return [180 - 360 / n] * n


def polygon(angles, edge):
    """Counter-clockwise vertices of an equilateral polygon, centred on its centroid."""
    pts, h = [np.zeros(2)], 0.0
    for i in range(len(angles)):
        pts.append(pts[-1] + edge * np.array([math.cos(h), math.sin(h)]))
        h += math.radians(180 - angles[(i + 1) % len(angles)])
    assert np.allclose(pts[0], pts[-1], atol=1e-6), "polygon does not close"
    p = np.array(pts[:-1])
    return p - np.array(Polygon(p).centroid.coords[0])


def turn(p, deg, about=(0, 0)):
    c, s, o = math.cos(math.radians(deg)), math.sin(math.radians(deg)), np.array(about)
    return (p - o) @ np.array([[c, s], [-s, c]]) + o


def attach(tile, j, host, i):
    """Move `tile` so that its edge j lies on edge i of `host`, outside it."""
    a, b = host[(i + 1) % len(host)], host[i]
    u, v = tile[j], tile[(j + 1) % len(tile)]
    d = math.degrees(math.atan2(*(b - a)[::-1]) - math.atan2(*(v - u)[::-1]))
    return turn(tile, d, u) + (a - u)


# ---------------------------------------------------------------- straps
def hankin(p, theta):
    """Strap centre lines of one tile, as polylines that overshoot the tile edge."""
    n, area, rays = len(p), Polygon(p).buffer(1e-6), []
    for i in range(n):
        d = p[(i + 1) % n] - p[i]
        d /= np.linalg.norm(d)
        nrm, m = np.array([-d[1], d[0]]), (p[i] + p[(i + 1) % n]) / 2
        for s in (1, -1):
            rays.append((i, m, s * math.cos(math.radians(theta)) * d + math.sin(math.radians(theta)) * nrm))
    pairs = []
    for a in range(len(rays)):
        for b in range(a + 1, len(rays)):
            (ea, ma, ra), (eb, mb, rb) = rays[a], rays[b]
            if ea == eb:
                continue
            det, w = ra[0] * -rb[1] + rb[0] * ra[1], mb - ma
            if abs(det) < 1e-9:
                if abs(w[0] * ra[1] - w[1] * ra[0]) > 1e-6 or w @ ra <= 0 or ra @ rb > 0:
                    continue
                t = s = np.linalg.norm(w) / 2
            else:
                t = (w[0] * -rb[1] + rb[0] * w[1]) / det
                s = (ra[0] * w[1] - ra[1] * w[0]) / det
                if t < 1e-6 or s < 1e-6:
                    continue
            x = ma + t * ra
            if area.covers(LineString([ma, x])) and area.covers(LineString([x, mb])):
                pairs.append((round(t + s, 6), a, b, x))
    used, out = set(), []
    for _, a, b, x in sorted(pairs, key=lambda q: q[:3]):
        if a in used or b in used:
            continue
        used |= {a, b}
        (_, ma, ra), (_, mb, rb) = rays[a], rays[b]
        out.append([ma - 6 * ra, x, mb - 6 * rb])
    assert len(used) == 2 * n, f"{2 * n - len(used)} strap ends stay open"
    return out


def strap(lines, w):
    return unary_union([LineString(q).buffer(w / 2, cap_style="flat", join_style="mitre", mitre_limit=4) for q in lines])


def tidy(g, gap=0.8, thin=1.2):
    """Close slits and drop slivers a 0.4 mm nozzle cannot print."""
    g = g.buffer(gap / 2, join_style="mitre").buffer(-gap / 2, join_style="mitre")
    g = g.buffer(-thin / 2, join_style="mitre").buffer(thin / 2, join_style="mitre")
    return g.simplify(0.005)


def polys(g):
    return [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if isinstance(q, Polygon) and q.area > 0.5]


# ---------------------------------------------------------------- solids
def slab(g, z0, z1):
    """Extrude; the 0.015 mm swell turns corner-to-corner contacts into real joints."""
    out = []
    for q in polys(g.buffer(0.015, join_style="mitre")):
        q = orient(q)  # outline counter-clockwise, holes clockwise
        rings = [np.array(c.coords)[:-1] for c in (q.exterior, *q.interiors)]
        out.append(mf.CrossSection(rings).extrude(z1 - z0).translate((0, 0, z0)))
    return out


def fuse(parts):
    return mf.Manifold.batch_boolean(parts, mf.OpType.Add)


def to_mesh(solid):
    m = solid.to_mesh()
    return trimesh.Trimesh(np.asarray(m.vert_properties)[:, :3], np.asarray(m.tri_verts), process=True)


def relief(lines, w, groove):
    """Raised part of a strap: a band with a groove along its middle."""
    return tidy(strap(lines, w).difference(strap(lines, groove)), gap=0.4, thin=0.9)


def lattice(lines, outline, frame, w=4.6, groove=1.6, base=2.4, top=1.2):
    """Openwork panel: straps plus a frame, with the raised band on top."""
    rim = outline.difference(outline.buffer(-frame, join_style="mitre"))
    low = tidy(unary_union([strap(lines, w).intersection(outline), rim]))
    low = max(polys(low), key=lambda q: q.area)
    inner = outline.buffer(-frame, join_style="mitre")
    high = unary_union([relief(lines, w, groove).intersection(inner), rim.buffer(-0.01)]).intersection(low)
    return fuse(slab(low, 0, base) + slab(high, base - 0.4, base + top)), low


def disc(r):
    return Point(0, 0).buffer(r, quad_segs=48)


# ---------------------------------------------------------------- tilings
def girih_field(edge, reach):
    """Decagons on a 72-degree rhombic lattice; bow ties fill the gaps."""
    d = edge / math.tan(math.radians(18))
    dec, bow = turn(polygon(GIRIH["decagon"], edge), 90 - 72), polygon(GIRIH["bowtie"], edge)
    u, v = d * np.array([math.cos(math.radians(36)), -math.sin(math.radians(36))]), d * np.array([math.cos(math.radians(36)), math.sin(math.radians(36))])
    dec = next(t for t in (turn(polygon(GIRIH["decagon"], edge), k * 18) for k in range(2)) if any(np.allclose((t[i] + t[(i + 1) % 10]) / 2, u / 2, atol=1e-6) for i in range(10)))
    i = next(i for i in range(10) if np.allclose((dec[i] + dec[(i + 1) % 10]) / 2, [d / 2, 0], atol=1e-6))
    bow = attach(bow, 0, dec, i)
    k = int(reach / d) + 2
    cells = [a * u + b * v for a in range(-k, k + 1) for b in range(-k, k + 1)]
    return [t + c for c in cells if np.linalg.norm(c) < reach + 2 * d for t in (dec, bow)]


def octagon_field(period, reach, shift=(0, 0)):
    """4.8.8: octagons and squares."""
    a = period / (1 + math.sqrt(2))
    octa, sq = polygon(ngon(8), a), polygon(ngon(4), a)
    sq = turn(sq, 45)
    k = int(reach / period) + 2
    return [t + np.array([i * period, j * period]) + o + np.array(shift) for i in range(-k, k + 1) for j in range(-k, k + 1)
            for t, o in ((octa, np.zeros(2)), (sq, np.array([period / 2, period / 2])))]


def dodecagon_field(edge, reach):
    """4.6.12: dodecagons, hexagons and squares."""
    d12, hx, sq = polygon(ngon(12), edge), polygon(ngon(6), edge), polygon(ngon(4), edge)
    ap = edge / 2 / math.tan(math.radians(15))
    mids = [math.degrees(math.atan2(*((d12[i] + d12[(i + 1) % 12]) / 2)[::-1])) % 360 for i in range(12)]
    first = [attach(sq if round(m / 30) % 2 == 0 else hx, 0, d12, i) for i, m in enumerate(mids)]
    step = 2 * ap + edge
    u, v = step * np.array([1, 0]), step * np.array([0.5, math.sqrt(3) / 2])
    k = int(reach / step) + 2
    seen, out = set(), []
    for i in range(-k, k + 1):
        for j in range(-k, k + 1):
            for t in [d12] + first:
                q = t + i * u + j * v
                key = (len(q),) + tuple(np.round(q.mean(axis=0), 2) + 0.0)
                if key not in seen:
                    seen.add(key)
                    out.append(q)
    return out


def hexagon_field(edge, reach):
    """Flat-top hexagons."""
    hx = polygon(ngon(6), edge)
    k = int(reach / edge) + 2
    return [hx + np.array([1.5 * edge * i, math.sqrt(3) * edge * (j + (i % 2) / 2)]) for i in range(-k, k + 1) for j in range(-k, k + 1)]


def lines_of(field, theta, near=None):
    out = []
    for t in field:
        if near is None or near.intersects(Polygon(t)):
            out += hankin(t, theta)
    return out


def star_points(p, theta):
    """Edge midpoints of p and the inner corners of the star the straps draw, in order."""
    n, by_angle = len(p), lambda c: math.atan2(c[1], c[0])
    mids = sorted(((p[i] + p[(i + 1) % n]) / 2 for i in range(n)), key=by_angle)
    corners = sorted((q[1] for q in hankin(p, theta)), key=by_angle)
    if by_angle(corners[0]) < by_angle(mids[0]):
        corners = corners[1:] + corners[:1]
    return list(zip(mids, corners))


def inner_star(p, theta, depth):
    """A smaller star that hangs from the inner corners of the big one."""
    c = [x for _, x in star_points(p, theta)]
    out = []
    for a, b in zip(c, c[1:] + c[:1]):
        m = a + b
        out.append([a, m / np.linalg.norm(m) * np.linalg.norm(a) * depth, b])
    return out


# ---------------------------------------------------------------- the 13 models
EDGE = 30.0


def girih_tile(kind):
    """Solid tile, raised strap, recess for a 6 x 2 mm magnet underneath."""
    p = polygon(GIRIH[kind], EDGE)
    body = Polygon(p).buffer(-0.1, join_style="mitre")
    band = relief(hankin(p, 54), 5.0, 1.6).intersection(body)
    m = fuse(slab(body, 0, 3.2) + slab(band, 2.8, 4.4))
    return m - mf.Manifold.cylinder(2.2, 3.1, 3.1, 64), body


def girih_screen():
    """Two by three repeats, cut on mirror lines: panels side by side continue the pattern."""
    e = 15.0
    d = e / math.tan(math.radians(18))
    x, y = 2 * d * math.cos(math.radians(36)), 3 * d * math.sin(math.radians(36))
    size = box(-x, -y, x, y)
    return lattice(lines_of(girih_field(e, 110), 54, size), size, 4.5, w=3.6, groove=1.2)


def khatam_screen():
    """Exactly 3 x 3 repeats, so panels side by side continue the pattern."""
    size = box(-75, -75, 75, 75)
    return lattice(lines_of(octagon_field(50.0, 110), 67.5, size), size, 5)


def hexagram_screen():
    """Flat-top hexagon, 4 repeats across: six more panels fit around it without a break."""
    size = Polygon(polygon(ngon(6), 80))
    return lattice(lines_of(hexagon_field(20.0, 120), 60, size), size, 5)


def medallion_12():
    e, size = 20.9, disc(80)
    centre = polygon(ngon(12), e)
    return lattice(lines_of(dodecagon_field(e, 100), 60, size) + inner_star(centre, 60, 0.52), size, 5.5)


def medallion_10():
    e = 26.0
    dec = polygon(GIRIH["decagon"], e)
    tiles = [dec] + [attach(polygon(GIRIH["pentagon"], e), 0, dec, i) for i in range(10)]
    size = unary_union([Polygon(t).buffer(1e-4, join_style="mitre") for t in tiles]).buffer(2.5, join_style="mitre")
    return lattice(lines_of(tiles, 54) + inner_star(dec, 54, 0.52), Polygon(size.exterior), 4.5)


def coaster_8():
    r = 47.5
    size, inner = disc(r), disc(r - 4)
    star = polygon(ngon(8), 2 * (r - 4) * math.tan(math.radians(22.5)) * 0.965)
    lines = hankin(star, 67.5) + hankin(star, 45)
    band = unary_union([relief(lines, 4.4, 1.4).intersection(inner), size.difference(inner)])
    return fuse(slab(size, 0, 3.0) + slab(tidy(band, 0.6, 0.9), 2.6, 4.2)), size


def ornament_10():
    p = turn(polygon(GIRIH["decagon"], 24), 0)
    outline = Polygon(sum(([tuple(m), tuple(x)] for m, x in star_points(p, 54)), []))
    outer = outline.buffer(2.4, join_style="mitre", mitre_limit=3)
    inner = hankin(p * 0.60, 72)
    rim = outer.difference(outline.buffer(-2.4, join_style="mitre"))
    spokes = [[0.86 * m, 0.40 * m] for m, _ in star_points(p, 54)]
    low = unary_union([rim, strap(inner, 3.4).intersection(outline), strap(spokes, 3.0)])
    top = max(outer.exterior.coords, key=lambda q: (round(q[1], 3), -abs(q[0])))
    loop = Point(top[0], top[1] + 1.2)
    low = tidy(unary_union([low, loop.buffer(5.0)]).difference(loop.buffer(2.2)))
    low = max(polys(low), key=lambda q: q.area)
    high = unary_union([rim.buffer(-1.0, join_style="mitre")]).intersection(low)
    return fuse(slab(low, 0, 2.4) + slab(high, 2.0, 3.4)), low


def lantern():
    """Six openwork walls on a floor with a ring for an LED tea light.

    Three families of unbroken lines draw six-point stars (a hexagon and its six
    triangles). Stretched upwards, every strap stands steeper than 45 degrees and has
    material below it, so the walls print upright without supports. Five stars per
    wall, so the pattern runs around the corners.
    """
    w, h, t = 48.0, 92.0, 2.6
    wall, d, up = box(-w / 2, 0, w / 2, h), w / 5, np.array([1.0, 1.85])
    lines = []
    for a in (0, 60, 120):
        n = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        for k in range(-14, 14):
            c = (k + 0.5) * d * n
            lines.append([(c + s * 160 * np.array([-n[1], n[0]])) * up + [0, h / 2] for s in (-1, 1)])
    rim = wall.difference(box(-w / 2 + 2.6, 6, w / 2 - 2.6, h - 4))
    g = tidy(unary_union([strap(lines, 2.2).intersection(wall), rim]))
    g = max(polys(g), key=lambda q: q.area)
    top, arches = h - 4, []
    for hole in g.interiors:  # openings cut flat by the top rim: close the tiny ones, arch the others
        xs = [x for x, y in hole.coords if y > top - 0.05]
        if xs and Polygon(hole).area < 25:
            arches.append(Polygon(hole).buffer(0.05))
        elif len(xs) > 1 and max(xs) - min(xs) > 0.6:
            a, b = min(xs) - 0.05, max(xs) + 0.05
            drop = (b - a) / 2 * 1.12
            arches.append(Polygon([(a, top + 0.5), (a, top - drop), ((a + b) / 2, top), (b, top - drop), (b, top + 0.5)]))
    g = unary_union([g] + arches)
    ap = w / 2 / math.tan(math.radians(30))
    parts = [m.rotate((90, 0, 0)).translate((0, -ap + t, 0)).rotate((0, 0, 60 * k)) for k in range(6) for m in slab(g, 0, t)]
    corners = polygon(ngon(6), w)
    hexa, ring = Polygon(corners), disc(22).difference(disc(20))
    posts = [p for c in corners for p in slab(Point(*(c * (1 - 2.4 / w))).buffer(2.4, quad_segs=8).intersection(hexa), 0, h)]
    m = fuse(parts + posts + slab(hexa, 0, 2.4) + slab(ring, 2.0, 8.0))
    return m ^ slab(hexa, 0, h)[0], g


MODELS = [
    ("01", "girih-decagon-tile", "Girih Decagon Tile (Tabl)", lambda: girih_tile("decagon")),
    ("02", "girih-pentagon-tile", "Girih Pentagon Tile (Pange)", lambda: girih_tile("pentagon")),
    ("03", "girih-hexagon-tile", "Girih Elongated Hexagon Tile (Shesh Band)", lambda: girih_tile("hexagon")),
    ("04", "girih-bow-tie-tile", "Girih Bow Tie Tile (Sormeh Dan)", lambda: girih_tile("bowtie")),
    ("05", "girih-rhombus-tile", "Girih Rhombus Tile (Torange)", lambda: girih_tile("rhombus")),
    ("06", "girih-lattice-screen-panel", "Girih Lattice Screen Panel", girih_screen),
    ("07", "khatam-star-screen-panel", "Eight-Point Star Screen Panel", khatam_screen),
    ("08", "hexagram-lattice-hex-panel", "Six-Point Star Hex Panel", hexagram_screen),
    ("09", "twelve-fold-star-medallion", "Twelve-Fold Star Wall Medallion", medallion_12),
    ("10", "ten-fold-girih-medallion", "Ten-Fold Girih Wall Medallion", medallion_10),
    ("11", "eight-fold-star-coaster", "Eight-Fold Star Coaster", coaster_8),
    ("12", "ten-point-star-ornament", "Ten-Point Star Hanging Ornament", ornament_10),
    ("13", "girih-lantern-led-tea-light", "Star Lattice Lantern for LED Tea Light", lantern),
]


def main(out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    only, bad = set(sys.argv[2:]), []
    for num, slug, title, make in MODELS:
        if only and num not in only:
            continue
        solid, plan = make()
        mesh = to_mesh(solid)
        mesh.apply_translation([0, 0, -mesh.bounds[0][2]])
        f = out / f"{num}-{slug}.stl"
        mesh.export(f)
        m = trimesh.load(f)  # judge the file as saved, not the mesh in memory
        size = m.bounds[1] - m.bounds[0]
        thin = 1 - plan.buffer(-0.45).buffer(0.46).intersection(plan).area / plan.area  # share thinner than two 0.4 mm lines
        ok = m.is_watertight and m.is_winding_consistent and m.body_count == 1 and max(size) <= 170 and thin < 0.005
        bad += [] if ok else [f.name]
        print("OK " if ok else "BAD", f.name, title, [round(float(x), 1) for x in size], f"thin {100 * thin:.2f}%")
    if bad:
        sys.exit("failed: " + ", ".join(bad))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "stl")
