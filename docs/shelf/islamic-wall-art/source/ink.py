"""Outlines -> polygons, used only by the checks (touching letters, lines that collide, ink near the edge)."""
from shapely.geometry import Polygon
from shapely.ops import unary_union

def flatten(ops, steps=8):
    rings = []; cur = []
    for op, ps in ops:
        if op == 'moveTo': cur = [ps[0]]
        elif op == 'lineTo': cur.append(ps[0])
        elif op == 'curveTo':
            a = cur[-1]; b, c, d = ps
            for i in range(1, steps+1):
                t = i/steps; u = 1-t
                cur.append((u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0], u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]))
        else:
            if len(cur) > 2: rings.append(cur)
            cur = []
    return rings

def solid(ops):
    """nonzero fill, holes ignored (good enough for clearances)"""
    out = [Polygon(r) for r in flatten(ops)]
    return unary_union([p if p.is_valid else p.buffer(0) for p in out if p.area > 1e-6])
