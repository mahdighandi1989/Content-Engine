# -*- coding: utf-8 -*-
"""Write the HTML of the tile guide (PDF), the contents sheet and the bundle cover (JPG). print.js turns them into files.

Run:  python3 sheets.py <pictures folder with the cell-*.jpg and bundle-cover.jpg renders> <font packages folder> <build folder>
"""
import json
import sys
from pathlib import Path

from girih import EDGE, GIRIH, hankin, polygon, polys, relief
from listings import MODELS, SPECS, SWAP, clock, size
from shapely.geometry import Polygon

HERE = Path(__file__).resolve().parent
PICS, FONTS, OUT = (Path(p).resolve() for p in sys.argv[1:4])
COLOUR = {"decagon": "#20364f", "pentagon": "#d39a33", "hexagon": "#1d6b72", "bowtie": "#b0492f", "rhombus": "#7f9a7c"}
NAME = {"decagon": ("Decagon", "Tabl", "01"), "pentagon": ("Pentagon", "Pange", "02"), "hexagon": ("Hexagon", "Shesh Band", "03"), "bowtie": ("Bow tie", "Sormeh Dan", "04"), "rhombus": ("Rhombus", "Torange", "05")}
SHORT = {"01": "Decagon tile", "02": "Pentagon tile", "03": "Hexagon tile", "04": "Bow tie tile", "05": "Rhombus tile", "06": "Girih lattice panel", "07": "Eight-point star panel", "08": "Six-point star hex panel",
         "09": "Twelve-fold medallion", "10": "Ten-fold medallion", "11": "Star coaster", "12": "Star ornament", "13": "LED tea light lantern"}
FACE = "".join(f"@font-face{{font-family:{n};font-weight:{w};src:url('{(FONTS / p).as_uri()}')}}" for n, w, p in (
    ("Marcellus", 400, "marcellus/files/marcellus-latin-400-normal.woff2"), ("Figtree", 400, "figtree/files/figtree-latin-400-normal.woff2"), ("Figtree", 600, "figtree/files/figtree-latin-600-normal.woff2")))


def path(q):
    return "".join("M" + "L".join(f"{x:.2f} {-y:.2f}" for x, y in r.coords[:-1]) + "Z" for r in (q.exterior, *q.interiors))


def defs():
    out = ""
    for k in GIRIH:
        p = polygon(GIRIH[k], EDGE)
        body = Polygon(p).buffer(-0.1, join_style="mitre")
        band = relief(hankin(p, 54), 5.0, 1.6).intersection(body)
        out += f'<g id="{k}"><path d="{path(body)}" fill="{COLOUR[k]}"/><path d="{"".join(path(q) for q in polys(band))}" fill="#efe5cf"/></g>'
    return f'<svg width="0" height="0" style="position:absolute"><defs>{out}</defs></svg>'


def tile_svg(k, scale=0.62):
    x0, y0, x1, y1 = Polygon(polygon(GIRIH[k], EDGE)).bounds
    w, h = x1 - x0 + 2, y1 - y0 + 2
    return f'<svg viewBox="{x0 - 1:.1f} {-y1 - 1:.1f} {w:.1f} {h:.1f}" style="width:{w * scale:.1f}mm;height:{h * scale:.1f}mm"><use href="#{k}"/></svg>'


def layout_svg(l, r, mm):
    use = "".join(f'<use href="#{t["kind"]}" transform="translate({t["x"]} {-t["y"]}) rotate({-t["rot"]})"/>' for t in l["tiles"])
    return f'<svg viewBox="{-r} {-r} {2 * r} {2 * r}" style="width:{mm}mm;height:{mm}mm">{use}</svg>'


def guide():
    lay = {l["name"]: l for l in json.loads((HERE / "layouts.json").read_text())}
    rows = "".join(f'<tr><td class="pic">{tile_svg(k, 0.34)}</td><td><b>{NAME[k][0]}</b><br><i>{NAME[k][1]}</i></td><td>{size(SPECS[NAME[k][2]])}</td><td>{SPECS[NAME[k][2]]["pla_g"]:g} g</td><td>{clock(SPECS[NAME[k][2]]["minutes"])}</td></tr>' for k in GIRIH)
    swaps = "".join(f'<tr><td>{n}</td><td>{SHORT[n]}</td><td>{"Z = " + SWAP[n] + " mm" if n in SWAP else "one colour"}</td></tr>' for n in SHORT)

    def pattern(name, title, text, r, mm):
        c = lay[name]["count"]
        g = sum(SPECS[NAME[k][2]]["pla_g"] * n for k, n in c.items())
        t = sum(SPECS[NAME[k][2]]["minutes"] * n for k, n in c.items())
        parts = "".join(f'<li><span style="background:{COLOUR[k]}"></span>{c[k]} x {NAME[k][0].lower()}</li>' for k in GIRIH if k in c)
        return f'<section class="pat">{layout_svg(lay[name], r, mm)}<div><h2>{title}</h2><p>{text}</p><ul>{parts}</ul><p class="sum">{sum(c.values())} pieces · about {g:.0f} g of PLA · about {t / 60:.0f} h of printing</p></div></section>'

    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>Girih tile guide</title><style>{FACE}
@page{{size:A4;margin:0}} *{{box-sizing:border-box}} body{{margin:0;font:10.5pt/1.5 Figtree;color:#20364f;-webkit-print-color-adjust:exact}}
.page{{width:210mm;height:297mm;padding:17mm 18mm;page-break-after:always;overflow:hidden;background:#fbf8f1}} .page:last-child{{page-break-after:auto}}
h1{{font:400 27pt/1.15 Marcellus;margin:0 0 3mm}} h2{{font:400 15pt/1.2 Marcellus;margin:0 0 1.5mm}} p{{margin:0 0 2.5mm}} i{{color:#6a7686}}
table{{border-collapse:collapse;width:100%}} td,th{{text-align:left;padding:1.3mm 3mm 1.3mm 0;border-bottom:.25mm solid #ddd3bf;vertical-align:middle}} th{{font-weight:600}} .pic{{width:42mm;height:23mm}} .pic svg{{display:block}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:7mm}} .small td{{padding:.75mm 3mm .75mm 0;font-size:9.3pt}}
.pat{{display:grid;grid-template-columns:auto 1fr;gap:9mm;align-items:center;margin-top:5mm}} ul{{list-style:none;padding:0;margin:0 0 2mm}} li{{display:flex;align-items:center;gap:2.5mm}} li span{{width:4mm;height:4mm;border-radius:1mm}} .sum{{font-weight:600}}
</style>{defs()}
<div class="page"><h1>Girih tile guide</h1><p>All five tiles share one 30 mm edge. The straps cross every edge at its middle, at the same angle, so any two tiles fit along any edge.</p>
<table><tr><th></th><th>Tile</th><th>Size</th><th>PLA</th><th>Time</th></tr>{rows}</table>
<div class="two"><div><h2>Printing</h2><p>0.4 mm nozzle, 0.2 mm layers, 3 walls, 20 % infill, flat side down, no supports. Grams and times are PrusaSlicer 2.7.2 estimates at its default speeds.</p>
<h2>Fit</h2><p>Each tile is 0.1 mm smaller on every side, which leaves a 0.2 mm gap between neighbours. Print two tiles first. If they are too tight, use your slicer's horizontal expansion with a small negative value.</p>
<h2>Magnets</h2><p>The recess underneath is 6.2 mm wide and 2.2 mm deep, for one 6 x 2 mm disc magnet and a drop of glue. It holds the tile to a steel surface, not to the next tile.</p></div>
<div><h2>Two colours</h2><p>Pause and change filament at this height:</p><table class="small">{swaps}</table></div></div></div>
<div class="page"><h1>Three patterns</h1>
{pattern("decagon rosette", "Rosette", "A decagon with a ring of ten pentagons, about 176 x 185 mm. A good first project.", 98, 62)}
{pattern("decagons and bow ties", "Endless field", "Decagons edge to edge, with a bow tie in every gap. The piece shown is about 391 x 356 mm. To go on, add one bow tie for each decagon.", 200, 82)}
{pattern("five-tile star", "Five-tile star", "All five tiles in one five-fold star, about 351 x 334 mm. Start at the centre and work outwards ring by ring.", 182, 84)}
</div></html>"""


def contents():
    cards = "".join(f'<figure><img src="{(PICS / f"cell-{n}.jpg").as_uri()}"><figcaption><b>{SHORT[n]}</b>{size(SPECS[n])}</figcaption></figure>' for n in SHORT)
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>Contents</title><style>{FACE}*{{box-sizing:border-box}} body{{margin:0;width:1200px;height:900px;background:#fbf8f1;color:#20364f;font:15px/1.35 Figtree;padding:26px;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(3,1fr);gap:16px}}
figure{{margin:0;display:flex;flex-direction:column}} img{{width:100%;height:218px;object-fit:cover;border-radius:10px}} figcaption{{padding:7px 2px 0;font-size:14px;color:#5b6878}} figcaption b{{display:block;color:#20364f;font-size:15.5px;font-weight:600}}
.t{{grid-column:span 2;background:#20364f;color:#efe5cf;border-radius:10px;padding:26px 30px;display:flex;flex-direction:column;justify-content:center}} .t h1{{font:400 38px/1.12 Marcellus;margin:0 0 12px}} .t p{{margin:0 0 4px;font-size:17px}}</style>
{cards}<div class="t"><h1>Thirteen STL files</h1><p>No supports needed</p><p>Fits a 180 x 180 mm bed</p><p>Tile layout guide included</p></div></html>"""


def cover():
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>Cover</title><style>{FACE}body{{margin:0;width:1200px;height:600px;background:url('{(PICS / "bundle-cover.jpg").as_uri()}') center/cover;position:relative;color:#20364f}}
div{{position:absolute;left:236px;width:470px;bottom:24px;text-align:center}} h1{{font:400 34px/1.1 Marcellus;margin:0 0 5px}} p{{font:600 17px/1.2 Figtree;margin:0}}</style><div><h1>Girih &amp; Star Patterns</h1><p>13 STL files · no supports</p></div></html>"""


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, html in (("guide", guide()), ("contents", contents()), ("cover", cover())):
        (OUT / f"{name}.html").write_text(html, encoding="utf-8")
        print("written", name)
