"""Named girih patterns -> coloured faces + interlaced straps, flat or wrapped onto a dome."""
import math, functools
from shapely.geometry import LineString, box
import girih as G

#            tiling        contact angle  depth  period x,y (edge length = 1)
S2, S3 = math.sqrt(2), math.sqrt(3)
D10 = 2*G.inradius(10); D12 = 2*G.inradius(12)+1
PATTERNS = {
 'khatam8':  ('4.8.8', 67.5, 2, (1+S2, 1+S2)),
 'star8':    ('4.8.8', 67.5, 1, (1+S2, 1+S2)),
 'square8':  ('4.8.8', 45, 1, (1+S2, 1+S2)),
 'dah10':    ('10.bowtie', 72, 2, (2*D10*math.cos(math.radians(36)), 2*D10*math.sin(math.radians(36)))),
 'dah10m':   ('10.bowtie', 54, 2, (2*D10*math.cos(math.radians(36)), 2*D10*math.sin(math.radians(36)))),
 'davaz12':  ('4.6.12', 75, 2, (D12, D12*S3)),
}

class Pattern:
    """one pattern over a window (x0,y0,x1,y1) in edge units"""
    def __init__(self, name, window, w=0.13, gap=0.035):
        self.name = name; kind, th, depth, self.period = PATTERNS[name]
        pad = 3.2 if '12' in kind else 2.6
        reg = (window[0]-pad, window[1]-pad, window[2]+pad, window[3]+pad)
        paths = []
        for p in G.tiling(kind, reg):
            paths += G.pic(p, math.radians(th), depth if len(p) >= 8 else 1)
        wv = G.Weave(paths, None)
        if wv.conflicts: raise ValueError('weave conflict')
        self.win = box(*window); self.faces = []
        for f in wv.faces():
            if not f.intersects(self.win) or f.area > 40: continue
            n = len(G.simplify_path(list(f.exterior.coords)+[f.exterior.coords[1]]))-2
            self.faces.append((f, (round(f.area, 2), n)))
        self.straps = []; self.shadow = []
        for s in wv.strands():
            ln = LineString(s[0])
            if not ln.intersects(self.win): continue
            self.straps.append(G.strap(s, w, gap))
            self.shadow.append(LineString(G.simplify_path(s[0])).buffer(w/2+gap, cap_style=2, join_style=2, mitre_limit=6))

@functools.lru_cache(maxsize=None)
def get(name, window, w, gap):
    return Pattern(name, window, w, gap)
