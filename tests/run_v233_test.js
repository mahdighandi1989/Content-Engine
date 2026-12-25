/* ══ آزمونِ ۲۳.۳ — داوری که کمتر از نویسنده می‌دید ══
 * «سنجهٔ محتوا» ۳۵ روز «فراتر از خام» گفت و هر چهار جزئیاتی که در قسمتِ ۱۲۲ «ساختگی» خوانده بود در متنِ همان فایل‌ها بود.
 * سه ریشه: ۱) از هر منبع ۹۰۰ نویسه می‌دید و نویسنده تا ۳۷۰۰ نویسه؛ ۲) سنجهٔ «ارجاع گفته شد؟» نامِ لاتینِ رجیستری را در متنِ
 * فارسی می‌گشت، پس ارجاعِ آئودی در هر نُه درسِ ۱۲۱ تا ۱۲۹ «نیامد» خورد و منبعش به داور نرسید؛ ۳) دستورِ همان حکم‌ها با متنِ
 * قسمتِ ۲۴ و ۷۷، و به هر دو برنامه، به‌عنوانِ «قاعدهٔ سخت» می‌رسید. متنِ درسِ این آزمون همان درسِ ۱۲۸ِ منتشرشده است.
 * روی ۲۳.۲ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, info) => {
  if (!c) { console.log('  ❌ ' + n + (info !== undefined ? ' — ' + info : '')); throw new Error('FAILED: ' + n); }
  pass++; console.log('  ✅ ' + n + (info !== undefined ? ' — ' + String(info).slice(0, 200) : ''));
};
const J = JSON.stringify;
const hub = getHub_();
const asJson = (o) => ({ code: 200, json: { candidates: [{ content: { parts: [{ text: J(o) }] } }] } });
/** داورِ ساختگی: پرسش را نگه می‌دارد و حکمِ داده‌شده را برمی‌گرداند. */
let asked = '';
const judge = (sections, advice) => { global.__STUB = function (url, body) {
  if (url.indexOf('/v1beta/models?') !== -1) return { code: 200, json: { models: [
    { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } };
  asked = body.contents[0].parts[0].text;
  return asJson({ verdict: 'ضعیف', advice: advice || '—', sections });
}; };
const v3 = (f) => [0, 1, 2].map((i) => ({ i: String(i), fit: 'مناسب', linked: 'واقعی', faithful: f[i] || 'وفادار', why: f[i] ? 'جزئیات' : '' }));

console.log('=== ۱) داور همان را می‌بیند که نویسنده دید ===');
const LATE = 'راننده می‌گوید سه بار ترمز گرفته بود و پلاکِ کامیون نیمه‌پاک بود';
const fill = (n) => 'این جمله فقط برای پر کردنِ متنِ گفتارِ کلیپ است. '.repeat(40).slice(0, n);
const V = { id: 'V1', kind: 'ویدیو', date: '2026-10-01', topic: 'ت'.repeat(480), msg: 'پ'.repeat(480), summary: fill(880),
            body: fill(1500) + LATE + fill(900), vibe: 'پرتنش', genre: 'اجتماعی', reading: 'روایتِ یک تصادف', role: 'آغاز' };
const P2 = { id: 'P2', kind: 'عکس', topic: 'نانوایی', msg: 'صفِ صبح', summary: 'صفِ نان', body: '' };
{
  const prompt = buildPrompt_('اجتماعی و مردمی', [V, P2], 'نخ', 'پیوند', [], todayWords_(), []);
  ok('۱.۱ پرسشِ نویسنده از هر آیتم همان متنی را دارد که `itemSeenText_` می‌دهد',
     prompt.indexOf('شناسه: V1\n' + itemSeenText_(V)) !== -1 && prompt.indexOf('شناسه: P2\n' + itemSeenText_(P2)) !== -1);
  ok('۱.۲ جزئیاتِ تهِ گفتار در آن هست و سقفش همان ۱۶۰۰ نویسهٔ پیشین است',
     itemSeenText_(V).indexOf(LATE) !== -1 && itemSeenText_(V).indexOf(V.body.slice(0, 1600)) !== -1 && itemSeenText_(V).indexOf(V.body.slice(0, 1601)) === -1);
  ok('۱.۳ آیتمِ بی‌تاریخ و بی‌پیام «undefined» چاپ نمی‌کند', !/undefined|null/.test(itemSeenText_({ id: 'x', kind: 'سند', topic: 'ت' })));
}
const EP = { hook: 'سلام.', outro: 'پایان.', connection: 'پیوند.', sections: [
  { heading: 'تصادف', narration: LATE + '.', sourceIds: ['V1'] },
  { heading: 'نانوایی', narration: 'صفِ نان از صبحِ زود شکل می‌گیرد.', sourceIds: ['P2'] },
  { heading: 'هر دو', narration: 'از جاده تا نانوایی.', sourceIds: ['V1', 'P2'] }] };
const meta = (n) => ({ showName: CFG.SHOW_NAME, episode: n, title: 'ع', category: 'اجتماعی', targetMin: 10 });
let snap = auditSnap_('variety', meta(301), EP, [V, P2], []);
{
  ok('۱.۴ عکسِ قسمت عینِ متنِ نویسنده را نگه می‌دارد', snap.sources.V1.seen === itemSeenText_(V) && snap.sources.P2.seen === itemSeenText_(P2));
  judge(v3(['فراتر']));
  const r = auditRun_(1).results[0];
  ok('۱.۵ و داور همان را می‌بیند — جزئیاتی که در نویسهٔ ۱۵۰۰ِ گفتار بود', asked.indexOf(itemSeenText_(V)) !== -1 && asked.indexOf(LATE) < asked.lastIndexOf(LATE));
  ok('۱.۶ هیچ منبعی «بریده» نیست، پس «فراتر» هنوز «فراتر» است: سنجه برداشته نشده', r.unfaith === 1 && r.unsure === 0 && asked.indexOf('[بریده: همه') === -1, J(r));
  ok('۱.۷ و داور می‌داند خوانشِ سردبیر متنِ خام نیست', asked.indexOf('برداشتِ سردبیرند، نه متنِ خام') !== -1);
}
{
  /* عکس‌های پیش از ۲۳.۳: موضوع و پیام ۳۰۰، گفتار ۱۲۰۰ نویسه، بی `seen`. */
  const old = JSON.parse(J(snap)); old.episode = 302;
  for (const k of ['V1', 'P2']) { const s = old.sources[k]; delete s.seen; s.topic = s.topic.slice(0, 300); s.msg = s.msg.slice(0, 300); s.body = s.body.slice(0, 1200); }
  auditPutJson_(auditSnapName_('variety', 302), old);
  judge(v3(['فراتر', 'فراتر']));
  const r = auditRun_(1).results[0];
  ok('۱.۸ عکسِ کهنه: هرچه مانده کامل دیده می‌شود و کم‌بودنش گفته می‌شود', asked.indexOf(old.sources.V1.body) !== -1 && asked.indexOf('V1 (ویدیو) [بریده: همهٔ این منبع دیده نمی‌شود]') !== -1);
  ok('۱.۹ «فراتر»ِ بخشی که منبعش کم آمده «نسنجیده» است و بخشی که منبعش کامل است نه', r.unsure === 1 && r.unfaith === 1, J(r));
}
{
  const keep = CFG.AUDIT_LESSON_PROMPT_MAX; CFG.AUDIT_LESSON_PROMPT_MAX = 2000;
  const tx = auditItemTexts_(snap, null);
  ok('۱.۱۰ سقفِ کلِ پرسش هست، و کم‌آمدن بی‌صدا نیست', tx.text.V1.length + tx.text.P2.length <= 2000 && tx.cut.V1 === true, tx.text.V1.length + '+' + tx.text.P2.length);
  CFG.AUDIT_LESSON_PROMPT_MAX = keep;
  const long = 'ج'.repeat(3400) + 'پایانِ‌روایت';
  auditSnap_('variety', meta(303), { hook: '', outro: '', connection: '', sections: [{ heading: 'ب', narration: long, sourceIds: ['P2'] }] }, [P2], []);
  judge([{ i: '0', fit: 'مناسب', linked: 'واقعی', faithful: 'وفادار', why: '' }]);
  auditRun_(1);
  ok('۱.۱۱ روایتِ بلند هم تا آخر داوری می‌شود، نه ۲۵۰۰ نویسهٔ اولش', asked.indexOf('پایانِ‌روایت') !== -1);
}
{
  /* داورِ وفاداریِ حینِ ساخت (`groundEpisode_`) جمله را حذف می‌کند؛ سقفِ ۵۰۰۰ِ منبعش تهِ منبعِ سوم را می‌بُرید. */
  const its = [1, 2, 3].map((n) => Object.assign({}, V, { id: 'G' + n, body: fill(1500) + 'نشانهٔ' + n + 'پایان' }));
  const g = { title: 'ع', hook: 'ه', outro: 'پ', sections: [{ heading: 'سه منبع', narration: 'سه کلیپِ جاده کنارِ هم.', sourceIds: ['G1', 'G2', 'G3'] }] };
  let seen = '';
  groundEpisode_(g, its, { judge: (p) => { seen = p; return { bad: [] }; } });
  ok('۱.۱۲ داورِ وفاداریِ حینِ ساخت هم منبعِ سومِ یک بخش را تا آخر می‌بیند', seen.indexOf('نشانهٔ3پایان') !== -1, seen.length + ' نویسه');
}

console.log('=== ۲) حکم‌های قبلی یک بار پس گرفته می‌شوند ===');
const find = (key) => loadReportRows_(hub).rows.filter((r) => String(r.vals[RC.FP - 1]) === reportFp_({ key }))[0];
{
  ok('۲.۰ نامی که باید دوباره داوری شود در پیکربندی است', CFG.AUDIT_REJUDGE.indexOf('variety-122') !== -1);
  const f = (key, title, extra) => logSelfFinding_(hub, Object.assign({ priority: 'جدی', category: 'سنجهٔ محتوا', key, title, detail: 'د', instruction: 'دستورِ ' + title, owner: ROWNER_ENGINE }, extra || {}));
  f('audit-variety-f', 'کهنهٔ متنوع'); f('audit-special-f', 'کهنهٔ درس'); f('audit-attrib-low-variety', 'کد', { owner: ROWNER_CODE }); f('fidelity--x', 'دیگر'); f('audit-stuck', 'صفِ داوری');
  auditPutJson_(auditSnapName_('variety', 122), Object.assign(JSON.parse(J(snap)), { episode: 122 }));
  const f122 = auditFolder_().getFilesByName(auditSnapName_('variety', 122)).next();
  auditMarkDone_(f122);
  const before = (props_().getProperty(PK.AUDIT_DONE) || '').split('|');
  props_().deleteProperty(PK.AUDIT_REJUDGED);
  const n = auditRejudge_(hub), after = (props_().getProperty(PK.AUDIT_DONE) || '').split('|');
  ok('۲.۱ فقط همان عکس به صفِ داوری برمی‌گردد', n === 1 && before.length - after.length === 1 && after.indexOf(String(f122.getId())) === -1 && auditPending_().length === 1, before.length + ' ⇒ ' + after.length);
  const shut = ['audit-variety-f', 'audit-special-f'].map((k) => String(find(k).vals[RC.STATUS - 1]));
  ok('۲.۲ دستورِ هر دو برنامه بسته شد و علتش نوشته شد', shut.every((s) => s === RST.CLOSED) && /متنِ منبع را بریده می‌دید/.test(String(find('audit-variety-f').vals[RC.STATUS])), J(shut));
  ok('۲.۳ ردیفِ صفِ کد و یافته‌های دیگر دست نخوردند', String(find('audit-attrib-low-variety').vals[RC.STATUS - 1]) === RST.NEEDS_CODE && String(find('fidelity--x').vals[RC.STATUS - 1]) === RST.NEW && String(find('audit-stuck').vals[RC.STATUS - 1]) === RST.NEW);
  auditMarkDone_(f122);
  ok('۲.۴ بارِ دوم هیچ کاری نمی‌کند — وگرنه هر شب همان قسمت داوری می‌شد', auditRejudge_(hub) === 0 && auditPending_().length === 0);
  judge(v3(['فراتر']), 'توصیهٔ همین قسمت');
  auditSnap_('variety', meta(304), EP, [V, P2], []);
  auditRun_(1);
  const back = find('audit-variety-f');
  ok('۲.۵ ایرادِ واقعی گم نمی‌شود: با نخستین دیدنِ دوباره باز می‌شود، با متنِ همان قسمت', String(back.vals[RC.STATUS - 1]).indexOf('تکرار') !== -1 && /قسمت 304/.test(String(back.vals[RC.TITLE - 1])) && /توصیهٔ همین قسمت/.test(String(back.vals[RC.INSTR - 1])), String(back.vals[RC.TITLE - 1]));
}

{
  /* و همان کارِ شبانه خودش صدایش می‌زند، نه فقط این آزمون. */
  props_().deleteProperty(PK.AUDIT_REJUDGED);
  judge(v3([]));
  const r = auditRun_(5);
  ok('۲.۶ کارِ شبانه خودش حکم را پس می‌گیرد و همان شب دوباره داوری می‌کند — و شبِ بعد نه', r.results.some((x) => x.episode === 122) && auditRun_(5).done === 0, r.done + ' قسمت');
}

console.log('=== ۳) هر نویسنده دستورِ برنامهٔ خودش را می‌گیرد ===');
{
  const mk = (key, title) => logSelfFinding_(hub, { priority: 'جدی', category: 'محتوا', key, title, detail: 'د', instruction: 'دستورِ ' + title, owner: ROWNER_ENGINE });
  mk('audit-special-l', 'فقطِ درس'); mk('misfiled-الف', 'فقطِ متنوع'); mk('هر-دو', 'مشترک');
  const has = (show) => { const t = openInstructions_(hub, 50, show).map((o) => o.title).join('|'); return ['فقطِ درس', 'فقطِ متنوع', 'مشترک'].map((x) => t.indexOf(x) !== -1); };
  ok('۳.۱ «از همه جا» دستورِ درس‌نامه را نمی‌گیرد', J(has(ENRICH_SHOW_VARIETY)) === '[false,true,true]', J(has(ENRICH_SHOW_VARIETY)));
  ok('۳.۲ و برعکس؛ دستورِ بی‌صاحب به هر دو می‌رسد', J(has(ENRICH_SHOW_SPECIAL)) === '[true,false,true]', J(has(ENRICH_SHOW_SPECIAL)));
  ok('۳.۳ بی نامِ برنامه، مثلِ پیش همه', J(has()) === '[true,true,true]');
  const p3 = fs.readFileSync('src/03_Producer.gs', 'utf8'), p14 = fs.readFileSync('src/14_Special.gs', 'utf8');
  ok('۳.۴ هر دو مسیرِ تولید نامِ خودشان را می‌دهند', /openInstructions_\(hub, 0, ENRICH_SHOW_VARIETY\)/.test(p3) && /openInstructions_\(hub, 0, ENRICH_SHOW_SPECIAL\)/.test(p14) && !/openInstructions_\(hub\)/.test(p3 + p14));
  mk('کدی', 'اول'); logSelfFinding_(hub, { priority: 'جدی', category: 'م', key: 'کدی', title: 'دوم', detail: 'د', instruction: 'دستورِ دوم', owner: ROWNER_ENGINE });
  ok('۳.۵ یافته‌ای که `refresh` نخواسته، متنِ نخستش را نگه می‌دارد', String(find('کدی').vals[RC.TITLE - 1]) === 'اول');
}

console.log('=== ۴) ارجاع: نامی که گوینده می‌گوید، نه نامی که در رجیستری است ===');
const L = JSON.parse(fs.readFileSync('tests/fixtures/lesson128.json', 'utf8'));
const ep = () => ({ hook: '', outro: '', sections: JSON.parse(J(L.sections)) });
const cp = (a, x) => a.map((l) => Object.assign({}, l, x || {}));
const AUDI = L.audi[0].seriesName, MES = L.mesbah[0].seriesName;
const heads = (v) => v.map((l) => l.atHeading);
{
  ok('۴.۱ نامِ گفتاری از برچسبِ همان کانال می‌آید', bridgeSpoken_(AUDI) === 'معرفت‌شناسی رابرت آئودی' && bridgeSpoken_(MES) === 'معرفت‌شناسی مجتبی مصباح' && bridgeSpoken_(L.current) === '');
  const v = bridgeVerify_(ep(), cp(L.mesbah).concat(cp(L.audi)), L.current);
  ok('۴.۲ درسِ ۱۲۸: هر چهار ارجاعی که واقعاً گفته شده «گفته شد» — آئودی هم', v.used.length === 4 && !v.missed.length, J(v.missed.map((l) => l.seriesName)));
  ok('۴.۳ و هیچ‌کدام از جای خودش تکان نخورده', !v.used.some((l) => l.plannedAt) && J(heads(v.used)) === J(heads(L.mesbah.concat(L.audi))));
  /* «معرفت‌شناسی» در این درسِ کوتاه کمیاب است؛ سنجهٔ پیشین با همان یک واژه در بخشِ آئودی می‌گفت مصباح «آمد». */
  const wrong = bridgeVerify_(ep(), [Object.assign({}, L.mesbah[0], { atHeading: L.sections[1].heading, claim: 'حرفی که در این درس نیست', relation: 'هیچ', quote: 'عبارتِ دیگری از کتابی دیگر دربارهٔ برهان' })].concat(cp(L.audi)), L.current);
  ok('۴.۴ «معرفت‌شناسی»ِ تنها نامِ هیچ کتابی نیست: بخشی که فقط از آئودی گفته، ارجاع به مصباح ندارد', wrong.missed.length === 1 && wrong.missed[0].seriesName === MES, J(wrong.used.map((l) => l.seriesName)));
  const moved = bridgeVerify_(ep(), [Object.assign({}, L.mesbah[1], { atHeading: L.sections[3].heading })], L.current);
  ok('۴.۵ ارجاعی که نویسنده یک بخش جابه‌جا کرده «نیامده» نیست، و جای واقعی‌اش ثبت می‌شود', moved.used.length === 1 && moved.used[0].atHeading === L.sections[4].heading && moved.used[0].plannedAt === L.sections[3].heading, J(heads(moved.used)));
  const two = bridgeVerify_(ep(), [Object.assign({}, L.mesbah[1]), Object.assign({}, L.mesbah[1], { atHeading: L.sections[3].heading, kind: 'تقابل' })], L.current);
  ok('۴.۶ ولی یک بار گفتن دو ارجاع نمی‌شود', two.used.length === 1 && two.missed.length === 1);
  const elsewhere = bridgeVerify_(ep(), [Object.assign({}, L.mesbah[0], { atHeading: L.sections[3].heading, claim: 'برهانِ وجوب و امکان واجب‌الوجود را اثبات می‌کند', relation: 'مقدمهٔ خداشناسی است', quote: 'هر ممکنی به علتی نیاز دارد که خودش ممکن نباشد' })], L.current);
  ok('۴.۷ و نامِ آن کتاب در بخشِ دیگر، بی حرفِ همین ارجاع، شاهد نیست', elsewhere.missed.length === 1);
  const heading = Object.assign({}, L.mesbah[1], { atHeading: 'شُروطِ لازمِ معرفت - صدق و باور.' });
  ok('۴.۸ سرتیتر با اعراب، نقطه‌گذاری، نیم‌فاصله یا رقمِ دیگر همان بخش است', bridgeSectionIndex_(ep(), heading.atHeading) === 4 &&
     bridgeSectionIndex_({ sections: [{ heading: 'مقدمه' }, { heading: '۳. «همه رنگ‌ها دارای امتدادند.»' }] }, '3. همهٔ رنگها دارای امتدادند') === 1 && bridgeSectionIndex_(ep(), 'سرتیتری که نیست') === -1 && bridgeSectionIndex_(ep(), '') === -1);
  const half = ep(); half.sections[4].narration = half.sections[4].narration.replace('در معرفت‌شناسی مجتبی مصباح نیز', 'مصباح هم می‌گوید');
  ok('۴.۹ «مصباح می‌گوید» وقتی حرفِ ارجاع هم همان‌جاست، گفته شده', bridgeVerify_(half, [Object.assign({}, L.mesbah[1])], L.current).used.length === 1);
  const bare = ep(); bare.sections[0].narration += ' مصباح هم از این معما گذشت.';
  ok('۴.۱۰ و بی آن حرف، نه', bridgeVerify_(bare, [Object.assign({}, L.mesbah[1], { atHeading: L.sections[0].heading })], L.current).used[0].atHeading === L.sections[4].heading);
}
{
  /* مجموعهٔ لاتین‌نامی که برچسب ندارد (بعدی: «An Introduction To Philosophical Analysis»). */
  const say = 'یادت هست در تحلیلِ فلسفیِ هاسپرس گفتیم معنا با کاربرد روشن می‌شود؟ همان سنجه این‌جا به کار می‌آید.';
  const names = {}; names.kH = L.current;
  const raw = (spoken) => [{ seriesKey: 'kH', kind: 'ابزارِ سنجش', atHeading: 'ب', claim: 'معنای واژه با کاربردش روشن می‌شود', quote: 'معنای یک واژه همان کاربردِ آن در زبان است', relation: 'ابزارِ همین بحث است', say, spoken, strength: 'قوی' }];
  const got = (s) => (bridgeTrim_(raw(s), names, {})[0] || {}).spoken;
  ok('۴.۱۱ نامِ فارسی‌ای که مدل ساخته و در خودِ متن گفته پذیرفته می‌شود', got('تحلیل فلسفی هاسپرس') === 'تحلیل فلسفی هاسپرس', got('تحلیل فلسفی هاسپرس'));
  ok('۴.۱۲ نامِ لاتین، نامِ نگفته و نبودنش نه', got('Hospers') === '' && got('فلسفهٔ ذهنِ سرل') === '' && got(undefined) === '');
  ok('۴.۱۳ نامِ مجموعهٔ برچسب‌دار را مدل عوض نمی‌کند', bridgeTrim_([Object.assign({}, raw('نامِ من‌درآوردی')[0], { seriesKey: 'kA' })], { kA: AUDI }, {})[0].spoken === 'معرفت‌شناسی رابرت آئودی');
  const epH = { sections: [{ heading: 'الف', narration: 'این بخش دربارهٔ چیزِ دیگری است و بس.' }, { heading: 'ب', narration: say + ' معنای یک واژه همان کاربردش در زبان است، و ابزارِ همین بحث.' }] };
  const link = bridgeTrim_(raw('تحلیل فلسفی هاسپرس'), names, {})[0], none = bridgeTrim_(raw(''), names, {})[0];
  ok('۴.۱۴ با آن نام سنجیده می‌شود', bridgeVerify_(epH, [Object.assign({}, link)], 'منطق').used.length === 1);
  ok('۴.۱۵ بی نامِ گفتاری، حرفِ ارجاع داوری می‌کند — نه نبودِ نامی که گفتنی نیست', bridgeVerify_(epH, [Object.assign({}, none)], 'منطق').used.length === 1 && bridgeVerify_({ sections: [epH.sections[0]] }, [Object.assign({}, none)], 'منطق').missed.length === 1);
  const off = bridgeVerify_(epH, [Object.assign({}, none, { atHeading: 'الف' })], 'منطق');
  ok('۴.۱۵-ب و جابه‌جاشده‌اش هم پیدا می‌شود', off.used.length === 1 && off.used[0].atHeading === 'ب' && off.used[0].plannedAt === 'الف', J(heads(off.used)));
  const corp = [{ key: 'kH', name: L.current, text: 'فهرست' }, { key: 'kA', name: AUDI, text: 'فهرست' }];
  const bp = bridgePrompt_({ seriesName: 'منطق', partName: 'پ', digest: 'د', headings: [] }, corp, null);
  ok('۴.۱۶ پرسشِ کشف نامِ گفتنی را می‌دهد، و برای بی‌برچسب نام می‌خواهد', bp.indexOf('عیناً گفته می‌شود: «معرفت‌شناسی رابرت آئودی»') !== -1 && (bp.match(/همان را در `spoken` بگذار/g) || []).length === 1);
  ok('۴.۱۷ و نویسنده هم همان نام را می‌بیند، نه نامِ لاتینِ فایل', (() => { const b = bridgeBlock_({ links: cp(L.audi) }, 'منطق'); return b.indexOf('مجموعهٔ «معرفت‌شناسی رابرت آئودی» (همین نام را بگو)') !== -1 && b.indexOf('Audi') === -1; })());
}

console.log('=== ۵) داور متنِ ارجاع را هم دارد ===');
{
  const used = cp(L.mesbah).concat(cp(L.audi));
  ok('۵.۱ بخش‌های هر کتاب همان‌ها که نامش را گفته‌اند',
     J(specialBridgeSecs_(ep(), used[0], L.current, ['معرفت‌شناسی رابرت آئودی'])) === '[2,4]' && J(specialBridgeSecs_(ep(), used[2], L.current, ['معرفت‌شناسی مجتبی مصباح'])) === '[1,5]');
  const all = specialBridgeSources_(ep(), used, [], L.current);
  ok('۵.۲ هر بخش منبعِ همان کتابی را می‌گیرد که از آن گفته', J([0, 1, 2, 3, 4, 5].map((i) => (all.bySec[i] || []).length)) === '[0,2,2,0,2,2]', J(all.bySec));
  ok('۵.۳ منبع همان است که نویسنده دید: ادعا، نسبت و عینِ کتاب', all.items[0].msg.indexOf(used[0].claim) !== -1 && all.items[0].body.indexOf(used[0].quote) !== -1 && all.items[2].topic.indexOf('رابرت آئودی') !== -1);
  const miss = specialBridgeSources_(ep(), [used[0]], [Object.assign({}, used[2], { atHeading: L.sections[3].heading }), Object.assign({}, used[1], { atHeading: L.sections[3].heading })], L.current);
  ok('۵.۴ ارجاعِ «نیامده» فقط به بخشی می‌رسد که همان کتاب را نام برده و منبعی از آن ندارد — نه به سرتیترِ نقشه', J(miss.bySec) === J({ 1: ['BRIDGE1'], 2: ['BRIDGE0'], 4: ['BRIDGE0'], 5: ['BRIDGE1'] }), J(miss.bySec));
  const pair = specialBridgeSources_(ep(), [], [Object.assign({}, used[2], { atHeading: 'x' }), Object.assign({}, used[3], { atHeading: 'y' })], L.current);
  ok('۵.۴-ب دو ارجاعِ نیامده به یک کتاب: داور هر دو را می‌بیند، چون معلوم نیست حرفِ بخش از کدام است', J(pair.bySec) === J({ 1: ['BRIDGE0', 'BRIDGE1'], 5: ['BRIDGE0', 'BRIDGE1'] }), J(pair.bySec));
  ok('۵.۵ و ارجاعی که هیچ جا نام نبرده، منبعِ هیچ بخشی نیست', specialBridgeSources_({ sections: [L.sections[0]] }, [], [Object.assign({}, used[0])], L.current).items.length === 0);
  const s14 = fs.readFileSync('src/14_Special.gs', 'utf8');
  ok('۵.۶ و تولید همین را به عکسِ سنجهٔ محتوا می‌دهد', /bridgeSrc = specialBridgeSources_\(ep, ctx\.__bridgesUsed, ctx\.__bridgesMissed, seriesName\)/.test(s14) && /sids\.concat\(bridgeSrc\.bySec\[sa\]/.test(s14) && /fakeItems\.concat\(bridgeSrc\.items\)/.test(s14) && /bridgeVerify_\(ep, ctx\.__bridges \|\| \[\], seriesName\)/.test(s14));
}

console.log('=== ۶) داورِ ارجاع اصلِ همان بخشِ کتاب را می‌بیند ===');
{
  const Q = 'امتناع اجتماع دو رنگ در یک شیء حقیقتی عقلی و پیشینی است', DEEP = 'این جمله فقط در متنِ کاملِ بخش است و در فهرست نیست';
  const book = { chapters: [{ id: 'c1', title: 'فصلِ یک', sections: [{ id: 's0', title: 'چیزِ دیگر', body: 'هیچ.' }, { id: 's1', title: 'رنگ‌ها', body: Q + '. ' + fill(4000) + DEEP }] }] };
  const books = [{ key: 'kA', name: AUDI, text: '• رنگ‌ها', book }];
  const sn = { epNum: 128, seriesName: 'منطق', text: 'متنِ درس', links: [Object.assign({}, L.audi[0], { seriesKey: 'kA', quote: Q })] };
  ok('۶.۱ بخشِ شاهد پیدا می‌شود', J(bridgeQuotePicks_(sn.links, books)) === J([{ seriesKey: 'kA', sectionId: 's1' }]) && bridgeQuotePicks_([Object.assign({}, sn.links[0], { quote: 'عبارتی که در هیچ جای این کتاب نیست' })], books).length === 0);
  const p = bridgeAuditPrompt_(sn, books);
  ok('۶.۲ و متنِ کاملش در پرسشِ داور است، با نامِ گفتاری', p.indexOf(DEEP) !== -1 && p.indexOf('به «معرفت‌شناسی رابرت آئودی»') !== -1);
  ok('۶.۳ عکسِ داوری نامِ گفتاری و جای نقشه را هم دارد', (() => { bridgeSnap_(901, 'منطق', [Object.assign({}, sn.links[0], { plannedAt: 'جای دیگر' })], ep()); const j = auditReadJson_(auditFolder_().getFilesByName(bridgeSnapName_(901)).next()); return j.links[0].spoken === 'معرفت‌شناسی رابرت آئودی' && j.links[0].plannedAt === 'جای دیگر' && j.links[0].seriesName === AUDI; })());
  const keepC = global.bridgeCorpus_, keepG = global.geminiText_;
  global.bridgeCorpus_ = () => books;
  global.geminiText_ = () => ({ verdicts: [{ series: 'معرفت شناسیِ رابرت آئودی', faithful: 'بله', depth: 'عمیق', backbone: 'حفظ شد', natural: 'طبیعی', why: 'خوب' }] });
  const f = auditFolder_().getFilesByName(bridgeSnapName_(901)).next();
  const r = bridgeAuditOne_(hub, f, {});
  global.bridgeCorpus_ = keepC; global.geminiText_ = keepG;
  const at = hub.getSheetByName(CFG.BRIDGE_AUDIT_TAB || 'داوریِ ارجاع‌ها'), row = at.getRange(at.getLastRow(), 1, 1, BRIDGE_AUDIT_HEADERS.length).getValues()[0];
  ok('۶.۴ حکمی که با نامِ گفتاری و نیم‌فاصلهٔ دیگر برگشته دور ریخته نمی‌شود، و سیاهه نامِ رجیستری را نگه می‌دارد', r.n === 1 && String(row[3]) === AUDI, J(r));
}
{
  const X = { ep: '3', refSeries: AUDI, kind: 'تأیید', claim: 'ک', relation: 'ر' };
  const html = handoutHtml_({ seriesKey: 'k', seriesName: 'منطق', cat: 'فلسفی و اعتقادی', level: '', createdAt: nowStr_(), updatedAt: '', revision: 1,
    roadmap: { intro: '', stages: [], note: '' }, chapters: [{ id: 'c1', title: 'ف', sections: [{ id: 's1', title: 'ب', body: 'متن.', takeaway: '' }] }],
    refs: [], episodes: [{ n: '3', title: 'د', at: nowStr_() }], bridges: [X] });
  ok('۶.۵ مرور و جزوه نامِ گفتاری را نشان می‌دهند', bridgeRecapBlock_([X]).indexOf('«معرفت‌شناسی رابرت آئودی»') !== -1 && html.indexOf('<td>معرفت‌شناسی رابرت آئودی</td>') !== -1 && html.indexOf('Audi (2011)') === -1);
  bridgeLog_(hub, 128, 'منطق', cp(L.audi), 'kL');
  ok('۶.۶ سیاهه با نامِ رجیستری می‌نویسد، پس جزوه و مرور همان ردیف‌ها را پیدا می‌کنند', bridgeOfSeries_(hub, 'منطق', 10, 'kL').filter((x) => x.refSeries === AUDI).length === 2);
}

console.log('\n✅ همهٔ ' + pass + ' سنجهٔ ۲۳.۳ گذشت.');
