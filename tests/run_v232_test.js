/* ══ آزمونِ ۲۳.۲ — بلندیِ یکنواختِ گفتار ══
 * «صدا یهو کم شد و بعد زیاد شد» (۴ اکتبر). ۸.۳۶ ضریبِ حالت‌ها را برداشت؛ ۲۵ دسامبر معلوم شد خودِ گفتارساز هم تکه‌های بلند
 * را آرام‌آرام ضعیف می‌کند و تکهٔ بعد از بلندیِ کامل شروع می‌شود: ۱۳ قسمت از ۲۸ دستِ‌کم یک پرشِ ۶ دسی‌بلی داشت.
 * ورودیِ این آزمون پوشِ بلندیِ **واقعی** است (`fixtures/speech_levels.json`: تکهٔ ۱۷:۳۴ تا ۱۹:۱۲ِ درسِ ۱۳۰ و تکهٔ بعدش، و سه تکه از
 * قسمتِ ۱۲۲) که روی یک نوای ساده نشانده می‌شود. روی ۲۳.۱ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);

let pass = 0;
const ok = (n, c, info) => {
  if (!c) { console.log('  ❌ ' + n + (info ? ' — ' + info : '')); throw new Error('FAILED: ' + n); }
  pass++; console.log('  ✅ ' + n + (info ? ' — ' + String(info).slice(0, 220) : ''));
};
const SR = CFG.SAMPLE_RATE || 24000, F = SR / 100;
const FX = JSON.parse(fs.readFileSync('tests/fixtures/speech_levels.json', 'utf8')).parts;
const envDb = (k) => Array.from(Buffer.from(FX[k].d, 'base64')).map((v) => -v / 2);      // دسی‌بلِ هر قاب
/** پوشِ بلندی ⇒ صدا: ۲۰۰ هرتز، یعنی هر قاب دقیقاً دو دورهٔ کامل و RMSِ قاب همان عددِ خواسته. */
const synth = (dbs) => {
  const b = Buffer.alloc(Math.ceil(dbs.length * F / 3) * 6);
  for (let f = 0; f < dbs.length; f++) {
    const a = Math.pow(10, dbs[f] / 20) * Math.SQRT2 * 32768;
    for (let j = 0; j < F; j++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(a * Math.sin(2 * Math.PI * 200 * (f * F + j) / SR)))), (f * F + j) * 2);
  }
  return b.toString('base64');
};
const smp = (b64) => { const b = Buffer.from(b64, 'base64'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/** سنجشِ جدا از کدِ موتور: بلندیِ گفتار در [از، تا) ثانیه. */
const lev = (b64, a, z) => {
  const x = smp(b64), r = [];
  for (let f = 0; (f + 1) * F <= x.length; f++) { let s = 0; for (let j = 0; j < F; j++) s += x[f * F + j] * x[f * F + j]; r.push(Math.sqrt(s / F) / 32768); }
  const t = Math.max(0.004, r.slice().sort((p, q) => p - q)[Math.floor(r.length * 0.9)] * 0.06);
  const w = r.slice(Math.max(0, Math.round((a < 0 ? r.length / 100 + a : a) * 100)), z === undefined ? undefined : Math.round(z * 100)).filter((v) => v >= t);
  return 10 * Math.log10(w.reduce((p, v) => p + v * v, 0) / w.length);
};
const flat = (sec, db) => synth(new Array(Math.round(sec * 100)).fill(db));

console.log('=== ۱) تکهٔ واقعیِ درسِ ۱۳۰: افتِ درونِ تکه و پرشِ مرز ===');
const A = synth(envDb('130-long')), B = synth(envDb('130-next'));
const rA = speakLevel_(A), rB = speakLevel_(B);
{
  const f0 = lev(A, -12) - lev(A, 0, 12), f1 = lev(rA.b64, -12) - lev(rA.b64, 0, 12);
  ok('۱.۱ تکهٔ ۹۷ ثانیه‌ای: افتِ واقعیِ گفتارساز دیده می‌شود و پس از اصلاح زیرِ ۱٫۵ دسی‌بل است', f0 < -3 && Math.abs(f1) < 1.5, f0.toFixed(1) + ' ⇒ ' + f1.toFixed(1));
  const j0 = lev(B, 0, 12) - lev(A, -12), j1 = lev(rB ? rB.b64 : B, 0, 12) - lev(rA.b64, -12);
  ok('۱.۲ پرشِ سرِ مرز همان که در ویدئوی منتشرشده هست، و پس از اصلاح زیرِ ۲', j0 > 5 && Math.abs(j1) < 2, j0.toFixed(1) + ' ⇒ ' + j1.toFixed(1));
  ok('۱.۳ شاهد از خودِ خروجی است: چهار عددش با سنجشِ جدا یکی است',
     Math.abs(rA.lv[1] - lev(A, -12)) < 0.2 && Math.abs(rA.lv[2] - lev(rA.b64, 0, 12)) < 0.2 && Math.abs(rA.lv[3] - lev(rA.b64, -12)) < 0.2, rA.lv.map((v) => v.toFixed(1)).join(' '));
  ok('۱.۴ طول یک نمونه هم عوض نشد — ثانیه‌ها، ویدئو و زیرنویس همان می‌مانند', rA.b64.length === A.length && smp(rA.b64).length === smp(A).length);
  const x = smp(A), y = smp(rA.b64), g = [];
  for (let s = 0; s + SR <= x.length; s += SR) { let p = 0, q = 0; for (let j = 0; j < SR; j++) { p += x[s + j] * x[s + j]; q += x[s + j] * y[s + j]; } g.push(20 * Math.log10(q / p)); }
  const step = Math.max(...g.slice(1).map((v, i) => Math.abs(v - g[i])));
  ok('۱.۵ گین آهسته است: هیچ ثانیه‌ای بیش از ۰٫۳ دسی‌بل با ثانیهٔ قبل فرق ندارد (لولرِ پویا نیست)', step < 0.3 && Math.max(...g) - Math.min(...g) > 3, step.toFixed(2) + ' در ثانیه؛ گین ' + Math.min(...g).toFixed(1) + ' تا ' + Math.max(...g).toFixed(1));
}

console.log('=== ۲) آنچه نباید عوض شود ===');
{
  const H = flat(40, -19.2);
  const h = speakLevel_(H);
  ok('۲.۱ تکهٔ سالم بیت‌به‌بیت همان است', h && h.ch === 0 && h.b64 === H);
  const S = flat(10, -15), s = speakLevel_(S), xs = smp(S), ys = smp(s.b64);
  ok('۲.۲ تکهٔ کوتاه فقط یک عدد می‌گیرد، نه شیب: سر و ته یک گین', Math.abs(lev(s.b64, 0, 2) + 19) < 0.1 && Math.abs(lev(s.b64, -2) + 19) < 0.1, lev(s.b64, 0, 2).toFixed(2) + ' / ' + lev(s.b64, -2).toFixed(2));
  let bad = 0, neg = 0;
  for (let i = 0; i < xs.length; i++) { if (xs[i] < 0) neg++; if (Math.abs(ys[i] - xs[i] * Math.pow(10, -4 / 20)) > 1.5) bad++; }
  ok('۲.۳ نمونه‌های منفی درست خوانده و نوشته می‌شوند (بایتِ علامت‌دار)', bad === 0 && neg > 1000, neg + ' نمونهٔ منفی');
  /* حالِ جمله: دو ثانیه بلند، دو ثانیه آرام، در تکه‌ای که کلش آرام است */
  const dyn = []; for (let f = 0; f < 6000; f++) dyn.push(Math.floor(f / 200) % 2 ? -29 : -21);
  const D = synth(dyn), d = speakLevel_(D);
  const dif = (b) => lev(b, 20, 22) - lev(b, 22, 24);
  ok('۲.۴ بلند و آرامِ خودِ جمله‌ها می‌مانَد: فاصلهٔ ۸ دسی‌بلی همان ۸ است', d.ch === 1 && Math.abs(dif(d.b64) - dif(D)) < 0.15, dif(D).toFixed(2) + ' ⇒ ' + dif(d.b64).toFixed(2));
  /* مکث (سکوت) نه بلندی را پایین می‌آورد نه نویز می‌سازد */
  const withGaps = []; for (let f = 0; f < 4000; f++) withGaps.push(f % 200 < 60 ? -120 : -19);
  const G = synth(withGaps), gg = speakLevel_(G);
  ok('۲.۵ مکث‌ها در سنجش نمی‌آیند: گفتارِ ‎−۱۹ با ۳۰٪ سکوت هنوز «سالم» است', gg.ch === 0 && gg.b64 === G, gg.lv.map((v) => v.toFixed(1)).join(' '));
}

console.log('=== ۳) لبه‌ها: قله، سکوت، تکهٔ خیلی کوتاه ===');
{
  const q = new Array(4000).fill(-34); q[3500] = -2;                                   // تکهٔ خیلی آرام با یک قلهٔ بلند
  const Q = synth(q), z = speakLevel_(Q), y = smp(z.b64), x = smp(Q);
  let flips = 0, mx = 0; for (let i = 0; i < y.length; i++) { mx = Math.max(mx, Math.abs(y[i])); if (Math.abs(x[i]) > 300 && x[i] * y[i] < 0) flips++; }
  ok('۳.۱ بلندکردن سقف دارد (۹ دسی‌بل) و قله نرم فشرده می‌شود، نه وارونه', Math.abs(lev(z.b64, 0, 30) - (-34 + 9)) < 0.2 && mx <= 32767 && flips === 0 && z.ov > 0, 'قله ' + mx + '، فشرده ' + z.ov);
  ok('۳.۲ سکوتِ محض سنجیدنی نیست ⇒ null؛ تکهٔ زیرِ یک ثانیه هم', speakLevel_(flat(5, -120)) === null && speakLevel_(flat(0.5, -10)) === null && speakLevel_('') === null);
  const n = speakLevelNote_(); const sil = flat(5, -120), tiny = flat(0.5, -10);
  ok('۳.۳ تکهٔ سنجیدنی‌نبودنی همان خام می‌مانَد؛ سکوتِ پنج‌ثانیه‌ای شمرده می‌شود، نیم‌ثانیه‌ای نه', speakLevelChunk_(sil, 0, n, 0) === sil && speakLevelChunk_(tiny, 1, n, 0) === tiny && n.none === 1, JSON.stringify(n));
}

console.log('=== ۴) از راهِ واقعیِ صداسازی: موسیقی، گفتار، گفتار، موسیقی ===');
const music = (() => { const b = Buffer.alloc(SR * 8 * 2); for (let i = 0; i < SR * 8; i++) b.writeInt16LE(Math.round(4000 * Math.sin(2 * Math.PI * 440 * i / SR)), i * 2); return b.toString('base64'); })();
const parts = { 'الف': A, 'ب': B, 'ج': synth(envDb('122-b')), 'د': synth(envDb('122-c')) };
const chunks = [{ pcm: music }, { text: 'الف' }, { text: 'ب' }, { text: 'ج' }, { text: 'د' }, { pcm: music }];
const realTts = global.ttsChunk_, realCue = global.ttsCueWanted_, realX = CFG.MUSIC_XFADE, realReserve = CFG.TTS_RESERVE_MS;
let calls = 0;
global.ttsChunk_ = (t) => { calls++; return parts[t]; }; global.ttsCueWanted_ = () => false; CFG.MUSIC_XFADE = false;     // گذرِ موسیقی موضوعِ این آزمون نیست
/** مهلتی که پس از ساختِ `n` تکهٔ گفتار فقط ۵ ثانیه جا دارد (کمتر از ذخیرهٔ «یک تکهٔ دیگر») — بی وابستگی به سرعتِ ماشین. */
const after = (n) => { const c0 = calls; return { valueOf: () => Date.now() + (calls - c0 >= n ? 5000 : 600000) }; };
let folderN = 0;
const wav = (files) => Buffer.concat(files.map((f) => Buffer.from(DriveApp.getFileById(f.id).getBlob().getBytes().map((v) => v & 255)).subarray(54))).toString('base64');
const make = (base, firstDeadline) => {
  const folder = DriveApp.getFolderById('nope').createFolder('lv-' + (++folderN));
  const st = { files: [], times: [], secs: 0, i: 0, p: 1 }; let runs = 0;
  for (;;) {
    const r = synthesizeStep_(chunks, base, folder, st.i, st.p, runs === 0 && firstDeadline ? firstDeadline() : Date.now() + 600000, () => {}, st.secs, null);
    st.files = st.files.concat(r.files); st.times = st.times.concat(r.times); st.secs = r.secs; st.i = r.chunkIdx; st.p = r.partNo; runs++;
    if (r.done || runs > 9) break;
  }
  return { b64: wav(st.files), times: st.times, secs: st.secs, runs };
};
const log = () => (JSON.parse(global.__PROPS[PK.SPEAK_LV] || '{}').log || []);
delete global.__PROPS[PK.SPEAK_LV];
const one = make('درس‌نامه — نمونه — قسمت 131 — عنوان');
{
  const at = one.times.map((t) => t.at), L = (k, a, z) => lev(one.b64, at[k] + a, at[k] + z);
  const tail = (k) => lev(one.b64, at[k + 1] - 12, at[k + 1]);
  ok('۴.۱ مرزِ «الف» و «ب» در فایلِ نهایی: پرش زیرِ ۲ دسی‌بل', Math.abs(L(2, 0, 12) - tail(1)) < 2, (L(2, 0, 12) - tail(1)).toFixed(1));
  const m0 = one.b64.slice(0, music.length);
  ok('۴.۲ موسیقی بیت‌به‌بیت همان است — این گام فقط گفتار را می‌بیند', m0 === music && one.b64.endsWith(music));
  const r = log()[0];
  ok('۴.۳ کارنامه: ۴ تکه، پرشِ پیش و پس، برچسبِ کوتاهِ قسمت', log().length === 1 && r.n === 4 && r.c >= 3 && r.j0 > 5 && r.j1 < 2 && r.b === 3 && r.l === 'درس‌نامه — نمونه — قسمت 131' && r.fault === 0, JSON.stringify(r));
  CFG.SPEAK_LEVEL = false; const off = make('درس‌نامه — نمونه — قسمت 131 — عنوان'); CFG.SPEAK_LEVEL = true;
  ok('۴.۴ زمانِ تکه‌ها و `st.times` هیچ فرقی نکرد (سقفِ ۹ کیلوبایتِ پیشرفتِ قسمت)', JSON.stringify(one.times) === JSON.stringify(off.times) && one.secs === off.secs);
  ok('۴.۵ خاموش ⇒ همان صدای گفتارساز، بیت‌به‌بیت؛ کارنامه هم دست نمی‌خورد', off.b64 === music + A + B + parts['ج'] + parts['د'] + music && log().length === 1);
}

console.log('=== ۵) ازسرگیری، وقتِ تمام‌شده، خطا ===');
{
  CFG.TTS_RESERVE_MS = 10000;
  const two = make('درس‌نامه — نمونه — قسمت 132 — عنوان', () => after(2));                       // اجرای اول: موسیقی، الف، ب
  ok('۵.۱ ساخت در دو اجرا دقیقاً همان فایلِ یک‌اجراست (مبنا ثابت است، نه نسبت به تکهٔ پیشین)', two.runs === 2 && two.b64 === one.b64);
  const r = log()[1];
  ok('۵.۲ کارنامهٔ دو اجرا روی هم می‌نشیند: هر ۴ تکه، هر ۳ مرز، همان عددها', log().length === 2 && r.n === 4 && r.b === 3 && r.j0 === log()[0].j0 && r.j1 === log()[0].j1, JSON.stringify(r));
  const late = speakLevelNote_();
  ok('۵.۳ مهلت که گذشته باشد، تکه همان خام می‌مانَد و «بی‌وقت» شمرده می‌شود', speakLevelChunk_(A, 0, late, Date.now() - 1000) === A && late.late === 1 && speakLevelChunk_(A, 0, late, Date.now() + 1000) !== A && late.late === 1);
  const realEnc = Utilities.base64Encode;
  Utilities.base64Encode = (x) => { if (x && x.length > 100000) throw new Error('حافظه'); return realEnc(x); };
  let broke; try { broke = make('درس‌نامه — نمونه — قسمت 133 — عنوان'); } finally { Utilities.base64Encode = realEnc; }
  const rb = log()[2];
  ok('۵.۴ خطای این گام قسمت را نمی‌اندازد: همان صدای گفتارساز، و شمارِ خطا با علتش', broke.b64 === music + A + B + parts['ج'] + parts['د'] + music && rb.err >= 3 && /حافظه/.test(rb.why) && rb.fault === 1, JSON.stringify(rb));
  /* «نمونه صدا»ی آزمونِ اتصال (بی onPart) کارنامه نمی‌سازد */
  const keep = global.__PROPS[PK.SPEAK_LV];
  synthesizeStep_([{ text: 'ب' }], 'نمونه صدا', DriveApp.getFolderById('nope').createFolder('demo'), 0, 1, Date.now() + 120000);
  ok('۵.۵ نمونهٔ آزمونِ اتصال در کارنامهٔ قسمت‌ها نمی‌نشیند', global.__PROPS[PK.SPEAK_LV] === keep);
  /* دو برنامهٔ هم‌زمان: «از همه جا» وسطِ راه است که درس‌نامه شروع و تمام می‌شود */
  delete global.__PROPS[PK.SPEAK_LV];
  const V = 'از همه جا از همه رنگ — قسمت 0123 — عنوان', fo = DriveApp.getFolderById('nope').createFolder('mix');
  const v1 = synthesizeStep_(chunks, V, fo, 0, 1, after(2), () => {}, 0, null);
  make('درس‌نامه — نمونه — قسمت 131 — عنوان');
  const v2 = synthesizeStep_(chunks, V, fo, v1.chunkIdx, v1.partNo, Date.now() + 600000, () => {}, v1.secs, null);
  const o = JSON.parse(global.__PROPS[PK.SPEAK_LV]);
  ok('۵.۶ دو قسمتِ هم‌زمان دفترِ هم را پاک نمی‌کنند: هر دو ۴ تکه و ۳ مرز', !v1.done && v2.done && o.log.length === 2 && o.cur.length === 0 && o.log.every((q) => q.n === 4 && q.b === 3) && o.log[1].l === 'از همه جا از همه رنگ — قسمت 0123', JSON.stringify(o.log.map((q) => [q.s, q.l, q.n, q.b])));
  ok('۵.۷ قسمتی که از نو ساخته می‌شود، از صفر شمرده می‌شود', (() => { make(V); make(V); const L = log(); return L.length === 2 && L.filter((q) => q.s === 'از همه جا از همه رنگ')[0].n === 4; })());
  global.__PROPS[PK.SPEAK_LV] = keep;
}

console.log('=== ۶) خطِ روزانه، `_STATUS`، یافته ===');
{
  const put = (o) => { global.__PROPS[PK.SPEAK_LV] = JSON.stringify(o); };
  const good = log()[0], bad = log()[2];                         // قسمتِ ۱۳۱ سالم، قسمتِ ۱۳۳ با خطای «حافظه»
  const seen = []; const realF = global.logSelfFinding_; global.logSelfFinding_ = (h, f) => { seen.push(f); };
  let s = speakLevelStatus_();
  ok('۶.۱ قسمتِ ناقص ⇒ خطِ هشدار با علت؛ یک قسمت یافته نمی‌سازد', s.ok === false && /^⚠️/.test(s.line) && /۳ خطا/.test(s.line) && /حافظه/.test(s.line) && !speakLevelGates_(null, s) && seen.length === 0, s.line);
  put({ log: [good, bad, Object.assign({}, bad, { l: 'درس‌نامه — نمونه — قسمت 134' })] });
  ok('۶.۲ دو قسمتِ پیاپیِ یک برنامه ⇒ یک یافتهٔ کد', speakLevelGates_(null, speakLevelStatus_()) === 1 && seen.length === 1 && seen[0].owner === ROWNER_CODE && /درس‌نامه/.test(seen[0].title));
  const V = 'از همه جا از همه رنگ', vb = (n) => Object.assign({}, bad, { s: V, l: V + ' — قسمت 0' + n }), lg = (n) => Object.assign({}, good, { l: 'درس‌نامه — نمونه — قسمت ' + n });
  put({ log: [vb(122), lg(131), vb(123), lg(132)] }); seen.length = 0; s = speakLevelStatus_();
  ok('۶.۳ ایرادِ پیاپیِ یک برنامه پشتِ قسمتِ سالمِ برنامهٔ دیگر پنهان نمی‌شود', s.ok === false && speakLevelGates_(null, s) === 1 && seen[0].title.indexOf(V) >= 0 && s.line.indexOf('قسمت 132') >= 0 && s.line.indexOf('قسمت 0123') >= 0);
  global.logSelfFinding_ = realF;
  put({ log: [good] }); s = speakLevelStatus_();
  ok('۶.۴ قسمتِ سالم ⇒ همان خط هر روز، با عددِ پیش و پس', s.ok && /هم‌سطح شد/.test(s.line) && /⇒/.test(s.line) && !/⚠️/.test(s.line), s.line);
  ok('۶.۵ هنوز هیچ قسمتی نساخته ⇒ همین را می‌گوید، نه «سالم» و نه «ایراد»', (() => { const k = global.__PROPS[PK.SPEAK_LV]; delete global.__PROPS[PK.SPEAK_LV]; const z = speakLevelStatus_(); global.__PROPS[PK.SPEAK_LV] = k; return z.ok && z.last === null && /هنوز هیچ قسمتی/.test(z.line); })());
  const h = fs.readFileSync('src/08_Health.gs', 'utf8');
  ok('۶.۶ `_STATUS.speakLevel`، وارسیِ ده صبح و کارنامهٔ قابلیت‌ها سیم شده‌اند',
     /speakLevel: \(function \(\) \{ try \{ return speakLevelStatus_\(\)/.test(h) && /speakLevelGates_\(hub, slS\)/.test(h) && CFG.CAPABILITIES.some((c) => c.at === 'speakLevel' && CFG[c.sw] === true));
  const cap = capStatus_({ speakLevel: s }).rows.filter((r) => r.key === 'speak-level')[0];
  ok('۶.۷ کارنامهٔ قابلیت‌ها تاریخِ آخرین قسمت را می‌بیند', cap && cap.verdict === 'کار می‌کند', JSON.stringify(cap));
  CFG.SPEAK_LEVEL = false; ok('۶.۸ خاموش ⇒ «خاموش (تصمیم)»، نه ایراد', speakLevelStatus_().ok && /خاموش/.test(speakLevelStatus_().line)); CFG.SPEAK_LEVEL = true;
  /* سقفِ ویژگی: دو قسمتِ ۷۰تکه‌ایِ هم‌زمان و هشت ردیفِ پُر */
  const long = (n) => { const q = speakLevelNote_(); q.b = 'درس‌نامه — ' + 'نامِ بلند '.repeat(20) + n; for (let i = 0; i < 70; i++) q.m[i] = [-183, -266, -191, -194, 1]; return q; };
  const big = { cur: [long(1), long(2)], log: [] };
  for (let i = 0; i < 8; i++) big.log.push(Object.assign({}, good, { l: 'ق'.repeat(88) + i, why: 'خ'.repeat(80) }));
  put(big); const before = Buffer.byteLength(global.__PROPS[PK.SPEAK_LV], 'utf8');
  speakLevelSave_(big.cur[1].b, speakLevelNote_(), false, false);
  const now = JSON.parse(global.__PROPS[PK.SPEAK_LV]), bytes = Buffer.byteLength(global.__PROPS[PK.SPEAK_LV], 'utf8');
  ok('۶.۹ کارنامه هرگز از سقفِ ۹ کیلوبایتِ ویژگی رد نمی‌شود و تکه‌های قسمتِ در راه می‌مانند', before > 9000 && bytes < 9000 && now.cur.length === 2 && Object.keys(now.cur[0].m).length === 70 && now.log.length >= 1, before + ' ⇒ ' + bytes + ' بایت، ' + now.log.length + ' ردیف');
}
global.ttsChunk_ = realTts; global.ttsCueWanted_ = realCue; CFG.MUSIC_XFADE = realX; CFG.TTS_RESERVE_MS = realReserve;

console.log('=== ۷) مرزها ===');
{
  const all = FILES.map((f) => fs.readFileSync('src/' + f, 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  ok('۷.۱ فقط صداسازیِ قسمت این گام را دارد — صدای ریلز (`igTtsPcm_`) و نمونه‌های پل دست نخوردند', (all.match(/speakLevelChunk_\(/g) || []).length === 2 && (all.match(/speakLevel_\(/g) || []).length === 2);
  const p = fs.readFileSync('src/03_Producer.gs', 'utf8'), a = p.indexOf('b64 = speakLevelChunk_(b64, i, lvNote, deadline)'), b = p.indexOf('dz = speakMoodDsp_(b64, moodK)'), c = p.indexOf('var gst = speakGapStretch_(b64');
  ok('۷.۲ روی خامِ گفتارساز، پیش از سرعت و مکث', a > 0 && b > a && c > b);
}
console.log('\n✅ همهٔ ' + pass + ' سنجهٔ بلندیِ یکنواختِ گفتار گذشت.');
