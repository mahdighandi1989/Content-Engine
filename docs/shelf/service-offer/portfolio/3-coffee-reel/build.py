#!/usr/bin/env python3
"""نمونهٔ کامل خدمت ریلز: از پیام مشتری تا بسته‌ای که به مشتری نشان می‌دهیم.

    python3 build.py [fa|ar]        بی درخواست پولی: صدا و صحنه از پیش در پوشهٔ سفارش‌اند. هر زبان حدود سه دقیقه

سفارش در fa/ و ar/ است: client.txt حرف مشتری، job.json بستهٔ خریده‌شده، v60/ خود ریلز (reel.json، عکس‌ها، voice.wav).
۱) همان سفارش، بی برچسب، گام به گام از راه سفارش پولی می‌گذرد: tools/plan.js نقشه برای تأیید، tools/reel.js ساخت، tools/pack.py بسته.
   گزارشش در verify/pack-<زبان>.txt می‌ماند.
۲) همان ریلز با برچسب «نمونه» ساخته می‌شود و در client/ می‌نشیند.
۳) دو نسخه مقایسه می‌شوند: همان فایل‌ها، همان متن، همان طول، همان نماها؛ جز برچسب فرقی نباید باشد.
"""
import html, json, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PACK = HERE.parents[1]
sys.path.insert(0, str(PACK / "tools"))
import content as C, pack

T = {"fa": {"label": "نمونه", "title": "سفارشی که مشتری داد", "msg": "پیام مشتری", "got": "آنچه خرید", "pics": "عکس‌هایی که فرستاد", "ours": "تصویرهایی که ما ساختیم",
            "buy": "بستهٔ «پایه» با نسخهٔ افقی: یک ریلز تا ۶۰ ثانیه. تحویل {days} روز، {rounds} دور اصلاح.", "free": "عکس آزاد به‌جای عکس مشتری", "ai": "صحنهٔ هوش مصنوعی", "card": "کارت، ساختهٔ ما",
            "note": "نمونه‌کار: فروشگاه و سفارش فرضی‌اند. به‌جای عکس‌های مشتری عکس آزاد نشسته است. متن، صدای گوینده و صحنهٔ اول را هوش مصنوعی ساخته و کارت‌ها را خودمان کشیده‌ایم. دستور دم‌آوری از سایت هاریو است؛ نماینده یا همکارش نیستیم.",
            "mail": "نمونه‌کار: این پیام را همراه همین بسته می‌فرستیم. مشتری و فروشگاه فرضی‌اند."},
     "ar": {"label": "نموذج", "title": "الطلب كما وصل من العميل", "msg": "رسالة العميل", "got": "ما اشتراه", "pics": "الصورة التي أرسلها", "ours": "ما صنعناه من صور",
            "buy": "الخدمة الأساسية مع ترقية النسخة الأفقية: مقطع واحد. التسليم خلال {days} أيام، ومراجعة واحدة.", "free": "صورة حرة بدل صورة العميل", "ai": "مشهد بالذكاء الاصطناعي", "card": "بطاقة من تصميمنا",
            "note": "نموذج عمل: المتجر والطلب افتراضيان. وضعنا صورة حرة مكان صورة العميل. النص وصوت الراوي والمشهد الأول من صنع الذكاء الاصطناعي، والبطاقة من تصميمنا. وصفة التحضير من موقع هاريو، ولسنا وكلاء لها ولا شركاء.",
            "mail": "نموذج عمل: نرسل هذه الرسالة مع الحزمة نفسها. العميل والمتجر افتراضيان."}}
OUT = {"reel.mp4": "reel-{}.mp4", "reel-16x9.mp4": "reel-wide-{}.mp4", "cover.jpg": "cover-{}.jpg", "reel.srt": "subtitles-{}.srt", "caption.txt": "caption-{}.txt", "shot-plan.pdf": "shot-plan-{}.pdf"}


def run(*a):
    r = subprocess.run([str(x) for x in a], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stdout + r.stderr)
    return r.stdout


def order_pdf(lang, R, path):
    """برگهٔ سفارش: پیام مشتری، آنچه خرید، عکس‌هایش و تصویرهای ما"""
    t, E, said = T[lang], html.escape, (HERE / lang / "client.txt").read_text(encoding="utf-8").strip().split("\n")
    _, days, rounds, _ = pack.promise(json.loads((HERE / lang / "job.json").read_text(encoding="utf-8")))
    n = pack.fa if lang == "fa" else str
    kind = lambda f: "ai" if f.startswith("scene") else "card" if f.startswith("card") else "free"
    cell = lambda f: f'<div style="width:min-content;min-width:19mm"><img src="{(HERE / lang / "v60" / f).as_uri()}" style="height:24mm;border-radius:5pt;display:block"><div class="meta">{t[kind(f)]}</div></div>'
    col = lambda title, fs: f'<div><h2>{title}</h2><div style="display:flex;gap:9pt;align-items:flex-start">{"".join(map(cell, fs))}</div></div>'
    mine = [f for f in R["images"] if kind(f) == "free"]
    s = C.head({"lang": lang, "label": t["label"], "note": t["note"]}, t["title"]) + f'<h2>{t["msg"]}</h2><div class="post">' + "".join(f"<p>{E(x)}</p>" for x in said if x) + "</div>"
    s += f'<h2>{t["got"]}</h2><p>{E(t["buy"].format(days=n(days), rounds=n(rounds)))}</p><div style="display:flex;gap:16pt;break-inside:avoid">{col(t["pics"], mine)}{col(t["ours"], [f for f in R["images"] if f not in mine])}</div>'
    C.pdf(s, path)


def same(lang, paid, shown, label):
    """نسخهٔ سفارش و نسخهٔ نمایشی: همان فایل‌ها، همان نوشته‌ها، همان طول و همان نماها"""
    a, b = paid / "v60/out", shown / "v60/out"
    srt = lambda f: [x for x in (f / "reel.srt").read_text(encoding="utf-8").strip().split("\n\n") if x.split("\n")[-1] != label]
    if srt(a) != srt(b): sys.exit(f"{lang}: زیرنویس دو نسخه یکی نیست")
    if (a / "caption.txt").read_text(encoding="utf-8") != (b / "caption.txt").read_text(encoding="utf-8").removeprefix(label + "\n\n"): sys.exit(f"{lang}: کپشن دو نسخه یکی نیست")
    x, y = (json.loads((f / "shots.json").read_text(encoding="utf-8")) for f in (a, b))
    if (x["seconds"], x["shots"], x["heard"]) != (y["seconds"], y["shots"], y["heard"]): sys.exit(f"{lang}: نماها یا طول دو نسخه یکی نیست")
    return x


def build(lang):
    if not (HERE / lang / "v60/voice.wav").exists(): sys.exit(f"{lang}/v60/voice.wav نیست. بی آن، tools/reel.js صدای تازه می‌سازد و درخواست پولی می‌زند؛ اول از گیت بگیرش")
    out, R, t = HERE / "client", json.loads((HERE / lang / "v60/reel.json").read_text(encoding="utf-8")), T[lang]; out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        paid, shown = Path(tmp) / "paid", Path(tmp) / "shown"
        for d in (paid, shown): shutil.copytree(HERE / lang, d, ignore=shutil.ignore_patterns("out", "*.sha"))
        (shown / "v60/reel.json").write_text(json.dumps({**R, "label": t["label"], "note": t["note"]}, ensure_ascii=False), encoding="utf-8")
        run("node", PACK / "tools/plan.js", shown / "v60"); shutil.copy(shown / "v60/out/shot-plan.pdf", HERE / "verify" / f"approval-{lang}.pdf")      # همان که پیش از ساخت برای تأیید می‌رود
        plan = run("node", PACK / "tools/plan.js", paid / "v60")
        said = run("node", PACK / "tools/reel.js", paid / "v60") + run(sys.executable, "-B", PACK / "tools/pack.py", paid)
        run("node", PACK / "tools/reel.js", shown / "v60"); run("node", PACK / "tools/plan.js", shown / "v60")
        s = same(lang, paid, shown, t["label"])
        with zipfile.ZipFile(paid / "out/delivery.zip") as p, zipfile.ZipFile(out / f"CoffeeReel-{lang}.zip", "w", zipfile.ZIP_DEFLATED) as z:
            for n in p.namelist(): z.write(shown / n.replace("v60/", "v60/out/"), n)
        for a, b in OUT.items(): shutil.copy(shown / "v60/out" / a, out / b.format(lang))
        shutil.copy(shown / "v60/out/storyboard.jpg", HERE / "screenshots" / f"storyboard-{lang}.jpg")
        (out / f"message-{lang}.txt").write_text(t["mail"] + "\n\n" + (paid / "out/message.txt").read_text(encoding="utf-8"), encoding="utf-8")
        log = "\n".join(re.sub(r"[^\s\"]*/paid", f"<{lang}>", x) for x in (plan + said).split("\n"))
        (HERE / "verify" / f"pack-{lang}.txt").write_text(log + f"مقایسه با نسخهٔ نمایشی: همان {len(OUT)} فایل، همان متن، {s['seconds']} ثانیه و {len(s['shots'])} نما؛ جز برچسب «{t['label']}» یکی است\n", encoding="utf-8")
        (HERE / "verify" / f"shots-{lang}.json").write_text(json.dumps({k: v for k, v in s.items() if k not in ("src", "tookSeconds")}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    order_pdf(lang, R, out / f"order-{lang}.pdf")
    print(f"{lang}: " + "، ".join(sorted(x.name for x in out.glob(f"*{lang}.*"))))


if __name__ == "__main__":
    for x in ("client", "verify", "screenshots"): (HERE / x).mkdir(exist_ok=True)
    for x in sys.argv[1:] or ["fa", "ar"]: build(x)
