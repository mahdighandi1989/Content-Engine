#!/usr/bin/env python3
"""هر عددِ مشخصات محصول‌ها را در نوشتهٔ خود سازنده پیدا می‌کند و sources.csv را می‌سازد.

    python3 -I verify/check_sources.py <پوشه>

پوشه این‌ها را دارد. در ریپو نیستند، چون سازنده اجازهٔ بازنشر نداده؛ از نشانی خودشان ذخیره کنید:
    catalog.pdf                                         global.hario.com/pdf/2026_coffee_tea_drink_cook_EN0611.pdf
    neo.html  v60.html  mt.html  cgp.html  mizudashi.html      نشانی هر کدام در WEB
هر سطر R سه چیز می‌گوید: عددها، جا، و نوشتهٔ سازنده. برنامه می‌سنجد که همان نوشته در همان صفحه باشد، عددها در همان نوشته باشند،
حساب‌ها درست باشند، و هیچ عددی از facts بی سطر نمانده باشد. اگر یکی جور نباشد، می‌گوید و با خطا تمام می‌شود.
سطرهای W مشخصه‌هایی‌اند که عدد نیستند و در جدول اندازه‌های کاتالوگ هم نیامده‌اند؛ هر کدام باید در facts هم نوشته شده باشد.
"""
import csv, html, json, re, subprocess, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEEN = "2026-12-26"
CAT = "global.hario.com/pdf/2026_coffee_tea_drink_cook_EN0611.pdf"
WEB = {"neo": "global.hario.com/neo/", "v60": "global.hario.com/v60/v60series.html", "mt": "global.hario.com/product/new/MT.html",
       "cgp": "global.hario.com/product/new/CGP.html", "mizudashi": "global.hario.com/sp_mizudashi_cold_brewed_coffee.html"}
WORDS = {"twice": "2", "dual": "2", "seven": "7"}
STEEP, WAIT, TIME = ("8", "mizudashi", "steep in the refrigerator for 8 hours"), ("30", "v60", "wait for 30 seconds"), ("3", "v60", "brewing time should be within 3 minutes")
CUP = ("10 12", "cgp", "10-12g of coffee beans per 120mL cup")
R = {
    "VDN-02-B": [("02", 9, "V60 Dripper NEO 02"), ("128 103", 9, "φ 128・H103mm"), ("128", 9, "Opening diameter top: 128mm"), ("1 4", 9, "1 ～ 4cups"), ("72 9", 9, "72 delicate ribs that converge into 9"),
                 ("2026", "neo", "iF Design Award 2026 and the Red Dot Design Award 2026"), ("01", 9, "V60 Dripper NEO 01"), ("108", 9, "φ 108・H86mm"), ("1 2", 9, "1 ～ 2cups")],
    "VDTA-02-T": [("02", 10, "V60 Coffee Dripper Tritan 02"), ("137 116 102", 10, "W137・D116・H102mm"), ("116", 10, "Opening diameter top:116mm"), ("1 4", 10, "1 ～ 4cups"), ("2007", 10, "2007 Good Design Award winner"),
                  ("01", 10, "V60 Coffee Dripper Tritan 01"), ("95", 10, "Opening diameter top: 95mm"), ("60", "v60", "conical dripper with a 60° angle"), ("2", "v60", "Pour twice as much hot water as the amount of coffee"), WAIT,
                  ("3 4", "v60", "into 3 parts. (Amount of hot water per pour = 4 times the amount of ground coffee)"), TIME],
    "VDSU-02-TB": [("02", 12, "VDSU-02-TB"), ("130 125 108", 12, "W130 / D125 / H108mm"), ("1 4", 12, "1-4 cups"), ("12", 13, "12 ribs can be attached."), ("120 105", 13, "W120 / D105 / H34mm"), ("7", 13, "Seven rib colors are available"),
                   ("6", 13, "SUIREN 6 ribs set"), ("1 2", "calc", "2 × 6 = 12")],
    "PED-02-T": [("02", 15, "Pegasus Dripper 02"), ("126 111 87", 15, "W126 / D111 / H87mm"), ("111", 15, "Opening diameter top: 111mm"), ("2 4", 15, "2-4 cups"), ("2", 14, "dual small outlets"), ("01", 15, "Pegasus Dripper 01"), ("1 2", 15, "1-2 cups")],
    "O-VDM-02-HSV": [("02", 52, "O-VDM-02-HSV"), ("145 120 90", 52, "W145 / D120 / H90mm"), ("120", 52, "Φ 120mm"), ("1 4", 52, "1-4 cups")],
    "VCF-02-50-MT": [("02", 11, "V60 Coffee Paper Filter METEOR 02"), ("50", 11, "VCF-02-50-MT"), ("1 4", 11, "1 ～ 4 cups"), ("3", 11, "approximately 3 times faster"), ("20", 11, "Coffee grounds: 20g medium grind"), ("240", 11, "Water volume: 240mL"),
                     ("93", 11, "Water temperature: 93°C"), ("2", 11, "steep for 2 minutes"), ("24 64", "eye:11", "Coffee brewing time: METEOR 24 seconds, VCF 64 seconds"), ("2025", "mt", "SCAJ New Products Awards 2025")],
    "PEF-02-100W": [("02", 17, "Pegasus Coffee Paper Filter 02W"), ("100", 17, "PEF-02-100W"), ("2 4", 17, "2～ 4cups"), ("01", 17, "PEF-01-100W"), ("1 2", 17, "1 ～ 2cups"), ("03", 17, "PEF-03-100W"), ("4 7", 17, "4 ～ 7cups"), ("3", "calc", "3 × 31 = 93")],
    "PES-02-B": [("02", 17, "PES-02-B"), ("600", 17, "Practical capacity :600mL"), ("2 5", 17, "2 ～ 5cups"), ("156 108 150", 17, "W156・D108・H150"), ("92", 17, "Opening diameter top: 92mm"), ("2", 16, "dual-knob lid"), ("300", 17, "Pegasus Server 300"), ("1000", 17, "Pegasus Server 1000")],
    "VCWN-60-OV": [("600", 43, "Practical capacity: 600mL"), ("182 128 121", 43, "W182 / D128 / H121mm"), ("88", 43, "Opening diameter top: 88mm"), ("400", 43, "Practical capacity: 400mL"), ("104", 43, "W177 / D118 / H104mm")],
    "FIC-70-B": [("650", 22, "Finished capacity : 650mL"), ("5", 22, "5cups"), ("87 84 300", 22, "W87・D84・H300mm"), ("71", 22, "Opening diameter top : 71mm"), ("8", 22, "approximately 8 hours")],
    "KAC-110-PGR": [("1000", 23, "Finished capacity : 1,000mL"), ("8", 23, "8 cups"), ("1", "calc", "1 × 1000 = 1000"), ("5", 22, "5cups"), ("90 320", 23, "W90・D90・H320mm"), ("85", 23, "Opening diameter top : 85mm"), STEEP, ("2", "ours", "برای خانهٔ بیشتر از ۲ نفر")],
    "CBR-12-B": [("840 7", 24, "Finished capacity: 840mL / 7 cups"), ("142 108 300", 24, "W142 / D108 / H300mm"), ("108", 24, "Opening diameter top: 108mm"), STEEP],
    "MCPN-7-B": [("600 5", 25, "Finished capacity: 600mL 5cups"), ("138 94 208", 25, "W138・D94・H208mm"), ("88", 25, "Opening diameter top: 88mm"), ("8", 25, "steep in the refrigerator for about 8 hours"), ("1000", 25, "Finished capacity:1,000mL"),
                 ("300", 22, "W87・D84・H300mm"), ("1 2", "ours", "برای ۱ یا ۲ نفر")],
    "O-VKB-70-HSV": [("500", 52, "Practical capacity: 500mL"), ("215 115 140", 52, "W215 / D115 / H140mm"), ("71", 52, "Opening diameter top: 71mm"), ("14", "calc", "2 + 3 × 4 = 14"), ("20 280", "calc", "20 × 14 = 280")],
    "CST-2000-B": [("0.1 2000", 28, "Range: 0.1-2000g"), ("9 59", 28, "Max. measuring time: 9m 59sec"), ("127 165 27", 28, "W127 / D165 / H27mm"), ("3 4.5", 28, "DC4.5V 3xAA batteries"), ("1 15 16 240", "calc", "15 × 16 = 240"), ("2", 29, "Measuring range: 2-2000g")],
    "VSTN-2000B": [("2 2000", 29, "Measuring range: 2-2000g"), ("99 59", 29, "Max. count-up time: 99m 59sec"), ("120 190 29", 29, "W120 / D190 / H29mm"), ("2", 29, "2x AAA batteries"), ("2013", 29, "2013 iF DESIGN AWARD"), ("2", "eye:29", "عکس محصول: 2 دکمه"), WAIT, TIME,
                   ("0.1", 28, "Range: 0.1-2000g")],
    "CMCB-2": [("24 2", 33, "Ground coffee: 24 g / 2 cups"), ("160 85", 33, "W160 / D85 / H160mm"), ("48 4", 33, "Ground coffee: 48 g / 4 cups"), CUP],
    "CGP-2-B": [("24 2", 34, "Ground coffee: 24 g / 2 cups"), ("180 55 216", 34, "W180 / D55 / H216mm"), ("66", 34, "Opening diameter top: 66mm"), ("90", 34, "90 adjustment steps"),
                ("12 25 35 45 60 90", "cgp", "Superfine 12-25、Fine 25-35、Medium-fine 35-45、Medium 45-60、Coarse 60-90"), CUP, ("40", "ours", "یک درجه برای مثال: ۴۰")],
    "CTF-350-B": [("350", 20, "Practical capacity : 350mL"), ("74 77 149", 20, "W74・D77・H149mm"), ("74", 20, "Opening diameter top : 74mm"), ("470", 21, "Practical capacity : 470mL")],
    "CMG-470-W": [("470", 21, "Practical capacity : 470mL"), ("124 89 128", 21, "W124・D89・H128"), ("85", 21, "Opening diameter top : 85mm"), ("350", 21, "Practical capacity : 350mL"), ("103", 21, "W124・D89・H103mm"), ("2", "eye:21", "2 رنگ: CMG-470-W و CMG-470-B")],
}
W = {
    "VCWN-60-OV": [("با همان شکل در و دسته", "eye:43", "عکس دو مدل VCWN-40-OV و VCWN-60-OV: در و دسته یک شکل است")],
    "KAC-110-PGR": [("بدنهٔ چهارگوش", "eye:23", "عکس محصول: بدنهٔ چهارگوش")],
    "CBR-12-B": [("دسته و بدنه یک‌تکه", "eye:24", "عکس محصول: دستهٔ شفاف، پیوسته به بدنه")],
    "CST-2000-B": [("نسبت قهوه به آب ثبت می‌شود", 28, "Register your coffee-to-water ratio")],
    "CGP-2-B": [("هر درجه یک کلیک", "cgp", "count each audible 'click' as one adjustment step"), ("فقط ساعت‌گرد", "cgp", "Do not turn the handle counterclockwise, as this may cause damage to the grinder")],
}
KIND = {"calc": "حساب ما از عددهای سازنده", "ours": "مثال یا نظر خودمان، نه حرف سازنده", "eye": "در تصویر همان صفحه، با چشم دیده شد"}
flat = lambda s: re.sub(r"\s+|(?<=\d),(?=\d{3})", "", unicodedata.normalize("NFKC", s).replace("‒", "-"))
nums = lambda s: re.findall(r"\d+(?:\.\d+)?", s)
bare = lambda s: re.sub(r"[A-Za-z][A-Za-z&-]* \d+(?![\d.])|[A-Za-z0-9./-]*[A-Za-z][A-Za-z0-9./-]*", " ", unicodedata.normalize("NFKC", s).translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٫", "0123456789.")))      # کد و نام لاتین عدد نیست


def main(d):
    pages = subprocess.run(["pdftotext", "-layout", str(d / "catalog.pdf"), "-"], capture_output=True, text=True).stdout.split("\f")
    page = lambda f: html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style)\b.*?</\1>", " ", (d / (f + ".html")).read_text(encoding="utf-8", errors="replace"))))
    text = {**{i: flat(t) for i, t in enumerate(pages, 1)}, **{k: flat(page(k)) for k in WEB}}
    bad, rows = [], []
    for sku, L in R.items():
        for n, at, said in L:
            kind, _, eye = str(at).partition(":")
            if at in text:
                if flat(said) not in text[at]: bad.append(f"{sku}: «{said}» در {at} نیست")
                have = set(nums(said.replace(",", ""))) | {v for k, v in WORDS.items() if k in said.lower()}
                if not set(n.split()) <= have: bad.append(f"{sku}: {n} در «{said}» نیست")
            elif at == "calc":
                a, b = said.replace("×", "*").split("=")
                if not re.fullmatch(r"[\d+* ]+", a) or eval(a) != int(b): bad.append(f"{sku}: حساب «{said}» غلط است")
            place = "https://" + (f"{CAT}#page={eye or at}" if eye or isinstance(at, int) else WEB[at]) if eye or at in text else ""
            rows.append([sku, n, place, said, KIND.get(kind, "نوشتهٔ سازنده"), SEEN if place else ""])
    said_fa = {p["sku"]: p["facts"] for p in json.loads((HERE.parent / "fa/order.json").read_text(encoding="utf-8"))["products"]}
    for sku, L in W.items():
        for word, at, said in L:
            kind, _, eye = str(at).partition(":")
            if at in text and flat(said) not in text[at]: bad.append(f"{sku}: «{said}» در {at} نیست")
            if word not in said_fa[sku]: bad.append(f"{sku}: «{word}» در facts نیست")
            rows.append([sku, word, "https://" + (f"{CAT}#page={eye or at}" if eye or isinstance(at, int) else WEB[at]), said, KIND.get(kind, "نوشتهٔ سازنده"), SEEN])
    count = 0
    for lang in ("fa", "ar"):
        for p in json.loads((HERE.parent / lang / "order.json").read_text(encoding="utf-8"))["products"]:
            facts, known = set(nums(bare(p["facts"]))), {x for n, _, _ in R[p["sku"]] for x in n.split()}
            count += len(facts); left = facts - known
            if left: bad.append(f"{lang} {p['sku']}: بی سرچشمه: {' '.join(sorted(left))}")
    if bad: print("\n".join(bad)); return 1
    with open(HERE / "sources.csv", "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows([["کد", "عدد یا مشخصه", "کجا", "نوشته", "نوع", "دیده‌شده"]] + rows)
    print(f"{len(R)} محصول، {len(rows)} سطر؛ هر {count} عدد مشخصات فارسی و عربی سرچشمه دارد"); return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]).resolve()))
