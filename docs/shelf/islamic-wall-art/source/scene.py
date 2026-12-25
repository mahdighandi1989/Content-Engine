"""Tiny vector scene: flat filled shapes only, written once to SVG and once to PDF from the same numbers."""
from html import escape
from itertools import groupby
from shapely.geometry import box
import lettering as L

RATIOS = {'2x3': (1000, 1500, 24, 36), '3x4': (1000, 1333.333, 18, 24), '4x5': (1000, 1250, 16, 20)}

def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [q for q in getattr(g, 'geoms', []) for q in polys(q)]

class Scene:
    def __init__(self, ratio, title=''):
        self.ratio = ratio; self.W, self.H, self.inw, self.inh = RATIOS[ratio]; self.items = []; self.title = title; self.desc = ''
    def poly(self, geoms, fill, tag=''):
        """geoms: shapely polygon(s) in page units, y down"""
        if not isinstance(geoms, (list, tuple)): geoms = [geoms]
        rings = []
        for g in geoms:
            for q in polys(g):
                if q.area < 1e-3: continue
                rings.append([list(q.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in q.interiors])
        if rings: self.items.append(('poly', rings, fill, tag))
    def path(self, ops, fill, tag=''):
        if ops: self.items.append(('path', ops, fill, tag))
    def rect(self, x0, y0, x1, y1, fill, tag=''): self.poly(box(x0, y0, x1, y1), fill, tag)
    # ---- writers
    def svg(self, nd=2, size=None):
        f = lambda v: ('%.*f' % (nd, v)).rstrip('0').rstrip('.') or '0'
        w, h = size or (f'{self.inw}in', f'{self.inh}in')
        out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {f(self.W)} {f(self.H)}">']
        if self.title: out.append(f'<title>{escape(self.title)}</title>')
        if self.desc: out.append(f'<desc>{escape(self.desc)}</desc>')
        seen = {}
        for tag, group in groupby(self.items, key=lambda i: i[3]):            # one named layer per run of shapes
            seen[tag] = seen.get(tag, 0)+1; out.append(f'<g id="{tag}{"-%d" % seen[tag] if seen[tag] > 1 else ""}">')
            for kind, data, fill, _ in group:
                if kind == 'poly': d = ''.join('M'+'L'.join(f(x)+' '+f(y) for x, y in ring)+'Z' for rings in data for ring in rings)
                else: d = L.to_svg_d(data, nd)
                out.append(f'<path fill="{fill}"{" fill-rule=" + chr(34) + "evenodd" + chr(34) if kind == "poly" else ""} d="{d}"/>')
            out.append('</g>')
        out.append('</svg>'); return '\n'.join(out)
    def pdf(self, path, stamp='2026-12-25T00:00:00Z'):
        import cairocffi as cairo
        k = self.inw*72/self.W; s = cairo.PDFSurface(path, self.inw*72, self.inh*72)
        for key, v in ((cairo.PDF_METADATA_TITLE, self.title), (cairo.PDF_METADATA_SUBJECT, self.desc), (cairo.PDF_METADATA_CREATE_DATE, stamp)): s.set_metadata(key, v)
        c = cairo.Context(s); c.scale(k, k)
        for kind, data, fill, _ in self.items:
            r, g, b = (int(fill[i:i+2], 16)/255 for i in (1, 3, 5)); c.set_source_rgb(r, g, b)
            if kind == 'poly':
                c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
                for rings in data:
                    for ring in rings:
                        c.move_to(*ring[0]); [c.line_to(*p) for p in ring[1:]]; c.close_path()
            else:
                c.set_fill_rule(cairo.FILL_RULE_WINDING)
                for op, ps in data:
                    if op == 'moveTo': c.move_to(*ps[0])
                    elif op == 'lineTo': c.line_to(*ps[0])
                    elif op == 'curveTo': c.curve_to(*ps[0], *ps[1], *ps[2])
                    else: c.close_path()
            c.fill()
        s.finish()
