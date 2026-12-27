/* ══ آزمونِ ۲۳.۸ — سه شمارشی که هر روز چاپ می‌شد و هیچ‌کدام راست نبود ══
 * ۲۶ دسامبر، از دادهٔ واقعی: ۱۴۴ شورتزِ موتور روی کانال بود و دفتر ۴ پیوند داشت، پس شورتزهای خودمان «بیرون از موتور» و «پیش از موتور» شمرده
 * می‌شدند؛ یادداشت‌های ساعتیِ هماهنگ‌کننده در سیزده روز ۲۴۳ یافتهٔ واقعی را از تبِ گزارش‌ها بیرون راندند؛ و الگوی ساعت و قالبِ ریلزها از روزِ اول
 * «۰ از ۰» بود. همهٔ داده‌های این‌جا ساختگی است، به همان شکل. روی ۲۳.۷ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { Spread } = require('./lib/mock.js');
const { ok, summary, quiet } = L;
const fs = require('fs');
const J = JSON.stringify;
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };
const was = {}, put = (o) => { Object.keys(o).forEach((k) => { if (!(k in was)) was[k] = global[k]; global[k] = o[k]; }); };
const back = () => { Object.keys(was).forEach((k) => { global[k] = was[k]; delete was[k]; }); };
const day = (n) => Utilities.formatDate(new Date(Date.now() + (n || 0) * 86400000), CFG.TIMEZONE, 'yyyy-MM-dd');
const LINK = (id) => 'https://www.youtube.com/shorts/' + id, INQ = 'در صفِ شورتز';
const HEAD = ['زمان', 'قسمت', 'مجموعه', 'درس', 'قلاب', 'ریلز', 'استوری', 'یوتیوب', 'تصویرها', 'ثانیه', 'شورتزِ یوتیوب', 'ایده'];
const REEL = (code) => 'https://www.instagram.com/reel/' + code + '/';

/** دفتری تازه با ردیف‌های داده‌شده: [قسمت، برچسبِ درس، کدِ ریلز، خانهٔ شورتز]. */
const ledger = (rows) => {
  const b = new Spread('دفترِ آزمون', 'IGB' + Math.random()), sh = b.insertSheet(CFG.IG_TAB || 'انتشار در اینستاگرام');
  sh.appendRow(HEAD);
  rows.forEach((r) => sh.appendRow(['2026-08-01 10:00', r[0], 'مجموعهٔ آزمون', r[1], 'قلاب', r[2] ? REEL(r[2]) : '', '', '', '', 40, r[3], '']));
  put({ igBook_: () => b });
  return { sh, K: () => sh.getRange(2, 11, rows.length, 1).getValues().map((x) => String(x[0])) };
};
/** پوشهٔ یک قسمت با پروندهٔ ریلزش. */
const reel = (ep, part, code, more) => {
  const id = 'EPF238-' + ep, ef = global.__FOLDERS[id] || DriveApp.__register(id, 'قسمت ' + ep), fo = igFolder_(ef, part);
  igPlanWrite_(fo, Object.assign({ v: 4, key: 'ig:special:' + ep + (part > 1 ? '.' + part : ''), ep, part, parts: 2, lesson: ep, series: 'مجموعهٔ آزمون', phase: 'done',
    reelId: 'R' + code, permalink: REEL(code), short: 'https://x.test/' + code + '-short.mp4', shortQueued: '2026-08-01 10:00',
    plan: { hook: 'قلاب', coverTitle: 'چرا برف سفید است؟', tags: [], caption: 'متن.' } }, more || {}));
  return { fo, file: fo.getFilesByName('_ig.json').next(), q: { key: 'ig:special:' + ep + (part > 1 ? '.' + part : ''), ep, part, folderId: id }, plan: () => igPlanRead_(fo) };
};
let ups = 0, code = 200, gets = 0;
const log = [];
const youtube = () => put({ ytSvc_: () => ({ Videos: { insert: () => ({ id: 'YTB' + (++ups) + '_test' }), update: () => ({}) } }), ytPlFor_: () => null, ytQuotaTake_: () => true, igShortQuotaOk_: () => true,
  destGate_: () => ({ ok: true }), ytLeaks_: () => [], tgSend_: () => true, tgCaptionLog_: () => true, logLine_: (t) => { log.push(String(t)); },
  __STUB: () => { gets++; return code === 200 ? { code: 200, bytes: [0, 0, 0, 24, 102, 116, 121, 112], mime: 'video/mp4' } : { code, json: {} }; } });
const reset = () => { delete global.__PROPS[PK.YT_QUOTA]; delete global.__PROPS[PK.IG_SHORTQ]; log.length = 0; ups = 0; gets = 0; code = 200; };
const run = (st) => igShortQueueRun_(st, Date.now() + 600000);
/** نوشتنِ پروندهٔ ریلز `n` بار خطا می‌خورد؛ مثلِ درایوِ واقعی، پرونده همان لحظه خالی شده است. */
const breakWrites = (file, n) => { const real = file.setContent.bind(file); let k = 0;
  file.setContent = (t) => { if (k++ < n) { real(''); throw new Error('Service error: Drive'); } return real(t); }; return () => k; };

console.log('=== الف) شورتزی که از صف رفت، در پرونده و دفتر هم هست ===');
youtube();
{ reset();
  const A = reel(11, 1, 'AAA11'), B = reel(12, 2, 'BBB12'), led = ledger([[11, 'درسِ ۱۱، بخشِ ۱ از ۲', 'AAA11', INQ], [11, 'درسِ ۱۱، بخشِ ۲ از ۲', 'AAX11', INQ], [12, 'درسِ ۱۲، بخشِ ۲ از ۲', 'BBB12', INQ]]);
  const st = { shortQ: [A.q, B.q] }, n = hush(() => run(st));
  ok('الف.۱ هر دو شورتز رفت: شناسه در پروندهٔ همان ریلز، پیوند در خانهٔ همان ردیف (نه بخشِ دیگرِ همان درس)، و صف خالی',
     n === 2 && ups === 2 && !st.shortQ.length && A.plan().shortId === 'YTB1_test' && A.plan().shortQueued === '' && B.plan().shortUrl === LINK('YTB2_test') &&
     J(led.K()) === J([LINK('YTB1_test'), INQ, LINK('YTB2_test')]), J([n, ups, led.K()])); }
{ reset();
  const A = reel(13, 1, 'AAA13'), led = ledger([[13, 'درسِ ۱۳، بخشِ ۱ از ۲', 'AAA13', INQ]]), tries = breakWrites(A.file, 2), st = { shortQ: [A.q] };
  hush(() => run(st));
  ok('الف.۲ نوشتنِ پرونده دو بار خطا خورد و همان‌جا دوباره شد: پرونده پر است، نه صفر بایت',
     tries() === 3 && (A.plan() || {}).shortId === 'YTB1_test' && !st.shortQ.length && led.K()[0] === LINK('YTB1_test'), J([tries(), A.file.getBlob().getDataAsString().length])); }
{ reset();
  const A = reel(14, 1, 'AAA14'), led = ledger([[14, 'درسِ ۱۴، بخشِ ۱ از ۲', 'AAA14', INQ]]), st = { shortQ: [A.q] };
  const real = igPlanWrite_; put({ igPlanWrite_: () => { throw new Error('Service error: Drive'); } });
  hush(() => run(st));
  const held = J(st.shortQ[0] || {}), cell = led.K()[0];
  global.igPlanWrite_ = real;
  const why = st.shortWhy; hush(() => run(st));
  ok('الف.۳ نوشتن اصلاً نشد ⇒ ردیف با شناسهٔ ویدئو در صف می‌ماند و علت گفته می‌شود؛ دورِ بعد همان ثبت می‌شود، بی آپلودِ دوباره',
     /"sid":"YTB1_test"/.test(held) && /کامل نشد/.test(why) && cell === LINK('YTB1_test') && ups === 1 && !st.shortQ.length && A.plan().shortId === 'YTB1_test' && A.plan().shortPublic === true, J([held, why, ups])); }
{ reset();
  const A = reel(15, 1, 'AAA15'), led = ledger([[15, 'درسِ ۱۵، بخشِ ۱ از ۲', 'AAA15', INQ]]), st = { shortQ: [A.q] };
  const real = igShortSettle_; put({ igShortSettle_: () => { throw new Error('اجرا کشته شد'); } });
  let died = ''; hush(() => { try { run(st); } catch (e) { died = e.message; } });
  global.igShortSettle_ = real;
  const st2 = igState_(); hush(() => run(st2));
  ok('الف.۴ اجرایی که درست پس از آپلود کشته شود، شناسه را در حافظه گذاشته: اجرای بعد همان ویدئو را دوباره نمی‌فرستد',
     died === 'اجرا کشته شد' && ups === 1 && !st2.shortQ.length && A.plan().shortId === 'YTB1_test' && led.K()[0] === LINK('YTB1_test'), J([died, ups, st2.shortQ])); }
{ reset();
  const A = reel(16, 1, 'AAA16'), B = reel(17, 1, 'AAA17'), led = ledger([[16, 'درسِ ۱۶', 'AAA16', INQ], [17, 'درسِ ۱۷', 'AAA17', INQ]]), st = { shortQ: [A.q, B.q] };
  const svc = global.ytSvc_; global.ytSvc_ = () => null;
  hush(() => run(st)); global.ytSvc_ = svc;
  ok('الف.۵ یک روز بی یوتیوب صف را خالی نمی‌کند: همه می‌مانند، با علت، و پرونده دست نمی‌خورد',
     st.shortQ.length === 2 && !!st.shortWhy && A.plan().shortQueued && !A.plan().shortWhy && led.K()[0] === INQ, J([st.shortQ.length, st.shortWhy])); }
{ reset();
  const A = reel(18, 1, 'AAA18'), B = reel(19, 1, 'AAA19'), led = ledger([[18, 'درسِ ۱۸', 'AAA18', INQ], [19, 'درسِ ۱۹', 'AAA19', INQ]]), st = { shortQ: [A.q, B.q] };
  code = 500; hush(() => run(st));
  const r1 = [st.shortQ.length, gets, st.shortWhy];
  code = 200; hush(() => run(st));
  const r2 = [st.shortQ.length, ups, B.plan().shortId, A.plan().shortId];
  const morrow = () => st.shortQ.forEach((x) => { x.upDay = day(-1); });
  code = 500; morrow(); hush(() => run(st)); const r3 = st.shortQ.length;
  morrow(); hush(() => run(st));
  ok('الف.۶ خطای گذرا (۵۰۰) ردیف را نمی‌اندازد: همان دور می‌ایستد، همان روز درسِ بعدی می‌رود، فردا دوباره؛ بارِ سوم کنار می‌رود — و علتش در پرونده و دفتر است',
     r1[0] === 2 && r1[1] === 1 && /فردا دوباره/.test(r1[2]) && J(r2) === J([1, 1, 'YTB1_test', undefined]) && r3 === 1 && !st.shortQ.length &&
     /500/.test(A.plan().shortWhy) && A.plan().shortQueued === '' && /500/.test(led.K()[0]) && led.K()[1] === LINK('YTB1_test'), J([r1, r2, r3, led.K()])); }
{ reset();
  const A = reel(21, 1, 'AAA21'), led = ledger([[21, 'درسِ ۲۱', 'AAA21', INQ]]), st = { shortQ: [A.q] };
  code = 404; hush(() => run(st));
  ok('الف.۷ ۴۰۴ گذرا نیست: همان بار کنار می‌رود، با علت در دفتر', !st.shortQ.length && gets === 1 && /404/.test(led.K()[0]), J([st.shortQ, led.K()])); }
{ reset();
  ledger([]); DriveApp.__register('EPF238-gone', 'قسمت گم');
  const mk = () => ({ key: 'ig:special:22', ep: 22, part: 1, folderId: 'EPF238-gone' }), st = { shortQ: [mk()] };
  hush(() => { for (let i = 0; i < 23; i++) run(st); });
  const at23 = st.shortQ.length, why = st.shortWhy; hush(() => run(st));
  const said = log.filter((t) => /شورتزِ 22 از صف کنار رفت/.test(t)).length;
  const C = reel(23, 1, 'AAA23'), st3 = { shortQ: [Object.assign({ miss: 5 }, C.q)] }; code = 500; hush(() => run(st3));
  ok('الف.۸ پروندهٔ ناخوانا بی‌صدا نمی‌افتد: ۲۴ دور می‌ماند و گفته می‌شود، بعد با سطرِ سیاهه می‌رود؛ خوانده شد ⇒ شمارش از نو',
     at23 === 1 && /خوانده نشد/.test(why) && !st.shortQ.length && said === 1 && st3.shortQ.length === 1 && !('miss' in st3.shortQ[0]), J([at23, why, said, st3.shortQ])); }
{ reset();
  const A = reel(24, 1, 'AAA24', { shortId: 'YTOLD24', shortUrl: LINK('YTOLD24'), shortPublic: true }), led = ledger([[24, 'درسِ ۲۴', 'AAA24', INQ]]), st = { shortQ: [A.q] };
  hush(() => run(st));
  ok('الف.۹ ردیفی که شورتزش از پیش رفته: از صف بیرون، بی آپلود، و پیوندش در دفتر', !st.shortQ.length && ups === 0 && led.K()[0] === LINK('YTOLD24'), J(led.K()));
  ok('الف.۱۰ متنِ خانه یک تعریف دارد: پیوند، پیوندِ پس‌گرفته، پیوندِ unlisted، علت، و «در صف»',
     J([{ shortUrl: 'U', shortPublic: true }, { shortUrl: 'U', shortPublic: true, shortHidden: 'x' }, { shortUrl: 'U' }, { shortWhy: 'علت', shortQueued: 'x' }, { shortQueued: 'x' }, {}].map(igShortCell_)) ===
     J(['U', 'U (پس‌گرفته — خصوصی)', 'U (unlisted)', 'علت', INQ, '']));
  const now = ledger([]), P = (o) => Object.assign({ series: 'م', lesson: 1, plan: { hook: 'ق' }, permalink: REEL('NEWROW'), yt: '' }, o);
  igLog_({ ep: 24 }, P({ shortUrl: LINK('DIRECT'), shortPublic: true })); igLog_({ ep: 25 }, P({ shortQueued: 'x' }));
  ok('الف.۱۰-ب ردیفِ تازهٔ دفتر هم همان متن را می‌گیرد', J(now.sh.getRange(2, 11, 2, 1).getValues().map((x) => x[0])) === J([LINK('DIRECT'), INQ]), J(now.sh.getRange(2, 11, 2, 1).getValues())); }

console.log('=== الف-۲) دفتر با پرونده‌ها، ردیف به ردیف ===');
{ reset();
  const rows = [[31, 'درسِ ۳۱', 'C31', LINK('HAVE31')], [32, 'درسِ ۳۲', 'C32', INQ], [33, 'درسِ ۳۳', 'C33', INQ], [34, 'درسِ ۳۴، بخشِ ۲ از ۲', 'C34', INQ], [35, 'درسِ ۳۵', 'C35q', INQ],
    [36, 'درسِ ۳۶، بخشِ ۲ از ۲', 'C36', INQ], [37, 'درسِ ۳۷', 'C37old', INQ], [37, 'درسِ ۳۷', 'C37', LINK('HAVE37')], [38, 'درسِ ۳۸', 'C38', INQ], [39, 'درسِ ۳۹', 'C39', INQ], [40, 'درسِ ۴۰', 'De0KhR3k2yC', INQ], [41, 'درسِ ۴۱', 'C41', 'خاموش (IG_SHORTS)']];
  const F = [reel(32, 1, 'C32', { shortUrl: LINK('NEW32'), shortPublic: true, shortQueued: '' }), reel(33, 1, 'C33', { shortUrl: LINK('NEW33'), shortPublic: true, shortHidden: '2026-08-02', shortQueued: '' }),
    reel(34, 2, 'C34'), reel(36, 2, 'C36'), reel(37, 1, 'C37', { shortUrl: LINK('HAVE37'), shortPublic: true, shortQueued: '' }), reel(39, 1, 'C39', { shortQueued: '', shortWhy: 'رانر نسخهٔ شورتز نداد' })].map((x) => x.file);
  F.splice(2, 0, { getBlob: () => ({ getDataAsString: () => '' }), getParents: () => null });       // پرونده‌ای که خالی شده
  const Q = () => [{ key: 'ig:special:34.2', ep: 34, part: 2, folderId: 'EPF238-34' }, { key: 'ig:special:35.9', ep: 35, part: igQuotePart_(), folderId: 'x' }];
  const want = [LINK('HAVE31'), LINK('NEW32'), LINK('NEW33') + ' (پس‌گرفته — خصوصی)', INQ, INQ, INQ, 'نسخهٔ کنارگذاشته — ریلزِ همین درس از نو ساخته شد', LINK('HAVE37'),
    'پروندهٔ این ریلز خوانده نشد — نتیجهٔ شورتزش ثبت نیست', 'رانر نسخهٔ شورتز نداد', LINK('LJqXDFbsUB4'), 'خاموش (IG_SHORTS)'];
  const led = ledger(rows), st = { shortQ: Q() }, r = igShortLogSync_(st, 60000, F);
  ok('الف.۱۱ هر ردیفی که «در صف» می‌گفت و در صف نبود، حالِ راستِ خودش را گرفت؛ ردیف‌های در صف و ردیف‌های دیگر دست نخوردند', J(led.K()) === J(want), J(led.K()));
  ok('الف.۱۲ شمارها از خودِ دفتر: ۵ پیوند، ۳ در صف، صفر بی‌جواب؛ و در سیاهه و خطِ روزانه گفته می‌شود', r.linked === 5 && r.queued === 3 && r.gap === 0 && r.fixed === 6 && !r.open &&
     log.some((t) => /دفترِ اینستاگرام با پرونده‌ها یکی شد: 6/.test(t)) && /5 پیوند، 3 در صف/.test(igShortLogLine_(r)), J(r));
  const b36 = st.shortQ.filter((x) => x.key === 'ig:special:36.2')[0];
  ok('الف.۱۳ شورتزی که پرونده‌اش «در صف» می‌گوید و از صف افتاده بود، با پوشهٔ همان قسمت به صف برمی‌گردد — یک بار', b36 && b36.folderId === 'EPF238-36' && b36.ep === 36 && b36.part === 2 && st.shortQ.length === 3 &&
     J(r.back) === '["36.2"]', J(st.shortQ));
  const same = igShortLogSync_(st, 60000, F); st.shortLog.day = day(-1);
  let read = 0; const r2 = igShortLogSync_(st, 60000, [{ getBlob: () => { read++; return { getDataAsString: () => '{}' }; } }]);
  ok('الف.۱۴ همان روز دوباره نمی‌گردد؛ روزِ بعد که چیزی عقب نیست فقط می‌شمارد و هیچ پرونده‌ای باز نمی‌کند', same === null && read === 0 && r2.linked === 5 && r2.queued === 3 && r2.fixed === 0, J([same, read, r2]));

  /* مسیرِ تولید: `searchFiles` با نشانگر، در چند دور. ساعت با هر نگاه دو ثانیه جلو می‌رود، پس هر دور دو-سه پرونده. */
  const led2 = ledger(rows), st2 = { shortQ: Q() }, kS = DriveApp.searchFiles, kC = DriveApp.continueFileIterator, kN = Date.now; const asked = [];
  const iter = (i) => ({ hasNext: () => i < F.length, next: () => F[i++], getContinuationToken: () => 'T' + i });
  let rounds = 0, r3 = null, clock = kN.call(Date);
  DriveApp.searchFiles = (q) => { asked.push(q); return iter(0); }; DriveApp.continueFileIterator = (t) => { asked.push(t); return iter(Number(String(t).slice(1))); };
  Date.now = () => (clock += 2000);
  try { do { r3 = igShortLogSync_(st2, 5000); rounds++; } while (r3 && r3.open && rounds < 20); } finally { Date.now = kN; DriveApp.searchFiles = kS; DriveApp.continueFileIterator = kC; }
  ok('الف.۱۵ در چند دورِ کوتاه همان جواب، از همان‌جا که ماند (نه از اول)، و جمعِ اصلاح‌ها یکی', rounds >= 3 && J(led2.K()) === J(want) && r3.fixed === 6 && r3.linked === 5 && r3.queued === 3 && J(r3.back) === '["36.2"]' &&
     asked.length === rounds && /_ig\.json/.test(asked[0]) && asked.slice(1).every((t, i) => /^T\d+$/.test(t) && (!i || Number(t.slice(1)) > Number(asked[i].slice(1)))), J([rounds, asked, r3])); }

console.log('=== الف-۳) «مالِ موتور» از همین دفتر ===');
{ reset();
  ledger([[56, 'درسِ ۳۴، بخشِ ۲ از ۲', 'C56', LINK('OWN56_short')], [20, 'درسِ ۱۹', 'C20', INQ]]);
  const own = igOwnSet_({ media: {} });
  ok('الف.۱۶ شمارهٔ قسمت و درسِ هر ریلز از دفتر (حافظهٔ ریلزها فقط ۸۰ تای آخر را دارد)', own.keys.C56 === 'ig:special:56.2' && own.labs.C56 === 'قسمتِ ۵۶ (درسِ ۳۴، بخشِ ۲ از ۲)' &&
     igMediaKey_({ id: '1', permalink: REEL('C20'), caption: 'youtu.be/abcdefgh' }, { media: {} }, own) === 'ig:special:20' && igMediaKey_({ id: '1', permalink: REEL('ZZ'), caption: 'youtu.be/abcdefgh' }, {}, own) === 'yt:abcdefgh', J([own.keys, own.labs]));
  ok('الف.۱۷ برچسبِ نظر و پیام بخش را هم می‌گوید، نه «پستِ دستی»', /قسمتِ ۵۶، بخشِ ۲$/.test(igKeyLabel_('ig:special:56.2')) && /جملهٔ کوتاه$/.test(igKeyLabel_('ig:special:56.' + igQuotePart_())) && /قسمتِ ۵$/.test(igKeyLabel_('ig:special:5')) &&
     igKeyLabel_('yt:abc') === 'پستِ دستی', J(['ig:special:56.2', 'ig:special:56.9'].map(igKeyLabel_)));
  global.__PROPS[PK.YT_EXT] = J({ day: day(-1), items: [{ id: 'OWN56_short', at: '2026-08-01 10:00', title: 'شورتزِ خودمان', kind: 'شورتز' }, { id: 'REALEXT', at: '2026-08-01 10:00', title: 'واقعاً بیرونی', kind: 'شورتز' }] });
  put({ ytPublished_: () => ({}), ytChannelInfo_: () => ({ info: { contentDetails: { relatedPlaylists: { uploads: 'UU' } } } }), getHub_: () => ({}),
        ytSvc_: () => ({ PlaylistItems: { list: () => ({ items: [] }) }, Videos: { list: () => ({ items: [] }) } }) });
  const ex = ytExtScan_();
  ok('الف.۱۸ شورتزی که پیش از رسیدنِ پیوندش «بیرونی» ثبت شده بود، از فهرستِ بیرونی‌ها می‌رود؛ بیرونیِ واقعی می‌ماند', J(ex.items.map((x) => x.id)) === '["REALEXT"]' && JSON.parse(global.__PROPS[PK.YT_EXT]).items.length === 1, J(ex));
  delete global.__PROPS[PK.YT_EXT]; back(); }

console.log('=== الف-۴) رشد «از آغاز» یعنی همهٔ ویدئوها ===');
{ const seen = [], V = {}, S = {}, H = (n) => n.map((x) => ({ name: x }));
  for (let i = 1; i <= 130; i++) V['variety:' + i] = { videoId: 'VID_' + String(1000 + i), title: 'ق' + i, at: '2026-03-' + String(1 + i % 28).padStart(2, '0') + ' 05:00' };
  V['special:1'] = { videoId: 'SPC_0001', title: 'د۱' };
  let bad = '';
  const http = (url) => { const f = /filters=([^&]+)/.exec(url), ids = f ? decodeURIComponent(f[1]).replace('video==', '').split(',') : null;
    if (/dimensions=video/.test(url)) return { code: 200, json: { columnHeaders: H(['video', 'views', 'averageViewDuration', 'averageViewPercentage']), rows: Array.from({ length: S.top }, (_, i) => [i < 3 ? 'VID_' + (1001 + i) : 'OLD' + i, 50, 60, 40]) } };
    if (/dimensions=/.test(url)) return { code: 200, json: { columnHeaders: H(['x', 'views']), rows: [] } };
    const from = (/startDate=(\d{4}-\d\d-\d\d)/.exec(url) || [])[1] || '';
    if (from < '2026-05') { seen.push({ n: ids ? ids.length : 0, len: url.length, ids, from });
      /* ۲۴.۳: همان مرزِ خودِ یوتیوب — «شمارِ ویدئو × شمارِ روز» بیش از ۵۰٬۰۰۰ رد می‌شود. تا ۲۴.۲ این بدَل همه‌چیز را می‌پذیرفت و سبز بود. */
      if (ids && ids.length * Math.ceil((Date.now() - new Date(from + 'T00:00:00Z').getTime()) / 86400000) > 50000) return { code: 400, json: { error: { message: 'too many video days' } } };
      if (bad && ids && ids.indexOf(bad) !== -1) return { code: 400, json: { error: { message: 'x' } } };
      return { code: 200, json: { columnHeaders: H(['views', 'averageViewPercentage']), rows: [ids ? [ids.length * 10, 50] : [S.all, 40]] } }; }
    return { code: 200, json: { columnHeaders: H(['views']), rows: [[500]] } }; };
  put({ ytOn_: () => true, ytPublished_: () => V, ytHttp_: http, igOwnSet_: () => ({ shorts: { SH_aaaa1: 1, SH_aaaa2: 1 } }), igState_: () => ({}) });
  global.__PROPS[PK.YT_EXT] = J({ items: [{ id: 'EXT_0001' }] });
  S.top = 200; S.all = 5000;
  hush(() => ytaRun_(60000)); const s1 = ytaSnap_(), t1 = s1.diag.filter((d) => d.k === 'shows')[0].text;
  ok('الف.۱۹ هر گروه با همهٔ ویدئوهای خودش سنجیده می‌شود، نه آن‌ها که در ۲۰۰ ویدئوی پربیننده‌اند؛ بقیهٔ کانال «پیش از موتور» است',
     s1.shows.variety.n === 130 && s1.shows.variety.views === 1300 && s1.shows.special.n === 1 && (s1.shows.shorts || {}).n === 2 && s1.shows.shorts.views === 20 && (s1.shows.ext || {}).views === 10 && (s1.shows.other || {}).views === 5000 - 1340 && !s1.showsTop, J(s1.shows));
  ok('الف.۲۰ شناسه‌ها صدتاصدتا پرسیده می‌شوند، هر کدام یک بار، و نشانی از سقفِ ۲ کیلوبایتِ Apps Script نمی‌گذرد', Math.max(...seen.map((x) => x.n)) === 100 && Math.max(...seen.map((x) => x.len)) < 2000 &&
     new Set([].concat(...seen.map((x) => x.ids || []))).size === 134 && [].concat(...seen.map((x) => x.ids || [])).length === 134, J(seen.map((x) => [x.n, x.len])));
  ok('الف.۲۱ نامِ گروه‌ها فارسی است و گروهی که شمارِ ویدئوهایش معلوم نیست بی عددِ ساختگی', /شورتزهای موتور: ۲ ویدئو، ۲۰ نمایش/.test(t1) && /بیرون از موتور: ۱ ویدئو/.test(t1) && /ویدئوهای پیش از موتور: ۳۶۶۰ نمایش/.test(t1) && !/پربیننده/.test(t1), t1);
  bad = 'SPC_0001'; hush(() => ytaRun_(60000)); const s2 = ytaSnap_(), t2 = s2.diag.filter((d) => d.k === 'shows')[0].text;
  ok('الف.۲۲ اگر یکی از پرسش‌ها نشد: عددِ همان فهرستِ پربیننده‌ها، و خط همین را می‌گوید', s2.showsTop === 200 && s2.shows.variety.n === 3 && /فقط در ۲۰۰ ویدئوی پربیننده/.test(t2), t2);
  bad = ''; S.all = 100; hush(() => ytaRun_(60000)); const s3 = ytaSnap_();
  ok('الف.۲۳ جمعِ گروه‌ها بیش از کلِ کانال ⇒ عددِ ناسازگار چاپ نمی‌شود', s3.showsTop === 200 && s3.shows.variety.n === 3, J(s3.shows));
  S.top = 7; S.all = 5000; hush(() => ytaRun_(60000)); const s4 = ytaSnap_();
  ok('الف.۲۴ کانالِ کم‌ویدئو: شمارِ «پیش از موتور» هم معلوم است', (s4.shows.other || {}).n === 4 && s4.shows.other.views === 3660, J(s4.shows));
  [PK.YTA_SNAP, PK.YTA_AT, PK.YTA_AVP, PK.YT_EXT].forEach((k) => { delete global.__PROPS[k]; }); back(); }

console.log('=== الف-۵) دورِ ساعتی خودش می‌دواندش ===');
{ const led = ledger([[61, 'درسِ ۶۱', 'C61', INQ]]), f = reel(61, 1, 'C61', { shortUrl: LINK('NEW61'), shortPublic: true, shortQueued: '' }).file, kS = DriveApp.searchFiles;
  DriveApp.searchFiles = () => { let i = 0; return { hasNext: () => i < 1, next: () => { i++; return f; }, getContinuationToken: () => '' }; };
  put({ igOn_: () => false }); igStateSave_({ done: '60,61', fails: { 60: 2, 62: 2, '63.9': 9 }, failWhy: { 60: 'کهنه', 62: 'هنوز باز', '63.9': 'رها' }, failAt: { 60: 5 }, firstAt: { 60: 5, 62: 5 }, killed: { 61: 0 },
    quoteDropped: { '63.9': { at: 'x', why: 'رها' } }, redo951: 1, redo954: 1, redo956: 1, redo957: 1, redo961: 1, thumbRetro: 'x' });
  put({ igOn_: () => true, igNextEp_: () => null, ytPublished_: () => ({}), igInsights_: () => 0, igReelPruneDue_: () => false, igAcct_: () => ({ ig: '1' }), tgSend_: () => true });
  let s = null, l = ''; try { hush(() => igTick()); s = igState_().shortLog; const o = igStatus_(); l = o.line; ok('الف.۲۵ `igTick` دفتر را با پرونده‌ها یکی می‌کند و `_STATUS` و خطِ روزانه همان عدد را دارند', led.K()[0] === LINK('NEW61') && s && s.linked === 1 && s.gap === 0 &&
    o.shortLog && o.shortLog.linked === 1 && /شورتز در دفتر \([^)]*\): 1 پیوند، 0 در صف/.test(l), J([led.K(), s, l.slice(-260)]));
    const z = igState_();
    ok('الف.۲۶ شمار و علتِ شکستِ درسِ منتشرشده از حافظه می‌رود (تا همیشه می‌ماند و خانه را پر می‌کرد)؛ درسِ باز و جملهٔ رهاشده سرِ جایشان',
       J([z.fails, z.failWhy, z.failAt, z.firstAt, z.killed]) === J([{ 62: 2, '63.9': 9 }, { 62: 'هنوز باز' }, {}, { 62: 5 }, {}]) && z.done === '60,61' && z.quoteDropped['63.9'].why === 'رها', J(z)); }
  finally { DriveApp.searchFiles = kS; back(); delete global.__PROPS[PK.IG_STATE]; delete global.__PROPS[PK.IG_SHORTQ]; } }

console.log('=== ب) یادداشت ردیفِ یافته نمی‌گیرد ===');
const hub = hush(() => getHub_()), OUT = global.__ROOT_FOLDER, TAB = hush(() => ensureReportTab_(hub));
const T0 = Date.now(), at = (min) => Utilities.formatDate(new Date(T0 + min * 60000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
const stamp = (min) => at(min).replace(' ', '-').replace(':', '');
const rowsOf = () => (TAB.getLastRow() < 2 ? [] : TAB.getRange(2, 1, TAB.getLastRow() - 1, REPORT_HEADERS.length).getValues());
const clear = () => { if (TAB.getLastRow() > 1) TAB.getRange(2, 1, TAB.getLastRow() - 1, REPORT_HEADERS.length).clearContent(); };
const byKey = (k) => rowsOf().filter((r) => String(r[RC.FP - 1]) === 'k:' + txNorm(k));
const file = (name, obj, made) => { const f = OUT.createFile(name, J(obj), 'application/json'); f._created = f._updated = new Date(T0 + (made || 0) * 60000); return f; };
const ingest = () => hush(() => ingestReports_(hub));
const S = (r) => String((r || [])[RC.STATUS - 1]), C = (r, c) => String((r || [])[c - 1]);
put({ tgEnabled_: () => true });
const TG = []; put({ tgSend_: (t) => { TG.push(String(t)); return { ok: true }; }, tgSendMsg_: (t) => { TG.push(String(t)); return { ok: true }; } });
{ const fam = (n) => reportFamily_('_REPORT-' + n + '.json');
  ok('ب.۱ خانوادهٔ فایل از نامش؛ گزارشِ روزانهٔ ناظر (فقط تاریخ) خانواده ندارد', J(['coordinator-2026-12-26-2029', 'coordinator-2026-12-26-1129-ep130', 'yt-queue-20261224', 'tts-2026-10-01', '20261226', '2026-12-26-1230'].map(fam)) ===
     J(['coordinator', 'coordinator', 'yt-queue', 'tts', '', '']) && reportFamily_('_REPORT-20261226.json.try1') === '', J(['coordinator-2026-12-26-2029', '20261226'].map(fam))); }
{ clear();
  const real = { priority: 'متوسط', category: 'یوتیوب', key: 'queue-stuck', title: 'صف گیر کرده', detail: 'دو قسمت', instruction: 'صف را وارسی کن', owner: 'موتور' };
  file('_REPORT-coordinator-' + stamp(-120) + '.json', { generatedAt: at(-120), findings: [{ key: 'pulse', severity: 'info', text: 'موتور زنده است' }, { type: 'critical', item: 'سهمیه', detail: 'هنوز بسته' }, { key: 'k3', title: 'عنوانِ سوم', detail: 'شرحِ سوم' }, real, { key: 'k5' }] }, -118);
  const r1 = ingest(), one = byKey('notes-coordinator')[0], a = [rowsOf().length, r1.added];
  ok('ب.۲ سه یادداشت با سه شکلِ متفاوت یک ردیف شدند و متنِ هر سه هست؛ یافتهٔ واقعیِ همان فایل ردیفِ خودش را دارد', J(a) === '[2,2]' && S(one) === RST.CLOSED && /موتور زنده است/.test(C(one, RC.DETAIL)) && /سهمیه: \[critical\] هنوز بسته/.test(C(one, RC.DETAIL)) &&
     /عنوانِ سوم: شرحِ سوم/.test(C(one, RC.DETAIL)) && /\(3 مورد\)/.test(C(one, RC.TITLE)) && S(byKey('queue-stuck')[0]) === RST.NEW, J([a, one]));
  const q = byKey('queue-stuck')[0]; const qRow = rowsOf().findIndex((r) => r[RC.ID - 1] === q[RC.ID - 1]) + 2;
  TAB.getRange(qRow, RC.STATUS, 1, 3).setValues([[RST.APPLIED, 'صف باز شد', at(-90)]]);
  file('_REPORT-coordinator-' + stamp(-60) + '.json', { generatedAt: at(-60), findings: [{ key: 'pulse', severity: 'info', text: 'نوبتِ دوم' }, { key: 'queue-stuck', title: 'صف باز شد', detail: 'دیگر گیر نیست' }] }, -58);
  const r2 = ingest(), two = byKey('notes-coordinator')[0], q2 = byKey('queue-stuck')[0];
  ok('ب.۳ نوبتِ بعد همان ردیف است با متنِ تازه: نه ردیفِ دوم، نه «تازه (تکرار)»', rowsOf().length === 2 && r2.added === 0 && r2.reopened === 0 && S(two) === RST.CLOSED && Number(two[RC.SEEN - 1]) === 2 && /نوبتِ دوم/.test(C(two, RC.DETAIL)) &&
     !/عنوانِ سوم/.test(C(two, RC.DETAIL)) && C(two, RC.LAST_SEEN) === at(-60) && C(two, RC.TITLE).indexOf(at(-60)) !== -1, J(two));
  ok('ب.۴ «حل شد»ِ بی‌دستور که با کلیدِ یک یافته می‌آید، آن یافته را باز نمی‌کند و متنش را عوض نمی‌کند', S(q2) === RST.APPLIED && C(q2, RC.TITLE) === 'صف گیر کرده' && Number(q2[RC.SEEN - 1]) === 1, J(q2)); }
{ clear();
  const daily = (min, text, sum) => file('_REPORT-' + at(min).slice(0, 10).replace(/-/g, '') + '.json', { generatedAt: at(min), summary: sum, findings: [{ priority: 'اطلاعاتی', category: 'پشتیبان', key: 'daily-backup', title: 'پشتیبان', detail: text, owner: 'موتور' }] }, min + 2);
  daily(-2880, 'شبِ اول کامل', 'سرجمعِ اول'); ingest(); daily(-1440, 'شبِ دوم کامل', 'سرجمعِ دوم'); const r = ingest(), b = byKey('daily-backup'), s = byKey('summary-');
  ok('ب.۵ یادداشتِ گزارشِ روزانه ردیفِ خودش را دارد و هر روز همان تازه می‌شود — بسته می‌ماند، و سرجمع هم یک ردیف است', rowsOf().length === 2 && r.reopened === 0 && b.length === 1 && S(b[0]) === RST.CLOSED && C(b[0], RC.DETAIL) === 'شبِ دوم کامل' && Number(b[0][RC.SEEN - 1]) === 2 &&
     s.length === 1 && C(s[0], RC.DETAIL) === 'سرجمعِ دوم', J(rowsOf()));
  daily(-4320, 'شبِ خیلی پیش', 'x'); ingest();
  ok('ب.۶ گزارشِ قدیمی که دیر خوانده شد متنِ تازه را پس نمی‌زند، فقط شمرده می‌شود', C(byKey('daily-backup')[0], RC.DETAIL) === 'شبِ دوم کامل' && Number(byKey('daily-backup')[0][RC.SEEN - 1]) === 3 && C(byKey('daily-backup')[0], RC.LAST_SEEN) === at(-1440), J(byKey('daily-backup')[0]));
  const n0 = rowsOf().length; TG.length = 0;
  file('_REPORT-' + stamp(-30) + '.json', { generatedAt: at(-30), findings: [{ priority: 'متوسط', key: 'daily-backup', title: 'پشتیبان نیمه‌کاره', instruction: 'پشتیبان را دوباره بگیر', owner: 'موتور' }] }, -28); const rA = ingest(), p1 = byKey('daily-backup')[0];
  ok('ب.۷ یادداشتی که دستور گرفت یافته می‌شود — همان ردیف، حتی وقتی گزارش پیش از بسته‌شدنِ یادداشت نوشته شده', rowsOf().length === n0 && rA.reopened === 1 && S(p1) === RST.NEW && C(p1, RC.INSTR) === 'پشتیبان را دوباره بگیر' && C(p1, RC.TITLE) === 'پشتیبان نیمه‌کاره' && C(p1, RC.DETAIL) === 'شبِ دوم کامل' && !C(p1, RC.DONE), J(p1));
  const sumRow = byKey('summary-')[0];
  file('_REPORT-' + stamp(-20) + '.json', { generatedAt: at(-20), findings: [{ priority: 'متوسط', key: 'summary-', title: 'کد می‌خواهد', detail: 'x', owner: 'کوورک (تغییر کد)' }] }, -18); ingest();
  ok('ب.۸ و یادداشتی که صاحبش «کد» شد به صفِ کد می‌رود و همان دم خبر داده می‌شود', S(byKey('summary-')[0]) === RST.NEEDS_CODE && C(byKey('summary-')[0], RC.ID) === C(sumRow, RC.ID) && TG.some((t) => /کد می‌خواهد/.test(t)), J([S(byKey('summary-')[0]), TG])); }
{ clear(); TG.length = 0;
  const ser = (min) => { file('_REPORT-' + stamp(min) + '.json', { generatedAt: at(min), findings: [{ priority: 'جدی', key: 'serious-x', title: 'بد', detail: 'خیلی بد', owner: 'موتور' }] }, min + 1); ingest(); return S(byKey('serious-x')[0]); };
  const s1 = ser(-50); const s2 = ser(30), s3 = ser(60), s4 = ser(90);
  file('_REPORT-coordinator-' + stamp(-9) + '.json', { generatedAt: at(-9), findings: [{ priority: 'جدی', key: 'alarm', title: 'هشدار', detail: 'x' }, { key: 'calm', title: 'خبر', detail: 'y' }] }, -8); ingest();
  const own = byKey('alarm').length === 1 && !/هشدار/.test(C(byKey('notes-coordinator')[0], RC.DETAIL)) && /خبر: y/.test(C(byKey('notes-coordinator')[0], RC.DETAIL));
  ok('ب.۹ «جدی»ِ بی‌دستور یادداشت نیست: با تکرار باز می‌شود و سرانجام به صفِ کد می‌رود؛ در فایلِ تسکِ ساعتی هم ردیفِ خودش را دارد', s1 === RST.CLOSED && /تکرار/.test(s2) && [s3, s4].indexOf(RST.NEEDS_CODE) !== -1 && own, J([s1, s2, s3, s4, own])); }
{ clear();
  const self = (o) => hush(() => logSelfFinding_(hub, Object.assign({ priority: 'متوسط', category: 'غنی‌سازی', key: 'enrich-late', title: 'جوابِ غنی‌سازی نرسید', detail: 'بارِ اول' }, o || {})));
  self(); self({ detail: 'بارِ دوم' }); const a = byKey('enrich-late')[0];
  ok('ب.۱۰ خبرِ بی‌دستورِ خودِ موتور هم با تکرار باز نمی‌شود؛ متنش تازه می‌شود', rowsOf().length === 1 && S(a) === RST.CLOSED && Number(a[RC.SEEN - 1]) === 2 && C(a, RC.DETAIL) === 'بارِ دوم', J(a));
  self({ instruction: 'تسک را وارسی کن' }); const b = byKey('enrich-late')[0]; self({ key: 'sp-bad', priority: 'جدی', instruction: '' }); self({ key: 'sp-bad', priority: 'جدی', instruction: '' });
  ok('ب.۱۱ همان خبر با دستور یافته است؛ و «جدی»ِ بی‌دستورِ خودِ موتور همان راهِ پیشین را دارد (باز می‌شود)', S(b) === RST.NEW && C(b, RC.INSTR) === 'تسک را وارسی کن' && /تکرار/.test(S(byKey('sp-bad')[0])), J([S(b), S(byKey('sp-bad')[0])])); }
{ const F = (made) => ({ getDateCreated: () => new Date(Date.parse(made)) }), Z = (iso) => Utilities.formatDate(new Date(Date.parse(iso)), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
  const w = (g, made) => reportWhen_(typeof g === 'object' ? g : { generatedAt: g }, F(made || '2026-08-18T12:10:00Z')), made = Z('2026-08-18T12:10:00Z');
  ok('ب.۱۲ زمانِ گزارش از نوشتهٔ خودش: محلی، «… Dubai»، ISO با منطقه و با Z، و `createdAt`', J([w('2026-08-18 12:05'), w('2026-08-18 12:05 Dubai'), w('2026-08-18T12:05:00+04:00', '2026-08-18T08:10:00Z'), w('2026-08-18T16:05:30.123Z', '2026-08-18T16:10:00Z'), w('2026-08-18T12:05+0400', '2026-08-18T08:10:00Z'), w({ createdAt: '2026-08-18 12:05' })]) ===
     J(['2026-08-18 12:05', '2026-08-18 12:05', Z('2026-08-18T08:05:00Z'), Z('2026-08-18T16:05:00Z'), Z('2026-08-18T08:05:00Z'), '2026-08-18 12:05']), J([w('2026-08-18T12:05:00+04:00', '2026-08-18T08:10:00Z'), w('2026-08-18T12:05+0400', '2026-08-18T08:10:00Z')]));
  ok('ب.۱۳ نبود، بی‌معنا بود، جلوتر از ساختِ فایل بود، یا یک ماه عقب بود ⇒ زمانِ ساختِ خودِ فایل', [w(''), w('دیروز'), w('2026-08-18 13:40'), w('2026-07-18 12:05'), w('2026-08-18T99:99:00Z')].every((x) => x === made) && w('2026-08-18 12:20') === '2026-08-18 12:20', J([w(''), w('دیروز'), w('2026-08-18 13:40'), w('2026-07-18 12:05'), w('2026-08-18T99:99:00Z')])); }
{ clear();
  const row = new Array(REPORT_HEADERS.length).fill(''); row[RC.ID - 1] = 'RPT-1#1'; row[RC.AT - 1] = row[RC.LOGGED - 1] = at(-3000); row[RC.PRI - 1] = 'متوسط'; row[RC.TITLE - 1] = 'ایراد'; row[RC.INSTR - 1] = 'درست کن'; row[RC.OWNER - 1] = ROWNER_CODE; row[RC.STATUS - 1] = RST.INSTALLED;
  row[RC.DONE_AT - 1] = at(-60); row[RC.SEEN - 1] = 1; row[RC.LAST_SEEN - 1] = at(-3000); row[RC.FP - 1] = 'k:' + txNorm('fixed-now'); TAB.appendRow(row);
  file('_REPORT-' + at(-90).slice(0, 10).replace(/-/g, '') + '.json', { generatedAt: at(-90), findings: [{ priority: 'متوسط', key: 'fixed-now', title: 'ایراد', instruction: 'درست کن', owner: 'کوورک (تغییر کد)' }] }, -88);
  const r = ingest(), v = byKey('fixed-now')[0];
  ok('ب.۱۴ گزارشی که پیش از نصبِ جواب نوشته و پس از آن خوانده شد، ردیفِ جواب‌گرفته را «دوباره دیده شد» باز نمی‌کند', r.reopened === 0 && S(v) === RST.INSTALLED && Number(v[RC.SEEN - 1]) === 2, J([r, S(v)]));
  file('_REPORT-' + at(-10).slice(0, 10).replace(/-/g, '') + '-0001.json', { generatedAt: at(-10), findings: [{ priority: 'متوسط', key: 'fixed-now', title: 'ایراد', instruction: 'درست کن', owner: 'کوورک (تغییر کد)' }] }, -9); ingest();
  ok('ب.۱۵ و گزارشی که پس از نصب نوشته شد، بازش می‌کند (تکرارِ واقعی گم نمی‌شود)', S(byKey('fixed-now')[0]) === RST.NEEDS_CODE, S(byKey('fixed-now')[0])); }
{ clear();
  const nf = (k) => ({ generatedAt: at(-40), findings: [{ priority: 'متوسط', key: k, title: k, instruction: 'کاری بکن', owner: 'موتور' }] });
  ['u1', 'u2', 'u3'].forEach((k) => file('_REPORT-w' + k + '-' + stamp(-40) + '.json', nf(k), -39)); ingest(); file('_REPORT-wu4-' + stamp(-40) + '.json', nf('u4'), -39); ingest();
  const ids = rowsOf().map((r) => String(r[RC.ID - 1]));
  ok('ب.۱۶ گزارش‌هایی که در یک دقیقه نوشته شدند شناسهٔ یکسان نمی‌گیرند — در یک دور یا دو دور', ids.length === 4 && new Set(ids).size === 4 && new Set(ids.map((x) => x.replace(/#[^#]*$/, ''))).size === 4 && ids.every((x) => /^RPT-\d{12}[b-z]?#\d+$/.test(x)), J(ids)); }
{ const full = REPORT_MAX_ROWS, mk = (id, o) => { const r = new Array(REPORT_HEADERS.length).fill(''); r[RC.ID - 1] = id; r[RC.PRI - 1] = o.pri || 'متوسط'; r[RC.TITLE - 1] = id; r[RC.INSTR - 1] = o.ins || ''; r[RC.OWNER - 1] = 'موتور'; r[RC.STATUS - 1] = o.st;
    r[RC.AT - 1] = r[RC.LOGGED - 1] = at(o.log); r[RC.LAST_SEEN - 1] = at(o.seen === undefined ? o.log : o.seen); r[RC.SEEN - 1] = 1; r[RC.FP - 1] = 'k:' + txNorm(id); return r; };
  const fill = (list) => { clear(); TAB.getRange(2, 1, list.length, REPORT_HEADERS.length).setValues(list); hush(() => pruneReportTab_(TAB)); const g = { o: [], h: [], n: [] }; rowsOf().forEach((r) => g[String(r[RC.ID - 1])[0]].push(Number(String(r[RC.ID - 1]).slice(1)))); return g; };
  const O = (n) => Array.from({ length: n }, (_, i) => mk('o' + i, { st: RST.NEW, ins: 'x', log: -90000 - i })), Hs = (n) => Array.from({ length: n }, (_, i) => mk('h' + i, { st: i % 2 ? RST.APPLIED : RST.CLOSED, ins: 'x', log: -50000 - i * 60 }));
  const N = (n) => Array.from({ length: n }, (_, i) => mk('n' + i, { st: RST.CLOSED, log: -i * 60 }));
  REPORT_MAX_ROWS = 20;
  const a = fill(O(3).concat(Hs(12), N(15))), b = fill(O(3).concat(Hs(30), N(15)));
  const c = fill(O(2).concat(Hs(30), N(4), [mk('h99', { st: RST.APPLIED, ins: 'x', log: -999999, seen: -5 }), mk('h98', { st: RST.CLOSED, pri: 'جدی', log: -49000 })])), d = fill(O(25).concat(Hs(5), N(5)));
  REPORT_MAX_ROWS = full;
  ok('ب.۱۷ تب پر است: همهٔ یافته‌های باز و بسته می‌مانند و یادداشت‌ها — با این‌که تازه‌ترند — جا می‌دهند؛ از یادداشت‌ها تازه‌ترین‌ها می‌ماند', a.o.length === 3 && a.h.length === 12 && J(a.n.sort((x, y) => x - y)) === '[0,1,2,3,4]', J(a));
  ok('ب.۱۸ یافته‌ها خودشان بیش از جا: گوشه‌ای برای تازه‌ترین یادداشت‌ها می‌ماند و از یافته‌ها قدیمی‌ترین می‌رود', b.o.length === 3 && b.n.length === 3 && b.h.length === 14 && Math.max(...b.h) === 13, J(b));
  ok('ب.۱۹ «تازه» یعنی دیرتر دیده‌شده، نه دیرتر ثبت‌شده؛ و «جدی»ِ بی‌دستور یافته است، نه یادداشت', c.h.indexOf(99) !== -1 && c.h.indexOf(98) !== -1 && c.o.length === 2, J(c));
  ok('ب.۲۰ ردیفِ باز هرگز هرس نمی‌شود، حتی بالای سقف', d.o.length === 25 && !d.h.length && !d.n.length, J(d));
  clear(); }
{ clear();
  const mk = (k, pri, st, ago) => { const r = new Array(REPORT_HEADERS.length).fill(''); r[RC.ID - 1] = 'Z-' + k + '#1'; r[RC.PRI - 1] = pri; r[RC.TITLE - 1] = k; r[RC.OWNER - 1] = 'موتور'; r[RC.STATUS - 1] = st; r[RC.AT - 1] = r[RC.LOGGED - 1] = r[RC.LAST_SEEN - 1] = at(-ago * 1440); r[RC.SEEN - 1] = 2; r[RC.FP - 1] = 'k:' + txNorm(k); TAB.appendRow(r); };
  mk('note-stuck', 'اطلاعاتی', RST.NEW + ' (تکرار)', 1); mk('ser-old', 'جدی', RST.NEW + ' (تکرار)', 40); mk('ser-new', 'جدی', RST.NEW + ' (تکرار)', 3);
  const r = hush(() => reportStale_(hub, 21));
  ok('ب.۲۱ شبانه: یادداشتی که باز مانده همان شب بسته می‌شود و جدا شمرده می‌شود؛ «جدی»ِ بی‌دستورِ کهنه مهلتِ بقیه را دارد', S(byKey('note-stuck')[0]) === RST.CLOSED && r.notes === 1 && S(byKey('ser-old')[0]) === RST.CLOSED && r.closed === 1 && /تکرار/.test(S(byKey('ser-new')[0])), J(r));
  clear(); }
{ const it = reportItem_, n = it({ key: 'k', severity: 'critical', text: 'متن' });
  ok('ب.۲۲ `{key, severity, text}` دیگر بی‌صدا دور نمی‌ریزد؛ و «critical»ِ یک تسکِ ساعتی خودش ردیفِ «جدی» نمی‌سازد', n && n.title === 'k' && n.detail === '[critical] متن' && !n.priority && reportNote_(n) && it({ key: 'k' }) === null && it('متن') === null && it({ title: 'ع', type: 'x', detail: 'ش' }).detail === 'ش', J(n));
  const long = Array.from({ length: 9 }, (_, i) => ({ title: 'یادداشتِ ' + i, detail: 'ب'.repeat(900) })), dg = reportDigest_('coordinator', long, 'x');
  ok('ب.۲۳ در ردیفِ یک‌کاسه هر یادداشت سهمِ خودش را دارد: نهمی هم هست و متن از خانهٔ تب بیرون نمی‌زند', dg.detail.length <= 2000 && long.every((x) => dg.detail.indexOf(x.title) !== -1) && dg.detail.split('\n').length === 9, String(dg.detail.length)); }
back();

console.log('=== ج) الگوی ریلزها از خانهٔ تاریخ ===');
{ const NOW = Date.UTC(2026, 7, 18, 12, 0), D = (utc) => new Date(Date.parse(utc.replace(' ', 'T') + ':00Z'));
  const row = (utc, v, cap, link, key) => { const r = new Array(14).fill(''); r[0] = 'M' + utc + v; r[1] = D(utc); r[3] = key || 'ig:special:9'; r[4] = cap || 'جمله.'; r[5] = link || ''; r[6] = v; r[13] = 9; return r; };
  const rows = []; const dd = (n) => '2026-08-' + String(n).padStart(2, '0');
  [[1, 420, 2], [2, 400, 1], [3, 100, 5], [4, 100, 5], [5, 98, 2], [6, 104, 2], [7, 100, 1]].forEach(([n, v, k]) => { for (let i = 0; i < k; i++) rows.push(row(dd(n) + ' 0' + (4 + i) + ':10', v + i)); });
  rows.push(row(dd(18) + ' 02:00', 3));
  const p = igPattern_(rows, NOW), txt = igPattern_(rows.map((r) => { const x = r.slice(); x[1] = Utilities.formatDate(r[1], CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'); return x; }), NOW);
  ok('ج.۱ خانهٔ تاریخ (شیءِ `Date`، همان که شیتِ واقعی می‌دهد) خوانده می‌شود، و متن هم همان جواب را می‌دهد', p.n === 18 && p.all === 19 && p.median === 103 && p.byHour.length > 0 && J(p.byHour) === J(txt.byHour) && p.text === txt.text, J([p.n, p.all, p.median]));
  ok('ج.۲ رشد سنجیده است: روزهای دو برابرِ میانه، بلندترین، آخرین، و میانهٔ پس از آن', p.peak === dd(1) && p.lastHigh === dd(2) && p.since === 102 && /2 روزِ پربازدید از 7/.test(p.text) && /بلندترین 2026-08-01 با 42\d، آخرین 2026-08-02؛ پس از آن میانهٔ 102 از 15 ریلز/.test(p.text), p.text.split('\n').filter((l) => /↗|📦/.test(l)).join(' | '));
  ok('ج.۳ اثرِ شلوغیِ روز از دو گروهِ واقعی؛ جملهٔ نسنجیدهٔ «میانِ خودشان پخش می‌کنند» دیگر نیست', /روزهای با 4 ریلز یا بیشتر: میانهٔ 10\d · روزهای کم‌انتشارتر: \d+/.test(p.text) && !/پخش می‌کنند/.test(p.text), p.text.split('\n').filter((l) => /📦/.test(l)).join());
  const own = { ids: {}, codes: { AB1: 1 }, labs: { AB1: 'قسمتِ ۵۶ (درسِ ۳۴، بخشِ ۲ از ۲)' }, shorts: {}, keys: {}, n: 1 };
  const q = igPattern_([row(dd(1) + ' 04:10', 100, 'الف', REEL('AB1')), row(dd(2) + ' 04:10', 200, 'ب', REEL('AB1')), row(dd(5) + ' 04:10', 50, 'بیرونی', REEL('OUT2')), row(dd(4) + ' 04:10', 50, 'بیرونیِ پیش‌تر', REEL('OUT1'))], NOW, {}, own);
  ok('ج.۴ پربازدیدترین با «قسمت و درس»، و پستِ بیرونی با زمانِ خواندنی و به ترتیبِ زمان', /^200 · قسمتِ ۵۶ \(درسِ ۳۴، بخشِ ۲ از ۲\) · 08-02 \d+:00 · «ب»/.test(q.top[0]) && J(q.ext.map((x) => x.at)) === J([dd(4) + ' 04:10', dd(5) + ' 04:10']), J([q.top, q.ext]));
  const big = { n: 1, all: 1, top: Array(7).fill('ب'.repeat(700)), low: Array(7).fill('پ'.repeat(700)), text: 'ت'.repeat(4000), byHour: [{ k: 'x', n: 1 }], ext: [1], byDay: [1] };
  igPatternSave_(big); const raw = global.__PROPS[PK.IG_PATTERN]; let got = null; try { got = JSON.parse(raw); } catch (e) { got = null; }
  ok('ج.۵ الگوی بلند بریده نمی‌شود (JSONِ نیمه خوانده نمی‌شد): بخش به بخش سبک می‌شود و عددها می‌مانند', got && raw.length <= 8500 && got.n === 1 && got.byHour.length === 1 && String(got.text || '').length === 4000 && !('low' in got) && !('ext' in got), String(raw && raw.length));
  const small = { n: 6, top: ['a'], low: ['b'], text: 't', ext: [], byDay: [] }; igPatternSave_(small); got = JSON.parse(global.__PROPS[PK.IG_PATTERN]);
  ok('ج.۶ الگوی کوتاه کامل ذخیره می‌شود', J([got.top, got.low, got.text]) === J([['a'], ['b'], 't']) && !!got.at, J(got)); delete global.__PROPS[PK.IG_PATTERN]; }
{ /* همان راهِ تولید: `igInsights_` تبِ آمار را می‌خوانَد، الگو را ذخیره می‌کند و پیامِ هفتگی را می‌فرستد. */
  const b = new Spread('آمار', 'IGS238'), sh = b.insertSheet(CFG.IG_STATS_TAB || 'اینستاگرام — آمار'), msgs = [], lg = b.insertSheet(CFG.IG_TAB || 'انتشار در اینستاگرام');
  sh.appendRow(new Array(16).fill('س')); lg.appendRow(HEAD);
  for (let i = 0; i < 8; i++) { const r = new Array(16).fill(''); r[0] = 'M' + i; r[1] = new Date(Date.now() - (5 + i) * 86400000); r[2] = 'REELS'; r[4] = 'جمله.'; r[5] = REEL('S' + i); r[6] = 100 + i; r[13] = 8; sh.appendRow(r);
    const l = new Array(12).fill(''); l[1] = 70 + i; l[3] = 'درسِ ' + i; l[5] = REEL('S' + i); lg.appendRow(l); }
  put({ igBook_: () => b, igAcct_: () => ({ ig: '1' }), igApi_: () => ({ code: 200, j: { followers_count: 5, media_count: 8 } }), igInsightsPosts_: () => ({ posts: 8, comments: 0, newComments: [], why: '' }), igInsightsMsgs_: () => ({ n: 0, newMsgs: [], why: '' }), tgSend_: (t) => { msgs.push(String(t)); return true; } });
  const st = {}; hush(() => igInsights_(st, Date.now() + 600000)); const pt = JSON.parse(global.__PROPS[PK.IG_PATTERN] || '{}');
  ok('ج.۷ مسیرِ واقعی: هشت ریلز شمرده می‌شود و پیامِ هفتگیِ الگو واقعاً به تلگرام می‌رود', pt.n === 8 && pt.all === 8 && msgs.filter((t) => /الگوی ریلزهای اینستاگرام \(8 ریلز/.test(t)).length === 1 && st.ins.patternTold && st.ins.patternTold.ms > 0 && !st.ins.why.pattern, J([pt.n, pt.all, msgs.length, st.ins && st.ins.why]));
  delete global.__PROPS[PK.IG_PATTERN]; delete global.__PROPS[PK.IG_EXT]; back(); }
{ const h = new Spread('هاب', 'H238'), t = personaEpTab_('special'), sh = h.insertSheet(t.tab), r = new Array(t.headers.length).fill('');
  sh.appendRow(t.headers.slice()); r[t.num - 1] = 7; r[t.title - 1] = 'درسِ هفت'; r[t.at - 1] = new Date(Date.UTC(2026, 6, 9, 8, 0)); sh.appendRow(r);
  const e = personaEpisodesFor_('special', 40, {}, h);
  ok('ج.۸ در فهرستِ قسمت‌های پنجرهٔ صدا هم تاریخ، تاریخ است نه «Thu Jul 09»', e.items.length === 1 && e.items[0].at === '2026-07-09', J(e.items)); }

ok('د.۱ هیچ‌کدام از داده‌های این آزمون از شیتِ واقعی نیامده: نشانی‌ها ساختگی‌اند', !/instagram\.com\/reel\/D[a-z]/.test(fs.readFileSync(__filename, 'utf8').replace(/De0KhR3k2yC/g, '')));
summary('۲۳.۸');
