"""The two charts of the client report, as SVG. Every point comes from the deals of the tester reports."""
import calendar, math, time

BLUE, ORANGE, RED = '#257de0', '#f47230', '#ec4647'               # periods: blue and orange; profit and loss: blue and red
INK, SOFT, GRID, AXIS = '#191919', '#666666', '#e7e7e7', '#c2c2c2'
at = lambda y, m=1, d=1: calendar.timegm((y, m, d, 0, 0, 0))


def text(x, y, s, size=10.5, fill=SOFT, anchor='middle', weight=400, words=False):
    if words:                                                      # right-to-left words: start and end change places
        anchor = {'start': 'end', 'end': 'start'}.get(anchor, anchor)
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" direction="{"rtl" if words else "ltr"}">{s}</text>'


def steps(points, X, Y):
    """A balance only changes when a trade closes, so the line moves in steps."""
    d = f'M{X(points[0][0]):.1f},{Y(points[0][1]):.1f}'
    for t, v in points[1:]:
        d += f'H{X(t):.1f}V{Y(v):.1f}'
    return d


def nice(top, count=5):
    raw = top / count
    unit = 10 ** math.floor(math.log10(raw))
    return next(k * unit for k in (1, 2, 2.5, 5, 10) if k * unit >= raw)


def balance(periods, number, words):
    """periods: [(name, start, end, trades)]. Upper part: balance after every closed trade; lower part: distance from its peak."""
    W, H, left, right, top, h1, gap, h2 = 720, 366, 52, 74, 30, 200, 44, 62
    first, last = at(2015), at(2027)
    X = lambda t: left + (t - first) / (last - first) * (W - left - right)
    lines, falls = [], []
    for name, start, end, trades in periods:
        pts, peak, fall = [(start, 10000.0)], 10000.0, [(start, 0.0)]
        for a in sorted(trades, key=lambda a: a['x']):
            pts.append((a['x'], a['balance']))
            peak = max(peak, a['balance'])
            fall.append((a['x'], (a['balance'] / peak - 1) * 100))
        pts.append((end, pts[-1][1]))
        fall.append((end, fall[-1][1]))
        lines.append(pts)
        falls.append(fall)
    high, low = max(v for p in lines for _, v in p), min(v for p in lines for _, v in p)
    step = nice(high)
    lo, hi = math.floor(min(low, 10000) / step) * step, math.ceil(high / step) * step
    Y = lambda v: top + (hi - v) / (hi - lo) * h1
    o = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" font-family="Vazirmatn, sans-serif">']
    v = lo
    while v <= hi + 1e-6:
        o.append(f'<line x1="{left}" x2="{W - right}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{GRID}"/>' + text(left - 6, Y(v) + 3.5, number(v), anchor='end'))
        v += step
    base, y0 = top + h1 + gap, top + h1 + gap + h2
    deepest = min(v for f in falls for _, v in f)
    unit = nice(-deepest, 3)
    floor = -math.ceil(-deepest / unit) * unit
    Z = lambda v: base + v / floor * h2
    v = 0
    while v >= floor - 1e-6:
        o.append(f'<line x1="{left}" x2="{W - right}" y1="{Z(v):.1f}" y2="{Z(v):.1f}" stroke="{AXIS if v == 0 else GRID}"/>' + text(left - 6, Z(v) + 3.5, number(v) + words['percent'], anchor='end'))
        v -= unit
    for y in range(2015, 2027):
        o.append(text(X(at(y, 7)), H - 6, words['digits'](str(y))))
        o.append(f'<line x1="{X(at(y)):.1f}" x2="{X(at(y)):.1f}" y1="{y0}" y2="{y0 + 5}" stroke="{AXIS}"/>')
    o.append(f'<line x1="{left}" x2="{W - right}" y1="{Y(10000):.1f}" y2="{Y(10000):.1f}" stroke="{SOFT}" stroke-width="1.5" stroke-dasharray="6 4"/>')
    o.append(text(W - right + 5, Y(10000) + 3.5, words['begin'], anchor='start', words=True))
    border = X(periods[1][1])
    o.append(f'<line x1="{border:.1f}" x2="{border:.1f}" y1="{top - 14}" y2="{y0}" stroke="{AXIS}"/>')
    for (name, start, end, _), pts, fall, color in zip(periods, lines, falls, (BLUE, ORANGE)):
        o.append(f'<path d="{steps(pts, X, Y)}" fill="none" stroke="{color}" stroke-width="2" stroke-linejoin="round"/>')
        o.append(f'<path d="{steps(fall, X, Z)}V{Z(0):.1f}H{X(start):.1f}Z" fill="{color}" fill-opacity="0.12"/><path d="{steps(fall, X, Z)}" fill="none" stroke="{color}" stroke-width="1.5"/>')
        x, y = X(end), Y(pts[-1][1])
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{color}" stroke="#fff" stroke-width="2"/>')
        near = abs(y - Y(10000)) < 11
        o.append(text(x - 8, y - 9 if y < Y(10000) or near else y + 16, number(pts[-1][1]), 12, INK, 'end', 700))
        middle = (X(start) + X(end)) / 2
        o.append(f'<circle cx="{middle:.1f}" cy="{top - 22}" r="4" fill="{color}"/>' + text(middle, top - 8, name, 11, INK, weight=700, words=True))
    o.append(text(left, base - 12, words['fall'], 10.5, SOFT, 'start', words=True) + '</svg>')
    return ''.join(o)


def years(rows, number, words):
    """rows: [(label, percent)] with None as the border between the two periods. Profit upwards in blue, loss downwards in red."""
    W, H, left, top, plot = 720, 190, 10, 24, 126
    high, low = max(max(v for r in rows if r for v in r[1:]), 0), min(min(v for r in rows if r for v in r[1:]), 0)
    Y = lambda v: top + (high - v) / (high - low) * plot
    slot = (W - 2 * left) / (len(rows) - 0.4)
    o, x = [f'<svg viewBox="0 0 {W} {H}" width="100%" role="img" font-family="Vazirmatn, sans-serif">'], left
    for r in rows:
        if r is None:
            o.append(f'<line x1="{x + slot * 0.3:.1f}" x2="{x + slot * 0.3:.1f}" y1="{top - 12}" y2="{H - 8}" stroke="{AXIS}"/>')
            x += slot * 0.6
            continue
        label, v = r
        c, w, y, z = x + slot / 2, 24, Y(max(v, 0)), Y(min(v, 0))
        q = min(4, z - y)
        if v >= 0:
            shape = f'M{c - w / 2:.1f},{z:.1f}V{y + q:.1f}q0,-{q:.1f} {q:.1f},-{q:.1f}h{w - 2 * q:.1f}q{q:.1f},0 {q:.1f},{q:.1f}V{z:.1f}Z'
        else:
            shape = f'M{c - w / 2:.1f},{y:.1f}V{z - q:.1f}q0,{q:.1f} {q:.1f},{q:.1f}h{w - 2 * q:.1f}q{q:.1f},0 {q:.1f},-{q:.1f}V{y:.1f}Z'
        o.append(f'<path d="{shape}" fill="{BLUE if v >= 0 else RED}"/>')
        o.append(text(c, y - 6 if v >= 0 else z + 14, number(v, 1, True) + words['percent'], 11, INK, weight=700))
        o.append(text(c, H - 6, label, 10.5))
        x += slot
    o.append(f'<line x1="{left}" x2="{W - left}" y1="{Y(0):.1f}" y2="{Y(0):.1f}" stroke="{AXIS}"/></svg>')
    return ''.join(o)
