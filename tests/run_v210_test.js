/* ══ آزمونِ ۲۱.۰ — «صفِ یوتیوب پر است و ۳ روز هیچ انتشاری نبوده» که سه روزِ تعطیلِ تقویم بود ══
 * ۹ دسامبر ۱۰:۰۷ یافتهٔ «جدی»ِ yt-stalled: آخرین انتشار شنبه ۵ دسامبر، یکشنبه تا سه‌شنبه هر دو برنامه تعطیل، و دو قسمتِ صف همان
 * صبح ساخته شده بودند. این سنجه همان پنجره را با همان ردیفِ تقویم (چهارشنبه، شنبه) بازسازی می‌کند و روی ۲۰.۹ سرخ است. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const { Spread } = require('./lib/mock.js');
const quiet = () => { const o = console.log; console.log = () => {}; return () => { console.log = o; }; };
const ROW = (key) => [key, 'نام', 'بله', 'چهارشنبه، شنبه', '', '', ''];
const keepRow = global.calRowVals_;
const DAY = 86400000;

const hub = new Spread('هاب-۲۱۰');
global.__SS = { [CFG.HUB_ID || 'HUB']: hub };
global.getHub_ = () => hub;
global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
delete global.__PROPS[PK.YT_DUE];

// «اکنون» را چهارشنبه ۹ دسامبر ۱۰:۰۷ دبی می‌گذاریم؛ آخرین انتشار شنبه ۵ دسامبر ۱۰:۵۹.
const NOW = new Date('2026-12-09T10:07:00+04:00').getTime();
const RealDate = Date;
global.Date = class extends RealDate {
  constructor(...a) { if (a.length === 0) super(NOW); else super(...a); }
  static now() { return NOW; }
};
const keepFmt = Utilities.formatDate;
Utilities.formatDate = (d, tz, fmt) => keepFmt.call(Utilities, new RealDate(new RealDate(d).getTime() + 4 * 3600000), tz, fmt);
global.__PROPS[PK.YT_LASTPUB] = new RealDate('2026-12-05T10:59:00+04:00').toISOString();

ok('۱.۱ سه روز بی انتشار (همان عددِ یافته)', ytPubIdleDays_(hub) === 3, String(ytPubIdleDays_(hub)));
global.calRowVals_ = (h, key) => ROW(key);
ok('۱.۲ یکشنبه تا سه‌شنبه: سه روزِ تعطیلِ تقویم', ytCalOffSince_(ytLastPubMs_(hub)) === 3, String(ytCalOffSince_(ytLastPubMs_(hub))));

ytDueAdd_(ENRICH_SHOW_SPECIAL, 125, 'F125', 'م', 'kM');
ytDueAdd_(ENRICH_SHOW_VARIETY || 'variety', 120, 'F120', 'م', 'kV');
ytRunNote_({ done: 0, waiting: 2, failed: 0, left: 2, quota: false, notes: ['special:125: ویدئو هنوز نرسیده'] });

const run = () => {
  const problems = [], notes = [];
  const sh = hub.getSheetByName(CFG.REPORT_TAB);
  const before = sh ? sh.getLastRow() : 0;
  const un = quiet(); try { ytHealth_(problems, notes); } catch (e) {} un();
  const after = hub.getSheetByName(CFG.REPORT_TAB).getLastRow();
  const rows = after > before ? hub.getSheetByName(CFG.REPORT_TAB).getRange(before + 1, 1, after - before, REPORT_HEADERS.length).getValues() : [];
  return { problems, notes, stalled: rows.filter(r => r.join('|').indexOf('yt-stalled') !== -1).length,
           hit: problems.filter(p => p.indexOf('گیر کرده') !== -1) };
};

let r = run();
ok('۲.۱ پنجرهٔ واقعیِ ۹ دسامبر: «گیر کرده» ساخته نشد', r.hit.length === 0, r.hit.join(' | ').slice(0, 160));
ok('۲.۲ یافتهٔ yt-stalled ثبت نشد', r.stalled === 0, String(r.stalled));
ok('۲.۳ ولی یک خطِ خنثی در یادداشت‌ها می‌گوید چرا', r.notes.some(n => /تعطیل بود/.test(n) && /گیر نکرده/.test(n)), r.notes.join(' | ').slice(0, 200));

// هر دو برنامه هر روز فعال ⇒ همان سه روز واقعاً گیر است
global.calRowVals_ = (h, key) => [key, 'نام', 'بله', 'همه', '', '', ''];
r = run();
ok('۳.۱ بی روزِ تعطیل ⇒ همان «گیر کرده»ِ پیشین', r.hit.length === 1, r.problems.join(' | ').slice(0, 160));
ok('۳.۲ و یافتهٔ yt-stalled', r.stalled >= 1, String(r.stalled));

// تقویم خوانده نشد ⇒ رفتارِ پیشین (هشدار، نه سکوت)
global.calRowVals_ = () => null;
r = run();
ok('۴.۱ تقویمِ نامعلوم ⇒ هشدار می‌ماند', r.hit.length === 1, r.problems.join(' | ').slice(0, 160));

// فقط یکی از دو برنامه تعطیل ⇒ آن روزها شمرده می‌شوند (کمینه)
global.calRowVals_ = (h, key) => key === 'variety' ? [key, 'نام', 'بله', 'همه', '', '', ''] : ROW(key);
ok('۵.۱ یکی کار کرده ⇒ صفر روزِ تعطیل', ytCalOffSince_(ytLastPubMs_(hub)) === 0);

// از پنج‌شنبه ۳ دسامبر: ۵ روز بی انتشار، ۴ روزِ تعطیل (جمعه، یکشنبه تا سه‌شنبه) ⇒ ۱ روزِ کاری ⇒ هنوز گیر نیست
global.calRowVals_ = (h, key) => ROW(key);
global.__PROPS[PK.YT_LASTPUB] = new RealDate('2026-12-03T10:59:00+04:00').toISOString();
r = run();
ok('۶.۱ از پنج‌شنبه: چهار روزِ تعطیل', ytCalOffSince_(ytLastPubMs_(hub)) === 4, String(ytCalOffSince_(ytLastPubMs_(hub))));
ok('۶.۲ پنج منهای چهار = یک روزِ کاری ⇒ هنوز «گیر کرده» نیست', r.hit.length === 0, r.hit.join(' | ').slice(0, 200));
// از سه‌شنبه ۱ دسامبر: ۷ روز، ۵ تعطیل ⇒ ۲ روزِ کاری (چهارشنبه و شنبه) بی انتشار ⇒ گیر است، با ذکرِ تعطیلی
global.__PROPS[PK.YT_LASTPUB] = new RealDate('2026-12-01T10:59:00+04:00').toISOString();
r = run();
ok('۶.۳ از سه‌شنبه: پنج روزِ تعطیل', ytCalOffSince_(ytLastPubMs_(hub)) === 5, String(ytCalOffSince_(ytLastPubMs_(hub))));
ok('۶.۴ دو روزِ کاری بی انتشار ⇒ «گیر کرده» با «روزِ تعطیلِ تقویم در میان»', r.hit.length === 1 && /تعطیلِ تقویم در میان/.test(r.hit[0]), r.hit.join(' | ').slice(0, 200));

global.Date = RealDate; Utilities.formatDate = keepFmt; global.calRowVals_ = keepRow;
delete global.__PROPS[PK.YT_LASTPUB];
summary('۲۱.۰');
