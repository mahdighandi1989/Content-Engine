/* ══ آزمونِ ۲۰.۲ — «حسابِ پرداختِ جمینای بدهی دارد» همان لحظه و فقط یک بار در روز، با «⟨شما⟩» ══
 * ۲ دسامبر هر دو پادکست با 403ِ صورت‌حساب نیامدند و تنها شاهد یک سطرِ گم در ایمیلِ ۱۰ بود. این‌جا همان پاسخِ واقعیِ
 * گوگل از راهِ واقعی (`geminiFetch_`) می‌گذرد. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const BILL = '{"error":{"code":403,"message":"There are issues with your billing account, please resolve / pay your outstanding balance for project: projects/711710970959","status":"PERMISSION_DENIED"}}';
const OTHER = '{"error":{"code":403,"message":"Method doesn\'t allow unregistered callers.","status":"PERMISSION_DENIED"}}';
let body = BILL;
const keepFetch = UrlFetchApp.fetch;
UrlFetchApp.fetch = () => ({ getResponseCode: () => 403, getContentText: () => body });
const tg = []; const keepTg = global.tgSend_, keepEn = global.tgEnabled_;
global.tgSend_ = (t) => { tg.push(t); return true; }; global.tgEnabled_ = () => true;
global.__MAIL.length = 0; delete global.__PROPS[PK.GEM_BILLING];
const call = () => { try { geminiFetch_('https://x/models/m:generateContent', {}); return null; } catch (e) { return e.message; } };
const e1 = call(), e2 = call(), e3 = call();
ok('۱.۱ خطا مثلِ قبل پرتاب می‌شود (رفتارِ فراخوان عوض نشد)', /^Gemini HTTP 403/.test(e1 || '') && e1 === e3, e1);
const rec = JSON.parse(global.__PROPS[PK.GEM_BILLING] || '{}');
ok('۱.۲ هر سه 403 شمرده شد و پروژه ثبت شد', rec.n === 3 && rec.proj === '711710970959', JSON.stringify(rec));
ok('۱.۳ تلگرام فقط یک بار، با «کارِ شما»', tg.length === 1 && /صورت‌حساب/.test(tg[0]) && /کارِ شما/.test(tg[0]), tg.length);
const bm = global.__MAIL.filter((m) => /صورت‌حساب/.test(m.subject || ''));
ok('۱.۴ ایمیلِ فوری فقط یک بار (نه در صفِ ۱۰ صبح)', bm.length === 1, global.__MAIL.length);
const line = gemBillingLine_();
ok('۱.۵ سطرِ سلامت ساخته می‌شود و عدد را دارد', !!line && /۳|3/.test(line) && /Billing/.test(line), line);
/* ۲) روزِ بعد دوباره خبر می‌رود؛ ۴۸ ساعت بعد سطر خاموش است */
rec.told = '2000-01-01'; rec.day = '2000-01-01'; global.__PROPS[PK.GEM_BILLING] = JSON.stringify(rec);
call();
ok('۲.۱ روزِ تازه ⇒ خبرِ تازه، شمارنده از نو', tg.length === 2 && JSON.parse(global.__PROPS[PK.GEM_BILLING]).n === 1);
const old = JSON.parse(global.__PROPS[PK.GEM_BILLING]); old.last = '2000-01-01 10:00'; global.__PROPS[PK.GEM_BILLING] = JSON.stringify(old);
ok('۲.۲ ۲۴ ساعت بی 403 ⇒ سطرِ سلامت خاموش', gemBillingLine_() === null);
/* ۳) 403ِ دیگر صورت‌حساب نیست */
delete global.__PROPS[PK.GEM_BILLING]; body = OTHER; tg.length = 0;
call();
ok('۳.۱ 403ِ غیرِ صورت‌حساب هیچ خبری نمی‌سازد', tg.length === 0 && !global.__PROPS[PK.GEM_BILLING]);
/* ۴) سیم: وارسیِ سلامت این سطر را می‌خوانَد (اولِ فهرست، با ⟨شما⟩) */
const src = require('fs').readFileSync('src/08_Health.gs', 'utf8');
ok('۴.۱ healthCheck سطر را با HY_ اولِ فهرست می‌گذارد', /gemBillingLine_\(\);\s*if \(gbl\) problems\.unshift\(HY_ \+ gbl\)/.test(src));
UrlFetchApp.fetch = keepFetch; global.tgSend_ = keepTg; global.tgEnabled_ = keepEn;
summary();
