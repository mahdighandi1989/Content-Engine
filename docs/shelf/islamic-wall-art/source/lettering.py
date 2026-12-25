"""Shape text with HarfBuzz and return pure outlines (no fonts travel with the artwork)."""
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.pens.qu2cuPen import Qu2CuPen

_cache = {}

def load(path):
    if path not in _cache:
        blob = hb.Blob.from_file_path(path)
        _cache[path] = (hb.Font(hb.Face(blob)), TTFont(path))
    return _cache[path]

class Outline:
    """list of (op, pts) with y pointing DOWN, units = font units scaled to size"""
    def __init__(self, ops, adv, glyphs):
        self.ops, self.adv, self.glyphs = ops, adv, glyphs
    def bounds(self):
        xs = [p[0] for _, ps in self.ops for p in ps]; ys = [p[1] for _, ps in self.ops for p in ps]
        return min(xs), min(ys), max(xs), max(ys)
    def transformed(self, sx=1, sy=1, dx=0, dy=0):
        return Outline([(o, [(x*sx+dx, y*sy+dy) for x, y in ps]) for o, ps in self.ops], self.adv*sx, self.glyphs)

def shape(text, font, size, direction=None, script=None, lang=None, features=None, tracking=0.0, nudge=None):
    hbf, tt = load(font)
    upem = hbf.face.upem
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    if direction: buf.direction = direction
    if script: buf.script = script
    if lang: buf.language = lang
    hb.shape(hbf, buf, features or {})
    order = tt.getGlyphOrder(); gs = tt.getGlyphSet()
    k = size/upem; x = 0.0; ops = []; names = []
    for i, p in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[i.codepoint]; names.append((name, i.cluster))
        if i.codepoint == 0: raise ValueError(f'.notdef in {text!r} with {font} at cluster {i.cluster}')
        rec = DecomposingRecordingPen(gs); gs[name].draw(rec)
        if any(op == 'qCurveTo' for op, _ in rec.value):      # TrueType quadratics -> cubics
            cub = RecordingPen(); rec.replay(Qu2CuPen(cub, 0.2, all_cubic=True)); rec = cub
        ox, oy = x + p.x_offset, p.y_offset
        if nudge and name in nudge: ox += nudge[name][0]; oy += nudge[name][1]      # position only, never the text
        for op, args in rec.value:
            pts = [((a[0]+ox)*k, -(a[1]+oy)*k) for a in args] if args else []
            ops.append((op, pts))
        x += p.x_advance + (tracking*upem)
    return Outline(ops, x*k, names)

def to_svg_d(ops, nd=2):
    f = lambda v: ('%.*f' % (nd, v)).rstrip('0').rstrip('.') if '.' in '%.*f' % (nd, v) else '%.*f' % (nd, v)
    out = []
    for op, ps in ops:
        if op == 'moveTo': out.append('M'+f(ps[0][0])+' '+f(ps[0][1]))
        elif op == 'lineTo': out.append('L'+f(ps[0][0])+' '+f(ps[0][1]))
        elif op == 'curveTo': out.append('C'+' '.join(f(a)+' '+f(b) for a, b in ps))
        elif op in ('closePath', 'endPath'): out.append('Z')
        else: raise ValueError(op)
    return ''.join(out)
