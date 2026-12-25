# -*- coding: utf-8 -*-
"""Ramadan decor: 16 parametric, print-ready models (millimetres).

Everything prints without supports, so one rule shapes every upright wall: no edge leans more than
45 degrees from the vertical. Windows are keel arches, lattices are drawn steep, domes are pointed.
The flat star lattices use the same strap geometry as the first girih set (../../cults3d/tools/girih.py).

Run:  python3 models.py <output folder> [numbers]      needs numpy, shapely, trimesh, manifold3d
"""
import math
import sys
from pathlib import Path

import manifold3d as mf
import numpy as np
import trimesh
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "cults3d" / "tools"))
from girih import (dodecagon_field, fuse, girih_field, hankin, inner_star, lattice, lines_of, ngon, octagon_field, polygon,  # noqa: E402
                   polys, slab, strap, tidy, to_mesh)

LED = 20.0  # inner radius of a ring for an LED tea light: 40 mm, the lights are 36 to 38 mm wide


# ---------------------------------------------------------------- drawing
def disc(r, x=0.0, y=0.0):
    return Point(x, y).buffer(r, quad_segs=64)


def ring(r, t, x=0.0, y=0.0):
    return disc(r + t, x, y).difference(disc(r, x, y))


def rim(g, t):
    return g.difference(g.buffer(-t, join_style="mitre"))


def keel(w, lean=42.0, tip=18.0, haunch=0.5, neck=0.6, bulge=0.0):
    """Half outline of a keel arch from the springing (w/2, 0) to the tip (0, rise).

    The curve starts upright (or leans out by `bulge` degrees, for an onion dome), turns in to `lean`
    degrees from the vertical, runs straight, then turns back up to `tip` degrees.
    """
    a, b, g, r1, r2 = math.radians(lean), math.radians(tip), math.radians(-bulge), haunch * w, neck * w
    straight = (w / 2 - r1 * (math.cos(g) - math.cos(a)) - r2 * (math.cos(b) - math.cos(a))) / math.sin(a)
    assert straight >= 0, "arch curves are longer than the arch is wide"
    x, y, out = w / 2, 0.0, [(w / 2, 0.0)]
    for q in np.linspace(g, a, 13)[1:]:
        out.append((x - r1 * (math.cos(g) - math.cos(q)), y + r1 * (math.sin(q) - math.sin(g))))
    x, y = out[-1][0] - straight * math.sin(a), out[-1][1] + straight * math.cos(a)
    out.append((x, y))
    for q in np.linspace(a, b, 9)[1:]:
        out.append((x - r2 * (math.cos(q) - math.cos(a)), y + r2 * (math.sin(a) - math.sin(q))))
    out[-1] = (0.0, out[-1][1])
    return out


def arch(w, h, x=0.0, y=0.0, **k):
    """Closed keel arch outline, w wide and h high in all, standing on y."""
    half = keel(w, **k)
    s = h - half[-1][1]
    assert s >= 0, "arch is wider than its height allows"
    right = [(px, py + s) for px, py in half]
    return affinity.translate(Polygon([(-w / 2, 0), (w / 2, 0)] + right + [(-px, py) for px, py in right[-2::-1]]).buffer(0), x, y)


def almond(w, h, x=0.0, y=0.0, blunt=0.0):
    """Opening with a point at both ends, for walls that print upright. blunt: 0 for hair-fine points, 1 for a plain lens."""
    side = [(w / 2 * ((1 - blunt) * (1 + math.cos(math.pi * t)) / 2 + blunt * math.cos(math.pi / 2 * t)), h / 2 * t) for t in np.linspace(-1, 1, 25)]
    return affinity.translate(Polygon(side + [(-a, b) for a, b in side[::-1]]).buffer(0), x, y)


def crescent(big, small, shift, tip=2.0):
    """Crescent that opens upwards (+y); the horns end in a radius of `tip`."""
    return disc(big).difference(disc(small, 0, shift)).buffer(-tip).buffer(tip, quad_segs=16)


def horn(big, small, shift):
    """Angle of the horn, seen from the centre of the big circle and from the centre of the small one."""
    y = (big ** 2 - small ** 2 + shift ** 2) / (2 * shift)
    x = math.sqrt(big ** 2 - y ** 2)
    return math.degrees(math.atan2(y, x)), math.degrees(math.atan2(y - shift, x))


def khatam(r):
    """Eight-point star: two squares. r reaches to the points."""
    sq = Polygon([(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in (45, 135, 225, 315)])
    return sq.union(affinity.rotate(sq, 45, origin=(0, 0)))


def short(lines, by=5.4):
    """The strap lines of a tile run 6 mm past its edges. On small tiles that would show as stubs, so cut them back."""
    out = []
    for l in lines:
        q = [np.asarray(v, dtype=float) for v in l]
        for end, next_ in ((0, 1), (-1, -2)):
            d = q[next_] - q[end]
            q[end] = q[end] + d / np.linalg.norm(d) * by
        out.append([np.round(v, 3) for v in q])
    return out


def girih(edge, region, theta=54):
    """Girih strap lines for a region, with a small star inside every decagon."""
    out = []
    for t in girih_field(edge, max(math.hypot(x, y) for x, y in region.convex_hull.exterior.coords) + edge):
        if region.buffer(edge).intersects(Polygon(t)):
            out += short(hankin(t, theta))
            if len(t) == 10:
                c = t.mean(axis=0)
                out += [[q + c for q in l] for l in inner_star(t - c, theta, 0.52)]
    return out


# ---------------------------------------------------------------- solids
def up(g, z0, z1):
    return fuse(slab(g, z0, z1))


def stand(g, depth):
    """Stand a drawing up: x stays, y becomes the height, the thickness runs from y = 0 to -depth."""
    return fuse([m.rotate((90, 0, 0)) for m in slab(g, 0, depth)])


def around(m, angles, x=0.0, y=0.0):
    """Copies of a solid that was made facing -y, turned so that it faces each angle, about (x, y)."""
    return [m.rotate((0, 0, a + 90)).translate((x, y, 0)) for a in angles]


def turned(profile, n=8):
    """Turn an outline of (r, z) points around the z axis with n flat sides; r is measured to the flats."""
    k = 1 / math.cos(math.pi / n)
    pts = np.array(orient(Polygon([(r * k, z) for r, z in profile])).exterior.coords)[:-1]
    return mf.Manifold.revolve(mf.CrossSection([pts]), n).rotate((0, 0, 180 / n))


def spread(first, last, count):
    """`count` angles between two ends, half a step away from each end."""
    s = (last - first) / count
    return [first + (i + 0.5) * s for i in range(count)]


def arcade(radius, angles, w, h, z, cut, x=0.0, y=0.0, inward=False):
    """Shallow arched niches in a round wall. inward: the wall is seen from the centre of the circle."""
    a = arch(w, h, 0, z)
    m = stand(a, cut + 2)
    if inward:  # the visible face looks at the centre
        return fuse(around(m.translate((0, -radius + 2, 0)), angles, x, y))
    return fuse(around(m.translate((0, -radius + cut, 0)), angles, x, y))


def mashrabiya(w, h, pitch=9.0, steep=1.28, bar=1.7, knot=2.3):
    """Diagonal bars with diamond knots where they cross, like turned wood; every edge is steeper than 45 degrees.

    The lower tip of a knot would start in the air between its two bars, so it is left out."""
    out, n = [], int((w + h) / pitch) + 3
    fork = bar / 2 * math.sqrt(1 + steep ** 2)  # how far below a crossing the two lower bars part
    for i in range(-n, n + 1):
        for s in (1, -1):
            out.append(LineString([(i * pitch - s * h / steep, -h), (i * pitch + s * h / steep, h)]).buffer(bar / 2, cap_style="flat"))
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            x, y = (i + (j % 2) / 2) * pitch, j * pitch / 2 * steep
            tip = Polygon([(x, y - fork), (x + 5, y - fork - 5 * steep), (x - 5, y - fork - 5 * steep)])
            out.append(Polygon([(x + knot, y), (x, y + knot * steep), (x - knot, y), (x, y - knot * steep)]).difference(tip))
    return unary_union(out)


def finial(z, root, big=9.5, small=7.3, shift=3.4, t=3.6):
    """Beads and a crescent that opens upwards. The stem starts at `root`, inside solid material, and
    the crescent starts from a point, so nothing hangs over."""
    beads = [(0, root), (2.6, root), (2.6, z), (5.4, z + 3.4), (5.4, z + 4.2), (2.7, z + 7.2), (2.7, z + 8), (4.3, z + 10), (4.3, z + 10.8), (2.0, z + 13.2), (2.0, z + 15), (0, z + 15)]
    a = math.radians(40)  # the crescent leaves its stem at 40 degrees from the vertical
    c = z + 11.2 + big / math.sin(a)
    moon = disc(big).difference(disc(small, 0, shift)).buffer(-0.5).buffer(0.5)
    drop = Polygon([(0, -big / math.sin(a)), (big * math.cos(a), -big * math.sin(a)), (0, 0), (-big * math.cos(a), -big * math.sin(a))]).difference(disc(small, 0, shift))
    plate = affinity.translate(moon.union(drop), 0, c)
    return fuse([turned(beads, 8), stand(plate, t).translate((0, t / 2, 0))]), c + big


# ---------------------------------------------------------------- lanterns
def fanous():
    """Eight-sided lantern in one piece. The base is open: it is set over the light."""
    a, wall, body, eave = 36.0, 2.4, 70.6, 82.6
    dome = [(r, z + eave) for r, z in keel(2 * a - 1, lean=41, tip=16, haunch=0.42, neck=0.5, bulge=10)]
    top = dome[-1][1]
    shell = [(0, 0), (a + 8, 0), (a + 8, 4.5), (a + 5.5, 7), (a + 5.5, 8.5), (a, 14), (a, body), (a + 5.4, body + 6.6), (a + 5.4, body + 9), (a + 2.6, eave)] + dome
    core = Polygon([(-a, -9), (a, -9)] + dome + [(-r, z) for r, z in dome[-2::-1]]).buffer(0).buffer(-wall, join_style="mitre")
    hollow = [(x, z) for x, z in orient(core).exterior.coords[:-1] if x > 0]
    hollow = [(0, min(z for _, z in hollow))] + sorted(hollow, key=lambda q: q[1]) + [(0, max(z for _, z in core.exterior.coords))]
    m = turned(shell) - turned(hollow)
    faces = [45 * k for k in range(8)]
    w, h, z = 21.0, 48.0, 18.0
    win, eye = arch(w, h, 0, z), almond(7.4, 21, 0, eave + 15, 0.4)
    m -= fuse(around(stand(win, 9).translate((0, -a + 5, 0)), faces) + around(stand(eye, 30).translate((0, -a + 20, 0)), faces))
    grid = affinity.translate(mashrabiya(w, h), 0, z + 22.4).intersection(win.buffer(0.6))
    m += fuse(around(stand(tidy(grid, 0.34, 1.2), 1.7).translate((0, -a + 2.1, 0)), faces))
    tip, _ = finial(top - 0.5, hollow[-1][1])
    return m + tip


def ogee_strip(pitch, half, rows, w, foot):
    """One repeat (0..pitch) of the ogee lattice. Rows of cells share their edges and end in a crown of points."""
    lines = []
    for j in range(rows):
        for i in range(-2, 4):
            x, y = (i + (j % 2) / 2) * pitch, foot + j * half
            lines.append(almond(pitch, 2 * half, x, y).exterior)
    g = unary_union([l.buffer(w / 2, join_style="mitre", mitre_limit=2) for l in lines]).intersection(box(0, foot - 1, pitch, 999))
    return tidy(g, 0.5, 1.4).intersection(box(0, foot - 1, pitch, 999))


def ogee_lantern():
    """Curved wall of ogee cells around an LED tea light."""
    n, half, rows, foot, t = 16, 15.2, 6, 8.0, 2.4
    pitch, top = 2 * math.pi * 40 / n, foot + rows * half
    r = lambda z: 34.5 + 9.0 * np.sin(np.pi * np.clip((z - 2) / (top + 6), 0, 1)) ** 1.2
    strip = fuse(slab(affinity.rotate(ogee_strip(pitch, half, rows, 2.6, foot), 0), 0, t)).refine_to_length(2.2)

    def bend(p):
        a, z, rr = p[:, 0] / pitch * 2 * np.pi / n, p[:, 1], r(p[:, 1]) - t + p[:, 2]
        return np.stack([rr * np.cos(a), rr * np.sin(a), z], axis=1)
    one = strip.warp_batch(bend)
    wall = fuse([one.rotate((0, 0, 360 / n * k)) for k in range(n)]).trim_by_plane((0, 0, -1), -(top - 3.4))
    foot_out = [(0, 0), (r(0) + 3.4, 0), (r(0) + 3.4, 3.2), (r(foot) + 0.6, foot - 0.4), (r(foot) + 0.6, foot + 1.6)]
    base = turned(foot_out + [(r(foot) - t - 0.6, foot + 1.6), (r(foot) - t - 0.6, 2.4), (0, 2.4)], 96)
    return fuse([wall, base] + slab(ring(LED, 2.0), 2.0, 8.0))


def moon_lantern():
    """Prints face down: the star lattice is the first layers, the walls rise from it, the back stays open."""
    big, small, shift, wall, deep = 80.0, 54.0, 32.0, 1.9, 42.0
    moon = affinity.rotate(crescent(big, small, shift, 2.2), 26, origin=(0, 0))  # seen from behind; the front shows the mirror image
    foot = Polygon([(-52, -90), (52, -90), (46, -70), (-46, -70)])
    outline = moon.union(foot)
    shelf = box(-60, -70, 60, -67.8).intersection(outline)
    stop = unary_union([box(-LED - 2, -68, -LED, -64.5), box(LED, -68, LED + 2, -64.5)])  # keep the light in the middle
    low = [strap(girih(10.6, moon), 2.4).intersection(moon), rim(outline, 3.4), foot, unary_union([shelf, stop]).buffer(0.4, join_style="mitre")]
    face = tidy(unary_union(low))
    doors = unary_union([arch(11, 14.5, x, -87) for x in (-30, -15, 0, 15, 30)])
    face = max(polys(face.difference(doors)), key=lambda q: q.area)
    walls = unary_union([rim(outline, wall), shelf])
    return fuse(slab(face, 0, 2.2) + slab(walls, 1.8, deep) + slab(stop.buffer(0.01), 1.8, deep))


def twisted_lantern():
    """Eight-point star footprint, turned 45 degrees on the way up."""
    r, h, wall, twist = 46.0, 112.0, 1.8, 45.0
    star = khatam(r)
    shell = up(rim(star, wall), 0, h)
    pts = np.array(orient(star).exterior.coords)[:-1]
    cuts = []
    for p, q in zip(pts, np.roll(pts, -1, axis=0)):
        d, mid = q - p, (p + q) / 2
        side, face = np.linalg.norm(d), math.degrees(math.atan2(-d[0], d[1]))  # outward direction of this side
        g = unary_union([almond(side - 8.4, 29, 0, 25.5 + k * 32.5, 0.4) for k in range(3)])
        cuts.append(stand(g, 12).translate((0, 6, 0)).rotate((0, 0, face + 90)).translate((mid[0], mid[1], 0)))
    m = (shell - fuse(cuts)).refine_to_length(2.6)

    def spin(p):
        a = np.radians(twist) * p[:, 2] / h
        return np.stack([p[:, 0] * np.cos(a) - p[:, 1] * np.sin(a), p[:, 0] * np.sin(a) + p[:, 1] * np.cos(a), p[:, 2]], axis=1)
    m = m.warp_batch(spin)
    return fuse([m] + slab(star, 0, 2.4) + slab(ring(LED, 2.0), 2.0, 8.0))


# ---------------------------------------------------------------- trays
def relief_floor(region, edge, z, w=2.0, high=0.7):
    """Raised strapwork on a tray floor; it runs a little into the wall."""
    g = tidy(strap(girih(edge, region), w).intersection(region.buffer(0.4)), 0.6, 1.0)
    return up(g, z - 0.3, z + high)


def crescent_arcade(big, small, shift, w, h, z, cut, pitch, margin=7.0):
    """Niches along both walls of a crescent."""
    a, b = horn(big, small, shift)
    first, last = 180 - a + margin, 360 + a - margin
    outer = arcade(big, spread(first, last, round(math.radians(last - first) * big / pitch)), w, h, z, cut)
    first, last = 180 - b + margin, 360 + b - margin
    inner = arcade(small, spread(first, last, round(math.radians(last - first) * small / pitch)), w, h, z, cut, 0, shift, inward=True)
    return outer + inner


def date_tray():
    big, small, shift, t, h = 87.0, 60.0, 38.0, 3.2, 21.0
    c = crescent(big, small, shift, 5.0)
    m = up(c, 0, 2.0) + up(rim(c, t), 0, h) + relief_floor(c.buffer(-t), 13.0, 2.0)
    return m - crescent_arcade(big, small, shift, 9.4, 13.5, 3.8, 1.2, 12.6)


def platter():
    big, t, high, low = 87.0, 2.8, 18.0, 13.0
    r, d = 55.0, 28.5
    plate, star = disc(big), affinity.translate(khatam(33), 0, d)
    soft = lambda g, q: g.buffer(-q).buffer(q)
    moon = soft(disc(big - t).difference(disc(r + t, 0, d)), 5)
    field = disc(r, 0, d).intersection(disc(big - t)).difference(star.buffer(t, join_style="mitre"))
    field = max(polys(soft(field, 3)), key=lambda q: q.area)
    solid = plate.difference(unary_union([moon, field, star]))
    m = up(plate, 0, 2.0) + up(rim(plate, t), 0, high) + up(solid, 0, low) + relief_floor(moon, 13.0, 2.0)
    lines = unary_union([rim(khatam(24), 2.0), rim(affinity.rotate(khatam(13.5), 22.5, origin=(0, 0)), 2.0)])
    m += up(affinity.translate(lines, 0, d), 1.7, 2.7)
    return m - arcade(big, spread(0, 360, 42), 9.4, 11.5, 3.4, 1.2)


def iftar_tray():
    seat, t, high, low = 40.0, 3.0, 16.0, 7.0
    big, down = 68.0, 28.0
    dish, glass = disc(big, 0, -down), disc(seat + t)
    cell = max(polys(dish.buffer(-t).difference(glass).buffer(-4).buffer(4)), key=lambda q: q.area)
    wall = dish.difference(unary_union([cell, glass]))
    wall = max(polys(wall.buffer(-1.4).buffer(1.4)), key=lambda q: q.area).union(ring(seat + t - 1.2, 1.2).intersection(dish.buffer(-1.4).buffer(1.4)))
    wall = wall.buffer(-1.3).buffer(1.3)  # no thin spikes where the dish runs into the ring
    m = up(dish.union(glass), 0, 2.0) + up(wall, 0, high) + up(ring(seat, t), 0, low) + relief_floor(cell, 13.0, 2.0)
    rose = polygon(ngon(8), 2 * (seat - 1) * math.tan(math.radians(22.5)))
    m += up(tidy(strap(hankin(rose, 67.5) + hankin(rose, 45), 3.0).intersection(disc(seat + 0.4)), 0.6, 1.2), 1.7, 3.0)
    first, last = 180 - 62, 360 + 62  # the niches stop where the dish runs into the ring
    return m - arcade(big, spread(first, last, round(math.radians(last - first) * big / 12.6)), 9.4, 10.5, 2.9, 1.2, 0, -down)


def basket():
    big, small, shift, t, h = 85.0, 57.0, 36.0, 2.8, 46.0
    c = crescent(big, small, shift, 4.5)
    m = up(c, 0, 2.4) + up(rim(c, t), 0, h)
    a, b = horn(big, small, shift)
    tall, drop, cuts = arch(9.4, 27, 0, 7), almond(5.2, 13, 0, 34.5, 0.4), []
    # towards the horns the two walls run together: from there on the openings become shallow niches
    for radius, end, y, gap, blind, front in ((big, a, 0, 5.0, 21.0, 9), (small, b, shift, 7.0, 31.0, 2)):
        first, last = 180 - end + gap, 360 + end - gap
        n = round(math.radians(last - first) * radius / 13.2)
        step = (last - first) / n
        for g, angles in ((tall, spread(first, last, n)), (drop, [first + i * step for i in range(1, n)])):
            for q in angles:
                deep = t + 1 if 180 - end + blind <= q <= 360 + end - blind else 1.0
                cut = stand(g, 11 if front == 9 else 2 + deep).translate((0, -radius + (deep if front == 9 else front), 0))
                cuts += around(cut, [q], 0, y)
    return m - fuse(cuts)


# ---------------------------------------------------------------- candleholders
def centerpiece():
    big, small, shift, h, cup = 88.0, 55.0, 36.0, 19.0, 19.9
    c = crescent(big, small, shift, 4.0)
    at = []
    for k in range(-2, 3):
        q = math.radians(270 + 44.5 * k)
        inner = shift * math.sin(q) + math.sqrt(small ** 2 - (shift * math.cos(q)) ** 2)
        rr = (big + inner) / 2
        at.append((rr * math.cos(q), rr * math.sin(q)))
    c = unary_union([c] + [disc(cup + 2.4, x, y) for x, y in at])
    m = up(c, 0, h)
    free = c.buffer(-2.6).difference(unary_union([disc(cup + 2.4, x, y) for x, y in at]))
    top = tidy(unary_union([strap(girih(10.5, c), 1.9).intersection(free), rim(c, 2.6)] + [ring(cup, 2.4, x, y) for x, y in at]), 0.6, 1.0)
    m += up(top.difference(unary_union([disc(cup, x, y) for x, y in at])), h - 0.3, h + 0.8)
    m -= crescent_arcade(big, small, shift, 8.6, 12.5, 3.2, 1.2, 12.0, 9.0)
    return m - fuse([mf.Manifold.cylinder(h, cup, cup, 128).translate((x, y, h - 13.5)) for x, y in at])


def crown():
    """Eight arches that lean out by 20 degrees, mitred to each other. The inner arches stand on two legs, so no bar hangs."""
    a0, lean, foot, spring = 27.0, 20.0, 3.0, 33.0
    k, tan = math.sin(math.radians(lean)), math.tan(math.radians(22.5))
    side = lambda y: (a0 + y * k) * tan  # half the width of one side, y measured along the leaning face
    head = [(x, y + spring) for x, y in keel(2 * side(spring))]
    panel = Polygon([(-side(0), 0), (side(0), 0)] + head + [(-x, y) for x, y in head[-2::-1]])
    tall = panel.union(Polygon([(-side(0), 0), (side(0), 0), (side(-30), -30), (-side(-30), -30)]))
    inset = lambda g: tall.buffer(-g, join_style="mitre")
    low = [panel.difference(inset(3.2)), panel.intersection(box(-99, 0, 99, 5)), inset(6.6).difference(inset(8.5)).intersection(panel),
           box(-0.95, spring, 0.95, 200).intersection(panel.difference(inset(7.4)))]
    for y in (12.5, 23.5):  # small arched ties hold the thin legs
        tie = Polygon([(-2.1, y), (0, y + 2.7), (2.1, y), (2.1, y + 2), (0, y + 4.7), (-2.1, y + 2)])
        low += [affinity.translate(tie, s * (side(y + 2) - 4.9)) for s in (-1, 1)]
    low = max(polys(tidy(unary_union(low), 0.4, 1.2)), key=lambda q: q.area)
    one = stand(low, 2.8).rotate((lean, 0, 0)).translate((0, -a0, foot - 1.0))
    one ^= up(Polygon([(0, 0), (200 * tan, -200), (-200 * tan, -200)]).buffer(0.02), 0, 200)  # mitre
    base = turned([(0, 0), (a0 + 3.2, 0), (a0 + 3.2, foot), (0, foot)])
    return fuse([base] + around(one, [45 * i for i in range(8)]) + slab(ring(LED, 2.0), foot - 0.4, foot + 5)) ^ up(disc(200), 0, 200)


def candlestick():
    """Minaret: star foot, shaft with niches, balcony on a 40-degree flare, socket for an LED taper."""
    socket, deep = 11.35, 22.0
    foot = khatam(41)
    m = up(foot, 0, 4) + up(khatam(37), 3.9, 7.5)
    body = [(0, 7), (22, 7), (22, 11), (18, 16), (18, 19), (15, 24), (15, 84), (24, 95), (24, 99), (15.5, 99), (15.5, 124), (17.5, 126.4), (17.5, 130), (0, 130)]
    m += turned(body)
    m += turned([(21.6, 98), (24, 98), (24, 105), (21.6, 105)]) - turned([(0, 97), (21.6, 97), (21.6, 106), (0, 106)])
    m -= arcade(15, [45 * k for k in range(8)], 7.6, 24, 27, 1.4) + arcade(15, [45 * k for k in range(8)], 7.6, 24, 55, 1.4) + arcade(15.5, [45 * k for k in range(8)], 7.0, 16, 106, 1.2)
    return m - mf.Manifold.cylinder(deep + 1, socket, socket, 128).translate((0, 0, 130 - deep))


def niche():
    """Standing keel arch with a star lattice, two side columns and a platform for the light."""
    w, h, t, deep = 92.0, 134.0, 3.0, 54.0
    shape = arch(w, h)
    d = 11.8
    lines = []
    for a in (0, 60, 120):
        n = np.array([math.cos(math.radians(a)), math.sin(math.radians(a))])
        for k in range(-14, 14):
            c = (k + 0.5) * d * n
            lines.append([(c + s * 160 * np.array([-n[1], n[0]])) * np.array([1.0, 1.85]) + [0, 62] for s in (-1, 1)])
    g = tidy(unary_union([strap(lines, 2.4).intersection(shape), rim(shape, 5.0), box(-w / 2, 0, w / 2, 8)]), 0.6, 1.4)
    back = stand(max(polys(g), key=lambda q: q.area), t)
    s = h - keel(w)[-1][1]
    column = unary_union([box(-w / 2, 0, -w / 2 + 5, s), box(w / 2 - 5, 0, w / 2, s)])
    ribs = stand(column, 8.0).translate((0, 0, 0))
    plate = unary_union([disc(w / 2, 0, -deep + w / 2).intersection(box(-99, -200, 99, 0)), box(-w / 2, -deep + w / 2, w / 2, 0)])
    m = back + ribs + up(plate, 0, 3.0) + up(ring(LED, 2.0, 0, -deep + 25.0), 2.6, 9.0)
    return m


# ---------------------------------------------------------------- wall panels
def crescent_panel():
    big, small, shift = 88.0, 62.0, 37.0
    c = crescent(big, small, shift, 3.0)
    return lattice(girih(12.4, c), c, 4.6, w=3.4, groove=1.2)[0]


def arch_panel():
    w, h, e = 121.0, 176.0, 16.6
    shape = arch(w, h)
    c = np.array([0.0, 102.5])
    near = affinity.translate(shape, 0, -c[1])
    field = dodecagon_field(e, 170)
    stars = [[q + t.mean(axis=0) for q in l] for t in field if len(t) == 12 and near.intersects(Polygon(t)) for l in inner_star(t - t.mean(axis=0), 60, 0.52)]
    lines = [[q + c for q in l] for l in short(lines_of(field, 60, near.buffer(e))) + stars]
    return lattice(lines, shape, 5.5, w=3.8, groove=1.3)[0]


def moon_panel():
    size = disc(88)
    field = short(lines_of(octagon_field(29.0, 100), 67.5, size.buffer(29)))
    base, low = lattice(field, size, 5.0, w=3.2, groove=1.1)
    moon = affinity.rotate(crescent(64, 49, 25, 2.0), -28, origin=(0, 0))
    q = math.radians(90 - 28)
    star = affinity.translate(affinity.rotate(khatam(17), 11, origin=(0, 0)), 24 * math.cos(q), 24 * math.sin(q))
    raised = unary_union([moon, star])
    line = unary_union([rim(moon.buffer(-3.2), 1.2), rim(star.buffer(-3.0, join_style="mitre"), 1.2)])
    clear = up(raised.buffer(2.2), 2.4, 9)
    return (base - clear) + up(raised, 0, 4.4) + up(raised.difference(line), 4.0, 5.4)


def fanous_panel():
    """Flat lantern: loop, crescent, dome, eave, lattice body and foot."""
    body = Polygon([(-34, 18), (34, 18), (44, 91), (-44, 91)])
    half = keel(75, lean=41, tip=16, haunch=0.42, neck=0.5, bulge=8)
    dome = affinity.translate(Polygon(half + [(-x, y) for x, y in half[-2::-1]]), 0, 99)
    foot = Polygon([(-46, 0), (46, 0), (46, 5), (38, 12), (38, 19), (-38, 19), (-38, 12), (-46, 5)])
    eave = Polygon([(-44, 90), (44, 90), (50, 95), (50, 100), (-50, 100), (-50, 95)])
    top = max(y for _, y in dome.exterior.coords)
    ringy = disc(6.6, 0, top + 4.6).difference(disc(3.0, 0, top + 4.6))
    pitch, rise = 17.6, 14.6
    cells = unary_union([almond(pitch, 2 * rise, (i + (j % 2) / 2) * pitch, 18 + j * rise).exterior.buffer(1.5, join_style="mitre", mitre_limit=2) for i in range(-4, 5) for j in range(-1, 8)])
    ribs = []
    for k in (-0.62, -0.22, 0.22, 0.62):
        ribs.append(LineString([(x * k, y) for x, y in dome.exterior.coords if x > 0 and y > 99]).buffer(1.5))
    inside = unary_union([cells.intersection(body), unary_union(ribs).intersection(dome)])
    frame = unary_union([rim(body, 3.6), rim(dome, 3.6), foot, eave])
    small = unary_union([arch(9, 9.5, x, 5.5) for x in (-26, -13, 0, 13, 26)])
    low = tidy(unary_union([inside, frame.difference(small), ringy]), 0.6, 1.4).difference(disc(3.0, 0, top + 4.6))
    low = max(polys(low), key=lambda q: q.area)
    high = unary_union([rim(body, 3.0), rim(dome, 3.0), rim(foot, 1.8), rim(eave, 1.8), ringy]).intersection(low)
    return fuse(slab(low, 0, 2.6) + slab(tidy(high, 0.5, 1.0), 2.2, 3.8))



MODELS = [
    ("01", "fanous-lantern-crescent-finial", fanous),
    ("02", "ogee-lattice-lantern", ogee_lantern),
    ("03", "crescent-moon-lantern", moon_lantern),
    ("04", "twisted-star-lantern", twisted_lantern),
    ("05", "crescent-date-tray", date_tray),
    ("06", "moon-and-star-platter", platter),
    ("07", "iftar-tray-dates-and-glass", iftar_tray),
    ("08", "crescent-lattice-basket", basket),
    ("09", "crescent-centerpiece-five-lights", centerpiece),
    ("10", "eight-arch-crown-tea-light", crown),
    ("11", "minaret-candlestick-led-taper", candlestick),
    ("12", "mihrab-niche-tea-light", niche),
    ("13", "crescent-girih-panel", crescent_panel),
    ("14", "mihrab-arch-panel", arch_panel),
    ("15", "moon-over-stars-panel", moon_panel),
    ("16", "fanous-window-panel", fanous_panel),
]


def main(out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    only, bad = set(sys.argv[2:]), []
    for num, slug, make in MODELS:
        if only and num not in only:
            continue
        mesh = to_mesh(make().simplify(0.03))  # 0.03 mm is far below what a printer can show, and it keeps slicers calm
        mesh.apply_translation([-(mesh.bounds[0][0] + mesh.bounds[1][0]) / 2, -(mesh.bounds[0][1] + mesh.bounds[1][1]) / 2, -mesh.bounds[0][2]])
        f = out / f"{num}-{slug}.stl"
        mesh.export(f)
        m = trimesh.load(f)  # judge the file as saved, not the mesh in memory
        size = m.bounds[1] - m.bounds[0]
        ok = m.is_watertight and m.is_winding_consistent and m.body_count == 1 and max(size) <= 180
        bad += [] if ok else [f.name]
        print("OK " if ok else "BAD", f.name, [round(float(x), 1) for x in size], f"{len(m.faces)} triangles, {m.volume / 1000:.0f} cm3, {f.stat().st_size / 1e6:.1f} MB, bodies {m.body_count}")
    if bad:
        sys.exit("failed: " + ", ".join(bad))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "stl")
