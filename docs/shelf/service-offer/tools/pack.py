#!/usr/bin/env python3
"""بستهٔ تحویل: فایل‌ها را با چیزی که مشتری خریده می‌سنجد، بعد zip و پیام آماده می‌سازد.

    python3 tools/pack.py <پوشهٔ سفارش> --status   قول‌ها، مهلت و مبلغ؛ چیزی نمی‌سازد
    python3 tools/pack.py <پوشهٔ سفارش>            out/delivery.zip برای مشتری، out/message.txt پیام تحویل، out/backup.zip برای خودت
    python3 tools/pack.py <پوشهٔ سفارش> --extra محصول 3   پیام «بیرون از بسته» با مبلغ و روز. به‌جای «محصول»: کپشن، ریلز، افقی، دور (اصلاح)، سریع (تحویل سریع)؛ در خمسات شمارهٔ ترقیه یا دور

job.json در پوشهٔ سفارش:
    {"platform": "karlancer", "service": "content", "package": "پایه", "start": "2026-12-26", "waited": 0, "round": 0, "extras": {"محصول": 2, "کپشن": 10}, "extra_rounds": 0, "fast": false}
    {"platform": "khamsat", "service": "reels", "upgrades": [1, 4], "start": "2026-12-26", "round": 0}
start روزی است که اطلاعات کامل رسید، waited روزهایی که منتظر تأیید مشتری ماندیم. extras در محتوا «محصول» و «کپشن»، در ریلز «ریلز» و «افقی» است. fast یعنی «تحویل سریع» خریده.
upgrades شمارهٔ ترقیه در offer.json است، از یک. round شمار دورهای اصلاحی که انجام شده و extra_rounds دورهایی که مشتری جدا خریده.
سفارش محتوا order.json را همان‌جا دارد. در سفارش ریلز، هر ریلز یک زیرپوشه با reel.json است. حرف مشتری در client.txt همان پوشه است.
اگر چیزی کم باشد یا فایل از سفارش عقب مانده باشد، بسته ساخته نمی‌شود.
"""
import csv, datetime, hashlib, json, math, re, subprocess, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import content as C, words

OFFER = json.loads((HERE.parent / "offer.json").read_text(encoding="utf-8"))
KEY = {"محصول": "products", "منتجات": "products", "متن دسته": "categories", "کپشن": "captions", "منشورات": "captions", "راهنمای خرید": "guides",
       "ریلز": "reels", "ريلز": "reels", "افقی": "wide", "نسخة أفقية": "wide", "إطالة إلى 60 ثانية": "long"}
ADD = {"content": {"محصول": (0, 1), "کپشن": (1, 10)}, "reels": {"ریلز": (0, 1), "افقی": (1, 1)}}      # افزودنی چندم offer.json، هر چند تا یک قیمت
LONG = 40      # «إطالة إلى 60 ثانية» یعنی دست‌کم این‌قدر حرف؛ پایهٔ خمسات حدود ۲۰ ثانیه است و تا ۲۵ پذیرفته می‌شود
WORD = {"products": "محصول", "categories": "متن دسته", "captions": "کپشن", "guides": "راهنمای خرید", "reels": "ریلز", "wide": "نسخهٔ افقی", "long": "ریلز بلند"}
AR = {"products": ("منتج واحد", "منتجان", "منتجات", "منتجًا", "منتج"), "categories": ("وصف قسم واحد", "وصف قسمين", "أوصاف أقسام", "وصف قسم", "وصف قسم"), "captions": ("منشور واحد", "منشوران", "منشورات", "منشورًا", "منشور"),
      "guides": ("دليل شراء", "دليلا شراء", "أدلة شراء", "دليل شراء", "دليل شراء"), "reels": ("مقطع واحد", "مقطعان", "مقاطع", "مقطعًا", "مقطع"), "wide": ("نسخة أفقية واحدة", "نسختان أفقيتان", "نسخ أفقية", "نسخة أفقية", "نسخة أفقية"),
      "dollar": ("دولار واحد", "دولاران", "دولارات", "دولارًا", "دولار"), "days": ("يوم واحد", "يومين", "أيام", "يومًا", "يوم")}      # یک، دو، و بعد از روی دو رقم آخر: ۳ تا ۱۰، ۱۱ تا ۹۹، صد
ABOUT = {"fa": {"products.csv": "محصول‌های تازه، برای «درون‌ریزی» ووکامرس. پیش‌نویس وارد می‌شوند.", "products-update.csv": "محصول‌هایی که در سایت دارید. فقط متنشان عوض می‌شود.",
                "products-specs.csv": "محصول‌هایی که مشخصاتشان اصلاح شد. اگر در سایت برایشان رنگ یا سایز ساخته‌اید، این فایل را وارد نکنید و همان مشخصه را دستی عوض کنید.",
                "products.xlsx": "همهٔ متن‌ها در اکسل", "products.pdf": "همهٔ متن‌ها برای خواندن", "posts.xlsx": "کپشن‌ها و متن‌ها در اکسل", "import-guide.pdf": "راهنمای یک‌صفحه‌ای وارد کردن فایل",
                "reel.mp4": "ویدئوی عمودی", "reel-16x9.mp4": "نسخهٔ افقی؛ همان ویدئو در وسط و کناره‌های تار", "cover.jpg": "کاور", "reel.srt": "زیرنویس جدا", "caption.txt": "کپشن و برچسب‌ها", "shot-plan.pdf": "متن و نقشهٔ نماها"},
         "ar": {"products.csv": "المنتجات الجديدة، للاستيراد في ووكومرس. تُستورد بحالة «مسودة».", "products-update.csv": "المنتجات الموجودة في متجرك. يتغيّر نصها فقط.",
                "products-specs.csv": "المنتجات التي صُحّحت مواصفاتها. إذا أنشأت لها ألوانًا أو مقاسات في متجرك فلا تستورد هذا الملف، وغيّر المواصفة يدويًا.",
                "products.xlsx": "النصوص كلها في Excel", "products.pdf": "النصوص كلها للقراءة", "posts.xlsx": "المنشورات والنصوص في Excel", "import-guide.pdf": "دليل الاستيراد في صفحة واحدة",
                "reel.mp4": "الفيديو العمودي", "reel-16x9.mp4": "النسخة الأفقية: المقطع نفسه في الوسط والجانبان مموّهان", "cover.jpg": "الغلاف", "reel.srt": "ملف الترجمة", "caption.txt": "نص المنشور والوسوم", "shot-plan.pdf": "النص وخطة المشاهد"}}
SHOP = {"fa": [("categories", "متن دسته"), ("captions", "کپشن‌ها"), ("guides", "راهنمای خرید")], "ar": [("categories", "وصف القسم"), ("captions", "المنشورات"), ("guides", "دليل الشراء")]}
HAND = {"fa": "این‌ها را در سایت دستی عوض کنید، چون دسته، برچسب یا مشخصاتشان با فایل وارد نمی‌شود: {}. مقدار تازه در اکسل است.", "ar": "عدّل هذه المنتجات يدويًا في متجرك، لأن الملف لا ينقل القسم أو الوسوم أو المواصفات: {}. القيم الجديدة في ملف Excel."}
EMPTY_NAME = ("نام فروشگاه شما", "نشانی سایت یا پیج شما", "اسم متجرك هنا", "ومعه رابط")
many = lambda lang, k, n: f"{fa(n)} {WORD[k]}" if lang == "fa" else AR[k][n - 1] if n < 3 else f"{n} {AR[k][2 if 3 <= n % 100 <= 10 else 3 if n % 100 > 10 else 4]}"
fa = lambda n: str(n).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))


def promise(job):
    """بستهٔ خریده‌شده → شمار هر چیز، روز، دور اصلاح، مبلغ"""
    o, want, price = OFFER[job["platform"]][job["service"]], {}, 0
    def add(gets, k=1):
        for n, v in gets.items():
            if n in KEY: want[KEY[n]] = want.get(KEY[n], 0) + v * k
    if job["platform"] == "karlancer":
        t = next(x for x in o["tiers"] if x["name"] == job["package"])
        add(t["gets"]); days, price, more = t["days"], t["price"], 0
        for n, v in (job.get("extras") or {}).items():
            i, per = ADD[job["service"]][n]; a = o["addons"][i]; add({n: v}); price += a["price"] * math.ceil(v / per); more += a["days"] * math.ceil(v / a["per"])
        again, fast = o["addons"][-2:]; k = job.get("extra_rounds", 0); price += t["price"] * again["percent"] // 100 * k; more += again["days"] * k
        if job.get("fast"): days, price = t["fast"], price + t["price"] * fast["percent"] // 100
        return want, days + more, t["revisions"], price
    k = job.get("extra_rounds", 0); add(o["base"]["gets"]); days, price = o["base"]["days"] + k, o["base"]["price"] * (1 + k)      # دور اضافه یعنی یک بار دیگر خریدن خدمت پایه
    for i in job.get("upgrades") or []:
        u = o["upgrades"][i - 1]; add(u["gets"]); days += u["days"]; price += u["price"]
        if "تسليم خلال 24 ساعة" in u["gets"]: days -= 1
    return want, days, o["base"]["revisions"], price


def probe(f):
    """پهنا، بلندی، ثانیه، صدا دارد، کامل است. سرآیند ویدئوی بریده هم طول کامل را می‌گوید؛ پس بسته‌ها شمرده می‌شوند."""
    j = json.loads(subprocess.run(["ffprobe", "-v", "quiet", "-count_packets", "-show_streams", "-show_format", "-of", "json", str(f)], capture_output=True, text=True).stdout or "{}")
    S = j.get("streams") or []; v = next((s for s in S if s["codec_type"] == "video"), {})
    whole = bool(S) and all(s.get("nb_frames") == s.get("nb_read_packets") for s in S)
    return v.get("width", 0), v.get("height", 0), float(j.get("format", {}).get("duration") or 0), any(s["codec_type"] == "audio" for s in S), whole


def content(d, job, bad):
    if subprocess.run([sys.executable, str(HERE / "content.py"), str(d)]).returncode: sys.exit(1)
    o, out = {**json.loads((d / "order.json").read_text(encoding="utf-8")), "dir": d, "round": job.get("round", 0)}, d / "out"
    ps, cats = o.get("products", []), o.get("categories", [])
    have = {"products": len(ps), "categories": len(cats), "captions": len(o.get("captions", [])), "guides": 1 if o.get("guide") else 0}
    if o.get("label") or o.get("note"): bad.append("order.json برچسب یا یادداشت نمونه‌کار دارد")
    files = [(n, out / n) for n in ("products.csv", "products-update.csv", "products-specs.csv", "products.xlsx", "products.pdf", "shop-content.pdf", "posts.xlsx") if (out / n).exists()]
    for n, f in files:
        if n in ("products.csv", "products-update.csv"):
            rows = list(csv.DictReader(open(f, encoding="utf-8-sig")))
            if any(not r["SKU"] or not r["Name"] or not r["Description"] for r in rows): bad.append(n + ": ردیف ناقص")
    if any(have[k] for k in ("categories", "captions", "guides")) and "shop-content.pdf" not in dict(files): bad.append("shop-content.pdf ساخته نشده؛ متن دسته، کپشن یا راهنما به مشتری نمی‌رسد")
    if ps: files.append(("import-guide.pdf", HERE.parent / "client-guide" / f"import-{o['lang']}.pdf"))
    return have, files, o["lang"], C.changes(o)[1] if ps else []


def src_of(r, R):
    """همان اثر انگشت reel.js: reel.json، عکس‌ها، لوگو و صدا"""
    one = lambda f: hashlib.sha1((r / f).read_bytes()).hexdigest() if (r / f).exists() else "-"
    return hashlib.sha1("".join(one(f) for f in ["reel.json", *R["images"], *([R["logo"]] if R.get("logo") else []), (R.get("voice") or {}).get("file") or "voice.wav"]).encode()).hexdigest()


def reels(d, job, bad):
    have, files, lang = {"reels": 0, "wide": 0, "long": 0, "over": 0}, [], "fa"
    for r in sorted(x.parent for x in d.glob("*/reel.json")):
        R, out, e = json.loads((r / "reel.json").read_text(encoding="utf-8")), r / "out", []
        lang = R["lang"]
        said = words.reel(r)
        if said: bad += [f"{r.name}: {x}" for x in said]; continue                                # plan.js هم با همین می‌ایستد
        if R.get("label") or R.get("note"): e.append("برچسب یا یادداشت نمونه‌کار دارد")
        if all(Path(f).name.startswith(("scene", "card")) for f in R["images"]) and not R.get("no_product"): e.append("هیچ عکسی از مشتری در آن نیست؛ اگر محصولی برای نشان دادن ندارد \"no_product\": true بگذار")
        end = R.get("end") or {}
        if not end.get("l1", "").strip() or any(x in " ".join(end.values()) for x in EMPTY_NAME): e.append("کارت پایانی هنوز نام فروشگاه ندارد")
        s = json.loads((out / "shots.json").read_text(encoding="utf-8")) if (out / "shots.json").exists() else {}
        if s.get("src") != src_of(r, R):
            bad.append(f"{r.name}: متن، عکس، لوگو یا صدا پس از ساخت ویدئو عوض شده؛ node tools/reel.js {r}"); continue
        if s.get("align") != "faster-whisper":
            bad.append(f"{r.name}: زمان نوشته‌ها تخمینی است، چون صدا شنیده نشد ({s.get('heard')}). tools/setup.sh و بعد reel.js را دوباره اجرا کن؛ اگر صدای خود مشتری است، فایل بی موسیقی بخواه")
        subprocess.run(["node", str(HERE / "plan.js"), str(r)], check=True, stdout=subprocess.DEVNULL)
        w, h, sec, snd, whole = probe(out / "reel.mp4")
        if not whole or ((out / "reel-16x9.mp4").exists() and not probe(out / "reel-16x9.mp4")[4]): e.append("فایل ویدئو ناقص است؛ دوباره بساز")
        if (w, h) != (1080, 1920) or not snd: e.append(f"ویدئو {w}×{h} است یا صدا ندارد")
        if sec > 60.5: e.append(f"{sec:.0f} ثانیه است، باید تا ۶۰")
        if len(s["shots"]) < (4 if job["platform"] == "karlancer" else 2): e.append(f"فقط {len(s['shots'])} نما دارد")
        need = ["reel.mp4", "cover.jpg", "reel.srt", "caption.txt", "shot-plan.pdf"]
        e += [n + " نیست" for n in need if not (out / n).exists()]
        talk = s.get("endCard") or sec
        have["reels"] += 1; have["wide"] += (out / "reel-16x9.mp4").exists(); have["long"] += talk >= LONG; have["over"] += talk > 25
        files += [(f"{r.name}/{n}", out / n) for n in need[:1] + (["reel-16x9.mp4"] if (out / "reel-16x9.mp4").exists() else []) + need[1:] if (out / n).exists()]
        bad += [f"{r.name}: {x}" for x in e]
    return have, files, lang, []


def message(job, key, **kw):
    t = (HERE.parent / "messages.md").read_text(encoding="utf-8")
    m = re.search(r"<!-- %s/%s/%s -->\s*```text\n(.*?)\n```" % (job["platform"], job["service"], key), t, re.S).group(1)
    for k, v in kw.items(): m = m.replace("{" + k + "}", str(v))
    if re.search(r"\{\w+\}", m): sys.exit("پیام جای خالی دارد: " + m)
    return m


def extra(job, lang, name, n):
    """پیام «بیرون از بسته». مبلغ و روز از خود offer.json می‌آید: همان سفارش با این مورد، منهای سفارش بی آن."""
    j = json.loads(json.dumps(job))
    if name == "دور": j["extra_rounds"] = j.get("extra_rounds", 0) + n; what = "یک دور اصلاح دیگر" if lang == "fa" else "مراجعة إضافية"
    elif name == "سریع": j["fast"] = True; what = "تحویل سریع"
    elif lang == "fa": j["extras"] = {**(j.get("extras") or {}), name: (j.get("extras") or {}).get(name, 0) + n}; what = f"{fa(n)} {WORD[KEY[name]]} دیگر"
    else:
        j["upgrades"] = (j.get("upgrades") or []) + [int(name)]
        what = "، ".join("التسليم خلال 24 ساعة" if k not in KEY else "إطالة مقطع إلى 60 ثانية" if KEY[k] == "long" else many("ar", KEY[k], v) for k, v in OFFER["khamsat"][job["service"]]["upgrades"][int(name) - 1]["gets"].items())
    a, b = promise(job), promise(j); price, days = b[3] - a[3], b[1] - a[1]
    if lang == "fa": return message(job, "extra", what=what, price=fa(f"{price:,}".replace(",", "٬")) + " تومان", days=f"{fa(days)} روز به زمان تحویل اضافه می‌کند" if days > 0 else f"زمان تحویل {fa(b[1])} روز می‌شود" if days else "زمان تحویل را عوض نمی‌کند")
    span = lambda n: "يومًا واحدًا" if n == 1 else many("ar", "days", n)
    return message(job, "extra", what=what, price=many("ar", "dollar", price), days="ويزيد مدة التسليم " + span(days) if days > 0 else "وتصبح مدة التسليم " + span(b[1]) if days else "ولا يغيّر مدة التسليم")


def approved(job, name):
    """صاحب برنامه این قیمت را تأیید کرده؟ نشانه‌اش تاریخ final روی همان افزودنی در offer.json است."""
    a, i = OFFER[job["platform"]][job["service"]].get("addons"), {"دور": -2, "سریع": -1, **{k: v[0] for k, v in ADD[job["service"]].items()}}.get(name)
    return bool(a and i is not None and a[i].get("final"))


def main(d, status):
    job = json.loads((d / "job.json").read_text(encoding="utf-8"))
    want, days, rounds, price = promise(job)
    lang = "fa" if job["platform"] == "karlancer" else "ar"
    if "--extra" in sys.argv:
        name, n = (sys.argv[sys.argv.index("--extra") + 1:] + ["1"])[:2]; print(extra(job, lang, name, int(n)))
        if not approved(job, name): print("برای خودت: این قیمت هنوز پیشنهاد است. پیش از فرستادن پیام از صاحب برنامه تأیید بگیر.", file=sys.stderr)
        return 0
    due = datetime.date.fromisoformat(job["start"]) + datetime.timedelta(days=days + job.get("waited", 0))
    left = rounds + job.get("extra_rounds", 0) - job.get("round", 0)
    money = fa(f"{price:,}".replace(",", "٬")) + " تومان" if lang == "fa" else f"{price} دلار"
    print("قول: " + "، ".join(f"{fa(v)} {WORD[k]}" for k, v in want.items()) + f" · {fa(days)} روز، تا {due} · {fa(rounds)} دور اصلاح، {fa(max(left, 0))} تا مانده · {money}")
    if left < 0: print("این دور اصلاح بیرون از بسته است؛ پیامش: --extra دور. اگر مشتری خرید، extra_rounds را در job.json یکی بالا ببر")
    if status or left < 0: return 0 if status else 1
    bad = []
    have, files, flang, hand = (content if job["service"] == "content" else reels)(d, job, bad)
    if flang != lang: bad.append(f"زبان فایل‌ها {flang} است، پلتفرم {lang} می‌خواهد")
    for k, n in want.items():
        got = have.get(k, 0) + (have["categories"] if k == "products" and job["platform"] == "khamsat" else 0)      # در خمسات متن هر دسته یک محصول حساب می‌شود
        if got < n: bad.append(f"{WORD[k]}: {fa(got)} از {fa(n)}")
    if job["service"] == "reels" and job["platform"] == "khamsat" and have["over"] > want.get("long", 0): bad.append("ریلزی بلندتر از ۲۵ ثانیه است و ترقیهٔ «إطالة» برایش خریده نشده")
    bad += [n + ": فایل خالی است" for n, f in files if f.stat().st_size < 60]
    if bad:
        print("بسته ساخته نشد:\n- " + "\n- ".join(bad)); return 1
    out = d / "out"; out.mkdir(exist_ok=True)
    with zipfile.ZipFile(out / "delivery.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for n, f in files: z.write(f, n)
    if job["service"] == "content":                                                        # آنچه تحویل شد، برای فهمیدن اینکه در اصلاح بعدی چه عوض شده
        f, o = d / "sent.json", json.loads((d / "order.json").read_text(encoding="utf-8"))
        f.write_text(json.dumps({**(json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}), str(job.get("round", 0)): {p["sku"]: [p["attrs"], p["cat"], p["tags"]] for p in o.get("products", [])}}, ensure_ascii=False), encoding="utf-8")
    with zipfile.ZipFile(out / "backup.zip", "w", zipfile.ZIP_DEFLATED) as z:              # برای اصلاح در نشستی دیگر؛ فقط ورودی‌ها
        for f in sorted(d.rglob("*")):
            if f.is_file() and "out" not in f.relative_to(d).parts: z.write(f, f"{d.name}/{f.relative_to(d)}")
    seen = dict.fromkeys(n.split("/")[-1] for n, _ in files)
    count = [many(lang, k, n) for k, n in have.items() if n and k not in ("long", "over")]; count = (" و " if lang == "fa" else " و").join(["، ".join(count[:-1])] * (len(count) > 1) + count[-1:])
    about = {**ABOUT[lang], "shop-content.pdf": (" و " if lang == "fa" else " و").join([x for k, x in SHOP[lang] if have.get(k)])}      # فقط همان که در این سفارش هست
    text = message(job, "revised" if job.get("round") else "deliver", count=count, files="\n".join([f"• {n}: {about[n]}" for n in seen] + ["• " + HAND[lang].format("، ".join(hand))] * bool(hand)), left=fa(max(left, 0)) if lang == "fa" else max(left, 0))
    (out / "message.txt").write_text(text + "\n", encoding="utf-8")
    print(f"آماده: {out / 'delivery.zip'} ({(out / 'delivery.zip').stat().st_size / 1048576:.1f} مگابایت، {fa(len(files))} فایل)\nپیام: {out / 'message.txt'}\nبرای خودت: {out / 'backup.zip'}"); return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]).resolve(), "--status" in sys.argv))
