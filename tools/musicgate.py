#!/usr/bin/env python3
"""موسیقی در صدای یک کلیپ هست یا نه — پیش از آنکه آن صدا «لحظه» شود (۱۴.۱).

۲۸ اکتبر: «از همه جا» ۸۵ در یوتیوب Content-ID خورد («Organ Variation — Hans Zimmer»، ۹:۲۲–۹:۵۵) و ۸۲ کامل
مسدود شد. آن بازه نه موسیقیِ بانک بود و نه گفتارِ گوینده: لحظه‌ای بود که کلیپِ منبع با **صدای خودش** پخش می‌شد،
و آن کلیپ زیرِ حرفش موسیقیِ فیلم داشت. هیچ سنجه‌ای نمی‌پرسید که در صدای کلیپ چه هست.

سنجه: گفتار زیروبمش را مدام می‌لغزانَد و میانِ جمله‌ها خالی است؛ موسیقی نُت‌هایش را نگه می‌دارد و مکث‌ها را پر
می‌کند. پس دو عدد، هر دو از طیف:
  tonal — سهمِ قاب‌های فعالی که دست‌کم دو قلهٔ طیفی‌شان ≥۲۵۰ میلی‌ثانیه سرِ یک بسامد مانده (نُتِ نگه‌داشته)؛
  fill  — سهمِ قاب‌هایی که انرژی دارند (گفتارِ تنها مکث دارد؛ زیرِ موسیقی مکث پر می‌شود).
خروجی JSON روی stdout. آستانه‌ها در musicVerdict، جدا از اندازه‌گیری.

`--voice گفتار باقی` (۲۴.۲): داوریِ دوم، پس از جداسازی — پرسشش دیگر «موسیقی هست؟» نیست، «چه‌قدرش مانده؟» است.
"""
import json
import sys
import wave

import numpy as np

SR = 16000


def readMono16k(path, clean=False):
    with wave.open(path, "rb") as w:
        sr, ch, sw, n = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
        raw = w.readframes(n)
    if sw != 2:
        raise ValueError("فقط WAVِ ۱۶ بیتی")
    x = np.frombuffer(raw, "<i2").astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(1)
    if clean and sr > SR:           # درون‌یابیِ خطی بالای ۸ کیلوهرتز را به پایین تا می‌زند؛ پیش از آن بریده می‌شود
        F = np.fft.rfft(x)
        F[int(len(F) * 7800.0 / (sr / 2.0)):] = 0
        x = np.fft.irfft(F, len(x)).astype(np.float32)
    if sr != SR:
        m = int(len(x) * SR / sr)
        x = np.interp(np.linspace(0, len(x) - 1, m), np.arange(len(x)), x).astype(np.float32)
    return x


def musicScan(x, t0=0.0, t1=None, win=1024, hop=512, sustain=8):
    a = int(t0 * SR)
    b = len(x) if t1 is None else min(len(x), int(t1 * SR))
    x = x[a:b]
    nf = max(0, (len(x) - win) // hop)
    if nf < sustain + 4:
        return {"sec": round(len(x) / SR, 1), "tonal": 0.0, "fill": 0.0, "frames": nf}
    w = np.hanning(win).astype(np.float32)
    idx = np.arange(win)[None, :] + hop * np.arange(nf)[:, None]
    S = np.abs(np.fft.rfft(x[idx] * w, axis=1)) + 1e-9
    db = 20 * np.log10(S)
    f = np.fft.rfftfreq(win, 1.0 / SR)
    band = (f >= 80) & (f <= 4000)
    e = 10 * np.log10((S[:, band] ** 2).sum(1) + 1e-12)
    act = e > np.percentile(e, 95) - 35
    d = db[:, band]
    # قله: بیشینهٔ محلی و ≥۱۲ دسی‌بل بالای میانهٔ همان قاب
    med = np.median(d, axis=1, keepdims=True)
    pk = (d > med + 12) & (d >= np.roll(d, 1, 1)) & (d >= np.roll(d, -1, 1))
    # نگه‌داشته: همان بسامد (±۱ خانه) در `sustain` قابِ پیشین هم قله بوده
    near = pk | np.roll(pk, 1, 1) | np.roll(pk, -1, 1)
    held = pk.copy()
    for k in range(1, sustain):
        held[k:] &= near[:-k]
    held[:sustain] = False
    tonalF = held.sum(1) >= 2
    na = max(1, int(act.sum()))
    return {"sec": round(len(x) / SR, 1), "frames": int(nf),
            "tonal": round(float((tonalF & act).sum()) / na, 3),
            "fill": round(float(act.mean()), 3)}


def musicVerdict(r, tonalMax=0.12, fillMax=0.97, tonalWithFill=0.08):
    """موسیقی ⇔ نُتِ نگه‌داشتهٔ زیاد؛ یا مکثی که هرگز خالی نمی‌شود **همراهِ** نُتِ نگه‌داشتهٔ کمتر. «پُر» به‌تنهایی نه —
    تکهٔ کوتاهی از گفتارِ پیوسته هم کم مکث دارد. سنجیده (۲۸ اکتبر): گفتارِ خالصِ گوینده ۰٫۰۵ / ۰٫۷۸؛ دو کلیپِ اینستاگرامی
    با موسیقیِ زمینه ۰٫۴۴ / ۰٫۹۴ و ۰٫۴۵ / ۱٫۰ — یکی همان که Content-ID خورد."""
    why = []
    t, f = r.get("tonal", 0), r.get("fill", 0)
    if t > tonalMax:
        why.append("نُتِ نگه‌داشته در %d٪ قاب‌ها (سقف %d٪)" % (round(t * 100), round(tonalMax * 100)))
    elif f > fillMax and t > tonalWithFill:
        why.append("مکث‌ها پر است (%d٪) و نُتِ نگه‌داشته %d٪" % (round(f * 100), round(t * 100)))
    return {"music": bool(why), "why": "؛ ".join(why)}


def heldNotes(x, win=2048, hop=512, sustain=10, tol=8.0, rel=0.015):
    """سهمِ قاب‌های فعالی که دست‌کم دو قله‌شان ۳۲۰ میلی‌ثانیه سرِ همان بسامد مانده — با بسامدِ **دقیق** (سهمی)، نه شمارهٔ خانه.

    سنجهٔ بالا یک خانه (۱۵٫۶ هرتز) جابه‌جایی را «همان نُت» می‌شمارد و واکهٔ آرامِ گفتارِ خالص از آن می‌گذرد: گفتارِ جداشدهٔ ۲۴
    لحظهٔ کنارگذاشته ۰٫۱۴ تا ۰٫۴۴ گرفت (سقف ۰٫۱۲). این یکی به همان گفتارها ۰ تا ۰٫۰۱۸ می‌دهد و به آواز ۰٫۰۷ تا ۰٫۲۱."""
    nf = max(0, (len(x) - win) // hop)
    if nf < sustain + 4:
        return 0.0
    w = np.hanning(win).astype(np.float32)
    db = 20 * np.log10(np.abs(np.fft.rfft(x[np.arange(win)[None, :] + hop * np.arange(nf)[:, None]] * w, axis=1)) + 1e-9)
    df = SR / float(win)
    a, b = int(np.ceil(80 / df)), int(4000 / df)
    d, lo, hi = db[:, a:b], db[:, a - 1:b - 1], db[:, a + 1:b + 1]
    pk = (d >= lo) & (d >= hi) & (d > np.median(d, axis=1, keepdims=True) + 12)
    den = lo - 2 * d + hi
    den[np.abs(den) < 1e-6] = 1e-6
    f = (np.arange(a, b)[None, :] + np.clip(0.5 * (lo - hi) / den, -0.5, 0.5)) * df
    e = 10 * np.log10((10 ** (d / 10)).sum(1) + 1e-12)
    act = e > np.percentile(e, 95) - 35
    fr = [f[i][pk[i]] for i in range(nf)]
    n = 0
    for i in range(sustain, nf):
        g = fr[i]
        for k in range(1, sustain):
            if len(g) < 2 or not len(fr[i - k]):
                g = g[:0]
                break
            g = g[np.abs(fr[i - k][None, :] - g[:, None]).min(1) <= np.minimum(tol, rel * g)]
        n += len(g) >= 2 and bool(act[i])
    return round(n / float(max(1, int(act.sum()))), 3)


def voiceScan(v, rest):
    """گفتارِ جداشده و باقی‌مانده‌اش. همه نسبت به بلندیِ خودِ گفتار (dB):
      voice — بلندیِ گفتار (dBFS)؛  bed — بلندیِ هرچه جدا شد؛
      left  — موسیقیِ مانده در گفتار: کفِ صدا در مکث‌ها (صدکِ ۵ِ قاب‌ها)، یا برای گفتارِ بی‌مکث کرانی از روی `bed`
              (در ۲۴ مخلوطِ معلوم جداسازی همیشه بیش از ۸ دسی‌بل از موسیقی کم کرد)؛  sung — نُتِ نگه‌داشته در خودِ گفتار."""
    lev = lambda x: 10 * np.log10((x[np.arange(1024)[None, :] + 512 * np.arange((len(x) - 1024) // 512)[:, None]] ** 2).mean(1) + 1e-12)
    lv, lm = lev(v), lev(rest)
    voice = 10 * np.log10((10 ** (lv[lv > np.percentile(lv, 95) - 20] / 10)).mean())
    bed = 10 * np.log10((10 ** (lm / 10)).mean()) - voice
    return {"voice": round(float(voice), 1), "bed": round(float(bed), 1), "sung": heldNotes(v),
            "left": round(float(min(np.percentile(lv, 5) - voice, bed - 8)), 1)}


def voiceVerdict(r, voiceMin=-35.0, bedMax=6.0, sungMax=0.035, leftMax=-28.0):
    """چهار پرسش، و هر کدام یک «نه»ِ جدا با علتِ خودش. شک یعنی نه: ویدئوی مسدود برنمی‌گردد."""
    if r["voice"] < voiceMin:
        return {"music": True, "why": "گفتاری در صدای کلیپ نبود"}
    if r["bed"] > bedMax:
        return {"music": True, "why": "موسیقی %.0f دسی‌بل از گفتار بلندتر است" % r["bed"]}
    if r["sung"] > sungMax:
        return {"music": True, "why": "آواز است، نه گفتار (نُتِ نگه‌داشته %.0f٪)" % (r["sung"] * 100)}
    if r["left"] > leftMax:
        return {"music": True, "why": "موسیقی در گفتار مانده (%.0f دسی‌بل زیرِ گفتار؛ حدّ %.0f)" % (-r["left"], -leftMax)}
    return {"music": False, "why": ""}


def main(argv):
    if argv[1] == "--voice":
        r = voiceScan(readMono16k(argv[2], True), readMono16k(argv[3], True))
        r.update(voiceVerdict(r))
        print(json.dumps(r, ensure_ascii=False))
        return
    path = argv[1]
    t0 = float(argv[2]) if len(argv) > 2 else 0.0
    t1 = float(argv[3]) if len(argv) > 3 else None
    r = musicScan(readMono16k(path), t0, t1)
    r.update(musicVerdict(r))
    print(json.dumps(r, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv)
