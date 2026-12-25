/* ══ آزمونِ ۲۳.۰ — فایلِ جانبیِ گلدوز: موسیقی از تبدیل نمی‌گذرد، فایل به تلگرام می‌رسد، و نرسیدنش گفته می‌شود ══
 * خواستهٔ ۵ نوامبر («گزینهٔ ۲»): برای هر قسمتِ تازه یک MP3ِ جدا با صدای رضوی و گلدوز در تلگرام. ۲۵ دسامبر سنجیده شد: ۳۸ فایلِ رضوی
 * رسیده، از ۳۱ فایلِ گلدوز **هیچ‌کدام** — ۳۰ تا «ردِ کیفیت» (سقفی سخت‌گیرتر از نمونه‌ای که خودش پسندید)، یکی «رهاشده» (تکهٔ آخرِ ۶۴
 * کیلوبایتی). و هر ۳۱ تا موسیقی را هم از تبدیل گذرانده بودند، چون مبنای گلدوز گامِ ثابت است و رانر نقشهٔ موسیقی را فقط با هدفِ هرتزی
 * می‌خواند. درسِ ۱۲۹ با صدای رضوی هم فقط نیمهٔ دومِ درس بود. روی ۲۲.۹ سرخ است. */
require('./lib/root.js');
const fs = require('fs'), os = require('os'), path = require('path');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const quiet = fn => { const o = console.log; console.log = () => {}; try { return fn(); } finally { console.log = o; } };

console.log('=== ۱) رانر: گامِ ثابت، موسیقیِ دست‌نخورده، صدای دوم، کیفیتِ گفتارِ همان فایل ===');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v230-'));
const code = `
import sys, os, json, shutil, wave
sys.path.insert(0, ${JSON.stringify(path.resolve('tools'))})
sys.dont_write_bytecode = True
import numpy as np, voicebridge as v
os.chdir(${JSON.stringify(tmp)})
sr = 24000
rng = np.random.default_rng(5)
def voice(sec, f, cracks=()):                       # هجاهای ناهمسان با زیروبمِ f؛ cracks = ثانیه‌های «شکستن» (۱۲۰ میلی‌ثانیه، ۱٫۹ برابر)
    n = int(sec * sr); hz = np.full(n, float(f))
    for c in cracks: hz[int(c * sr):int((c + 0.12) * sr)] = f * 1.9
    ph = 2 * np.pi * np.cumsum(hz) / sr
    env = np.full(n, 0.25); i = 0
    while i < n:
        a, g = int(sr * rng.uniform(0.25, 0.6)), int(sr * rng.uniform(0.05, 0.2))
        k = min(a, n - i); env[i:i + k] = 0.25 + 0.75 * np.hanning(max(2, k))[:k]; i += a + g
    return (0.3 * env * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph))).astype(np.float32)
def music(sec, k=1.0):
    t = np.arange(int(sec * sr)) / sr
    return (0.12 * k * (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 554 * t) + np.sin(2 * np.pi * 659 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t))).astype(np.float32)
CR = (2.0, 4.0, 6.0, 8.0)
def build(cracks):
    global rng
    rng = np.random.default_rng(5)
    return np.concatenate([music(4), voice(10, 148, cracks), voice(6, 200), music(4), voice(10, 148)])
SEGS = [[0, 4, "m"], [4, 14, "t"], [14, 20, "t"], [20, 24, "m"], [24, 34, "t"]]
out = {}
# ── گروه‌ها با گامِ ثابت
x = build(())
g = v.voiceGroups(SEGS, x, sr, None, fixed=0)
out["groups"] = g["groups"]; out["assign"] = g["assign"]
out["one"] = v.voiceGroups([[4, 14, "t"], [24, 34, "t"]], x, sr, None, fixed=-0.5)["groups"]
nz = (np.random.default_rng(1).standard_normal(len(x)) * 0.0).astype(np.float32)
q = v.voiceGroups(SEGS, nz, sr, None, fixed=0)
out["silent"] = None if q is None else [q["groups"], len(q["speech"])]
out["none"] = v.voiceGroups(SEGS, x, sr, None) is None
# ── کلِ runOne با «آزمایشگاهِ» ساختگی: همان گفتار، ۰٫۸۵ ثانیه جلوتر، با رنگِ دیگر — و موسیقی هم خراب می‌شود، مثلِ RVC
real = v.subprocess.check_call
calls = []
state = {"crackOut": False}
def fake(args, *a, **k):
    if len(args) > 1 and str(args[1]).endswith("voicelab.py"):
        A = list(args); src = A[A.index("--src") + 1]; o = A[A.index("--out") + 1]
        calls.append(A[A.index("--rvc-pitch") + 1])
        y, s2 = v.readMono(src)
        if state["crackOut"]:
            y = rs(build(CR), sr, s2)[:len(y)]
        y = np.tanh(4 * y) * 0.5
        c = int(0.85 * s2); y = np.concatenate([y[c:], np.zeros(c, dtype=np.float32)]).astype(np.float32)
        os.makedirs(o, exist_ok=True); v.writeMono(os.path.join(o, "rvc-x.wav"), y, s2); return 0
    return real(args, *a, **k)
v.subprocess.check_call = fake
v.grab = lambda u, d: bool(shutil.copy(u, d)) if u and os.path.exists(u) else False
v.ensureRelease = lambda: {}
ups = {}
def up(rel, p, name): shutil.copy(p, "up-" + str(len(ups)) + os.path.splitext(name)[1]); ups[name] = "up-" + str(len(ups)) + os.path.splitext(name)[1]; return "https://r/" + name
v.uploadAsset = up
v.saveMap = lambda mp: None
open("model.pth", "wb").write(b"x")
def run(key, xs, segs, params):
    for d in ("vb", "vblab", "vblab-g1", "vblab-q"): shutil.rmtree(d, ignore_errors=True)
    ups.clear(); del calls[:]
    v.writeMono("ep.wav", xs, sr)
    mp = {"items": {}}
    it = {"key": key, "speaker": "spk-1g0r95d", "status": "در انتظار", "audio": [{"url": "ep.wav", "name": "ep.wav"}], "model": {"pth": "model.pth"},
          "params": params, "segs": segs, "qNoRetry": True, "hx": "soft"}
    so, sys.stdout = sys.stdout, open(os.devnull, "w")
    se, sys.stderr = sys.stderr, open(os.devnull, "w")
    try: rc = v.runOne(it, mp)
    finally: sys.stdout, sys.stderr = so, se
    return rc, mp["items"].get(key), list(calls), dict(ups)
def rs(z, a, b):                                    # تغییرِ نرخ با درون‌یابی، فقط برای همین آزمون
    if a == b: return z
    return np.interp(np.arange(int(len(z) * b / a)) * (a / float(b)), np.arange(len(z)), z).astype(np.float32)
def nc(a, b):
    a = a - a.mean(); b = b - b.mean(); return float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-12))
def mus(f, xs, a, b):                                # بیشترین هم‌خوانی در ±۱۰ میلی‌ثانیه (محدودگرِ بلندی ۵ میلی‌ثانیه جابه‌جا می‌کند)
    y, s2 = v.readMono(f); y = rs(y, s2, sr); i, j = int((a + .5) * sr), int((b - .5) * sr)
    return max(nc(xs[i:j], y[i + d:j + d]) for d in range(-240, 241, 4))
P = {"pitch": "0", "qCrackPerMin": "4.1", "qJitterSt": "0.18", "qShimmerDb": "3.3"}
rc, rec, cs, u = run("variety:122", x, SEGS, P)
wavs = [f for n, f in u.items() if n.endswith(".wav") and "-ab" not in n]
out["run"] = {"rc": rc, "pitches": cs, "mix": (rec or {}).get("mix"), "conv": (rec or {}).get("musicConverted"), "auto": (rec or {}).get("pitchAuto"),
              "by": ((rec or {}).get("quality") or {}).get("by"), "src": ((rec or {}).get("quality") or {}).get("src"), "fail": (rec or {}).get("qualityFail"),
              "mus": [mus(wavs[0], x, 0, 4), mus(wavs[0], x, 20, 24)] if wavs else None, "sec": (rec or {}).get("seconds")}
state["crackOut"] = True
rc, rec, cs, u = run("variety:123", x, SEGS, P)
out["crackOut"] = (rec or {}).get("qualityFail")
xc = build(CR); state["crackOut"] = False
rc, rec, cs, u = run("variety:124", xc, SEGS, P)
out["crackSrc"] = [(rec or {}).get("qualityFail"), ((rec or {}).get("quality") or {}).get("crackPerMin")]
rc, rec, cs, u = run("special:129", x[int(20 * sr):], SEGS, P)
out["half"] = [rc, rec, len(cs), len(u)]
rc, rec, cs, u = run("special:131", x, SEGS, {"pitch": "-12", "targetHz": "106.9"})
out["target"] = [cs, (rec or {}).get("mix", {}).get("speechSec"), ((rec or {}).get("pitchAuto") or {}).get("by")]
# ── سنجهٔ گفتار: موسیقی شکستنِ صدا نیست
v.writeMono("q.wav", build(CR), sr)
out["qAll"] = v.qualityScan("q.wav")["crackPerMin"]; a = v.qualityScan("q.wav", spans=[(24, 34)]); out["qSpan"] = [a["crackPerMin"], a["sec"]]
b = v.qualityScan("q.wav", spans=[(4, 14)]); out["qSpan2"] = [len(b["cracks"]), b["sec"], b["crackPerMin"]]
# ── بُرش: بی تکهٔ ریز
cap = 4 * 1048576; sp = []
for nb in (2 * cap + 64000, cap + 100, cap - 44, 3 * cap - 10):
    with wave.open("s.wav", "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(40000); w.writeframes(bytes(nb - nb % 2))
    ps = v.splitWav("s.wav", cap); sz = [os.path.getsize(p) for p in ps]
    sp.append([len(ps), min(sz), max(sz), abs(sum(v.wavSeconds(p) for p in ps) - v.wavSeconds("s.wav")) < 0.001])
out["split"] = sp
# ── صف: ردیفِ برگشته تا خروجیِ تازه نیامده انجام‌نشده است
R = lambda at: {"items": {"variety:122": {"urls": ["u"], "at": at}}}
I = {"items": [{"key": "variety:122", "status": "در انتظار", "audio": [1], "model": {"pth": "p"}, "redoAfter": "2026-12-25T14:00:00Z"}]}
J = {"items": [dict(I["items"][0])]}; J["items"][0].pop("redoAfter")
out["pend"] = [len(v.pending(I, R("2026-12-25T11:24:00Z"))), len(v.pending(I, R("2026-12-25T14:30:00Z"))), len(v.pending(J, R("2026-12-25T11:24:00Z")))]
print(json.dumps(out, default=float))
`;
let R = {};
try { R = JSON.parse(require('child_process').execFileSync('python3', ['-c', code], { maxBuffer: 1 << 26 }).toString().trim().split('\n').pop()); }
catch (e) { console.log(String(e.stderr || e.message).slice(-1500)); }
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
const G = R.groups || [];
ok('۱.۱ گامِ ثابت: گروهِ بزرگ‌تر همان گامِ مبنا (۰)، صدای دوم (۲۰۰ هرتز) به همان محدودهٔ صدای اول (−۵)',
   G.length === 2 && G[0].pitch === 0 && Math.abs(G[0].hz - 148) < 6 && G[1].pitch === -5 && (R.assign || []).join() === '0,1,0', JSON.stringify(G) + ' ' + R.assign);
ok('۱.۲ یک صدا ⇒ یک گروه، و گامِ کسری همان می‌ماند', (R.one || []).length === 1 && R.one[0].pitch === -0.5, JSON.stringify(R.one));
ok('۱.۳ زیروبم سنجیده نشد ⇒ یک گروه با همان گام؛ جای موسیقی باز هم معلوم است', !!R.silent && R.silent[0].length === 1 && R.silent[0][0].pitch === 0 && R.silent[1] === 3, JSON.stringify(R.silent));
ok('۱.۴ نه هدف، نه گامِ ثابت ⇒ گروه‌بندی نمی‌شود', R.none === true);
const Q = R.run || {};
ok('۱.۵ قسمتِ گلدوز: دو تبدیل (۰ و −۵) و چیدن', Q.rc === 0 && (Q.pitches || []).join() === '0,-5' && !!Q.mix && Q.mix.alignCorr > 0.6 && Math.abs(Q.sec - 34) < 0.2, JSON.stringify(Q));
ok('۱.۶ موسیقیِ فایلی که او می‌شنود، موسیقیِ خودِ قسمت است', !!Q.mus && Q.mus[0] > 0.98 && Q.mus[1] > 0.98 && !Q.conv, JSON.stringify(Q.mus));
ok('۱.۷ گامِ ثابت «گامِ خودکار» معرفی نمی‌شود (سدِ گام و کپشن از همان می‌خوانند)', !!Q.rc === false && Q.auto == null && Q.mix && Q.mix.groups.length === 2);
ok('۱.۸ کیفیت از گفتارِ فایلِ نهایی سنجیده می‌شود، کنارِ عددِ صدای خودِ قسمت', Q.by === 'speech' && !!Q.src && Q.src.crackPerMin != null, JSON.stringify([Q.by, Q.src]));
ok('۱.۹ شکستنی که **تبدیل** افزود ⇒ ایراد', /شکستن/.test(String(R.crackOut)), String(R.crackOut));
ok('۱.۱۰ همان شکستن در صدای خودِ قسمت ⇒ ایرادِ تبدیل نیست', !!R.crackSrc && !R.crackSrc[0] && R.crackSrc[1] > 4.1, JSON.stringify(R.crackSrc));
ok('۱.۱۱ نیمهٔ قسمت تبدیل نمی‌شود، آپلود نمی‌شود، و ردیف بسته نمی‌شود', !!R.half && R.half[0] === 1 && !R.half[1] && R.half[2] === 0 && R.half[3] === 0, JSON.stringify(R.half));
ok('۱.۱۲ راهِ رضوی (هدفِ هرتزی) همان است: دو گروه، دو گام، چیدن', !!R.target && R.target[0].length === 2 && Number(R.target[0][0]) < -3 && R.target[1] > 20 && R.target[2] === 'speech-only', JSON.stringify(R.target));
ok('۱.۱۳ سنجهٔ کیفیت فقط بازهٔ گفتار را می‌شمرد', R.qSpan && R.qSpan[0] === 0 && Math.abs(R.qSpan[1] - 10) < 0.1 && R.qSpan2[0] === 4 && R.qSpan2[2] > 20 && R.qAll > 0, JSON.stringify([R.qAll, R.qSpan, R.qSpan2]));
ok('۱.۱۴ بُرش: هیچ تکه‌ای زیرِ کفِ موتور یا بالای سقف نیست و چیزی گم نمی‌شود',
   (R.split || []).length === 4 && R.split.every(s => s[1] > 200000 && s[2] <= 4 * 1048576 && s[3]) && R.split[2][0] === 1, JSON.stringify(R.split));
ok('۱.۱۵ ردیفِ برگشته به صف: خروجیِ کهنه «انجام‌شده» نیست، خروجیِ تازه هست، و ردیفِ عادی مثلِ قبل', (R.pend || []).join() === '1,0,0', JSON.stringify(R.pend));

console.log('=== ۲) درخواستِ تازه: سقف از همان نمونه‌ای که او پسندید ===');
const store0 = {}; ['vbrRead_', 'vbrSave_', 'vbrMapCached_', 'vbrModel_', 'personaPitch_', 'vbrAudio_', 'vbrSegs_', 'driveShareOn_', 'ghKick_', 'vbrStyleHz_'].forEach(k => { store0[k] = global[k]; });
{
  let saved = null;
  global.vbrRead_ = () => ({ items: [] }); global.vbrSave_ = d => { saved = d; return true; }; global.vbrMapCached_ = () => ({});
  global.vbrModel_ = () => ({ ok: true, pth: 'p', index: 'i' }); global.personaPitch_ = () => ({ pitch: '-2', src: 'هدف', targetHz: '158' });
  global.vbrAudio_ = () => [{ id: 'A1', name: 'a.wav' }]; global.vbrSegs_ = () => []; global.driveShareOn_ = () => true; global.ghKick_ = () => true; global.vbrStyleHz_ = () => '';
  vbrAsk_('variety', 123, 'F', 'spk-1g0r95d', 'آ'); const g1 = saved.items[0].params;
  vbrAsk_('special', 131, 'F', 'razavi', 'آ'); const r1 = saved.items[0].params;
  CFG.VBR_REPLACE = true; vbrAsk_('variety', 124, 'F', 'spk-1g0r95d', 'آ'); const g2 = saved.items[0].params; CFG.VBR_REPLACE = false;
  Object.keys(store0).forEach(k => { global[k] = store0[k]; });
  ok('۲.۱ گلدوز: ۴٫۱ شکستن در دقیقه و ۳٫۳ دسی‌بل (نمونهٔ پسندیده خودش ۴٫۰۷ و ۳٫۲۷ بود)', g1.qCrackPerMin === '4.1' && g1.qShimmerDb === '3.3' && g1.qJitterSt === '0.18', JSON.stringify(g1));
  ok('۲.۲ رضوی همان سقفِ عمومی', r1.qCrackPerMin === '2.5' && r1.qShimmerDb === '2.8', JSON.stringify(r1));
  ok('۲.۳ اگر خروجی جای صدای منتشرشده بنشیند، سقفِ سخت‌گیر می‌ماند', g2.qCrackPerMin === '2.5' && g2.qShimmerDb === '2.8', JSON.stringify(g2));
}

console.log('=== ۳) برداشت: فایل می‌رسد و ایرادش گفته می‌شود ===');
const was = global.__STUB, kicks = [], sent = [];
let map = {};
const wav = n => { const a = new Array(n).fill(0); 'RIFF'.split('').forEach((c, i) => { a[i] = c.charCodeAt(0); }); 'WAVE'.split('').forEach((c, i) => { a[8 + i] = c.charCodeAt(0); }); return a; };
global.__STUB = function (url) {
  if (url.indexOf('docs/voice-renders.json') !== -1) return { code: 200, text: JSON.stringify({ items: map }) };
  if (/r\.test\/.*\.wav$/.test(url)) return { code: 200, bytes: wav(5000), mime: 'audio/wav' };
  if (/r\.test\/.*\.mp3$/.test(url)) return { code: 200, bytes: new Array(4000).fill(1), mime: 'audio/mpeg' };
  const m = url.match(/actions\/workflows\/([^/]+)\/dispatches/);
  if (m) { kicks.push(decodeURIComponent(m[1])); return { code: 204, text: '' }; }
  return was ? was(url) : { code: 404, text: '' };
};
const keep = {}; ['tgEnabled_', 'tgChat_', 'tgApi_', 'vbrSpeakerNames_', 'vbrSpeakerRows_', 'ghToken_'].forEach(k => { keep[k] = global[k]; });
global.tgEnabled_ = () => true; global.tgChat_ = () => '1'; global.ghToken_ = () => 'ghp_test';
global.tgApi_ = (m, p) => { sent.push({ m, cap: String(p.caption || p.text || '') }); return { ok: true }; };
global.vbrSpeakerNames_ = () => ({ 'spk-1g0r95d': 'محمد تقی پور گلدوز', razavi: 'بهروز رضوی' });
const minB = CFG.VBR_MIN_BYTES; CFG.VBR_MIN_BYTES = 1000;
const root = global.__ROOT_FOLDER;
const put = (fold, name) => fold.createFile(Utilities.newBlob('RIFF....WAVE', 'audio/wav', name));
const day = n => Utilities.formatDate(new Date(Date.now() - n * 86400000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
const iso = ms => new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, 'Z');
const SG = [[0, 18, 'm'], [18, 400, 't'], [400, 410, 'm'], [410, 681, 't']];
const seed = items => { const d = vbrRead_(); d.items = items; quiet(() => vbrSave_(d)); _vbrMapMemo = null; };
const row = k => vbrRead_().items.filter(x => x.key === k)[0] || {};
const f122 = DriveApp.__register('E122', 'قسمت ۱۲۲'), w122 = put(f122, 'از همه جا — قسمت 0122 — ت — کامل.wav');
const gold = (ep, extra) => Object.assign({ key: 'variety:' + ep, show: 'variety', ep: String(ep), title: 'ت', folderId: 'E122', speaker: 'spk-1g0r95d', status: 'در انتظار', at: day(0), tries: 0,
  audio: [{ id: w122.getId(), name: w122.getName() }], model: { pth: 'p' }, params: { pitch: '0', qCrackPerMin: '2.5', qShimmerDb: '2.8' }, segs: SG }, extra || {});
const hit = (k, extra) => Object.assign({ urls: ['https://r.test/' + k + '.wav'], mp3: { url: 'https://r.test/' + k + '.mp3', bytes: 4000 }, seconds: 681, minutes: 12, pitch: '0', at: iso(0) }, extra || {});
{
  seed([gold(123)]); map = { 'variety:123': hit('a123', { mix: { alignCorr: 0.85 }, qualityFail: 'شکستنِ صدا 4.9 بار در دقیقه (سقف 4.1)' }) };
  const i1 = quiet(() => vbrIngest_(null)), r1 = row('variety:123');
  ok('۳.۱ وارسی ایراد گرفت ⇒ فایل باز هم به تلگرام می‌رسد و ردیف بسته است', i1.told === 1 && sent.length === 1 && sent[0].m === 'sendAudio' && r1.status === 'رسید' && r1.told === true, JSON.stringify([i1.told, sent.map(s => s.m), r1.status]));
  ok('۳.۲ و همان ایراد در کپشنِ خودش، با جای نوشتنِ نظر', /وارسیِ خودکار/.test(sent[0].cap) && /شکستنِ صدا/.test(sent[0].cap) && /ایرادِ فایلِ جانبی/.test(sent[0].cap), sent[0].cap.slice(0, 600));
  ok('۳.۳ کپشن زیرِ سقفِ تلگرام', sent[0].cap.replace(/<[^>]+>/g, '').length <= 1000, String(sent[0].cap.length));
  sent.length = 0; seed([gold(124)]); map = { 'variety:124': hit('a124', { mix: { alignCorr: 0.85 } }) };
  quiet(() => vbrIngest_(null));
  ok('۳.۴ فایلِ سالم هیچ هشداری ندارد', sent.length === 1 && !/وارسیِ خودکار|⚠️ موسیقی/.test(sent[0].cap) && row('variety:124').told === true);
  sent.length = 0; seed([gold(125)]); map = { 'variety:125': hit('a125', { musicConverted: true }) };
  quiet(() => vbrIngest_(null));
  ok('۳.۵ موسیقی از تبدیل گذشته بود ⇒ گفته می‌شود', sent.length === 1 && /موسیقیِ این فایل هم از تبدیل/.test(sent[0].cap));
  sent.length = 0; CFG.VBR_REPLACE = true; seed([gold(126)]); map = { 'variety:126': hit('a126', { mix: { alignCorr: 0.85 }, qualityFail: 'شکستنِ صدا 4.9 بار در دقیقه (سقف 2.5)' }) };
  quiet(() => vbrIngest_(null)); CFG.VBR_REPLACE = false;
  ok('۳.۶ ولی اگر خروجی جای صدای منتشرشده بنشیند، ردشده نمی‌رود (۱۳.۱)', sent.length === 0 && row('variety:126').status === 'ردِ کیفیت' && row('variety:126').told === false);
  global.tgApi_ = () => { throw new Error('قطع'); }; global.tgSend_ = (k => { keep.tgSend_ = k; return () => { throw new Error('قطع'); }; })(global.tgSend_);
  seed([gold(127)]); map = { 'variety:127': hit('a127', { mix: { alignCorr: 0.85 } }) };
  const i7 = quiet(() => vbrIngest_(null)), r7 = row('variety:127');
  ok('۳.۷ تلگرام نرفت ⇒ علت روی خودِ ردیف و در یادداشتِ ایمیلِ ۱۰', r7.status === 'رسید' && r7.told === false && !!r7.toldWhy && i7.got[0].told === false && i7.got[0].how === r7.toldWhy, JSON.stringify([r7.told, r7.toldWhy, i7.got[0].how]));
  global.tgSend_ = keep.tgSend_; global.tgApi_ = (m, p) => { sent.push({ m, cap: String(p.caption || p.text || '') }); return { ok: true }; };
}

console.log('=== ۴) خروجیِ معیوبِ همین روزها یک بار از نو ساخته می‌شود ===');
{
  sent.length = 0; kicks.length = 0;
  const f129 = DriveApp.__register('E129', 'قسمت ۱۲۹');
  const h1 = put(f129, 'درس‌نامه — کتاب — قسمت 129 — شواهد کامل — یکجا 1 از 2.wav'), h2 = put(f129, 'درس‌نامه — کتاب — قسمت 129 — شواهد کامل — یکجا 2 از 2.wav');
  const o122 = put(f122, 'قسمت 122 — با صدای گلدوز.wav'), o129 = put(f129, 'قسمت 129 — با صدای رضوی.wav'), o121 = put(f122, 'قسمت 121 — با صدای گلدوز.wav');
  const raz = (ep, extra) => Object.assign(gold(ep), { key: 'special:' + ep, show: 'special', speaker: 'razavi', status: 'رسید', params: { pitch: '-12', targetHz: '106.9' } }, extra);
  seed([
    gold(121, { status: 'ردِ کیفیت', doneAt: day(13), seconds: 624, outId: o121.getId(), qualityWhy: 'شکستن' }),
    raz(129, { folderId: 'E129', audio: [{ id: h2.getId(), name: h2.getName() }], doneAt: day(2), seconds: 340, outIds: [o129.getId()] }),
    raz(130, { doneAt: day(0), seconds: 680, outId: 'X' }),
    gold('74-نمونه', { status: 'رسید', doneAt: day(0), seconds: 300 }),
    gold(122, { status: 'ردِ کیفیت', doneAt: day(0), seconds: 677, outIds: [o122.getId()], qualityWhy: 'شکستنِ صدا 4.0 بار در دقیقه (سقف 2.5)' })
  ]);
  const old = { at: iso(-7200000) };
  map = { 'variety:121': hit('b121', old), 'special:129': hit('b129', Object.assign({ mix: { alignCorr: 0.83 }, seconds: 340 }, old)), 'special:130': hit('b130', Object.assign({ mix: { alignCorr: 0.84 } }, old)),
          'variety:74-نمونه': hit('b74', old), 'variety:122': hit('b122', old) };
  _vbrMapMemo = null;
  quiet(() => vbrCollectHourly());
  const a = row('variety:122'), b = row('special:129');
  ok('۴.۱ ۱۲۲ (موسیقیِ تبدیل‌شده) و درسِ ۱۲۹ (نیمهٔ درس) به صف برگشتند — و همان ساعت خروجیِ کهنه‌شان برداشته نشد', a.status === 'در انتظار' && a.redo === 'music' && b.status === 'در انتظار' && b.redo === 'half' && sent.length === 0,
     JSON.stringify([a.status, a.redo, b.status, b.redo, sent.length]));
  ok('۴.۲ قدیمی‌تر از چند روز، سالم، و نمونه دست نخوردند', row('variety:121').status === 'ردِ کیفیت' && row('special:130').status === 'رسید' && row('variety:74-نمونه').status === 'رسید' && !row('special:130').redo);
  ok('۴.۳ درسِ ۱۲۹ حالا هر دو نیمه را دارد، به ترتیب', b.audio.map(x => x.id).join() === [h1.getId(), h2.getId()].join() && b.audio.every(x => /id=/.test(x.url)), JSON.stringify(b.audio));
  ok('۴.۴ صوت‌ها برای رانر بازند و رانرِ پل صدا زده شد', [w122, h1, h2].every(f => f.getSharingAccess() === 'ANYONE_WITH_LINK') && kicks.filter(k => k === String(CFG.GH_VBR_WF || 'voice-bridge.yml')).length >= 1, JSON.stringify(kicks));
  ok('۴.۵ فایل‌های پیشین پاک نشدند؛ نامشان می‌گوید چرا کنار رفتند', !o122._trashed && !o129._trashed && /موسیقی هم تبدیل شده، کنار رفت/.test(o122.getName()) && /ناقص، کنار رفت/.test(o129.getName()) && /\.wav$/.test(o122.getName()) && !/کنار رفت/.test(o121.getName()),
     o122.getName() + ' | ' + o129.getName());
  ok('۴.۶ سقفِ تازهٔ گلدوز روی همان ردیف؛ رضوی همان', a.params.qCrackPerMin === '4.1' && !a.qualityWhy && b.params.targetHz === '106.9' && !b.params.qCrackPerMin);
  _vbrMapMemo = null; const again = quiet(() => vbrRedoBad_(null));
  ok('۴.۷ بارِ دوم هیچ‌کدام برنمی‌گردد', again === 0 && row('variety:122').redoAfter === a.redoAfter);
  ok('۴.۸ «چند روز است بی‌پاسخ» از روزِ برگشت شمرده می‌شود، نه از درخواستِ نخست', (() => { const d = vbrRead_(); d.items.forEach(x => { x.at = day(9); }); quiet(() => vbrSave_(d)); return vbrStuckDays_() === 0; })());
  map['variety:122'] = hit('c122', { mix: { alignCorr: 0.85 }, at: iso(60000) }); map['special:129'] = hit('c129', { mix: { alignCorr: 0.85 }, at: iso(60000) }); _vbrMapMemo = null;
  const i2 = quiet(() => vbrIngest_(null));
  const c129 = sent.filter(s => /درس|129|۱۲۹/.test(s.cap) && /رضوی/.test(s.cap))[0], c122 = sent.filter(s => /گلدوز/.test(s.cap))[0];
  ok('۴.۹ خروجیِ تازهٔ هر دو رسید و به تلگرام رفت', i2.told === 2 && row('variety:122').told === true && row('special:129').told === true && !!c129 && !!c122, JSON.stringify([i2.told, sent.length]));
  ok('۴.۱۰ کپشنِ درسِ ۱۲۹ می‌گوید این نسخهٔ کامل است؛ ۱۲۲ چیزی اضافه ندارد', /نسخهٔ کاملِ قسمت است/.test(c129.cap) && !/نسخهٔ کامل/.test(c122.cap));
  _vbrMapMemo = null; quiet(() => vbrRedoBad_(null));
  ok('۴.۱۱ پس از تحویل هم دیگر برنمی‌گردد', row('variety:122').status === 'رسید' && row('special:129').status === 'رسید');
  /* و اگر ساختِ دوم هم معیوب درآید، حلقه نمی‌شود: یک بار، بعد با هشدار تحویل. */
  seed([gold(122, { redo: 'music', redoAt: day(0), redoAfter: iso(0) })]); map = { 'variety:122': hit('d122', { musicConverted: true, at: iso(60000) }) }; sent.length = 0;
  quiet(() => vbrIngest_(null)); _vbrMapMemo = null; const loop = quiet(() => vbrRedoBad_(null));
  ok('۴.۱۲ ساختِ دومِ معیوب: با هشدار تحویل می‌شود و دوباره به صف نمی‌رود', loop === 0 && row('variety:122').status === 'رسید' && sent.length === 1 && /از تبدیلِ صدا گذشته/.test(sent[0].cap), JSON.stringify([loop, row('variety:122').status, sent.length]));
}

console.log('=== ۵) سطرِ روزانه می‌گوید چه چیزی به او رسید ===');
{
  const pr = (key, name, side) => { const v = new Array(PERSONA_HEADERS.length).fill(''); v[PC.KEY - 1] = key; v[PC.NAME - 1] = name; v[PC.ON - 1] = 'بله'; v[PC.SIDE - 1] = side || ''; return v; };
  let rows = [pr('razavi', 'بهروز رضوی'), pr('spk-1g0r95d', 'گلدوز')];
  global.vbrSpeakerRows_ = () => rows;
  const done = (ep, st, d, extra) => gold(ep, Object.assign({ status: st, doneAt: day(d) }, extra));
  const base = [done(118, 'رسید', 25), done(119, 'ردِ کیفیت', 22, { qualityWhy: 'شکستن' }), done(120, 'ردِ کیفیت', 9), done(121, 'ردِ کیفیت', 6, { qualityWhy: 'شکستنِ صدا 3.0' }),
    Object.assign(done(130, 'رسید', 1), { key: 'special:130', show: 'special', speaker: 'razavi' })];
  seed(base);
  const qid = CFG.VBR_QUEUE_ID; CFG.VBR_QUEUE_ID = outFolder_().getFilesByName(vbrFileName_()).next().getId();     // هشدارِ «شناسهٔ صف عوض شده» موضوعِ این بند نیست
  let s = quiet(() => vbrStatus_());
  const g = s.side.filter(x => x.speaker === 'spk-1g0r95d')[0], rz = s.side.filter(x => x.speaker === 'razavi')[0];
  ok('۵.۱ سه فایلِ پیاپیِ نرسیده ⇒ ایراد، با نام و علت', s.ok === false && s.sideStuck === 1 && g.stuck && g.fails === 3 && g.last === 'variety:118' && /گلدوز/.test(s.line) && /نرسیده/.test(s.line) && /شکستنِ صدا/.test(s.line), s.line);
  ok('۵.۲ رضوی: آخرین فایلِ رسیده گفته می‌شود و ایراد ندارد', !rz.stuck && rz.last === 'special:130' && /درسِ ۱۳۰/.test(s.line), s.line);
  const found = []; const kF = global.logSelfFinding_; global.logSelfFinding_ = (h, f) => { found.push(f); };
  const made = vbrSideCheck_({}, s); global.logSelfFinding_ = kF;
  ok('۵.۳ و خودش یافتهٔ «کد» می‌شود', made === true && found.length === 1 && found[0].key === 'voice-side-undelivered' && found[0].owner === ROWNER_CODE && /گلدوز/.test(found[0].title));
  const vf = selfVerifyMap_()['voice-side-undelivered'];
  ok('۵.۴ سنجندهٔ خودش: مانده / بسته / نمی‌دانم', vf.still({ voiceBridge: s }) === true && vf.still({ voiceBridge: { sideStuck: 0 } }) === false && vf.still({}) === null);
  seed(base.concat([done(122, 'رسید', 0, { told: true })])); s = quiet(() => vbrStatus_());
  ok('۵.۵ یکی که رسید، ایراد بسته می‌شود', s.sideStuck === 0 && s.ok === true && /قسمتِ ۱۲۲/.test(s.line) && vbrSideCheck_({}, s) === false, s.line);
  seed(base.concat([done(122, 'رسید', 0, { told: false, toldWhy: 'MP3: HTTP 404' })])); s = quiet(() => vbrStatus_());
  ok('۵.۶ «رسید»ی که به تلگرام نرفت، رسیده شمرده نمی‌شود', s.sideStuck === 1 && /HTTP/.test(s.side.filter(x => x.speaker === 'spk-1g0r95d')[0].why), s.line);
  rows = [pr('razavi', 'بهروز رضوی'), pr('spk-1g0r95d', 'گلدوز', 'خیر')]; s = quiet(() => vbrStatus_());
  ok('۵.۷ گوینده‌ای که خودِ او «خیر» زده، ایراد نیست', s.sideStuck === 0 && s.side.length === 1);
  rows = [pr('spk-1g0r95d', 'گلدوز')]; seed([done(100, 'ردِ کیفیت', 40), done(101, 'ردِ کیفیت', 38), done(102, 'ردِ کیفیت', 36)]); s = quiet(() => vbrStatus_());
  ok('۵.۸ شکست‌های کهنه تا ابد هشدار نمی‌دهند', s.sideStuck === 0 && s.ok === true, s.line);
  CFG.VBR_TELL = false; s = quiet(() => vbrStatus_()); CFG.VBR_TELL = true;
  ok('۵.۹ فرستادن خاموش است ⇒ «نرسید» ایراد نیست', s.side.length === 0);
  CFG.VBR_QUEUE_ID = qid;
}

console.log('=== ۶) سیم‌ها ===');
{
  const s36 = fs.readFileSync('src/36_VoiceBridge.gs', 'utf8'), fnOf = n => { const a = s36.indexOf('function ' + n + '('); return s36.slice(a, s36.indexOf('\nfunction ', a + 10)); };
  const hr = fnOf('vbrCollectHourly');
  ok('۶.۱ ساعتی: برگرداندنِ معیوب پیش از برداشت', hr.indexOf('vbrRedoBad_(null)') > 0 && hr.indexOf('vbrRedoBad_(null)') < hr.indexOf('vbrIngest_(null)'));
  ok('۶.۲ شبانه: یافتهٔ «به تلگرام نمی‌رسد»', /vbrSideCheck_\(h, out\.status\)/.test(fnOf('vbrNightly_')));
  ok('۶.۳ سیاههٔ ساعتی «رسید» را از «به تلگرام رفت» جدا می‌گوید', /به تلگرام رفت/.test(hr));
  ok('۶.۴ ایمیلِ ۱۰ هم', /به تلگرام نرفت/.test(fs.readFileSync('src/08_Health.gs', 'utf8')));
}
Object.keys(keep).forEach(k => { global[k] = keep[k]; }); CFG.VBR_MIN_BYTES = minB; global.__STUB = was;
summary('۲۳.۰');
