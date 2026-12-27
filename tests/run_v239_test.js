/* ══ آزمونِ ۲۳.۹ — ارجاعی که یک تکهٔ کتاب را درس پشتِ درس تکرار می‌کرد، و ایرادی که با روز شمرده می‌شد نه با قسمت ══
 * ۲۷ دسامبر، از دادهٔ واقعی: در یک مجموعه یک بخشِ کتابِ مرجع در ۱۷ درس از ۲۹ گفته شده بود و نیمِ ارجاع‌های یازده درسِ آخر «سطحی» بود —
 * داورِ شب همه را می‌دید، پس از انتشار. و سطرِ یک قسمتِ تمام‌شده هر روز یک «روزِ» تازه به شمارِ «ایرادِ مزمن» می‌افزود.
 * کتاب‌ها، درس‌ها و ردیف‌های این‌جا ساختگی‌اند، به همان شکل. روی ۲۳.۸ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { Spread } = require('./lib/mock.js');
const { ok, summary, quiet } = L;
const J = JSON.stringify, P = () => global.__PROPS;
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };
const was = {}, put = (o) => { Object.keys(o).forEach((k) => { if (!(k in was)) was[k] = global[k]; global[k] = o[k]; }); };
const back = () => { Object.keys(was).forEach((k) => { global[k] = was[k]; delete was[k]; }); };
const log = [];
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

/* ── کتابِ مرجعِ ساختگی: هر بخش واژه‌های خودش را دارد ── */
const SECS = {
  s1: ['مرزِ علم', 'نظریهٔ علمی باید پیشاپیش بگوید کدام مشاهده باطلش می‌کند؛ ادعایی که با هر رویدادی سازگار بماند دربارهٔ جهان خبری نمی‌دهد و پوپر همین را مرزِ علم با شبه‌علم گرفت.'],
  s2: ['بارِ نظریه', 'مشاهده هرگز خنثی نیست؛ ستاره‌شناس در تلسکوپ چیزی می‌بیند که باورهای پیشین رنگش کرده‌اند و دو پژوهشگر از یک عکس دو گزارشِ ناهمسان می‌نویسند.'],
  s3: ['دامِ استقرا', 'از دیدنِ هزار قوی سفید قانونی بیرون نمی‌آید؛ هیوم نشان داد عادتِ ذهن جای دلیلِ منطقی نشسته و آینده هیچ ضمانتی برای تکرارِ گذشته ندارد.'],
  s4: ['انقلابِ علمی', 'کوهن می‌گوید جامعهٔ دانشمندان سال‌ها درونِ الگویی مشترک معما حل می‌کند تا ناهنجاری‌ها انباشته شود و انقلابی چارچوب را زیر و رو کند.'],
  s5: ['سازوکار', 'توضیحِ خوب سازوکار را آشکار می‌کند نه فقط همبستگی را؛ سایهٔ میله بلندیِ میله را توضیح نمی‌دهد هرچند با آن محاسبه‌پذیر است.'],
  s6: ['تیغِ سادگی', 'میانِ دو فرضیهٔ هم‌توان آن که مفروضاتِ کمتری دارد برگزیده می‌شود، ولی اوکام هرگز نگفت طبیعت ساده است؛ این فقط راهنمای انتخاب است.']
};
const CLAIM = { s1: 'پوپر گفته نظریهٔ علمی باید پیشاپیش بگوید کدام مشاهده باطلش می‌کند.', s2: 'مشاهده خنثی نیست و باورهای پیشین رنگش می‌کنند.',
  s3: 'هیوم نشان داد عادتِ ذهن جای دلیلِ منطقی نشسته است.', s4: 'کوهن می‌گوید ناهنجاری‌ها انباشته می‌شود و انقلابی چارچوب را عوض می‌کند.',
  s5: 'توضیحِ خوب سازوکار را آشکار می‌کند نه فقط همبستگی را.', s6: 'میانِ دو فرضیهٔ هم‌توان آن که مفروضاتِ کمتری دارد برگزیده می‌شود.' };
const SAME1 = 'نظریهٔ علمی باید بگوید کدام مشاهده باطلش می‌کند و گرنه خبری دربارهٔ جهان نمی‌دهد.';   // همان s1، با جمله‌ای دیگر
const quoteOf = (s) => SECS[s][1].split(' ').slice(0, 9).join(' ');
const bookOf = (ids, more) => ({ seriesKey: 'kRef', seriesName: 'فلسفهٔ علم', refs: [], episodes: [], chapters: [{ id: 'c1', title: 'روش', addedIn: '1',
  sections: ids.map((s) => ({ id: s, title: SECS[s][0], body: SECS[s][1], takeaway: SECS[s][1].slice(0, 70), addedIn: '1' })).concat(more || []) }] });
const regOf = (names) => ({ byKey: names.reduce((o, [k, n]) => { const v = new Array(SERIES_HEADERS.length).fill(''); v[SC.NAME - 1] = n; o[k] = { key: k, vals: v }; return o; }, {}) });
let BOOK = { kRef: bookOf(Object.keys(SECS)) };
const mocks = () => put({ seriesFolder_: (r, rec) => rec.key, handoutRead_: (k) => BOOK[k], logLine_: (t) => { log.push(String(t)); } });
const corpusOf = (names) => bridgeCorpus_(regOf(names || [['kRef', 'فلسفهٔ علم']]), (names || [['kRef']]).map((x) => x[0]));
/** ردیفِ سیاهه؛ `cols`: ۱۰ یعنی پیش از ۲۳.۹. */
const rowOf = (ep, claim, sec, o) => ['2026-08-01 07:00', String(ep), (o || {}).main || 'منطق', (o || {}).ref || 'فلسفهٔ علم', 'ابزارِ سنجش', 'بخشی', claim, 'نسبت', 'گفته', (o || {}).key === undefined ? 'kMain' : o.key,
  sec ? sec + ' — ' + SECS[sec][0] : ''];
const hubOf = (rows, cols) => { const h = new Spread('هاب', 'H' + Math.random()), sh = h.insertSheet(CFG.BRIDGE_TAB), n = cols || BRIDGE_HEADERS.length;
  sh.appendRow(BRIDGE_HEADERS.slice(0, n)); rows.forEach((r) => sh.appendRow(r.slice(0, n))); if (cols) sh.getMaxColumns = () => n; return h; };
const CTX = (o) => Object.assign({ seriesName: 'منطق', seriesKey: 'kMain', partName: 'استدلال', epNum: 40, digest: 'متنِ این درس دربارهٔ استدلال.', headings: [] }, o || {});
const link = (s, o) => Object.assign({ seriesKey: 'kRef', kind: 'ابزارِ سنجش', claim: CLAIM[s], quote: quoteOf(s), chapter: 'روش', relation: 'شنونده با این معیار ادعای همین درس را می‌سنجد و می‌بیند کجا کم می‌آورد.',
  gain: 'معیاری که درس نیاورده است.', atHeading: 'بخشِ ' + s, strength: 'قوی', say: 'در کتابِ فلسفهٔ علم گفته شد ' + CLAIM[s] + ' همین معیار این‌جا به کار می‌آید و نشان می‌دهد ادعا کجا سست است.' }, o || {});
const ids = (a) => a.map((b) => b.sectionId || (b.link || {}).sectionId || '؟').join();

console.log('=== الف) حافظه: شنونده از این کتاب چه شنیده؟ ===');
mocks();
{
  const old = hubOf([rowOf(20, CLAIM.s4), rowOf(27, CLAIM.s6), rowOf(28, SAME1), rowOf(35, CLAIM.s2), rowOf(36, CLAIM.s5, null, { main: 'اخلاق', key: 'kEth' }), rowOf(40, CLAIM.s3)], 10), c = corpusOf();
  const s = bridgeSaid_(old, CTX(), c);
  ok('الف.۱ سیاههٔ پیش از ۲۳.۹ ستونِ بخش ندارد: بخش از خودِ حرف پیدا می‌شود — و فقط دوازده درسِ پیش (نه ۲۰ و ۲۷)، نه همین درس، نه مجموعهٔ دیگر',
     J(s.list.map((x) => [x.ep, x.sectionId])) === J([[35, 's2'], [28, 's1']]) && s.map['kRef\u0000s1'] === 28 && s.map['kRef\u0000s2'] === 35, J(s.list.map((x) => [x.ep, x.sectionId])));
  const twice = bridgeSaid_(hubOf([rowOf(29, SAME1), rowOf(33, CLAIM.s1), rowOf(31, CLAIM.s2)]), CTX(), corpusOf());
  ok('الف.۱-ب بخشی که در دو درس گفته شده یک بار در حافظه است، با تازه‌ترین درسش', J(twice.list.map((x) => [x.ep, x.sectionId]).sort()) === J([[31, 's2'], [33, 's1']]), J(twice.list.map((x) => [x.ep, x.sectionId])));
  const T = c[0].text;
  ok('الف.۲ نشانه در فهرستِ کتاب فقط کنارِ همان دو بخش است و هیچ بخشی از فهرست نمی‌افتد',
     T.split(BRIDGE_SAID_MARK).length === 3 && T.indexOf('[s1] ' + BRIDGE_SAID_MARK) !== -1 && T.indexOf('[s2] ' + BRIDGE_SAID_MARK) !== -1 && Object.keys(SECS).every((k) => T.indexOf('[' + k + '] ') !== -1));
  const p = bridgePrompt_(CTX(), c, null, s), p0 = bridgePrompt_(CTX(), corpusOf(), null, { list: [], map: {} });
  ok('الف.۳ برنامه‌ریز شنیده‌ها را با شمارهٔ درس می‌بیند و قاعده‌اش را؛ مجموعه‌ای که چیزی نگفته، قاعده‌ای هم نمی‌بیند',
     p.indexOf('(درسِ 28): ' + SAME1) !== -1 && /شنونده شنیده، دوباره گفته نمی‌شود/.test(p) && !/شنونده شنیده، دوباره/.test(p0) && p0.indexOf(BRIDGE_SAID_MARK) === -1);
  ok('الف.۴ مرورِ بزرگ حافظه ندارد (کارش دوباره‌گفتن است)، و `BRIDGE_REPEAT_LESSONS: 0` خاموشش می‌کند', (() => { const k = CFG.BRIDGE_REPEAT_LESSONS, a = bridgeSaid_(old, CTX({ recap: true }), corpusOf()).list.length;
    CFG.BRIDGE_REPEAT_LESSONS = 0; const b = bridgeSaid_(old, CTX(), corpusOf()).list.length; CFG.BRIDGE_REPEAT_LESSONS = k; return a === 0 && b === 0; })());
}
{
  /* کتاب از نو ساخته شده: s1ِ سیاهه حالا بخشِ دیگری است و همان حرف زیرِ شمارهٔ تازه نشسته. */
  const now = bookOf(['s2', 's3']); now.chapters[0].sections.push({ id: 's1', title: SECS.s5[0], body: SECS.s5[1], addedIn: '3' }, { id: 's9', title: SECS.s1[0], body: SECS.s1[1], addedIn: '3' });
  const keep = BOOK; BOOK = { kRef: now };
  const s = bridgeSaid_(hubOf([rowOf(38, SAME1, 's1')]), CTX(), corpusOf()); BOOK = keep;
  ok('الف.۵ کتابی که از نو شماره خورده: شمارهٔ سیاهه فقط اگر هنوز همان بخش باشد پذیرفته می‌شود', ids(s.list) === 's9', J(s.list.map((x) => [x.sectionId, x.title])));
  const mix = 'پوپر می‌پرسد کدام مشاهده پیشاپیش نظریه را باطلش می‌کند؛ مشاهده هرگز خنثی نیست.', by = (sid) => ids(bridgeSaid_(hubOf([rowOf(38, mix, sid)]), CTX(), corpusOf()).list);
  ok('الف.۵-ب حرفی که واژه‌هایش به بخشِ دیگری نزدیک‌تر است: شمارهٔ سیاهه (از شاهد) حرفِ آخر را می‌زند، نه شمارِ واژه', by('s2') === 's2' && by('') === 's1', J([by('s2'), by('')]));
  const two = [['kRef', 'فلسفهٔ علم'], ['kEth', 'اخلاق']]; BOOK = { kRef: keep.kRef, kEth: { chapters: [{ title: 'خیر', sections: [{ id: 's1', title: 'سود', body: 'کارِ درست بیشترین خوشی را برای بیشترین مردم می‌آورد و بنتام این را حساب‌پذیر می‌دانست.' }] }] } };
  const r = bridgeSaid_(hubOf([rowOf(39, SAME1, '', { ref: 'نامِ پیشینِ همان کتاب' })]), CTX(), corpusOf(two)); BOOK = keep;
  ok('الف.۶ نامِ کتاب در تخته عوض شده: خودِ حرف نشان می‌دهد از کدام کتاب بود', r.list.length === 1 && r.list[0].seriesKey === 'kRef' && r.list[0].sectionId === 's1', J(r.list.map((x) => [x.seriesKey, x.sectionId])));
  const n = bridgeSaid_(hubOf([rowOf(31, SAME1, '', { key: '' }), rowOf(33, CLAIM.s3, '', { key: '', main: 'اخلاق' })]), CTX(), corpusOf());
  ok('الف.۷ ردیفِ بی‌کلید (پیش از ۶.۸۲) با نامِ مجموعه شناخته می‌شود', J(n.list.map((x) => [x.ep, x.sectionId])) === J([[31, 's1']]), J(n.list.map((x) => x.ep)));
}
{
  const c = corpusOf(), s = bridgeSaid_(hubOf([rowOf(38, SAME1, 's1')]), CTX(), c); let seen = '';
  put({ geminiText_: (p) => { seen = p; return { picks: [{ seriesKey: 'kRef', sectionId: 's1' }, { seriesKey: 'kRef', sectionId: 's3' }] }; } });
  const long = 'الف '.repeat(2900) + 'واپسین‌بندِ درس', got = bridgeScout_(CTX({ digest: long }), c, s);
  ok('الف.۸ پیش‌آهنگ بخشِ گفته‌شده را اگر هم برگزیند، خوانده نمی‌شود؛ و تهِ خلاصهٔ درس را هم می‌بیند (پیش‌تر ۹۰۰۰ از ۱۲۰۰۰)',
     J(got) === J([{ seriesKey: 'kRef', sectionId: 's3' }]) && seen.indexOf('واپسین‌بندِ درس') !== -1 && seen.indexOf(BRIDGE_SAID_MARK + ' آمده') !== -1, J(got));
}

console.log('=== ب) سدِ کد: تکرار، جای تمرین، و همزاد ===');
{
  const c = corpusOf(), s = bridgeSaid_(hubOf([rowOf(38, SAME1, 's1'), rowOf(39, 'زمین‌لرزه‌های بزرگ پس‌لرزه‌های فراوان دارند و سازوکار گسل‌ها هنوز ناشناخته مانده است.', '')]), CTX(), c),
    other = 'ادعایی که با هر رویدادی سازگار بماند بیرونِ مرزِ علم می‌افتد.';
  const v = bridgeSieve_([link('s1', { claim: other }), link('s3'), link('s4', { claim: 'زمین‌لرزه‌های بزرگ پس‌لرزه‌های فراوان دارند و سازوکار گسل‌ها ناشناخته است.' }), link('s5')], [], s, c);
  ok('ب.۱ همان بخش با واژه‌های دیگر، و همان حرف از بخشِ ناشناخته، هر دو «تکراری» با شمارهٔ درس؛ بخش‌های نگفتهٔ همان کتاب می‌مانند',
     !bridgeSameClaim_(bridgeWords_(other), bridgeWords_(SAME1)) && ids(v.links) === 's3,s5' && J(v.dropped.map((d) => [d.kind, d.why])) === J([['repeat', 'همین در درسِ 38 گفته شده'], ['repeat', 'همین در درسِ 39 گفته شده']]), J([ids(v.links), v.dropped.map((d) => d.why)]));
  const no = ['تمرین‌ها', 'تمرین', 'تمرین‌های فصلِ سوم', 'پرسش‌ها', 'پرسش‌های مروری', 'سؤال‌ها', 'سوالاتِ پایانِ فصل', 'پرسش‌های پایانی و تمرین‌ها', 'خودآزمایی', 'کتاب‌شناسی توصیفی (بخشِ نخست)', 'منابع', 'فهرستِ منابع و مآخذ'],
    yes = ['منابع موجه‌سازی، معرفت و صدق', 'تمایز میان پرسش از واژه و پرسش از شیء', 'پرسشِ شکاک', 'بررسی منابع باور', 'سؤالِ اصلیِ فلسفه', 'تمرین چگونه مهارت می‌سازد؟', 'منابع حافظه و ادراک'];
  ok('ب.۲ جای تمرین و پرسش و کتاب‌شناسی کنار می‌رود و هیچ سرتیترِ درس اشتباه گرفته نمی‌شود', no.every(bridgeNoPlace_) && !yes.some(bridgeNoPlace_), J([no.filter((x) => !bridgeNoPlace_(x)), yes.filter(bridgeNoPlace_)]));
  const e = bridgeSieve_([link('s3', { atHeading: 'تمرین‌ها' }), link('s4')], [], { list: [], map: {} }, c);
  ok('ب.۳ ارجاعِ درونِ «تمرین‌ها» با علتش کنار می‌رود و بقیه می‌مانند', ids(e.links) === 's4' && e.dropped[0].kind === 'place' && /جوابِ تمرین/.test(e.dropped[0].why), J(e.dropped.map((d) => d.why)));
  const first = link('s3', { relation: '' }), t = bridgeSieve_([first, link('s3', { atHeading: 'جایی دیگر', gain: 'افزودهٔ تازه' }), link('s5', { atHeading: 'بخشِ s3' })], [], { list: [], map: {} }, c);
  ok('ب.۴ همان حرف در دو جای یک درس یکی می‌شود (نسبتِ جامانده از همزادش می‌آید)، و دو ارجاع در یک جا هم', t.links.length === 1 && t.links[0] === first && /می‌سنجد/.test(first.relation) && first.gain === 'افزودهٔ تازه' && !t.dropped.length, J([t.links.length, first.relation, first.gain]));
}

{
  const big = { chapters: [{ title: 'همه', sections: Array.from({ length: 285 }, (_, i) => ({ id: 's' + i, title: 'عنوانِ بخشِ شمارهٔ ' + i + ' دربارهٔ یک بحثِ معرفت‌شناختیِ نسبتاً بلند', body: 'متن', takeaway: 'چکیدهٔ همین بخش که می‌گوید چه حرفی در آن هست و پیش‌آهنگ باید پیش از برگزیدن ببیندش، شمارهٔ ' + i + '.' })) }] }, keep = BOOK;
  BOOK = { kRef: big }; const c = corpusOf()[0]; BOOK = keep;
  ok('ب.۵ کتابی به بزرگیِ واقعی (۲۸۵ بخش) با چکیدهٔ همهٔ بخش‌ها به پیش‌آهنگ می‌رسد، نه فقط با عنوان', !c.over && !c.tight && /چکیدهٔ همین بخش[^\n]*شمارهٔ 284/.test(c.text), J([c.over, c.tight, c.text.length]));
}

console.log('=== پ) داورِ جدا، پیش از نوشتن ===');
const NONE = { list: [], map: Object.create(null) };
const judged = (links, answer, o) => { const c = corpusOf(), s = (o || {}).said || NONE, v = bridgeSieve_(links, [], NONE, c), calls = []; log.length = 0;
  put({ geminiText_: (p, sch, max, op) => { calls.push({ p, sch, max, op }); if (answer instanceof Error) throw answer; return answer; } });
  return Object.assign(bridgeJudge_(CTX((o || {}).ctx), c, v.links, s, (o || {}).strict || {}), { calls }); };
const V = (n, depth, repeat, why) => ({ n, adds: 'x', depth, repeat: repeat || 'خیر', why: why || 'علت' + n });
{
  const r = judged([link('s1'), link('s3'), link('s4')], { verdicts: [V('ارجاع ۱', 'عمیق'), V('۲', 'سطحی', '', 'همان حرفِ درس با نامِ دیگر'), V('3', 'متوسط')] });
  ok('پ.۱ «سطحی» با علتِ داور کنار می‌رود و عمیق و متوسط می‌مانند؛ شمارهٔ فارسی و «ارجاع ۱» هم خوانده می‌شود',
     ids(r.links) === 's1,s4' && r.state === 'شد' && r.dropped[0].kind === 'shallow' && r.dropped[0].why === 'همان حرفِ درس با نامِ دیگر', J([ids(r.links), r.state]));
  const p = r.calls[0].p;
  ok('پ.۲ یک فراخوانِ کوچک، و داور متنِ کاملِ همان بخش‌ها را می‌بیند، نه بخش‌های دیگر را', r.calls.length === 1 && r.calls[0].max === 6144 && (r.calls[0].op || {}).exact === true &&
     [SECS.s1[1], SECS.s3[1], SECS.s4[1]].every((x) => p.indexOf(x) !== -1) && p.indexOf(SECS.s6[1]) === -1, p.length);
  ok('پ.۳ «سطحی» و «عمیق» برای داورِ شب و این داور یک تعریف دارد', p.indexOf(BRIDGE_DEPTH_DEF) !== -1 && bridgeAuditPrompt_({ seriesName: 'منطق', text: '', links: [] }, []).indexOf(BRIDGE_DEPTH_DEF) !== -1);
}
{
  const part = judged([link('s1'), link('s3')], { verdicts: [V('2', 'سطحی')] }), lp = log.join('\n'), err = judged([link('s1')], new Error('503 شلوغ')), le = log.join('\n'), odd = judged([link('s1')], { verdicts: [V('9', 'سطحی')] });
  ok('پ.۴ حکمی که نیامد ارجاع را نمی‌اندازد و «ناقص» ثبت می‌شود', ids(part.links) === 's1' && part.state === 'ناقص' && /1 پیشنهاد از 2 بی‌داوری ماند/.test(lp), lp);
  ok('پ.۵ مدل جواب نداد، یا حکمِ شمارهٔ ناموجود داد ⇒ همه می‌مانند، «نشد»، با علت در لاگ', err.links.length === 1 && err.state === 'نشد' && /503/.test(le) && odd.links.length === 1 && odd.state === 'نشد', J([err.state, odd.state, le]));
  const heard = bridgeSaid_(hubOf([rowOf(38, SAME1, 's1')]), CTX(), corpusOf()), ans = { verdicts: [V('1', 'عمیق', 'بله', 'همان معیارِ پوپر')] };
  const a = judged([link('s3')], ans, { said: heard }), b = judged([link('s3')], ans);
  ok('پ.۶ «بله، تکراری است»ِ داور فقط وقتی حساب است که شنونده چیزی شنیده باشد', a.dropped.length === 1 && a.dropped[0].kind === 'repeat' && a.calls[0].p.indexOf(SAME1) !== -1 && b.links.length === 1, J([a.links.length, b.links.length]));
}
{
  const vs = { verdicts: [V('1', 'متوسط'), V('2', 'عمیق')] }, on = { kRef: { on: true, bad: 2 } }, x = judged([link('s1'), link('s3')], vs, { strict: on }), y = judged([link('s1'), link('s3')], vs, { strict: { kOther: { on: true } } });
  ok('پ.۷ زیرِ سخت‌گیریِ خودکار فقط «عمیق» می‌ماند — به حکمِ داور، نه به «قوی»ِ خودِ پیشنهاددهنده', ids(x.links) === 's3' && x.dropped[0].kind === 'shallow' && y.links.length === 2, J([ids(x.links), y.links.length]));
  const late = judged([link('s1')], { verdicts: [V('1', 'سطحی')] }, { ctx: { t0: Date.now() - CFG.BRIDGE_JUDGE_SEC * 1000 - 5000 } }), ll = log.join('\n'), early = judged([link('s1')], { verdicts: [V('1', 'سطحی')] }, { ctx: { t0: Date.now() - 60000 } });
  ok('پ.۸ اجرایی که پیر شده داوری نمی‌کند — وقتش مالِ نوشتنِ درس است — و همین را می‌گوید', !late.calls.length && late.links.length === 1 && late.state === 'نشد' && /وقتِ اجرا/.test(ll) && early.calls.length === 1 && !early.links.length, J([late.calls.length, early.calls.length]));
  const k = CFG.BRIDGE_PREJUDGE; CFG.BRIDGE_PREJUDGE = false; const off = judged([link('s1')], { verdicts: [V('1', 'سطحی')] }); CFG.BRIDGE_PREJUDGE = k;
  ok('پ.۹ کلیدِ خاموشی دارد', !off.calls.length && off.links.length === 1 && off.state === '');
}

console.log('=== ت) برنامه: پرسشِ دوم فقط وقتی لازم است، و به دورِ اول اضافه می‌شود ===');
/** `plans`: پاسخِ برنامه‌ریز به ترتیبِ دور. `verdict(claim)`: حکمِ داور. */
const plan = (plans, verdict, o) => { const asked = [], c = corpusOf(), hub = hubOf((o || {}).rows || []), s = bridgeSaid_(hub, CTX(), c); log.length = 0;
  put({ geminiText_: (p, sch) => { if (sch === BRIDGE_SCOUT_SCHEMA) return { picks: Object.keys(SECS).slice(0, 5).map((x) => ({ seriesKey: 'kRef', sectionId: x })) };
    if (sch === BRIDGE_PRE_SCHEMA) { const cl = p.split('── ارجاع‌های پیشنهادی ──')[1].split(/\n(?=\d+\) به )/).slice(1); return { verdicts: cl.map((t, i) => V(String(i + 1), verdict(t))) }; }
    asked.push(p); const a = plans[asked.length - 1]; if (a instanceof Error) throw a; return a; } });
  const r = bridgePlan_(CTX((o || {}).ctx), c, s) || { links: [], dropped: [], gate: {}, none: 'null' }; return { r, asked, more: (asked[1] || '').split('── یک بار دیگر ──')[1] || '' }; };
const good = () => 'عمیق', sums = (g) => g.offered === g.kept + g.quote + g.place + g.repeat + g.shallow + g.other;
{
  const a = plan([{ links: [link('s1'), link('s3')] }, { links: [link('s4')] }], (t) => (/هیوم/.test(t) ? 'سطحی' : 'عمیق'), { rows: [rowOf(38, SAME1, 's1')] });
  ok('ت.۱ هیچ پیشنهادی نماند ⇒ یک بار دیگر، با علتِ هر کدام و «از بخش‌های دیگر»؛ یافتهٔ دورِ دوم می‌نشیند', a.asked.length === 2 && ids(a.r.links) === 's4' && a.more.indexOf(CLAIM.s1.slice(0, 40)) !== -1 && /همین در درسِ 38 گفته شده/.test(a.more) && /بخش‌های دیگرِ/.test(a.more), J([a.asked.length, ids(a.r.links)]));
  ok('ت.۲ کارنامه: ۳ پیشنهاد ⇐ ۱ ماند، ۱ تکراری، ۱ سطحی؛ و هر افتاده با متن و علت برمی‌گردد', J([a.r.gate.offered, a.r.gate.kept, a.r.gate.repeat, a.r.gate.shallow, a.r.gate.judge]) === J([3, 1, 1, 1, 'شد']) && sums(a.r.gate) &&
     J(a.r.dropped.map((d) => d.kind)) === J(['repeat', 'shallow']) && a.r.dropped.every((d) => d.claim && d.why && d.series === 'فلسفهٔ علم'), J(a.r.gate));
  const b = plan([{ links: [link('s1'), link('s3')] }], (t) => (/هیوم/.test(t) ? 'سطحی' : 'عمیق'));
  ok('ت.۳ یکی ماند ⇒ پرسشِ دومی در کار نیست (هزینه و وقت)', b.asked.length === 1 && ids(b.r.links) === 's1' && b.r.gate.shallow === 1);
  const fake = link('s4', { quote: 'این جمله در هیچ صفحه‌ای از آن کتاب نوشته نشده و ساختگی است' });
  const c = plan([{ links: [link('s1'), fake] }, new Error('503')], good), d = plan([{ links: [link('s1'), fake] }, { links: [link('s1', { claim: SAME1 }), link('s4')] }], good);
  ok('ت.۴ شاهدِ یکی ساختگی بود و دورِ دوم شکست خورد ⇒ پذیرفته‌شدهٔ دورِ اول می‌ماند (پیش‌تر با آن می‌رفت)', c.asked.length === 2 && ids(c.r.links) === 's1' && c.r.gate.quote === 1 && sums(c.r.gate) && c.more.indexOf(CLAIM.s1.slice(0, 40)) !== -1, J([c.asked.length, ids(c.r.links), c.r.none]));
  ok('ت.۵ دورِ دوم اضافه می‌کند: همان پذیرفته‌شده دو بار نمی‌آید و یافتهٔ تازه کنارش می‌نشیند', ids(d.r.links) === 's1,s4' && sums(d.r.gate) && d.r.gate.other === 1, J([ids(d.r.links), d.r.gate]));
  const old = { ctx: { t0: Date.now() - CFG.BRIDGE_ASK_SEC * 1000 - 5000 } }, e = plan([{ links: [link('s1'), fake] }, { links: [link('s4')] }], good, old);
  ok('ت.۶ اجرایی که از مهلت گذشته دوباره نمی‌پرسد و همان را که دارد می‌دهد', e.asked.length === 1 && ids(e.r.links) === 's1' && /پرسشِ دوم انجام نشد/.test(log.join('\n')), J([e.asked.length, ids(e.r.links)]));
  const f = plan([{ links: [link('s1')] }, { links: [link('s3', { atHeading: 'تمرین‌ها' })] }], () => 'سطحی');
  ok('ت.۷ دو دور و هیچ ⇒ درس بی‌ارجاع می‌ماند و علتش به عدد نوشته می‌شود، نه «مدل چیزی نیافت»', !f.r.links.length && f.r.none === 'هیچ‌کدام از 2 پیشنهاد نماند: در جای تمرین ۱ · سطحی ۱', f.r.none);
  const g = plan([{ links: [], none: 'نسبتِ واقعی‌ای نبود.' }], good);
  ok('ت.۸ مدلی که خودش «نسبتی نبود» گفت، دوباره پرسیده نمی‌شود و جمله‌اش می‌ماند', g.asked.length === 1 && g.r.none === 'نسبتِ واقعی‌ای نبود.' && g.r.gate.offered === 0);
  const h = plan([{ links: [link('s1', { kind: 'هم‌خانواده' }), link('s3', { say: 'کوتاه' }), link('s4')] }], good);
  ok('ت.۹ پیشنهادِ نامعتبر (نسبتِ اختراعی، گفتارِ کوتاه) هم در کارنامه شمرده می‌شود', ids(h.r.links) === 's4' && h.r.gate.other === 2 && sums(h.r.gate) && h.asked.length === 1, J(h.r.gate));
  const w = bridgeBlock_({ links: h.r.links }, 'منطق');
  ok('ت.۱۰ برنامه‌ریز باید بگوید «چه می‌افزاید»، و نویسنده همان را می‌گیرد؛ هر دو مرزِ تازه را می‌بینند', w.indexOf('معیاری که درس نیاورده است.') !== -1 && /این دقیقاً همان است که/.test(w) && /تمرین و پرسش هیچ ارجاعی/.test(w) && /چه چیزی می‌فهمد که خودِ درس نگفته/.test(h.asked[0]) && /هرگز بخشِ تمرین، پرسش یا کتاب‌شناسی نباشد/.test(h.asked[0]));
}
back();

console.log('=== ث) دو درسِ پشتِ هم، از درِ خودِ تولید ===');
const TERMS = 'قیاس مقدمه نتیجه صغری کبری استلزام گزاره تعریف جنس فصل نوع مصداق مفهوم کلی جزئی نقیض عکس مغالطه برهان جدل خطابه حد رسم تصور تصدیق بدیهی نظری ضرورت امکان امتناع'.split(' ');
const LESSON = (n) => 'دقیقهٔ ' + n + '. مدرس مفهوم را تعریف می‌کند و مثال می‌زند. ' + Array.from({ length: 260 }, (_, i) => TERMS[(n * 37 + i * 11) % TERMS.length]).join(' ') + '.';
CFG.SERIES_AUTO_CAT_TRUST = true;
L.buildSources([{ fid: 'A', name: 'منطقِ کاربردی', parts: 9, chunks: 11, textFn: LESSON }, { fid: 'R', name: 'فلسفهٔ علم', parts: 3, chunks: 8, textFn: LESSON }]);
L.setJudge((es) => ({ verdicts: es.map((e, i) => ({ key: e.key, isCourse: 'بله', score: '85', kindOfContent: 'دورهٔ آموزشی', about: 'آموزشِ گام‌به‌گام.', topic: 'منطق', category: 'علمی و آموزشی', level: 'میانی', related: '', orderHint: String(i + 1), why: 'تعریف دارد.' })) }));
L.installStub();
let PLAN = [], ASKED = [], WRITER = '', VERDICT = good; const base = global.__STUB, reply = (o) => ({ code: 200, json: { candidates: [{ content: { parts: [{ text: J(o) }] } }] } });
global.__STUB = (url, body) => {
  const t = body && body.contents ? String(body.contents[0].parts[0].text || '') : '';
  if (/انتخابِ چیزی است که باید کامل خوانده شود/.test(t)) return reply({ picks: Object.keys(SECS).map((s) => ({ seriesKey: REF, sectionId: s, why: 'x' })) });
  if (/کشفِ \*\*نسبت\*\* میان یک درسِ/.test(t)) { ASKED.push(t); return reply({ links: PLAN.shift() || [], none: '' }); }
  if (/داوریِ ارجاع‌ها پیش از نوشتنِ درس/.test(t)) return reply({ verdicts: t.split('── ارجاع‌های پیشنهادی ──')[1].split(/\n(?=\d+\) به )/).slice(1).map((x, i) => V(String(i + 1), VERDICT(x))) });
  const r = base(url, body);
  /* نویسندهٔ سربه‌راه: متنِ گفتاریِ هر ارجاع را در همان بخشی که بلوک گفته می‌نشاند. */
  try { const q = r.json.candidates[0].content.parts[0], o = JSON.parse(q.text);
    if (o && o.sections) { if (t.indexOf('قاعده‌های سختِ این برنامه') !== -1) WRITER = t;
      const say = {}; let at = ''; WRITER.split('\n').forEach((l) => { const a = l.match(/^• در بخشِ «(.+?)» — نسبت/), b = l.match(/^ {2}پیشنهادِ گفتاری: (.+)$/); if (a) at = a[1]; if (b) (say[at] = say[at] || []).push(b[1]); });
      o.sections.forEach((x, i) => { x.narration = 'بخشِ ' + (i + 1) + '. ' + (say[x.heading] || []).join(' ') + ' ' + 'روایتِ کاملِ این بخش با جزئیات و توضیحِ گام‌به‌گام. '.repeat(20); }); q.text = J(o); } } catch (e) {}
  return r; };
hush(() => { L.syncAll(60); judgeSeries(false, Date.now() + 60000); });
const hub = getHub_(), keyOf = (n) => readSeriesReg_(hub).rows.filter((r) => String(r.vals[SC.NAME - 1]) === n)[0], MAIN = keyOf('منطقِ کاربردی').key, REF = keyOf('فلسفهٔ علم').key;
const at = (s, h, o) => link(s, Object.assign({ seriesKey: REF, atHeading: h }, o || {}));
const files = () => global.__FILES.filter((f) => !f._trashed), jsonOf = (f) => JSON.parse(f.getBlob().getDataAsString());
/** یک درسِ تازه: قسمتِ نیمه‌تمامِ پیشین کنار (این‌جا فقط متن سنجیده می‌شود)، و پروندهٔ همین قسمت. */
const lesson = (plans) => { delete P()[PK.SP_PENDING]; PLAN = plans; ASKED = []; WRITER = ''; const r = hush(() => produceSpecialEpisode({ manual: true }));
  const f = files().filter((x) => x.getName() === '_special.json').map(jsonOf).filter((x) => Number(x.epNum || x.episode || x.number) === Number(r.episode))[0]; return { r, meta: f || {} }; };
{
  const rg = readSeriesReg_(hub); hush(() => { putBook(seriesFolder_(rg, rg.byKey[REF])); bridgeSave_(hub, MAIN, [REF]); });
  function putBook(folder) { folder.createFile(Utilities.newBlob(J(bookOf(Object.keys(SECS))), 'application/json', handoutJsonName_())); }
  /* تبِ سیاهه از پیش هست، با ده ستون و یک ردیفِ مجموعه‌ای دیگر. */
  const sh = hub.insertSheet(CFG.BRIDGE_TAB); sh.appendRow(BRIDGE_HEADERS.slice(0, 10)); sh.appendRow(rowOf(1, CLAIM.s6, '', { main: 'اخلاق', key: 'kEth' }).slice(0, 10));
  const rows = () => sh.getRange(1, 1, sh.getLastRow(), 11).getValues().map((x) => x.map(String));
  const A = lesson([[at('s1', 'بخشِ 1'), at('s3', 'بخشِ 2')]]), ra = rows(), snap = files().filter((f) => f.getName() === bridgeSnapName_(A.r.episode)).map(jsonOf)[0] || { links: [] };
  ok('ث.۱ درسِ اول: هر دو ارجاع به نویسنده رسید و گفته شد، و سیاهه بخشِ کتاب را هم نوشت',
     A.r.ok === true && A.r.series === 'منطقِ کاربردی' && WRITER.indexOf('چیزی که شنونده با آن می‌فهمد و درس نگفته: معیاری که درس نیاورده است.') !== -1 &&
     J(ra.slice(2).map((x) => [x[1], x[9], x[10]])) === J([[String(A.r.episode), MAIN, 's1 — مرزِ علم'], [String(A.r.episode), MAIN, 's3 — دامِ استقرا']]), J([A.r, ra.slice(2).map((x) => x[10])]));
  ok('ث.۲ تبِ ده‌ستونی بی آسیب ارتقا یافت: سرستونِ تازه، و ردیفِ پیشین همان', ra[0][10] === 'بخشِ کتاب' && ra[1][2] === 'اخلاق' && ra[1][6] === CLAIM.s6 && ra[1][10] === '', J([ra[0][10], ra[1][2]]));
  ok('ث.۳ عکسِ داورِ شب شمارهٔ بخش را دارد، و کارنامهٔ سد این درس را', J(snap.links.map((b) => b.sectionId)) === J(['s1', 's3']) && J(bridgeGateLog_().map((g) => [g.ep, g.offered, g.kept, g.judge])) === J([[A.r.episode, 2, 2, 'شد']]), J(bridgeGateLog_()));
  const rn = readSeriesReg_(hub); rn.sheet.getRange(rn.byKey[MAIN].row, SC.NAME, 1, 1).setValue('منطق، ویرایشِ تازه');
  const B = lesson([[at('s1', 'بخشِ 1', { claim: SAME1 }), at('s4', 'بخشِ 3')]]), rb = rows();
  ok('ث.۴ درسِ بعد — نامِ مجموعه در تخته عوض شده — همان بخش را پیشنهاد داد: به نویسنده نرسید؛ ارجاعِ تازه رسید', B.r.series === 'منطق، ویرایشِ تازه' &&
     B.r.episode === A.r.episode + 1 && ASKED[0].indexOf('(درسِ ' + A.r.episode + ')') !== -1 && WRITER.indexOf(SAME1) === -1 && WRITER.indexOf(CLAIM.s4) !== -1 && J(rb.slice(4).map((x) => x[10])) === J(['s4 — انقلابِ علمی']), J([B.r, rb.slice(4).map((x) => x[10])]));
  ok('ث.۵ و در پروندهٔ قسمت نوشته می‌شود چه چیزی نرسید و چرا', J((B.meta.bridgesDropped || []).map((d) => [d.kind, d.why, d.claim])) === J([['repeat', 'همین در درسِ ' + A.r.episode + ' گفته شده', SAME1]]) && B.meta.bridges.length === 1 && J(A.meta.bridgesDropped) === '[]', J(B.meta.bridgesDropped));
  const st = bridgeStatus_(hub);
  ok('ث.۶ خطِ روزانه همان را به زبانِ آدم می‌گوید و ایراد نیست', st.alarm === false && st.repeated === 0 && /هیچ‌کدام تکراری نبود · درسِ .+: از ۲ پیشنهاد ۱ به نویسنده رسید \(تکراری ۱\)\.$/.test(st.line), st.line);
  VERDICT = () => 'سطحی'; const C = lesson([[at('s5', 'بخشِ 1')], [at('s6', 'بخشِ 2')]]); VERDICT = good;
  ok('ث.۷ درسی که هیچ ارجاعِ ارزشمندی نداشت ساخته می‌شود، بی بلوکِ ارجاع، با علت در پرونده‌اش', C.r.ok === true && ASKED.length === 2 && WRITER.indexOf('ارجاع به مجموعه‌های پیشین') === -1 && /هیچ‌کدام از 2 پیشنهاد نماند: سطحی ۲/.test(C.meta.bridgeNone) && C.meta.bridges.length === 0 && C.meta.bridgesDropped.length === 2, J([C.meta.bridgeNone, C.meta.bridges]));
  /* کشفِ ارجاع این بار سه دقیقه طول می‌کشد: داوری کنار می‌رود و درس نوشته می‌شود. */
  const R0 = Date, st0 = global.__STUB; let jump = 0; global.Date = class extends R0 { constructor(...a) { if (a.length) super(...a); else super(R0.now() + jump); } static now() { return R0.now() + jump; } };
  let judgedN = 0; global.__STUB = (u, b) => { const t = b && b.contents ? String(b.contents[0].parts[0].text || '') : ''; if (/داوریِ ارجاع‌ها پیش از نوشتنِ درس/.test(t)) judgedN++; const r = st0(u, b); if (/کشفِ \*\*نسبت\*\* میان یک درسِ/.test(t)) jump = 180000; return r; };
  const D = lesson([[at('s5', 'بخشِ 1')]]); global.Date = R0; global.__STUB = st0; const gd = bridgeGateLog_().slice(-1)[0];
  ok('ث.۸ کشفی که سه دقیقه برد: داور صدا زده نمی‌شود، ارجاع می‌ماند، درس نوشته می‌شود و کارنامه می‌گوید «نشد»', D.r.ok === true && judgedN === 0 && gd.ep === D.r.episode && gd.kept === 1 && gd.judge === 'نشد' && WRITER.indexOf(CLAIM.s5) !== -1 && /، داوری نشد/.test(bridgeStatus_(hub).line), J([D.r.ok, judgedN, gd]));
}

console.log('=== ج) خطِ روزانه و داورِ شب: ایراد یعنی وضعِ حالا ===');
const gates = (a) => { delete P()[PK.BRIDGE_GATE]; a.forEach((g) => bridgeGateSave_(g[0], Object.assign({ offered: 2, kept: 1, quote: 0, place: 0, repeat: 1, shallow: 0, other: 0, judge: 'شد' }, g[1] || {}))); };
{
  const S1 = (ep) => rowOf(ep, SAME1, 's1'), clean = [rowOf(33, CLAIM.s3, 's3'), rowOf(34, CLAIM.s4, 's4'), rowOf(35, CLAIM.s5, 's5')];
  gates([]); const a = bridgeStatus_(hubOf([S1(30), S1(31), S1(32)]));
  ok('ج.۱ تکرارهای پیش از سد شمرده و گفته می‌شوند ولی ایراد نیستند', a.repeated === 2 && a.leaked === 0 && !a.alarm && /۳ ارجاع، ۲ تکراری/.test(a.line), a.line);
  gates([[31], [32]]); const b = bridgeStatus_(hubOf([S1(30), S1(31), S1(32)]));
  ok('ج.۲ تکراری که با سد هم گفته شد ایراد است، با شمارهٔ آخرین درس', b.leaked === 2 && b.alarm && b.ep === '32' && /۲ ارجاعِ تکراری از سد گذشت/.test(b.line), b.line);
  gates([[31], [32], [33], [34], [35]]); const c = bridgeStatus_(hubOf([S1(30), S1(31), S1(32)].concat(clean)));
  ok('ج.۳ و پس از سه درسِ تمیز دیگر ایراد نیست (نه دوازده درس)', c.repeated === 2 && c.leaked === 0 && !c.alarm, c.line);
  gates([[33, { kept: 0 }], [34, { kept: 0 }], [35, { kept: 0 }]]); const d = bridgeStatus_(hubOf(clean));
  gates([[33, { kept: 0 }], [34, { offered: 0, kept: 0 }], [35, { kept: 0 }]]); const e = bridgeStatus_(hubOf(clean));
  ok('ج.۴ سدی که سه درسِ پیاپی همه را کنار گذاشت خودش ایراد است؛ درسی که پیشنهادی نداشت نه', d.dry && d.alarm && /بی‌ارجاع ماند/.test(d.line) && !e.dry && !e.alarm, d.line);
  gates(Array.from({ length: 15 }, (_, i) => [i + 1])); gates.n = bridgeGateLog_();
  ok('ج.۵ کارنامه دوازده درسِ آخر را نگه می‌دارد و درسی که دوباره ساخته شد دو بار نیست', gates.n.length === 12 && gates.n[0].ep === 4 && (bridgeGateSave_(15, { offered: 1, kept: 1 }), J(bridgeGateLog_().filter((g) => g.ep === 15).map((g) => g.offered))) === '[1]' && bridgeGateLog_().length === 12, J(bridgeGateLog_().map((g) => g.ep)));
  delete P()[PK.BRIDGE_GATE];
}
{
  let prompt = '';
  const night = (ep, vs, h) => { mocks(); put({ readSeriesReg_: () => regOf([['kRef', 'فلسفهٔ علم'], ['kEth', 'اخلاق']]), logSelfFinding_: () => true, auditReadJson_: () => ({ epNum: ep, seriesName: 'منطق', text: 'متنِ گفته‌شده', links: vs.map((v, i) => ({ seriesKey: 'kRef', seriesName: 'فلسفهٔ علم', kind: 'تأیید', claim: CLAIM['s' + (i + 1)], quote: '', relation: 'x', atHeading: 'y' })) }),
      geminiText_: (p) => { prompt = p; return { verdicts: vs.map((v) => ({ series: 'فلسفهٔ علم', faithful: v[1] || 'بله', depth: v[0], backbone: 'سالم', natural: 'بله', why: 'w' })) }; } });
    const r = bridgeAuditOne_(h, {}, regOf([['kRef', 'فلسفهٔ علم'], ['kEth', 'اخلاق']])); back(); const sh = h.getSheetByName(CFG.BRIDGE_AUDIT_TAB), n = sh.getLastRow(); return { r, act: sh.getRange(n - vs.length + 1, 10, vs.length, 1).getValues().map(String), st: (bridgeStrict_().kRef || {}) }; };
  const h = hubOf([]); delete P()[PK.BRIDGE_STRICT];
  const a = night(41, [['سطحی'], ['عمیق'], ['عمیق']], h), inBook = prompt.split('کتابِ مرجع: «').length - 1;
  ok('ج.۶ یک «سطحی» از سه: شمارنده تکان نمی‌خورد و ردیف همین را می‌گوید', !a.st.bad && /تکان نخورد/.test(a.act[0]) && a.act[1] === 'بی‌اشکال' && a.r.bad === 1, J([a.st, a.act]));
  ok('ج.۷ سه ارجاع به یک کتاب، یک فهرست در پرامپتِ داورِ شب', inBook === 1, inBook);
  const b = night(42, [['سطحی'], ['سطحی'], ['عمیق']], h), c = night(43, [['عمیق'], ['عمیق', 'خیر'], ['عمیق']], h);
  ok('ج.۸ یک درس یک بار شمرده می‌شود (نه دو بار برای دو ارجاع)، و یک نسبتِ دروغ میانِ سه‌تا بس است: سخت‌گیری روشن می‌شود و ارجاع‌های سالمِ همان درس خاموشش نمی‌کنند',
     b.st.bad === 1 && !b.st.on && c.st.bad === 2 && c.st.on === true && /روشن شد/.test(c.act[1]), J([b.st, c.st]));
  const m = bridgeAuditStatus_(h), d = night(44, [['عمیق'], ['متوسط']], h);
  ok('ج.۹ درسِ بی‌ایراد شمارنده را صفر و قفل را باز می‌کند', d.st.bad === 0 && d.st.on === false, J(d.st));
  ok('ج.۱۰ سه درسِ آخر بد ⇒ ایراد، با شمارهٔ درس', m.alarm && m.last.ep === '43' && m.last.eps === 3 && /۳ درسِ آخر: ۴ ایراددار از ۹/.test(m.line), m.line);
  [45, 46].forEach((n) => night(n, [['عمیق'], ['عمیق']], h)); const z = bridgeAuditStatus_(h);
  ok('ج.۱۱ سه درسِ آخر پاک ⇒ ایراد نیست، هرچند پنجرهٔ چهارده‌روزه هنوز بدها را می‌شمارد', !z.alarm && z.recentBad === 4 && /۳ درسِ آخر: بی‌ایراد/.test(z.line), z.line);
  delete P()[PK.BRIDGE_STRICT];
}

console.log('=== چ) ایرادِ مزمن: قسمت شمرده می‌شود، نه روز ===');
const Real = Date, onDay = (k, f) => { const sh = k * 86400000; global.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + sh); } static now() { return Real.now() + sh; } }; try { return f(); } finally { global.Date = Real; } };
{
  const FAKE = (e) => healthEpFact_(e, 'سنجهٔ محتوا در «برنامه» قسمت ' + e + ' — پیوندِ ساختگی: 1.'), DAY = (n) => 'پشتیبان ' + n + ' ساعت عقب است';
  const run = (days) => { delete P()[PK.HEALTH_CHRONIC]; let r; days.forEach(([d, L2]) => { r = onDay(d, () => healthChronic_(L2())); }); return r; };
  const one = run([0, 1, 2, 3, 4, 5].map((d) => [d, () => [FAKE(50), DAY(d)]]));
  ok('چ.۱ سطرِ یک قسمت شش روز آمد ⇒ یک بار؛ ایرادِ روزانهٔ کنارش شش روز', one.n === 1 && one.list[0].days === 6 && !one.list[0].unit && /پشتیبان/.test(one.list[0].text), J(one.list.map((c) => [c.text.slice(0, 20), c.days])));
  const three = run([[0, () => [FAKE(50)]], [1, () => [FAKE(50)]], [2, () => [FAKE(51)]], [3, () => [FAKE(51)]], [4, () => [FAKE(51)]], [5, () => [FAKE(52)]], [6, () => [FAKE(52)]]]), t = three.list[0] || {};
  ok('چ.۲ همان خطا در سه قسمتِ پیاپی ⇒ مزمن، «۳ قسمت»', three.n === 1 && t.days === 3 && t.unit === 'قسمت' && t.ep === '52' && /۳ قسمت\)\.$/.test(three.line), three.line);
  const got = []; put({ logSelfFinding_: (h, f) => { got.push(f); return true; } }); healthChronicFind_(hub, three); back();
  ok('چ.۳ و یافته‌اش قسمت را نام می‌برد، نه «هر روز»', got.length === 1 && /ایرادِ مزمن \(3 قسمتِ پیاپی\)/.test(got[0].title) && /آخری: قسمتِ 52/.test(got[0].detail) && !/هر روز/.test(got[0].detail) && got[0].owner === 'کد', J(got.map((g) => g.title)));
  const gap = run([[0, () => [FAKE(50)]], [1, () => [FAKE(50)]], [2, () => []], [3, () => []], [4, () => []], [5, () => [FAKE(52)]]]);
  ok('چ.۴ قسمتِ میانی آن خطا را نداشت ⇒ زنجیره بریده', gap.n === 0, gap.line);
  P()[PK.HEALTH_CHRONIC] = '{}'; const k = healthSigKey_(healthSig_(FAKE(50))), kd = healthSigKey_(healthSig_(DAY(1))), today = Math.floor(Date.now() / 86400000);
  P()[PK.HEALTH_CHRONIC] = J({ [k]: [today - 4, today - 1, 4], [kd]: [today - 4, today - 1, 4] }); const mig = healthChronic_([FAKE(50), DAY(9)]);
  ok('چ.۵ شمارشِ روزانهٔ پیش از ۲۳.۹ به حسابِ قسمت نمی‌آید؛ ایرادِ روزانه از همان‌جا ادامه می‌دهد', mig.n === 1 && mig.list[0].days === 5 && /پشتیبان/.test(mig.list[0].text), J(mig.list.map((c) => [c.text.slice(0, 20), c.days])));
  delete P()[PK.HEALTH_CHRONIC];
}
/* ── و همان، از درِ خودِ `healthCheck` ── */
const pod = ensureTab_(hub, CFG.TAB_PODCASTS, PODCAST_HEADERS), epRow = (n, v, p) => pod.appendRow([n, Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'), 'عنوانِ ' + n, 'علمی', v, p, '15:00', 'https://a', 'https://s', '', 'ارسال شد', 'a, b', 'ارسال شد', 0, 0]);
const audit = (o) => { P()[PK.AUDIT_LAST] = J({ at: '2026-08-18 02:40', items: [Object.assign({ show: 'variety', showName: 'از همه جا', episode: 70, verdict: 'ضعیف', sections: 5, attribPct: 100, broken: 0, unfit: 0, fake: 0, unfaith: 0, worst: '' }, o)] }); };
const lines = (re) => { const h = hush(healthCheck); return { p: h.problems.filter((x) => re.test(x)), n: (h.notes || []).filter((x) => re.test(x)), all: h }; };
{
  epRow(70, 3, 3); audit({ fake: 1 }); const a = lines(/سنجهٔ محتوا در/).p; audit({ unfaith: 2 }); const b = lines(/سنجهٔ محتوا در/).p; audit({ fake: 1, unfaith: 2 }); const c = lines(/سنجهٔ محتوا در/).p;
  ok('چ.۶ سطرِ سنجهٔ محتوا فقط ایرادی را می‌گوید که هست، نه «فراتر از خام: ۰»', /قسمت 70 — پیوندِ ساختگی: 1\.$/.test(a[0]) && /قسمت 70 — فراتر از خام: 2\.$/.test(b[0]) && /فراتر از خام: 2، پیوندِ ساختگی: 1\.$/.test(c[0]), J([a, b, c]));
  ok('چ.۷ پس دو خطای جدا دو امضا دارند و یکی به پای دیگری شمرده نمی‌شود', healthSig_(a[0]) !== healthSig_(b[0]));
  delete P()[PK.HEALTH_CHRONIC]; audit({ fake: 1 }); let h; for (let d = 1; d <= 4; d++) h = onDay(d, () => lines(/^ایرادهای مزمن/)); const st = JSON.parse(global.__ROOT_FOLDER._files.filter((x) => x.getName() === '_STATUS.json')[0].getBlob().getDataAsString()), full = onDay(4, () => healthChronic_(h.all.problems)).list;
  ok('چ.۸ چهار صبحِ پشتِ هم با همان قسمت: در فهرستِ مزمن نیست — «داوری نوبت نمی‌گیرد» که واقعاً هر روز بود هست — و خودِ سطر هر روز در ایرادهاست', h.all.problems.some((x) => /پیوندِ ساختگی/.test(x)) && !full.concat(st.health.chronic || []).some((c) => /پیوندِ ساختگی/.test(c.text)) && full.some((c) => /در صفِ داوری/.test(c.text) && c.days > 1) && st.health.chronic.length > 3, J(full.map((c) => [c.text.slice(0, 40), c.days])));
  delete P()[PK.AUDIT_LAST]; delete P()[PK.HEALTH_CHRONIC];
}
{
  /* سطرهای ارجاع در ایمیلِ ۱۰: ایراد وقتی هست، وگرنه یادداشت — و با شمارهٔ درس، تا «مزمن» با درس شمرده شود. */
  const bt = hub.getSheetByName(CFG.BRIDGE_TAB), at0 = ensureTab_(hub, CFG.BRIDGE_AUDIT_TAB, BRIDGE_AUDIT_HEADERS), RE = /^ارجاعِ میان‌مجموعه‌ای:/, RA = /^داوریِ ارجاع‌ها:/;
  const verdict = (ep, d) => at0.appendRow([Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'), String(ep), 'منطق', 'فلسفهٔ علم', 'بله', d, 'سالم', 'بله', 'w', '']);
  verdict(1, 'عمیق'); const a = lines(RE), a2 = lines(RA);
  ok('چ.۹ بی‌ایراد: هر دو خط یادداشت‌اند', !a.p.length && a.n.length === 1 && !a2.p.length && a2.n.length === 1, J([a, a2].map((x) => x.p)));
  const L3 = 3; gates([[L3]]); bt.appendRow(rowOf(L3, SAME1, 's1', { main: 'منطقِ کاربردی', key: MAIN })); verdict(L3, 'سطحی');
  const b = lines(RE), b2 = lines(RA);
  ok('چ.۱۰ تکراری که از سد گذشت، و درسِ آخری که داورِ شب بد خواند: هر دو در ایرادها، با شمارهٔ همان درس', b.p.length === 1 && !b.n.length && HEALTH_EP_[b.p[0]] === String(L3) && b2.p.length === 1 && HEALTH_EP_[b2.p[0]] === String(L3), J([b.p, b2.p]));
  /* و بقیهٔ سطرهای یک قسمتِ تمام‌شده هم همان نشانه را دارند. */
  const sp = hub.getSheetByName(CFG.SPECIAL_TAB), row = sp.getLastRow(); sp.getRange(row, XC.DUR, 1, 1).setValue('48:10'); pod.getRange(pod.getLastRow(), 7, 1, 1).setValue('51:00');
  P()[PK.MUSIC_LAST] = J({ episode: 'برنامه — ۷۲', tracks: [], missing: ['آغاز'] }); P()[PK.EP_LAST] = J({ episode: 70, files: 2 });
  delete P()[PK.STATUS_COST];                        // وضعیت از نو نوشته شود، نه از پروندهٔ چند ثانیه پیش
  put({ musicStatus_: () => ({ enabled: true, tracks: 5, last: JSON.parse(P()[PK.MUSIC_LAST]), line: '' }) }); const one = lines(/بلندتر|هیچ موسیقی‌ای پخش نشد|فایلِ صوتی فرستاده شد، نه یکی/).p; back();
  ok('چ.۱۱ «بلندتر از هدف»، «دو فایل» و «بی موسیقی» هم به قسمت بسته‌اند', one.length === 4 && one.every((x) => HEALTH_EP_[x]) && HEALTH_EP_[one.filter((x) => /^درس‌نامه 48:10/.test(x))[0]] === String(sp.getRange(row, XC.NUM, 1, 1).getValue()), J(one.map((x) => [x.slice(0, 46), HEALTH_EP_[x]])));
  delete P()[PK.MUSIC_LAST]; delete P()[PK.EP_LAST]; P()[PK.HEALTH_CHRONIC] = '{}';
  const none = [0, 1, 2].map((d) => onDay(d, () => healthChronic_([healthEpFact_('', 'سطرِ قسمتِ بی‌شماره')]))).pop();
  ok('چ.۱۲ سطری که شمارهٔ قسمتش نیامد مثلِ پیش روزانه شمرده می‌شود', none.n === 1 && none.list[0].days === 3 && !none.list[0].unit, J(none.list)); delete P()[PK.HEALTH_CHRONIC];
}

console.log('=== ح) «تک‌نوع» وقتی ایراد است که سیر عضوِ دیگری داشت ===');
{
  const vg = (ep, pool) => { P()[PK.VG_LAST] = J({ at: '2026-08-18 07:00', ep, title: 't', n: 6, series: 6, loose: 0, out: 0, outWhy: [], pool }); }, mono = /تقریباً تک‌نوع/;
  epRow(71, 0, 6); vg(71, { 'ویدیو': 0, 'عکس': 9, 'صدا': 0, 'سند': 0 }); const a = lines(mono);
  ok('ح.۱ سیری که هر نُه عضوش عکس است: یادداشت با علتِ واقعی، نه ایراد', !a.p.length && a.n.length === 1 && /سیرِ برگزیده عضوِ دیگری از نوعِ دیگر نداشت/.test(a.n[0]), J(a.n));
  vg(71, { 'ویدیو': 2, 'عکس': 6, 'صدا': 1, 'سند': 0 }); const b = lines(mono);
  ok('ح.۲ سیر سه عضو از نوعِ دیگر داشت و هیچ‌کدام نرسید: ایراد، با همان شمار', b.p.length === 1 && /سیر 3 عضو از نوعِ دیگر هم داشت/.test(b.p[0]), J(b.p));
  /* و وضعیت از پروندهٔ نیم ساعت پیش خوانده می‌شود، که هنوز قسمتِ ۷۱ را دارد (`healthStatusFresh_`). */
  let wrote = 0; const ws = writeStatus_; put({ writeStatus_: (...a) => { wrote++; return ws(...a); } }); P()[PK.STATUS_COST] = J({ at: Utilities.formatDate(new Date(Date.now() + 14400000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'), totalSec: 60 });
  epRow(72, 1, 5); vg(72, { 'ویدیو': 1, 'عکس': 7, 'صدا': 0, 'سند': 0 }); const c = lines(mono), read = wrote === 0; back(); delete P()[PK.STATUS_COST]; vg(71, { 'ویدیو': 0, 'عکس': 9, 'صدا': 0, 'سند': 0 }); const d = lines(mono);
  ok('ح.۳ یک عضوِ دیگر داشت و همان رسید: یادداشت، حتی وقتی وضعیت پیش از این قسمت نوشته شده؛ شاهدِ قسمتِ دیگر به حساب نمی‌آید: سطرِ پیشین', read && !c.p.length && c.n.length === 1 && d.p.length === 1 && /تلفیق نوع‌ها آن‌طور که باید انجام نشده\.$/.test(d.p[0]), J([read, c.n, d.p]));
  delete P()[PK.VG_LAST];
  /* و همین شمار را خودِ تولید می‌نویسد: سیر شش عکس و دو ویدئو دارد، داور یک ویدئو را بیرون می‌گذارد. */
  const it = (k, i) => ({ id: k + i, cat: 'علمی', sheet: null, row: i + 2, score: 9 - i, kind: k, topic: 'موضوعِ ' + k + i, msg: 'پیامِ ' + i, summary: 'خلاصهٔ ' + i, body: 'متنِ ' + i + '. '.repeat(3), genre: '' }), ph = [0, 1, 2, 3, 4, 5].map((i) => it('عکس', i)), vd = [it('ویدیو', 6), it('ویدیو', 7)];
  put({ pickCategory_: () => ({ title: 'علمی', items: ph.concat(vd), refs: [], others: [], freshCount: 8 }), crossCandidates_: () => [], dedupeSimilar_: (x) => x, vgApply_: (h, x) => x,
    curateItems_: () => ({ theme: 'سیر', connection: 'پیوند', route: 'راه', chosen: ph.slice(), members: vd.slice(), references: [], rejected: [], reused: [] }),
    curateJudge_: (t, c2, r, ch) => ({ keep: ch.filter((x) => x.id !== 'ویدیو7'), dropped: [{ item: vd[1], why: 'بیرون از سیر' }], why: '' }) });
  delete P()[PK.PENDING]; const made = hush(() => produceEpisode({ manual: true })), rec = JSON.parse(P()[PK.VG_LAST] || '{}'); back();
  ok('ح.۴ تولید اعضای همان سیر را می‌شمارد، بی آنچه داور بیرون گذاشت', made.ok === true && Number(rec.ep) === Number(made.episode) && J(rec.pool) === J({ 'ویدیو': 1, 'عکس': 6, 'صدا': 0, 'سند': 0 }), J([made.ok, made.reason, rec.pool]));
}

console.log('=== خ) جوابِ هر نسخه یک بار: ردیفی که پس از جواب دوباره باز شده، با نصبِ بی‌ربطِ بعدی بسته نمی‌شود ===');
{
  const hq = new Spread('هابِ صف', 'HQ'), q = ensureTab_(hq, CFG.REPORT_TAB, REPORT_HEADERS), nC = REPORT_HEADERS.length; let man = null;
  put({ getHub_: () => hq, readCodeManifest_: () => { if (man === 'خطا') throw new Error('شبکه'); return man; }, logLine_: () => {}, alertCodeRows_: () => {} });
  const F = (key) => ({ priority: 'جدی', category: 'تست', key, title: 'یافتهٔ ' + key, detail: 'شرحِ ' + key, instruction: 'درستش کن', owner: ROWNER_CODE });
  const all = () => q.getRange(2, 1, q.getLastRow() - 1, nC).getValues(), at = (key) => all().findIndex((r) => String(r[RC.ID - 1]).endsWith('#' + key));
  const st = (...k) => k.map((x) => String(all()[at(x)][RC.STATUS - 1])).join('|'), OPEN = RST.NEEDS_CODE, SHUT = RST.INSTALLED;
  const install = (v, answers, src) => { if (answers !== 'خطا') man = { info: { version: v, sourceReportIds: src || [], answers } }; else man = 'خطا'; return hush(() => markCodeRowsInstalled_(v)); };
  /* دو راهِ بازشدن: یافتهٔ خودِ موتور (مُهر می‌مانَد) و گزارشِ ناظر (مُهر پاک می‌شود). */
  const again = (key) => logSelfFinding_(hq, F(key));
  const byMonitor = (key) => { const i = at(key); touchExisting_(q, { row: 2 + i, vals: all()[i] }, { at: Utilities.formatDate(new Date(Date.now() + 3600000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm') }, { title: 'x' }); };
  ['k-one', 'k-two', 'k-three', 'k-four'].forEach(again);
  const A = { '9.30': ['k-one', 'k-two'] };
  const n1 = install('9.30', A), s1 = st('k-one', 'k-two', 'k-three'); again('k-one'); byMonitor('k-two'); const s2 = st('k-one', 'k-two');
  const n2 = install('9.31', Object.assign({ '9.31': [] }, A));
  ok('خ.۱ نصبی که جوابی ندارد، هیچ ردیفی را نمی‌بندد — نه آن که موتور دوباره دید، نه آن که ناظر', n1 === 2 && s1 === [SHUT, SHUT, OPEN].join('|') && s2 === [OPEN, OPEN].join('|') && n2 === 0 && st('k-one', 'k-two') === s2,
     J([n1, s1, s2, n2, st('k-one', 'k-two')]));
  const n3 = install('9.32', Object.assign({ '9.32': ['k-one'] }, A));
  ok('خ.۲ جوابِ تازه همان ردیف را می‌بندد، و فقط همان را', n3 === 1 && st('k-one', 'k-two') === [SHUT, OPEN].join('|'), J([n3, st('k-one', 'k-two')]));
  const n4 = install('9.34', Object.assign({ '9.33': ['k-two'], '9.34': [] }, A));
  ok('خ.۳ نسخهٔ پریده جوابش را از دست نمی‌دهد', n4 === 1 && st('k-two') === SHUT, J([n4, st('k-two')]));
  /* نخستین نصبِ این حافظه: کلیدی در کار نیست، ولی مُهرها می‌گویند تا کجا آمده‌ایم. */
  delete P()[PK.CODE_ANSWERED]; again('k-one'); const n5 = install('9.35', Object.assign({ '9.32': ['k-one'], '9.35': ['k-three'] }, A));
  ok('خ.۴ نصبِ نخست بی حافظه: از مُهرِ ردیف‌ها می‌فهمد — کهنه دوباره اعمال نمی‌شود، تازه می‌شود', n5 === 1 && st('k-one', 'k-three') === [OPEN, SHUT].join('|') && P()[PK.CODE_ANSWERED] === '9.35', J([n5, st('k-one', 'k-three'), P()[PK.CODE_ANSWERED]]));
  const n6 = install('9.36', 'خطا'), m6 = P()[PK.CODE_ANSWERED], n7 = install('9.37', { '9.36': ['k-one'], '9.37': [] });
  ok('خ.۵ بیانیه‌ای که خوانده نشد حافظه را جلو نمی‌بَرد: جوابش با نصبِ بعدی می‌رسد', n6 === 0 && m6 === '9.35' && n7 === 1 && st('k-one') === SHUT, J([n6, m6, n7]));
  const B = { '9.38': ['k-four'] }, n8 = install('9.38', B), back1 = install('9.37', B), was8 = st('k-four'); again('k-four'); const b2 = install('9.37', B), n9 = install('9.39', Object.assign({ '9.39': [] }, B));
  ok('خ.۶ بازگشت به نسخهٔ پیشین: جوابِ نسخهٔ برگشته در نسخهٔ پیشین حساب نیست و با نصبِ بعدی دوباره نوبت می‌گیرد', n8 === 1 && back1 === 0 && was8 === SHUT && b2 === 0 && n9 === 1 && st('k-four') === SHUT, J([n8, back1, was8, b2, n9, st('k-four')]));
  const cq = codeQueue_(hq);
  ok('خ.۷ وضعیتِ روزانه «آخرین جواب» را از مُهرِ آخر می‌خوانَد نه اول، و می‌گوید جواب‌ها تا کدام نسخه اعمال شده', cq.answeredVersion === '9.39' && cq.answeredTo === '9.39' && /9\.30[^|]*\|.*9\.37/.test(String(all()[at('k-one')][RC.DONE - 1])), J([cq.answeredVersion, cq.answeredTo, all()[at('k-one')][RC.DONE - 1]]));
  back(); delete P()[PK.CODE_ANSWERED];
}

console.log('=== د) داورِ ریلز پایان و آغازی را که خودمان خواسته‌ایم ایراد نمی‌گیرد ===');
{
  let asked = ''; put({ geminiText_: (p) => { asked = p; return { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' }; } });
  const HOOK = 'چرا وقتی چشممان را می‌بندیم هنوز مطمئنیم میز سرِ جایش است؟', S = ['چون ذهن فقط از چشم خبر نمی‌گیرد.', 'حافظه هم مثلِ دفترچه‌ای کنارِ دست است.'], ANS = 'پس این اطمینان از کنارِ هم گذاشتنِ حس و حافظه می‌آید';
  const ASK = 'اما اگر حافظه هم خطا کند، دیگر به چه تکیه می‌کنیم؟';
  const judge = (lines, opt, lesson) => { asked = ''; igJudge_({ idea: 'یک ایده', lines: lines.map((text) => ({ text })).concat([{ text: 'درسِ کامل در کانال است.', cta: true }]) }, lesson || 'متنِ درس', opt || {}); return (asked.split('متنِ ریلز:\n')[1] || '').split('\n'); };
  const CLOSE = (b, q) => b[0] === [HOOK].concat(S, ANS + '.').join(' ') && b[1].indexOf('«' + q + '»') !== -1 && /\*\*عمدی\*\*/.test(b[1]) && /answersHook/.test(b[1]) && /thirst/.test(b[1]);
  const a = judge([HOOK].concat(S, ANS + '.', ASK));
  ok('د.۱ پرسشِ پایانی از متنِ داوری جداست، متن با جوابِ قلاب تمام می‌شود و داور می‌داند پرسش عمدی است', CLOSE(a, ASK), J(a.slice(0, 2)));
  const b = judge([HOOK].concat(S, ANS + '؛ ' + ASK));
  ok('د.۲ وقتی پرسش با «؛» به خودِ جواب چسبیده، جواب در متن می‌مانَد و فقط پرسش جدا می‌شود', CLOSE(b, ASK), J(b.slice(0, 2)));
  const b2 = judge([HOOK].concat(S, ANS + '، ' + ASK)), whole = ['راستی وقتی حافظه هم گاهی خطا می‌کند، دیگر به چه تکیه کنیم؟', 'اما چرا حرفِ دیگران را می‌شود امتحان کرد، ولی حافظهٔ خودمان را نه؟'];
  ok('د.۲-ب با «، اما …؟» هم همان است (درسِ ۱۲۷)؛ ولی ویرگولِ درونِ خودِ پرسش آن را نمی‌بُرد', CLOSE(b2, ASK) && whole.every((q) => CLOSE(judge([HOOK].concat(S, ANS + '.', q)), q)), J([b2.slice(0, 2)].concat(whole.map((q) => judge([HOOK].concat(S, ANS + '.', q)).slice(0, 2)))));
  const lead = 'ولی یک معمای بزرگ‌تر می‌ماند…', c = judge([HOOK].concat(S, ANS + '.', lead, 'اگر حافظه هم خطا کند چه؟'));
  ok('د.۳ جملهٔ کوتاهِ زمینه‌سازِ همان پرسش هم با آن می‌رود (ایرادِ ۱۳۱.۲)', CLOSE(c, lead + ' اگر حافظه هم خطا کند چه؟'), J(c.slice(0, 2)));
  const long = 'ولی حافظه هر بار که به سراغش می‌رویم کمی دست می‌خورد و نو می‌شود.', c2 = judge([HOOK].concat(S, ANS + '.', long, 'پس کدام خاطره راست است؟'));
  ok('د.۳-ب ولی جملهٔ کامل، هرچند با «ولی» شروع شود، محتواست و داوری می‌شود', c2[0].slice(-long.length) === long && c2[1].indexOf('«پس کدام خاطره راست است؟»') !== -1, J(c2.slice(0, 2)));
  const two = 'اما دربارهٔ چیزهایی که هرگز ندیده‌ایم؛ آیا حافظه آن‌جا هم کمکی می‌کند؟', d = judge([HOOK].concat(S, ANS + '.', two));
  ok('د.۴ «اما دربارهٔ …؛ آیا …؟» همه‌اش پرسش است، نه «جواب؛ پرسش»', CLOSE(d, two), J(d.slice(0, 2)));
  const e = judge([HOOK].concat(S, ANS + '.')), e3 = judge([HOOK, S[0], ASK]);
  ok('د.۵ متنی که با پرسش تمام نمی‌شود، و متنِ سه‌جمله‌ای، دست نمی‌خورند و چیزی از «عمدی» گفته نمی‌شود', e[0] === [HOOK].concat(S, ANS + '.').join(' ') && e3[0] === [HOOK, S[0], ASK].join(' ') && !e[1] && !e3[1], J([e.slice(0, 2), e3.slice(0, 2)]));
  const f = judge([HOOK].concat(S, ANS + '.', ASK), { quote: true });
  ok('د.۶ «جملهٔ کوتاه» پرسشِ پایانی نمی‌خواهد: همه‌اش داوری می‌شود', f[0].slice(-ASK.length) === ASK && !f[1], J(f.slice(0, 2)));
  const R = { recap: true, range: 'مرورِ بزرگِ درس‌های ۱ تا ۱۸' }, g = ['این مروری بر درس‌های ۱ تا ۱۸ است.', 'این یک مرورِ بزرگ از مسیرِ هجده درس است.', 'مروری بر درس‌های ۱ تا ۱۸.'].map((h) => [h, judge([h, HOOK].concat(S, ANS + '.', ASK), R), asked]);
  ok('د.۷ اعلامِ «مرور» با هر جمله‌بندی بیرون از داوری است، نه فقط وقتی با «مروری» شروع شود — و پرسشِ پایانیِ مرور هم', g.every((x) => CLOSE(x[1], ASK) && x[2].indexOf('جملهٔ اعلامِ «' + x[0] + '»') !== -1), J(g.map((x) => x[1][0].slice(0, 60))));
  const h = judge(['مرورِ هجده درس به چه دردی می‌خورد؟'].concat(S, ANS + '.', ASK), R), i = judge(['این مروری بر حافظه است.', HOOK].concat(S, ANS + '.'));
  ok('د.۸ مروری که با پرسش شروع می‌شود قلابش همان است؛ و درسِ عادی اعلامی ندارد', /^مرورِ هجده درس/.test(h[0]) && /^این مروری بر حافظه است/.test(i[0]), J([h[0].slice(0, 40), i[0].slice(0, 40)]));
  /* بخشِ ۱ِ درسِ ۸۵: ۸۱۰۵ نویسه. نویسنده تا ۹۰۰۰ می‌بیند. */
  const ep = { title: 'درس', sections: [{ heading: 'یک', narration: 'جملهٔ درس دربارهٔ حافظه. '.repeat(320) + 'مثالِ دفترچهٔ گمشده همین‌جا بود.' }] }, txt = igJudgeText_(ep, {});
  judge([HOOK].concat(S, ANS + '.'), {}, txt);
  ok('د.۹ داور تا آخرِ همان متنی را می‌بیند که به نویسنده داده شد', txt.length > 7500 && igPrompt_(ep, 'م', 1, {}).indexOf('مثالِ دفترچهٔ گمشده') !== -1 && asked.indexOf('مثالِ دفترچهٔ گمشده') !== -1, String(txt.length));
  back();
}

console.log('=== ذ) شورتزی که هفته‌ها بعد می‌رود، پیوندِ زندهٔ همان روز را دارد؛ و سنجشِ کاور از پنجرهٔ خودش حرف می‌زند ===');
{
  const OLD = 'OLDdefect_9', NEW = 'NEWwhole_29', U = (v) => 'https://www.youtube.com/watch?v=' + v; let live = {}, sent = null, asks = 0, hubs = 0, log = null, units = true, rows = [];
  put({ ytSvc_: () => ({ Videos: { list: (p, o) => { asks++; const s = live[o.id]; return { items: s ? [{ status: { privacyStatus: s } }] : [] }; }, insert: (r) => { sent = r.snippet.description; return { id: 'SHORTID0001' }; }, update: () => ({}) } }),
    logLine_: () => {}, ytPlFor_: () => null, ytQuotaTake_: (n, up) => up ? true : units, igShortQuotaOk_: () => true, igShortLessonToday_: () => false, destGate_: () => ({ ok: true }), ytLeaks_: () => [], tgSend_: () => true, igShortThumb_: () => {},
    tgCaptionLog_: (a, b, c, d, rm) => { log = rm; }, getHub_: () => { hubs++; const h = new Spread('هاب', 'HY' + hubs), t = ensureTab_(h, CFG.YT_TAB || 'انتشار در یوتیوب', YT_HEADERS);
      rows.forEach((x) => { const v = new Array(YT_HEADERS.length).fill(''); v[YU.AT - 1] = '2026-08-01 10:00'; v[YU.SHOW - 1] = 'درس‌نامه'; v[YU.EP - 1] = '29'; v[YU.VID - 1] = x[0]; v[YU.URL - 1] = U(x[0]); v[YU.PRIV - 1] = x[1]; t.appendRow(v); }); return h; },
    __STUB: () => ({ code: 200, bytes: [0, 0, 0, 24, 102, 116, 121, 112], mime: 'video/mp4' }) });
  const go = (l, r, yt) => { YT_PRIV_SEEN_ = {}; delete P()[PK.YT_QUOTA]; live = l; rows = r; sent = null; log = null; asks = hubs = 0;
    const p = { ep: 29, part: 2, parts: 2, lesson: 29, series: 'مجموعهٔ آزمون', short: 'https://x.test/s.mp4', yt: yt || U(OLD), plan: { hook: 'قلاب', coverTitle: 'چرا؟', ytDesc: 'متن.', tags: [] } }; const u = L.quiet(); igShortPub_({ ep: 29, part: 2 }, p); u(); return p; };
  const both = [[OLD, 'public'], [NEW, 'public']], a = go({ [OLD]: 'private', [NEW]: 'public' }, both), aSent = sent, aLog = J(log);
  ok('ذ.۱ ویدئوی درس پس از ساختِ ریلز خصوصی و جایگزین شد ⇒ شورتز به ویدئوی فعلیِ همان درس پیوند می‌دهد، نه به ویدئوی مرده (۱۲۹، بخشِ ۲)', a.shortId === 'SHORTID0001' && a.yt === U(NEW) && aSent.indexOf(U(NEW)) !== -1 && aSent.indexOf(OLD) === -1 && aLog.indexOf(OLD) !== -1, J([a.yt, aSent.slice(0, 90), aLog]));
  const b = go({ [OLD]: 'public' }, both), bH = hubs, bA = asks;
  ok('ذ.۲ ویدئویی که عمومی است دست نمی‌خورد و دفترِ انتشار باز نمی‌شود', b.yt === U(OLD) && sent.indexOf(U(OLD)) !== -1 && bH === 0 && bA === 1 && !b.ytWas, J([b.yt, bH, bA]));
  const c = go({ [OLD]: 'private' }, [[OLD, 'public']]);
  ok('ذ.۳ خصوصی شد و جایگزینی ندارد ⇒ شورتز بی «نسخهٔ کامل» می‌رود، نه با پیوندِ مرده', c.shortId && c.yt === '' && sent.indexOf('نسخهٔ کامل') === -1 && sent.indexOf(OLD) === -1, J([c.yt, sent.slice(0, 80)]));
  units = false; const d = go({ [OLD]: 'private' }, [[OLD, 'public']]), dS = sent; units = true;
  const e = go({ [OLD]: 'unlisted' }, [[OLD, 'unlisted']]), eS = sent, f = go({ [OLD]: 'private', [NEW]: 'private' }, [[OLD, 'public'], [NEW, 'private']]);
  ok('ذ.۴ وضعِ نامعلوم (بی سهمیه) و ویدئوی Unlisted پیوندشان را نگه می‌دارند؛ و جایگزینی که خودش عمومی نیست جای پیوند نمی‌نشیند', dS.indexOf(U(OLD)) !== -1 && d.yt === U(OLD) && eS.indexOf(U(OLD)) !== -1 && e.yt === U(OLD) && f.yt === '', J([d.yt, e.yt, f.yt]));

  const ago = (h) => Utilities.formatDate(new Date(Date.now() - h * 3600000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'), A = (o) => { P()[PK.YT_THUMB_AUDIT] = J(o); return ytThumbAuditLine_(); };
  const idle = { __last: { at: ago(1), checked: 0, same: 0, bad: 0, unsure: 0 }, 'special:1': { at: ago(3), v: 'ok' }, 'special:2': { at: ago(100), v: 'ok' }, 'special:3': { at: ago(30), v: '?', why: 'خوانده نشد' }, 'special:4': { at: ago(24 * 20), v: 'ok' } };
  const l1 = A(idle), l2 = A(Object.assign({}, idle, { 'special:5': { at: ago(9), v: 'bad' } })), l3 = A({ __last: { at: ago(1) }, 'special:4': { at: ago(24 * 20), v: 'ok' }, 'special:6': { at: ago(24 * 30), v: 'bad' } });
  ok('ذ.۵ نوبتی که کسی برای سنجش نداشت خط را «۰ ویدئو» نمی‌کند: سنجش‌های همان دور شمرده می‌شود، کهنه‌ها نه', /در ۸ روزِ اخیر ۳ ویدئو سنجیده شد، ۲ همان نقاشی، ۱ نامعلوم/.test(l1) && l1.indexOf(ago(3)) !== -1 && !/⚠️|عوض‌شده/.test(l1), l1);
  ok('ذ.۶ کاورِ عوض‌شده با نامش گفته می‌شود؛ و سنجشی که یک دورِ کامل هیچ ندیده، هشدار است نه «سالم»', /۴ ویدئو سنجیده شد، ۲ همان نقاشی، ۱ عوض‌شده که برگردانده شد \(special:5\)، ۱ نامعلوم/.test(l2) && /⚠️ ۸ روز است هیچ کاوری سنجیده نشده/.test(l3) && l3.indexOf('special:6') === -1, J([l2, l3]));
  back(); delete P()[PK.YT_THUMB_AUDIT]; delete P()[PK.YT_QUOTA];
}

summary('۲۳.۹');
