/* ══ آزمونِ ۲۳.۶ — قسمتی که پیش از سپیده مُرد یا «کم آمد»، همان ساعت دوباره؛ و دفتری که می‌چرخد ══
 * ۲۶ دسامبر هر دو قسمت دیر و بی غنی‌سازیِ اینترنتی رسیدند: درس‌نامه ۰۵:۰۸ سرِ سقفِ شش دقیقه مُرد و تا ۰۸:۰۲ کسی سراغش نرفت؛
 * «از همه جا» ۰۴:۰۸ در دستهٔ اول کم آورد و دستهٔ بعدی ۰۷:۰۷ امتحان شد. و سهمِ روزانهٔ دفترِ درخواست‌ها از ۲۱ دسامبر همان هشت
 * ردیف بود، با ۷۱ سطرِ «سنجیده نشده» در ایمیل. همه با خودِ `produceEpisode`/`produceSpecialEpisode`؛ داده‌ها ساختگی. روی ۲۳.۵ سرخ است. */
process.env.TEST_NOW = '2026-08-18T04:07:00Z';                       // ۰۴:۰۷ — ساعتِ آماده‌سازی (بدَلِ `formatDate` منطقهٔ زمانی ندارد)
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary, quiet, buildSources, installStub, syncAll } = L;
const { Spread } = require('./lib/mock.js');
const fs = require('fs');
const J = JSON.stringify, V = ENRICH_SHOW_VARIETY, S = ENRICH_SHOW_SPECIAL;

/* ── ساعتی که جلو می‌رود، تریگری که مهلتش را نگه می‌دارد، و اجرایی که می‌میرد ── */
let shift = 0; const B = Date;
global.Date = class extends B { constructor(...a) { if (a.length) super(...a); else super(B.now() + shift); } static now() { return B.now() + shift; } };
const setClock = (iso) => { shift = 0; shift = B.parse(iso) - B.now(); };
ScriptApp.newTrigger = (fn) => { const t = { ms: 0, getHandlerFunction: () => fn };
  const b = { timeBased: () => b, after: (ms) => { t.ms = ms; return b; }, create: () => { if (global.__TRIG_FULL) throw new Error('too many triggers'); global.__TRIGGERS.push(t); return t; } };
  ['everyHours', 'everyMinutes', 'atHour', 'nearMinute', 'everyDays', 'inTimezone', 'forSpreadsheet', 'onOpen'].forEach(k => { b[k] = () => b; }); return b; };
const trig = (fn) => global.__TRIGGERS.filter(t => t.getHandlerFunction() === fn);
const P = () => global.__PROPS, guard = (k) => (JSON.parse(P()[PK.EP_GUARD] || '{}')[k] || {});
/** اجرای تازهٔ Apps Script: حافظه خالی، ساعت جلو. */
const fresh = (min) => { shift += (min || 0) * 60000; RUN_STACK_.length = 0; if (typeof RUN_PREV_ !== 'undefined') Object.keys(RUN_PREV_).forEach(k => delete RUN_PREV_[k]); RUN_CUR_ = ''; };
const KILL = new Error('KILL');
/** اجرایی که سرِ شش دقیقه کشته می‌شود نه `catch` را می‌دود و نه `finally` را. پرتابی که یک `try` محلی بلعید، سرِ مرحلهٔ بعد دوباره می‌آید
 *  و مرحله همان می‌ماند که مرگ رویش افتاد. */
function killedAt(stage, run) {
  const keep = {}, off = ['epWriteGuardEnd_', 'runExit_'], st = runStage_, log = logLine_; let dead = false;
  off.forEach(k => { keep[k] = global[k]; global[k] = () => {}; });
  global.logLine_ = (m) => { if (!dead) log(m); };
  global.runStage_ = (n) => { if (dead) throw KILL; st(n); if (String(n).indexOf(stage) !== -1) { dead = true; throw KILL; } };
  const un = quiet(); let died = false;
  try { run(); } catch (e) { died = e === KILL; } finally { un(); global.runStage_ = st; global.logLine_ = log; off.forEach(k => { global[k] = keep[k]; }); }
  return died;
}
const hush = (f) => { const un = quiet(); try { return f(); } finally { un(); } };
const outs = []; { const co = calOutcome_; global.calOutcome_ = (k, m, w) => { outs.push([k, m, String(w || '')]); return co(k, m, w); }; }

/* ── منبعِ ساختگی: ویدئوی تکی برای «از همه جا»، قطعه‌قطعه برای درس‌نامه (الگوی run_enrich_test) ── */
const POOL = ('نقدینگی تورم بهره ارز سهام نمودار کندل روند حجم سفارش ریسک سرمایه بازده پرتفوی نوسان شکست مقاومت حمایت واگرایی همگرایی الگو مثلث ' +
  'پرچم کانال میانگین متحرک شاخص قدرت نسبی موج شمارش تحلیل بنیادی ترازنامه سود زیان جریان نقدی ارزشگذاری ضریب قیمت درآمد رشد بدهی دارایی').split(' ');
const LESSON = n => 'دقیقهٔ ' + n + '. مدرس مفهوم را تعریف می‌کند و مثال می‌زند. ' + Array.from({ length: 260 }, (_, i) => POOL[(n * 37 + i * 11) % POOL.length]).join(' ') + '.';
const VIDS = fs.readFileSync('tests/fixtures/videos.jsonl', 'utf8').trim().split('\n').map(l => JSON.parse(l));
const VH = ['تاریخ پردازش','File ID','نام اصلی فایل','نام جدید فایل','لینک دسترسی','اشخاص شناسایی شده (JSON)','🎵 تحلیل موسیقی (JSON)','اطلاعات زمانی (JSON)',
  'متن پیاده‌سازی شده','فضا و وایب','تحلیل تخصصی','مشخصات فنی (JSON)','تحلیل محتوا (JSON)','تحلیل صوتی','تحلیل بصری','نکات حرفه‌ای','خلاصه اجرایی','وضعیت'];
function seed() {
  global.__SS = {}; global.__PROPS = {}; global.__FOLDERS = {}; global.__FILES = []; global.__TRIGGERS.length = 0; outs.length = 0;
  global._ssCache = null; global.__hdrCache = null; fresh(0);
  CFG.ENRICH_ENABLED = true; CFG.SERIES_AUTO_CAT_TRUST = true;
  buildSources([{ fid: 'A', name: 'MabaniTahlilBazar_Ostad', parts: 3, chunks: 11, textFn: LESSON }, { fid: 'B', name: 'دورهٔ نویسندگی', parts: 3, chunks: 10, textFn: LESSON }]);
  const ss = new Spread('s', CFG.VIDEO_SHEET_ID), sh = ss.insertSheet('S1'); sh._d.push(VH.slice());
  for (let i = 0; i < 40; i++) sh._d.push(['10/18/2025 ' + String(i % 24).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0') + ':00', 'VID' + i, 'o', 'n',
    'https://drive.google.com/file/d/VID' + i + '/view', '[]', '{}', '{}', VIDS[i % VIDS.length].transcript + ' ' + LESSON(i), VIDS[i % VIDS.length].vibe, VIDS[i % VIDS.length].expert, '{}',
    J({ Genre: 'مالی، ترید', Main_Topic: 'موضوعِ شمارهٔ ' + i, Key_Message: 'پیامِ کلیدیِ به‌قدر کافی بلندِ شمارهٔ ' + i + ' برای گرفتنِ امتیازِ لازم در سنجه‌ها.' }),
    '', '', '', ('خلاصهٔ اجراییِ شمارهٔ ' + i + ' با جزئیاتِ کافی. ').repeat(3), 'SUCCESS']);
  sh._max = 1000; global.__SS[CFG.VIDEO_SHEET_ID] = ss;
  // schemaی داور همه را رشته می‌خواهد؛ بدَلِ پیش‌فرض `isCourse` را بولی می‌داد و صافیِ سخت‌گیر می‌انداختش
  L.setJudge(es => ({ verdicts: es.map((e, i) => ({ key: e.key, isCourse: 'بله', score: '85', kindOfContent: 'دورهٔ آموزشی', about: 'آموزشِ گام‌به‌گامِ مفهوم‌های تحلیل بازار با مثال و تمرین.', topic: 'تحلیل بازار',
    category: 'مالی، ترید و اقتصاد', level: 'میانی', related: '', orderHint: String(i + 1), why: 'متن مفهوم تعریف می‌کند.' })) }));
  installStub(); const base = global.__STUB;
  global.__STUB = (url, body) => { const r = base(url, body); try { const t = r.json.candidates[0].content.parts[0], o = JSON.parse(t.text);
    if (o && o.sections) { o.sections.forEach((x, i) => { x.narration = 'بخشِ ' + (i + 1) + '. ' + 'روایتِ کاملِ این بخش با جزئیات و توضیحِ گام‌به‌گامِ همان محتوای منبع. '.repeat(30); }); t.text = J(o); } } catch (e) {} return r; };
  hush(() => { syncAll(60); judgeSeries(false, Date.now() + 60000); });
}

/* ── دسته‌ها: هر تلاش یک دستهٔ قفل، بعد ترکیب، بعد هیچ — مثلِ خودِ `pickCategory_` ── */
const LOCK = CFG.CAT_LOCK, realPick = pickCategory_; let have = {};
const item = (c, i) => ({ id: c + i, cat: c, row: i + 2, score: 5, kind: 'ویدیو', topic: 'موضوعِ ' + c + i, msg: '', summary: '', body: '', genre: '' });
const fake = () => { const skip = vgSkipNow_(), c = LOCK.filter(x => skip.indexOf(x) === -1 && have[x] !== null)[0];
  const mk = (t, n, o) => Object.assign({ title: t, items: Array.from({ length: n }, (_, i) => item(t, i)), refs: [], others: [], freshCount: n }, o);
  if (c) return have[c] === 'real' ? realPick(getHub_()) : mk(c, have[c]);
  return skip.indexOf(SCI_COMBINE_KEY) === -1 && have.mix !== undefined ? mk(LOCK[0], have.mix, { combined: true, members: LOCK.slice(0, 2) }) : (have.after ? mk(have.after, 1) : null); };
const mails = (k) => JSON.parse(P()[PK.MAIL_QUEUE] || '[]').filter(x => x.kind === k);
/** صبحِ کامل: تا وقتی تریگرِ تلاشِ دوباره هست، سرِ مهلتش بزن. ⇒ نتیجهٔ هر اجرا */
function morning(first) { const out = [], go = (f) => out.push(Object.assign({}, hush(f), { mail: mails('variety-few').length })); go(first);
  for (let i = 0; i < 12 && trig('produceEpisodeRetry').length; i++) { fresh(trig('produceEpisodeRetry')[0].ms / 60000 + 1); go(produceEpisodeRetry); } return out; }

console.log('=== ۱) «کم آمد» ⇒ دستهٔ بعدی همان دقیقه، تا ترکیب ===');
{
  seed(); setClock('2026-08-18T04:07:00Z'); global.pickCategory_ = fake;
  have = { [LOCK[0]]: 2, [LOCK[1]]: 3, [LOCK[2]]: 'real' };
  const r = morning(prepareEpisode), last = r[r.length - 1], st = JSON.parse(P()[PK.PENDING] || '{}'), at = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'HH:mm');
  ok('۱.۱ دو دسته کم آورد و دستهٔ سوم همان صبح قسمت ساخت — پیش از ۰۴:۲۰، نه ۰۸:۴۱', r.length === 3 && r[0].chain === 1 && r[1].chain === 2 && last.ok === true && at < '04:20', J([r.map(x => x.reason || 'ok'), at]));
  ok('۱.۲ پس غنی‌سازی از دست نرفت: قسمت منتظرِ پاسخِ وب است', st.phase === 'enrich' && st.epNum === last.episode, st.phase);
  ok('۱.۳ هیچ «ساخته نشد»ی در صفِ ایمیل نیست — در میانهٔ راه هم نه — و هیچ تلاشِ مانده‌ای', r.every(x => !x.mail) && !trig('produceEpisodeRetry').length && trig('produceEpisodeContinue').length === 1);
  ok('۱.۴ تقویم در میانهٔ راه «دستهٔ بعدی همین حالا» گفت', outs.length === 2 && outs.every(o => o[1] === false && /دستهٔ بعدی همین حالا/.test(o[2])), J(outs[0]));
  /* هیچ دسته‌ای نرسید */
  seed(); setClock('2026-08-18T04:07:00Z');
  have = { [LOCK[0]]: 2, [LOCK[1]]: 3, [LOCK[2]]: 1, [LOCK[3]]: 0, mix: 3 };
  const f = morning(prepareEpisode), m = mails('variety-few'), key = PK.EP_MADE_DAY + '_cu_' + V;
  ok('۱.۵ هر چهار دسته و بعد ترکیب، هر کدام یک بار؛ ترکیب آخرین حلقه است', f.length === 5 && f.map(x => x.cat).join() === LOCK.concat(LOCK[0]).join() && f[4].chain === 0 && P()[key] === '2026-08-18|4', J(f.map(x => [x.cat, x.chain])));
  ok('۱.۶ یک خبر، با شمارِ هر پنج دسته', m.length === 1 && LOCK.every((c, i) => m[0].body.indexOf(c + ' ' + [2, 3, 1, 0][i]) !== -1) && m[0].body.indexOf(SCI_COMBINE_KEY + ' 3') !== -1, m[0] && m[0].body);
  ok('۱.۷ و تقویم همان شمارها را می‌گوید', LOCK.every(c => outs[4][2].indexOf(c) !== -1) && !/همین حالا/.test(outs[4][2]), outs[4][2]);
  ok('۱.۸ نگهبانِ نوشتن برداشته است و شمارش صفر', !guard(V + ':write').armed && !guard(V + ':write').n);
  P()[PK.EP_LAST] = J({ episode: 1, at: '2026-08-15 07:00' });
  const cu = []; for (let h = 8; h < 14; h++) { fresh(0); const c = hush(() => epCatchUp_({ hour: h, today: '2026-08-18' })); if (c.length) { cu.push(h); hush(produceEpisodeRetry); } }
  ok('۱.۹ درِ ساعتی هنوز همان دو نوبتِ خودش را دارد، نه بیشتر', cu.length === 2, J(cu));
  ok('۱.۱۰ و خبر همان یکی می‌ماند', mails('variety-few').length <= 1 && outs[outs.length - 1][1] === false && /کمتر از ۴ عضو/.test(outs[outs.length - 1][2]), outs[outs.length - 1][2]);
  /* دو دسته نامزد نداشت و ترکیب هم کم آمد: باز همان یک خبر، نه یک تلاشِ بی‌موردِ دیگر */
  seed(); setClock('2026-08-18T04:07:00Z'); have = { [LOCK[0]]: 2, [LOCK[1]]: null, [LOCK[2]]: null, [LOCK[3]]: 3, mix: 3 };
  const g = morning(prepareEpisode);
  ok('۱.۱۰-ب ترکیب با نامِ یکی از همان دسته‌ها می‌آید و باز آخرین حلقه است', g.length === 3 && g[2].reason === 'few' && g[2].chain === 0 && g[2].mail === 1, J(g.map(x => [x.reason, x.chain, x.mail])));
  seed(); setClock('2026-08-18T04:07:00Z'); have = { [LOCK[0]]: 2, [LOCK[1]]: null, [LOCK[2]]: null, [LOCK[3]]: 3 };
  const g2 = morning(prepareEpisode), m2 = mails('variety-few');
  ok('۱.۱۰-پ ترکیب هم نامزد نداشت ⇒ «هیچ» آخرِ زنجیره است و خبر با شمارها باز می‌رود', g2.length === 3 && g2[2].reason === 'nothing' && m2.length === 1 && m2[0].body.indexOf(LOCK[0] + ' 2 · ' + LOCK[3] + ' 3') !== -1 && outs[outs.length - 1][2].indexOf(LOCK[3] + ' 3') !== -1, J([g2.map(x => x.reason), m2.map(x => x.body)]));
  /* مرزها */
  const once = (h, run, pre) => { seed(); setClock('2026-08-18T04:07:00Z'); have = h; if (pre) pre(); const r1 = hush(run); return [r1, trig('produceEpisodeRetry').length, mails('variety-few')]; };
  const man = once({ [LOCK[0]]: 2 }, () => produceEpisode({ manual: true }));
  ok('۱.۱۱ اجرای دستی زنجیره نمی‌سازد و وعدهٔ «درِ ساعتی» نمی‌دهد', man[0].reason === 'few' && man[1] === 0 && man[2].length === 1 && !/درِ ساعتی/.test(man[2][0].body), man[2][0].body);
  const skipAll = () => LOCK.concat(SCI_COMBINE_KEY).forEach(c => vgSkipAdd_(c));
  const out1 = once({ after: 'طنز و سرگرمی' }, prepareEpisode, skipAll);
  ok('۱.۱۲ دستهٔ بیرون از «فقط علمی» زنجیره نمی‌سازد', out1[0].cat === 'طنز و سرگرمی' && out1[0].chain === 0 && out1[1] === 0);
  const none = once({}, prepareEpisode, skipAll);
  ok('۱.۱۳ هیچ دسته‌ای نماند ⇒ نه تلاشی و نه نگهبانی می‌ماند، و بی شمار خبرِ «کم آمد» هم نه', none[0].reason === 'nothing' && none[1] === 0 && !guard(V + ':write').armed && !none[2].length);
  CFG.EP_FEW_CHAIN = false; const off = once({ [LOCK[0]]: 2 }, prepareEpisode); CFG.EP_FEW_CHAIN = true;
  ok('۱.۱۴ خاموش ⇒ همان رفتارِ ۲۳.۵', off[0].chain === 0 && off[1] === 0 && off[2].length === 1);
  /* بی زنجیره، هر تلاشِ «کم» خبرِ خودش را می‌گذارد: باز یکی می‌ماند، با شمارِ همهٔ دسته‌های آزموده؛ و اگر بعد ساخته شد، برداشته می‌شود */
  seed(); setClock('2026-08-18T04:07:00Z'); CFG.EP_FEW_CHAIN = false; have = { [LOCK[0]]: 2, [LOCK[1]]: 3, [LOCK[2]]: 'real' };
  hush(prepareEpisode); fresh(180); hush(produceEpisodeRetry); const two = mails('variety-few');
  ok('۱.۱۵ دو تلاشِ «کم» یک خبر است، با هر دو شمار', two.length === 1 && two[0].body.indexOf(LOCK[0] + ' 2') !== -1 && two[0].body.indexOf(LOCK[1] + ' 3') !== -1, two.map(x => x.body).join(' / '));
  mailQueue_('other', 'خبرِ دیگر', 'می‌ماند'); fresh(90); const late = hush(produceEpisodeRetry); CFG.EP_FEW_CHAIN = true;
  ok('۱.۱۶ و وقتی تلاشِ بعدی قسمت ساخت، «ساخته نشد» از ایمیلِ روزانه بیرون می‌رود و خبرِ دیگر می‌ماند', late.ok === true && !mails('variety-few').length && mails('other').length === 1);
  global.pickCategory_ = realPick;
}

console.log('=== ۲) درس‌نامه‌ای که وسطِ نوشتن کشته شد ===');
{
  seed(); setClock('2026-08-18T05:02:00Z');
  const died = killedAt('فشرده‌سازی', prepareSpecialEpisode), g = guard(S + ':write'), t = trig('produceSpecialEpisodeRetry');
  ok('۲.۱ پیش از مرگ تلاشِ دوبارهٔ هفت‌دقیقه‌ای را گذاشته بود', died && g.armed > 0 && t.length === 1 && t[0].ms >= 400000 && t[0].ms <= 480000, J([died, t.map(x => x.ms)]));
  ok('۲.۲ و هیچ قسمتی «ساخته‌شده» یا «در جریان» نیست', !P()[PK.SP_PENDING] && !P()[PK.SP_EP_NUM]);
  fresh(t[0].ms / 60000); const r = hush(produceSpecialEpisodeRetry), st = JSON.parse(P()[PK.SP_PENDING] || '{}');
  ok('۲.۳ اجرای دوباره همان صبح نوشت و غنی‌سازی سرِ جایش است', r.ok === true && st.phase === 'enrich' && st.epNum === r.episode, J([r.reason || r.episode, st.phase, nowStr_()]));
  ok('۲.۴ نگهبان برداشته، تریگرش هم؛ فقط ادامهٔ عادی مانده', !guard(S + ':write').armed && !guard(S + ':write').n && !trig('produceSpecialEpisodeRetry').length && trig('produceSpecialContinue').length === 1);
  const es = epGuardStatus_();
  ok('۲.۵ خطِ روزانه کشته‌شدن را با ساعت و مرحلهٔ واقعی می‌گوید، بی ایراد', es.ok === true && es.kills30 === 1 && /نوشتنِ «درس‌نامه» در مرحلهٔ «فشرده‌سازی» \(2026-08-18 05:02\)/.test(es.line) && !/هیچ اجرایی کشته نشد/.test(es.line), es.line);
  ok('۲.۶ و «اجرای ناتمام» دیگر برای کاری که جبران شد هشدار نمی‌دهد', runStuck_(Date.now() + 3600000).items.length === 0, runStuck_(Date.now() + 3600000).line);
  /* سه مرگ در یک روز ⇒ دست می‌کشد */
  seed(); setClock('2026-08-18T05:02:00Z'); let n = 0;
  killedAt('فشرده‌سازی', prepareSpecialEpisode);
  for (; n < 8 && trig('produceSpecialEpisodeRetry').length; n++) { fresh(8); killedAt('فشرده‌سازی', produceSpecialEpisodeRetry); }
  const e3 = epGuardStatus_();
  ok('۲.۷-الف هر مرگ با ساعت و مرحلهٔ خودش ثبت شد', J(epKills_().map(x => [x.at.slice(11), x.phase])) === J([['05:02', 'فشرده‌سازی'], ['05:10', 'فشرده‌سازی'], ['05:18', 'فشرده‌سازی']]), J(epKills_()));
  ok('۲.۷ اجرایی که هر بار می‌میرد چرخه نمی‌شود: پس از سه بار دست می‌کشد و ایراد می‌گوید', n === 3 && e3.ok === false && /نوشتنِ «درس‌نامه» 3 بار پیاپی ناتمام ماند/.test(e3.line), J([n, e3.line]));
  setClock('2026-08-19T05:02:00Z'); fresh(0); const nd = hush(prepareSpecialEpisode);
  ok('۲.۸ فردا از نو: شمارِ دیروز نگهبان را نمی‌بندد', nd.ok === true && epGuardStatus_().gaveUp.length === 0);
  seed(); setClock('2026-08-18T05:02:00Z'); killedAt('فشرده‌سازی', prepareSpecialEpisode); fresh(8); killedAt('فشرده‌سازی', produceSpecialEpisodeRetry); fresh(8); killedAt('فشرده‌سازی', produceSpecialEpisodeRetry);
  global.__TRIGGERS.length = 0; setClock('2026-08-19T05:02:00Z'); fresh(0); const carried = guard(S + ':write').n; killedAt('فشرده‌سازی', prepareSpecialEpisode); const today = guard(S + ':write');
  ok('۲.۸-ب و مرگ‌های دیروز سهمِ امروز را نمی‌خورند: امروز هم تلاشِ دوباره دارد', carried === 2 && today.armed > 0 && today.n === 0 && trig('produceSpecialEpisodeRetry').length === 1, J([carried, today]));
  P()[PK.EP_KILLS] = J([1, 5, 9, 14].map(d => ({ at: Utilities.formatDate(new Date(Date.now() - d * 86400000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'), show: S, phase: d < 10 ? 'فشرده‌سازی' : 'نوشتن' })));
  const many = epGuardStatus_();
  ok('۲.۹ چهار مرگ در ۳۰ روز ایراد است، حتی وقتی هر بار جبران شد', many.ok === false && many.kills30 === 4 && /بیشتر در «فشرده‌سازی»/.test(many.line), many.line);
  P()[PK.EP_KILLS] = J([{ at: '2026-06-01 05:02', show: S, phase: 'نوشتن' }]);
  ok('۲.۱۰ و مرگِ کهنه شمرده نمی‌شود', epGuardStatus_().kills30 === 0);
}

console.log('=== ۳) مرگ در جاهای باریک، و خطا ===');
{
  /* پیش از خواندنِ هاب */
  seed(); setClock('2026-08-18T04:07:00Z');
  ok('۳.۱ نگهبان پیش از نخستین مرحلهٔ «از همه جا» هم هست', killedAt('برداشتِ گزارش‌ها', prepareEpisode) && trig('produceEpisodeRetry').length === 1 && guard(V + ':write').armed > 0);
  fresh(8); const r1 = hush(produceEpisodeRetry);
  ok('۳.۲-الف و پس از ساخت نه شمارِ مرگ می‌ماند و نه «اجرای ناتمام»', !guard(V + ':write').n && !guard(V + ':write').armed && runStuck_(Date.now() + 3600000).items.length === 0, runStuck_(Date.now() + 3600000).line);
  ok('۳.۲ و همان صبح ساخته شد', r1.ok === true && JSON.parse(P()[PK.PENDING]).phase === 'enrich' && /نوشتنِ «از همه جا از همه رنگ» در مرحلهٔ «برداشتِ گزارش‌ها»/.test(epGuardStatus_().line), epGuardStatus_().line);
  /* میانِ شمارهٔ قسمت و ذخیرهٔ «در جریان»: شماره ثبت شده بود و قسمتی در کار نبود */
  [[prepareEpisode, produceEpisodeRetry, 'produceEpisodeRetry', PK.PENDING, PK.EP_NUM, '۳.۳ «از همه جا»', '2026-08-18T04:07:00Z'],
   [prepareSpecialEpisode, produceSpecialEpisodeRetry, 'produceSpecialEpisodeRetry', PK.SP_PENDING, PK.SP_EP_NUM, '۳.۴ درس‌نامه', '2026-08-18T05:02:00Z']].forEach(([prep, retry, fn, pk, num, name, iso]) => {
    seed(); setClock(iso); const died = killedAt('درخواستِ غنی‌سازی', prep), ep = P()[num], had = trig(fn).length; fresh(8);
    const rs = renderAudioStep_, rss = renderSpecialAudioStep_; let went = 0; global.renderAudioStep_ = global.renderSpecialAudioStep_ = () => { went++; return { ok: true, cont: true }; };
    const r = hush(retry); global.renderAudioStep_ = rs; global.renderSpecialAudioStep_ = rss;
    ok(name + ': مرگ پس از شمارهٔ قسمت ⇒ همان قسمت ادامه پیدا می‌کند، نه «امروز ساخته شده»', died && had === 1 && ep === '1' && went === 1 && r.reason !== 'already-today' && JSON.parse(P()[pk]).epNum === 1, J([died, had, ep, went, r]));
  });
  /* خطا، نه مرگ */
  seed(); setClock('2026-08-18T04:07:00Z'); const gt = geminiText_, rs0 = runStage_; let writing = false;
  global.runStage_ = (n) => { rs0(n); writing = /نوشتنِ قسمتِ/.test(n); }; global.geminiText_ = function () { if (writing) throw new Error('HTTP 500'); return gt.apply(this, arguments); };
  global.pickCategory_ = realPick; let thrown = 0, runs = 0; const go = (f) => { runs++; try { hush(f); } catch (e) { thrown++; } };
  go(prepareEpisode); const a1 = trig('produceEpisodeRetry').length, g1 = guard(V + ':write');
  ok('۳.۵ با خطا هم هفت دقیقه بعد دوباره می‌رود', a1 === 1 && /HTTP 500/.test((g1.err || {}).msg), J(g1.err));
  while (runs < 9 && trig('produceEpisodeRetry').length) { fresh(8); go(produceEpisodeRetry); }
  const ef = epGuardStatus_(); global.geminiText_ = gt; global.runStage_ = rs0;
  ok('۳.۶ «کشته شد» شمرده نمی‌شود، علتش نوشته می‌شود، و پس از سه بار بس است', runs === 4 && thrown === 4 && ef.kills30 === 0 && !ef.kills.length && /با خطا ایستاد/.test(ef.line) && /HTTP 500/.test(ef.line) && ef.ok === false, J([runs, ef.line]));
}

console.log('=== ۴) راه‌هایی که نباید به نگهبان دست بزنند ===');
{
  const untouched = () => !guard(V + ':write').armed && P()[PK.EP_GUARD] === undefined;
  seed(); setClock('2026-08-18T04:07:00Z'); const cg = calGate_; global.calGate_ = () => ({ ok: false, why: 'تعطیل' });
  ok('۴.۱ روزِ تعطیلِ تقویم', hush(prepareEpisode).reason === 'calendar' && untouched() && !trig('produceEpisodeRetry').length); global.calGate_ = cg;
  const lk = LockService.getScriptLock; LockService.getScriptLock = () => ({ tryLock: () => false, releaseLock() {} });
  const b = hush(prepareEpisode); LockService.getScriptLock = lk;
  ok('۴.۲ قفلِ گرفته: تلاشِ `busyRetry_` سرِ جایش می‌ماند', b.reason === 'busy' && trig('produceEpisodeRetry').length === 1 && untouched());
  global.__TRIGGERS.length = 0; P()[PK.PENDING] = '{}'; const rs = renderAudioStep_; global.renderAudioStep_ = () => ({ ok: true });
  hush(prepareEpisode); global.renderAudioStep_ = rs; delete P()[PK.PENDING];
  ok('۴.۳ قسمتِ در جریان', untouched());
  const mt = epMadeToday_; global.epMadeToday_ = () => true; const d = hush(prepareEpisode); global.epMadeToday_ = mt;
  ok('۴.۴ امروز ساخته شده', d.reason === 'already-today' && untouched());
  const mk5 = killedAt('سردبیری', () => produceEpisode({ manual: true }));
  ok('۴.۵ اجرای دستی نگهبان نمی‌گذارد: اگر وسطش مُرد، خودش بی خبر دوباره راه نمی‌افتد', mk5 && untouched() && !trig('produceEpisodeRetry').length, J([mk5, P()[PK.EP_GUARD]]));
  seed(); setClock('2026-08-18T04:07:00Z'); const tr = trigAfterRoomy_; global.trigAfterRoomy_ = (fn, ms) => { if (/Retry/.test(fn)) throw new Error('too many triggers'); return tr(fn, ms); };
  const nf = hush(prepareEpisode); global.trigAfterRoomy_ = tr;
  ok('۴.۶ سقفِ تریگر پر است ⇒ بی نگهبان، ولی قسمت ساخته می‌شود', nf.ok === true && !guard(V + ':write').armed);
}

const wipeReq = () => Object.keys(P()).filter(k => k.indexOf(PK.REQ_CHECKS) === 0).forEach(k => { delete P()[k]; });   // ۲۳.۷: دفتر چند خانه دارد
console.log('=== ۵) دفترِ درخواست‌ها می‌چرخد و متنش همراهش است ===');
{
  const day = (n) => setClock(new B(B.parse('2026-08-18T06:08:00Z') + n * 86400000).toISOString());
  const id = (d, i) => 'R-2026' + d + '-' + String(i).padStart(2, '0');
  const mk = (d, i, o) => Object.assign({ id: id(d, i), ask: 'خواستهٔ ' + d + '/' + i, done: 'شمارِ خطا صفر', how: '_STATUS.json → سنجه', ver: '1.0' }, o);
  const defs = []; for (let i = 1; i <= 40; i++) defs.push(mk('0701', i));
  for (let i = 1; i <= 6; i++) defs.push(mk('0705', i, { how: 'docs/renders.json → qa' }));
  defs.push(mk('0701', 90, { owner: true }), mk('0701', 91, { closed: true }), mk('0701', 92, { ver: '99.0' }), mk('0816', 1), mk('0817', 1), mk('0818', 1));
  wipeReq(); global.reqDefs_ = () => ({ ok: true, list: defs });
  const bad = [id('0701', 1), id('0701', 2), id('0701', 3)], cant = [4, 5, 6, 7, 8, 9].map(i => id('0701', i));
  day(-4); reqIngest_({ requests: bad.map(x => ({ id: x, verdict: 'نادرست', evidence: 'باز ۵ تاست' })).concat(cant.map(x => ({ id: x, verdict: 'نشد', evidence: 'شاهد پیدا نشد' }))) });
  day(-3); reqIngest_({ requests: [{ id: id('0701', 40), verdict: 'درست', evidence: 'یک روز دیده شد' }] }); day(0); const s = reqStatus_();
  ok('۵.۱ سهمِ امروز: دو «نادرست»، ردیفی که روزِ دومش مانده، دو درخواستِ تازه، و بقیه از آن‌ها که بیش از همه منتظر مانده‌اند — نه دوباره همان «نشد»ها',
     s.today.length === CFG.REQ_DAY_MAX && s.today.filter(x => bad.indexOf(x) !== -1).length === 2 && s.today[2] === id('0701', 40) && s.today[3] === id('0818', 1) && s.today[4] === id('0817', 1) && !s.today.some(x => cant.indexOf(x) !== -1), J(s.today));
  ok('۵.۲ ردیفی که شاهدش فقط در ریپوست به ناظر داده نمی‌شود و سهمِ جدا دارد', s.todayRepo.length === CFG.REQ_REPO_DAY_MAX && s.todayRepo.every(x => /0705/.test(x)) && !s.today.some(x => /0705/.test(x)));
  ok('۵.۳ بسته و در راهِ نصب در هیچ سهمی نیست، و کارِ صاحبِ برنامه هم جز در نوبتِ هفتگیِ خودش (۲۴.۳) نه', !s.today.concat(s.todayRepo).some(x => [90, 91, 92].some(n => x === id('0701', n))));
  /* سی روز با ناظری که از هر هشت، سه تا را نمی‌تواند بسنجد */
  const turn = {}, mine = []; let rep = 0, prev = [], lines = 0;
  for (let d = 0; d < 30; d++) { day(d); const q = reqStatus_(); q.today.forEach(x => { turn[x] = (turn[x] || 0) + 1; });
    if (q.today.indexOf(id('0701', 90)) !== -1) mine.push([d, q.today.indexOf(id('0701', 90)), q.today.length]);
    if (d && q.today.length && J(q.today) === J(prev)) rep++; prev = q.today; lines = Math.max(lines, q.problems.filter(x => !/نادرست دید|⟨شما⟩|درخواستِ R-20260701-90/.test(x)).length);
    reqIngest_({ requests: q.today.map((x, i) => ({ id: x, verdict: i < 5 ? 'درست' : 'نشد', evidence: 'شاهدِ روزِ ' + d })) }); }
  const miss = defs.filter(x => !x.owner && !x.closed && x.ver === '1.0' && !/docs\//.test(x.how) && !turn[x.id]);
  ok('۵.۴ در سی روز هر ردیف نوبت گرفت و هیچ روزی عیناً تکرار نشد', miss.length === 0 && rep === 0, J([miss.length, rep]));
  ok('۵.۴-ب بسته و در راهِ نصب در هیچ روزی نیامد', [91, 92].every(n => !turn[id('0701', n)]), J([91, 92].map(n => turn[id('0701', n)] || 0)));
  /* ۲۴.۳: دستورِ ناظر می‌گوید «کارِ شما را هم بسنج» و ردیفش هرگز به او نمی‌رسید. حالا هفته‌ای یک روز می‌رسد، اضافه بر سهم و نه به‌جای آن. */
  ok('۵.۴-پ کارِ صاحبِ برنامه هفته‌ای یک بار آمد، پس از سهمِ کاملِ ناظر؛ با نخستین «درست» فردایش برای روزِ دوم آمد و همان‌جا تمام شد',
     mine.length === 4 && J(mine.map((x, i) => i ? x[0] - mine[i - 1][0] : 0)) === '[0,7,7,1]' && mine.slice(0, 2).every(x => x[1] === CFG.REQ_DAY_MAX && x[2] === CFG.REQ_DAY_MAX + 1) &&
     reqLoad_()[id('0701', 90)].okDays === 2, J(mine));
  ok('۵.۵ و هیچ روزی بیش از دو سطرِ «دفتر» در ایرادها نبود، نه یک سطر برای هر ردیف', lines <= 2, lines);
  /* صفی که نمی‌چرخد */
  wipeReq(); day(0); reqIngest_({ requests: cant.map(x => ({ id: x, verdict: 'نشد', evidence: 'شاهد پیدا نشد' })) }); day(1);
  const st = reqStatus_(), row = st.problems.filter(x => /نمی‌چرخد/.test(x));
  ok('۵.۶ ناظر هیچ ردیفی را داوری نکرد ⇒ یک ایراد، با شمار و علتِ خودش و قدیمی‌ترین ردیف', st.ok === false && row.length === 1 && /۶ تا «نشد»/.test(row[0]) && /شاهد پیدا نشد/.test(row[0]) && /R-20260701-01/.test(row[0]), row[0]);
  reqIngest_({ requests: [1, 2, 3, 4].map(i => ({ id: id('0701', 20 + i), verdict: 'درست', evidence: 'عددِ واقعی' })) });
  ok('۵.۷ و با چهار داوریِ واقعی خاموش می‌شود', !reqStatus_().problems.some(x => /نمی‌چرخد/.test(x)));
  /* متنِ سهم */
  const long = 'واژهٔ بلند '; defs.forEach(d => { d.ask = long.repeat(60); d.done = long.repeat(60); if (!/docs\//.test(d.how)) d.how = '_STATUS.json ' + long.repeat(30); });
  const big = reqStatus_(); reqStatusSave_(big); const c = reqStatusCached_(), bytes = Buffer.byteLength(P()[PK.REQ_TODAY]);
  ok('۵.۸ هر ردیفِ سهم با خواسته، معیار و جای شاهد در وضعیت است؛ متنِ بلند زیرِ سقف و بریده‌اش پیداست',
     c.todayItems.length === c.today.length && c.todayItems.every((x, i) => x.id === c.today[i] && x.ask && x.done && /_STATUS/.test(x.how) && x.last) && bytes <= 8000 && /…$/.test(c.todayItems[0].done), bytes);
  ok('۵.۹ و سهمِ ریپو، طولِ دور و شمارِ هر دو صف هم', c.todayRepo.length === 4 && c.turn > 0 && c.openMon > 0 && c.openRepo === 6, J([c.turn, c.openMon, c.openRepo]));
  /* دو روزِ جدا درست */
  wipeReq(); const A = id('0701', 30), rq = (v, e) => reqIngest_({ requests: [{ id: A, verdict: v, evidence: e || 'شاهدِ واقعی' }] }), okD = () => JSON.parse(P()[PK.REQ_CHECKS])[A].okDays;
  day(-1); rq('درست'); day(0); rq('نشد'); day(1); rq('نشد'); day(2); rq('درست'); const two = okD(); day(3); rq('نادرست'); day(4); rq('درست');
  ok('۵.۱۰ «نشد» — حتی دو بار پشتِ هم — میانِ دو «درست» شمار را صفر نمی‌کند؛ «نادرست» می‌کند', two === 2 && okD() === 1, J([two, okD()]));
  day(5); rq('درست'); rq('درست'); ok('۵.۱۱ دو داوری در یک روز یک روز است', okD() === 2); day(6);
  const Z = id('0701', 31); reqIngest_({ requests: [{ id: Z, verdict: 'نشد', evidence: 'این اجرا به ریپو دسترسی ندارد' }] });
  const inRepo = () => { const q = reqStatus_(); return q.openRepo; }, o1 = inRepo(); day(7); reqIngest_({ requests: [{ id: Z, verdict: 'درست', evidence: 'در ریپو دیده شد' }] });
  ok('۵.۱۲ «به ریپو دسترسی ندارم» ردیف را برای همیشه به صفِ ریپو می‌بَرد', o1 === 7 && inRepo() === 7, J([o1, inRepo()]));
  const no = (n, ev) => ({ id: id('0701', n), verdict: 'نشد', evidence: ev });
  wipeReq(); day(0); reqIngest_({ requests: [no(1, 'در _REPORT-20260818.json و reports.openWriter نبود'), no(2, 'the repo is not reachable')] });
  ok('۵.۱۳ نامِ فایلِ گزارش «ریپو» نیست: فقط ردیفِ دوم به صفِ ریپو رفت', inRepo() === 7, inRepo());
  wipeReq(); reqIngest_({ requests: [1, 2, 3].map(n => no(n, 'این اجرا به ریپو دسترسی ندارد')).concat([no(4, 'شاهد در وضعیت نبود')]) });
  const wy = reqStatus_().problems.filter(x => /نمی‌چرخد/.test(x))[0] || '';
  ok('۵.۱۴ علتِ گفته‌شده مالِ همان صف است، نه مالِ ردیف‌هایی که از آن بیرون رفتند', /۱ تا «نشد» خورد \(بیشتر: «شاهد در وضعیت نبود»\)/.test(wy) && !/دسترسی ندارد/.test(wy), wy.slice(0, 160));
}

console.log('=== ۶) قراردادِ ناظر (v121): هر کلید و هر عددی که از ناظر خواسته می‌شود در موتور هست ===');
{
  const p = fs.readFileSync('docs/prompts/_PROMPT-monitor-v121.md', 'utf8'), hist = fs.readFileSync('docs/prompts/monitor_history.md', 'utf8');
  ok('۶.۱ برای نسخهٔ موتور ۲۳.۶ است و نامِ فایلِ بعدی درست', /^> نسخه: 121 /m.test(p) && /^> برای نسخهٔ موتور: 23\.6$/m.test(p) && /_PROMPT-monitor-v122\.md/.test(p));
  wipeReq(); P()[PK.EP_GUARD] = '{}'; setClock('2026-08-18T06:08:00Z');
  global.reqDefs_ = () => ({ ok: true, list: [1, 2, 3].map(i => ({ id: 'R-20260701-0' + i, ask: 'خواسته', done: 'معیار', how: i === 3 ? 'docs/renders.json' : '_STATUS.json', ver: '1.0' })) });
  reqStatusSave_(reqStatus_()); const c = reqStatusCached_(), g = epGuardStatus_(), cal = calStatus_(), en = enrichStatus_();
  const named = { 'requests.todayItems': c.todayItems, 'requests.todayRepo': c.todayRepo, 'requests.turn': c.turn, 'epGuard.line': g.line, 'epGuard.kills30': g.kills30, 'epGuard.ok': g.ok, 'enrich.lastUsedAt': en.lastUsedAt, 'calendar.shows[].last': cal.shows[0].last };
  const gone = Object.keys(named).filter(k => p.indexOf('`' + k) === -1 || named[k] === undefined);
  ok('۶.۲ هر کلیدی که دستور نام می‌بَرد، خودِ موتور می‌سازد', gone.length === 0 && ['ask', 'done', 'how', 'ver', 'last'].every(k => p.indexOf('`' + k + '`') !== -1 && typeof c.todayItems[0][k] === 'string'), J(gone));
  const w = { 3: 'سه', 4: 'چهار', 8: 'هشت' };
  ok('۶.۳ عددهایش عددهای کُدند: سهمِ روز، کفِ داوری، سه بارِ پیاپی، چهار بار در ۳۰ روز',
     p.indexOf('روزی ' + w[CFG.REQ_DAY_MAX] + ' ردیف') !== -1 && p.indexOf('کمتر از ' + w[Math.ceil(CFG.REQ_DAY_MAX / 2)] + ' داوریِ باشاهد در سه روز') !== -1 &&
     p.indexOf('(' + w[CFG.EP_GUARD_MAX] + ' بار پیاپی، یا ' + w[CFG.EP_KILLS_MANY] + ' بار در ۳۰ روز)') !== -1);
  reqIngest_({ requests: [{ id: 'R-20260701-01', verdict: 'نشد', evidence: 'شاهد فقط در ریپوست' }, { id: 'R-20260701-02', verdict: 'نشد', evidence: 'هنوز رخ نداده' }] });
  const q = reqStatus_();
  ok('۶.۴ کلمه‌ای که از ناظر خواسته شده («ریپو») همان است که ردیف را به سهمِ سشنِ ریپودار می‌بَرد — و علتِ دیگر نمی‌بَرد', /کلمهٔ «ریپو» را بیاور/.test(p) && q.todayRepo.indexOf('R-20260701-01') !== -1 && q.today.indexOf('R-20260701-01') === -1 && q.today.indexOf('R-20260701-02') !== -1, J([q.today, q.todayRepo]));
  ok('۶.۵ وعده‌ای که دیگر درست نیست در دستور نمانده', !/دو روز سنجیده نشود، خودش در ایمیل/.test(p) && !/متنِ درخواست را از `docs\/requests\.json`/.test(p));
  ok('۶.۶ یادداشتِ ۱۱۵ به تاریخچه رفت و قاعده‌های ماندگارش در دستور ماند', !/تغییرِ نسخهٔ ۱۱۵ \(/.test(p) && /تغییرِ نسخهٔ ۱۱۵ \(/.test(hist) && /تغییرِ نسخهٔ ۱۱۴ \(/.test(hist) &&
     ['ttsListen.prosLine', 'instagram.ear', 'vidLink.line', 'instagram.ext.line', 'در آن شیت هیچ چیز ننویس', 'MP4 را دانلود نکن', 'این سشن گوش ندارد'].every(x => p.indexOf(x) !== -1));
}

summary('۲۳.۶');
