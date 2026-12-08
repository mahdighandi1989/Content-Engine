/* ══ آزمونِ ۲۰.۹ — «شنیدن نشد: Command '['ffmpeg', … '/tmp/yt-5» ══
 * از ۲ نوامبر در ۸ ویدئوی «از همه جا» (`docs/renders.json` → variety:91، ۹۸، ۹۹، ۱۰۱، ۱۰۷، ۱۱۱، ۱۱۶، ۱۱۷) یک کلیپ «شنیدن نشد»
 * گرفت با متنی که فقط **خودِ فرمانِ ffmpeg** بود، بریده در ۸۰ نویسه — علت هیچ‌جا نبود و لحظهٔ با‌صدای همان کلیپ افتاد.
 * `check=True` پیامِ CalledProcessError را می‌داد و stderrِ ffmpeg دور ریخته می‌شد. این سنجه کلیپِ بی‌صدا و فایلِ خراب را
 * واقعاً از `to_wav` می‌گذراند؛ روی کدِ ۲۰.۸ تابع وجود ندارد و ۱.۱ تا ۱.۳ سرخ‌اند. */
require('./lib/root.js');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;

const src = fs.readFileSync('tools/clipfind.py', 'utf8');
ok('۰.۱ فرمانِ ffmpeg دیگر با check=True اجرا نمی‌شود (stderr دور ریخته نمی‌شود)', !/pcm_s16le', tmp\], check=True\)/.test(src));
ok('۰.۲ کلیپِ بی‌صدا علتِ خودش را دارد', /کلیپ صدا ندارد \(بی‌گفتار\)/.test(src) && /except NoAudio:/.test(src));

const have = (b) => spawnSync(b, ['-version'], { stdio: 'ignore' }).status === 0;
const py = spawnSync('python3', ['-c', 'print(1)'], { encoding: 'utf8' }).status === 0;
if (!have('ffmpeg') || !have('ffprobe') || !py) {
  console.log('  ⓘ ffmpeg/ffprobe/python3 نیست — سنجه‌های اجرایی رد شدند (رانرِ رندر هر سه را دارد)');
} else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v209-'));
  const noA = path.join(dir, 'noaudio.mp4'), withA = path.join(dir, 'withaudio.mp4'), bad = path.join(dir, 'bad.mp4');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=d=1:s=64x48',
                          '-pix_fmt', 'yuv420p', noA]);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=d=1:s=64x48',
                          '-f', 'lavfi', '-i', 'sine=d=1', '-shortest', '-pix_fmt', 'yuv420p', withA]);
  fs.writeFileSync(bad, '<html>not a video</html>');
  const run = (f) => {
    const r = spawnSync('python3', ['-I', '-c', [
      'import sys, json, os; sys.path.insert(0, os.path.abspath("tools")); import clipfind as C',
      'f, t = sys.argv[1], sys.argv[2]',
      'try:',
      '    C.to_wav(f, t); print(json.dumps({"ok": True, "size": os.path.getsize(t)}))',
      'except C.NoAudio:',
      '    print(json.dumps({"noaudio": True}))',
      'except Exception as e:',
      '    print(json.dumps({"err": str(e)}, ensure_ascii=False))'].join('\n'), f, path.join(dir, 'o.wav')],
      { encoding: 'utf8', cwd: process.cwd() });
    try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { raw: r.stdout + r.stderr }; }
  };
  const a = run(noA), b = run(withA), c = run(bad);
  ok('۱.۱ کلیپِ بی جریانِ صدا ⇒ NoAudio (نه «شنیدن نشد»)', a.noaudio === true, JSON.stringify(a));
  ok('۱.۲ کلیپِ با‌صدا ⇒ WAV ساخته شد', b.ok === true && b.size > 44, JSON.stringify(b));
  ok('۱.۳ فایلِ خراب ⇒ جملهٔ خودِ ffmpeg، نه خودِ فرمان', !!c.err && /^ffmpeg \d+: فایل خوانده نشد — /.test(c.err) &&
     c.err.indexOf("'-hide_banner'") < 0, JSON.stringify(c));
  fs.rmSync(dir, { recursive: true, force: true });
}

/* ══ بدهیِ منوی امروز (§۴٫۱۷): «🌐 وضعیتِ غنی‌سازیِ اینترنتی» — showEnrichStatus ══
 * با همان سه درخواستِ بی‌پاسخی که ۸ دسامبر در ریشهٔ OUTPUT بود (special:124 از ۵ دسامبر، special:120 و variety:116 از ۲۸ نوامبر)
 * و یک پاسخِ مصرف‌نشده برای قسمتی دیگر؛ پنجره بی ui به console می‌رود. */
{
  const files = ['_ENRICH-REQ-special-124.json', '_ENRICH-REQ-special-120.json', '_ENRICH-REQ-variety-116.json',
                 '_ENRICH-REQ-variety-119.json', '_ENRICH-variety-119.json', '_STATUS.json'];
  const keepOut = global.outFolder_, keepNew = global.whNewestEnrich_, keepLog = console.log;
  global.outFolder_ = () => ({ getFiles: () => { let i = 0; return { hasNext: () => i < files.length, next: () => ({ getName: () => files[i++] }) }; } });
  global.whNewestEnrich_ = () => '2026-12-03 09:04';
  global.__PROPS[PK.ENRICH_AT] = '2026-12-03 09:04';
  let said = '';
  console.log = (s) => { said += String(s) + '\n'; };
  let st = null, err = '';
  try { st = showEnrichStatus(); } catch (e) { err = String(e && e.message || e); }
  console.log = keepLog;
  ok('۲.۱ showEnrichStatus بی خطا اجرا شد', !err && !!st, err);
  ok('۲.۲ سه درخواستِ بی‌پاسخ، و قسمتِ پاسخ‌دار (variety:119) در آن‌ها نیست',
     st && st.pending.slice().sort().join(',') === 'special:120,special:124,variety:116', st && st.pending.join(','));
  ok('۲.۳ پنجره شمار و نامِ قسمت‌ها و هر دو ساعت را می‌گوید',
     /درخواستِ بی‌پاسخ: 3/.test(said) && /قسمت 124/.test(said) && /آخرین پاسخِ تسک: 2026-12-03 09:04/.test(said) &&
     /آخرین قسمتی که با منبعِ بیرونی منتشر شد: 2026-12-03 09:04/.test(said), said.slice(0, 300));
  global.outFolder_ = keepOut; global.whNewestEnrich_ = keepNew; delete global.__PROPS[PK.ENRICH_AT];
}
summary('۲۰.۹');
