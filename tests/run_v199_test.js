/* ══ آزمونِ ۱۹.۹ — کنتورِ مصرفِ جمینای: «اجرایی ببین نه حدسی» ══
 * فراخوانِ واقعیِ `geminiFetch_` با پاسخی به شکلِ پاسخِ گوگل (usageMetadata)، نه صدا زدنِ مستقیمِ کنتور. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const P = global.__PROPS; delete P[PK.GEM_USE]; P['GEMINI_API_KEY'] = 'TEST';
const keepFetch = UrlFetchApp.fetch;
const resp = (obj) => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(obj) });
const U = (m) => 'https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=K';
UrlFetchApp.fetch = (url) => {
  if (/image/.test(url)) return resp({ candidates: [{ content: { parts: [{ inlineData: { data: 'AAAA' } }] } }], usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 1290 } });
  if (/tts/.test(url)) return resp({ candidates: [{ content: { parts: [{ inlineData: { data: 'BBBB' } }] } }], usageMetadata: { promptTokenCount: 300, candidatesTokenCount: 4000 } });
  return resp({ candidates: [{ content: { parts: [{ text: 'x' }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 200, thoughtsTokenCount: 100 } });
};
const j = geminiFetch_(U('gemini-4-argon'), {});
ok('۱.۱ geminiFetch_ همان پاسخ را برمی‌گرداند (کنتور در مسیر چیزی را عوض نمی‌کند)', j.candidates[0].content.parts[0].text === 'x');
geminiFetch_(U('gemini-4-argon'), {}); geminiFetch_(U('gemini-3.1-flash-lite-image'), {}); geminiFetch_(U('gemini-3.1-flash-tts-preview'), {});
const G = () => JSON.parse(P[PK.GEM_USE] || '{"d":{}}');
const day = gemUseDay_(), rec = G().d[day] || { m: {} };
ok('۱.۲ متن: ۲ فراخوان، ورودی ۲۰۰۰، خروجی (با فکر) ۶۰۰', JSON.stringify(rec.m['gemini-4-argon']) === '[2,2000,600]', JSON.stringify(rec.m));
ok('۱.۳ تصویر و صدا جدا شمرده می‌شوند', (rec.m['gemini-3.1-flash-lite-image'] || [])[0] === 1 && (rec.m['gemini-3.1-flash-tts-preview'] || [])[2] === 4000);
/* ۲) تصویرِ واقعی از همان مسیرِ تولید (`lvGenOne_`) شمرده می‌شود */
try { lvGenOne_('gemini-3.1-flash-lite-image', 'صحنه', {}); } catch (e) {}
ok('۲.۱ lvGenOne_ از کنتور می‌گذرد', ((G().d[day] || { m: {} }).m['gemini-3.1-flash-lite-image'] || [])[0] === 2);
/* ۳) خرابیِ کنتور هرگز فراخوان را نمی‌کُشد */
const keepSet = PropertiesService.getScriptProperties().setProperty;
const sp = PropertiesService.getScriptProperties();
sp.setProperty = () => { throw new Error('quota'); };
let threw = false; try { geminiFetch_(U('gemini-4-argon'), {}); } catch (e) { threw = true; }
sp.setProperty = keepSet;
ok('۳.۱ Properties خطا داد ⇒ فراخوان سالم برگشت', !threw);
/* ۴) مقایسهٔ روزِ تولید و تعطیل از تصمیمِ واقعیِ تقویم */
const o = { d: {} };
const mkDay = (d, tok, img, cal) => { o.d[d] = { m: { 'gemini-4-argon': [10, tok, 0], 'gemini-3.1-flash-lite-image': [img, 0, 0] }, cal: cal }; };
mkDay('2026-11-24', 900000, 100, { variety: 1, special: 1 }); mkDay('2026-11-25', 100000, 0, { variety: 0, special: 0 });
mkDay('2026-11-26', 1100000, 120, { variety: 1, special: 1 }); mkDay('2026-11-27', 300000, 5, { variety: 0, special: 0 });
mkDay('2026-11-28', 500000, 50, {});   // بی تصمیم ⇒ نامعلوم، در میانگین نمی‌آید
P[PK.GEM_USE] = JSON.stringify(o);
const g = gemUseStatus_();
ok('۴.۱ میانگینِ روزِ تولید و تعطیل از عددِ واقعی', g.onDays === 2 && g.offDays === 2 && Math.round(g.onAvg.tok) === 1000000 &&
   Math.round(g.offAvg.tok) === 200000 && g.offPct === 80 && Math.round(g.onAvg.img) === 110, JSON.stringify({ on: g.onAvg, off: g.offAvg, p: g.offPct }));
ok('۴.۲ خطِ روزانه هر دو و درصد را می‌گوید', /روزِ تولید/.test(g.line) && /روزِ تعطیل/.test(g.line) && /٪ کمتر/.test(g.line), g.line);
/* ۵) پیوند با تقویم: دروازه تصمیم را در کنتور می‌نویسد */
delete P[PK.GEM_USE];
const today = calToday_();
calDecRemember_('special', today.iso, false); gemUseCal_('special', today.iso, false);
ok('۵.۱ gemUseCal_ تصمیمِ روز را کنارِ مصرف می‌گذارد', JSON.parse(P[PK.GEM_USE]).d[today.iso].cal.special === 0);
ok('۵.۲ سیم: calGate_ همان را صدا می‌زند', /gemUseCal_\(key, today\.iso, ok\)/.test(String(calGate_)));
/* ۶) سقفِ اندازه: ۴۰ روز با ۲۰ مدل هم از ۸۰۰۰ نویسه بالاتر نمی‌رود و امروز می‌ماند */
const big = { d: {} };
for (let k = 0; k < 40; k++) { const dd = '2026-10-' + String(10 + k).padStart(2, '0'); big.d[dd] = { m: {} }; for (let q = 0; q < 20; q++) big.d[dd].m['model-' + q + '-long-name'] = [123, 4567890, 123456]; }
big.d[day] = { m: { 'gemini-4-argon': [1, 1, 1] } };
gemUseSave_(big);
const saved = P[PK.GEM_USE];
ok('۶.۱ ذخیره زیرِ ۸۰۰۰ نویسه و امروز سرِ جایش', saved.length <= 8000 && JSON.parse(saved).d[day], String(saved.length));
/* ۷) سیم: هر دو دری که صاحبِ برنامه می‌بیند */
const H = require('fs').readFileSync('src/08_Health.gs', 'utf8');
ok('۷.۱ _STATUS.gemUse و یادداشتِ ایمیلِ ۱۰', /gemUse: \(function \(\) \{ try \{ var g = gemUseStatus_\(\)/.test(H) && /notes\.push\(guS\.line\)/.test(H));
UrlFetchApp.fetch = keepFetch; delete P[PK.GEM_USE];
summary('۱۹.۹');
