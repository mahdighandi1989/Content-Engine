/* ══ آزمونِ ۲۴.۱ — سنجه‌ای که اعلامِ درست را نمی‌شناخت، و ردیف‌های کهنه‌ای که هیچ دری برای بسته‌شدن نداشتند ══
 * ۲۷ دسامبر، از دادهٔ واقعی: یافتهٔ «جدی»ِ درسِ ۱۳۱ می‌گفت مکملی بی‌اعلام به کار رفته، در حالی که خودِ جمله «خارج از این درس» داشت.
 * در نه درس، سه اعلام از شش اعلامِ درست شناخته نشده بود. و صفِ کد ۲۲۷ ردیفِ باز داشت که ۷۳ تایش سطرِ مزمن یا «دستور هماهنگ نیست»ِ
 * کهنه بود. جمله‌های بخشِ الف از درس‌های منتشرشده‌اند؛ ردیف‌ها و فهرست‌های این‌جا ساختگی‌اند. روی ۲۴.۰ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { Spread } = require('./lib/mock.js');
const { ok, summary, quiet } = L;
const J = JSON.stringify, P = () => global.__PROPS;
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };
const told = (s) => OUTSIDE_PAT.test(txNorm(s));

console.log('=== الف) اعلامِ «این از خودِ درس نیست» ===');
const REAL = [
  'به گفتهٔ جورج پولیا در دورهٔ «چگونه آن را حل کنیم» خارج از این درس، حلِ مسئله مهارتی عملی است.',
  'طبقِ منبعی تصویری از اقتصادِ مالی در آرشیوِ عمومی که به درس می‌افزایم، تصمیمِ منطقی نیازمندِ توجه به ارزشِ مورد انتظار است.',
  'این نکته را از یک ویدیویِ آرشیوِ عمومی دربارهٔ پیش‌بینی‌هایِ سیاسی اضافه می‌کنم که می‌گوید تحلیل‌گران پیشگو نیستند.',
  'خارج از درس، منبعی دیگر تأکید می‌کند ریشهٔ تنبلی نبودِ فوریت است.',
  'خارج از درس، منبعی دیگر می‌گوید پذیرشِ هویتِ تازه از رفتار آغاز می‌شود.',
  'نکته‌ای بیرون از متنِ درس، دربارهٔ همین مثال: این تصور را امروز افسانه‌ای جدید می‌شمارند.'];
const PLAIN = ['متنِ آموزشیِ این بخش با توضیحِ کامل و مثال.', 'رسمِ تنها یک خطِ موازیِ ال از نقطهٔ پ خارج از آن ممکن است.', 'داوری دربارهٔ معنا خارج از درستی و نادرستیِ گزاره است.',
  'کتاب را بیرون از کتابخانه خواند و درس را از سر گرفت.', 'در این درس دیدیم که تعریف با مثال فرق دارد.', 'جورج پولیا می‌گوید حلِ مسئله مهارتی عملی است.'];
{
  /* جمله‌های نمونه از خودِ پرامپت برداشته می‌شود: دستوری که سنجهٔ خودش ردش کند، نویسنده را برای اطاعت جریمه می‌کند. */
  const X = (o) => Object.assign({ id: 'F1', kind: 'ویدیو', cat: 'علمی و آموزشی', topic: 'حلِ مسئله', msg: 'م', summary: 'خ', body: 'متن', fromSeries: 'دورهٔ فلان' }, o || {});
  const p = buildSpecialPrompt_({ seriesName: 'منطق', partName: 'یک', partSeq: 1, fromNo: 1, toNo: 1, totalChunks: 1, covers: [{ partSeq: 1, partName: 'یک', fromNo: 1, toNo: 1, totalChunks: 1 }],
    chunks: [{ idx: 1, no: 1, partSeq: 1, slices: 1, slice: 1, range: '', text: 'متنِ درس' }], enrich: [X(), X({ id: 'F2', fromSeries: '' })], when: todayWords_(), epNum: 3, prev: [], orders: [] });
  const part = p.slice(p.indexOf('══ مواد مکمل — خارج از درس ══')), eg = (part.match(/«[^«»]*(?:درس نیامده|این درس نیست)[^«»]*»/g) || []);
  ok('الف.۱ هر جمله‌ای که پرامپت به‌عنوانِ نمونهٔ اعلام یاد می‌دهد، همان سنجه می‌پذیرد', eg.length >= 2 && eg.every(told), J(eg.map((s) => [told(s), s.slice(0, 60)])));
  REAL.forEach((s, i) => ok('الف.۲-' + (i + 1) + ' اعلامِ واقعی شناخته می‌شود: ' + s.slice(0, 46) + '…', told(s)));
  PLAIN.forEach((s, i) => ok('الف.۳-' + (i + 1) + ' و این اعلام نیست: ' + s.slice(0, 46) + '…', !told(s)));
}

console.log('=== ب) از درِ خودِ تولید: مکملِ اعلام‌شده «استفاده‌شده» است، بی‌اعلام نه ===');
CFG.SERIES_AUTO_CAT_TRUST = true;
L.buildSources([{ fid: 'A', name: 'منطقِ کاربردی', parts: 6, chunks: 9 }]);
L.setJudge((es) => ({ verdicts: es.map((e, i) => ({ key: e.key, isCourse: 'بله', score: '85', kindOfContent: 'دورهٔ آموزشی', about: 'آموزش.', topic: 'منطق', category: 'علمی و آموزشی', level: 'میانی', related: '', orderHint: String(i + 1), why: 'w' })) }));
L.installStub();
let SAY = []; const base = global.__STUB;
global.__STUB = (url, body) => {
  const r = base(url, body), t = body && body.contents ? String(body.contents[0].parts[0].text || '') : '';
  if (t.indexOf('قاعده‌های سختِ این برنامه') === -1) return r;
  const q = r.json.candidates[0].content.parts[0], o = JSON.parse(q.text);
  o.sections.forEach((x, i) => { if (SAY[i]) { x.narration = x.narration.slice(0, 400) + SAY[i] + ' ' + x.narration.slice(400); x.enrichIds = ['E' + (i + 1)]; } }); q.text = J(o); return r; };
hush(() => { L.syncAll(40); judgeSeries(false, Date.now() + 60000); });
const hub = getHub_(), marked = [], founds = [];
{
  const was = { enrichFor_: global.enrichFor_, markSpecialUsed_: global.markSpecialUsed_, logSelfFinding_: global.logSelfFinding_ };
  global.enrichFor_ = () => [1, 2, 3, 4, 5, 6].map((n) => ({ id: 'FILE-' + n, cat: 'علمی و آموزشی', row: 2, score: 9, rank: 9, kind: 'ویدیو', topic: 'موضوعِ ' + n, msg: '', summary: '', body: 'متنِ ' + n, link: '', parts: '', usedSpecial: '', fromSeries: '' }));
  global.markSpecialUsed_ = (h, items) => { marked.push(items.map((x) => x.id)); return items.length; };
  global.logSelfFinding_ = (h, f) => { founds.push(f); };
  const lesson = (say) => { delete P()[PK.SP_PENDING]; SAY = say; marked.length = 0; founds.length = 0; const r = hush(() => produceSpecialEpisode({ manual: true }));
    const f = global.__FILES.filter((x) => !x._trashed && x.getName() === '_special.json').map((x) => JSON.parse(x.getBlob().getDataAsString())).filter((x) => Number(x.epNum || x.episode || x.number) === Number(r.episode))[0] || {};
    return { r, used: (f.enrich || []).map((x) => x.id), secs: ((f.ep || f).sections || []).map((s) => (s.enrichIds || []).join()), un: founds.filter((x) => x.key === 'sp-enrich-undisclosed') }; };
  const a = lesson(REAL);
  ok('ب.۱ شش مکمل، شش جورِ واقعیِ اعلام: همه «استفاده‌شده»اند، در پرونده و در نشانه‌گذاریِ شیت', a.r.ok === true && J(a.used) === J([1, 2, 3, 4, 5, 6].map((n) => 'FILE-' + n)) && J(marked) === J([a.used]), J([a.r, a.used, marked]));
  ok('ب.۲ و یافتهٔ «جدی»ِ دروغ ساخته نمی‌شود', a.un.length === 0, J(a.un.map((x) => x.detail)));
  const b = lesson([REAL[0], PLAIN[5], null, PLAIN[2]]);
  ok('ب.۳ مکملی که بی‌اعلام گفته شد هنوز ایراد است: فقط همان‌ها، با شمارِ درست', b.un.length === 1 && b.un[0].detail.indexOf(': 2 مورد') !== -1 && J(b.used) === J(['FILE-1']) && J(b.secs.slice(0, 4)) === J(['FILE-1', '', '', '']), J([b.used, b.secs, b.un.map((x) => x.detail)]));
  Object.keys(was).forEach((k) => { global[k] = was[k]; });
}

console.log('=== پ) ردیفِ صفِ کد که حالتش دیگر نیست، فقط با مشاهده بسته می‌شود ===');
const H = new Spread('هاب', 'H241'); H.insertSheet(CFG.REPORT_TAB).appendRow(REPORT_HEADERS);
const T = H.getSheetByName(CFG.REPORT_TAB), rows = () => T.getRange(2, 1, Math.max(1, T.getLastRow() - 1), REPORT_HEADERS.length).getValues();
const rowOf = (k) => rows().filter((r) => String(r[RC.ID - 1]).endsWith('#' + k))[0], at = (k) => rows().findIndex((r) => String(r[RC.ID - 1]).endsWith('#' + k)) + 2;
const day = (n) => Utilities.formatDate(new Date(Date.now() + n * 86400000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
const set = (k, col, v) => T.getRange(at(k), col).setValue(v), stOf = (k) => String((rowOf(k) || [])[RC.STATUS - 1]), doneOf = (k) => String((rowOf(k) || [])[RC.DONE - 1]);
const fam = (o) => ({ promptFresh: Object.assign({ due: '23.6', kinds: ['monitor'], stale: [], families: [{ kind: 'enrich', n: 21, forVer: '21.7' }, { kind: 'monitor', n: 121, forVer: '23.6' }] }, o || {}) });
const mem = (o) => { if (o === null) delete P()[PK.HEALTH_CHRONIC]; else P()[PK.HEALTH_CHRONIC] = typeof o === 'string' ? o : J(o); };
const sweep = (...a) => hush(() => selfVerifySweep_(H, a.length ? a[0] : fam()));
/* ردیف از همان دری ساخته می‌شود که در تولید: `healthChronicFind_` و `promptImpactNotice_`. */
const SIGS = ['سطرِ کهنه', 'سطرِ زنده', 'سطرِ تازه‌غایب', 'سطرِ خاموش', 'سطرِ موتور'], KEY = SIGS.map((s) => 'chronic-' + healthSigKey_(healthSig_(s)));
const seedChronic = () => hush(() => healthChronicFind_(H, { list: SIGS.map((s) => ({ sig: healthSig_(s), since: '2026-07-01', days: 5, text: s })) }));
const notice = (v, list, kinds) => { const o = global.getHub_, m = global.readCodeManifest_, g = global.tgSend_; global.getHub_ = () => H; global.tgSend_ = () => {};
  global.readCodeManifest_ = () => ({ info: Object.assign({ version: v, promptImpact: list }, kinds ? { promptImpactKinds: kinds } : {}), file: null });
  try { return hush(() => promptImpactNotice_(v)); } finally { global.getHub_ = o; global.readCodeManifest_ = m; global.tgSend_ = g; } };
{
  seedChronic();
  ok('پ.۰ ردیف‌ها همان شکلِ واقعی را دارند: «نیازمند تعویض کد»، با کلیدِ هشت‌هگز', KEY.every((k) => stOf(k) === RST.NEEDS_CODE && /^chronic-[0-9a-f]{8}$/.test(k)), J(KEY.map(stOf)));
  [0, 1, 3, 4].forEach((i) => set(KEY[i], RC.LAST_SEEN, day(-20))); set(KEY[2], RC.LAST_SEEN, day(-13));
  set(KEY[3], RC.STATUS, RST.SKIPPED); set(KEY[4], RC.STATUS, RST.NEW + ' (تکرار)'); set(KEY[4], RC.OWNER, ROWNER_ENGINE);
  mem(null); const a = sweep(); mem('{ناقص'); const b = sweep(); mem({}); const c = sweep(); mem('[1]'); const d = sweep();
  ok('پ.۱ حافظه‌ای که نیست، خراب است یا خالی، «نمی‌دانم» است: هیچ ردیفی بسته نمی‌شود', [a, b, c, d].every((x) => !x.gone) && stOf(KEY[0]) === RST.NEEDS_CODE, J([a, b, c, d].map((x) => x.line)));
  mem({ [KEY[1].slice(8)]: [20600, 20683, 40] }); const e = sweep();
  ok('پ.۲ امضایی که بیست روز نیامده و در حافظه هم نیست بسته می‌شود — با علت و تاریخِ آخرین بار در خودِ ردیف', stOf(KEY[0]) === RST.CLOSED && /با مشاهده بسته شد: این سطر ۲۰ روز است در وارسیِ سلامت مزمن نشده/.test(doneOf(KEY[0])) &&
     doneOf(KEY[0]).indexOf(day(-20).slice(0, 10)) !== -1 && e.gone === 1 && /ردیفِ کد که شرطش دیگر نیست و بسته شد: ۱/.test(e.line), doneOf(KEY[0]) + ' · ' + e.line);
  ok('پ.۳ امضایی که هنوز در حافظه است (حتی اگر ردیفش بیست روز لمس نشده) باز می‌ماند', stOf(KEY[1]) === RST.NEEDS_CODE);
  ok('پ.۴ سیزده روز بس نیست', stOf(KEY[2]) === RST.NEEDS_CODE);
  ok('پ.۵ تصمیمِ دستیِ «نادیده گرفته شد» و ردیفی که کارِ کد نیست دست نمی‌خورند', stOf(KEY[3]) === RST.SKIPPED && stOf(KEY[4]) === RST.NEW + ' (تکرار)', J([stOf(KEY[3]), stOf(KEY[4])]));
  hush(() => healthChronicFind_(H, { list: [{ sig: healthSig_(SIGS[0]), since: '2026-08-15', days: 3, text: SIGS[0] }] }));
  ok('پ.۶ همان سطر که برگردد، همان ردیف باز می‌شود — نه ردیفِ دوم', stOf(KEY[0]) === RST.NEEDS_CODE && rows().filter((r) => String(r[RC.ID - 1]).endsWith('#' + KEY[0])).length === 1 && sweep().gone === undefined, stOf(KEY[0]));
}
{
  mem(null); notice('13.7', ['یک وارسیِ تازه'], ['monitor']); notice('23.5', ['چیزی برای همه']); notice('22.0', ['فقط غنی‌سازی'], ['enrich']); notice('20.0', ['خانواده‌ای که دیگر نیست'], ['weekly']);
  const K = ['promptimpact-137', 'promptimpact-235', 'promptimpact-220', 'promptimpact-200'];
  ok('پ.۷ ردیفِ «دستور هماهنگ نیست» خانوادهٔ هدفش را با خود دارد، و دستورش راهِ امروز را می‌گوید', /^\[خانواده: monitor\] یک وارسیِ تازه/.test(rowOf(K[0])[RC.DETAIL - 1]) && !/^\[/.test(rowOf(K[1])[RC.DETAIL - 1]) &&
     /docs\/prompts/.test(rowOf(K[0])[RC.INSTR - 1]) && !/دستی انجام می‌شود/.test(rowOf(K[0])[RC.INSTR - 1]) && K.every((k) => stOf(k) === RST.NEEDS_CODE), J(K.map(stOf)));
  sweep(fam({ stale: ['monitor'] })); sweep(fam({ stale: undefined })); sweep(fam({ families: [] })); sweep({}); sweep(null);
  ok('پ.۸ تا دستوری کهنه است، یا وضعیت ناخواناست، هیچ‌کدام بسته نمی‌شود', K.every((k) => stOf(k) === RST.NEEDS_CODE), J(K.map(stOf)));
  sweep(fam({ families: [{ kind: 'monitor', n: 121, forVer: '—' }, { kind: 'enrich', n: 21, forVer: '9.10' }] }));
  ok('پ.۹ دستوری که نسخه‌اش را اعلام نکرده یا پایین‌تر است شاهد نیست («۹.۱۰» از «۱۳.۷» پایین‌تر است)', K.every((k) => stOf(k) === RST.NEEDS_CODE), J(K.map(stOf)));
  const z = sweep();
  ok('پ.۱۰ دستورِ ناظر برای ۲۳.۶ است ⇒ ردیفِ ۱۳.۷ بسته، با نامِ همان دستور؛ کهنگیِ خانوادهٔ دیگر مانعش نیست', stOf(K[0]) === RST.CLOSED && /دستورِ تازه‌تر این نسخه را می‌پوشانَد \(monitor v121 برای 23\.6\)/.test(doneOf(K[0])) && z.gone === 1, doneOf(K[0]));
  ok('پ.۱۱ ردیفی که همه را می‌خواهد با یکی بسته نمی‌شود؛ خانواده‌ای که عقب است یا دیگر فایلی ندارد هم نه', [K[1], K[2], K[3]].every((k) => stOf(k) === RST.NEEDS_CODE), J(K.map(stOf)));
  sweep(fam({ families: [{ kind: 'enrich', n: 22, forVer: '23.10' }, { kind: 'monitor', n: 121, forVer: '23.6' }] }));
  ok('پ.۱۲ و همین که همه رسیدند بسته می‌شود', stOf(K[1]) === RST.CLOSED && stOf(K[2]) === RST.CLOSED && stOf(K[3]) === RST.NEEDS_CODE, J(K.map(stOf)));
}
{
  /* سقفِ هر دور: وارسیِ سلامت بودجه دارد و هر بستن یک نوشتن است. */
  const n0 = CFG.CODE_GONE_MAX, many = Array.from({ length: 7 }, (_, i) => 'انبوهِ کهنه ' + 'ابپتثجچ'[i]), ks = many.map((s) => 'chronic-' + healthSigKey_(healthSig_(s)));
  for (let i = 0; i < 7; i += 5) hush(() => healthChronicFind_(H, { list: many.slice(i, i + 5).map((s) => ({ sig: healthSig_(s), since: '2026-07-01', days: 5, text: s })) }));
  ks.forEach((k) => set(k, RC.LAST_SEEN, day(-30))); KEY.forEach((k) => set(k, RC.STATUS, RST.SKIPPED)); mem({ ffffffff: [1, 1, 1] }); CFG.CODE_GONE_MAX = 4; const open = () => ks.filter((k) => stOf(k) === RST.NEEDS_CODE).length;
  const a = sweep(), o1 = open(), b = sweep(), o2 = open(); CFG.CODE_GONE_MAX = n0;
  ok('پ.۱۳ هر وارسی حداکثر همان سقف را می‌بندد و بقیه می‌ماند برای فردا', a.gone === 4 && o1 === 3 && b.gone === 3 && o2 === 0 && /بی‌سنجنده \(باز\)/.test(a.line), J([a.gone, o1, b.gone, o2]));
}
console.log('=== ت) پانوشتِ جزوه: هر اشاره شناسهٔ خودش، هر بازگشت به جای خودش ===');
{
  /* در دو جزوهٔ واقعی ۱۹۲ شناسهٔ تکراری و ۲۴ گروه با شمارهٔ تکراری بود. کتابِ این‌جا ساختگی است، با همان شکل‌ها:
     `refs`ی که در کتابِ نوشته‌شده تکرار دارد، بخشی که با چند تکمیل دوباره به همان منبع اشاره می‌کند، و بخشِ بی‌متن. */
  const R = (u, q) => ({ title: 'منبعِ ' + u, url: 'https://x.example/' + u, publisher: 'ناشر', date: '۲۰۲۴', quote: q || 'نقل', type: 'outside' });
  const B = handoutNew_({ seriesKey: 'k241', seriesName: 'مجموعهٔ پانوشت' });
  const n1 = handoutRefsMerge_(B, [R('a', 'نقلِ یک'), R('b'), R('a', 'نقلِ دو')], '1'), n2 = handoutRefsMerge_(B, [R('b'), R('c'), R('b')], '2');
  ok('ت.۱ دو منبع با یک نشانی یک شماره می‌گیرند، چه تازه چه از پیش ثبت‌شده', J(n1) === '["1","2"]' && J(n2) === '["2","3"]' && B.refs.length === 3, J([n1, n2]));
  handoutApply_(B, { newChapters: [{ title: 'فصلِ یک', sections: [{ title: 'الف', body: 'بندِ یک.\nبندِ دو.' }, { title: 'ب', body: 'متنِ ب.' }, { title: 'پ', body: 'متنِ پ.' }] },
    { title: 'فصلِ دو', sections: [{ title: 'ت', body: 'متنِ ت.' }] }] }, { epNum: '1' }, n1);
  const c1 = B.chapters[0], c2 = B.chapters[1];
  handoutApply_(B, { newChapters: [], amend: [{ sectionId: c1.sections[0].id, body: 'تکمیلِ درسِ دو.', why: 'تکمیل' }] }, { epNum: '2' }, n2);
  c1.sections[1].refs = ['1', '1', '2']; c1.sections[2].refs = ['3', '4']; c1.sections[2].body = '  '; B.refs.push(Object.assign({}, B.refs[2], { n: '4', url: 'https://x.example/d' }));
  const html = handoutHtml_(B), ids = (html.match(/ id="[^"]+"/g) || []).map((x) => x.slice(5, -1)), dead = (html.match(/href="#[^"]+"/g) || []).map((x) => x.slice(7, -1)).filter((x) => ids.indexOf(x) === -1);
  const cut = (c) => { const a = html.indexOf('id="' + c.id + '"'), z = html.indexOf('</ol>', a); return html.slice(a, z); }, one = cut(c1), two = cut(c2);
  const sups = (t) => (t.match(/<sup>\[.*?\]<\/sup>/g) || []), refsOf = (t, c, n) => (t.match(new RegExp('<a id="b' + c.id + '-' + n + '(?:-\\d+)?"', 'g')) || []).map((x) => x.slice(7, -1));
  const li = (t, c, n) => { const a = t.indexOf('id="f' + c.id + '-' + n + '"'); return a === -1 ? '' : t.slice(a, t.indexOf('</li>', a)); }, backs = (x) => (x.match(/href="#(b[^"]+)">([^<]+)/g) || []).map((y) => y.replace(/^href="#/, '').split('">'));
  ok('ت.۲ هیچ شناسه‌ای در سند تکراری نیست', new Set(ids).size === ids.length && ids.length > 12, J(ids.filter((x, i) => ids.indexOf(x) !== i)));
  ok('ت.۳ و هیچ پیوندی به شناسهٔ ناموجود نمی‌رود', dead.length === 0, J(dead));
  ok('ت.۴ کتابی که از پیش تکرار دارد هم «[۱، ۲]» چاپ می‌کند، نه «[۱، ۱، ۲]»', sups(one).length === 3 && sups(one).every((x) => { const k = x.match(/href="#[^"]+"/g); return new Set(k).size === k.length; }), J(sups(one)));
  const b2 = backs(li(one, c1, 2));
  ok('ت.۵ منبعی که سه بار آمده سه بازگشت دارد، به ترتیب، هر کدام به اشارهٔ خودش', refsOf(one, c1, 2).length === 3 && J(b2.map((x) => x[1])) === J(['↑', '۲', '۳']) && J(b2.map((x) => x[0])) === J(refsOf(one, c1, 2)), J([b2, refsOf(one, c1, 2)]));
  ok('ت.۶ نخستین اشاره همان شناسهٔ همیشگی را دارد', refsOf(one, c1, 1)[0] === 'b' + c1.id + '-1' && refsOf(two, c2, 1)[0] === 'b' + c2.id + '-1' && backs(li(two, c2, 1)).length === 1, J([refsOf(one, c1, 1), refsOf(two, c2, 1)]));
  ok('ت.۷ منبعِ بخشِ بی‌متن در پانوشت می‌ماند، ولی بی بازگشت (جایی به آن اشاره نشده)', li(one, c1, 4).indexOf('منبعِ') !== -1 && backs(li(one, c1, 4)).length === 0, li(one, c1, 4));

  /* مجموعهٔ تمام‌شده درسِ تازه نمی‌گیرد: جزوه‌اش را فقط جاروی شبانه می‌بیند. */
  const reg = ensureTab_(hub, CFG.SERIES_TAB, SERIES_HEADERS), sf = global.__ROOT_FOLDER.createFolder('پوشهٔ پانوشت'), v = new Array(SERIES_HEADERS.length).fill('');
  v[SC.KEY - 1] = 'k241'; v[SC.NAME - 1] = 'مجموعهٔ پانوشت'; v[SC.FOLDER - 1] = sf.getId(); reg.getRange(2, 1, reg.getLastRow(), SERIES_HEADERS.length).clearContent(); reg.getRange(2, 1, 1, SERIES_HEADERS.length).setValues([v]);
  B.episodes = [{ n: '1', title: 'د', at: nowStr_() }]; B.revision = 7; B.updatedAt = '1405-01-01'; delete B.htmlV; const was = { h: global.getHub_, v: CFG.HANDOUT_VIZ_ENABLED, f: global.handoutVizFill_ };
  global.getHub_ = () => hub; global.handoutVizFill_ = () => ({ calls: 0, made: 0, pending: 0 }); handoutWrite_(sf, B); handoutRender_(sf, B);
  const file = () => sf.getFilesByName(handoutHtmlName_('مجموعهٔ پانوشت')).next(), body = () => file().getBlob().getDataAsString(), disk = () => JSON.parse(sf.getFilesByName(handoutJsonName_()).next().getBlob().getDataAsString());
  const night = () => { delete P()[PK.HVIZ_CUR]; return hush(() => handoutVizSweep_(3, 60000)); };
  night(); night(); const d0 = disk(); d0.htmlV = '23.0'; handoutWrite_(sf, d0); file().setContent('<!doctype html>قالبِ پیشین'); night(); const h1 = body(), d1 = disk();
  ok('ت.۸ جزوهٔ مجموعهٔ تمام‌شده با قالبِ تازه یک بار از نو ساخته می‌شود — بی آنکه «بازنگری» یا تاریخش عوض شود', h1.indexOf('قالبِ پیشین') === -1 && h1.indexOf('id="b' + c1.id + '-2-3"') !== -1 && d1.htmlV === HANDOUT_HTML_V_ && d1.revision === 7 && d1.updatedAt === '1405-01-01', J([h1.length, d1.htmlV, d1.revision, d1.updatedAt]));
  file().setContent('<!doctype html>نشانهٔ شبِ بعد'); night();
  ok('ت.۹ و شبِ بعد دیگر دست نمی‌خورد', body().indexOf('نشانهٔ شبِ بعد') !== -1, body().slice(0, 60));
  global.getHub_ = was.h; global.handoutVizFill_ = was.f;
}

console.log('=== ث) دورِ ریلز می‌گوید کجا مُرد ===');
{
  const N = ['igOn_', 'igNextEp_', 'ytPublished_', 'igStep_', 'fbQueueRun_', 'igShortQueueRun_', 'igShortThumbRetro_', 'igReelPruneDue_', 'igReelPruneMark_', 'igShortLogSync_', 'igInsights_', 'igStuckTell_', 'igDayTell_', 'igAcctUnfail_', 'igHubRetire_'], was = {}, at = {};
  N.forEach((k) => { was[k] = global[k]; });
  const stage = () => ((JSON.parse(P()[PK.RUN_AT] || '{}').igTick || {}).st || ''), put = (o) => Object.keys(o).forEach((k) => { global[k] = o[k]; });
  put({ igOn_: () => true, igNextEp_: () => null, ytPublished_: () => ({}), igAcctUnfail_: () => {}, igHubRetire_: () => {}, igReelPruneDue_: () => true, igDayTell_: () => {}, igStuckTell_: () => {}, igShortThumbRetro_: () => {} });
  ['fbQueueRun_', 'igShortQueueRun_', 'igReelPruneMark_', 'igShortLogSync_', 'igInsights_'].forEach((k) => { global[k] = () => { at[k] = stage(); }; });
  let dead = null; global.igStep_ = (it) => { at['گام ' + igUid_(it)] = stage(); if (Number(it.part) === 2) dead = P()[PK.RUN_AT]; return { wait: 'نوبت' }; };
  igStateSave_({ done: '60', shortQ: [{ ep: 60, part: 1 }], inflight: [{ key: 'ig:special:131.2', ep: 131, part: 2, phase: 'voice', series: 's' }, { key: 'ig:special:131', ep: 131, part: 1, phase: 'plan', series: 's' }],
    hubRetired: 1, seenSeeded: 1, redo951: 1, redo954: 1, redo956: 1, redo957: 1, redo961: 1, redo973: 1, unfail980: 1 });
  global.RUN_STAGE_LAST_ = ''; hush(() => igTick());
  ok('ث.۱ هر گام پیش از شروع مهر می‌خورد: مرحله و شمارهٔ درس', at['گام 131.2'] === 'ریلز: گامِ «voice» ِ 131.2' && at['گام 131'] === 'ریلز: گامِ «plan» ِ 131', J(at));
  ok('ث.۲ و کارهای پس از گام‌ها هم، هر کدام با نامِ خودش', at.fbQueueRun_ === 'ریلز: صف‌های فیسبوک و شورتز' && at.igShortQueueRun_ === at.fbQueueRun_ && /فایل‌های ریلیز/.test(at.igReelPruneMark_) && /شورتزها در دفتر/.test(at.igShortLogSync_) && /آمار/.test(at.igInsights_), J(at));
  P()[PK.RUN_AT] = dead; const line = runStuck_(Date.now() + 40 * 60000).line;
  ok('ث.۳ اجرایی که وسطِ گام کشته شد در خطِ روزانه جای مرگش را دارد، نه «مرحله‌اش ثبت نشده»', /igTick/.test(line) && line.indexOf('آخرین مرحله: «ریلز: گامِ «voice» ِ 131.2»') !== -1 && !/ثبت نشده/.test(line), line);
  put(was); delete P()[PK.RUN_AT]; delete P()[PK.IG_STATE]; delete P()[PK.IG_SHORTQ];
}
summary('۲۴.۱');
