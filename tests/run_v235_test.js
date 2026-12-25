/* ══ آزمونِ ۲۳.۵ — «قاعدهٔ سخت» فقط برای کارِ خودِ نویسنده، و «آخرین ایراد»ی که حل شده ══
 * ۲۵ دسامبر از دوازده دستوری که فردا بالای پرامپتِ نویسنده می‌نشست، ده تا کارِ متن نبود (تریگر، موسیقی، یوتیوب، سهمیه) و با
 * انتشارِ قسمت «اعمال شد» می‌خورد. و دو متنِ «آخرین ایراد» — ریلزِ ۱۲۹ و مجوزِ درایوِ موسیقی — روزها پس از حل‌شدن مانده بودند.
 * همهٔ داده‌ها ساختگی‌اند. راهِ واقعی تا خودِ پرامپتِ نویسنده را run_reports_test.js §ج می‌سنجد. روی ۲۳.۴ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
const { Spread } = require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, info) => {
  if (!c) { console.log('  ❌ ' + n + (info !== undefined ? ' — ' + info : '')); throw new Error('FAILED: ' + n); }
  pass++; console.log('  ✅ ' + n + (info !== undefined ? ' — ' + String(info).slice(0, 220) : ''));
};
const J = JSON.stringify;
global.__STUB = (url) => /api\.telegram\.org/.test(url) ? { code: 200, json: { ok: true, result: [] } }
  : { code: 200, json: { candidates: [{ content: { parts: [{ text: '{}' }] } }] } };
const hub = getHub_();
const sheet = () => ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
const H = 3600000, D = 24 * H;
const when = (d) => Utilities.formatDate(new Date(Date.now() - d * D), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
const V = (o) => { const v = new Array(REPORT_HEADERS.length).fill('');
  v[RC.FP - 1] = o.fp || ''; v[RC.CAT - 1] = o.cat || ''; v[RC.INSTR - 1] = o.ins === undefined ? 'این را درست کن.' : o.ins; return v; };

console.log('=== ۱) کدام یافته کارِ نویسنده است ===');
{
  const YES = [
    { fp: 'k: fidelity جملهٔ بلند ', cat: 'هرچه' }, { fp: 'k: audit variety f ', cat: 'هرچه' }, { fp: 'k: narr id leak ', cat: 'پرامپت' },
    { fp: 'k: audit special fls ', cat: 'هرچه' }, { fp: 'k: sp fidelity نقل ', cat: 'هرچه' },
    { fp: 'k: sp id leak ', cat: 'هرچه' }, { fp: 'k: truncated episode ', cat: '' }, { fp: 'x|1', cat: 'محتوا — درس‌نامه' },
    { fp: 'x|1', cat: 'سَنجهٔ محتوا' }, { fp: 'x|1', cat: 'سنجۀ محتوا' }, { fp: 'x|1', cat: 'طولِ قسمت' }, { fp: 'x|1', cat: 'گزینش' }, { fp: 'x|1', cat: 'پرامپتِ درس نامه' },
    { fp: 'k: هرچه ', cat: 'لحن', ins: 'نویسنده: پرسش را کوتاه بنویس.' }, { fp: 'x|1', cat: 'نگارش' }, { fp: 'x|1', cat: 'تنوعِ محتوا' }, { fp: 'x|1', cat: 'تکرار' }];
  const NO = [
    { cat: 'یوتیوب' }, { cat: 'موسیقی' }, { cat: 'سامانه' }, { cat: 'زمان‌بندی' }, { cat: 'لحن' }, { cat: 'درس‌نامه' }, { cat: '' }, { cat: 'منو' },
    { cat: 'دسته‌بندیِ محتوا' }, { cat: 'کیفیتِ محتوای منبع' }, { cat: 'محتواسازی' }, { cat: 'تکرارِ یافته‌ها' }, { fp: 'k: misfiled طنز ', cat: 'گزارش' },
    { fp: 'k: music unheard ', cat: 'پشتیبان' }, { cat: 'سنجهٔ محتوا', ins: 'فقط گزارش؛ قسمتِ بعد خودش درست می‌شود.' },
    { cat: 'پرامپت روایت', ins: 'کاری از شما لازم نیست — خودکار است.' }, { cat: 'محتوا', ins: 'فعلاً فقط گزارش می‌شود.' },
    { cat: 'محتوا', ins: 'فردا دوباره بسنج.' }, { cat: 'نگارش', ins: '  ' }, { cat: 'یوتیوب', ins: 'در صفحهٔ نویسنده‌ها ببین.' }];
  const badY = YES.filter(o => !orderForWriter_(V(o))), badN = NO.filter(o => orderForWriter_(V(o)));
  ok('۱.۱ هر دستورِ نگارشی می‌رسد: یافتهٔ خودِ موتور، دستهٔ نگارشی با هر اعرابی، و «نویسنده: …»', !badY.length, J(badY));
  ok('۱.۲ و هیچ یافتهٔ دیگری نه — «فقط گزارش» و «کاری لازم نیست» هم دستور نیستند', !badN.length, J(badN));
  const R = (f) => reportRow_({ reportId: 'R', at: when(0) }, Object.assign({ title: 'ت', instruction: 'کوتاه بنویس.', owner: 'مدل' }, f), 0, 'x|1');
  const a = R({ category: 'لحن', to: 'نویسنده' }), b = R({ category: 'لحن' }), c = R({ category: 'نگارش', to: 'نویسنده' }), k = R({ category: 'لحن', to: 'نویسنده', owner: 'کد' });
  ok('۱.۳ `"to": "نویسنده"`ِ ناظر، در هر دسته‌ای، به نویسنده می‌رسد؛ بی آن نه',
     orderForWriter_(a) && !orderForWriter_(b) && a[RC.CAT - 1] === 'نگارش — لحن' && c[RC.CAT - 1] === 'نگارش', a[RC.CAT - 1]);
  ok('۱.۴ و ردیفِ کد دسته‌اش عوض نمی‌شود', k[RC.CAT - 1] === 'لحن' && k[RC.STATUS - 1] === RST.NEEDS_CODE, k[RC.CAT - 1]);
}

console.log('=== ۲) صف: نوبتِ نویسنده را یافتهٔ دیگر نمی‌گیرد ===');
const sh = sheet();
{
  const F = (key, cat, pri, title, ins) => logSelfFinding_(hub, { priority: pri, category: cat, key, title, detail: 'شرح', instruction: ins || ('کارِ ' + key), owner: ROWNER_ENGINE });
  for (let i = 0; i < 14; i++) F('oth' + i, ['یوتیوب', 'موسیقی', 'زمان‌بندی'][i % 3], 'جدی', 'یافتهٔ سامانه ' + i);
  F('w1', 'پرامپت روایت', 'کم', 'جمله‌های بلند'); F('w2', 'نگارش', 'کم', 'نقل‌قولِ بی‌گوینده در درس‌نامه'); F('w3', 'محتوا', 'کم', 'پایانِ «از همه جا» نیمه‌کاره');
  const va = openInstructions_(hub, 0, ENRICH_SHOW_VARIETY).map(o => o.instruction), sp = openInstructions_(hub, 0, ENRICH_SHOW_SPECIAL).map(o => o.instruction);
  ok('۲.۱ چهارده یافتهٔ «جدی»ِ سامانه جلوی سه دستورِ «کم»ِ نگارشی را نمی‌گیرند', va.length === 2 && sp.length === 2, J([va, sp]));
  ok('۲.۲ دستورِ ناظر با کلیدِ آزاد از روی عنوانش به برنامهٔ خودش می‌رود؛ بی نام به هر دو',
     J(va.sort()) === J(['کارِ w1', 'کارِ w3']) && J(sp.sort()) === J(['کارِ w1', 'کارِ w2']), J([va, sp]));
  ok('۲.۳ عنوانی که هر دو برنامه را نام می‌برد مالِ هر دوست، و کلیدِ موتور بر عنوان مقدم است',
     orderShow_('x|1', 'درس‌نامه و «از همه جا»') === '' && orderShow_('k: sp fidelity x ', 'از همه جا') === ENRICH_SHOW_SPECIAL &&
     orderShow_('x|1', 'دَرس‌نامه ۱۲') === ENRICH_SHOW_SPECIAL);
  const s = reportSummary_(hub);
  ok('۲.۴ شمارها جدا: ۳ برای نویسنده، ۱۴ دیگر؛ در نوبت‌مانده فقط از صفِ نویسنده', s.openWriter === 3 && s.openOther === 14 && s.open === 17 && s.injectable === 3 && s.waiting === 0,
     J({ w: s.openWriter, o: s.openOther, i: s.injectable, q: s.waiting }));
  ok('۲.۵ و فهرست می‌گوید هر کدام مالِ کیست', s.openItems.filter(x => x.to === 'نویسنده').length === 3 && s.openItems.filter(x => x.to === '').length === 14);

  markInstructionsApplied_(hub, openInstructions_(hub), 'قسمت ۱', 1);
  const st = (t) => String(sh._d.find(r => String(r[RC.TITLE - 1]) === t)[RC.STATUS - 1]);
  ok('۲.۶ با انتشار فقط دستورِ نویسنده «اعمال شد» می‌خورد؛ یافتهٔ سامانه باز می‌ماند', st('جمله‌های بلند') === RST.APPLIED && st('یافتهٔ سامانه 0') === RST.NEW, st('یافتهٔ سامانه 0'));
  for (let k = 0; k < 4; k++) F('oth0', 'یوتیوب', 'متوسط', 'یافتهٔ سامانه 0');
  const row = sh._d.findIndex(r => String(r[RC.TITLE - 1]) === 'یافتهٔ سامانه 1') + 1;
  sh.getRange(row, RC.AT).setValue(when(30)); sh.getRange(row, RC.LAST_SEEN).setValue(when(30));
  const s2 = reportSummary_(hub);
  ok('۲.۷ یافتهٔ سامانه که باز دیده شد «اقدامِ قبلی جواب نداد» نیست — جدا شمرده می‌شود', s2.repeated === 0 && s2.repeatedOther === 1, J({ r: s2.repeated, o: s2.repeatedOther }));
  const rs = reportStale_(hub, 21);
  /* همان یافته، روزِ بعد با `to`: ردیفِ موجود هم به نویسنده می‌رسد. */
  const again = (to) => touchExisting_(sh, { row: sh._d.findIndex(r => String(r[RC.TITLE - 1]) === 'یافتهٔ سامانه 3') + 1, vals: sh._d.find(r => String(r[RC.TITLE - 1]) === 'یافتهٔ سامانه 3').slice() },
    { at: when(0) }, { category: 'لحن', priority: 'متوسط', title: 'یافتهٔ سامانه 3', instruction: 'جمله را کوتاه کن.', to });
  again(''); const before = openInstructions_(hub).length; again('نویسنده');
  ok('۲.۷-ب یافتهٔ موجودی که ناظر فردا با `to` علامت زد، از همان روز به نویسنده می‌رسد', before === 0 && openInstructions_(hub).length === 1 && openInstructions_(hub)[0].instruction === 'جمله را کوتاه کن.', before);
  ok('۲.۸ و درِ بسته‌شدن دارد: ۲۱ روز دیده نشد ⇒ بسته؛ تازه‌ها نه', rs.closed === 1 && st('یافتهٔ سامانه 1') === RST.CLOSED && st('یافتهٔ سامانه 2') === RST.NEW, J(rs));
}

console.log('=== ۳) خطِ روزانه ===');
{
  const keep = global.reportSummary_;
  const base = { total: 60, open: 45, openWriter: 4, openOther: 41, info: 0, applied: 0, needsCode: 0, installed: 0, repeated: 0, repeatedOther: 2, repeatedCode: 0,
    injectable: 4, waiting: 0, codeItems: [], openItems: [{ title: 'منوی بازبینیِ بانک', seen: 88, to: '' }, { title: 'جملهٔ بلند', seen: 5, to: 'نویسنده' }] };
  const run = (o) => { global.reportSummary_ = () => Object.assign({}, base, o); const h = healthCheck(); global.reportSummary_ = keep; return { p: h.problems.join('\n'), n: (h.notes || []).join('\n') }; };
  const a = run({});
  ok('۳.۱ ۴۱ یافتهٔ سامانه «صفی که خالی نمی‌شود» نیست', !/صفِ دستورهای بازبینی/.test(a.p) && /4 دستورِ باز برای نویسندهٔ قسمت‌ها/.test(a.n), a.p.slice(0, 200));
  ok('۳.۲ و پنهان هم نیست: شمار، مهلتِ بسته‌شدن و پرتکرارترین به نام', /41 یافتهٔ بازِ دیگر کارِ متنِ قسمت نیست/.test(a.n) && /21 روز دیده نشود/.test(a.n) && /«منوی بازبینیِ بانک» \(88 بار\)/.test(a.n));
  const b = run({ openWriter: 40, injectable: 12, waiting: 28 });
  ok('۳.۳ صفِ واقعیِ نویسنده هنوز هشدار می‌دهد', /صفِ دستورهای بازبینی 40 تاست/.test(b.p));
  const c = run({ repeated: 12 });
  ok('۳.۴ «تکرارشده» فقط دستورِ نویسنده را نام می‌برد', /12 یافته بیش از یک بار/.test(c.p) && /پرتکرارترین: «جملهٔ بلند»/.test(c.p) && !/یک بار[^\n]*منوی بازبینی/.test(c.p));
}

console.log('=== ۴) «آخرین ایراد» فقط تا وقتی هست ===');
{
  const W = 'ig:special:129: داورِ پیوستگی نپذیرفت';
  ok('۴.۱ ریلزی که پس از رد شدن منتشر شد، دیگر «آخرین ایراد» نیست', igLastWhy_({ lastWhy: W, done: '128,129' }) === '');
  ok('۴.۲ ولی اگر منتشر نشده بمانَد، با ساعتش می‌آید — بخشِ دوم جدا از بخشِ اول است',
     igLastWhy_({ lastWhy: W, done: '128', lastWhyAt: when(0) }).indexOf(when(0).slice(0, 10)) > 0 && /129\.2/.test(igLastWhy_({ lastWhy: 'ig:special:129.2: نشد', done: '129' })));
  ok('۴.۳ و ایرادی که مالِ یک ریلز نیست (آمار، پوشه) گم نمی‌شود', /آمار/.test(igLastWhy_({ lastWhy: 'آمار: HTTP 500', done: '1,2', lastWhyAt: when(0) })));
  global.__PROPS[PK.IG_ACCT] = J({ ig: '1', user: 'x' });
  const S = { done: '129,129.2', lastWhy: W, stats: { published: 2 }, lastAt: '2026-08-10 00:27' };
  global.__PROPS[PK.IG_STATE] = J(S);
  ok('۴.۴ خطِ اینستاگرام همان را می‌گوید', igStatus_().lastWhy === '' && !/آخرین ایراد/.test(igStatus_().line), igStatus_().line.slice(0, 120));
  global.__PROPS[PK.IG_STATE] = J(Object.assign({}, S, { order: { s: [{ n: 'الف', e: '129:1,128:2' }, { n: 'ب', e: '130:3' }] } }));
  ok('۴.۴-ب و کنارِ «امروز ۰» شمارِ درس‌های دارای ریلز هست', /امروز 0 \(درس‌های دارای ریلز: 1 از 3\)/.test(igStatus_().line), igStatus_().line.slice(0, 120));
  global.__PROPS[PK.IG_STATE] = J(Object.assign({}, S, { done: '1' }));
  ok('۴.۵ و خلاصهٔ شبِ «امروز ۰» هم: علتِ مانده می‌آید، علتِ حل‌شده نه', /آخرین ایراد: ig:special:129/.test(igDayLine_(igState_()).line) && !/آخرین ایراد/.test(igDayLine_(S).line));
  delete global.__PROPS[PK.IG_ACCT];

  const T = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd');
  const put = (o) => { global.__PROPS[PK.MR_STATE] = J(Object.assign({ kbVer: String(CFG.CODE_VERSION), prev986: 1, why981: 1, audLeft: 0, first: 1, day: T, dayN: 999 }, o)); delete global.__PROPS['MUSIC_REVIEW_LEASE']; };
  const keepUp = global.mrUpPoll_;
  put({ lastWhy: 'مجوزِ درایو لازم است' });
  ok('۴.۶ ایرادِ بی‌ساعتِ پیش از ۲۳.۵ در وضعیتِ موسیقی نمی‌آید', mrStatus_().lastWhy === '');
  global.mrUpPoll_ = () => { throw new Error('پوشه باز نشد'); };
  tgPollRun_();
  ok('۴.۷ ایرادِ همین دور ساعت می‌خورد', /پوشه باز نشد \(20/.test(mrStatus_().lastWhy), mrStatus_().lastWhy);
  global.mrUpPoll_ = () => {}; put({ lastWhy: 'upload: پوشه باز نشد', lastWhyAt: when(0.5) }); tgPollRun_();
  ok('۴.۸ دورِ سالمِ بعد آن را پاک نمی‌کند و ساعتش را هم جلو نمی‌برد', mrState_().lastWhy === 'upload: پوشه باز نشد' && mrState_().lastWhyAt === when(0.5), mrState_().lastWhyAt);
  const keepNag = global.mrNag_; global.mrNag_ = () => { throw new Error('کلِ دور افتاد'); }; put({}); tgPollRun_(); global.mrNag_ = keepNag;
  ok('۴.۸-ب دوری که وسطش می‌افتد هم ساعت می‌خورد', /کلِ دور افتاد \(20/.test(mrStatus_().lastWhy), mrStatus_().lastWhy);
  put({ lastWhy: 'پوشه باز نشد', lastWhyAt: when(1.2) });
  ok('۴.۹ و یک روز که دیده نشد، از وضعیت می‌رود', mrStatus_().lastWhy === '');
  global.mrUpPoll_ = keepUp;
}

console.log('=== ۵) منو) runSyncNow — «همگام‌سازی همین حالا» ===');
/* بدهیِ منو (MENU_DEBT). از خودِ تابعِ منو، با شیتِ منبعِ ساختگی: ردیفِ تازه به بانک می‌آید، پنجره همان شمارِ داشبورد را
 * می‌گوید، منبع دست نمی‌خورد، و فشارِ دوم چیزی را دوباره نمی‌افزاید. */
{
  const VH = ['تاریخ پردازش', 'File ID', 'نام اصلی فایل', 'نام جدید فایل', 'لینک دسترسی', 'اشخاص شناسایی شده (JSON)', '🎵 تحلیل موسیقی (JSON)',
    'اطلاعات زمانی (JSON)', 'متن پیاده‌سازی شده', 'فضا و وایب', 'تحلیل تخصصی', 'مشخصات فنی (JSON)', 'تحلیل محتوا (JSON)', 'تحلیل صوتی', 'تحلیل بصری', 'نکات حرفه‌ای', 'خلاصه اجرایی', 'وضعیت'];
  const mk = (id, rows) => { const ss = new Spread('منبع', id), s1 = ss.insertSheet('Sheet1'); rows.forEach(r => s1._d.push(r)); s1._max = 1000; global.__SS[id] = ss; return s1; };
  const T = 'گفت‌وگوی ساختگیِ آزمون دربارهٔ آشپزی و سفر، با جمله‌هایی به اندازهٔ کافی بلند تا متنِ واقعی به‌حساب بیاید. ';
  const vid = (i) => ['8/1' + i + '/2026 10:0' + i + ':00', 'SYNCVID' + i, 'o.mp4', 'n.mp4', 'https://drive.google.com/file/d/SYNCVID' + i + '/view', '[]', '{}', '{}',
    T.repeat(4) + i, 'آرام', 'تحلیلِ آزمون ' + i, '{}', J({ Genre: 'آموزشی', Main_Topic: 'موضوعِ ' + i, Key_Message: 'پیامِ آزمونیِ ' + i, Target_Audience: 'همه' }), '', '', '', T.repeat(2), 'SUCCESS'];
  CFG.SOURCES.forEach(x => { if (!global.__SS[x.id]) mk(x.id, []); });
  const V1 = mk(CFG.VIDEO_SHEET_ID, [VH, vid(1), vid(2), vid(3)]);
  const before = J(V1._d);
  const rowsOf = () => TAXONOMY.map(t => t.title).concat([MISC_TITLE]).reduce((n, t) => { const x = hub.getSheetByName(t); return n + (x && x.getLastRow() > 1 ? x.getLastRow() - 1 : 0); }, 0);
  const said = []; global.__UI = { alert: (m) => said.push(String(m)), ButtonSet: { OK: 1 } };
  runSyncNow(); const n1 = rowsOf(); runSyncNow(); const n2 = rowsOf();
  ok('۵.۱ سه ویدئوی تازه به بانک آمد و پنجره همان شمار را گفت', n1 === 3 && /همگام‌سازی انجام شد/.test(said[0]) && /ویدیو: 3\b/.test(said[0]) && /عکس: 0\b/.test(said[0]), J([n1, said[0].slice(0, 80)]));
  ok('۵.۲ فشارِ دوم چیزی را دوباره نمی‌افزاید', n2 === 3 && /ویدیو: 3\b/.test(said[1]), n2);
  ok('۵.۳ شیتِ منبع دست نخورد', J(V1._d) === before);
  V1._d.push(vid(4)); runSyncNow();
  ok('۵.۴ و ردیفِ تازه همان دکمه می‌آید', rowsOf() === 4 && /ویدیو: 4\b/.test(said[2]), rowsOf());
  global.__UI = null; const log = console.log, out = []; console.log = (m) => out.push(String(m)); runSyncNow(); console.log = log;
  ok('۵.۵ بی پنجره هم همان متن را می‌گوید', out.some(x => /ویدیو: 4\b/.test(x)));
}

console.log('=== ۶) قراردادِ ناظر (v120) ===');
{
  const p = fs.readFileSync('docs/prompts/_PROMPT-monitor-v120.md', 'utf8'), hist = fs.readFileSync('docs/prompts/monitor_history.md', 'utf8');
  ok('۶.۱ برای نسخهٔ موتور 23.5 است و قراردادِ `to` و شمارهای تازه را دارد', /> برای نسخهٔ موتور: 23\.5/.test(p) && /"to":"نویسنده"/.test(p) && /`openWriter`/.test(p) && /`repeatedOther`/.test(p));
  ok('۶.۲ وارسیِ `menu` دیگر کاری نمی‌خواهد که ابزارش نیست', /بدهیِ آزمون کارِ این سشن نیست/.test(p) && !/یک بدهیِ منو را با آزمونِ واقعی پرداختی/.test(p) && !/یک بدهی در روز/.test(p) &&
     !/`MENU_DEBT` را بردار/.test(p) && !/بدهی پرداخت شد/.test(CFG.MONITOR_CHECKS.find(x => x.key === 'menu').title), CFG.MONITOR_CHECKS.find(x => x.key === 'menu').title);
  ok('۶.۳ «غیرِ کد یعنی در پرامپتِ نوشتن اعمال می‌شود» دیگر در دستور نیست', !/مالکِ \*\*غیرِ\*\* «کد» \+ `instruction`/.test(p));
  ok('۶.۴ و یادداشتِ ۱۱۴ گم نشد', !/تغییرِ نسخهٔ ۱۱۴/.test(p) && /تغییرِ نسخهٔ ۱۱۴/.test(hist));
}

console.log('\n✅ هر ' + pass + ' سنجهٔ ۲۳.۵ گذشت.');
