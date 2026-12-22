/* ══ آزمونِ ۲۲.۰ — درس‌نامهٔ استثنایی، تک‌قسمتی (دستورِ صاحبِ برنامه، ۲۲ دسامبر) ══
 * یک فایلِ مشخص، کلش در یک قسمت، پس از قسمتِ عادیِ همان روز، در پلی‌لیستِ «از همه جا»؛ و پس از تحویل خاموش. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };
const P = global.__PROPS;
const C = CFG.SP_ONESHOT;
const reset = () => { delete P[PK.SP_ONESHOT]; delete P[PK.SP_PENDING]; delete P[PK.SP_LAST]; };
const trig = () => ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'produceSpecialOneShot').length;

console.log('=== ۱) پیکربندی و دروازهٔ ساعتی ===');
{
  ok('۱.۰ پیکربندی: همان فایل، همان روز، ۴۱ قطعه، پلی‌لیستِ «از همه جا»',
     C && C.file === '1ylOMmWBMy1XpCiyjVeAq4JlskdYVQIkZ' && C.day === '2026-12-23' && C.chunks === 41 && C.playlist === 'variety');
  reset();
  ok('۱.۱ پیش از روز ⇒ هیچ', spOneShotTick_({ today: '2026-12-22', hour: 12 }) === 'پیش از روز');
  ok('۱.۲ روزِ ساخت، پیش از ساعتِ درس‌نامه + ۱ ⇒ هیچ', spOneShotTick_({ today: C.day, hour: 8 }) === 'بیرون از ساعت');
  P[PK.SP_LAST] = JSON.stringify({ episode: 128, at: '2026-12-19 09:00' });
  ok('۱.۳ قسمتِ عادیِ امروز هنوز تحویل نشده ⇒ صبر (جایش را نمی‌گیرد)', spOneShotTick_({ today: C.day, hour: 10 }) === 'منتظرِ قسمتِ عادیِ امروز' && trig() === 0);
  P[PK.SP_PENDING] = '{"folderId":"x"}';
  ok('۱.۴ درس‌نامه در جریان ⇒ صبر', spOneShotTick_({ today: C.day, hour: 10 }) === 'درس‌نامه در جریان');
  delete P[PK.SP_PENDING];
  P[PK.SP_LAST] = JSON.stringify({ episode: 129, at: C.day + ' 09:40' });
  ok('۱.۵ پس از تحویلِ ۱۲۹ ⇒ راه می‌افتد و یک تریگرِ produceSpecialOneShot', spOneShotTick_({ today: C.day, hour: 10 }) === 'راه افتاد' && trig() === 1);
  ok('۱.۶ تیکِ بعدی تا یک ساعت اجرای دوم راه نمی‌اندازد', spOneShotTick_({ today: C.day, hour: 11 }) === 'راه افتاده' && spOneShotState_().tries === 1 && trig() === 1);
  spOneShotSave_({ state: 'در ساخت', at: nowStr_() });
  ok('۱.۶-ب وسطِ نوشتن ⇒ صبر', spOneShotTick_({ today: C.day, hour: 11 }) === 'در ساخت');
  spOneShotSave_({ state: 'در ساخت', at: '2000-01-01 00:00' });
  ok('۱.۶-پ «در ساخت»ِ کهنه (اجرا پیش از ثبت مُرد) ⇒ دوباره', spOneShotTick_({ today: C.day, hour: 12 }) === 'راه افتاد' && spOneShotState_().tries === 2);
  spOneShotSave_({ state: 'منتظر' });
  spOneShotTick_({ today: C.day, hour: 13 });
  ok('۱.۷ سقفِ سه تلاش در روز', spOneShotTick_({ today: C.day, hour: 14 }) === 'سقفِ تلاشِ امروز');
  reset();
  ok('۱.۸ پس از until ⇒ «منقضی» و ایمیل، نه اجرا', spOneShotTick_({ today: '2026-12-27', hour: 10 }) === 'منقضی' &&
     JSON.parse(P[PK.MAIL_QUEUE] || '[]').some(x => x.kind === 'sp-oneshot'));
  spOneShotSave_({ state: 'تحویل شد' });
  ok('۱.۹ پس از تحویل خاموش است', spOneShotTick_({ today: C.day, hour: 10 }) === 'تحویل شد');
  const keep = CFG.SP_ONESHOT; CFG.SP_ONESHOT = null;
  ok('۱.۱۰ بی پیکربندی هیچ‌کاری (رفتارِ عادی دست نمی‌خورد)', spOneShotTick_({ today: C.day, hour: 10 }) === 'خاموش' && spOneShotStatus_() === null);
  CFG.SP_ONESHOT = keep;
  const vb = fs.readFileSync('src/36_VoiceBridge.gs', 'utf8');
  ok('۱.۱۱ سیم: تیکِ ساعتی کنارِ epCatchUp_', /epCatchUp_\(\); \} catch \(eCu\) \{\}\n  try \{ spOneShotTick_\(\); \}/.test(vb));
}

console.log('=== ۲) یافتنِ مجموعه از شناسهٔ فایل ===');
{
  const hub = getHub_();
  reset();
  let r = spOneShotResolve_(hub, readSeriesReg_(hub));
  ok('۲.۱ فایل هنوز اسکن نشده ⇒ صبر با علت', !r.ok && /هنوز در/.test(r.why), r.why);
  const sp = ensureTab_(hub, CFG.SERIES_PART_TAB, SPART_HEADERS);
  const row = SPART_HEADERS.map(() => '');
  row[SP.FILE - 1] = C.file; row[SP.KEY - 1] = 'how to fix your entire life in 1 day'; row[SP.CHUNKS - 1] = 4; row[SP.NAME - 1] = C.name;
  sp.appendRow(row);
  r = spOneShotResolve_(hub, readSeriesReg_(hub));
  ok('۲.۲ فقط ۴ از ۴۱ قطعه ⇒ صبر', !r.ok && /۴|4 از 41/.test(r.why), r.why);
  sp.getRange(sp.getLastRow(), SP.CHUNKS).setValue(41);
  r = spOneShotResolve_(hub, readSeriesReg_(hub));
  ok('۲.۳ ردیفِ رجیستری نیست ⇒ صبر', !r.ok && /رجیستری/.test(r.why), r.why);
  const reg0 = readSeriesReg_(hub);
  const rv = SERIES_HEADERS.map(() => ''); rv[SC.KEY - 1] = 'how to fix your entire life in 1 day'; rv[SC.NAME - 1] = C.name; rv[SC.STATUS - 1] = SST.NEW;
  reg0.sheet.appendRow(rv);
  r = spOneShotResolve_(hub, readSeriesReg_(hub));
  ok('۲.۴ همه رسید ⇒ همان ردیف', r.ok && r.key === 'how to fix your entire life in 1 day' && r.chunks === 41, JSON.stringify({ ok: r.ok, why: r.why }));
  P[PK.SP_PENDING] = '';
  spOneShotSave_({ key: r.key });
  spOneShotDone_(hub, { seriesKey: r.key, ep: { title: 'آزمون' } }, 130);
  const reg1 = readSeriesReg_(hub);
  ok('۲.۵ پس از تحویل مجموعه «تمام‌شده» است ⇒ به صفِ عادی نمی‌رسد', String(reg1.byKey[r.key].vals[SC.STATUS - 1]) === SST.DONE &&
     spOneShotState_().state === 'تحویل شد' && spOneShotState_().ep === 130);
  ok('۲.۶ خطِ وضعیت همیشه هست', /درس‌نامهٔ استثنایی/.test(spOneShotStatus_().line) && /قسمتِ 130/.test(spOneShotStatus_().line), spOneShotStatus_().line);
}

console.log('=== ۳) تولید: کلِ فایل، بی پرش، و همان خطِ لولهٔ درس‌نامه ===');
{
  const s14 = fs.readFileSync('src/14_Special.gs', 'utf8');
  ok('۳.۱ همهٔ خواندن‌های قطعه با srcChars (بودجهٔ استثنا) و هیچ‌کدام با SPECIAL_SOURCE_CHARS خام', (s14.match(/readPartChunks_\([^)]*srcChars/g) || []).length === 2 &&
     !/readPartChunks_\([^)]*CFG\.SPECIAL_SOURCE_CHARS/.test(s14));
  ok('۳.۲ استثنا به مجموعهٔ دیگری نمی‌پرد و برنامه‌ریز را صدا نمی‌زند', /if \(opt\.oneshot && hop > 0\) break;/.test(s14) && /rec = osRec \|\| applyPlan\(/.test(s14));
  ok('۳.۳ تریگرِ استثنا دستی می‌رود (بی دروازهٔ تقویم و بی «روزی یکی»)', /produceSpecialEpisode\(\{ manual: true, oneshot: true \}\)/.test(s14));
  ok('۳.۴ پرچم در _special.json و بستن پس از تحویل', /oneshot: !!opt\.oneshot/.test(s14) && /if \(meta\.oneshot\) \{ try \{ spOneShotDone_/.test(s14));
  const h = fs.readFileSync('src/08_Health.gs', 'utf8');
  ok('۳.۵ _STATUS.spOneShot در کنارِ seriesPar', /spOneShot: \(function \(\) \{ try \{ return spOneShotStatus_\(\)/.test(h));
}

console.log('=== ۴) یوتیوب: پلی‌لیستِ «از همه جا»، جای درست ===');
{
  P[PK.SP_ONESHOT] = JSON.stringify({ key: 'how to fix your entire life in 1 day', ep: 130, vpos: 121.5, state: 'تحویل شد' });
  const keep = global.ytPlEnsure_; let asked = null;
  global.ytPlEnsure_ = (k, t) => { asked = k; return 'PL-' + k; };
  const pl = ytPlFor_({ show: 'special', seriesKey: 'how to fix your entire life in 1 day' }, C.name, CFG.SPECIAL_SHOW_NAME);
  ok('۴.۱ استثنا ⇒ پلی‌لیستِ برنامهٔ «از همه جا»', asked === 'show:' + ENRICH_SHOW_VARIETY, asked);
  ytPlFor_({ show: 'special', seriesKey: 'an introduction to philosophical analysis' }, 'X', CFG.SPECIAL_SHOW_NAME);
  ok('۴.۲ مجموعهٔ عادی همان پلی‌لیستِ خودش', asked === 'series:an introduction to philosophical analysis', asked);
  global.ytPlEnsure_ = keep;
  const pub = { 'variety:120': { videoId: 'a' }, 'variety:121': { videoId: 'b' }, 'special:129': { videoId: 'c', series: 'X' },
                'special:130': { videoId: 'd', series: C.name } };
  ok('۴.۳ جای استثنا = پس از ۱۲۰ و ۱۲۱ (vpos ۱۲۱٫۵)', ytWantPos_(pub, { show: 'special', ep: 130, seriesKey: 'how to fix your entire life in 1 day' }, C.name) === 2);
  ok('۴.۴ قسمتِ ۱۲۲ «از همه جا» استثنا را پیش از خودش می‌شمارد', ytWantPos_(pub, { show: 'variety', ep: 122 }, '') === 3);
  ok('۴.۵ قسمتِ ۱۲۱ نه', ytWantPos_(pub, { show: 'variety', ep: 121 }, '') === 1);
  ok('۴.۶ مجموعهٔ عادی دست نخورد: درسِ ۱۳۰ِ X فقط درس‌های X را می‌شمارد', ytWantPos_(pub, { show: 'special', ep: 131, seriesKey: 'x' }, 'X') === 1);
  const yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۴.۷ همگام‌سازیِ پلی‌لیستِ مجموعه‌ها از استثنا رد می‌شود (پلی‌لیستِ «از همه جا» تغییرِ نام/کاور نمی‌گیرد)',
     (yt.match(/if \(ytOneShotOf_\((reg\.rows\[u0\]|rec)\.key\)\) continue;/g) || []).length === 2);
  ok('۴.۸ ترتیبِ شبانهٔ پلی‌لیست با vpos', /out\[vid\]\.ep = Number\(os\.vpos\)/.test(yt));
  delete P[PK.SP_ONESHOT];
  ok('۴.۹ بی وضعِ استثنا، ytPlFor_ رفتارِ پیشین را دارد', ytOneShotOf_('how to fix your entire life in 1 day') === null);
}

console.log('=== ۵) صفِ ریلزِ اینستاگرام دست نمی‌خورد ===');
{
  P[PK.SP_ONESHOT] = JSON.stringify({ key: 'how to fix your entire life in 1 day', ep: 130, vpos: 121.5, state: 'تحویل شد' });
  const pub = { 'special:129': { videoId: 'c', series: 'X', privacy: 'public' }, 'special:130': { videoId: 'd', series: C.name, privacy: 'public' } };
  const keepR = global.readSeriesReg_; global.readSeriesReg_ = () => ({ rows: [], byKey: {} });
  const ord = igOrder_(pub, {}, true);
  ok('۵.۱ استثنا در ترتیبِ مجموعه‌های ریلز نیست؛ X هست', ord.some(s => s.name === 'X') && !ord.some(s => s.name === C.name), JSON.stringify(ord.map(s => s.name)));
  delete P[PK.SP_ONESHOT];
  const ord2 = igOrder_(pub, {}, true);
  ok('۵.۲ ابطال‌پذیر: بی وضعِ استثنا همان قسمت در صف می‌آمد', ord2.some(s => s.name === C.name));
  global.readSeriesReg_ = keepR;
}

console.log('\n✅ ' + pass + ' سنجه سبز');
