#!/usr/bin/env python3
"""اندازه‌گیری ریلزها از روی خود فایل‌ها: شش ریلز قبلی پک و دو ریلز تازه.

    python3 verify/measure.py          جدول را چاپ می‌کند و در verify/measures.csv می‌نویسد؛ کمتر از یک دقیقه
"""
import csv, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
OLD = HERE.parents[1] / "samples/3-ai-reel"
SETS = [(f"قبلی: {n}", OLD / d, "{}", None) for n, d in (("فارسی، جعبهٔ میوه", "fa"), ("فارسی، فانوس", "fa-product"), ("عربی، جعبهٔ میوه", "ar/1-fruit-box"), ("عربی، قهوه", "ar/2-coffee"), ("عربی، پیراهن", "ar/3-shirt"), ("عربی، فانوس", "ar/4-lantern"))]
SETS += [(f"تازه: {'فارسی' if l == 'fa' else 'عربی'}، دستور V60", HERE / "client", l, HERE / l / "v60") for l in ("fa", "ar")]
NEW = {"reel.mp4": "reel-{}.mp4", "reel-16x9.mp4": "reel-wide-{}.mp4", "cover.jpg": "cover-{}.jpg", "reel.srt": "subtitles-{}.srt", "caption.txt": "caption-{}.txt", "shot-plan.pdf": "shot-plan-{}.pdf"}
ff = lambda f, a: subprocess.run(["ffmpeg", "-hide_banner", "-i", str(f), "-vn", "-af", a, "-f", "null", "-"], capture_output=True, text=True).stderr


def one(s):
    name, d, lang, order = s
    path = lambda n: d / (NEW[n].format(lang) if order else n)
    R = json.loads(((order or d) / "reel.json").read_text(encoding="utf-8"))
    p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-show_streams", "-show_format", "-of", "json", str(path("reel.mp4"))], capture_output=True, text=True).stdout)
    v, e = next(x for x in p["streams"] if x["codec_type"] == "video"), ff(path("reel.mp4"), "ebur128=peak=true")
    ours = [x for x in R["images"] if not x.startswith(("scene", "card"))]
    return {"ریلز": name, "ثانیه": f"{float(p['format']['duration']):.1f}", "واژه": sum(len(l["text"].split()) for l in R["lines"]), "نما": len({l["img"] for l in R["lines"]}), "قاب": f"{v['width']}×{v['height']}",
            "بلندی صدا LUFS": re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1], "اوج dBFS": re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1], "عکس مشتری یا محصول": len(ours), "نسخهٔ افقی": "دارد" if path("reel-16x9.mp4").exists() else "ندارد",
            "کاور، زیرنویس، کپشن، نقشه": "کامل" if all(path(n).exists() for n in ("cover.jpg", "reel.srt", "caption.txt", "shot-plan.pdf")) else "ناقص", "نام روی کارت پایانی": R["end"]["l1"],
            "پیام مشتری": "دارد" if order and (order.parent / "client.txt").exists() else "ندارد", "بسته و پیام تحویل": "دارد" if order and (d / f"CoffeeReel-{lang}.zip").exists() and (d / f"message-{lang}.txt").exists() else "ندارد",
            "از نو ساختنی است": "بله" if order and (order / "voice.wav").exists() and all((order / x).exists() for x in R["images"]) else "نه، صدا یا عکسش اینجا نیست"}


with ThreadPoolExecutor(4) as x: rows = list(x.map(one, SETS))
with open(HERE / "verify/measures.csv", "w", encoding="utf-8-sig", newline="") as f: w = csv.DictWriter(f, rows[0]); w.writeheader(); w.writerows(rows)
for r in rows: print(" · ".join(f"{k}: {v}" for k, v in r.items()))
