/* ══ آزمونِ ۲۱.۳ — «ffmpeg 234: فایل خوانده نشد — Error opening output file …» روی رانرِ بی ffprobe ══
 * variety:121 (۱۲ دسامبر): دو کلیپ (صحنهٔ ۹ و ۲۹) در `docs/renders.json` → media.why گرفتند «شنیدن نشد: ffmpeg 234: فایل خوانده
 * نشد — Error opening output file /tmp/….wav. | Error opening output files: Invalid argument». این دقیقاً پیامِ ffmpeg برای کلیپِ
 * **بی جریانِ صدا** است؛ ۲۰.۹ باید آن را «بی‌گفتار» می‌نامید، ولی تشخیص را فقط از ffprobe می‌پرسید و رانرِ رندر ffprobe ندارد
 * (باینریِ استاتیکِ imageio-ffmpeg). آزمونِ ۲۰.۹ روی ماشینی با ffprobe سبز بود. این سنجه همان رانر را می‌سازد: PATHی که فقط
 * ffmpeg دارد. روی کدِ ۲۱.۲، ۱.۱ سرخ است («فایل خوانده نشد»). */
require('./lib/root.js');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;

const which = (b) => { const r = spawnSync('sh', ['-c', 'command -v ' + b], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : ''; };
const FF = which('ffmpeg'), PY = which('python3');
if (!FF || !PY) {
  console.log('  ⓘ ffmpeg/python3 نیست — سنجه‌های اجرایی رد شدند');
  ok('۰ clipfind پیامِ «does not contain any stream» را بی‌گفتار می‌خواند',
     /does not contain any stream/.test(fs.readFileSync('tools/clipfind.py', 'utf8')));
} else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v213-'));
  const bin = path.join(dir, 'bin'); fs.mkdirSync(bin);
  fs.symlinkSync(FF, path.join(bin, 'ffmpeg'));          // مثلِ رانر: ffmpeg هست، ffprobe نیست
  fs.symlinkSync(PY, path.join(bin, 'python3'));
  const noA = path.join(dir, 'noaudio.mp4'), withA = path.join(dir, 'withaudio.mp4'), bad = path.join(dir, 'bad.mp4');
  execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=d=1:s=64x48', '-pix_fmt', 'yuv420p', noA]);
  execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=d=1:s=64x48',
                    '-f', 'lavfi', '-i', 'sine=d=1', '-shortest', '-pix_fmt', 'yuv420p', withA]);
  fs.writeFileSync(bad, '<html>not a video</html>');
  const env = Object.assign({}, process.env, { PATH: bin });
  ok('۰.۱ در این محیط ffprobe واقعاً نیست', spawnSync('sh', ['-c', 'command -v ffprobe'], { env }).status !== 0);
  const run = (code, f) => {
    const r = spawnSync(PY, ['-I', '-c', [
      'import sys, json, os; sys.path.insert(0, os.path.abspath("tools")); import clipfind as C',
      'f, t = sys.argv[1], sys.argv[2]', code].join('\n'), f, path.join(dir, 'o.wav')],
      { encoding: 'utf8', cwd: process.cwd(), env });
    try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { raw: r.stdout + r.stderr }; }
  };
  const wav = ['try:', '    C.to_wav(f, t); print(json.dumps({"ok": True}))', 'except C.NoAudio:', '    print(json.dumps({"noaudio": True}))',
               'except Exception as e:', '    print(json.dumps({"err": str(e)}, ensure_ascii=False))'].join('\n');
  const a = run(wav, noA), b = run(wav, withA), c = run(wav, bad);
  ok('۱.۱ بی ffprobe: کلیپِ بی جریانِ صدا ⇒ NoAudio (نه «فایل خوانده نشد»)', a.noaudio === true, JSON.stringify(a));
  ok('۱.۲ بی ffprobe: کلیپِ با‌صدا ⇒ WAV ساخته شد', b.ok === true, JSON.stringify(b));
  ok('۱.۳ بی ffprobe: فایلِ خراب ⇒ همچنان «فایل خوانده نشد» با جملهٔ ffmpeg', !!c.err && /^ffmpeg \d+: فایل خوانده نشد — /.test(c.err), JSON.stringify(c));
  const ha = (f) => run('print(json.dumps({"h": C.has_audio(f)}))', f).h;
  ok('۲.۱ has_audio بی ffprobe: با‌صدا True، بی‌صدا False، خراب None',
     ha(withA) === true && ha(noA) === false && ha(bad) === null, [ha(withA), ha(noA), ha(bad)].join(','));
  fs.rmSync(dir, { recursive: true, force: true });
}
summary('۲۱.۳');
