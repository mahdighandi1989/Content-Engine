#!/usr/bin/env python3
"""وارسی ریلز نمونه از روی خود فایل‌ها، هر دو زبان. کمتر از یک دقیقه.

    python3 verify/check.py              همهٔ سنجش‌ها با متنی که پیش‌تر از صدا شنیده شد (heard-<زبان>.txt)
    python3 verify/check.py --listen     صدا را هم از نو می‌شنود و heard-<زبان>.txt را می‌نویسد؛ faster-whisper می‌خواهد، چند دقیقه

سنجش‌ها: بسته سالم است و با فایل‌های کنارش یکی؛ اندازه، طول، بلندی و قالب ویدئوها؛ همهٔ واژه‌های متن به ترتیب در زیرنویس‌اند؛
متنی که از صدا شنیده می‌شود با متن هم‌صداست و همهٔ عددهایش یکی است؛ هر عددی که گفته یا نوشته شده در پیام مشتری هست؛ برچسب روی همهٔ فایل‌ها هست.
"""
import difflib, io, json, re, subprocess, sys, unicodedata, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
LABEL = {"fa": "نمونه", "ar": "نموذج"}
FILES = {"reel.mp4": "reel-{}.mp4", "reel-16x9.mp4": "reel-wide-{}.mp4", "cover.jpg": "cover-{}.jpg", "reel.srt": "subtitles-{}.srt", "caption.txt": "caption-{}.txt", "shot-plan.pdf": "shot-plan-{}.pdf"}
out = lambda *a, **k: subprocess.run([str(x) for x in a], capture_output=True, **k)
DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
# شنونده املا را عوض می‌کند («شست» به‌جای «شصت») ولی تلفظ را نه؛ پس صداها مقایسه می‌شوند: حرف‌های هم‌صدا یکی، عددها با حروف
SAY = {"fa": {"v60": "ویشصت", "60": "شصت", "30": "سی", "15": "پانزده", "3": "سه"}, "ar": {"v60": "في سيكستي", "60": "ستين", "30": "ثلاثين", "15": "خمسة عشر"}}
ONE = {"fa": str.maketrans("صثذضظطحغۀيك", "سسزززتهقهیک", "عئءأؤ"), "ar": str.maketrans("أإآىةج", "ااايهغ", "ءؤئ")}
COUNT = {"fa": "دو سه چهار پانزده سی شست", "ar": "ضعفان رقمان اربعه خمسه ثلاثين ستين ثلاث"}


def sound(s, lang):
    s = unicodedata.normalize("NFKC", s).translate(DIGITS).lower()
    for k, v in SAY[lang].items(): s = re.sub(rf"(?<![\w]){k}(?![\w])", v, s)
    s = re.sub(r"[\u064B-\u0655\u0670\u0640\u200c]", "", s).translate(ONE[lang]); return re.findall(r"[^\W_]+", s)


def heard(lang):
    f = HERE / "verify" / f"heard-{lang}.txt"
    if "--listen" in sys.argv:
        import numpy as np, wave
        from faster_whisper import WhisperModel
        with wave.open(str(HERE / lang / "v60/voice.wav")) as w: sr, raw = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        raw = np.interp(np.arange(0, len(raw), sr / 16000), np.arange(len(raw)), raw).astype(np.float32)
        segs, _ = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=2).transcribe(raw, language=lang, beam_size=5)
        f.write_text("شنیده‌شده از voice.wav با faster-whisper، مدل large-v3-turbo\n\n" + "\n".join(f"{s.start:5.1f} – {s.end:5.1f}  {s.text.strip()}" for s in segs) + "\n", encoding="utf-8")
    return "\n".join(re.sub(r"^\s*[\d.]+ – +[\d.]+\s+", "", l) for l in f.read_text(encoding="utf-8").split("\n")[2:])


def check(lang):
    bad, said, C, lab = [], [], HERE / "client", LABEL[lang]
    ok = lambda cond, msg: None if cond else bad.append(msg)
    R, S = (json.loads((HERE / f).read_text(encoding="utf-8")) for f in (f"{lang}/v60/reel.json", f"verify/shots-{lang}.json"))
    text, client = " ".join(l["text"] for l in R["lines"]), (HERE / lang / "client.txt").read_text(encoding="utf-8")
    # ۱. بسته
    with zipfile.ZipFile(C / f"CoffeeReel-{lang}.zip") as z:
        ok(z.testzip() is None, "بسته خراب است"); ok(sorted(z.namelist()) == sorted("v60/" + n for n in FILES), f"فایل‌های بسته: {z.namelist()}")
        for n, p in FILES.items(): ok(z.read("v60/" + n) == (C / p.format(lang)).read_bytes(), f"{n} در بسته با {p.format(lang)} یکی نیست")
    # ۲. ویدئوها
    for n, size in (("reel.mp4", (1080, 1920)), ("reel-16x9.mp4", (1920, 1080))):
        f = C / FILES[n].format(lang); p = json.loads(out("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", f).stdout)
        v, a = (next(x for x in p["streams"] if x["codec_type"] == k) for k in ("video", "audio")); sec = float(p["format"]["duration"])
        ok((v["width"], v["height"]) == size, f"{n}: اندازه {v['width']}×{v['height']}"); ok((v["codec_name"], v["pix_fmt"], a["codec_name"]) == ("h264", "yuv420p", "aac"), f"{n}: قالب {v['codec_name']} {v['pix_fmt']} {a['codec_name']}")
        ok(abs(sec - S["seconds"]) < 0.15 and sec <= 60, f"{n}: طول {sec:.1f}"); e = out("ffmpeg", "-hide_banner", "-i", f, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-", text=True).stderr
        lufs, peak = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1]); ok(abs(lufs + 14) <= 1.5 and peak <= -0.9, f"{n}: بلندی {lufs}، اوج {peak}")
        said.append(f"{n} {size[0]}×{size[1]}، {sec:.1f} ثانیه، ‎{lufs} LUFS")
        dark = out("ffmpeg", "-hide_banner", "-i", f, "-an", "-vf", "blackdetect=d=0.4:pix_th=0.06:pic_th=0.98,freezedetect=n=0.0001:d=3", "-f", "null", "-", text=True).stderr
        ok("black_start" not in dark, f"{n}: قاب سیاه دارد"); fz = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", dark)]; ok(all(x > S["endCard"] - 1 for x in fz), f"{n}: تصویر پیش از کارت پایانی می‌ایستد: {fz}")
    # ۳. زیرنویس
    rows = [b.split("\n") for b in (C / f"subtitles-{lang}.srt").read_text(encoding="utf-8").strip().split("\n\n")]; t = [[sum(float(x) * m for x, m in zip(y.replace(",", ".").split(":"), (3600, 60, 1))) for y in r[1].split(" --> ")] for r in rows]
    ok(rows[-1][2] == lab, "برچسب آخر زیرنویس"); body = rows[:-1]; ok(" ".join(r[2] for r in body).split() == text.split(), "زیرنویس با متن یکی نیست"); ok(all(len(r[2]) <= 42 for r in body), "ردیف بلندتر از ۴۲ نویسه")
    ok(all(a < b for a, b in t) and all(t[i][1] <= t[i + 1][0] + 0.001 for i in range(len(t) - 1)) and t[-1][1] <= S["seconds"] + 0.1, "زمان‌های زیرنویس"); said.append(f"{len(body)} ردیف زیرنویس")
    # ۴. آنچه از صدا شنیده می‌شود: هر جمله دست‌کم ۹۰ درصد هم‌صدا، و همهٔ واژه‌های شمارش بی کم و زیاد و به ترتیب
    b, lines = sound(heard(lang), lang), [sound(l["text"], lang) for l in R["lines"]]; whole = "".join("".join(x) for x in lines); hit = [False] * len(whole)
    for i, _, n in difflib.SequenceMatcher(None, whole, "".join(b), autojunk=False).get_matching_blocks(): hit[i:i + n] = [True] * n
    at, low = 0, 1.0
    for l, x in zip(R["lines"], lines): n = len("".join(x)); r = sum(hit[at:at + n]) / n; at += n; low = min(low, r); ok(r >= 0.9, f"از صدا درست شنیده نشد ({r:.0%}): {l['text']}")
    cnt = lambda ws: [w for w in ws if w in COUNT[lang].split()]; a = cnt(sum(lines, [])); ok(a == cnt(b), f"عددهای شنیده‌شده: {cnt(b)} به‌جای {a}"); said.append(f"شنیدن: کمترین جمله {low:.0%} هم‌صدا، {len(a)} عدد یکی")
    # ۵. عددها
    num = lambda s: set(re.findall(r"\d+", s.translate(DIGITS).replace("V60", ""))); cap = (C / f"caption-{lang}.txt").read_text(encoding="utf-8"); ok(num(text) | num(cap) <= num(client), f"عددی که مشتری نگفته: {(num(text) | num(cap)) - num(client)}")
    # ۶. برچسب
    pdf = lambda f: out("pdftotext", f, "-", text=True).stdout; flat = lambda s: unicodedata.normalize("NFKC", s)
    for f in (C / f"order-{lang}.pdf", C / f"shot-plan-{lang}.pdf", HERE / "verify" / f"approval-{lang}.pdf"): ok(lab in flat(pdf(f)), f"{f.name}: برچسب ندارد")
    ok(cap.startswith(lab), "کپشن برچسب ندارد"); ok((C / f"message-{lang}.txt").read_text(encoding="utf-8").startswith(lab), "پیام برچسب ندارد")
    def pill(f, at=None):      # مستطیل برچسب، گوشهٔ بالا راست: زمینهٔ تیره با نوشتهٔ سفید
        x = out("ffmpeg", "-v", "error", *(["-ss", at] if at else []), "-i", f, "-frames:v", "1", "-vf", "crop=130:64:930:46,format=gray", "-f", "rawvideo", "-").stdout; return x and sum(p > 200 for p in x) / len(x) > 0.03 and sum(p < 70 for p in x) / len(x) > 0.5
    ok(pill(C / f"cover-{lang}.jpg"), "کاور برچسب ندارد"); seen = [pill(C / f"reel-{lang}.mp4", s) for s in range(1, int(S["seconds"]), 3)]; ok(all(seen), f"برچسب در همهٔ قاب‌ها نیست: {seen}")
    said.append(f"برچسب در {len(seen)} قاب از {len(seen)}")
    return lang, bad, said


with ThreadPoolExecutor(2) as x: res = list(x.map(check, ("fa", "ar")))
for lang, bad, said in res: print(f"{lang}: " + ("✗ " + "؛ ".join(bad) if bad else "✓ " + " · ".join(said)))
sys.exit(any(b for _, b, _ in res))
