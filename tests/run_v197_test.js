/* ══ آزمونِ ۱۹.۷ — تولیدِ موازیِ درس‌نامه در کنارِ تقویمِ «یک روز در میان»، شبیه‌سازیِ ۶۰ روز ══
 * «اون حالت موازی برای درس‌نامه … بعداً خواستم فعال کنم یا نه». سنجه‌های ۶.x در run_owner115 یک انتخاب را می‌سنجند؛ این‌جا
 * همان مسیرِ واقعی (`pickSeriesPlan_`) روز به روز، با تقویمِ واقعی (`calDecide_`) و نوشتنِ «آخرین قسمت» به شکلی که شیت
 * برمی‌گرداند (شیءِ Date، نه رشته) — همان شکلی که `_STATUS` امروز نشان می‌دهد. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const mk = (key, row, st, order, par) => {
  const v = new Array(SERIES_HEADERS.length).fill('');
  v[SC.KEY - 1] = key; v[SC.NAME - 1] = 'نامِ ' + key; v[SC.STATUS - 1] = st; v[SC.ORDER - 1] = order; v[SC.PAR - 1] = par ? 'بله' : '';
  v[SC.MCAT - 1] = 'فلسفی و اعتقادی';
  return { row, key, vals: v };
};
const mkReg = (rows) => { const r = { rows, byKey: {}, sheet: { getRange: () => ({ setValue: () => {} }) } }; rows.forEach((x) => { r.byKey[x.key] = x; }); return r; };
const keep = {}; const stub = (n, f) => { if (!(n in keep)) keep[n] = global[n]; global[n] = f; };
const work = { A: 99, B: 99, C: 99, D: 5 };          // D فقط ۵ درس دارد و وسطِ کار تمام می‌شود
stub('seriesHasWork_', (hub, k) => work[k] > 0);
stub('seriesEligible_', () => true);
delete global.__PROPS[PK.SP_PIN];
const rows = [mk('A', 2, SST.ACTIVE, 1, false), mk('B', 3, SST.NEW, 2, true), mk('C', 4, SST.NEW, 3, true), mk('D', 5, SST.NEW, 4, true)];
rows[0].vals[SC.LAST_EP_AT - 1] = new Date('2026-11-29T08:30:00+04:00');
const cal = ['variety', 'نام', 'بله', 'شنبه، دوشنبه، چهارشنبه، جمعه', '', '', ''];
const picks = [], made = [];
const start = new Date('2026-11-30T08:00:00+04:00').getTime();
for (let d = 0; d < 60; d++) {
  const at = new Date(start + d * 86400000);
  if (calDecide_(cal, calToday_(at)).indexOf('تعطیل') === 0) continue;   // روزِ تعطیل: دروازه می‌بندد، هیچ انتخابی نیست
  made.push(calToday_(at).weekday);
  const p = pickSeriesPlan_({}, mkReg(rows), { byKey: {} });
  const r = p.rec; picks.push(r.key);
  r.vals[SC.STATUS - 1] = SST.ACTIVE; r.vals[SC.LAST_EP_AT - 1] = new Date(at.getTime() + 30 * 60000);   // شیت Date برمی‌گرداند
  work[r.key]--;
}
const cnt = picks.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
ok('۱.۱ تقویم: فقط شنبه/دوشنبه/چهارشنبه/جمعه تولید شد', made.every((w) => ['شنبه', 'دوشنبه', 'چهارشنبه', 'جمعه'].indexOf(w) !== -1) &&
   made.length >= 33 && made.length <= 36, made.length + ' روز');
ok('۱.۲ هر روزِ تولید دقیقاً یک قسمت (موازی قسمتِ اضافه نمی‌سازد)', picks.length === made.length);
ok('۱.۳ D پس از ۵ درس از گردش بیرون رفت و چیزی را نبست', cnt.D === 5 && work.D === 0, JSON.stringify(cnt));
const rest = ['A', 'B', 'C'].map((k) => cnt[k]);
ok('۱.۴ بقیه برابر قسمت گرفتند (اختلاف ≤ ۱) — هیچ مجموعه‌ای گرسنه نماند', Math.max(...rest) - Math.min(...rest) <= 1, JSON.stringify(cnt));
let gapOk = true;
for (const k of ['A', 'B', 'C']) {
  const idx = picks.map((x, i) => (x === k ? i : -1)).filter((i) => i >= 0);
  for (let i = 1; i < idx.length; i++) if (idx[i] - idx[i - 1] > 4) gapOk = false;
}
ok('۱.۵ فاصلهٔ دو قسمتِ یک مجموعه هرگز از ۴ روزِ تولید بیشتر نشد', gapOk, picks.join(''));
ok('۱.۶ مجموعهٔ جاری (A، تیک‌نخورده) از گردش بیرون نیفتاد', cnt.A >= 9);
/* ۲) خاموش کردنِ تیک‌ها ⇒ همان رفتارِ پیشین، با چند مجموعهٔ «در حال تولید» */
rows.forEach((r) => { r.vals[SC.PAR - 1] = ''; });
const p0 = pickSeriesPlan_({}, mkReg(rows), { byKey: {} });
ok('۲.۱ برداشتنِ همهٔ تیک‌ها ⇒ مسیرِ پیشین بی خطا یک مجموعه می‌دهد', !!(p0 && p0.rec && !p0.par), p0 && p0.rec && p0.rec.key);

/* ۳) مرورِ بزرگِ شبانه روزِ تعطیلِ درس‌نامه صبر می‌کند */
{
  const sv = { calRowVals_: global.calRowVals_, recapRunNext_: global.recapRunNext_, recapAutoRun_: global.recapAutoRun_ };
  let ran = 0;
  global.recapRunNext_ = () => { ran++; return { ok: true, series: 'S', episode: 1 }; };
  global.recapAutoRun_ = () => { ran++; return { ok: true }; };
  delete global.__PROPS[PK.SP_PENDING];
  const today = calToday_();
  const offDays = FA_WEEKDAYS.filter((w) => w !== today.weekday).join('، ');
  global.calRowVals_ = () => ['special', 'درس‌نامه', 'بله', offDays, '', '', ''];
  const r1 = recapNightly_();
  ok('۳.۱ امروز جزوِ روزهای درس‌نامه نیست ⇒ مرور ساخته نمی‌شود، با علت', r1.reason === 'calendar' && ran === 0, JSON.stringify(r1));
  global.calRowVals_ = () => ['special', 'درس‌نامه', 'بله', 'همه', '', '', ''];
  const r2 = recapNightly_();
  ok('۳.۲ روزِ تولید ⇒ همان رفتارِ پیشین', r2.ok === true && ran === 1);
  global.calRowVals_ = () => null;
  ran = 0;
  ok('۳.۳ تقویم خوانده نشد ⇒ مرور می‌رود (سکوت بدتر از کارِ اضافه)', recapNightly_().ok === true && ran === 1);
  Object.assign(global, sv);
}
for (const k of Object.keys(keep)) global[k] = keep[k];
summary('۱۹.۷');
