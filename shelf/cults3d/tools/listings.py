# -*- coding: utf-8 -*-
"""Write 01-bundle-listing.md and 02-single-listings.md from the texts below and stl/specs.json.

Run:  python3 listings.py        (after measure.py; sizes, grams and times come from the measured files)
Stops without writing if a listing breaks a rule in check().
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SPECS = {k[:2]: {**v, "file": k} for k, v in json.loads((HERE / "stl" / "specs.json").read_text(encoding="utf-8")).items()}

BUNDLE_PRICE, COMMERCIAL_PRICE = 24, 49
PLAIN = ["girih", "islamic art", "islamic pattern", "islamic geometry", "geometric pattern", "arabesque", "persian"]
TILE = PLAIN + ["tile", "modular", "tessellation", "magnet", "star pattern", "wall art", "no supports"]
OPEN = PLAIN + ["mashrabiya", "moroccan", "lattice", "wall decor", "wall art", "no supports", "home decor"]
SWAP = {**{f"0{i}": "3.2" for i in range(1, 6)}, **{n: "2.4" for n in ("06", "07", "08", "09", "10", "12")}, "11": "3.0"}

# number: (title, price, category, pictures, opening text, facts, tags)
MODELS = {
    "01": ("Girih Decagon Tile (Tabl) – Ten-Point Star, Modular Islamic Tile with Magnet Recess", 2, "Home", ["01-decagon", "tiles-rosette", "tiles-star", "tiles-field"],
           "The decagon carries the large ten-point star at the heart of a girih pattern. In Persian it is called Tabl. Print it in one colour, or change filament once so the strapwork stands out.",
           ["Every edge is 30 mm, the same as the other four girih tiles, and the straps cross each edge at the same point and angle. Any two tiles match along any edge.",
            "Two easy patterns: one decagon with ten pentagons makes a round rosette; decagons with one bow tie each make a field you can extend as far as you like.",
            "A round recess underneath takes one 6 x 2 mm disc magnet."], TILE + ["decagon"]),
    "02": ("Girih Pentagon Tile (Pange) – Five-Point Star, Modular Islamic Tile with Magnet Recess", 2, "Home", ["02-pentagon", "tiles-rosette", "tiles-star"],
           "A small tile with a five-point star. In Persian it is called Pange. Ten of them close a full ring around one girih decagon, and the straps run on from tile to tile without a break.",
           ["Every edge is 30 mm, the same as the other four girih tiles, so any two tiles match along any edge.",
            "For the ring you need ten pentagons, about 42 g of PLA, plus one decagon (sold separately, or in the bundle).",
            "A round recess underneath takes one 6 x 2 mm disc magnet."], TILE + ["pentagon"]),
    "03": ("Girih Hexagon Tile (Shesh Band) – Modular Islamic Geometric Tile with Magnet Recess", 2, "Home", ["03-hexagon", "tiles-star"],
           "The long hexagon is the tile that makes a girih pattern flow: its straps bend twice and lead the eye from star to star. In Persian it is called Shesh Band.",
           ["Every edge is 30 mm, the same as the other four girih tiles, so any two tiles match along any edge.",
            "Use it to build outer rings and to join rosettes. The five-tile star in the pictures uses fifteen of them.",
            "A round recess underneath takes one 6 x 2 mm disc magnet."], TILE + ["hexagon"]),
    "04": ("Girih Bow Tie Tile (Sormeh Dan) – Modular Islamic Geometric Tile with Magnet Recess", 2, "Home", ["04-bowtie", "tiles-field", "tiles-star"],
           "The bow tie fills the gap that four decagons leave between them. In Persian it is called Sormeh Dan. With decagons alone it already makes an endless field of ten-point stars.",
           ["Every edge is 30 mm, the same as the other four girih tiles, so any two tiles match along any edge.",
            "For an endless field print one bow tie for each decagon.",
            "A round recess underneath takes one 6 x 2 mm disc magnet."], TILE + ["bow tie tile"]),
    "05": ("Girih Rhombus Tile (Torange) – Small Modular Islamic Tile with Magnet Recess", 2, "Home", ["05-rhombus", "tiles-star"],
           "The smallest of the five girih tiles, called Torange in Persian. It turns the corner between pentagons and hexagons, and it is the quickest piece for trying out your colours.",
           ["Every edge is 30 mm, the same as the other four girih tiles, so any two tiles match along any edge.",
            "The five-tile star in the pictures uses ten of them, in pairs around the pentagon ring.",
            "A round recess underneath takes one 6 x 2 mm disc magnet."], TILE + ["rhombus"]),
    "06": ("Girih Lattice Screen Panel – Ten-Point Stars, Islamic Mashrabiya Style, No Supports", 4.5, "Home", ["06-panel", "06-close"],
           "An open lattice of ten-point stars and bow ties, drawn from the girih tiles and set in a slim frame. Lean it in a window, back it with coloured paper or put a light behind it.",
           ["The panel is cut on the mirror lines of the pattern, so panels placed side by side carry the same pattern on.",
            "Straps are 3.6 mm wide with a raised double line, and the frame is 4.5 mm wide."], OPEN + ["screen panel"]),
    "07": ("Eight-Point Star Screen Panel (Khatam) – Modular Islamic Lattice, No Supports", 4.5, "Home", ["07-panel", "07-close", "07-wall"],
           "Rows of eight-point stars, the khatam, linked by a dense lattice in a square frame. One panel works as wall art; several make a larger screen.",
           ["Each panel holds exactly three by three repeats of 50 mm, so the pattern lines up from panel to panel. Six panels make a 450 x 300 mm screen.",
            "Straps are 4.6 mm wide with a raised double line, and the frame is 5 mm wide."], OPEN + ["screen panel", "khatam"]),
    "08": ("Six-Point Star Hex Panel – Modular Islamic Lattice Wall Art, No Supports", 4.5, "Home", ["08-panel", "08-cluster"],
           "Six-point stars and small hexagons in a hexagonal frame. Hang one on its own, or build a honeycomb on the wall in two or three colours.",
           ["The pattern lines up on all six sides. Seven panels make a cluster of about 400 x 416 mm.",
            "Straps are 4.6 mm wide with a raised double line, and the frame is 5 mm wide."], OPEN + ["hexagon", "honeycomb"]),
    "09": ("Twelve-Fold Star Medallion – Islamic Geometric Wall Art Rosette, No Supports", 5, "Home", ["09-medallion", "09-close"],
           "A round medallion with a twelve-point star in the middle, twelve petals around it and a ring of six-point stars outside. Mount it a few millimetres off the wall and the lattice throws a second pattern as shadow.",
           ["Straps are 4.6 mm wide with a raised double line, and the ring is 5.5 mm wide.",
            "The open lattice gives you many places for a small nail or a strip of removable tape behind the ring."], OPEN + ["rosette", "medallion"]),
    "10": ("Ten-Fold Girih Medallion – Islamic Star Rosette Wall Art, No Supports", 5, "Home", ["10-medallion", "10-close"],
           "One decagon ringed by ten pentagons, turned into an open lattice. There is no round frame: the outline follows the tiles, so the piece itself reads as a star.",
           ["Straps are 4.6 mm wide with a raised double line.",
            "Ten petals and a small ten-point star fill the centre, so it looks finished from any distance."], OPEN + ["rosette", "medallion"]),
    "11": ("Eight-Point Star Coaster – Islamic Geometric Drink Coaster, Two-Colour Ready", 2, "Home", ["11-coaster"],
           "A solid round coaster with an eight-point star in raised strapwork. One filament change gives a crisp two-colour star; print four with the colours swapped for a matching set.",
           ["The rim and the star are the same height, so a glass stands level.",
            "PLA softens at around 55 to 60 °C. For hot mugs print it in PETG."], PLAIN + ["coaster", "drink coaster", "star pattern", "kitchen", "home decor", "gift", "no supports"]),
    "12": ("Ten-Point Star Ornament – Ramadan & Eid Hanging Decoration, Flat Print", 1.5, "Home", ["12-ornament"],
           "A light ten-point star with a second star inside and a loop on top. It prints flat in one go, so a plate full of them makes a garland, gift tags or window decorations for Ramadan and Eid.",
           ["The loop has a 4.4 mm hole for ribbon or string.",
            "Scale it to 60 % for gift tags; the loop hole is then 2.6 mm."], PLAIN + ["ramadan", "eid", "ornament", "hanging decoration", "gift tag", "star", "no supports"]),
    "13": ("Star Lattice Lantern for LED Tea Light – Ramadan Table Decor, No Supports", 4.5, "Home", ["13-lantern-night", "13-lantern-day"],
           "A six-sided lantern with a lattice of tall six-point stars on every wall. Drop in an LED tea light and the openings throw rays of light across the table.",
           ["Every strap is steeper than 45 degrees and the openings end in points, so it prints standing up in one piece without supports.",
            "The ring on the floor holds an LED tea light up to 39 mm wide.",
            "For LED lights only. Never use a real flame: printed plastic softens and can burn."], PLAIN + ["lantern", "tea light", "ramadan", "eid", "mashrabiya", "lamp", "table decor", "no supports"]),
}

BUNDLE_TITLE = "Girih & Islamic Star Patterns – 13 STL Bundle: Tiles, Panels, Medallions, Lantern"
BUNDLE_TAGS = PLAIN + ["mashrabiya", "moroccan", "tile", "tessellation", "star pattern", "wall art", "wall decor", "lattice", "lantern", "coaster", "ramadan", "stl bundle", "no supports"]
BUNDLE_PICS = ["bundle-cover", "bundle-contents", "tiles-star", "13-lantern-night", "09-medallion", "07-wall", "10-medallion", "08-cluster", "06-close", "11-coaster", "tiles-field"]
MADE = {many: f"""HOW {'THESE MODELS WERE' if many else 'IT WAS'} MADE
Parametric design in code: a Python program computes the geometry and writes the STL file{'s' if many else ''}. The program was written with an AI assistant. No image generator or text-to-3D tool was used. The pictures are renders of the actual STL file{'s' if many else ''}, not photos of {'prints' if many else 'a print'}.""" for many in (True, False)}
RISK = """## ریسک فیلتر «No AI»: پیش از انتشار بخوان

1. فیلتر «No AI» در کل Cults **پیش‌فرض روشن** است. آگهی با تیک «Made with AI» در جستجو و صفحه‌های دیگر سایت دیده نمی‌شود، مگر بازدیدکننده خودش فیلتر را خاموش کند ([صفحهٔ رسمی](https://cults3d.com/en/pages/filtering-ai-generated-designs)).
2. متن Cults روشن نکرده که کد پارامتریک نوشته‌شده با کمک AI هم این تیک را لازم دارد یا نه. تیک زدن پیشنهاد محتاطانهٔ این پک است: اگر لازم باشد و نزنی، ممکن است طرح حذف یا حساب معلق شود.
3. پس با تیک، روی جستجوی داخلی Cults حساب نکن؛ خریدار باید از لینک بیرونی بیاید. پیش از انتشار [سؤال آماده](./04-ai-flag.md) را برای پشتیبانی بفرست. اگر بگویند تیک لازم نیست، این ریسک برداشته می‌شود.
"""


def clock(minutes):
    h, m = divmod(minutes, 60)
    return f"{h} h {m:02d} min" if h else f"{m} min"


def size(s):
    x, y, z = s["size_mm"]
    return f"{x:g} x {y:g} x {z:g} mm"


def single(n):
    title, price, cat, pics, text, facts, tags = MODELS[n]
    s = SPECS[n]
    swap = f"\n- Two colours: change filament at Z = {SWAP[n]} mm" if n in SWAP else ""
    return f"""{text}

{chr(10).join('- ' + f for f in facts)}

PRINT
- Size: {size(s)}
- 0.4 mm nozzle, 0.2 mm layers, 3 walls, 20 % infill, flat side down, no supports{swap}
- PrusaSlicer estimate: {s['pla_g']:g} g of PLA, {clock(s['minutes'])} at its default speeds, less on a fast printer

FILE
- 1 STL in millimetres, one closed body

Part of the "Girih & Islamic Star Patterns" bundle with 13 models: see my profile.
Personal use. If you want to sell prints, choose the bundle with the commercial licence.

{MADE[False]}"""


def bundle(commercial):
    names = {"01": "Decagon tile (Tabl)", "02": "Pentagon tile (Pange)", "03": "Hexagon tile (Shesh Band)", "04": "Bow tie tile (Sormeh Dan)", "05": "Rhombus tile (Torange)", "06": "Girih lattice screen panel",
             "07": "Eight-point star screen panel", "08": "Six-point star hex panel", "09": "Twelve-fold star medallion", "10": "Ten-fold girih medallion", "11": "Eight-point star coaster", "12": "Ten-point star ornament", "13": "Lantern for an LED tea light"}
    rows = "\n".join(f"{int(n)}. {names[n]}: {size(SPECS[n])}" for n in names)
    grams = sum(s["pla_g"] for s in SPECS.values())
    licence = ("COMMERCIAL LICENCE\nThis version is under CULTS CU: you may sell the prints you make, in any quantity, with credit to the designer. The STL files themselves may not be shared, resold or given away."
               if commercial else "LICENCE\nPersonal use (CULTS PU). If you want to sell prints, choose the version of this bundle with the commercial licence.")
    return f"""A girih construction set with 13 printable models. Girih is the star and strap pattern of Persian and Islamic architecture. Five tiles share one edge length and one strap angle, so any two of them join and the line runs on, and a PDF layout guide tells you how many of each to print. Three screen panels, two wall medallions, a coaster, a hanging star and a lantern complete the set.

THE FIVE GIRIH TILES
Decagon, pentagon, hexagon, bow tie and rhombus all have 30 mm edges, and the straps cross every edge at its middle, at the same angle. The guide shows three patterns with piece counts: an 11-piece rosette, a field you can extend in every direction, and a 46-piece star.

THE THREE SCREEN PANELS
Each panel carries its pattern on into the next copy of itself, so a few prints make a larger screen.

WHAT IS INSIDE
{rows}

PRINTING
- No supports for any of the 13 models, checked in PrusaSlicer 2.7.2 at 0.2 mm layers
- Everything fits a 180 x 180 mm bed
- One of each takes about {round(grams, -1):.0f} g of PLA
- Two-colour look with one filament change on 12 of the 13 models; the guide gives the height for each
- The tiles have a recess for 6 x 2 mm disc magnets

FILES
13 STL files in millimetres, each one a single closed body, plus the layout guide as PDF.

{licence}

The lantern is for LED lights only.

{MADE[True]}"""


def check(name, title, text, tags):
    bad = []
    if len(title) > 100:
        bad.append(f"title has {len(title)} characters")
    if len(text) < 300:
        bad.append(f"text has only {len(text)} characters")
    if not 10 <= len(tags) <= 20 or len(set(tags)) != len(tags):
        bad.append(f"{len(tags)} tags, {len(set(tags))} different")
    if re.search(r"\b(authentic|guarantee\w*|best|perfect\w*|test(ed)? print\w*|handmade|historic\w*)\b", text + title, re.I):
        bad.append("claims something we cannot show")
    return [f"{name}: {b}" for b in bad]


def block(title, text, tags, price, cat, licence, pics):
    return f"""**Title**
```text
{title}
```
**Description**
```text
{text}
```
**Tags**
```text
{', '.join(tags)}
```
Price: **${price:.2f}** · Category: **{cat}** · Licence: **{licence}** · "Made with AI": **yes, as a precaution** ([why](./04-ai-flag.md))

Pictures, in this order: {', '.join(f'[`{p}`](./images/{p}.jpg)' for p in pics)}
"""


def main():
    bad = [b for n, s in SPECS.items() if not s["ok"] for b in [f"{n}: the measured file is not clean"]]
    for n, (title, _p, _c, pics, _t, _f, tags) in MODELS.items():
        bad += check(n, title, single(n), tags)
        bad += [f"{n}: picture {p} is missing" for p in pics if not (HERE / "images" / f"{p}.jpg").exists()]
    for commercial in (False, True):
        bad += check("bundle", BUNDLE_TITLE + (" (Commercial)" if commercial else ""), bundle(commercial), BUNDLE_TAGS)
    bad += [f"bundle: picture {p} is missing" for p in BUNDLE_PICS if not (HERE / "images" / f"{p}.jpg").exists()]
    total = sum(m[1] for m in MODELS.values())
    if bad and "--draft" not in sys.argv:
        sys.exit("\n".join(bad))
    print("\n".join(bad) or "all listings pass")

    (HERE / "01-bundle-listing.md").write_text(f"""# Bundle listing: 13 STL files

این فایل خودکار از `tools/listings.py` ساخته شده و عددهایش از فایل‌های واقعی اندازه‌گیری شده است. متن انگلیسی را همان‌طور که هست کپی کن.

{RISK}
## Files to upload

The 13 files in [`stl/`](./stl/) one by one (Cults shows single STL files in its 3D viewer), then [`guide/girih-tile-guide.zip`](./guide/girih-tile-guide.zip) (the layout guide as PDF).

## Version 1: personal use, ${BUNDLE_PRICE}

{block(BUNDLE_TITLE, bundle(False), BUNDLE_TAGS, BUNDLE_PRICE, "Home", "CULTS PU (Private Use)", BUNDLE_PICS)}
Bought one by one the 13 models cost ${total:.2f}, so the bundle saves {round(100 * (1 - BUNDLE_PRICE / total))} %.

## Version 2: commercial licence, ${COMMERCIAL_PRICE}

{block(BUNDLE_TITLE + " (Commercial)", bundle(True), BUNDLE_TAGS, COMMERCIAL_PRICE, "Home", "CULTS CU (Commercial Use)", BUNDLE_PICS)}""", encoding="utf-8")

    parts = [f"## {n} · {SPECS[n]['file']}\n\n" + block(t, single(n), tags, p, c, "CULTS PU (Private Use)", pics) for n, (t, p, c, pics, _x, _f, tags) in MODELS.items()]
    (HERE / "02-single-listings.md").write_text(f"""# 13 single listings

این فایل خودکار از `tools/listings.py` ساخته شده و عددهایش از فایل‌های واقعی اندازه‌گیری شده است. متن انگلیسی را همان‌طور که هست کپی کن.

{RISK}
Sum of the single prices: ${total:.2f}. Bundle price: ${BUNDLE_PRICE}.

""" + "\n---\n\n".join(parts), encoding="utf-8")
    print("written; singles add up to", total)


if __name__ == "__main__":
    main()
