#!/usr/bin/env node
/* یک ریلز از روی فایل سفارش.
 *
 *   node tools/reel.js <پوشهٔ سفارش>      پوشه باید reel.json داشته باشد؛ خروجی در <پوشه>/out
 *
 * رندر را همان ماژول موتور می‌سازد (tools/reelkit.js در ریشهٔ ریپو): چیزی دانلود یا آپلود نمی‌کند و به صف رندر،
 * کانال‌ها و ریلیز عمومی کاری ندارد. اگر reel.json فایل صدا نداشته باشد، ai.py آن را می‌سازد.
 *
 * reel.json: { lang:"fa"|"ar", hook, kicker, coverTitle, emph:[], images:["a.jpg"],
 *              lines:[{text, img, say?}], voice:{file, trim?} | {name}, end:{l1,l2}, cover?, tail?, speed?, logo?, label?, wide?, crf?, no_product?,
 *              title, idea, scenes:[] (آنچه در هر عکس images دیده می‌شود), caption, tags:[] }      سطر آخر برای نقشهٔ نماها و کپشن
 *   img   شمارهٔ عکس در images، از صفر                 say  همان جمله با اعراب، فقط برای خواندن گفتارساز
 *   tail  چند ثانیه کارت پایانی بی‌صدا پس از حرف (۳٫۲)   end  نام و نشانی فروشگاه روی همان کارت
 *   cover شمارهٔ عکس کاور و کارت پایانی در images؛ اگر نباشد، عکس جملهٔ اول
 *   speed ۰٫۸۵ تا ۱٫۲۵: تندتر یا کندتر، بی آنکه صدا از نو ساخته شود
 *   label فقط برای نمونه‌کار: «نمونه» یا «نموذج»         wide نسخهٔ افقی ۱۹۲۰×۱۰۸۰ هم ساخته شود
 *   no_product مشتری محصولی برای نشان دادن ندارد (کافه، آموزشگاه)؛ بی آن، pack.py ریلز بی عکس مشتری را رد می‌کند
 *
 * عکس مشتری، هر شکلی که باشد، بریده نمی‌شود: کامل و مثل یک کارت، در جایی که نوشته روی آن نمی‌افتد. فقط صحنهٔ هوش مصنوعی
 * تمام‌صفحه است و نام فایلش باید با scene شروع شود. تصویری که نامش با card شروع می‌شود کارت عدد یا نوشته‌ای است که خودمان ساخته‌ایم.
 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../../../..');
const RK = require(path.join(ROOT, 'tools/reelkit.js'));
const SK = require(path.join(ROOT, 'tools/scenekit.js'));
const CK = require(path.join(ROOT, 'tools/cardkit/index.js'));
const page = require('./page.js');
const PY = process.env.PYTHON || 'python3';

const ff = a => execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error'].concat(a), { stdio: ['ignore', 'ignore', 'inherit'] });
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], { encoding: 'utf8' }));
const py = a => execFileSync(PY, [path.join(__dirname, 'ai.py')].concat(a), { encoding: 'utf8', maxBuffer: 1 << 24 });
const stamp = t => { const ms = Math.max(0, Math.round(t * 1000)), p = (n, l) => String(n).padStart(l, '0');
  return p(Math.floor(ms / 3600000), 2) + ':' + p(Math.floor(ms / 60000) % 60, 2) + ':' + p(Math.floor(ms / 1000) % 60, 2) + ',' + p(ms % 1000, 3); };

/** بلندی گفتار، LUFS؛ سکوت کارت پایانی در آن حساب نمی‌شود. گفتارساز هر بار یک بلندی می‌دهد (از ‎−۱۴ تا ‎−۲۰ دیده شد)، پس همه به LOUD می‌رسند. */
const LOUD = -14;
const loudness = (f, cut) => { const m = String(spawnSync('ffmpeg', ['-hide_banner'].concat(cut ? ['-t', String(cut)] : [], ['-i', f, '-vn', '-af', 'ebur128', '-f', 'null', '-']), { encoding: 'utf8' }).stderr).match(/I:\s+(-?[\d.]+) LUFS/g);
  return m ? Number(m[m.length - 1].replace(/[^\d.-]/g, '')) : NaN; };
/** گین ثابت تا LOUD؛ اوج‌ها زیر سقف می‌مانند. صدایی که بلندی‌اش خوانده نشود یا بیش از ۱۸ دسی‌بل فاصله داشته باشد دست نمی‌خورد. */
const level = i => { const g = LOUD - i; return Number.isFinite(g) && Math.abs(g) > 0.3 && Math.abs(g) <= 18 ? 'volume=' + g.toFixed(1) + 'dB,alimiter=limit=0.95:level=0,' : ''; };

const sha = x => crypto.createHash('sha1').update(x).digest('hex');
const dataUrl = f => 'data:image/' + (/png$/i.test(f) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');

/* جای نوشته‌ها را رندرگیر موتور تعیین می‌کند: جملهٔ i در POS[i % 3] می‌نشیند و جملهٔ اول، قلاب، در ۳۰۰. از خود همان فایل خوانده می‌شود. */
const KIT = fs.readFileSync(path.join(ROOT, 'tools/reelkit.js'), 'utf8');
const POS = (KIT.match(/const POS = \[(\d+), (\d+), (\d+)\]/) || []).slice(1).map(Number);
const LOGO = (KIT.match(/top:(\d+)px;left:0;right:0;text-align:center">' \+ logoImg\(mark, (\d+)\)/) || []).slice(1).map(Number);   // لوگوی کاور: از کجا و به چه بلندی
const ENDCARD = 'background:rgba(6,10,18,.82)';               // فقط در کارت پایانی رندرگیر هست
if (POS.length !== 3 || LOGO.length !== 2 || KIT.split(ENDCARD).length !== 2 || !KIT.includes('.hl{')) throw new Error('جای نوشته‌ها، کارت پایانی یا لوگوی کاور در tools/reelkit.js پیدا نشد؛ چیدن عکس محصول را با آن هماهنگ کن');
const COVER_TOP = LOGO[0] + LOGO[1] + 30;
const ZOOM = 1.16, MID = 960;                                 // بزرگ‌نمایی آرام رندرگیر، دور مرکز قاب
const above = y => y <= MID ? y : MID + (y - MID) / ZOOM;     // پایین‌ترین جایی که پس از بزرگ‌نمایی هم بالای y می‌ماند
const below = y => y >= MID ? y : MID - (MID - y) / ZOOM;

/** بزرگ‌ترین جای خالی برای عکس w×h وقتی نوشته‌های این جمله‌ها روی قاب‌اند. روی کاور، title جایی است که عکس از آن شروع می‌شود: زیر لوگو. */
function place(w, h, idx, hook, title) {
  const bands = title ? [[1130, 1920]] : idx.map(i => i === 0 && hook ? [280, 330 + 112 * Math.ceil(hook.length / 26)] : [POS[i % 3] - 20, POS[i % 3] + 250]);
  let free = [[title || 184, 1640]];
  bands.forEach(([p, q]) => { free = [].concat.apply([], free.map(([a, b]) => [[a, Math.min(b, above(p))], [Math.max(a, below(q)), b]])).filter(([a, b]) => b - a > 60); });
  const best = free.map(([a, b]) => { const k = Math.min(880 / w, (b - a) / h); return { w: w * k, h: h * k, y: (a + b) / 2 - h * k / 2 }; }).sort((x, y) => y.w - x.w)[0];
  if (!best || best.w * best.h < 130000) throw new Error('عکس محصول کنار نوشته جا نشد؛ برای هر جمله یک عکس بگذار');
  return best;
}
/** عکس کامل روی پس‌زمینهٔ تار. عکس با زمینهٔ سفید، پس‌زمینه را از صحنهٔ کناری یا یک رنگ آرام می‌گیرد. */
function card(exe, file, box, scene, png) {
  const white = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'crop=iw/16:ih/16:0:0,scale=1:1,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'])[0] > 225;
  const bg = white ? scene : file;
  return SK.shoot(exe, '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#16323d}div,img{position:absolute}</style>' +
    '<div style="inset:0;overflow:hidden;background:linear-gradient(160deg,#1d5566,#0d1726)">' + (bg ? '<img src="' + dataUrl(bg) + '" style="left:-90px;top:-90px;width:1260px;height:2100px;object-fit:cover;filter:blur(42px) brightness(.55)">' : '') + '</div>' +
    '<img src="' + dataUrl(file) + '" style="left:' + ((1080 - box.w) / 2).toFixed(1) + 'px;top:' + box.y.toFixed(1) + 'px;width:' + box.w.toFixed(1) + 'px;height:' + box.h.toFixed(1) + 'px;border-radius:26px;box-shadow:0 26px 80px rgba(0,0,0,.6)">', png, 1080, 1920, ff);
}

/** نوشتهٔ روی تصویر: نقطه و ویرگول آخر عبارت می‌افتد، و نوشتهٔ تیرهٔ روی کادر زرد سایه ندارد. */
const neat = h => h.replace('.hl{', '.hl{text-shadow:none;-webkit-text-stroke:0;').replace(/\u2060\u0650/g, '').replace(/[.،؛:,]+(<\/div><\/div>)$/, '$1');
/** عبارت‌های روی تصویر، ۲ تا ۵ واژه. رندرگیر موتور هر چهار واژه می‌شکند، حتی وسط «دو | عدد» یا پیش از «را»؛ این‌جا ارزان‌ترین شکست‌های هر جمله پیدا می‌شود و با دو نشانهٔ خودش به او گفته می‌شود:
 *  «،» یعنی این‌جا بشکن، و کسرهٔ پنهان یعنی نشکن. neat هر دو را برمی‌دارد. */
const STOP = /[،؛:,.؟?!]$/, COUNT = /^([\d۰-۹٠-٩]+|یک|دو|سه|چهار|پنج|شش|هفت|هشت|ده|بیست|سی|چهل|پنجاه|شصت|هفتاد|هشتاد|نود|صد|هزار|میلیون)$/;
const HOLD = /^(روی|زیر|کنار|داخل|بالای|پشت|بدون|بین|میان|فقط|خیلی|پیش|پس|لا|لم|لن|ما|قد|غير|قبل|بعد|عند|ليس|ليست|فوق|تحت|أكثر)$/, TAIL = /^(را|است|نیست|هستند|نیستند|بود|شد|شود|کند|کنید|کنیم|باشد|باشید|دارد|دارید|می‌شود|می‌کند|می‌کنید|می‌کنیم)$/;
const DANGLE = new RegExp((KIT.match(/const DANGLE = \/(.+)\/;/) || ['', '(?!)'])[1]), bareWord = x => x.replace(/[\u064B-\u0652\u0670«»"'،؛:,.!?؟…]/g, '');                 // رندرگیر پس از این واژه‌ها هرگز نمی‌شکند
function phrases(s) {
  const w = s.split(/\s+/).filter(Boolean), n = w.length, best = [0], from = [0], cut = new Set(), stop = w.map(x => STOP.test(x)), b = w.map(bareWord);
  for (let j = 1; j <= n; j++) {
    best[j] = Infinity;
    for (let i = Math.max(0, j - 5); i < j; i++) {
      const L = j - i, long = w.slice(i, j).join(' ').length, k = j - 1;
      if (best[i] === Infinity || (L === 5 && long > 24) || (j < n && (L === 1 || DANGLE.test(b[k]))) || stop.slice(i + 1, k).includes(true)) continue;
      const end = j === n ? 0 : stop[k] ? 0 : 4 + (HANG.test(b[k]) || HOLD.test(b[k]) || COUNT.test(b[k]) ? 9 : 0) + (/[ٔۀ\u0650]$/.test(w[k]) ? 4 : 0) + (TAIL.test(b[j]) ? 6 : 0) - (LINK.test(b[j]) || /^و[أ-ي]{3,}/.test(b[j]) ? 2 : 0);
      const c = best[i] + [0, 9, 1, 0, 1, 3][L] + Math.max(0, long - 22) + (stop[i] && L > 1 ? 8 : 0) + end; if (c < best[j]) { best[j] = c; from[j] = i; }
    }
  }
  if (best[n] === Infinity) return s;
  for (let j = n; j > 0; j = from[j]) cut.add(j - 1);
  let c = 0; return w.map((x, k) => { c++; if (cut.has(k)) { c = 0; return k === n - 1 || /[،؛:,]$/.test(x) ? x : x + '،'; } return c > 3 || (c === 3 && k + 2 === n) ? x + '\u2060\u0650' : x; }).join(' ');
}
/** واژهٔ برجسته‌ای که نشانهٔ «نشکن» وسطش افتاده هم باید برجسته بماند */
const emphasis = L => [].concat.apply([], L.map(e => { const p = e.split(' '); return [e].concat(p.slice(1).map((_, i) => p.map((x, k) => k === i ? x + '\u2060\u0650' : x).join(' '))); }));
/** کارت پایانی: عکس محصول، روشن و کامل، و زیرش لوگو، نام فروشگاه و یک سطر. کارت خود رندرگیر نوشته‌ای ریز روی زمینهٔ تقریباً سیاه است.
 *  p عکس مشتری است؛ اگر نباشد، نوشته پایین زمینهٔ bg می‌نشیند، چون صورت آدم‌ها در صحنه معمولاً نیمهٔ بالاست. */
function endCard(exe, end, p, bg, logo, scene, png) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), k = p && Math.min(860 / p.w, (logo ? 600 : 760) / p.h);
  const box = p && { w: p.w * k, h: p.h * k, y: Math.max(210, (1920 - p.h * k - (logo ? 620 : 440)) / 2 - 50) }, base = p ? card(exe, p.file, box, scene, png + '.base.png') : bg, long = String(end.l1).length > 24;
  return '<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:transparent;font-family:Vazirmatn,"Noto Sans Arabic",sans-serif;direction:rtl}</style>' +
    '<div style="position:absolute;inset:0;background:url(' + dataUrl(base) + ') center/cover"></div>' + (p ? '' : '<div style="position:absolute;inset:0;background:rgba(6,10,18,.6)"></div>') +
    '<div style="position:absolute;top:' + (p ? box.y + box.h + 64 : logo ? 1060 : 1180).toFixed(0) + 'px;left:60px;right:60px;text-align:center;color:#fff;text-shadow:0 4px 26px rgba(0,0,0,.75)">' +
    (logo ? '<img src="' + logo.data + '" style="box-sizing:border-box;height:150px;max-width:450px;object-fit:contain;display:block;margin:0 auto 34px;' + logo.look(150) + '">' : '') +
    '<div style="font-weight:900;font-size:' + (long ? 72 : 90) + 'px;line-height:1.4">' + esc(end.l1) + '</div>' +
    (end.l2 ? '<div style="width:130px;height:8px;border-radius:8px;background:#ffe14d;margin:26px auto 22px"></div><div style="font-weight:700;font-size:54px;line-height:1.5;color:#ffe14d">' + esc(end.l2) + '</div>' : '') + '</div>';
}

const isRgba = f => probe(f).streams[0].pix_fmt === 'rgba';
/** دو تصویر چقدر از هم دورند، ۰ تا ۲۵۵ */
const far = (a, b) => { const [x, y] = [a, b].map(z => execFileSync('ffmpeg', ['-v', 'error'].concat(z, ['-frames:v', '1', '-vf', 'scale=54:96,format=gray', '-f', 'rawvideo', '-']))); let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]); return x.length === y.length && x.length ? s / x.length : 255; };

/** زیرنویس جدا: واژه‌ها با زمان خودشان؛ ردیف‌ها حداکثر ۴۲ نویسه‌اند و تا بشود پشت نقطه، نقطه‌ویرگول یا ویرگول می‌شکنند، نه وسط عبارت. */
const LINK = /^(و|که|تا|چون|پس|اما|ولی|یا|زیرا|لأن|لأنك|ثم|أو|أم|لكن|لكنه|أن|حتى)$/, HANG = /^(و|که|تا|چون|یا|از|به|با|در|بر|برای|این|آن|یک|هر|همهٔ|ثم|أو|أم|أن|من|في|على|إلى|عن|مع|هذا|هذه|كل|بين)$/, TENS = /^(بیست|سی|چهل|پنجاه|شصت|هفتاد|هشتاد|نود|صد|هزار|میلیون)$/;
function srt(lines, wt, until) {
  const rows = []; let w = 0;
  for (const l of lines) {
    const ws = l.text.split(/\s+/).filter(Boolean), at = ws.map(() => wt[w++] || [l.t0, l.t1]), best = [0], from = [0], cut = [];
    for (let j = 1; j <= ws.length; j++) {
      best[j] = Infinity;
      for (let i = j - 1; i >= 0; i--) {
        const len = ws.slice(i, j).join(' ').length; if (len > 42 && j - i > 1) break;
        const z = ws[j - 1].slice(-1), stop = j === ws.length || /[.!?؟]/.test(z) ? 0 : /[:;؛]/.test(z) ? 4 : /[,،]/.test(z) ? 9 : 40 - (LINK.test(ws[j]) && !TENS.test(ws[j - 1]) ? 14 : 0) + (HANG.test(ws[j - 1]) ? 16 : 0);
        const c = best[i] + 12 + stop + Math.max(0, 15 - len) * 2; if (c < best[j]) { best[j] = c; from[j] = i; }
      }
    }
    for (let j = ws.length; j > 0; j = from[j]) cut.unshift([from[j], j]);
    for (const [i, j] of cut) rows.push({ s: ws.slice(i, j).join(' '), a: at[i][0], b: at[j - 1][1] });
  }
  return rows.map((r, i) => (i + 1) + '\n' + stamp(r.a) + ' --> ' + stamp(Math.min(until, i + 1 < rows.length ? Math.max(r.b, Math.min(r.a + 0.8, rows[i + 1].a)) : r.b + 0.2)) + '\n' + r.s + '\n').join('\n');
}

/** say فقط اعراب است، نه جملهٔ دیگر: همهٔ واژه‌های text باید به همان ترتیب در say باشند. واژهٔ لاتین و رقم را می‌شود با حروف نوشت. */
function sameWords(l) {
  const bare = x => x.replace(/[\u064B-\u0652\u0670\u0640]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), b = bare(l.say); let k = 0;
  for (const w of bare(l.text).filter(x => !/[a-z\d۰-۹٠-٩]/i.test(x))) { while (k < b.length && b[k] !== w) k++; if (k++ >= b.length) throw new Error('say با text یکی نیست، واژهٔ «' + w + '»: ' + l.text); }
}

/** لوگوی مشتری با نسبت و رنگ خودش. رندرگیر موتور آن را مربع می‌کند و با screen می‌آمیزد، چون نشان خودش مربع و روی سیاه است.
 *  لوگوی تیرهٔ بی‌زمینه روی کاشی سفید می‌نشیند، لوگوی روشن سایه می‌گیرد. */
function ownLogo(file) {
  const px = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=64:64', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']); let a = 0, y = 0, clear = 0;
  for (let i = 0; i < px.length; i += 4) { a += px[i + 3]; y += px[i + 3] * (0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]); clear += px[i + 3] < 128; }
  const bare = clear > px.length / 200, dark = y / Math.max(1, a) < 150, data = dataUrl(file);
  const look = n => !bare ? 'border-radius:' + n / 10 + 'px' : dark ? 'background:#fff;border-radius:' + n / 7 + 'px;padding:' + n / 8 + 'px' : 'filter:drop-shadow(0 2px 10px rgba(0,0,0,.7))';
  return { data: data, look: look, fix: html => { let k = 0;
    const h = html.replace(/width:(\d+)px;height:\1px;mix-blend-mode:screen/g, (_, n) => { k++; return 'box-sizing:border-box;height:' + n + 'px;max-width:' + n * 3 + 'px;object-fit:contain;' + look(n); });
    if (!k && html.includes(data)) throw new Error('جای لوگو در tools/reelkit.js عوض شده؛ ownLogo را با آن هماهنگ کن');
    return h; } };
}

function main(dir) {
  const t00 = Date.now(), R = JSON.parse(fs.readFileSync(path.join(dir, 'reel.json'), 'utf8'));
  R.lines.filter(l => l.say).forEach(sameWords); page.words(dir);
  if (!String((R.end || {}).l1 || '').trim()) throw new Error('end.l1 خالی است؛ نام فروشگاه را بگذار، وگرنه کارت پایانی متن خود موتور را نشان می‌دهد');
  const out = path.join(dir, 'out'); fs.mkdirSync(out, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  try {
    /* صدا؛ سپس چند ثانیه سکوت برای کارت پایانی */
    const raw = R.voice && R.voice.file ? path.resolve(dir, R.voice.file) : path.join(dir, 'voice.wav');
    if (!(R.voice && R.voice.file)) {                          // صدا فقط وقتی از نو ساخته می‌شود که متن یا گوینده عوض شده باشد
      const said = sha(R.lines.map(l => l.say || l.text).join('\n') + '|' + ((R.voice || {}).name || '')), mark = raw + '.sha';
      if (!fs.existsSync(raw) || (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8') !== said)) py(['say', path.join(dir, 'reel.json'), raw]);
      fs.writeFileSync(mark, said);
    }
    const speed = Number(R.speed) || 1; if (speed < 0.85 || speed > 1.25) throw new Error('speed باید میان ۰٫۸۵ و ۱٫۲۵ باشد');
    const cut = Math.min(Number(probe(raw).format.duration), Number(R.voice && R.voice.trim) || 1e9), spoken = cut / speed, tail = R.tail === undefined ? 3.2 : Number(R.tail);
    const wav = path.join(tmp, 'voice.wav');
    ff(['-t', String(cut), '-i', raw, '-af', (speed === 1 ? '' : 'atempo=' + speed + ',') + level(loudness(raw, cut)) + 'afade=t=out:st=' + (spoken - 0.12).toFixed(2) + ':d=0.12,apad=pad_dur=' + tail, '-ac', '1', wav]);
    const dur = Number(probe(wav).format.duration);
    if (Math.abs(dur - spoken - tail) > 0.3) throw new Error('طول صدا درست نیست: ' + dur + ' به‌جای ' + (spoken + tail));
    /* زمان واژه‌ها از خود صدا */
    const words = [].concat.apply([], R.lines.map(l => l.text.split(/\s+/).filter(Boolean)));
    fs.writeFileSync(path.join(tmp, 'req.json'), JSON.stringify({ words: words, t0: 0.1, t1: spoken - 0.1 }));
    const al = JSON.parse(py(['align', wav, path.join(tmp, 'req.json'), R.lang]).trim().split('\n').pop());
    let w = 0;
    const lines = R.lines.map(l => { const n = l.text.split(/\s+/).filter(Boolean).length, a = al.times[w][0], b = al.times[w + n - 1][1]; w += n;
      return Object.assign({}, l, { t0: a, t1: b }); });
    const said = lines.slice();
    if (tail > 0) lines.push({ text: (R.end && R.end.l1) || '…', img: lines[lines.length - 1].img, cta: true, t0: spoken, t1: dur });
    const exe = CK.chromeExe();
    const pics = JSON.parse(py(['photos', tmp].concat(R.images.map(f => path.resolve(dir, f)))).trim().split('\n').pop())
      .map((p, i) => Object.assign(p, { tall: page.isScene(R.images[i]) && p.w / p.h > 0.53 && p.w / p.h < 0.6 }));
    /* هر نما تصویر خودش را دارد: صحنهٔ هوش مصنوعی همان که هست، عکس مشتری کامل روی کارت. تصویر صفر، زمینهٔ کاور و کارت پایانی است. */
    const view = (k, idx, title, name) => { const p = pics[k]; if (p.tall) return p;
      const s = pics.find((x, j) => x.tall && Math.abs(j - k) === 1) || pics.find(x => x.tall);
      return { file: card(exe, p.file, place(p.w, p.h, idx, R.hook, title), s && s.file, path.join(tmp, name + '.png')), w: 1080, h: 1920 }; };
    const imgs = [view(R.cover === undefined ? lines[0].img : R.cover, [0], R.logo ? COVER_TOP : 184, 'cover0')];
    lines.forEach((l, i) => { l.orig = l.img;
      if (i && lines[i - 1].orig === l.orig) { l.img = lines[i - 1].img; return; }
      const idx = []; for (let j = i; j < said.length && said[j].img === said[i].img; j++) idx.push(j);
      l.img = imgs.push(view(l.orig, idx, 0, 'view' + i)) - 1; });
    /* رندر با ماژول موتور. خط کارت پایانی باید متن داشته باشد؛ reelkit خط بی‌متن را دور می‌ریزد و کارت روی جملهٔ آخر می‌افتد */
    const reel = { lines: lines.map((l, i) => i && !l.cta ? Object.assign({}, l, { text: phrases(l.text) }) : l), hook: R.hook, kicker: R.kicker || '', coverTitle: R.coverTitle, emph: emphasis(R.emph || []), end: R.end || {}, short: false };
    const logo = R.logo ? ownLogo(path.resolve(dir, R.logo)) : null; let ends = 0, last = '';
    /* عکس کارت پایانی: عکس کاور اگر مال مشتری است، وگرنه آخرین عکس مشتری که در ریلز آمده؛ کارت عدد و نوشته نه */
    const mine = i => i !== undefined && !page.isScene(R.images[i]) && !page.isCard(R.images[i]), use = [R.cover === undefined ? lines[0].orig : R.cover].concat(said.map(l => l.orig).reverse()).find(mine);
    const own = use === undefined ? null : pics[use], sceneFile = (pics.find(x => x.tall) || {}).file;
    const res = RK.build(reel, { wav: wav, dur: dur, imgs: imgs, mark: { logo: logo ? logo.data : '' }, dir: tmp, ff: ff, wordTimes: al.times,
      shoot: (html, png, W, H) => { const e = html.includes(ENDCARD); if (e) ends++;
        const f = SK.shoot(exe, e ? endCard(exe, R.end, own, imgs[0].file, logo, sceneFile, png) : neat(logo ? logo.fix(html) : html), png, W, H, ff);
        if (e && !isRgba(f)) { ff(['-i', f, '-vf', 'format=rgba', f + '.rgba.png']); fs.renameSync(f + '.rgba.png', f); }
        if (e) last = f; return f; } }, path.join(tmp, 'full.mp4'));
    const src = res.file, len = Number(probe(src).format.duration);
    /* کارت پایانی واقعاً روی ویدئو نشسته؟ همهٔ نوشته‌ها یک جریان‌اند: یک بار این تصویر قالب پیکسل دیگری داشت و نوشته‌ها از میانهٔ ویدئو به بعد، بی هیچ خطایی، افتادند. */
    if (tail > 0 && (ends !== 1 || far(['-ss', (len - 0.6).toFixed(2), '-i', src], ['-i', last]) > 9)) throw new Error('کارت پایانی یا نوشته‌ها روی ویدئو ننشسته‌اند؛ رندر tools/reelkit.js را ببین');
    /* برچسب نمونه‌کار (فقط وقتی label هست) و خروجی نهایی */
    const mp4 = path.join(out, 'reel.mp4');
    if (R.label) {
      const css = '<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:transparent}body{direction:rtl;font-family:Vazirmatn,"Noto Sans Arabic",sans-serif}</style>';
      const lab = SK.shoot(exe, css + '<div style="position:absolute;top:44px;right:40px;background:rgba(8,14,24,.72);color:#fff;font-weight:700;font-size:34px;padding:8px 26px;border-radius:12px">' + R.label + '</div>', path.join(tmp, 'label.png'), 1080, 1920, ff);
      ff(['-i', src, '-i', lab, '-filter_complex', '[0:v][1:v]overlay=0:0,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', String(R.crf || 27), '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', mp4]);
      ff(['-i', res.cover, '-i', lab, '-filter_complex', '[0:v][1:v]overlay=0:0', '-q:v', '3', path.join(out, 'cover.jpg')]);
    } else { fs.copyFileSync(src, mp4); fs.copyFileSync(res.cover, path.join(out, 'cover.jpg')); }
    let sub = srt(said, al.times, spoken);
    if (R.label && tail > 0.5) sub += '\n' + (sub.split('\n\n').length + 1) + '\n' + stamp(spoken + 0.2) + ' --> ' + stamp(dur) + '\n' + R.label + '\n';   // نمونه‌کار: زیرنویس هم برچسب دارد
    fs.writeFileSync(path.join(out, 'reel.srt'), sub);
    if (R.wide) ff(['-i', mp4, '-filter_complex', '[0:v]split[a][b];[a]scale=480:-2,crop=480:270,gblur=sigma=40,eq=brightness=-0.2,scale=1920:1080,setsar=1[bg];[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', String(R.crf || 27), '-c:a', 'copy', '-movflags', '+faststart', path.join(out, 'reel-16x9.mp4')]);
    /* نماها با ثانیهٔ واقعی، برای نقشهٔ نماها */
    const segs = RK.segmentsOf(RK.retime(lines, al.times, dur), dur).filter(s => s.t0 < len - 0.05);
    const shots = segs.map((s, k) => {
      const at = Math.min(len - 0.3, (s.t0 + Math.min(s.t1, len)) / 2), f = 'shot' + (k + 1) + '.jpg';
      ff(['-ss', at.toFixed(2), '-i', mp4, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', path.join(out, f)]);
      return { n: k + 1, t0: +s.t0.toFixed(1), t1: +Math.min(s.t1, len).toFixed(1), image: path.basename(R.images[lines.find(l => l.img === s.img).orig]), move: k % 3 === 0 ? 'in' : 'out',
               trans: k + 1 < segs.length ? RK.TRANS[k % RK.TRANS.length] : '', frame: f, text: said.filter(l => l.t0 >= s.t0 - 0.6 && l.t0 < s.t1 - 0.6).map(l => l.text) };
    });
    const p = probe(mp4), v = p.streams.find(s => s.codec_type === 'video');
    const rep = { src: page.src(dir, R), seconds: +len.toFixed(1), endCard: tail > 0 ? +spoken.toFixed(1) : null, heard: al.heard || al.why || '', size: v.width + 'x' + v.height, fps: v.r_frame_rate, loud: loudness(mp4), bytes: fs.statSync(mp4).size, align: al.how, shots: shots, tookSeconds: Math.round((Date.now() - t00) / 1000) };
    fs.writeFileSync(path.join(out, 'shots.json'), JSON.stringify(rep, null, 1));
    console.log(JSON.stringify({ out: out, seconds: rep.seconds, size: rep.size, loud: rep.loud, MB: +(rep.bytes / 1048576).toFixed(1), align: rep.align, shots: shots.length, took: rep.tookSeconds }));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
module.exports = { ownLogo, place, COVER_TOP, loudness, level, srt, phrases };                     // برای tools/check.py
if (require.main === module) {
  if (!process.argv[2]) { console.error('node tools/reel.js <پوشهٔ ریلز>'); process.exit(2); }
  main(path.resolve(process.argv[2]));
}
