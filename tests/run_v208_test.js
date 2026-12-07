/* ══ آزمونِ ۲۰.۸ — «درخواستِ غنی‌سازی ۲ روز است کاری نکرده» در روزِ تعطیلِ تقویم ══
 * ۷ دسامبر (دوشنبه) ۱۰:۰۸ سلامت نوشت «درخواستِ غنی‌سازی (کارِ موتور) ۲ روز است کاری نکرده … اجرای آماده‌سازی نرسیده یا پشتِ
 * قفل مانده». آخرین درخواست شنبه ۵ دسامبر ۰۵:۰۷ بود و تقویمِ هر دو برنامه «چهارشنبه، شنبه» است — یکشنبه و دوشنبه عمداً
 * هیچ آماده‌سازی‌ای نبود. این سنجه همان ردیف و همان لحظه را بازسازی می‌کند؛ روی ۲۰.۷ سنجه‌های ۱.۱ و ۱.۲ سرخ‌اند. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const P = global.__PROPS;
const ROW = (key) => [key, 'نام', 'بله', 'چهارشنبه، شنبه', '', '', ''];
const keepRow = global.calRowVals_;
const keepDate = global.Date;
const NOW = new keepDate('2026-12-07T10:08:00+04:00').getTime();
// «اکنون» را روی لحظهٔ واقعیِ گزارش می‌گذاریم (whDays_ و calToday_ هر دو از new Date() می‌خوانند)
class FakeDate extends keepDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
}
global.Date = FakeDate;
const keepFmt = Utilities.formatDate;
Utilities.formatDate = (d, tz, fmt) => keepFmt.call(Utilities, new keepDate(new keepDate(d).getTime() + 4 * 3600000), tz, fmt);
const keepEnrich = global.whNewestEnrich_;
global.whNewestEnrich_ = () => ({ at: '2026-12-03 09:04', seen: 0, name: '', usedAt: '2026-12-03 09:04' });
const row = () => watchdogHeartbeats_({}).filter(r => r.key === 'enrichReq')[0];
const late = () => { const pr = [], no = []; const l = watchdog_({}, pr, no); return { l, pr }; };

P[PK.ENRICH_REQ_AT] = '2026-12-05 05:07';
global.calRowVals_ = (hub, key) => ROW(key);
let r = row();
ok('۱.۱ دوشنبه پس از درخواستِ شنبه: دو روزِ تعطیل به آستانه اضافه شد', r && r.calOff === 2 && r.maxDays === 4, JSON.stringify(r && { d: r.days, m: r.maxDays, o: r.calOff }));
let w = late();
ok('۱.۲ ایرادِ «کاری نکرده» برای enrichReq ساخته نشد', w.l.indexOf('enrichReq') < 0 && !w.pr.some(s => /درخواستِ غنی‌سازی/.test(s)), w.pr.join(' | '));
ok('۱.۳ نام و شمارِ روزهای تعطیل در خودِ ردیف گفته می‌شود', /تعطیلِ تقویم/.test(r.what), r.what);

// ابطال: اگر یکشنبه یا دوشنبه یکی از برنامه‌ها باز بود، درخواست باید نوشته می‌شد ⇒ همان زنگِ پیشین
global.calRowVals_ = (hub, key) => key === 'special' ? [key, 'نام', 'بله', 'همه', '', '', ''] : ROW(key);
r = row(); w = late();
ok('۲.۱ یک برنامه هر روز باز ⇒ هیچ روزی اضافه نمی‌شود', r.calOff === 0 && r.maxDays === 2, JSON.stringify({ m: r.maxDays, o: r.calOff }));
ok('۲.۲ … و زنگ مثلِ پیش می‌زند', w.l.indexOf('enrichReq') >= 0);

// تقویم خوانده نشد ⇒ رفتارِ پیشین
global.calRowVals_ = () => null;
r = row(); w = late();
ok('۳.۱ تقویمِ نامعلوم ⇒ آستانهٔ پیشین و زنگ', r.calOff === 0 && r.maxDays === 2 && w.l.indexOf('enrichReq') >= 0);

// روزهای تعطیل از آستانه کم می‌شوند، روزهای تولید نه: دو روزِ تولیدِ بی‌درخواست (چهارشنبه ۲ و شنبه ۵ دسامبر) ⇒ زنگ —
// همان تحملِ پیشینِ آستانه (یک روزِ تولیدِ از دست رفته)، نه بیشتر.
global.calRowVals_ = (hub, key) => ROW(key);
P[PK.ENRICH_REQ_AT] = '2026-11-28 05:07';   // شنبهٔ پیش
r = row(); w = late();
ok('۴.۱ دو روزِ تولید بی درخواست ⇒ زنگ می‌زند', w.l.indexOf('enrichReq') >= 0, JSON.stringify({ d: r.days, m: r.maxDays, o: r.calOff }));

// امروز درخواست نوشته شده ⇒ صفر روز، چیزی اضافه نمی‌شود
P[PK.ENRICH_REQ_AT] = '2026-12-07 05:07';
r = row();
ok('۵.۱ درخواستِ امروز ⇒ calOff صفر', r.calOff === 0 && r.days === 0);

global.Date = keepDate; Utilities.formatDate = keepFmt; global.calRowVals_ = keepRow; global.whNewestEnrich_ = keepEnrich;
delete P[PK.ENRICH_REQ_AT];
summary('۲۰.۸');
