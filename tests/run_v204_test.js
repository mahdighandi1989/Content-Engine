/* ══ آزمونِ ۲۰.۴ — داوریِ نصب و تقویم: «۳۷ ساعت بی قسمت» که روزِ تعطیل بود ══
 * ۵ دسامبر ۰۲:۲۹ موتور ۲۰.۳ را برگرداند و مسدود کرد: «در ۳۷ ساعت پس از نصبِ ۲۰.۳ هیچ قسمتی ساخته نشد». نصب پنجشنبه ۱۳:۲۴ بود
 * (پس از تولیدِ آن روز)، جمعه تقویم تعطیل بود و شنبه ۰۷:۰۰ هنوز نرسیده بود — پنجره هیچ نوبتِ تولیدی نداشت. این سنجه همان
 * پنجرهٔ واقعی را با همان ردیفِ تقویم بازسازی می‌کند. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const quiet = () => { const o = console.log; console.log = () => {}; return () => { console.log = o; }; };
const ROW = (key) => [key, 'نام', 'بله', 'چهارشنبه، شنبه', '۱۴۰۵/۰۹/۱۱ = تعطیل\n۱۴۰۵/۰۹/۱۲ = فعال', '', ''];
const keepRow = global.calRowVals_;
global.calRowVals_ = (hub, key) => ROW(key);
const T = (s) => new Date(s).getTime();
// ماکِ Utilities.formatDate منطقهٔ زمانی را نادیده می‌گیرد (همه‌چیز UTC). برای اینکه حسابِ فاصلهٔ منطقه هم سنجیده شود — نه دور زده —
// همان رفتارِ واقعیِ گوگل را برای Asia/Dubai (+۴) این‌جا می‌گذاریم: ساعت و روز هر دو با +۴.
const keepFmt = Utilities.formatDate;
Utilities.formatDate = (d, tz, fmt) => keepFmt.call(Utilities, new Date(new Date(d).getTime() + 4 * 3600000), tz, fmt);
const install = T('2026-12-03T13:24:00+04:00');

// ۱) شمارِ نوبت‌ها روی پنجرهٔ واقعی
ok('۱.۱ پنجرهٔ واقعیِ برگشت (پنج‌شنبه ۱۳:۲۴ تا شنبه ۰۲:۲۹): صفر نوبتِ تولید',
   calProdSlotsBetween_(install, T('2026-12-05T02:29:00+04:00')) === 0,
   String(calProdSlotsBetween_(install, T('2026-12-05T02:29:00+04:00'))));
ok('۱.۲ تا شنبه ۰۹:۰۰: دو نوبت (۰۷ «از همه جا» و ۰۸ درس‌نامه)',
   calProdSlotsBetween_(install, T('2026-12-05T09:00:00+04:00')) === 2);
ok('۱.۳ تا شنبه ۰۷:۳۰: فقط نوبتِ ۰۷', calProdSlotsBetween_(install, T('2026-12-05T07:30:00+04:00')) === 1);
ok('۱.۴ استثنای «فعال»ِ پنج‌شنبه پیش از نصب: از چهارشنبه ۱۲:۰۰ تا پنج‌شنبه ۰۹:۰۰ دو نوبت (فقط پنج‌شنبه؛ چهارشنبه استثنای تعطیل)',
   calProdSlotsBetween_(T('2026-12-02T12:00:00+04:00'), T('2026-12-03T09:00:00+04:00')) === 2);
global.calRowVals_ = () => null;
ok('۱.۵ تقویم خوانده نشد ⇒ null (داوری مثلِ پیش، نه سکوت)', calProdSlotsBetween_(install, T('2026-12-05T02:29:00+04:00')) === null);
global.calRowVals_ = (hub, key) => ROW(key);

Utilities.formatDate = keepFmt;

// ۲) خودِ engVerdict_: پنجرهٔ بی‌نوبت ⇒ نه برگشت، نه مسدود، نه «داوری‌شده»
const HOUR = 3600000, P = global.__PROPS;
const verSaved = CFG.CODE_VERSION; CFG.CODE_VERSION = '9.9';
const now = new Date().getTime();
const setup = () => {
  delete P[PK.ENG_STAMP]; delete P[PK.ENG_BEAT]; delete P[PK.ENG_BLOCK];
  P[PK.EP_NUM] = '20'; P[PK.SP_EP_NUM] = '9';
  P[PK.ENG_BEAT] = JSON.stringify([{ at: 'دیروز', ms: now - 37 * HOUR, ep: 18, sp: 8 }]);
  let un = quiet(); engStampSwap_('9.9'); un();
  const rec = JSON.parse(P[PK.ENG_STAMP]); rec.ms = now - 37 * HOUR; P[PK.ENG_STAMP] = JSON.stringify(rec);
};
let installed = null;
const realInstall = global.installSource_;
global.installSource_ = (text, ver) => { installed = ver; return { ok: true }; };
saveCodeCopy_('کدِ موتور — پیش از نصبِ 9.9 — 2026-01-01 00-00.gs', "var CFG = { CODE_VERSION: '9.8' };");
const keepSlots = global.calProdSlotsBetween_;

setup(); global.calProdSlotsBetween_ = () => 0;
let un = quiet(); let v = engVerdict_(); un();
ok('۲.۱ پنجرهٔ بی‌نوبت: برگشت نخورد', v.rolledBack !== true && installed === null, JSON.stringify(v));
ok('۲.۲ نسخه مسدود نشد', !engBlocked_()['9.9']);
ok('۲.۳ داوری برای شبِ بعد باز ماند', JSON.parse(P[PK.ENG_STAMP]).judged === false && /تقویم/.test(v.state), v.state);

global.calProdSlotsBetween_ = () => 2;
un = quiet(); v = engVerdict_(); un();
ok('۲.۴ پس از گذشتنِ نوبت‌ها و باز هیچ قسمت ⇒ همان برگشتِ پیشین', v.state === 'برگشت خورد' && installed === '9.8', v.state);

setup(); installed = null; global.calProdSlotsBetween_ = () => null;
un = quiet(); v = engVerdict_(); un();
ok('۲.۵ تقویمِ نامعلوم ⇒ رفتارِ پیشین (برگشت)', v.state === 'برگشت خورد', v.state);

setup(); installed = null; P[PK.EP_NUM] = '21'; global.calProdSlotsBetween_ = () => 0;
un = quiet(); v = engVerdict_(); un();
ok('۲.۶ قسمت ساخته شد ⇒ «خوب» بی توجه به تقویم', v.state === 'خوب', v.state);

global.calProdSlotsBetween_ = keepSlots; global.installSource_ = realInstall; global.calRowVals_ = keepRow;
CFG.CODE_VERSION = verSaved; delete P[PK.ENG_STAMP]; delete P[PK.ENG_BEAT]; delete P[PK.ENG_BLOCK];
summary('۲۰.۴');
