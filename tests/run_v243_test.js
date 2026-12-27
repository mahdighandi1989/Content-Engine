/* ══ آزمونِ ۲۴.۳ — سطرهایی که هر روز می‌آمدند و کاری از کسی نمی‌خواستند، و آماری که تبلیغ را از بینندهٔ طبیعی جدا نمی‌کرد ══
 * ۲۷ دسامبر، از ایمیلِ همان روز: ۳۵ «ایراد»، که ۱۴ تایش «کارِ شما» بود و ۹ تا از آن‌ها انجام شده یا تصمیمش گرفته شده؛ ۶ تبِ منبع که ۸۰ تا ۳۸۳ روز است
 * کار نمی‌کنند؛ و یک مجموعه که شمارهٔ دستی ندارد، پس ساخته نمی‌شود. و خطِ رشد افتِ نمایش را می‌گفت بی آنکه بگوید تبلیغ تمام شده. همهٔ داده‌ها ساختگی. روی ۲۴.۲ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { Spread } = require('./lib/mock.js');
const { ok, summary, quiet } = L;
const fs = require('fs'), J = JSON.stringify, P = () => global.__PROPS;
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };
const was = {}, put = (o) => { Object.keys(o).forEach((k) => { if (!(k in was)) was[k] = global[k]; global[k] = o[k]; }); };
const back = () => { Object.keys(was).forEach((k) => { global[k] = was[k]; delete was[k]; }); };
const RD = Date, on = (k, fn) => { const sh = k * 86400000;
  global.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + sh); } static now() { return RD.now() + sh; } };
  try { return fn(); } finally { global.Date = RD; } };
const day = (n) => Utilities.formatDate(new Date(Date.now() + n * 86400000), CFG.TIMEZONE, 'yyyy-MM-dd');

console.log('=== الف) «کارِ شما» نوبت دارد، و وقتی انجام شد دیده می‌شود ===');
{
  const OLD = day(-60), own = (n, at) => ({ id: 'R-20260601-' + String(n).padStart(2, '0'), at: at || OLD, ask: 'کارِ ' + n, done: 'نشانه‌ای در _STATUS', how: '_STATUS.json → x', ver: '9.0', owner: true, ownerHow: 'در Studio' });
  const work = (n) => ({ id: 'R-20260501-' + String(n).padStart(2, '0'), at: OLD, ask: 'خواستهٔ ' + n, done: 'd', how: '_STATUS.json → y', ver: '9.0' });
  let list = [], rec = {};
  put({ reqDefs_: () => ({ ok: true, list }), reqLoad_: () => rec });
  const days = (N) => Array.from({ length: N }, (_, k) => on(k, () => hush(reqStatus_)));
  const said = (r, id) => r.problems.some((x) => x.indexOf(HY_) === 0 && x.indexOf(id) !== -1), O = own(1).id;
  list = Array.from({ length: 12 }, (_, i) => work(i + 1)).concat([own(1)]);
  let R = days(14), hit = R.map((r, i) => said(r, O) ? i : -1).filter((i) => i >= 0);
  ok('الف.۱ کارِ کهنهٔ شما هفته‌ای یک روز گفته می‌شود، نه هر روز', hit.length === 2 && hit[1] - hit[0] === 7, J(hit));
  ok('الف.۲ و همان روز به سهمِ ناظر اضافه می‌شود، پس از هشت ردیفِ خودش نه به‌جای یکی از آن‌ها',
     R.every((r, i) => (r.today.indexOf(O) === -1) === (hit.indexOf(i) === -1) && r.today.filter((x) => x !== O).length === CFG.REQ_DAY_MAX) && hit.every((i) => R[i].today.indexOf(O) === CFG.REQ_DAY_MAX), J(R[hit[0]].today));
  const it = R[hit[0]].todayItems.filter((x) => x.id === O)[0] || {};
  ok('الف.۳ با دستورِ روشن: فقط اگر انجامش داده بنویس، و کجا را ببین', /^کارِ خودِ صاحبِ برنامه است: فقط اگر انجامش داده «درست» با شاهد بنویس، وگرنه این ردیف را ننویس\. شاهد: _STATUS\.json → x$/.test(it.how || ''), it.how);
  ok('الف.۳-ب سطرِ روزانه نوبتِ شما را جدا از سهمِ ناظر می‌نویسد، و فقط همان روز', R.every((r, i) => (r.line.indexOf('نوبتِ هفتگیِ «کارِ شما»: ' + O + '.') !== -1) === (hit.indexOf(i) !== -1) && r.line.split('نوبتِ هفتگیِ')[0].indexOf(O) === -1), R[hit[0]].line.slice(0, 400));
  const off = R[hit[0] + 1];
  ok('الف.۴ روزهای دیگر سکوت نیست: شمارش در سطرِ روزانه می‌ماند', /۱ کارِ شما|۱ با شما|کارِ شما/.test(off.line) && off.owner === 1 && !said(off, O), off.line.slice(0, 200));
  list = [1, 2, 3, 4, 5, 6, 7].map((n) => own(n)); R = days(7);
  const per = R.map((r) => r.problems.filter((x) => x.indexOf(HY_) === 0).length), all = new Set([].concat(...R.map((r) => list.filter((d) => said(r, d.id)).map((d) => d.id))));
  ok('الف.۵ هفت کار در هفت روز پخش می‌شوند: هر روز یکی، و هیچ‌کدام جا نمی‌ماند', J(per) === J([1, 1, 1, 1, 1, 1, 1]) && all.size === 7, J(per));
  list = [own(1, day(0))]; R = days(10); hit = R.map((r, i) => said(r, O) ? i : -1).filter((i) => i >= 0);
  ok('الف.۶ کارِ تازه سه روزِ اول هر روز گفته می‌شود، بعد هفته‌ای یک روز', J(hit.slice(0, 3)) === J([0, 1, 2]) && hit.length <= 5 && hit.filter((i) => i > 2).length <= 2, J(hit));
  list = [own(1), work(1)]; rec = { [O]: { v: 'درست', ev: 'instagram.bio.link درست است', okDays: 1, at: day(-1) + ' 12:00' } };
  let r = hush(reqStatus_);
  ok('الف.۷ یک روز «درست» دیده شد ⇒ دیگر «کارِ شما» نیست و برای روزِ دوم در صفِ ناظر می‌آید', !said(r, O) && r.owner === 0 && r.half === 1 && r.today[0] === O && r.items[0].state.indexOf('روزِ دوم مانده') !== -1, J([r.today, r.items[0]]));
  rec[O].okDays = 2; r = hush(reqStatus_);
  ok('الف.۸ روزِ دوم ⇒ «انجام و سنجیده شد» و از همهٔ فهرست‌ها بیرون', r.done === 1 && r.today.indexOf(O) === -1 && !said(r, O), J(r.items[0]));
  rec = { [O]: { v: 'نادرست', ev: 'هنوز نگذاشته', okDays: 0, at: day(-1) + ' 12:00' } }; R = days(7);
  ok('الف.۹ «نادرست»ِ ناظر برای کارِ شما یعنی «هنوز نه»، نه خرابیِ موتور', R.every((x) => x.bad === 0 && x.owner === 1 && !x.problems.some((p) => /نادرست دید/.test(p))) && R.filter((x) => said(x, O)).length === 1, J(R[0].problems));
  list = Array.from({ length: 12 }, (_, i) => work(i + 1)).concat([1, 2, 3, 4, 5, 6].map((n) => own(n, day(0)))); rec = {};
  r = hush(reqStatus_); hush(() => reqStatusSave_(r)); const c = reqStatusCached_();
  ok('الف.۱۰ سقفِ دوازده‌تاییِ `_STATUS` اول سهمِ ناظر را نگه می‌دارد', r.today.length === 14 && c.today.length === 12 && c.today.slice(0, 8).every((x) => /^R-20260501/.test(x)), J(c.today));
  back(); delete P()[PK.REQ_STATUS];
}
{
  /* دفترِ واقعیِ ریپو: آنچه «کارِ شما» ماند واقعاً از کس دیگری برنمی‌آید و راهی برای دیده‌شدن دارد؛ آنچه بسته شد دلیل دارد. */
  const all = JSON.parse(fs.readFileSync('docs/requests.json', 'utf8')).requests, open = all.filter((x) => x.owner && !x.closed), of = (id) => all.filter((x) => x.id === id)[0];
  ok('الف.۱۱ هر «کارِ شما»ی باز راهِ کوتاه دارد (≤۱۶۰ نویسه، چون ایمیل همان‌قدر جا دارد)', open.length > 0 && open.every((x) => String(x.ownerHow || '').length > 20 && x.ownerHow.length <= 160), J(open.map((x) => [x.id, String(x.ownerHow || '').length])));
  ok('الف.۱۲ هر ردیفِ بسته تصمیمِ خودِ او را نقل می‌کند', all.filter((x) => x.closed).every((x) => String(x.closedWhy || '').length > 30), J(all.filter((x) => x.closed && String(x.closedWhy || '').length <= 30).map((x) => x.id)));
  ok('الف.۱۳ کارهای انجام‌شده یا کارِ موتور دیگر به اسمِ او نیست', ['R-20261014-04', 'R-20261014-05', 'R-20261015-02', 'R-20261016-01', 'R-20261016-08', 'R-20261018-10', 'R-20261025-58'].every((id) => !of(id).owner && of(id).ver));
}

console.log('=== ب) تبِ متوقف‌شده یک سطر است، تبِ تازه‌ساکت هنوز ایراد ===');
{
  const f = (tab, d, o) => Object.assign({ source: 'منبع', tab, rows: 50, behind: 0, daysSinceLast: d, lastAt: day(-d), verdict: 'راکد', reason: 'وقفه' }, o || {});
  const run = (feeds) => hush(() => sourceProblems_(null, { feeds }, null));
  const r = run([f('تازه‌ساکت', 8), f('مرز', 59), f('قدیم', 60), f('خیلی‌قدیم', 383), f('کم‌کار', 70, { verdict: 'کم‌کار' }), f('سالم', 0, { verdict: 'فعال' })]);
  const idle = r.notes.filter((x) => /متوقف حساب می‌شوند/.test(x));
  ok('ب.۱ دو تبِ زیرِ ۶۰ روز هر کدام سطرِ خودشان را دارند، با «⟨شما⟩»', r.problems.length === 2 && r.problems.every((x) => x.indexOf(HY_) === 0) && /تازه‌ساکت/.test(r.problems[0]) && /مرز/.test(r.problems[1]), J(r.problems));
  ok('ب.۲ از ۶۰ روز به بعد همه یک سطرِ یادداشت‌اند، با شمارِ روزِ هر کدام', idle.length === 1 && idle[0].indexOf('«منبع › قدیم» ' + daysWords_(60)) !== -1 && idle[0].indexOf('«منبع › خیلی‌قدیم» ' + daysWords_(383)) !== -1 && !/مرز|تازه‌ساکت|کم‌کار|سالم/.test(idle[0]), idle[0]);
  ok('ب.۳ «کم‌کار» مثلِ پیش یادداشتِ خودش است', r.notes.some((x) => /کم‌کار» کم‌کار شده/.test(x)));
  const b = run([f('خیلی‌قدیم', 0, { verdict: 'فعال' })]);
  ok('ب.۴ با نخستین ردیفِ تازه به پایش برمی‌گردد و سطر می‌رود', b.problems.length === 0 && b.notes.length === 0, J(b));
  const g = run([f('خیلی‌قدیم', 383, { behind: 9999 }), { source: 'منبعِ دو', error: 'باز نشد' }]);
  ok('ب.۵ خرابیِ واقعیِ همان تب پنهان نمی‌شود: عقب‌ماندن و خوانده‌نشدن هنوز ایرادند', g.problems.length === 2 && /ردیف عقب است/.test(g.problems.join()) && /خوانده نشد/.test(g.problems.join()), J(g.problems));
}

console.log('=== پ) ترتیبِ قسمت‌ها: ایراد وقتی است که نوبتش نزدیک باشد ===');
{
  const make = (rows) => {
    const H = new Spread('هاب', 'H243' + Math.random()), S = ensureTab_(H, CFG.SERIES_TAB, SERIES_HEADERS), Q = ensureTab_(H, CFG.SERIES_PART_TAB, SPART_HEADERS); ensureTab_(H, CFG.REPORT_TAB, REPORT_HEADERS);
    rows.forEach((x) => { const r = new Array(SERIES_HEADERS.length).fill(''); r[SC.KEY - 1] = x.key; r[SC.NAME - 1] = x.name; r[SC.STATUS - 1] = x.st || SST.NEW; r[SC.MORDER - 1] = x.no || ''; r[SC.IS_COURSE - 1] = SJ.YES; S.appendRow(r);
      x.seqs.forEach((q, i) => { const p = new Array(SPART_HEADERS.length).fill(''); p[SP.KEY - 1] = x.key; p[SP.FILE - 1] = x.key + i; p[SP.NAME - 1] = x.name + ' ' + q + '.mp3'; p[SP.SEQ - 1] = q; p[SP.CHUNKS - 1] = x.ch || 3; Q.appendRow(p); }); });
    const s = hush(() => seriesOrderStatus_(H)), rep = H.getSheetByName(CFG.REPORT_TAB);
    return { s, found: Math.max(0, rep.getLastRow() - 1), H };
  };
  const bad = (o) => Object.assign({ key: 'shop', name: 'کارگاه', seqs: [1, 1, 2] }, o || {}), long = { key: 'book', name: 'کتابِ بلند', st: SST.ACTIVE, no: 1, seqs: [1], ch: 90 };
  const kTrust = CFG.SERIES_AUTO_CAT_TRUST; CFG.SERIES_AUTO_CAT_TRUST = false;
  const a = make([long, bad()]);
  ok('پ.۱ مجموعه‌ای که شمارهٔ دستی ندارد ساخته نمی‌شود، پس ترتیبِ تکراری‌اش ایراد و یافته نیست — ولی در سطر هست، با دلیل', a.s.ok === true && a.s.line.indexOf('⟨شما⟩') === -1 && a.found === 0 && a.s.farBad === 1 && /۱ مشکوک \(نوبتِ «کارگاه» با شمارهٔ دستیِ شما می‌رسد/.test(a.s.line) && /شمارهٔ تکراری ۱/.test(a.s.line), a.s.line);
  const b = make([long, bad({ no: 2 })]);
  const w = Number((/پس از ~([۰-۹]+) قسمتِ دیگر/.exec(b.s.line) || [0, '0'])[1].replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  ok('پ.۲ شماره دارد ولی پشتِ یک کتابِ بلند است: سطر فاصله را می‌گوید و هنوز ایراد نیست', b.s.ok === true && b.found === 0 && w > CFG.SERIES_ORDER_NEAR && w === hush(() => seriesQueuePlan_(b.H)).rows[1].fromDay - 1, b.s.line);
  const c = make([Object.assign({}, long, { ch: 9 }), bad({ no: 2 })]);
  ok('پ.۳ نوبتش که نزدیک شد: ایراد، «⟨شما⟩» و یافتهٔ «جدی»', c.s.ok === false && c.s.line.indexOf('⟨شما⟩ ') === 0 && /هنوز در نوبتِ تولید/.test(c.s.line) && c.found === 1, c.s.line);
  const d = make([bad({ st: SST.ACTIVE, no: 1 })]);
  ok('پ.۴ مجموعهٔ در حالِ تولید مثلِ پیش', d.s.ok === false && d.found === 1, d.s.line);
  const near = CFG.SERIES_ORDER_NEAR; CFG.SERIES_ORDER_NEAR = w + 1; const e1 = make([long, bad({ no: 2 })]); CFG.SERIES_ORDER_NEAR = w; const e2 = make([long, bad({ no: 2 })]); CFG.SERIES_ORDER_NEAR = near;
  ok('پ.۵ مرز دقیق است: درسِ ' + (w + 1) + 'اُم با مرزِ ' + (w + 1) + ' نزدیک است و با مرزِ ' + w + ' نه', e1.s.ok === false && e2.s.ok === true, J([e1.s.ok, e2.s.ok]));
  put({ seriesQueuePlan_: () => { throw new Error('صف'); } }); const f = make([long, bad()]); back();
  ok('پ.۶ صف خوانده نشد ⇒ احتیاط: مثلِ پیش ایراد، نه سکوت', f.s.ok === false && f.found === 1, f.s.line);
  let reads = 0; const kr = global.readSeriesReg_; put({ readSeriesReg_: (h) => { reads++; return kr(h); } }); make([long, bad({ no: 2 })]); back();
  ok('پ.۷ رجیستری یک بار خوانده می‌شود، نه یک بار برای سنجش و یک بار برای صف', reads === 1, String(reads));
  /* پرسشِ بازِ دیروز: دو مجموعه با نامِ فارسی، که شناسهٔ ردیفشان یکی است (`series-order-1`) و فقط اثرِ انگشت جدایشان می‌کند. */
  const two = [Object.assign({}, long, { ch: 9 }), bad({ key: '1 خلاق', no: 2 }), bad({ key: '1 منطق', name: 'منطق', no: 3 })];
  const g = make(two); hush(() => seriesOrderStatus_(g.H));
  const rep = () => g.H.getSheetByName(CFG.REPORT_TAB), rowOf = (k) => { const v = rep().getRange(2, 1, rep().getLastRow() - 1, REPORT_HEADERS.length).getValues(), i = v.findIndex((x) => String(x[RC.FP - 1]).trim() === reportFp_({ key: 'series-order-' + k }).trim()); return i < 0 ? null : { n: i + 2, st: String(v[i][RC.STATUS - 1]), done: String(v[i][RC.DONE - 1]), id: v[i][RC.ID - 1] }; };
  hush(() => logSelfFinding_(g.H, { priority: 'جدی', category: 'ترتیبِ قسمت‌ها', key: 'series-order-1 منطق', title: 'ترتیبِ «منطق»', detail: 'd', instruction: 'i', owner: 'کاربر' }));
  const A0 = rowOf('1 خلاق'), B0 = rowOf('1 منطق'), sweep = (so) => hush(() => selfVerifySweep_(g.H, { seriesOrder: so }));
  const none = [sweep(undefined), sweep({ ok: true }), sweep({ ok: true, nearKeys: null })];
  ok('پ.۸ وضعیتی که فهرستِ نزدیک‌ها را ندارد یعنی «نمی‌دانم»: هیچ پرسشی بسته نمی‌شود', A0 && B0 && A0.id.split('#')[1] === B0.id.split('#')[1] && none.every((x) => !x.withdrawn) && rowOf('1 خلاق').st === A0.st, J([A0, B0]));
  const near2 = g.s.nearKeys || [], s1 = sweep({ ok: false, nearKeys: ['1 منطق'] });
  ok('پ.۹ مجموعه‌ای که دیگر نزدیک یا مشکوک نیست، پرسشش پس گرفته می‌شود — و پرسشِ مجموعهٔ دیگر با همان شناسه دست نمی‌خورد',
     near2.indexOf('1 خلاق') !== -1 && s1.withdrawn === 1 && rowOf('1 خلاق').st === RST.CLOSED && /پرسش پس گرفته شد: .*نوبتِ ساختش نزدیک نیست/.test(rowOf('1 خلاق').done) && rowOf('1 منطق').st === B0.st && /پس گرفته شد: ۱/.test(s1.line), J([near2, s1.withdrawn, rowOf('1 خلاق'), rowOf('1 منطق')]));
  hush(() => seriesOrderStatus_(g.H));
  ok('پ.۱۰ و اگر دوباره هم مشکوک بود و هم نزدیک، همان ردیف باز می‌شود، نه ردیفِ تازه', /تکرار/.test(rowOf('1 خلاق').st) && rowOf('1 خلاق').n === A0.n && rep().getLastRow() === 3, J([rowOf('1 خلاق'), rep().getLastRow()]));
  const clean = make([long]); ok('پ.۱۱ همه مرتب ⇒ فهرستِ خالی، پس پرسشِ مجموعه‌ای که درست شد هم پس گرفته می‌شود', J(clean.s.nearKeys) === '[]' && sweep(clean.s).withdrawn === 2, J(clean.s));
  ok('پ.۱۲ «مشکوک و زنده» بس نیست: مجموعهٔ دور در فهرستِ نزدیک‌ها نمی‌آید، پس پرسشِ کهنهٔ او هم می‌رود', J(a.s.nearKeys) === '[]' && J(b.s.nearKeys) === '[]' && J(c.s.nearKeys) === J(['shop']), J([a.s.nearKeys, b.s.nearKeys, c.s.nearKeys]));
  CFG.SERIES_AUTO_CAT_TRUST = kTrust;
}

console.log('=== ت) رشد: تبلیغ جدا از طبیعی، و کنارِ دورهٔ پیش ===');
{
  const H = (n) => n.map((x) => ({ name: x })), T = {}, seen = [];
  const SRC = (rows, noMin) => ({ code: 200, json: { columnHeaders: H(noMin ? ['insightTrafficSourceType', 'views'] : ['insightTrafficSourceType', 'views', 'estimatedMinutesWatched']), rows: rows.map((r) => noMin ? r.slice(0, 2) : r) } });
  const ago = (n) => ytaDate_(n), W0 = ago(1 + CFG.YTA_DAYS), P0 = ago(1 + 2 * CFG.YTA_DAYS), P1 = ago(2 + CFG.YTA_DAYS);
  const http = (url) => { if (url.indexOf('youtubeanalytics') === -1) return { code: 404, json: {} };
    const g = (k) => decodeURIComponent((new RegExp('[?&]' + k + '=([^&]*)').exec(url) || [])[1] || ''), from = g('startDate'), dims = g('dimensions');
    seen.push({ from, to: g('endDate'), dims, m: g('metrics') });
    if (dims === 'video') return { code: 200, json: { columnHeaders: H(['video', 'views', 'averageViewDuration', 'averageViewPercentage']), rows: [] } };
    if (dims === 'insightTrafficSourceType') return from === W0 ? SRC(T.now, T.noMin) : (T.prevFail ? { code: 400, json: { error: { message: 'پنجرهٔ پیش' } } } : SRC(T.prev, T.noMin));
    if (dims) return { code: 200, json: { columnHeaders: H(['x', 'views']), rows: [] } };
    if (from === P0) return { code: 200, json: { columnHeaders: H(['subscribersGained', 'subscribersLost']), rows: [[9, 2]] } };
    return { code: 200, json: { columnHeaders: H(['views', 'estimatedMinutesWatched', 'averageViewDuration', 'averageViewPercentage', 'subscribersGained', 'subscribersLost']), rows: [[T.now.reduce((s, r) => s + r[1], 0), T.now.reduce((s, r) => s + r[2], 0), 60, 40, 6, 1]] } }; };
  const hub = new Spread('هاب', 'H243G');
  put({ ytOn_: () => true, ytPublished_: () => ({}), ytHttp_: http, getHub_: () => hub, igOwnSet_: () => null });
  const go = (o) => { Object.assign(T, { noMin: false, prevFail: false, prev: [] }, o); seen.length = 0; [PK.YTA_SNAP, PK.YTA_AT].forEach((k) => { delete P()[k]; }); hush(() => ytaRun_(60000)); const s = ytaStatus_(), d = {}; s.diag.forEach((x) => { d[x.k] = x; }); return { s, d }; };
  /* همان شکلِ واقعی: دورهٔ پیش بیشترش تبلیغ، دورهٔ تازه بی تبلیغ، و نمایشِ طبیعی تقریباً همان. */
  const A = go({ now: [['RELATED_VIDEO', 640, 3000], ['YT_SEARCH', 90, 600], ['SUBSCRIBER', 20, 60]], prev: [['ADVERTISING', 4000, 900], ['RELATED_VIDEO', 700, 3600], ['YT_SEARCH', 80, 500], ['EXT_URL', 20, 40]] });
  ok('ت.۱ پایانِ تبلیغ «افت» خوانده نمی‌شود: طبیعی با طبیعی سنجیده می‌شود و هر دو عدد کنارِ هم‌اند', A.d.trend && !A.d.trend.bad && /فقط طبیعی و بی تبلیغ: نمایش ۸۰۰ ⇒ ۷۵۰ \(−۶٪\)، ساعتِ تماشا ۶۹ ⇒ ۶۱ \(−۱۲٪\)؛ مشترکِ تازه از همهٔ راه‌ها ۹ ⇒ ۶ \(−۳۳٪\)\./.test(A.d.trend.text), J(A.d.trend));
  ok('ت.۲ دورهٔ پیش همان ۲۸ روزِ چسبیده به همین دوره است، بی روزِ مشترک', seen.some((x) => x.from === P0 && x.to === P1 && x.dims === 'insightTrafficSourceType') && Date.parse(W0) - Date.parse(P1) === 86400000 && A.s.prev.start === P0 && A.d.trend.text.indexOf(P0 + ' تا ' + P1) !== -1, J([P0, P1, W0]));
  ok('ت.۳ این دوره تبلیغ نداشت ⇒ سطرِ تبلیغ هم نیست', !A.d.ads && A.s.src.ads === 0 && A.s.src.natV === 750 && A.s.src.natH === 61, J(A.s.src));
  const B = go({ now: [['ADVERTISING', 830, 200], ['RELATED_VIDEO', 100, 400], ['YT_SEARCH', 60, 300], ['EXT_URL', 10, 20]], prev: [['RELATED_VIDEO', 900, 4000]] });
  ok('ت.۴ سهمِ تبلیغ به نامِ خودش گفته می‌شود، با نمایش و ساعتِ طبیعی', B.d.ads && /^۸۳٪ِ این نمایش‌ها از تبلیغِ پولی بود؛ طبیعی: ۱۷۰ نمایش و ۱۲ ساعت\.$/.test(B.d.ads.text), J(B.d.ads));
  ok('ت.۵ و افتِ واقعیِ طبیعی زیرِ تبلیغ پنهان نمی‌ماند', B.d.trend.bad === true && /۹۰۰ ⇒ ۱۷۰ \(−۸۱٪\)/.test(B.d.trend.text), B.d.trend.text);
  ok('ت.۶ جست‌وجو از نمایشِ طبیعی حساب می‌شود (۶۰ از ۱۷۰)، پس تبلیغ آن را «ضعیف» نشان نمی‌دهد', B.s.src.search === 6 && !B.d.search, J([B.s.src, B.d.search]));
  const C = go({ now: [['EXT_URL', 600, 100], ['RELATED_VIDEO', 390, 100], ['YT_SEARCH', 10, 5]], prev: [['RELATED_VIDEO', 1000, 100]] });
  ok('ت.۷ لینکِ بیرونی دیگر «تبلیغِ خودت» نامیده نمی‌شود، و هشدارهای قبلی سرِ جایشان‌اند', C.d.external && !/تبلیغ/.test(C.d.external.text) && C.d.search && C.d.search.bad && C.s.src.ads === 0, J([C.d.external, C.d.search]));
  const C2 = go({ now: [['ADVERTISING', 300, 40]], prev: [['ADVERTISING', 200, 40]] });
  ok('ت.۷-ب دوره‌ای که همه‌اش تبلیغ است: دربارهٔ جست‌وجوی طبیعی حکمی داده نمی‌شود و صفر به صفر «افت» نیست', !C2.d.search && C2.d.ads && /طبیعی: ۰ نمایش/.test(C2.d.ads.text) && C2.d.trend && !C2.d.trend.bad, J([C2.d.ads, C2.d.trend, C2.d.search]));
  const D = go({ now: [['RELATED_VIDEO', 500, 100]], prevFail: true });
  ok('ت.۸ دورهٔ پیش خوانده نشد ⇒ مقایسه‌ای ساخته نمی‌شود، علتش می‌ماند و بقیهٔ آمار سرِ جاست', !D.d.trend && /پنجرهٔ پیش/.test(D.s.prevWhy) && D.s.src.natV === 500 && D.d.pace, J([D.s.prevWhy, D.s.prev]));
  const E0 = go({ now: [['ADVERTISING', 50, 0], ['RELATED_VIDEO', 50, 0]], prev: [['RELATED_VIDEO', 40, 0]], noMin: true });
  ok('ت.۹ دقیقه در پاسخ نبود ⇒ «صفر ساعت» چاپ نمی‌شود', E0.s.src.natH === null && !/ساعت/.test(E0.d.ads.text + E0.d.trend.text) && /۴۰ ⇒ ۵۰ \(\+۲۵٪\)/.test(E0.d.trend.text), J([E0.d.ads, E0.d.trend]));
  const OLD15 = ['تاریخ', 'از', 'تا', 'نمایش', 'ساعتِ تماشا', 'میانگینِ دیدن (ثانیه)', 'درصدِ دیده‌شده', 'مشترکِ تازه', 'مشترکِ رفته', 'جست‌وجو٪', 'پیشنهادِ یوتیوب٪', 'بیرونی٪', 'کلیک روی کاور٪', 'ماندن تا ثانیهٔ ۳۰٪', 'تشخیص'];
  const sh = hub.getSheetByName(CFG.YTA_TAB), hd = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], v = sh.getRange(2, 1, sh.getLastRow() - 1, hd.length).getValues();
  ok('ت.۱۰ تب: سه ستونِ تازه در ته‌اند (ستون‌های قبلی جابه‌جا نشدند) و عددها در خانهٔ خودشان', J(hd.slice(0, 15)) === J(OLD15) && J(hd.slice(15)) === J(['تبلیغ٪', 'نمایشِ طبیعی', 'ساعتِ طبیعی']) && J(v[1].slice(15)) === J([83, 170, 12]) && v[1][3] === 1000 && /۸۳٪/.test(v[1][14]), J([hd.slice(14), v[1].slice(15)]));
  [PK.YTA_SNAP, PK.YTA_AT, PK.YTA_AVP].forEach((k) => { delete P()[k]; }); back();
}
{ /* «از آغاز» زیرِ مرزِ واقعیِ یوتیوب: شمارِ ویدئو × شمارِ روز ≤ ۵۰٬۰۰۰ */
  const H = (n) => n.map((x) => ({ name: x })), V = {}, big = []; let lim = 50000, qs = [];
  for (let i = 1; i <= 230; i++) V['special:' + i] = { videoId: 'SPC' + (1000 + i), title: 'د' + i, at: (i === 1 ? '2026-02-10' : '2026-06-01') + ' 05:00' };
  const nd = (d) => Math.ceil((Date.now() - Date.parse(d + 'T00:00:00Z')) / 86400000);
  const http = (url) => { const g = (k) => decodeURIComponent((new RegExp('[?&]' + k + '=([^&]*)').exec(url) || [])[1] || ''), from = g('startDate'), dims = g('dimensions'), ids = g('filters').replace('video==', '').split(',').filter(Boolean);
    if (dims === 'video') return { code: 200, json: { columnHeaders: H(['video', 'views', 'averageViewDuration', 'averageViewPercentage']), rows: Array.from({ length: 200 }, (_, i) => ['SPC' + (1001 + i), 5, 60, 40]) } };
    if (dims) return { code: 200, json: { columnHeaders: H(['x', 'views']), rows: [] } };
    if (!/averageViewPercentage/.test(g('metrics')) || /estimatedMinutes|subscribers/.test(g('metrics'))) return { code: 200, json: { columnHeaders: H(['views']), rows: [[500]] } };
    if (ids.length) { qs.push([ids.length, from]); if (ids.length * nd(from) > lim) { big.push(ids.length * nd(from)); return { code: 400, json: { error: { message: 'video days limit' } } }; } }
    return { code: 200, json: { columnHeaders: H(['views', 'averageViewPercentage']), rows: [ids.length ? [ids.length * 10, 50] : [9000, 40]] } }; };
  put({ ytOn_: () => true, ytPublished_: () => V, ytHttp_: http, getHub_: () => new Spread('هاب', 'H243T'), igOwnSet_: () => ({ shorts: { SH1: 1, SH2: 1 } }), igState_: () => ({}) });
  P()[PK.YT_EXT] = J({ items: Array.from({ length: 30 }, (_, i) => ({ id: 'EXT' + (100 + i) })) });
  hush(() => ytaRun_(60000)); let s = ytaSnap_();
  ok('ت.۱۱ هیچ پرسشی از مرزِ یوتیوب نمی‌گذرد و هر سه گروه کامل شمرده می‌شوند', big.length === 0 && !s.showsTop && s.shows.special.n === 230 && s.shows.special.views === 2300 && s.shows.shorts.views === 20 && s.shows.ext.views === 300, J([big, s.shows, s.showsWhy]));
  ok('ت.۱۲ ویدئوهای موتور از روزِ نخستین انتشارش پرسیده می‌شوند (صدتاصدتا)، بیرونی‌ها از ۲۰۱۵ در دسته‌های کوچک', qs.filter((x) => x[1] === '2026-02-10').map((x) => x[0]).sort((a, b) => b - a).join() === '100,100,30,2' && qs.filter((x) => x[1] === '2015-01-01').length === Math.ceil(30 / Math.floor(50000 / (nd('2015-01-01') + 1))), J(qs));
  lim = 100; qs = []; hush(() => ytaRun_(60000)); s = ytaSnap_(); const tx = s.diag.filter((x) => x.k === 'shows')[0].text;
  ok('ت.۱۳ و اگر باز رد شد، خط علتش را می‌گوید — نه فقط «۲۰۰ ویدئوی پربیننده»', s.showsTop === 200 && /فقط در ۲۰۰ ویدئوی پربیننده — HTTP 400: video days limit/.test(tx), tx);
  [PK.YTA_SNAP, PK.YTA_AT, PK.YTA_AVP, PK.YT_EXT].forEach((k) => { delete P()[k]; }); back();
}

console.log('=== ث) بیو: پیامِ هفتگی شاهد دارد، و بیوی گذاشته‌شده دیده می‌شود ===');
{
  const log = []; let tg = true;
  put({ tgSend_: () => { if (tg === 'x') throw new Error('شبکه'); return tg; }, logLine_: (t) => { log.push(String(t)); } });
  delete P()[PK.BIO_TG_AT]; delete P()[PK.IG_BIO];
  ok('ث.۱ پیش از هر چیز: «هنوز نرفته»، نه سکوت', bioStatus_().line === '📝 بیوها: پیشنهادِ هفتگی هنوز نرفته.' && bioStatus_().tgAt === '', bioStatus_().line);
  tg = false; const n = bioSuggest_(false); tg = 'x'; const x = bioSuggest_(false);
  ok('ث.۲ نرسید ⇒ علت در سیاهه و مهلتِ هفتگی مصرف نمی‌شود', !n.sent && !x.sent && log.length === 2 && /نرسید: تلگرام نپذیرفت/.test(log[0]) && /نرسید: شبکه/.test(log[1]) && !P()[PK.BIO_TG_AT], J(log));
  tg = true; const y = bioSuggest_(false), z = bioSuggest_(false);
  ok('ث.۳ رسید ⇒ یک سطر در سیاهه و زمانش در وضعیت؛ همان هفته دوباره نه', y.sent && !z.sent && log.length === 3 && /به تلگرام رفت/.test(log[2]) && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(bioStatus_().tgAt) && bioStatus_().line.indexOf(bioStatus_().tgAt) !== -1, J([log, bioStatus_().tgAt]));
  P()[PK.IG_TOKEN] = 'EAAtesttoken123'; P()[PK.IG_ACCT] = J({ ig: '1784', user: 'x.y', page: 'PG1' });
  let bio = { code: 200, json: { biography: '', website: '' } }; const asked = [];
  global.__STUB = (url) => { if (/\/1784\?fields=biography/.test(url)) { asked.push(url); return bio; } if (/\/1784\?fields=followers_count/.test(url)) return { code: 200, json: { followers_count: 12, media_count: 2 } }; if (/\/1784\/media\?/.test(url)) return { code: 200, json: { data: [] } }; return { code: 404, json: {} }; };
  const st = {}, tick = () => { if (st.ins) st.ins.ms = 0; return hush(() => igInsights_(st, Date.now() + 600000)); };
  let ins = tick(), B = bioStatus_();
  ok('ث.۴ بیوی خالی: گفته می‌شود خالی است و پیوندی نیست', asked.length === 1 && B.at && B.bio === '' && B.link === false && /بیوی امروزِ اینستاگرام: خالی · پیوندِ پروفایل: خالی \(پیوندِ کانالِ یوتیوب نیست\)/.test(B.line), B.line);
  bio = { code: 200, json: { biography: 'ردِ پای حقیقت\nدرس‌به‌درس', website: 'https://youtube.com/@x_y' } }; tick(); B = bioStatus_();
  ok('ث.۵ گذاشته شد ⇒ خودش دیده می‌شود، بی پرسیدن از شما', B.bio === 'ردِ پای حقیقت\nدرس‌به‌درس' && B.link === true && /«ردِ پای حقیقت درس‌به‌درس» · پیوندِ پروفایل: https:\/\/youtube\.com\/@x_y\.$/.test(B.line), B.line);
  bio = { code: 200, json: { biography: 'ردِ پای حقیقت', website: 'https://example.com/me' } }; tick(); B = bioStatus_();
  ok('ث.۵-ب پیوندی که مالِ یوتیوب نیست، «گذاشته شد» خوانده نمی‌شود', B.link === false && /پیوندِ پروفایل: https:\/\/example\.com\/me \(پیوندِ کانالِ یوتیوب نیست\)/.test(B.line), B.line);
  bio = { code: 400, json: { error: { message: '(#10) no permission' } } }; ins = tick(); B = bioStatus_();
  ok('ث.۶ اگر اجازهٔ این دو فیلد نبود: علتش گفته می‌شود و شمارِ دنبال‌کننده و بقیهٔ آمار با آن نمی‌افتد', ins && ins.followers === 12 && /خوانده نشد \(\(#10\) no permission\)/.test(B.line) && !/خالی/.test(B.line), J([ins && ins.followers, B.line]));
  const S = hush(igStatus_);
  ok('ث.۷ در `_STATUS.instagram.bio` هست، همان کلیدهایی که دفترِ درخواست‌ها می‌گوید', S.bio && ['tgAt', 'bio', 'site', 'link'].every((k) => k in S.bio) && /نوشتنِ بیو/.test(S.line), J(S.bio));
  ok('ث.۸ و سطرش هر روز در ایمیلِ سلامت می‌آید', /bioSuggest_\(false\); notes\.push\(bioStatus_\(\)\.line\);/.test(fs.readFileSync('src/08_Health.gs', 'utf8')));
  [PK.IG_TOKEN, PK.IG_ACCT, PK.IG_BIO, PK.BIO_TG_AT].forEach((k) => { delete P()[k]; }); global.__STUB = null; back();
}

console.log('=== ج) ویدئوی بیرونی در پلی‌لیستِ موتور ===');
{
  const items = ['S1', 'S2', 'M1', 'M2'].map((v, i) => ({ id: 'IT' + v, videoId: v, position: i })), moves = [], dels = [];
  put({ ytQuotaTake_: () => true, ytPlMap_: () => ({ variety: { id: 'PLV', title: 'از همه جا' }, 'series:x': { id: 'PLX', title: 'درس' } }), ytPlItems_: (id) => (id === 'PLV' ? items : [{ id: 'ITS1', videoId: 'S1', position: 0 }]),
    ytVidEps_: () => ({ S1: 1, S2: 2 }), ytPlMissingOf_: () => ({}), ytSvc_: () => ({ PlaylistItems: { update: (b) => { moves.push(b.id); }, remove: (id) => { dels.push(id); }, insert: () => ({}) }, Playlists: {} }), ytOn_: () => true });
  delete P()[PK.YT_PLORD];
  const o = hush(() => ytPlOrderFix_(60000, new Spread('هاب', 'H243P')));
  const by = {}; (ytPlOrderState_().pls || []).forEach((x) => { by[x.key] = x; });
  ok('ج.۱ دو ویدئویی که مالِ موتور نیستند با شناسه ثبت می‌شوند؛ پلی‌لیستِ پاک هیچ', o.checked === 2 && J(by.variety.foreign) === J(['M1', 'M2']) && by.variety.foreignN === 2 && !('foreign' in by['series:x']), J(ytPlOrderState_().pls));
  ok('ج.۲ و فقط گفته می‌شوند: نه جابه‌جا، نه برداشته', moves.length === 0 && dels.length === 0);
  const ys = hush(ytStatus_), pl = {}; (ys.playlistList || []).forEach((x) => { pl[x.key] = x; });
  ok('ج.۳ در `_STATUS.youtube.playlistList` همان کلیدی که دفتر می‌گوید', pl.variety && pl.variety.foreignN === 2 && J(pl.variety.foreign) === J(['M1', 'M2']) && pl['series:x'].foreignN === 0, J(ys.playlistList));
  delete P()[PK.YT_PLORD]; back();
}

console.log('=== چ) متنِ عمومی روزها را از تقویم می‌گوید، نه از عادتِ قدیم ===');
{
  const hub = new Spread('هاب', 'H243C'), sh = calTab_(hub), cal = (on, d) => sh.getRange(2, 1, 2, 5).setValues([['special', 'درس‌نامه', on, d, ''], ['variety', 'از همه جا', on, d, '']]);
  const rows = [['بله', 'چهارشنبه، شنبه', 'شنبه‌ها و چهارشنبه‌ها'], ['بله', 'دوشنبه، شنبه، چهارشنبه', 'شنبه‌ها، دوشنبه‌ها و چهارشنبه‌ها'], ['بله', 'جمعه', 'جمعه‌ها'],
    ['بله', 'همه', 'هر روز'], ['بله', '', 'هر روز'], ['بله', FA_WEEKDAYS.join('، '), 'هر روز'], ['خیر', 'همه', ''], ['بله', 'فلان', '']];
  const got = rows.map((r) => { cal(r[0], r[1]); return calDaysFa_(hub, 'variety'); });
  ok('چ.۱ روزها از شنبه، به زبانِ بیننده؛ خاموش یا ناخوانا ⇒ هیچ', J(got) === J(rows.map((r) => r[2])), J(got));
  ok('چ.۱-ب ردیفی که نیست هم هیچ، و ساخته نمی‌شود', calDaysFa_(hub, 'other') === '' && sh.getLastRow() === 3);
  const line = (d) => ytPlDescVariety_({}, '', d).text.split('\n').slice(1, 4);
  ok('چ.۲ تقویمِ دو روز در هفته ⇒ نه «هر روز یک قسمت» و نه «برنامهٔ روزانه»', J(line('شنبه‌ها و چهارشنبه‌ها')) === J(['برنامهٔ آرشیو', '', 'قسمتِ تازه: شنبه‌ها و چهارشنبه‌ها؛ همهٔ قسمت‌ها به ترتیبِ انتشار.']), J(line('شنبه‌ها و چهارشنبه‌ها')));
  ok('چ.۲-ب تقویمِ هرروزه ⇒ همان متنِ پیشین، با شعارِ کامل', J(line('هر روز')) === J([CFG.SHOW_TAGLINE, '', 'هر روز یک قسمت؛ همهٔ قسمت‌ها به ترتیبِ انتشار.']), J(line('هر روز')));
  ok('چ.۲-پ نامعلوم ⇒ دربارهٔ روزها چیزی گفته نمی‌شود', J(line('')) === J(['برنامهٔ آرشیو', '', 'همهٔ قسمت‌ها به ترتیبِ انتشار.']), J(line('')));

  const upd = [], map = { 'show:variety': { id: 'PLV', title: 'از همه جا' } }; let live = '';
  put({ ytOn_: () => true, getHub_: () => hub, ytPublished_: () => ({ 'variety:123': { videoId: 'V123', privacy: 'public', title: 'قسمتِ نمونه' } }), ytPlMap_: () => map, ytPlMapSave_: () => {}, readSeriesReg_: () => ({ rows: [] }),
    ytShowOff_: () => false, ytPlLive_: () => ({ title: 'از همه جا', desc: live }), ytQuotaTake_: () => true, ytSvc_: () => ({ Playlists: { update: (b) => { upd.push(b); live = b.snippet.description; } } }), logLine_: () => {} });
  const key = ytPlKey_(ENRICH_SHOW_VARIETY, '', ''); if (key !== 'show:variety') { map[key] = map['show:variety']; delete map['show:variety']; }
  cal('بله', 'همه'); hush(() => ytPlDescSync_(60000)); hush(() => ytPlDescSync_(60000));
  cal('بله', 'چهارشنبه، شنبه'); const o = hush(() => ytPlDescSync_(60000)), T = upd.map((x) => x.snippet.description.split('\n')[3]);
  ok('چ.۳ تقویم که عوض شد، همان شب توضیحِ پلی‌لیست هم عوض می‌شود؛ بی تغییر هیچ نوشتنی نیست', upd.length === 2 && o.updated === 1 && /^هر روز یک قسمت/.test(T[0]) && /^قسمتِ تازه: شنبه‌ها و چهارشنبه‌ها؛/.test(T[1]) && /قسمتِ ۱۲۳ — /.test(live), J([o, T]));
  back();

  const reads = []; const kV = global.calRowVals_; put({ tgSend_: () => true, logLine_: () => {}, getHub_: () => hub, calRowVals_: (h, k) => { reads.push(k); return kV(h, k); } }); delete P()[PK.BIO_TG_AT];
  const tmpl = String(CFG.BIO_IG).replace(/\\n/g, '\n'), w = bioSuggest_(false), z = bioSuggest_(false), nR = reads.length;
  ok('چ.۴ پیشنهادِ بیو با تقویمِ دو روز در هفته «هر روز یک ریل» نمی‌گوید؛ بقیهٔ متنِ خودش دست نمی‌خورد', w.sent && w.ig === tmpl.replace('هر روز یک ریل', 'هر هفته ریل تازه') && w.ig !== tmpl && w.text.indexOf(w.ig) !== -1 && !/هر روز/.test(w.fb) && w.ig.length <= 150, J([w.ig, w.fb]));
  ok('چ.۴-ب و تقویم فقط روزی خوانده می‌شود که پیام می‌رود', !z.sent && nR === 1 && reads[0] === 'special', J(reads));
  cal('بله', 'همه'); const e = bioSuggest_(true); put({ getHub_: () => new Spread('هاب', 'H243E') }); const n = bioSuggest_(true);
  ok('چ.۴-پ تقویمِ هرروزه یا ناخوانا ⇒ عینِ متنِ خودش', e.ig === tmpl && n.ig === tmpl && /هر روز یک ریل از درس‌نامه/.test(e.fb), J([e.ig, n.ig]));
  delete P()[PK.BIO_TG_AT]; back();
}

console.log('=== ح) هر نوشتن روی یوتیوب، آنچه نفرستیم را پاک می‌کند ===');
{
  /* بدَلی با همان معنایِ مستند: `snippet`ِ نفرستاده در پلی‌لیست پاک، `status`ِ نفرستاده سرِ جایش؛ در کانال هر خانهٔ نفرستاده پاک و زبان «en». */
  const S = { pl: {}, ch: null, w: [], dark: false }, cp = (x) => JSON.parse(J(x));
  const putPl = (b, part) => { const p = S.pl[b.id], sn = b.snippet || {}, st = (/status/.test(part) && b.status) || {}; S.w.push(b.id); Object.assign(p, { title: sn.title, description: sn.description || '', defaultLanguage: sn.defaultLanguage || '' });
    if (st.privacyStatus) p.privacyStatus = st.privacyStatus; if (st.podcastStatus) p.podcastStatus = st.podcastStatus; return b; };
  const svc = { Playlists: { update: putPl, list: (part, o) => { const p = S.pl[o.id]; if (S.dark || !p) return { items: [] }; const it = { id: o.id };
      if (/snippet/.test(part)) it.snippet = { title: p.title, description: p.description, defaultLanguage: p.defaultLanguage }; if (/status/.test(part)) it.status = { privacyStatus: p.privacyStatus, podcastStatus: p.podcastStatus }; return { items: [it] }; } },
    Channels: { list: () => ({ items: [cp(S.ch)] }), update: (b) => { const c = b.brandingSettings.channel, o = S.ch.brandingSettings.channel; S.w.push(Object.keys(c).join('+'));
      ['country', 'description', 'keywords', 'trackingAnalyticsAccountId', 'unsubscribedTrailer'].forEach((k) => { if (c[k] === undefined) delete o[k]; else o[k] = c[k]; }); o.defaultLanguage = c.defaultLanguage || 'en'; return b; } } };
  const hub = new Spread('هاب', 'H243K'), log = []; let map = {};
  put({ ytOn_: () => true, ytSvc_: () => svc, getHub_: () => hub, ytQuotaTake_: () => true, ytPlMap_: () => map, ytPlMapSave_: (m) => { map = m; }, logLine_: (t) => { log.push(String(t)); }, ytShowOff_: () => false, readSeriesReg_: () => ({ rows: [] }),
    ytPublished_: () => ({ 'variety:123': { videoId: 'V123', privacy: 'public', title: 'قسمتِ نمونه' } }), ytHttp_: (url, how, body) => { putPl(JSON.parse(body), decodeURIComponent(/part=([^&]*)/.exec(url)[1])); return { code: 200, json: {} }; },
    ytWatermarkSet_: () => { S.wm = (S.wm || 0) + 1; return 'نشست'; }, ytSectionsSync_: () => ({ added: 0, have: 3, why: '' }), ytMarkRefresh_: () => false });

  const fp = ytDescFp_('متنِ موتور');
  ok('ح.۱ متنِ خالی دست‌نوشتهٔ کسی نیست، با اثرِ انگشت و بی آن؛ متنِ واقعیِ شما هنوز هست', !ytPlHuman_({ descFp: fp }, '') && !ytPlHuman_({ descFp: fp }, ' \n ') && !ytPlHuman_({}, '') && ytPlHuman_({ descFp: fp }, 'معرفیِ خودم') && !ytPlHuman_({ descFp: fp }, 'متنِ موتور'));
  const key = ytPlKey_(ENRICH_SHOW_VARIETY, '', ''); map = { [key]: { id: 'PLV', title: 'از همه جا', descSig: 'دیروز', descFp: fp, descHuman: '2026-12-26 02:38' } };
  S.pl.PLV = { title: 'نامِ Studio', description: '', privacyStatus: 'public', podcastStatus: 'enabled' };
  const lock0 = ytPlLockLine_(), a = hush(() => ytPlDescSync_(60000)), txt = S.pl.PLV.description, b = hush(() => ytPlDescSync_(60000));
  ok('ح.۲ پلی‌لیستی که توضیحش خالی شده همان شب پر می‌شود، نامِ Studio می‌ماند، و شبِ بعد کاری نیست', a.updated === 1 && !a.kept && /تا امروز: ۱ قسمت/.test(txt) && S.pl.PLV.title === 'نامِ Studio' && b.updated === 0 && !b.kept && S.w.length === 1, J([a, b, S.w]));
  ok('ح.۲-ب و سطرِ «قفلِ پلی‌لیست» دیگر آن را دست‌نوشته نمی‌شمارد', /۱ از ۱/.test(lock0) && /۰ از ۱/.test(ytPlLockLine_()), ytPlLockLine_());
  S.pl.PLV.description = 'معرفیِ خودم'; map[key].descSig = 'x'; const c = hush(() => ytPlDescSync_(60000));
  ok('ح.۲-پ متنی که خودتان نوشته‌اید همچنان دست نمی‌خورد', c.kept === 1 && c.updated === 0 && S.pl.PLV.description === 'معرفیِ خودم' && /۱ از ۱/.test(ytPlLockLine_()), J(c));

  S.w = []; S.pl.PLH = { title: 'Hospers — درس‌نامه', description: 'معرفیِ مجموعه\nفهرستِ درس‌ها:', defaultLanguage: 'fa', privacyStatus: 'unlisted', podcastStatus: 'disabled' };
  const p1 = ytPlPodcast_('PLH', 'نامِ تخته'), H = cp(S.pl.PLH);
  ok('ح.۳ پادکست‌کردن توضیح، نام، زبان و وضعِ عمومی/خصوصیِ پلی‌لیست را نگه می‌دارد', p1 === 'نشست' && J(H) === J({ title: 'Hospers — درس‌نامه', description: 'معرفیِ مجموعه\nفهرستِ درس‌ها:', defaultLanguage: 'fa', privacyStatus: 'unlisted', podcastStatus: 'enabled' }), J([p1, H]));
  S.pl.PLN = { title: 'n', description: 'd', privacyStatus: 'public', podcastStatus: 'disabled' }; map.kN = { id: 'PLN', title: 'n', cover: 'x', coverVer: Number(CFG.YT_PL_COVER_VER) || 2 }; S.dark = true; S.w = [];
  hush(() => ytPlDress_('PLN', 'n', 'n', '', '', false, { covers: 0, coverFails: [], podcasts: 0 }, 'kN')); const N = cp(map.kN); S.dark = false;
  ok('ح.۴ متنِ زنده خوانده نشد ⇒ هیچ چیزی فرستاده نمی‌شود، علتش می‌ماند و از سقفِ تلاش کم نمی‌کند', S.w.length === 0 && /متنِ زندهٔ پلی‌لیست خوانده نشد/.test(N.podWhy) && !N.podTries && !N.podcast, J([S.w, N]));
  hush(() => ytPlDress_('PLN', 'n', 'n', '', '', false, { covers: 0, coverFails: [], podcasts: 0 }, 'kN'));
  ok('ح.۴-ب و دورِ بعد خودش انجام می‌شود', S.pl.PLN.podcastStatus === 'enabled' && S.pl.PLN.description === 'd' && !!map.kN.podcast && !map.kN.podWhy, J(map.kN));
  map.kR = { id: 'PLR', title: 'نامِ پیشین' }; S.pl.PLR = { title: 'نامِ پیشین', description: 'متنِ من', defaultLanguage: 'fa', privacyStatus: 'private', podcastStatus: 'enabled' };
  hush(() => ytPlEnsure_('kR', 'نامِ تازه', 'x')); ok('ح.۵ تغییرِ نام، پلی‌لیستِ خصوصی را عمومی نمی‌کند و پادکستی را که در Studio روشن شده خاموش نمی‌کند', J(S.pl.PLR) === J({ title: 'نامِ تازه', description: 'متنِ من', defaultLanguage: 'fa', privacyStatus: 'private', podcastStatus: 'enabled' }), J(S.pl.PLR));

  const chan = (o) => { S.ch = { id: 'UC1', snippet: { title: 'رد پا' }, brandingSettings: { image: { bannerExternalUrl: 'https://b' }, channel: Object.assign({}, o) } }; S.w = []; ['YT_CHANNEL_SIG', 'YT_CHANNEL_AT', PK.YT_CHAN_MINE].forEach((k) => { delete P()[k]; }); };
  const C = () => S.ch.brandingSettings.channel, ME = 'علم و تفکر در ۶۰ ثانیه.\nنوشتهٔ خودم';
  chan({ description: ME, keywords: 'k1 k2', country: 'IR', defaultLanguage: 'fa', trackingAnalyticsAccountId: 'UA-1' });
  const t1 = ytTrailerSet_(cp(S.ch), hub);
  ok('ح.۶ گذاشتنِ تریلر «دربارهٔ کانال»، کلیدواژه، کشور و زبان را نگه می‌دارد', /^گذاشته شد/.test(t1) && J(C()) === J({ description: ME, keywords: 'k1 k2', country: 'IR', defaultLanguage: 'fa', trackingAnalyticsAccountId: 'UA-1', unsubscribedTrailer: 'V123' }), J([t1, C()]));
  chan({ country: 'IR' }); const seen = [];
  for (let i = 0; i < 6; i++) { hush(() => ytChannelSync_(false)); seen.push([S.w.length, !!C().description, !!C().keywords, !!C().unsubscribedTrailer, C().country, C().defaultLanguage]); }
  ok('ح.۷ توضیحِ موتور و تریلر دیگر یکدیگر را پاک نمی‌کنند: یک بار هر کدام، بعد شش دور هیچ نوشتنی', seen.every((x) => J(x) === J([2, true, true, true, 'IR', 'fa'])) && C().description === ytScrub_(ytChannelDesc_()).slice(0, 990), J(seen));
  chan({ description: ME, unsubscribedTrailer: 'VMY', defaultLanguage: 'en' }); log.length = 0;
  const r1 = hush(() => ytChannelSync_(false)), n1 = S.w.length, r2 = hush(() => ytChannelSync_(true)), sh = hub.getSheetByName(CFG.YTC_TAB), rowsC = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().slice(-(r2.rows.length * 2));
  ok('ح.۸ کلیدواژهٔ خالی کنارِ متنِ خودتان پر می‌شود و متنتان عیناً می‌ماند؛ پر که شد دیگر نوشته نمی‌شود', n1 === 1 && S.w.length === 1 && C().description === ME && C().unsubscribedTrailer === 'VMY' && C().keywords === ytChannelKeywords_() && r1.kept && r2.kept && r1.did.indexOf('کلیدواژه') !== -1 && r2.did.length === 0, J([S.w, r1.did, r2.did, C()]));
  ok('ح.۸-ب تبِ شناسنامه همین را می‌گوید: متنِ شما دست نخورد، کلیدواژه پر شد، و زبان', rowsC.some((x) => x[1] === 'توضیحِ کانال' && /دست نخورد/.test(x[4]) && /زبان: fa/.test(x[5])) && rowsC.some((x) => x[1] === 'کلیدواژه‌ها' && x[3] === 'پر' && x[4] === 'پر شد'), J(rowsC.filter((x) => /توضیح|کلید/.test(x[1]))));
  const kWm = CFG.YT_WATERMARK, wm = rowsC.filter((x) => x[1] === 'واترمارکِ ویدئو').pop(); chan({ description: ME, keywords: 'k', unsubscribedTrailer: 'V' }); const off = S.wm || 0; CFG.YT_WATERMARK = true; hush(() => ytChannelSync_(true)); CFG.YT_WATERMARK = kWm;
  ok('ح.۱۰ واترمارکِ ثابتِ یوتیوب خاموش است و تب علتش را می‌گوید، نه یک «نشد»ِ بی‌صدا؛ با روشن‌شدنِ تنظیم خودش می‌رود', kWm === false && off === 0 && S.wm === 1 && wm[4] === 'خاموش' && /داخلِ خودِ تصویرِ ویدئوهاست/.test(wm[5]), J([off, S.wm, wm]));
  const y27 = fs.readFileSync('src/27_YouTube.gs', 'utf8'), doors = []; y27.replace(/Channels\.update\(/g, (m, i) => { doors.push((y27.slice(0, i).match(/\nfunction \w+\(/g) || []).pop().replace(/\nfunction |\(/g, '')); return m; });
  ok('ح.۹ تنها درِ نوشتن روی شناسنامهٔ کانال همین یکی است (بنر با تنظیمِ خودش خاموش است)', J(doors) === J(['ytBannerSet_', 'ytChanWrite_']) && CFG.YT_BANNER_AUTO !== true, J(doors));
  ['YT_CHANNEL_SIG', 'YT_CHANNEL_AT', PK.YT_CHAN_MINE, PK.YT_SUMMARY].forEach((k) => { delete P()[k]; }); back();
}

summary('۲۴.۳');
