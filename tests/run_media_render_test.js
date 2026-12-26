/**
 * run_media_render_test.js — ویدئوی «از همه جا» با رسانه‌های خودِ منبع (۸.۹۶)، **با ffmpegِ واقعی**.
 *
 * رسانه‌های ساختگی ولی واقعی ساخته می‌شوند — کلیپِ عمودی با صدا، کلیپِ افقی، عکسِ عمودی، عکسِ پهن، و
 * صدای گفتار با مکث — و همان مسیرِ تولید (`buildVideo`) ویدئو را می‌سازد. سنجه‌ها از **خودِ فایلِ
 * خروجی** خوانده می‌شوند: مدت، هم‌طولیِ صدا و تصویر، رنگِ قاب‌ها، صدای لحظه. سنجه‌ای که فقط متنِ
 * فرمان را بسنجد، همان است که ۷٫۴۳ یک لایه بالاتر از جای شکست ایستاد.
 */
'use strict';
require('./lib/root.js');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');

const R = require('../tools/render.js');
const MKIT = require('../tools/mediakit.js');
const SKIT = require('../tools/scenekit.js');
const FF = R.ffmpegExe();

let pass = 0;
function ok(name, cond, ev) {
  if (cond) { pass++; console.log('  ✅ ' + name + (ev ? ' — ' + String(ev).slice(0, 240) : '')); return; }
  console.log('  ❌ ' + name + (ev ? ' — ' + String(ev).slice(0, 400) : ''));
  throw new Error('FAILED: ' + name);
}
const ff = a => execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y'].concat(a));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mrt-'));
const P = n => path.join(dir, n);

/* گفتار: ۳٫۵ ثانیه صدا، ۰٫۶ ثانیه مکث — مکث‌ها جای مرزِ صحنه و لحظه‌اند. */
ff(['-f', 'lavfi', '-i', "aevalsrc='0.3*sin(2*PI*300*t)*lt(mod(t\\,4.1)\\,3.5)':s=24000:d=50", '-ac', '1',
    '-c:a', 'pcm_s16le', P('narr.wav')]);
/* کلیپِ عمودی با صدا (۶۰۰ هرتز)، کلیپِ افقی با صدا (۹۰۰ هرتز)، عکسِ عمودی، عکسِ پهن */
ff(['-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=14', '-f', 'lavfi', '-i', 'sine=f=600:d=14',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', P('vclip.mp4')]);
ff(['-f', 'lavfi', '-i', 'testsrc=s=1280x720:r=30:d=12', '-f', 'lavfi', '-i', 'sine=f=900:d=12',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', P('hclip.mp4')]);
ff(['-f', 'lavfi', '-i', 'mandelbrot=s=900x1350', '-frames:v', '1', P('vphoto.jpg')]);
ff(['-f', 'lavfi', '-i', 'smptehdbars=s=1600x900', '-frames:v', '1', P('wphoto.jpg')]);
ff(['-f', 'lavfi', '-i', 'color=c=0x223344:s=1280x720:d=1', '-frames:v', '1', P('cover.png')]);

const url = n => 'file://' + P(n);
const durSec = R.wavSeconds(P('narr.wav'));

console.log('=== ۱) قاب: افقی پر، عمودی کامل با حاشیهٔ تار — هیچ نوارِ سیاه ===');
{
  const lum = (file, x, y, w, h) => {
    const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-i', file, '-vf',
      'crop=' + w + ':' + h + ':' + x + ':' + y + ',scale=1:1,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'],
      { maxBuffer: 1 << 20 });
    return r.stdout && r.stdout.length ? r.stdout[0] : -1;
  };
  MKIT.photo(FF, P('vphoto.jpg'), P('fv.jpg'));
  MKIT.photo(FF, P('wphoto.jpg'), P('fw.jpg'));
  const p1 = MKIT.probe(FF, P('fv.jpg')), p2 = MKIT.probe(FF, P('fw.jpg'));
  ok('۱.۱ هر دو عکس ۱۹۲۰×۱۰۸۰', p1.w === 1920 && p1.h === 1080 && p2.w === 1920 && p2.h === 1080,
     JSON.stringify([p1, p2]));
  const edge = lum(P('fv.jpg'), 0, 300, 200, 400);
  ok('۱.۲ عکسِ عمودی: دو طرف تار و رنگی است، نه سیاه', edge > 12, 'روشناییِ لبه ' + edge);
  const c = MKIT.clip(FF, P('vclip.mp4'), P('cv.mp4'), 2, 5);
  const pc = MKIT.probe(FF, c.file);
  ok('۱.۳ کلیپِ عمودی ⇒ ۱۹۲۰×۱۰۸۰، بی‌صدا، همان طول', pc.w === 1920 && pc.h === 1080 && !pc.audio &&
     Math.abs(pc.dur - 5) < 0.2, JSON.stringify(pc));
  ok('۱.۴ و آخرین قابش برای ادامهٔ صحنه ساخته شد', fs.existsSync(c.still) && fs.statSync(c.still).size > 1000);
  const c2 = MKIT.clip(FF, P('vclip.mp4'), P('cv2.mp4'), 12, 9);
  ok('۱.۵ تکهٔ بیش از ته کلیپ بریده نمی‌شود (از ۱۲ تا ۱۴)', Math.abs(MKIT.probe(FF, c2.file).dur - 2) < 0.3,
     String(MKIT.probe(FF, c2.file).dur));
}

console.log('=== ۱-ب) کارتِ پایانیِ ریل و صحنهٔ بلندتر از کلیپ (۹.۱۰، نمونهٔ ۷۳) ===');
{
  /* ریلِ ۸ ثانیه‌ای + ۳ ثانیه کارتِ پایانیِ تیره و ساکن (مثلِ نشانِ اینستاگرام) */
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=8', '-f', 'lavfi', '-i', 'color=c=0x1a1a1a:s=720x1280:r=30:d=3',
      '-filter_complex', '[1:v]drawbox=x=320:y=600:w=80:h=80:color=white:t=fill[e];[0:v][e]concat=n=2:v=1:a=0[v]',
      '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', P('reel.mp4')]);
  const pr = MKIT.probe(FF, P('reel.mp4'));
  const ce = MKIT.contentEnd(FF, P('reel.mp4'), pr);
  ok('۱.۶ پایانِ محتوا پیش از کارتِ پایانی (~۸ از ۱۱)', ce > 7 && ce < 8.6, String(ce));
  const ceN = MKIT.contentEnd(FF, P('vclip.mp4'), MKIT.probe(FF, P('vclip.mp4')));
  ok('۱.۷ کلیپِ بی کارتِ پایانی بریده نمی‌شود', Math.abs(ceN - 14) < 0.3, String(ceN));
  const lumAt = (file, t) => {
    const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', file, '-vf',
      'scale=64:36,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
    return r.stdout || Buffer.alloc(0);
  };
  const mean = b => b.length ? b.reduce((a, x) => a + x, 0) / b.length : -1;
  const c3 = MKIT.clip(FF, P('reel.mp4'), P('cr.mp4'), 0, 24, pr, null, { fill: true });
  const d3 = MKIT.probe(FF, c3.file).dur;
  ok('۱.۸ صحنهٔ ۲۴ ثانیه‌ای با ریلِ ۸ ثانیه‌ای ⇒ ویدئو تا آخرِ صحنه، با قاب‌های پُرکننده',
     Math.abs(d3 - 24) < 0.4 && c3.filled >= 2 && c3.played < 8.7, JSON.stringify({ d3, filled: c3.filled, played: c3.played }));
  const tail = [9, 13, 17, 21, 23.5].map(t => mean(lumAt(c3.file, t)));
  ok('۱.۹ هیچ‌جای پُرکننده کارتِ تیرهٔ پایانی نیست', tail.every(v => v > 50), tail.map(Math.round).join(','));
  const sdiff = (a, b) => { let x = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) x += Math.abs(a[i] - b[i]); return x / Math.max(1, a.length); };
  const mv = [[10, 12], [14, 16], [19, 21]].map(([a, b]) => sdiff(lumAt(c3.file, a), lumAt(c3.file, b)));
  ok('۱.۱۰ پُرکننده ساکن نیست: هر دو ثانیه قاب عوض می‌شود', mv.every(v => v > 1.5), mv.map(v => v.toFixed(1)).join(','));
  const st3 = mean(spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-i', c3.still, '-vf', 'scale=64:36,format=gray',
    '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 }).stdout || Buffer.alloc(0));
  ok('۱.۱۱ «آخرین قاب» (برای کارتِ نوشتهٔ بعدی) از محتواست، نه از کارتِ پایانی', st3 > 50, String(Math.round(st3)));
  const c4 = MKIT.clip(FF, P('reel.mp4'), P('cr4.mp4'), 0, 24, pr, null, {});
  ok('۱.۱۲ بی `fill` همان رفتارِ پیشین (فقط تکهٔ کلیپ)', c4.filled === 0 && MKIT.probe(FF, c4.file).dur < 8.8,
     String(MKIT.probe(FF, c4.file).dur));
}

console.log('=== ۱-ج) لای‌گذاریِ لحظه بی وابستگی به قابِ کلیدی (۹.۱۱، نمونهٔ ۷۳: ۳٫۴ ثانیه عقب) ===');
{
  /* ویدئوی بی‌صدایی که قابِ کلیدی‌اش فقط هر ۱۰ ثانیه است — سرِ ۵٫۳ و ۱۱٫۷ هیچ قابِ کلیدی نیست */
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:r=24:d=20', '-vf', 'hue=h=t*17', '-c:v', 'libx264', '-g', '240', '-pix_fmt', 'yuv420p', '-an', P('sil.mp4')]);
  ff(['-f', 'lavfi', '-i', "aevalsrc='0.3*sin(2*PI*300*t)':s=24000:d=20", '-ac', '1', '-c:a', 'pcm_s16le', P('sn.wav')]);
  const mk = (c, n) => {
    ff(['-f', 'lavfi', '-i', 'color=c=' + c + ':s=1920x1080:r=24:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an', P(n + '.mp4')]);
    ff(['-f', 'lavfi', '-i', "aevalsrc='0.3*sin(2*PI*900*t)':s=48000:d=3", '-ac', '2', '-c:a', 'pcm_s16le', P(n + '.wav')]);
    return { v: P(n + '.mp4'), a: P(n + '.wav'), len: 3 };
  };
  const p1 = Object.assign(mk('red', 'm1'), { at: 5.3 }), p2 = Object.assign(mk('blue', 'm2'), { at: 11.7 });
  const sd = fs.mkdtempSync(path.join(os.tmpdir(), 'spl-'));
  MKIT.splice(FF, P('sil.mp4'), P('sn.wav'), [p1, p2], P('spl.mp4'), sd);
  const g = (file, t) => spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', file, '-vf',
    'scale=64:36,format=rgb24', '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 }).stdout || Buffer.alloc(0);
  const dif = (x, y) => { let d = 0; for (let i = 0; i < Math.min(x.length, y.length); i++) d += Math.abs(x[i] - y[i]); return d / Math.max(1, x.length); };
  const red = b => b.length ? (b[0] > 180 && b[1] < 60) : false, blue = b => b.length ? (b[2] > 180 && b[0] < 60) : false;
  ok('۱.۱۳ لحظهٔ اول درست سرِ ۵٫۳ و لحظهٔ دوم سرِ ۱۱٫۷+۳ (پس از لحظهٔ اول)',
     red(g(P('spl.mp4'), 5.5)) && red(g(P('spl.mp4'), 8.1)) && blue(g(P('spl.mp4'), 14.9)) && blue(g(P('spl.mp4'), 17.5)),
     [5.5, 8.1, 14.9, 17.5].map(t => Array.from(g(P('spl.mp4'), t).slice(0, 3)).join('/')).join(' · '));
  /* پس از هر لحظه، ویدئو از همان ثانیه‌ای ادامه می‌یابد که پیش از آن ایستاد — نه از قابِ کلیدیِ پیشین */
  const after1 = dif(g(P('spl.mp4'), 9.5), g(P('sil.mp4'), 6.5)), after2 = dif(g(P('spl.mp4'), 19.0), g(P('sil.mp4'), 13.0));
  const wrong = dif(g(P('spl.mp4'), 19.0), g(P('sil.mp4'), 10.0));
  ok('۱.۱۴ پس از لحظه‌ها تصویر همان ثانیهٔ ویدئوی اصلی است (بی جابه‌جاییِ تجمعی)', after1 < 6 && after2 < 6 && wrong > after2 * 2,
     'پس از اول ' + after1.toFixed(1) + ' · پس از دوم ' + after2.toFixed(1) + ' · با ثانیهٔ غلط ' + wrong.toFixed(1));
  const ps = MKIT.probe(FF, P('spl.mp4'));
  ok('۱.۱۵ طولِ کل = ۲۰ + ۳ + ۳ و صدا دارد', Math.abs(ps.dur - 26) < 0.2 && ps.audio, JSON.stringify(ps));
  /* ۹.۱۳: اجرای ۳۶۴/۳۶۵ِ رانر وسطِ ساخت مردند (shutdown signal). لای‌گذاری دیگر یک گذرِ split به همهٔ شاخه‌ها
     نیست؛ هر تکه یک فرآیندِ جدا با شمارِ قابِ معین — و پیوندِ copy نباید صدا و تصویر را از هم دور کند. */
  ff(['-i', P('spl.mp4'), '-vn', '-c:a', 'pcm_s16le', P('spl-a.wav')]);
  ff(['-i', P('spl.mp4'), '-an', '-c:v', 'copy', P('spl-v.mp4')]);
  const durOf = f => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(String(spawnSync(FF, ['-hide_banner', '-i', f]).stderr));
                       return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : -1; };
  const da = durOf(P('spl-a.wav')), dv = durOf(P('spl-v.mp4'));
  ok('۱.۱۵-ب صدا و تصویرِ خروجی هم‌اندازه‌اند (پیوندِ تکه‌ها چیزی جابه‌جا نکرد)', Math.abs(da - dv) < 0.06, 'صدا ' + da + ' · تصویر ' + dv);
  const spSrc = MKIT.splice.toString();
  ok('۱.۱۵-پ لای‌گذاری تکه‌تکه است، نه یک گذرِ split به همهٔ شاخه‌ها', !/split=/.test(spSrc) && /-frames:v/.test(spSrc));
  /* ۹.۱۴: «دو بار شنیده می‌شود» — لحظه جای بازگوییِ همان دیالوگ: [at, at+cut) از گفتار و تصویر برداشته می‌شود. */
  const q1 = Object.assign({}, p1, { at: 5.25, cut: 2.0 }), q2 = Object.assign({}, p2, { at: 11.75, cut: 1.0 });
  const sd2 = fs.mkdtempSync(path.join(os.tmpdir(), 'spl2-'));
  const rc = MKIT.splice(FF, P('sil.mp4'), P('sn.wav'), [q1, q2], P('splc.mp4'), sd2);
  const pc2 = MKIT.probe(FF, P('splc.mp4'));
  ok('۱.۱۵-ت با `cut` طولِ کل = ۲۰ + ۳ + ۳ − ۲ − ۱', Math.abs(pc2.dur - 23) < 0.2, String(pc2.dur));
  const aft = dif(g(P('splc.mp4'), 8.75), g(P('sil.mp4'), 7.75)), wrongC = dif(g(P('splc.mp4'), 8.75), g(P('sil.mp4'), 5.75));
  ok('۱.۱۵-ث پس از لحظه تصویر از پایانِ بازه ادامه می‌یابد (۷٫۲۵)، نه از جایی که لحظه نشست', aft < 6 && wrongC > aft * 2,
     'درست ' + aft.toFixed(1) + ' · بی برش ' + wrongC.toFixed(1));
  ok('۱.۱۵-ج `inserts` برش را با خود دارد (برای جابه‌جاییِ فصل‌ها)', rc.inserts[0].cut === 2 && rc.inserts[1].cut === 1, JSON.stringify(rc.inserts));
  const pm = MKIT.placeMoments([{ at: 5.2, cut: 2.1 }], [5.3, 7.45, 12], [], 20, []);
  ok('۱.۱۵-چ پایانِ بازه هم روی مکث می‌نشیند', pm.length === 1 && pm[0].at === 5.3 && Math.abs(pm[0].cut - 2.15) < 0.01, JSON.stringify(pm));
  const notesNo = [], pm2 = MKIT.placeMoments([{ at: 5.2, cut: 3 }], [5.3, 12], [], 20, notesNo);
  ok('۱.۱۵-ح پایانِ بی‌مکث ⇒ لحظه کنارِ گفتار (بی برش)، و گفته می‌شود', pm2[0].cut === 0 && /پایانِ بازگویی/.test(notesNo.join(' ')));
  /* نمونهٔ ۸ِ ۷۳ (۹.۲۹): بازگویی سرِ پلِ موسیقی تمام می‌شود (۱۱۵٫۷ + ۶۱٫۵ = ۱۷۷٫۲)، تنها مکثِ نزدیک درونِ پل است. */
  const n8 = [], pm8 = MKIT.placeMoments([{ at: 115.7, cut: 61.5 }], [115.6, 177.5, 180.2], [[177.2, 189.2]], 442, n8);
  ok('۱.۱۵-خ پایانِ بازگویی سرِ پلِ موسیقی ⇒ برش تا آغازِ پل، نه «کنارِ گفتار»',
     pm8.length === 1 && Math.abs(pm8[0].at + pm8[0].cut - 177.2) < 0.01 && !n8.length, JSON.stringify(pm8) + ' ' + n8.join(' '));
}

console.log('=== ۱-د) اندازهٔ لحظه از خودِ کلیپ، نه یک جمله (۹.۱۱) ===');
{
  const gS = { file: P('vclip.mp4'), info: { dur: 40, end: 40 } };
  const shortSp = [[1.2, 6.0], [6.4, 12.5], [13.0, 31.8]];
  const a = R.momentSize(shortSp, 6.15, 12.5, gS, { max: 45, whole: 60 });
  ok('۱.۱۶ کلیپی که کلِ گفتارش ~۳۱ ثانیه است همه‌اش پخش می‌شود (نه یک جملهٔ ۶ ثانیه‌ای)',
     a.how === 'whole' && a.from < 1.2 && a.stop > 31.8 && a.stop - a.from > 30, JSON.stringify(a));
  const gL = { file: P('vclip.mp4'), info: { dur: 200, end: 190 } };
  const longSp = []; for (let t = 0; t < 185; t += 7) longSp.push([t + 0.5, t + 6.5]);
  const b = R.momentSize(longSp, 70.25, 76.5, gL, { max: 45, whole: 60 });
  ok('۱.۱۷ کلیپِ بلند: پنجره‌ای ≥ ۷۰٪ِ سقف که سرِ پایانِ یک جمله می‌ایستد و از سقف نمی‌گذرد',
     b.how === 'window' && b.stop - b.from >= 31.5 && b.stop - b.from <= 45 && longSp.some(x => Math.abs(x[1] - b.stop) < 0.01),
     JSON.stringify(b));
  const c = R.momentSize([], 10, 16, gS, { max: 45 });
  ok('۱.۱۸ بی فهرستِ گفتار همان رفتارِ پیشین (تا پایانِ جمله)', c.from === 10 && c.stop === 16 && c.how === 'sentence', JSON.stringify(c));
  const d = R.momentSize([[1, 20], [20.5, 30]], 1, 20, { file: P('vclip.mp4'), info: { dur: 40, end: 24 } }, { max: 45, whole: 60 });
  ok('۱.۱۹ کارتِ پایانیِ کلیپ جزوِ لحظه نیست', d.stop <= 24, JSON.stringify(d));
}

console.log('=== ۱-ه) پیش‌نمایش به‌شکلِ کلاژ (۹.۱۱) ===');
{
  const tiles = [{ file: P('vclip.mp4'), kind: 'video', from: 3 }, { file: P('hclip.mp4'), kind: 'video', from: 2 },
                 { file: P('vphoto.jpg'), kind: 'photo', from: 0 }];
  const c1 = MKIT.collage(FF, tiles, 1, P('col1.mp4'), 6);
  const pc = MKIT.probe(FF, c1.file);
  ok('۱.۲۰ کلاژ ۱۹۲۰×۱۰۸۰، بی‌صدا، به طولِ صحنه، با سه کاشی', pc.w === 1920 && pc.h === 1080 && !pc.audio && Math.abs(pc.dur - 6) < 0.2 && c1.tiles === 3,
     JSON.stringify(Object.assign({ tiles: c1.tiles }, pc)));
  const fr = t => spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', c1.file, '-vf', 'scale=96:54,format=gray',
    '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 }).stdout || Buffer.alloc(0);
  const col = (b, x0, x1) => { let v = 0, k = 0; for (let y = 8; y < 46; y++) for (let x = x0; x < x1; x++) { v += b[y * 96 + x]; k++; } return v / k; };
  const f4 = fr(4.0);
  /* سه ستونِ کاشی (۱/۴، ۲/۴، ۳/۴ِ عرض) هر کدام چیزی جز پس‌زمینهٔ تار دارند: لبهٔ سفیدِ کاشی روشن‌ترش می‌کند */
  const lanes = [24, 48, 72].map(cx => col(f4, cx - 6, cx + 6)), gapL = col(f4, 0, 6);
  ok('۱.۲۱ هر سه کاشی در یک قاب دیده می‌شوند (نه یک کلیپِ تمام‌قد)', lanes.every(v => v > gapL + 8),
     'ستون‌ها ' + lanes.map(Math.round).join(',') + ' · حاشیه ' + Math.round(gapL));
  const sd = (x, y) => { let d = 0; for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]); return d / Math.max(1, x.length); };
  ok('۱.۲۲ کاشی‌ها حرکت دارند (قاب‌ها در زمان عوض می‌شوند)', sd(fr(1.5), fr(3.0)) > 2, sd(fr(1.5), fr(3.0)).toFixed(1));
  const c2 = MKIT.collage(FF, tiles, 0, P('col2.mp4'), 6);
  const f4b = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', '4', '-i', c2.file, '-vf', 'scale=96:54,format=gray',
    '-frames:v', '1', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 }).stdout;
  ok('۱.۲۳ صحنهٔ بعدیِ پیش‌نمایش کانون را جابه‌جا می‌کند (قابِ دیگری می‌سازد)', sd(f4, f4b) > 3, sd(f4, f4b).toFixed(1));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۱.۲۴ رانر صحنهٔ پیش‌نمایش را با کلاژ می‌سازد و در شکست به مسیرِ پیشین برمی‌گردد',
     /if \(s\.media && s\.media\.teaser && teaserPool\.length >= 2\)/.test(rj) && /MKIT\.collage\(FF, tiles/.test(rj) && /کلاژِ پیش‌نمایش نشد/.test(rj));
}

console.log('=== ۱-و) پیش‌نمایش در طولِ مقدمه پیوسته، بی تکرار، با همهٔ کلیپ‌ها (۹.۱۸) ===');
{
  /* «… هی پلی میشن و دوباره از اول تکرار میشن تا زمانی که گوینده مقدمات اولی رو بگه … یه دونه کلیپ رو نشون نداد» */
  const pl = MKIT.teaserPlan([{ kind: 'video', dur: 60 }, { kind: 'video', dur: 40 }, { kind: 'video', dur: 10 }, { kind: 'photo', dur: 0 }], 46);
  ok('۱.۲۵ کلیپِ بلند: کلِ ۴۶ ثانیه در کلیپ جا می‌شود و از میانه، بی حلقه', pl[0].speed === 1 && pl[0].from > 0 && pl[0].from + 46 <= 60, JSON.stringify(pl[0]));
  ok('۱.۲۶ کلیپِ کوتاه‌تر از پیش‌نمایش: از آغاز و کندتر، طوری که تا پایانِ مقدمه تمام نشود', pl[1].from === 0 &&
     Math.abs(pl[1].speed - 40 / 46) < 1e-9 && 46 * pl[1].speed <= 40 + 1e-9, JSON.stringify(pl[1]));
  ok('۱.۲۷ کندی کف دارد (نه حرکتِ آهسته‌ی بی‌معنا) و عکس دست نمی‌خورد', pl[2].speed === MKIT.MK.teaserSlow && pl[3].speed === 1, JSON.stringify(pl.slice(2)));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۱.۲۸ هر صحنهٔ پیش‌نمایش کاشی‌ها را از جایی ادامه می‌دهد که صحنهٔ پیش ایستاد (نه از همان ثانیه)',
     /const el = Math\.max\(0, s\.t0 - tz0\)/.test(rj) && /from: \(tzPlan\[k\]\.from \+ el \* tzPlan\[k\]\.speed\)/.test(rj) &&
     /MKIT\.teaserPlan\(teaserPool\.map/.test(rj));
  ok('۱.۲۹ همهٔ کلیپ‌های قسمت (نه فقط برچسب‌دارها) تا سقفِ کاشی‌ها در پیش‌نمایش‌اند — اول ویدئو، بعد عکس',
     /\['video', 'photo'\]\.forEach\(kd => scenes\.forEach/.test(rj) && /teaserPool\.length < MKIT\.MK\.collageMax/.test(rj) && MKIT.MK.collageMax >= 5);
  const tl = [{ file: P('vclip.mp4'), kind: 'video', from: 0, speed: 0.6 }, { file: P('hclip.mp4'), kind: 'video', from: 9, speed: 1 }];
  const cs = MKIT.collage(FF, tl, 0, P('col3.mp4'), 8);
  const pq = MKIT.probe(FF, cs.file);
  ok('۱.۳۰ کاشیِ کند و کاشیِ نزدیکِ پایان، کلاژی به طولِ کاملِ صحنه می‌سازند', Math.abs(pq.dur - 8) < 0.2 && cs.tiles === 2, JSON.stringify(pq));
}

console.log('=== ۲) جای لحظه: روی مکث، هرگز روی موسیقی، فاصله‌دار ===');
{
  const sil = [3.8, 7.9, 12.0, 16.1, 20.2, 24.3, 28.4, 44.9];
  const notes = [];
  const pl = MKIT.placeMoments([{ at: 24.0 }, { at: 26.0 }, { at: 45.0 }, { at: 1.0 }], sil, [[44, 48]], 50, notes);
  ok('۲.۱ لحظهٔ اول روی نزدیک‌ترین مکث (۲۴٫۳)', pl.length === 1 && pl[0].at === 24.3, JSON.stringify(pl));
  ok('۲.۲ لحظهٔ نزدیکِ قبلی، روی موسیقی و لبه کنار رفتند — با علت', notes.length === 3, notes.join(' | '));
  /* نمونهٔ ۹ِ ۷۳ (۹.۳۵): موتور کلیپِ ۳ را با ۲۰٫۱ ثانیه پذیرفت؛ نشاندن روی مکث‌ها ۱۹٫۰ کرد و سدِ ۲۰ثانیه‌ایِ رانر انداختش. */
  const n9 = [], p9 = MKIT.placeMoments([{ at: 115.7, cut: 61.5 }, { at: 197.3, cut: 48.8 }], [116.3, 177.3, 196.3, 245.1], [], 442, n9);
  ok('۲.۳ دو لحظه با فاصله‌ای که موتور پذیرفت، پس از نشستن روی مکث هر دو می‌مانند (رانر فقط روی‌هم‌افتادن را می‌گیرد)',
     p9.length === 2 && p9[1].at === 196.3 && !n9.some(x => /نزدیکِ لحظهٔ قبلی/.test(x)), JSON.stringify(p9) + ' ' + n9.join(' | '));
}

console.log('=== ۳) سرتاسری: ویدئوی رسانه‌ای با یک لحظه ===');
{
  const it = { key: 'variety:999', media: true, coverTitle: 'آزمون', coverKicker: 'از همه جا', coverFoot: 'قسمت ۹۹۹',
    scenes: [
      { n: 1, t0: 0, url: url('vclip.mp4'), say: 'الف', media: { kind: 'video', quote: 'عبارتِ کلیپِ عمودی' } },
      { n: 2, t0: 12.3, url: url('vphoto.jpg'), say: 'ب', media: { kind: 'photo' } },
      { n: 3, t0: 24.6, url: url('hclip.mp4'), say: 'پ', media: { kind: 'video', quote: 'عبارتِ کلیپِ افقی' } },
      { n: 4, t0: 36.9, url: url('wphoto.jpg'), say: 'ت', media: { kind: 'photo' } }
    ],
    moments: [{ at: 24.0, url: url('hclip.mp4'), quote: 'عبارتِ کلیپِ افقی', max: 5 }],
    mute: [[44, 48]],
    /* کلیپِ آزمون صدای سینوسی دارد که سنجهٔ موسیقیِ ۱۴.۱ درست «موسیقی» می‌خوانَدش؛ این بخش جای‌گذاری را می‌سنجد، دروازه را run_v141. */
    musicGate: false };
  /* شنیدن بیرون از اکشن نیست؛ جوابِ «پیدا شد» ساختگی است تا مسیرِ برش و لای‌گذاری واقعاً بدود. */
  const realFind = MKIT.find;
  MKIT.find = reqs => reqs.map(r => /افقی/.test(r.quote) ? { found: true, from: 3, to: 5.5, score: 1 }
                                                          : { found: false, why: 'آزمون: نشنیدم' });
  const t0 = Date.now();
  const vr = R.buildVideo(it, P('cover.png'), P('narr.wav'), durSec, P('out.mp4'), dir);
  MKIT.find = realFind;
  const sec = Math.round((Date.now() - t0) / 1000);
  ok('۳.۱ حالتِ «media» ساخته شد، نه افتادن به مسیرِ دیگر', vr.mode === 'media' && vr.n === 4,
     JSON.stringify({ mode: vr.mode, n: vr.n, notes: vr.notes }));
  ok('۳.۲ دو کلیپ و دو عکس؛ یکی از جای عبارت، یکی (نشنیده) از آغاز — و گفته شد', vr.media.clips === 2 &&
     vr.media.photos === 2 && vr.media.found === 1 && vr.media.notFound === 1 &&
     (vr.notes || []).some(x => /از آغاز/.test(x)), JSON.stringify(vr.media));
  const pr = MKIT.probe(FF, P('out.mp4'));
  const ins = vr.inserts || [];
  ok('۳.۳ یک لحظه لای گفتار نشست، سرِ مکث', ins.length === 1 && Math.abs(ins[0].at - 24.3) < 0.15,
     JSON.stringify(ins));
  ok('۳.۴ ویدئو به اندازهٔ همان لحظه از صوت بلندتر است', Math.abs(pr.dur - (durSec + ins[0].d)) < 0.35,
     'ویدئو ' + pr.dur + ' · صوت ' + durSec + ' · لحظه ' + ins[0].d);
  const sd = t => {
    const r = spawnSync(FF, ['-hide_banner', '-i', P('out.mp4'), '-map', '0:' + t, '-f', 'null', '-'], { encoding: 'utf8' });
    const m = String(r.stderr).match(/time=(\d+):(\d+):([\d.]+)/g);
    if (!m) return -1;
    const z = m[m.length - 1].match(/(\d+):(\d+):([\d.]+)/);
    return Number(z[1]) * 3600 + Number(z[2]) * 60 + Number(z[3]);
  };
  const dv = sd('v'), da = sd('a');
  ok('۳.۵ صدا و تصویر هم‌طول‌اند — هیچ ناهم‌زمانیِ تدریجی پس از لحظه', Math.abs(dv - da) < 0.25, 'تصویر ' + dv + ' · صدا ' + da);
  /* صدای لحظه: ۹۰۰ هرتزِ خودِ کلیپ؛ پس از لحظه دوباره ۳۰۰ هرتزِ گفتار */
  const tone = (t) => {
    const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-t', '0.5', '-i', P('out.mp4'),
      '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 22 });
    const b = r.stdout; let zc = 0, prev = 0, en = 0;
    for (let i = 0; i + 1 < b.length; i += 2) { const v = b.readInt16LE(i); if ((v >= 0) !== (prev >= 0)) zc++; prev = v; en += Math.abs(v); }
    return { hz: Math.round(zc / 2 / 0.5), lvl: Math.round(en / (b.length / 2)) };
  };
  const inMo = tone(ins[0].at + 1.0), after = tone(ins[0].at + ins[0].d + 1.5), before = tone(20.5);
  ok('۳.۶ درونِ لحظه صدای خودِ کلیپ (~۹۰۰ هرتز) شنیده می‌شود', Math.abs(inMo.hz - 900) < 60 && inMo.lvl > 300,
     JSON.stringify(inMo));
  ok('۳.۷ پیش و پس از لحظه گفتار (~۳۰۰ هرتز) — گوینده از همان جا ادامه می‌دهد', Math.abs(before.hz - 300) < 30 &&
     Math.abs(after.hz - 300) < 30, JSON.stringify([before, after]));
  ok('۳.۸ زیرِ گفتار صدای کلیپ نیست (صحنهٔ کلیپِ عمودی، ثانیهٔ ۲)', Math.abs(tone(2.0).hz - 300) < 30,
     JSON.stringify(tone(2.0)));
  ok('۳.۹ سنجشِ قاب‌ها (پیش از لای‌گذاری) گذشت', vr.qa && vr.qa.ok === true, JSON.stringify(vr.qa));
  ok('۳.۹-ب و فایلِ نهایی (با لحظه) هم سنجیده شد: یخ‌زدگی ندارد (۹.۷۱)', vr.qa && Array.isArray(vr.qa.freeze) && vr.qa.freeze.length === 0,
     JSON.stringify(vr.qa && vr.qa.freeze));
  /* پس از لحظه، تصویر **پسِ** همان تکه را نشان می‌دهد، نه دوباره خودش را (بی‌صدا). سنجه از خودِ
     قاب‌ها: قابِ ۱٫۵ ثانیه پس از لحظه (بیرون از میان‌محوِ مرزِ صحنه) به کلیپ در ~۷٫۷ (پس از تکه) نزدیک‌تر است تا ~۴٫۲ (تکرارِ تکه). */
  const SKIT = require('../tools/scenekit.js');
  const after1 = SKIT.gray(FF, P('out.mp4'), ins[0].at + ins[0].d + 1.5);
  const dPost = SKIT.mad(after1, SKIT.gray(FF, P('hclip.mp4'), 7.7));
  const dIn = SKIT.mad(after1, SKIT.gray(FF, P('hclip.mp4'), 4.25));
  ok('۳.۱۰ پس از لحظه، کلیپ از پسِ تکهٔ با‌صدا ادامه می‌یابد — نه تکرارِ بی‌صدای همان', dPost < 3 && dIn > dPost * 3,
     'فاصله با «پس از تکه» ' + dPost.toFixed(1) + ' · با «درونِ تکه» ' + dIn.toFixed(1));
  console.log('    (ساخت ' + sec + ' ثانیه)');
}

console.log('=== ۵) یافتنِ عبارت در گفتارِ کلیپ — روی شنیده‌های واقعی (۸.۹۸) ===');
{
  /* نمونهٔ ۷۲: شش کلیپ، هر شش «پیدا نشد» و هر سه لحظه با آن‌ها. واژه‌های این‌جا همان است که whisperِ
     small روی رانر از چهار کلیپِ واقعی شنید؛ پایتونِ رانر (clipfind.py) خودش داوری می‌کند. */
  const fx = JSON.parse(fs.readFileSync('tests/fixtures/clipwords.json', 'utf8'));
  const py = `
import sys, json
sys.path.insert(0, 'tools')
import clipfind as C
fx = json.load(open('tests/fixtures/clipwords.json', encoding='utf-8'))
out = []
for c in fx['clips']:
    words = [(t, s, e) for w, s, e in c['words'] for t in C.norm(w)]
    r = C.best_window(words, c['quote']); f = C.best_window(words, fx['fake'])
    out.append({'id': c['id'], 'ok': C.accept(r), 'from': r[1], 's': round(r[0], 2), 'sec': round(r[3], 2),
                'fake': C.accept(f), 'fs': round(f[0], 2)})
print(json.dumps(out))
`;
  const r = spawnSync('python3', ['-c', py], { encoding: 'utf8' });
  const got = JSON.parse((r.stdout || '[]').trim().split('\n').pop() || '[]');
  const byId = {}; got.forEach(g => { byId[g.id] = g; });
  ok('۵.۰ پایتونِ یابنده اجرا شد', got.length === fx.clips.length, r.stderr);
  for (const c of fx.clips) {
    const g = byId[c.id];
    if (c.expect === null) ok('۵.۱ ' + c.id.slice(0, 6) + ': صدای درهم ⇒ رد، نه جای غلط', g && !g.ok, JSON.stringify(g));
    else if (c.expect === 'any') ok('۵.۲ ' + c.id.slice(0, 6) + ': پیدا شد', g && g.ok, JSON.stringify(g));
    else ok('۵.۳ ' + c.id.slice(0, 6) + ': پیدا شد و سرِ جای درست', g && g.ok && g.from >= c.expect[0] && g.from <= c.expect[1], JSON.stringify(g));
  }
  /* ۹.۰۰ — نمونهٔ دوم: لحظهٔ «سروش» ۶٫۷ ثانیه و سرِ آخرین واژهٔ عبارت بریده شد. بخش‌های گفتاریِ واقعیِ کلیپِ
     «باید بپذیرم…» (whisper): ۴٫۷–۸٫۴، ۸٫۴–۱۲٫۲، ۱۲٫۹–۱۶٫۲. */
  const se = spawnSync('python3', ['-c', `
import sys; sys.path.insert(0, 'tools'); import clipfind as C
sp = [(0.0, 4.7), (4.7, 8.4), (8.4, 12.2), (12.9, 16.2), (16.2, 19.7), (19.7, 40.0)]
print(C.sentence_end(sp, 4.74, 7.9), C.sentence_end(sp, 4.74, 11.0), C.sentence_end(sp, 4.74, 19.0))`], { encoding: 'utf8' });
  const ends = String(se.stdout || '').trim().split(/\s+/).map(Number);
  ok('۵.۵ لحظه تا پایانِ جملهٔ گوینده می‌رود (نه آخرین واژهٔ عبارت)، دست‌کم ۶ ثانیه، حداکثر ۲۰',
     ends[0] === 12.2 && ends[1] === 12.2 && ends[2] <= 24.74 && ends[2] >= 19.7, se.stdout + se.stderr);
  /* ۹.۰۴ — عبارت دقیق پیدا نشد ⇒ بخشِ اصلیِ گفتارِ خودِ کلیپ، نه سکوت. کلیپِ اولِ قسمتِ ۷۲ (`1sP7uKbZ`، بهترین
     پنجره ۰٫۵۴ نزدیکِ ثانیهٔ ۴٫۶) در نمونهٔ پنجم اصلاً با صدا پخش نشد. */
  const mp = spawnSync('python3', ['-c', `
import sys, json; sys.path.insert(0, 'tools'); import clipfind as C
sp = [(0.0, 4.7), (4.7, 8.4), (8.4, 12.2), (12.9, 16.2), (16.2, 19.7), (30.0, 35.0)]
fx = json.load(open('tests/fixtures/clipwords.json', encoding='utf-8'))
c = [x for x in fx['clips'] if x['id'].startswith('1sP7uKbZ')][0]
words = [(t, s, e) for w, s, e in c['words'] for t in C.norm(w)]
bw = C.best_window(words, c['quote'])
print(json.dumps([C.main_part(sp, None), C.main_part(sp, 9.0), C.main_part([], None), round(bw[0], 2), C.accept(bw)]))`], { encoding: 'utf8' });
  let M = null; try { M = JSON.parse(String(mp.stdout).trim()); } catch (e) {}
  ok('۵.۷ بی نشانه ⇒ بلندترین گفتارِ پیوسته، ۶ تا ۲۰ ثانیه، از آغازِ جمله', M && M[0].from === 0 && M[0].end === 8.4 && M[0].how === 'longest', mp.stdout + mp.stderr);
  ok('۵.۸ نشانهٔ احتمالی ⇒ آغازِ همان جملهٔ گوینده (نه آغازِ کلِ گفتار)', M && M[1].from === 8.4 && M[1].end === 16.2 && M[1].how === 'probable', JSON.stringify(M && M[1]));
  ok('۵.۹ کلیپِ بی‌گفتار ⇒ هیچ (null)', M && M[2] === null);
  ok('۵.۱۰ (شاهد) کلیپِ اولِ قسمتِ ۷۲ با سنجشِ دقیق رد می‌شد — همان «اصلاً پخش نشد»', M && M[3] >= 0.45 && M[4] === false, String(M && M[3]));
  const rj5 = fs.readFileSync('tools/render.js', 'utf8');
  ok('۵.۱۱ رانر لحظه و آغازِ صحنه را از `main` می‌گیرد وقتی عبارت پیدا نشد',
     /const fb = h && !h\.found && h\.main/.test(rj5) && /from = Math\.max\(0, Number\(h\.main\.from\) - MKIT\.MK\.lead\)/.test(rj5) &&
     /'main': main_part\(cache\[f \+ '#spans'\], bw\[1\] if bw\[0\] >= 0\.45 else None\)/.test(fs.readFileSync('tools/clipfind.py', 'utf8')));
  ok('۵.۶ رانر طولِ لحظه را از `end` می‌گیرد و (۹.۱۱) به اندازهٔ کلیپ گسترش می‌دهد', /let stop = fb \? Number\(fb\.end\) : \(Number\(h\.end\) > Number\(h\.to\)/.test(rj5) && /const sz = momentSize\(h\.spans, from, stop, g, m\)/.test(rj5));
  ok('۵.۴ جملهٔ ساختگی در هیچ کلیپی پذیرفته نمی‌شود', got.every(g => !g.fake), JSON.stringify(got.map(g => g.fs)));
}

console.log('=== ۶) چیدمان و حرکت (۸.۹۹) — «همه وسط، ریز، بی‌افکت» ===');
{
  /* اسکرین‌شاتِ ساختگیِ گوشی: نوارِ وضعیتِ خاکستری بالا، حاشیهٔ سفید، محتوای پرجزئیات، نوارِ تیرهٔ پایین. */
  const shot = P('shot.png');
  ff(['-f', 'lavfi', '-i', 'color=c=white:s=1080x2400:d=1', '-f', 'lavfi', '-i', 'mandelbrot=s=1000x1500:end_pts=1',
      '-filter_complex', '[0:v]drawbox=x=0:y=0:w=1080:h=110:color=0x707070:t=fill,drawbox=x=0:y=2180:w=1080:h=220:color=0x202020:t=fill[b];' +
      '[b][1:v]overlay=40:330,format=rgb24', '-frames:v', '1', shot]);
  const box = MKIT.contentBox(FF, shot, null, { photo: true });
  ok('۶.۱ جعبهٔ محتوا: نوارِ وضعیت، حاشیهٔ سفیدِ بالا و نوارِ پایین بریده شد؛ خودِ محتوا ماند',
     box && box.y >= 300 && box.y <= 345 && box.y + box.h <= 1850 && box.y + box.h >= 1790 && box.x >= 30 && box.x <= 50,
     JSON.stringify(box));
  const pc = MKIT.photoClip(FF, shot, P('shot.mp4'), 8, { layout: 'right' });
  ok('۶.۲ اسکرین‌شاتِ بلند ⇒ «پیمایش»، و ۱۹۲۰×۱۰۸۰ به همان طول', pc.kind === 'scroll' &&
     Math.abs(MKIT.probe(FF, pc.file).dur - 8) < 0.2 && MKIT.probe(FF, pc.file).w === 1920, JSON.stringify(pc.kind));
  const lumaAt = (f, t, x, y, w, h) => {
    const b = execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', f, '-frames:v', '1',
      '-vf', 'crop=' + w + ':' + h + ':' + x + ':' + y + ',scale=16:16,format=gray', '-f', 'rawvideo', '-']);
    return Array.from(b);
  };
  const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  const dScroll = diff(lumaAt(pc.file, 0.5, 900, 100, 800, 800), lumaAt(pc.file, 7.5, 900, 100, 800, 800));
  ok('۶.۳ خودِ اسکرین‌شات حرکت می‌کند (آغاز و پایان فرق دارند)', dScroll > 8, dScroll.toFixed(1));
  const dLeft = diff(lumaAt(pc.file, 0.5, 40, 100, 500, 800), lumaAt(pc.file, 7.5, 40, 100, 500, 800));
  ok('۶.۴ چیدمانِ «راست»: نیمهٔ چپ پس‌زمینهٔ آرام است — جای کارتِ برداری', dLeft < 4, dLeft.toFixed(1));
  const wide = P('wide.png');
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1600x900:d=1', '-frames:v', '1', wide]);
  const pw = MKIT.photoClip(FF, wide, P('wide.mp4'), 6, { layout: 'left' });
  const dKb = diff(lumaAt(pw.file, 0.3, 560, 240, 800, 600), lumaAt(pw.file, 5.7, 560, 240, 800, 600));
  ok('۶.۵ عکسِ افقی ⇒ کن‌برنز روی کلِ قاب (افکت دیده می‌شود)', pw.layout === 'fill' && pw.kind === 'kb' && dKb > 3, dKb.toFixed(1));
  ok('۶.۶ چیدمان‌ها به نوبت‌اند، نه همه وسط', ['left', 'center', 'right'].every((L, i) => MKIT.layoutOf(i) === L) && MKIT.layoutOf(3) === 'left');
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۶.۷ رانر عکس را کلیپِ زنده می‌کند و «لحظه» چیدمانِ صحنه‌اش را می‌گیرد',
     /MKIT\.photoClip\(FF, srcImg, out \+ '\.mp4', want, \{ layout: layOf\[s\.n\], card: isCard,/.test(rj) &&
     /MKIT\.moment\(FF, g\.file, v, a, c\.from, c\.len, g\.info, enc, \{ layout: c\.layout/.test(rj));
}

console.log('=== ۷) کارتِ نوشته (۹.۰۱) — «حالت برداری کم استفاده شده بود» ===');
{
  const cov = P('cover.png');
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1280x720:d=1', '-frames:v', '1', cov]);
  const pk = MKIT.photoClip(FF, cov, P('card.mp4'), 6, { layout: 'right', card: true });
  const pr = MKIT.probe(FF, pk.file);
  ok('۷.۱ کارت ⇒ تمام‌قاب ۱۹۲۰×۱۰۸۰ به همان طول', pk.kind === 'card' && pk.layout === 'fill' && pr.w === 1920 &&
     Math.abs(pr.dur - 6) < 0.2, pk.kind + ' ' + pr.w + ' ' + pr.dur);
  /* لبه‌های تیز (اختلافِ دو پیکسلِ کنارِ هم > ۱۲) در اندازهٔ واقعی: نوشته و خط در تصویرِ محو نمی‌مانَد. */
  const sdOf = (f, t) => {
    const b = Array.from(execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', f, '-frames:v', '1',
      '-vf', 'crop=480:480:720:300,format=gray', '-f', 'rawvideo', '-']));
    const m = b.reduce((a, v) => a + v, 0) / b.length;
    let sharp = 0; for (let i = 1; i < b.length; i++) if (Math.abs(b[i] - b[i - 1]) > 12) sharp++;
    return { m: Math.round(m), sharp: sharp };
  };
  const kb = MKIT.photoClip(FF, cov, P('cardkb.mp4'), 6, { layout: 'right' });
  const a = sdOf(pk.file, 1), b = sdOf(kb.file, 1);
  ok('۷.۲ پس‌زمینهٔ کارت محو و تیره‌تر از همان کاور است — جای نوشته', a.sharp < b.sharp * 0.2 && a.m < b.m,
     JSON.stringify({ card: a, plain: b }));
  /* ۹.۰۴: سنجهٔ شلوغی تصویرِ صحنه را می‌بیند؛ در نمونهٔ پنجم ده کارت از نوزده «شلوغ» کنار رفتند و کاورِ خالی ماند.
     shoot بدَل است (مستطیلِ مات روی زمینهٔ شفاف) — آنچه سنجیده می‌شود تصمیمِ جاگذاری است، نه مرورگر. */
  const OVL = require('../tools/overlay.js');
  const busy = P('busy.png');
  ff(['-f', 'lavfi', '-i', 'mandelbrot=s=1920x1080', '-frames:v', '1', busy]);
  const ctx = { ff: FF, ffRun: a => ff(a), dir: dir, shoot: (h, png) => {
    ff(['-f', 'lavfi', '-i', 'color=c=black@0:s=1920x1080,format=rgba', '-f', 'lavfi', '-i', 'color=c=white:s=640x420,format=rgba',
        '-filter_complex', 'overlay=200:200:format=auto', '-frames:v', '1', png]); return png; } };
  const ov = OVL.ovNorm({ kind: 'points', title: 'تیتر', lines: ['یک', 'دو', 'سه'] });
  const r0 = OVL.render(ctx, ov, busy, 1, []);
  const r1 = OVL.render(ctx, ov, busy, 2, [], { force: true });
  ok('۷.۳ زمینهٔ شلوغ بی force ⇒ کنار می‌رود؛ صحنهٔ کارت (force) ⇒ می‌نشیند، با پنل (نه آرام) و سه مرحلهٔ آشکارشدن',
     r0 && r0.skip === 'busy' && r1 && r1.file && fs.existsSync(r1.file) && r1.forced === true && r1.calm === false &&
     (r1.stages || []).length === 3, JSON.stringify({ r0: r0 && r0.skip, r1: r1 && (r1.skip || r1.forced), st: r1 && (r1.stages || []).length }));
  const sk = fs.readFileSync('tools/scenekit.js', 'utf8');
  ok('۷.۴ scenekit برای صحنهٔ کارت force می‌فرستد', /OVL\.render\(ovCtx, s\.ov, ctx\.imgs\[String\(s\.n\)\], k, avoid, \{ force: !!\(s\.media && s\.media\.card\) \}\)/.test(sk));
}

console.log('=== ۴) سیم‌کشی ===');
{
  const r = fs.readFileSync('tools/render.js', 'utf8');
  ok('۴.۱ نقشهٔ رندر حالت، آمارِ رسانه و inserts را می‌نویسد', /map\.items\[it\.key\]\.mode = vr\.mode/.test(r) &&
     /map\.items\[it\.key\]\.inserts = vr\.inserts/.test(r) && /map\.items\[it\.key\]\.media = vr\.media/.test(r));
  const w = fs.readFileSync('.github/workflows/render.yml', 'utf8');
  ok('۴.۲ رانر faster-whisper دارد (همان که clipfind.py می‌خواهد)', /faster-whisper/.test(w));
}

console.log('=== ۹) پوستهٔ کارت از ژانر (۹.۱۴، «این حالتِ برداری انگار مطلبِ علمی است در حالی که طنز است») ===');
{
  const OVL = require('../tools/overlay.js');
  const base = OVL.palette(null, { lum: 0.3 }, 0);
  const q = OVL.ovNorm({ kind: 'quote', title: 'بدبخت! تو هر چی داری صدقه‌سرِ من و خانواده‌مه!', lines: ['زنِ خبرنگار'] });
  const h0 = OVL.html(OVL.ovNorm({ kind: 'headline', title: 'کلاغ‌نیوز؟ اجازه بدید شما!', lines: [] }), 820, base, 0, false, 'right', -1);
  const cp = OVL.skin(base, 'comedy', 0);
  const h1 = OVL.html(OVL.ovNorm({ kind: 'headline', title: 'کلاغ‌نیوز؟ اجازه بدید شما!', lines: [] }), 820, cp, 0, false, 'right', -1);
  const hq = OVL.html(q, 760, cp, 0, false, 'right', -1);
  ok('۹.۱ طنز: لبهٔ ضخیم، سایهٔ کارتونی، کج، زمینهٔ زرد — و برچسبِ «صحنه» به‌جای «مفهومِ کلیدی/پرسش»',
     /box-shadow:10px 10px 0/.test(h1) && /rotate\(-1\.6deg\)/.test(h1) && cp.panel === '#FFE45E' && /صحنه/.test(h1) &&
     !/مفهومِ کلیدی|>پرسش</.test(h1));
  ok('۹.۲ نقل‌قولِ طنز بادکنکِ گفت‌وگوست (دُم دارد، گیومهٔ درسی ندارد)', /class="cd q"/.test(hq) && /\.cd\.q::before/.test(hq) && !/<svg width="56"/.test(hq));
  ok('۹.۳ بی ژانر همان پوستهٔ پیشین است (هیچ قاعدهٔ تازه‌ای در CSS)', OVL.skin(base, '', 0) === base && !/rotate\(/.test(h0) && /مفهومِ کلیدی|پرسش/.test(h0));
  ok('۹.۴ کارت‌های پیاپیِ طنز یک‌رنگ نیستند', OVL.skin(base, 'comedy', 1).panel !== OVL.skin(base, 'comedy', 0).panel);
  const ers = OVL.skin(base, 'eerie', 0);
  ok('۹.۵ رازآلود: تیره با تأکیدِ نارنجیِ سوخته؛ احساسی: کرمیِ نرم', ers.dark && ers.a1 === '#E0662E' && !OVL.skin(base, 'tender', 0).dark);
  const ov = fs.readFileSync('tools/overlay.js', 'utf8'), sk = fs.readFileSync('tools/scenekit.js', 'utf8'),
        rj = fs.readFileSync('tools/render.js', 'utf8'), yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  const rend = ov.slice(ov.indexOf('function render('), ov.indexOf('function windowOf('));
  /* ۹.۱۵: **هر** درِ صفِ رندرِ رسانه‌ای ژانر را از خروجیِ vmBuild_ می‌برد — نمونهٔ چهارمِ ۷۳ از درِ نمونه رفت و بی ژانر ماند. */
  const vmS = fs.readFileSync('src/37_VarietyMedia.gs', 'utf8');
  const asks = (yt + '\n' + vmS).split('ytRenderAsk_({').slice(1).map(x => x.slice(0, 700)).filter(x => /media: true/.test(x));
  ok('۹.۵-ب هر درخواستِ رندرِ رسانه‌ای (انتشار و نمونه) ژانرِ vmBuild_ را می‌برد، و ژانر یک‌جا حساب می‌شود',
     asks.length >= 2 && asks.every(x => /genre: (vmr|r)\.genre/.test(x)) && /out\.genre = em === 'mixed'/.test(vmS), asks.length + ' در');
  ok('۹.۶ سیم‌کشی: ژانرِ قسمت ⇒ صفِ رندر ⇒ scenekit ⇒ هر پالتِ کارت (هیچ palette بی پوسته نمانده)',
     /if \(item\.genre\) row\.genre = String\(item\.genre\);/.test(yt) &&
     /genre: String\(it\.genre \|\| ''\)/.test(rj) && /genre: ctx\.genre \|\| ''/.test(sk) &&
     (rend.match(/skin\(palette\(/g) || []).length === 4 && !/[^(]palette\(an/.test(rend.replace(/skin\(palette\(an/g, '')));
}

console.log('=== ۱۲) زیرِ سقفِ آپلود (۹.۳۷) ===');
{
  /* ۷۳ و ۷۴ با ۵۸ و ۷۶ مگابایت ساخته شدند و موتور «نشد: فایلِ ویدئو ۵۰ مگابایت است» گفت — هیچ‌کدام منتشر نشد. */
  const big = path.join(dir, 'big.mp4');
  execFileSync(R.ffmpegExe(), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=4',
    '-f', 'lavfi', '-i', 'sine=f=300:d=4', '-vf', 'noise=alls=60:allf=t', '-c:v', 'libx264', '-crf', '8', '-c:a', 'aac', '-shortest', big]);
  const before = fs.statSync(big).size / 1048576;
  const nt = [];
  const f = R.fitSize(big, dir, nt, 1);
  const after = fs.statSync(big).size / 1048576;
  ok('۱۲.۱ فایلِ بالای سقف بازکدگذاری می‌شود و زیرِ سقف می‌آید، با صدا', before > 1.5 && after <= 1 && f.how === 'بازکدگذاری' &&
     /Audio:/.test(require('child_process').spawnSync(R.ffmpegExe(), ['-hide_banner', '-i', big], { encoding: 'utf8' }).stderr) && /⇒/.test(nt.join(' ')),
     before.toFixed(2) + ' ⇒ ' + after.toFixed(2) + ' MB · ' + nt.join(' '));
  const f2 = R.fitSize(big, dir, [], 1);
  ok('۱۲.۲ زیرِ سقف ⇒ دست نمی‌خورد', f2.how === 'زیرِ سقف');
  const rs = fs.readFileSync('tools/render.js', 'utf8'), ks = fs.readFileSync('tools/scenekit.js', 'utf8');
  ok('۱۲.۳ بودجهٔ بیتِ صحنه‌ها روی طولِ نهایی (صوت + لحظه‌ها)، لحظه‌ها هم سقفِ بیت دارند، و سدِ اندازه پیش از تحویل',
     /vmaxSec: durSec \+ moSec/.test(rs) && /vmaxFor\(Math\.max\(Number\(ctx\.durSec\) \|\| 0, Number\(ctx\.vmaxSec\) \|\| 0\)\)/.test(ks) &&
     /'-maxrate', String\(moMax\)/.test(rs) && /fit = fitSize\(dest, dir, notes\)/.test(rs));
}

if (process.env.KEEP !== '1') { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} } else console.log('    (پوشه ماند: ' + dir + ')');
console.log('=== ۱۳) تکهٔ تیرهٔ کلیپ (۹.۴۳، صحنهٔ ۱۴ِ قسمتِ ۷۴ دو بار «قابِ خالی») ===');
{
  const d13 = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dark-'));
  const src = path.join(d13, 'dk.mp4');
  execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x060606:s=320x180:r=24:d=10',
                    '-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=24:d=10', '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]',
                    '-map', '[v]', '-pix_fmt', 'yuv420p', src]);
  const b1 = MKIT.brightFrom(FF, src, 1, 6, 20);
  ok('۱۳.۱ تکهٔ سیاه (۱ تا ۷) به نزدیک‌ترین تکهٔ روشن می‌رود', b1.was > 0.9 && b1.from >= 9.5 && b1.from <= 10.5 && b1.dark <= 0.1,
     JSON.stringify(b1));
  const b2 = MKIT.brightFrom(FF, src, 12, 6, 20);
  ok('۱۳.۲ تکهٔ روشن دست نمی‌خورد', b2.from === 12 && b2.was === 0, JSON.stringify(b2));
  const c = MKIT.clip(FF, src, path.join(d13, 'o.mp4'), 1, 6, null, null, { layout: 'center' });
  const fr = SKIT.gray(FF, c.file, 3);
  ok('۱۳.۳ و خودِ کلیپِ ساخته‌شده خالی نیست — همان سنجهٔ qa', c.darkMoved && fr && SKIT.sd(fr) >= SKIT.SK.qaBlankSd,
     'sd=' + (fr ? SKIT.sd(fr).toFixed(1) : 'نه') + ' from=' + c.from);
  ok('۱۳.۴ رانر جابه‌جایی را در notes می‌گوید و «ادامه»/usedTo از آغازِ واقعی حساب می‌شود',
     /c\.darkMoved/.test(fs.readFileSync('tools/render.js', 'utf8')) && /if \(c\.from !== undefined\) from = c\.from;/.test(fs.readFileSync('tools/render.js', 'utf8')));
}

console.log('=== ۱۴) تصویرِ یخ‌زده در فایلِ نهایی (۹.۷۱، «از همه جا» ۷۸: ۲۷ ثانیه قابِ تارِ ساکن، سنجش «سالم») ===');
{
  /* ۶ ثانیه متحرک، ۱۴ ثانیه یک قابِ ساکن (مثلِ لحظه‌ای که تصویرش تمام شده)، ۶ ثانیه متحرک.
     پوشهٔ خودش: پوشهٔ مشترکِ بالا را بخش‌های پیشین پاک کرده‌اند. */
  const fdir = fs.mkdtempSync(path.join(os.tmpdir(), 'frz-'));
  const Q = n => path.join(fdir, n);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=6', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=6',
      '-filter_complex', '[0:v]split[a][b];[b]trim=end_frame=1,loop=loop=335:size=1,setpts=N/24/TB[f];[a][f][1:v]concat=n=3:v=1:a=0[v]',
      '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', Q('frz.mp4')]);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=14', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', Q('mov.mp4')]);
  const fz = MKIT.freezes(FF, Q('frz.mp4'), MKIT.MK.freezeMax);
  ok('۱۴.۱ بازهٔ ساکنِ ۱۴ ثانیه‌ای یک بار، سرِ جایش (~۶ تا ~۲۰) پیدا شد',
     fz.length === 1 && fz[0].s > 5 && fz[0].s < 7.5 && fz[0].e > 18.5 && fz[0].e < 21, JSON.stringify(fz));
  const fz0 = MKIT.freezes(FF, Q('mov.mp4'), MKIT.MK.freezeMax);
  ok('۱۴.۲ کلیپِ متحرک هیچ یخ‌زدگی ندارد', fz0.length === 0, JSON.stringify(fz0));
  const rs = fs.readFileSync('tools/render.js', 'utf8');
  const iFit = rs.indexOf("stage('اندازهٔ فایل: زیرِ سقفِ آپلود')"), iFz = rs.indexOf('MKf.freezes(ffmpegExe(), dest');
  ok('۱۴.۳ سنجشِ یخ‌زدگی پس از لای‌گذاریِ لحظه‌ها و بازکدگذاریِ اندازه، روی همان فایلِ تحویلی، و سنجش را رد می‌کند',
     iFit > 0 && iFz > iFit && /qa\.ok = false;/.test(rs.slice(iFz, iFz + 600)));
}

console.log('=== ۱۵) لحظه‌ای که تصویرش ساکن است، کنار می‌رود (۹.۹۴) ===');
{
  const d15 = fs.mkdtempSync(path.join(os.tmpdir(), 'mrt15-')), P = n => path.join(d15, n);
  /* «از همه جا» ۷۸ دو بار با «تصویر ۱ جا یخ زد (۴۹۲–۵۱۹ث)» رد شد — هر دو بار همان لحظه: کلیپی با صدا و یک قابِ ثابت.
     ffmpegِ واقعی: یک کلیپِ ساکن و یک کلیپِ متحرک، هر دو با صدا؛ `splice` بدل می‌شود تا ببینیم کدام به لای‌گذاری رسید. */
  ff(['-f', 'lavfi', '-i', 'color=c=gray:s=640x360:r=24:d=30', '-f', 'lavfi', '-i', 'sine=f=500:d=30',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', P('still.mp4')]);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=30', '-f', 'lavfi', '-i', 'sine=f=700:d=30',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', P('moving.mp4')]);
  const fz = MKIT.freezes(FF, P('still.mp4'), MKIT.MK.freezeMax);
  ok('۱۵.۰ یخ‌زدگی‌ای که تا پایانِ فایل می‌مانَد هم دیده می‌شود (freeze_end ندارد)', fz.length === 1 && fz[0].d >= 25, JSON.stringify(fz));
  const keepSplice = MKIT.splice; let got = null;
  MKIT.splice = (ffx, silent, wav, parts, out) => { got = parts; fs.copyFileSync(silent, out); return { inserts: parts.map(x => ({ at: x.at, d: x.len })) }; };
  const silent = P('sil.mp4');
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', silent]);
  const dest = P('mo-dest.mp4'); fs.copyFileSync(silent, dest);
  const mp = { got: { S: { file: P('still.mp4'), info: MKIT.probe(FF, P('still.mp4')) }, M: { file: P('moving.mp4'), info: MKIT.probe(FF, P('moving.mp4')) } },
               moCut: [{ ok: true, m: { at: 20 }, url: 'S', from: 2, len: 25 }, { ok: true, m: { at: 60 }, url: 'M', from: 2, len: 25 }] };
  const notes = [];
  ff(['-f', 'lavfi', '-i', 'sine=f=300:d=40', '-ac', '1', '-c:a', 'pcm_s16le', P('narr.wav')]);
  const res = R.spliceMoments({ moments: [{}, {}], musicGate: false }, [{}, {}], mp, silent, P('narr.wav'), dest, d15, notes);   // ۱۴.۱: صدای ساختگیِ سینوسی
  MKIT.splice = keepSplice;
  ok('۱۵.۱ کلیپِ ساکن به لای‌گذاری نرسید، کلیپِ متحرک رسید', got && got.length === 1 && got[0].at === 60, JSON.stringify((got || []).map(x => x.at)));
  ok('۱۵.۲ و علت گفته شد (نه بی‌صدا)', res.stat.still === 1 && /ساکن/.test(notes.join(' ')), notes.join(' | '));
}

console.log('=== ۱۶) «از همه جا» ۸۳: کارت روی محوِ اسکرین‌شاتِ تیره = قابِ خالی (۱۰.۸) ===');
{
  fs.mkdirSync(dir, { recursive: true });            // پوشهٔ موقت در خطِ ۵۰۴ پاک شده است
  /* شکلِ واقعی: نظرهای اینستاگرامِ حالتِ تیره — چند خطِ نازکِ سفید روی تقریباً سیاه. محوشده ⇒ سیاهِ یکدست (sd ۲٫۶ در قابِ واقعیِ ۸۳). */
  const dark = P('dark-shot.png');
  ff(['-f', 'lavfi', '-i', 'color=c=0x0d0d0d:s=1080x2340', '-vf',
      'drawbox=x=120:y=300:w=700:h=6:color=white:t=fill,drawbox=x=120:y=360:w=520:h=6:color=white:t=fill,drawbox=x=120:y=900:w=640:h=6:color=white:t=fill',
      '-frames:v', '1', dark]);
  const col = P('col.png');
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=1920x1080:d=1', '-frames:v', '1', col]);
  const a = MKIT.cardFlat(FF, dark), b = MKIT.cardFlat(FF, col);
  ok('۱۶.۱ زمینهٔ محوِ اسکرین‌شاتِ تیره «یکدست» است؛ قابِ رنگیِ کلیپ نه', a.flat === true && b.flat === false, JSON.stringify({ dark: a, color: b }));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  /* ۲۳.۷: این سنجه تا ۲۳.۶ متنِ همان کدی را می‌خواند که کاور را به‌جای عکس نشان می‌داد («خودِ عکس» = `g.file` = کاورِ صحنهٔ کارت).
     رفتارِ «پس از عکس» حالا با خودِ خروجی سنجیده می‌شود: `run_v237_test.js` §۷. */
  ok('۱۶.۲ رانر: زمینهٔ یکدستِ کارت **پیش از** ساخت سنجیده می‌شود، نه پس از آن',
     /const cf = MKIT\.cardFlat\(FF, srcImg\);\s*if \(cf\.flat\) \{\s*isCard = false; srcImg = g\.file;/.test(rj) &&
     rj.indexOf('MKIT.cardFlat(FF, srcImg)') < rj.indexOf("MKIT.photoClip(FF, srcImg, out + '.mp4', want, { layout: layOf[s.n], card: isCard,"));   // ۱۵.۷: + bgVideo
  const pd = MKIT.photoClip(FF, dark, P('dark-plain.mp4'), 6, { layout: 'left' });
  const g = require('../tools/scenekit.js');
  const sdPlain = g.sd(g.gray(FF, pd.file, 3));
  const pc = MKIT.photoClip(FF, dark, P('dark-card.mp4'), 6, { layout: 'left', card: true });
  const sdCard = g.sd(g.gray(FF, pc.file, 3));
  ok('۱۶.۳ همان اسکرین‌شات: کارتِ محو را QA «خالی» می‌خواند؛ نمایشِ خودِ عکس نه — همان سنجهٔ رانر',
     sdCard < g.SK.qaBlankSd && sdPlain >= g.SK.qaBlankSd, JSON.stringify({ card: sdCard.toFixed(1), plain: sdPlain.toFixed(1), thr: g.SK.qaBlankSd }));
  if (process.env.KEEP !== '1') { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
}

console.log('=== ۱۷) کلیپِ ساکن در صحنهٔ خودش (۱۵.۰، «از همه جا» ۸۸: لحظه کنار رفت ولی تکهٔ بی‌صدا ۲۰ ثانیه یخ زد) ===');
{
  const d17 = fs.mkdtempSync(path.join(os.tmpdir(), 'mrt17-')), P = n => path.join(d17, n);
  ff(['-f', 'lavfi', '-i', 'color=c=gray:s=640x360:r=24:d=30', '-vf', 'drawbox=x=100:y=80:w=200:h=120:color=red:t=fill',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', P('still.mp4')]);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', P('moving.mp4')]);
  const cs = MKIT.clip(FF, P('still.mp4'), P('cs.mp4'), 2, 20, null, null, { layout: 'center' });
  const fzS = MKIT.freezes(FF, cs.file, MKIT.MK.freezeMax);
  const ps = MKIT.probe(FF, cs.file) || {};
  ok('۱۷.۱ تکهٔ کلیپِ ساکن دیگر یخ نمی‌زند، و گفته می‌شود که عوض شد',
     fzS.length === 0 && Array.isArray(cs.stillFix) && cs.stillFix.length >= 1 && Math.abs((ps.dur || 0) - cs.len) < 0.6 && ps.w === 1920,
     JSON.stringify({ fz: fzS, fix: cs.stillFix, dur: ps.dur, len: cs.len, w: ps.w }));
  const cm = MKIT.clip(FF, P('moving.mp4'), P('cm.mp4'), 2, 20, null, null, { layout: 'center' });
  ok('۱۷.۲ کلیپِ متحرک دست نمی‌خورد', cm.stillFix === null, JSON.stringify(cm.stillFix));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۱۷.۳ رانر شمار و علت را در یادداشتِ برش می‌آورد', /if \(c\.stillFix\) \{ st\.stillFix = /.test(rj));
  if (process.env.KEEP !== '1') { try { fs.rmSync(d17, { recursive: true, force: true }); } catch (e) {} }
}

console.log('\n✅ همهٔ ' + pass + ' سنجهٔ ساختِ ویدئوی رسانه‌ای گذشت.');
