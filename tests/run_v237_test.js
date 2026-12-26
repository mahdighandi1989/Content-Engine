/* ══ آزمونِ ۲۳.۷ — نوشتهٔ روی قاب یک جملهٔ کامل است، کنارِ همان عکس؛ و هیچ نقاشی‌ای ۱۰۰ ثانیه نمی‌ماند ══
 * ۲۶ دسامبر، ویدئوهای همان روز قاب به قاب دیده شد: کارت‌های «از همه جا» ۱۲۳ جمله را با شمردنِ واژه تکه و شماره‌دار نشان می‌دادند،
 * یکی به «سندِ قسمت» ارجاع می‌داد، و زمینه‌شان به‌جای عکسِ همان بخش کاورِ قسمت بود (۹ قاب از ۲۲)؛ در درسِ ۱۳۱ سه نقاشی ۹۸ تا ۱۰۵ ثانیه
 * ماندند؛ و جوابِ بی‌داوریِ مدل «همه برش از فیلم بودند ()» خوانده شد. متن‌ها این‌جا ساختگی‌اند، به همان شکل. روی ۲۳.۶ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary, quiet } = L;
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const J = JSON.stringify;
const Z = '\u200c';

console.log('=== ۱) کدام جمله روی کارت می‌رود ===');
const H = ['', 'باد و سایهٔ کوه', 'رودی که از شهر گذشت'];
const S = (t) => vmCardSent_(t, H);
ok('۱.۱ جملهٔ کامل و خودبسنده همان‌طور می‌ماند، بی جریمه', J(S('کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند.')) === J({ text: 'کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند.', pen: 0 }), J(S('کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند.')));
ok('۱.۲ ارجاع به چیزی که در ویدئو نیست، سلام، خداحافظ و گذرِ گوینده روی قاب نمی‌آید',
   ['تصویر این صفحه در سند قسمت با شمارهٔ هشت آمده است.', 'سلام به همهٔ شنوندگانِ همیشگیِ این برنامه.', 'حالا برویم سراغِ داستانِ بعدیِ امروز.', 'لینک کامل در توضیحات همین قسمت هست.', 'فهرست کامل رودهای کشور در سند قسمت آمده است.', 'قسمت بعدی دربارهٔ کوه‌های یخی خواهد بود.'].every(t => S(t) === null));
ok('۱.۳ خودِ تیترِ بخش جمله نیست (بالای کارت نوشته می‌شود)', S('باد و سایهٔ کوه.') === null);
{ const long = 'مردمِ شهرِ بالا هر بهار سدِ کوچک را باز می‌کردند تا آب به باغ‌ها برسد؛ و کشاورزانِ پایین‌دست، که از این کار خبر نداشتند، گمان می‌کردند رود خودش طغیان کرده است.';
  const a = S(long), b = S(long.replace('؛', '،')), c = S(long.replace('؛ و کشاورزانِ', '؛ اما کشاورزانِ'));
  ok('۱.۴ جملهٔ بلند: فقط تا نخستین «؛»، با نقطه — نه بریده با «…»', a && a.text === 'مردمِ شهرِ بالا هر بهار سدِ کوچک را باز می‌کردند تا آب به باغ‌ها برسد.'.replace(/[\u064B-\u0652]/g, ''), J(a));
  ok('۱.۵ «؛» ندارد ⇒ کارت نمی‌شود؛ و «… ؛ اما …» هم نه، چون نیمهٔ اول خلافِ حرف را می‌گوید', b === null && c === null, J([b, c])); }
ok('۱.۶ واژهٔ ربطِ آغاز می‌رود و جمله کامل می‌ماند؛ «پس از» و «حالا که» ربط نیستند',
   S('اما مردم شهر بالا باور نمی‌کردند.').text === 'مردم شهر بالا باور نمی‌کردند.' && S('پس از باران همه‌جا سبز شد.').text === 'پس از باران همه‌جا سبز شد.', J([S('اما مردم شهر بالا باور نمی‌کردند.'), S('پس از باران همه‌جا سبز شد.')]));
ok('۱.۷ جمله‌ای که بی جملهٔ پیش معنا ندارد جریمه می‌گیرد؛ با دو ایراد کنار می‌رود',
   S('این سد سه بار در صد سال شکست.').pen >= 12 && S('این تصویر را باد ساخته است.') === null, J([S('این سد سه بار در صد سال شکست.'), S('این تصویر را باد ساخته است.')]));
ok('۱.۸ تیترِ بلند سرِ واژه بریده می‌شود، بی واژهٔ ربطِ آویزان', vmCut_('حفاظتِ خانه‌ها از سیلابِ بهاری در شهرِ بالا و سدِ قدیمی تا سرانجام', 58) === 'حفاظتِ خانه‌ها از سیلابِ بهاری در شهرِ بالا و سدِ قدیمی' && vmCut_('حفاظتِ خانه‌ها از سیلابِ بهاری', 22) === 'حفاظتِ خانه‌ها', vmCut_('حفاظتِ خانه‌ها از سیلابِ بهاری', 22) + ' ‖ ' + vmCut_('حفاظتِ خانه‌ها از سیلابِ بهاری در شهرِ بالا و سدِ قدیمی تا سرانجام', 58));
{ const t = 'بیشترِ مردم هنگامِ خطر، فقط به بلندیِ آب نگاه نمی‌کنند و راه را می‌پایند.', c = vmCardChunks_(t);
  ok('۱.۹ پاره‌ها سرِ هم همان جمله‌اند؛ مرز پس از «،» می‌نشیند و هرگز پس از حرفِ اضافه', c.join(' ') === t && c.length >= 2 && c.length <= 3 && c.some(x => /،$/.test(x)) && c.slice(0, -1).every(x => !/ (و|در|به|از|با|تا|که)$/.test(x)), J(c)); }

console.log('=== ۲) کارت‌های یک قسمت: تیترِ بخش بالا، جملهٔ کامل زیرش ===');
const SENT = [ [40, 'باد و سایهٔ کوه.', 1], [44, 'تصویر این صفحه در سند قسمت با شمارهٔ هشت آمده است.', 1], [50, 'کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند.', 1],
  [60, 'پیش‌تر از آن، در دشتِ پشتِ کوه که هیچ‌کس خانه نداشت و راه هم به آن نمی‌رسید و زمستان‌ها برفش تا کمر می‌آمد، همه‌چیز خشک مانده بود.', 1], [70, 'این حالت را سایهٔ باران می‌نامند.', 1], [84, 'هوای خشک از قله پایین می‌آید و گرم می‌شود.', 1],
  [96, 'همین است.', 1], [110, 'رودی که از شهر گذشت.', 2], [118, 'رود هر بهار سه متر بالا می‌آید و خیابان را می‌گیرد.', 2], [130, 'و اینجا یک سؤال باقی می‌ماند.', 2],
  [142, 'شهرداری پس از سیل دو سد کوچک ساخت.', 2], [156, 'مردم حالا خانه را روی پایهٔ بلند می‌سازند.', 2], [170, 'ممنون که با ما بودید.', 0], [178, 'فردا دوباره برمی‌گردیم.', 0] ];
const SCN = () => [ { n: 1, t0: 40, fileId: 'P1', caption: '', say: '', media: { kind: 'photo', quote: '' } }, { n: 2, t0: 110, fileId: 'P2', caption: '', say: '', media: { kind: 'photo', quote: '' } } ];
const plainK = (s) => vmCardKey_(s);
{ const r = vmCards_(SCN(), SENT, [], 200, 'COVER', H), cs = r.scenes.filter(x => x.media.card);
  const txt = cs.map(c => (c.ov.lines || []).join(' ')), all = SENT.map(z => plainK(z[1]));
  ok('۲.۱ هر دو بخش کارت دارند و هر کارت تیترِ بخشِ خودش را', cs.length >= 2 && cs.every(c => c.ov.title && c.ov.title === (c.t0 < 110 ? H[1] : H[2])) && cs.some(c => c.t0 < 110) && cs.some(c => c.t0 >= 110), J(cs.map(c => [c.t0, c.ov.title])));
  ok('۲.۲ متنِ هر کارت **یک جملهٔ کاملِ** گوینده است، نه تکه‌ای از آن', txt.filter(Boolean).length >= 2 && txt.filter(Boolean).every(t => all.some(z => z === plainK(t) || z.slice(-plainK(t).length - 1) === ' ' + plainK(t)) && /[.!؟]$/.test(t) && t.indexOf('…') === -1), J(txt));
  ok('۲.۳ هیچ کارتی به «سندِ قسمت» ارجاع نمی‌دهد و هیچ جمله‌ای دو بار نمی‌آید', !txt.some(t => /سند|شمارهٔ هشت/.test(t)) && new Set(txt.filter(Boolean)).size === txt.filter(Boolean).length, J(txt));
  ok('۲.۴ سطرها «یک جمله»اند (say)، نه نکته‌های شماره‌دار', cs.every(c => c.ov.say === true), J(cs.map(c => c.ov)));
  ok('۲.۵ خداحافظیِ پایانِ برنامه و جملهٔ بی‌مرجعِ «اینجا یک سؤال می‌ماند» کارت نمی‌شوند', !txt.some(t => /ممنون|برمی|اینجا/.test(t)), J(txt)); }
{ const only = SENT.filter(z => /سند|همین است|تیتر|باد و سایه|پیش‌تر/.test(z[1])).concat([[64, 'تصویر این صفحه در سند قسمت با شمارهٔ نه آمده است.', 1]]).sort((a, b) => a[0] - b[0]);
  const r = vmCards_([SCN()[0]], only, [], 118, 'COVER', H), cs = r.scenes.filter(x => x.media.card);
  ok('۲.۶ جمله‌ای که به‌تنهایی معنا بدهد نیست ⇒ فقط تیترِ همان بخش — نه تکهٔ جمله، نه کارتِ بی‌نوشته', cs.length === 1 && cs[0].ov.kind === 'headline' && cs[0].ov.title === H[1] && r.by.head === 1, J(cs.map(c => c.ov))); }

{ const one = (sents, end) => vmCards_([SCN()[0]].map(x => Object.assign(x, { t0: 0 })), sents, [], end, 'COVER', H).scenes.filter(x => x.media.card).map(c => (c.ov.lines || []).join(' '));
  const A = 'رود هر بهار سه متر بالا می‌آید.', B = 'شهرداری پس از سیل دو سد کوچک ساخت.', C = 'مردم حالا خانه را روی پایهٔ بلند می‌سازند.';
  const bye = one([[50, 'آب همیشه راه خودش را پیدا می‌کند.', 0], [68, A, 2]], 100), twice = one([[50, A, 2], [58, B, 2], [100, A, 2], [150, C, 2]], 200);
  ok('۲.۷ جملهٔ آغاز و پایانِ برنامه (بخشِ ۰)، هرچه نزدیک‌تر، کارت نمی‌شود', J(bye) === J([A]), J(bye));
  ok('۲.۸ جمله‌ای که یک بار آمد، بارِ دوم کارت نمی‌شود — جملهٔ دیگری می‌آید', J(twice) === J([B, A, C]), J(twice)); }

console.log('=== ۳) جمله‌ای که مدل برای کارت نوشت، فقط با شاهد ===');
{ const row = SENT.map(z => ({ t: z[0], text: z[1], sec: z[2] })), at = (re) => String(row.findIndex(z => re.test(z.text)) + 1), rv = at(/هر بهار سه متر/);
  const N = (text, from) => vmCardNotes_([{ from: from || rv, text }], row, H);
  const good = N('رود هر بهار سه متر بالا می‌آید.');
  ok('۳.۱ خلاصهٔ درستِ گفتهٔ همان‌جا پذیرفته می‌شود، با ثانیه و بخشِ همان جمله', good.length === 1 && good[0][0] === 118 && good[0][2] === 2, J(good));
  ok('۳.۲ عددی که گوینده نگفت ⇒ نه', N('رود هر بهار پنج متر بالا می‌آید.').length === 0, J(N('رود هر بهار پنج متر بالا می‌آید.')));
  ok('۳.۳ نفیی که گوینده نگفت ⇒ نه', N('رود هر بهار سه متر بالا نمی‌آید.').length === 0, J(N('رود هر بهار سه متر بالا نمی‌آید.')));
  ok('۳.۴ حرفی از جای دیگرِ قسمت، یا بی شمارهٔ جمله ⇒ نه', N('کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند.').length === 0 && N('رود هر بهار سه متر بالا می‌آید.', '99').length === 0 && N('رود هر بهار سه متر بالا می‌آید.', 'x').length === 0 && vmCardNotes_([{ from: '99', text: row[11].text }], row.slice(0, 12), H).length === 0 && vmCardNotes_([{ from: '12', text: row[11].text }], row.slice(0, 12), H).length === 1);
  const r = vmCards_(SCN(), SENT, [], 200, 'COVER', H, good);
  const c = r.scenes.filter(x => x.media.card && x.t0 >= 110)[0];
  ok('۳.۵ همان نوشته بر جملهٔ گوینده مقدم است و شمرده می‌شود', c && c.t0 === 118 && c.ov.lines.join(' ') === good[0][1] && r.by.note === 1 && r.by.sent >= 1, J([c && c.ov, r.by])); }

console.log('=== ۴) جوابِ بی‌داوری «همه از فیلم بودند» نیست ===');
{
  CFG.YT_SHOWS_OFF = []; global.__PROPS['GEMINI_API_KEY'] = 'TEST'; CFG.VM_COVER_GEN = false;
  const build = (id, answers, mod) => {
    const e = { no: 137, title: 'باد و رود', hook: 'امروز از باد می‌گوییم.', outro: 'تا فردا.', sections: [
      { heading: 'باد و سایهٔ کوه', narration: 'کوه‌ها جلوی باد را می‌گیرند و باران می‌سازند. هوای خشک از قله پایین می‌آید و گرم می‌شود. دشتِ پشتِ کوه سال‌ها خشک ماند.', sourceIds: ['P1', 'P2'] },
      { heading: 'رودی که از شهر گذشت', narration: 'رود هر بهار سه متر بالا می‌آید و خیابان را می‌گیرد. شهرداری پس از سیل دو سد کوچک ساخت. مردم خانه را روی پایهٔ بلند می‌سازند.', sourceIds: ['P3', 'P4'] }] };
    const folder = DriveApp.__register('EP237' + id, 'قسمت ' + id), srcF = DriveApp.__register('SRC237' + id, 'منبع');
    const items = ['P1', 'P2', 'P3', 'P4'].map(k => ({ id: k, kind: 'photo', fileId: 'S237' + id + k + 'aaaaaaaaaaaaaaaaaaaa', body: 'صفحهٔ کتاب', summary: 'خلاصه' })); if (mod) mod(e, items);
    items.forEach(it => { global.__FILES_BY_ID[it.fileId] = srcF.createFile(Utilities.newBlob('bytes', 'image/jpeg', it.id)); });
    const tc = varietyTextChunks_(e, ''), times = []; let t = 0; tc.forEach((c, k) => { times.push({ i: k, at: t, k: 't' }); t += 60; }); epTimesSave_(folder, times, t);
    let asked = 0;
    global.__STUB = (url, body) => { const plan = /تدوین‌گرِ ویدئوی/.test(J(body || {})); if (plan) asked++;
      return { code: 200, json: { candidates: [{ content: { parts: [{ text: J(plan ? answers[Math.min(asked, answers.length) - 1] : {}) }] } }] } }; };
    const un = quiet(); let r; try { r = vmBuild_(folder, { ep: e, items, cat: '' }, {}, { show: 'variety', epRaw: id, showName: 'از همه جا' }); for (let k = 0; k < 3 && r.active && !r.done && !r.fallback; k++) r = vmBuild_(folder, { ep: e, items, cat: '' }, {}, { show: 'variety', epRaw: id, showName: 'از همه جا' }); } finally { un(); }
    return { r, asked, d: vmRead_(folder) || {} };
  };
  const pl = [{ item: 'P1', from: '2' }, { item: 'P2', from: '4' }, { item: 'P3', from: '6' }, { item: 'P4', from: '8' }];
  const mute = { placements: pl, rights: [], cover: 'A quiet harbor' };
  const good = { placements: pl, rights: ['P1', 'P2', 'P3', 'P4'].map(x => ({ item: x, broadcast: 'نه' })), cover: 'A quiet harbor', cards: [{ from: '7', text: 'رود هر بهار سه متر بالا می‌آید.' }, { from: '7', text: 'رود هر بهار نه متر بالا می‌آید.' }] };
  const film = { placements: pl, rights: ['P1', 'P2', 'P3', 'P4'].map(x => ({ item: x, broadcast: 'بله', what: 'سریالِ ساختگی' })), cover: 'A quiet harbor' };
  const a = build('9371', [mute, good]);
  ok('۴.۱ جوابِ بی‌داوری همان لحظه یک بارِ دیگر پرسیده می‌شود و نقشه ساخته می‌شود', a.asked === 2 && (a.d.scenes || []).length === 4 && !a.r.fallback, J({ asked: a.asked, n: (a.d.scenes || []).length, why: a.r.why }));
  ok('۴.۲ نوشته‌های کارتِ مدل با شاهد در نقشه می‌ماند (یکی از دو)', (a.d.cards || []).length === 1 && a.d.cardsAsked === 2, J([a.d.cards, a.d.cardsAsked]));
  const b = build('9372', [mute, mute]);
  ok('۴.۳ دو بار بی داوری ⇒ علتِ راست، نه «همه برش از سریال/فیلم»، و قسمت هنوز به نقاشی نمی‌رود', b.asked === 2 && /داوریِ خوانا نداد/.test(String(b.r.why)) && !/سریال/.test(String(b.r.why)) && !b.r.fallback, J({ asked: b.asked, why: b.r.why, fb: b.r.fallback }));
  const c = build('9373', [film, film]);
  ok('۴.۴ داوریِ واقعیِ «سریال» یک بار پرسیده می‌شود و همان حکم است', c.asked === 1 && /سریالِ ساختگی/.test(String(c.r.why)), J({ asked: c.asked, why: c.r.why }));
  /* همان در، با یک کلیپ که حرفش دو جا جدا از هم گفته می‌شود: سنجهٔ «دو بار» (§۹) باید تا یادداشتِ روزانه برسد */
  const d9 = build('9375', [Object.assign({}, good, { cards: [] })], (e, items) => {
    e.sections[1].narration = 'رود هر بهار سه متر بالا می‌آید و خیابان را می‌گیرد. همسایهٔ ما هر جمعه به کوه می‌رفت. باغِ ما پشتِ مدرسهٔ قدیمی بود. شهرداری پس از سیل دو سد کوچک ساخت.';
    items[2].kind = 'video'; items[2].body = 'رود هر بهار سه متر بالا میاد و خیابان رو می گیره. شهرداری پس از سیل دو تا سد کوچک ساخت.'; });
  const lastN = JSON.parse(global.__PROPS[PK.VM_LAST] || '{}'), mv = (d9.d.moments || [])[0] || {};
  ok('۴.۵ شمارِ ثانیه‌های دوبار از نقشه تا خطِ روزانه می‌رسد', mv.twice >= 6 && lastN.key === 'variety:9375' && lastN.twice === mv.twice && (d9.r.info || {}).twice === mv.twice && /گوینده هم می‌گوید/.test(String(vmStatus_().line)),
     J({ mv: [mv.at, mv.cut, mv.twice], note: [lastN.key, lastN.twice], info: (d9.r.info || {}).twice, done: d9.r.done, why: d9.r.why }));
  delete global.__STUB;
}

console.log('=== ۵) شکلِ کارت: یک جملهٔ پیوسته ===');
{ const OVL = require('../tools/overlay.js'), pal = OVL.palette(null, { lum: 0.3 }, 0);
  const say = OVL.ovNorm({ kind: 'points', say: true, title: 'باد و سایهٔ کوه', lines: ['بیشترِ مردم هنگامِ خطر،', 'فقط به بلندیِ آب نگاه نمی‌کنند'] });
  const old = OVL.ovNorm({ kind: 'points', title: 'سه شرط', lines: ['یک شرط', 'دو شرط'] });
  const h = OVL.html(say, 820, pal, 0, false, 'right', -1), ho = OVL.html(old, 820, pal, 0, false, 'right', -1), h0 = OVL.html(say, 820, pal, 0, false, 'right', 0), h2 = OVL.html(say, 820, pal, 0, false, 'right', 2);
  ok('۵.۱ کارتِ `say`: بی شمارهٔ دایره‌ای و بی «نکته‌ها»؛ تیترِ بخش برچسبِ کوچک است و جمله پیوسته', !/class="nm"/.test(h) && !/نکته‌ها/.test(h) && /class="kk"><i><\/i>باد و سایهٔ کوه/.test(h) && />بیشترِ مردم هنگامِ خطر،<\/span> <span[^>]*>فقط به بلندیِ آب/.test(h), h.slice(h.indexOf('<div class="bx">'), h.indexOf('<div class="bx">') + 420));
  ok('۵.۲ پارهٔ اول با خودِ کارت می‌آید (کارتِ خالی باز نمی‌شود) و دومی سرِ مرحلهٔ خودش', OVL.stagesOf(say) === 2 && /visibility:visible;">بیشترِ/.test(h0) && /visibility:hidden;">فقط/.test(h0) && /visibility:visible;">فقط/.test(h2) && /visibility:hidden;">بیشترِ/.test(h2));
  ok('۵.۳ کارتِ نکته‌ایِ درس‌نامه همان است که بود', /class="nm"/.test(ho) && /نکته‌ها/.test(ho) && old.say === undefined && OVL.ovNorm({ kind: 'quote', say: true, title: 'x' }).say === undefined); }

console.log('=== ۶) یک عکس، یک چیدمان و یک حرکت در کلِ زنجیره ===');
const MKIT = require('../tools/mediakit.js'), R = require('../tools/render.js'), FF = R.ffmpegExe();
{ const rows = [ { n: 1, t0: 0, photo: '', card: false, cont: false }, { n: 2, t0: 10, photo: 'A', card: false, cont: false }, { n: 3, t0: 24, photo: 'COV', card: true }, { n: 4, t0: 36, photo: 'A', cont: true },
    { n: 5, t0: 60, photo: 'B', card: false, cont: false }, { n: 6, t0: 80, photo: 'COV', card: true }, { n: 7, t0: 92, photo: 'B', cont: true }, { n: 8, t0: 110, photo: '', card: false }, { n: 9, t0: 130, photo: 'COV', card: true }, { n: 10, t0: 142, photo: 'A', card: false, cont: false } ];
  const L6 = { 1: 'left', 2: 'center', 3: 'right', 4: 'left', 5: 'center', 6: 'right', 7: 'left', 8: 'center', 9: 'right', 10: 'left' };
  const c = MKIT.photoChains(rows, 160, L6);
  ok('۶.۱ کارتِ میانِ دو تکهٔ یک عکس، همان عکس را نشان می‌دهد — نه کاور', c[3] && c[3].base === 'A' && c[6].base === 'B', J([c[3], c[6]]));
  ok('۶.۲ چیدمان در کلِ زنجیره یکی است، کنار (نه وسط) و به نوبت', c[2].layout === c[3].layout && c[3].layout === c[4].layout && c[5].layout === c[7].layout && ['left', 'right'].indexOf(c[2].layout) !== -1 && c[2].layout !== c[5].layout, J([c[2].layout, c[5].layout]));
  ok('۶.۳ حرکت پی گرفته می‌شود: هر صحنه از ثانیهٔ خودش در کلِ زنجیره', J([c[2].chain, c[3].chain, c[4].chain]) === J([{ off: 0, total: 50 }, { off: 14, total: 50 }, { off: 26, total: 50 }]), J([c[2].chain, c[3].chain, c[4].chain]));
  ok('۶.۴ کارتِ پس از کلیپ به عکسی بند نیست، و عکسِ تنها زنجیره ندارد', !c[9] && c[10] && c[10].chain === null && c[10].layout === 'left', J([c[9], c[10]])); }

const T7 = fs.mkdtempSync(path.join(os.tmpdir(), 'v237-')), P = (n) => path.join(T7, n);
const ff = (a) => execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y'].concat(a), { stdio: ['ignore', 'pipe', 'pipe'] });
const px = (f, t, x, y, w, h, fmt) => Array.from(spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-ss', String(t), '-i', f, '-frames:v', '1', '-vf', 'crop=' + w + ':' + h + ':' + x + ':' + y + ',scale=24:24,format=' + (fmt || 'gray'), '-f', 'rawvideo', '-'], { maxBuffer: 1 << 22 }).stdout || []);
const dist = (a, b) => a.length && a.length === b.length ? a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length : 999;
const rgb = (f, t, x, y, w, h) => { const b = px(f, t, x, y, w, h, 'rgb24'), n = b.length / 3; return [0, 1, 2].map(k => Math.round(b.filter((_, i) => i % 3 === k).reduce((a, v) => a + v, 0) / Math.max(1, n))); };
/* صفحهٔ بلند: نوارهای رنگیِ ناهم‌سان، تا جای پیمایش از تصویر خواندنی باشد؛ عکسِ افقیِ سرخ؛ کاورِ آبی. */
ff(['-f', 'lavfi', '-i', 'gradients=s=900x2400:c0=0xF4E8D0:c1=0x7A1010:x0=0:y0=0:x1=0:y1=2400:d=1:r=1', '-vf', 'drawgrid=w=900:h=150:t=8:c=black', '-frames:v', '1', P('page.png')]);
{ const e = "lt(X,64)+gt(X,1535)+lt(Y,64)+gt(Y,835)", q = 'mod(floor(X/64)+floor(Y/64),2)';   // درونش آرام است: بی `beside` کارت همان‌جا می‌نشست
  ff(['-f', 'lavfi', '-i', 'color=c=black:s=1600x900', '-vf', "format=gbrp,geq=r='if(" + e + ",if(" + q + ",255,150),190)':g='if(" + e + ",if(" + q + ",200,20),30)':b='if(" + e + ",if(" + q + ",200,20),30)'", '-frames:v', '1', P('wide.png')]); }
ff(['-f', 'lavfi', '-i', 'color=c=0x1030D0:s=1280x720', '-vf', 'drawgrid=w=160:h=120:t=6:c=0x80A0FF', '-frames:v', '1', P('cover.png')]);
{ const o1 = { layout: 'left', chain: { off: 0, total: 40 } }, o2 = { layout: 'left', chain: { off: 8, total: 40 } };
  const a = MKIT.photoClip(FF, P('page.png'), P('p1.mp4'), 8, o1), b = MKIT.photoClip(FF, P('page.png'), P('p2.mp4'), 6, o2), c = MKIT.photoClip(FF, P('page.png'), P('p3.mp4'), 6, { layout: 'left' });
  const E = px(a.file, 7.9, 200, 40, 800, 1000), S2 = px(b.file, 0, 200, 40, 800, 1000), S3 = px(c.file, 0, 200, 40, 800, 1000);
  ok('۶.۵ صحنهٔ بعدی پیمایش را از همان‌جا پی می‌گیرد؛ بی زنجیره به بالای صفحه می‌پرید', a.kind === 'scroll' && dist(E, S2) < 6 && dist(E, S3) > dist(E, S2) * 3, J({ next: dist(E, S2).toFixed(1), restart: dist(E, S3).toFixed(1) }));
  const w = MKIT.photoClip(FF, P('wide.png'), P('w1.mp4'), 4, { layout: 'right', beside: true }), f = MKIT.photoClip(FF, P('wide.png'), P('w2.mp4'), 4, { layout: 'right' });
  ok('۶.۶ عکسِ افقی کنارِ کارت در نیمهٔ خودش می‌نشیند و جایش را می‌گوید؛ در صحنهٔ خودش هنوز تمام‌قاب است', w.layout === 'right' && w.at && w.at.x >= 700 && w.at.x + w.at.w <= 1920 && f.layout === 'fill' && !f.at, J([w.layout, w.at, f.layout])); }

console.log('=== ۷) رانر: کارتِ پس از عکس ===');
{ const U = (n) => 'file://' + P(n), sc = [ { n: 1, t0: 0, url: U('wide.png'), media: { kind: 'photo' } },
    { n: 2, t0: 5, url: U('cover.png'), media: { kind: 'photo', card: true }, ov: { kind: 'points', say: true, title: 'باد و سایهٔ کوه', lines: ['کوه‌ها جلوی باد را می‌گیرند', 'و باران می‌سازند.'] } },
    { n: 3, t0: 12, url: U('wide.png'), media: { kind: 'photo', cont: true } }, { n: 4, t0: 17, url: U('page.png'), media: { kind: 'photo' } } ];
  const it = { key: 'variety:9374', media: true, scenes: sc, moments: [], genre: '' }, SK = require('../tools/scenekit.js'), notes = []; fs.mkdirSync(P('d'));
  ff(['-f', 'lavfi', '-i', "aevalsrc='0.2*sin(2*PI*300*t)':s=24000:d=22", '-ac', '1', '-c:a', 'pcm_s16le', P('a.wav')]);
  const un = quiet(); let r; try { r = R.buildScenesVideo(it, SK.scenesOf(it), P('a.wav'), 22, P('out.mp4'), P('d'), notes); } finally { un(); }
  const st = r.media || {}, half = (t, x) => rgb(P('out.mp4'), t, x, 420, 300, 240), left = half(10, 300), right = half(10, 1500);
  const red = (c) => c[0] > 150 && c[1] < 90 && c[2] < 90;
  ok('۷.۱ در صحنهٔ کارت خودِ عکسِ همان بخش دیده می‌شود، نه کاورِ آبی', red(left) && !red(right) && right[2] < 150, J({ left, right }));
  ok('۷.۲ شمار و یادداشتِ راست: «کارت کنارِ عکس» شمرده می‌شود و هیچ یادداشتی کاور را «خودِ عکس» نمی‌خواند', st.cardPhoto === 1 && !st.cardFlat && !notes.some(x => /خودِ عکس/.test(x)), J([st, notes]));
  /* کارت: قاب پیش از آمدنش و پس از آن — تفاوت فقط در نیمهٔ خالی */
  const strip = (t, x) => px(P('out.mp4'), t, x, 160, 700, 760), moved = (x) => { const a = strip(5.75, x), b = strip(10, x); return a.filter((v, i) => Math.abs(v - b[i]) > 15).length / Math.max(1, a.length); }, dPhoto = moved(220), dCard = moved(1190);
  ok('۷.۳ کارت در نیمهٔ خالی می‌نشیند و روی عکس نمی‌آید — هرچند درونِ عکس آرام‌تر است', r.ov && r.ov.placed === 1 && dCard > 0.18 && dPhoto < 0.1, J({ card: dCard.toFixed(2), photo: dPhoto.toFixed(2), ov: r.ov }));
  ok('۷.۴ صحنهٔ خودِ عکس هنوز تمام‌قاب است و سنجشِ قاب‌ها سالم', red(half(2.5, 300)) && red(half(2.5, 1500)) && red(half(14.5, 1500)) && (r.qa || {}).ok === true, J([half(2.5, 300), half(2.5, 1500), half(14.5, 1500), r.qa && r.qa.ok, r.qa && r.qa.why]));
  ok('۷.۵ چیدمانِ واقعی در شمار است: صفحهٔ پیمایشی هم جایش را دارد', (st.layouts || {}).scroll === 1 && st.layouts.fill === 2 && ((st.layouts.left || 0) + (st.layouts.right || 0) + (st.layouts.center || 0)) === 2, J(st.layouts));
  ok('۷.۶ میانِ دو تکهٔ همان عکس محوِ ساده؛ میانِ دو عکسِ جدا همان جلوه‌های گوناگون', (r.xf || {}).fade >= 2, J(r.xf)); }
{ const SK = require('../tools/scenekit.js'), M = { media: { kind: 'photo' } }, K8 = [0, 1, 2, 3, 4, 5, 6, 7];
  ok('۷.۷ همان، در هر نوبت: «دایره» و «لغزش» عکسِ در حالِ دیدن را عوض‌شده نشان نمی‌دهد', K8.every(k => SK.xfadeOf(M, { media: { kind: 'photo' }, same: true }, k) === 'fade') && new Set(K8.map(k => SK.xfadeOf(M, M, k))).size >= 6, J(K8.map(k => SK.xfadeOf(M, M, k)))); }
if (process.env.KEEP !== '1') { try { fs.rmSync(T7, { recursive: true, force: true }); } catch (e) {} } else console.log(T7);

console.log('=== ۸) درس‌نامه: جملهٔ یک‌ونیم‌دقیقه‌ای و بلندترین نقاشی ===');
{ const part = (i) => 'تمرینِ شمارهٔ ' + i + ' بررسیِ مستدلِ یک گزارهٔ ساده دربارهٔ سنگ و آب، و گفتنِ دلیلِ آن به زبانِ خود';
  const list = 'فهرستِ تمرین‌ها: ' + Array.from({ length: 12 }, (_, i) => part(i + 1)).join('؛ ') + '.';
  const ch = [{ text: 'درس امروز کوتاه است. نخست تعریف را می‌خوانیم.', at: 0, end: 12, secIndex: 0 }, { text: list, at: 12, end: 112, secIndex: 1 }, { text: 'و در پایان مرور می‌کنیم. تمام شد.', at: 112, end: 124, secIndex: 1 }];
  const lim = lvSceneCutSec_('زیاد'), was = lvSceneSents_(ch), now = lvSceneSents_(ch, lim.max * 0.4);
  const cut = (ss) => lvSceneLongest_(lvSceneCutGroups_(ss, [1, 3, ss.length - 1], 124, lim, 150)).sec;
  ok('۸.۱ (شاهد) بی پاره‌کردن، صحنهٔ ۱۰۰ ثانیه‌ای می‌مانَد و سقفِ ' + lim.max + ' ثانیه جایی برای بریدن ندارد', was.length === 5 && cut(was) === 100, J([was.length, cut(was)]));
  ok('۸.۲ با پاره‌کردن هیچ نقاشی‌ای بیش از سقف نمی‌ماند', now.length > was.length && cut(now) <= lim.max * 1.1, J([now.length, cut(now)]));
  ok('۸.۳ هیچ نویسه‌ای کم یا جابه‌جا نمی‌شود، پاره‌ها سرِ «؛» اند و ساعت‌ها بالا می‌روند', now.map(x => x.text).join(' ') === was.map(x => x.text).join(' ') && now.filter(x => x.t > 12 && x.t < 112).every((x) => now[now.indexOf(x) - 1].text.slice(-1) === '؛') && now.every((x, i) => !i || x.t >= now[i - 1].t), J(now.map(x => [x.t, x.text.slice(-12)])));
  ok('۸.۴ جمله‌های عادی دست نمی‌خورند', J(lvSceneSents_([ch[0], ch[2]], 24)) === J(lvSceneSents_([ch[0], ch[2]])));
  const lib = 'فهرستِ بلند ' + 'واژه '.repeat(60).trim() + '.';
  ok('۸.۵ نه «؛» نه «،» ⇒ سرِ فاصله، باز بی کم‌شدنِ نویسه', lvSentClauses_(lib, 3).length === 3 && lvSentClauses_(lib, 3).join(' ') === lib, J(lvSentClauses_(lib, 3).map(x => x.length)));
  /* از خودِ درِ ساخت: سقفِ پاره از سطحِ تخته می‌آید و بلندترین در خطِ روزانه است */
  const y = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۸.۶ درِ درس‌نامه پاره می‌کند و «از همه جا» نه (شمارهٔ جمله‌هایش مرجعِ مدل است)', /var sents = lvSceneSents_\(rp\.chunks, lim\.max \* 0\.4\);/.test(y) && /var sents = lvSceneSents_\(rp\.chunks\);/.test(fs.readFileSync('src/37_VarietyMedia.gs', 'utf8')));
  CFG.LV_GEN_ENABLED = true; global.__PROPS[PK.LV_GEN_MODEL] = J({ id: 'gemini-3.1-flash-lite-image', at: '2026-08-18' }); CFG.LV_GEN_MODEL = 'gemini-3.1-flash-lite-image';
  const line = (o) => { global.__PROPS[PK.LV_PACE_LAST] = J(Object.assign({ key: 'special:9375', natural: 38, used: 38, paced: false, by: 'محتوا' }, o)); return String(lvGenStatus_().line || ''); };
  const bad = line({ long: 105, longN: 35, longMax: 60 }), fine = line({ long: 58, longN: 4, longMax: 60 });
  ok('۸.۷ خطِ روزانه بلندترین نقاشی را می‌گوید و بیش از سقف را با ⚠️ و شمارهٔ صحنه', bad.indexOf('بلندترین نقاشی‌اش ' + faDigitsOut_('105') + ' ثانیه می‌مانَد — ⚠️ بیش از سقفِ ' + faDigitsOut_('60') + ' ثانیه (صحنهٔ ' + faDigitsOut_('35')) !== -1 && fine.indexOf('بلندترین نقاشی‌اش ' + faDigitsOut_('58') + ' ثانیه می‌مانَد.') !== -1, (bad.split('\n').filter(x => /بلندترین/.test(x))[0] || bad).slice(-230)); }

console.log('\n=== ۹) حرفِ کلیپ دو بار شنیده نمی‌شود، حتی وقتی گوینده آن را در دو تکه می‌خوانَد ===');
{ /* شکلِ واقعیِ «از همه جا» ۱۲۲ (۴۲۹ تا ۵۰۴)، با جمله‌های ساختگی: نیمهٔ اول · دو جملهٔ نیمه‌بازگو · نیمهٔ دوم */
  const CL = 'درختی که از همه چیز خسته میشه و هیچ نوری بیدارش نمی کنه. برگ ها رو جمع می کنه و ساقه رو خم می کنه. در طوفان تکون نمی خوره و میوه هم نمیده. گیاه شناسا به این کار میگن خواب دفاعی، یعنی ریشه دیگه آب نمی کشه، نه چون خاک خشکه، چون خود درخت بسته شده. هر بهار همین کارو تکرار می کنه تا سرما رد بشه.';
  const ROW = [[0, 'سلام، امروز از باغ می‌گوییم.', 0], [20, 'درختی که می‌خوابد.', 2], [24, 'برگ‌ها را جمع می‌کند و ساقه را خم می‌کند.', 2], [30, 'در طوفان تکان نمی‌خورد و میوه هم نمی‌دهد.', 2],
    [36, 'این حرف‌ها از ویدیویی قدیمی است دربارهٔ درختی که هیچ نوری آن را بیدار نمی‌کند.', 2], [44, 'گیاه‌شناسان نام این کار را چه گذاشته‌اند؟', 2], [48, 'خوابِ دفاعی!', 2],
    [50, 'یعنی ریشه دیگر آب نمی‌کشد؛ نه چون خاک خشک است، چون خود درخت بسته شده است.', 2], [60, 'هر بهار همین کار را تکرار می‌کند تا سرما رد شود.', 2],
    [68, 'باغبان‌های شمال این راز را از پدربزرگ‌ها شنیده بودند.', 2], [76, 'سفرِ یک دانه.', 3], [80, 'دانه با باد تا جزیره رفت.', 3]];
  const S9 = (m) => ROW.map((x, i) => ({ t: x[0], text: (m && m[i]) || x[1], sec: x[2] })), sp = (s, k, from, cl) => J(vmReciteSpan_(s, k, cl || CL, 90, 2, from));
  const ALL = J({ a: 2, b: 8, at: 24, cut: 44 }), HALF = J({ a: 6, b: 8, at: 48, cut: 20 }), set = {}; vmToks_(CL).forEach(w => { set[w] = 1; });
  const sc = S9().map(x => vmReciteScore_(x.text, set));
  ok('۹.۱ (شاهد) دو جملهٔ میانی زیرِ آستانه‌اند و دو سوی‌شان بالای آن — همان که دنباله را می‌برید', [4, 5].every(i => sc[i] >= 0.35 && sc[i] < 0.5) && [2, 3, 6, 7, 8].every(i => sc[i] >= 0.5) && sc[9] < 0.2, J(sc.map(x => x.toFixed(2))));
  ok('۹.۲ هر دو تکه و دو جملهٔ میانشان یک بازه‌اند، لحظه هر جای آن گذاشته شده باشد', [2, 4, 7, 9].every(k => sp(S9(), k) === ALL), J([2, 4, 7, 9].map(k => sp(S9(), k))));
  ok('۹.۳ پیش از صحنهٔ خودِ کلیپ نمی‌رود (آن‌جا رسانهٔ دیگری روی صفحه است) و نیمهٔ دوم از دست نمی‌رود', sp(S9(), 7, 48) === HALF && sp(S9(), 7, 20) === ALL, sp(S9(), 7, 48));
  ok('۹.۴ آن‌سو فقط یک جملهٔ هم‌واژه ⇒ بازگویی نیست', sp(S9({ 2: 'باغِ ما پشتِ مدرسهٔ قدیمی بود.' }), 7) === HALF, sp(S9({ 2: 'باغِ ما پشتِ مدرسهٔ قدیمی بود.' }), 7));
  const three = S9(); three.splice(5, 0, { t: 42, text: 'این حرف‌ها از ویدیویی دربارهٔ درختی خسته است.', sec: 2 });
  ok('۹.۵ جملهٔ میانیِ بی‌ربط (حرفِ تازهٔ گوینده)، یا سه جمله فاصله ⇒ بازه کشیده نمی‌شود', sp(S9({ 5: 'همسایهٔ ما هر جمعه به کوه می‌رفت.' }), 7) === HALF && sp(three, 8) === J({ a: 7, b: 9, at: 48, cut: 20 }) && vmReciteScore_(three[5].text, set) >= 0.35,
     J([sp(S9({ 5: 'همسایهٔ ما هر جمعه به کوه می‌رفت.' }), 7), sp(three, 8), vmReciteScore_(three[5].text, set).toFixed(2)]));
  const max9 = CFG.VM_RECITE_MAX_SEC; const capped = [30, 40].map(x => { CFG.VM_RECITE_MAX_SEC = x; return sp(S9(), 7); }); CFG.VM_RECITE_MAX_SEC = max9;
  ok('۹.۶ بازهٔ بلندتر از سقف ⇒ همان نیمهٔ نزدیک، یا تا هر جا که سقف جا دارد؛ لحظه هرگز یکسره نمی‌رود', capped[0] === HALF && capped[1] === J({ a: 3, b: 8, at: 30, cut: 38 }), J(capped));
  ok('۹.۷ کلیپی که همه‌اش پخش نمی‌شود ⇒ کشیده نمی‌شود، وگرنه حرفِ گوینده بی جایگزین بریده می‌شد', sp(S9(), 7, undefined, CL + ' ' + 'پرندهٔ مهاجر هر پاییز از دریا گذشت. '.repeat(30)) === HALF, sp(S9(), 7, undefined, CL + ' ' + 'پرندهٔ مهاجر هر پاییز از دریا گذشت. '.repeat(30)));
  const its = [{ id: 'C', kind: 'video', fileId: 'F'.repeat(25), sec: [2], topic: '', summary: '', words: CL, allWords: CL }];
  const mo = (o) => (vmScenes_({ placements: [Object.assign({ item: 'C', clipQuote: 'میگن خواب دفاعی' }, o)] }, S9(), its, 90, []).moments || []).map(m => [m.at, m.cut || 0, !!m.auto, m.twice])[0] || null;
  ok('۹.۸ از پاسخِ مدل تا نقشه: لحظه از آغازِ بازگویی، با بُرِشِ همهٔ آن؛ صحنه‌ای که دیرتر آغاز می‌شود نیمهٔ خودش را نگه می‌دارد',
     J(mo({ from: '2', moment: 'بله', momentAfter: '9' })) === J([24, 44, false, 0]) && J(mo({ from: '7', moment: 'بله', momentAfter: '9' })) === J([48, 20, false, 12]), J([mo({ from: '2', moment: 'بله', momentAfter: '9' }), mo({ from: '7', moment: 'بله', momentAfter: '9' })]));
  ok('۹.۹ و لحظه‌ای که مدل نگذاشت و کد می‌گذارد، همین‌طور', J(mo({ from: '2' })) === J([24, 44, true, 0]) && J(mo({ from: '7' })) === J([48, 20, true, 12]), J([mo({ from: '2' }), mo({ from: '7' })])); }
{ const CL = 'درختی که از همه چیز خسته میشه و هیچ نوری بیدارش نمی کنه. برگ ها رو جمع می کنه و ساقه رو خم می کنه. در طوفان تکون نمی خوره و میوه هم نمیده. گیاه شناسا به این کار میگن خواب دفاعی.';
  const s = [[0, 'سلام، امروز از باغ می‌گوییم.', 0], [2, 'درختی خسته که هیچ نوری بیدارش نمی‌کند.', 2], [6, 'برگ‌ها را جمع می‌کند و ساقه را خم می‌کند.', 2], [14, 'خوابِ دفاعی!', 2], [16, 'همسایهٔ ما هر جمعه به کوه می‌رفت.', 2],
    [22, 'در طوفان تکان نمی‌خورد و میوه هم نمی‌دهد.', 2], [32, 'سفرِ یک دانه.', 3], [36, 'برگ‌ها را جمع می‌کند و ساقه را خم می‌کند.', 3]].map(x => ({ t: x[0], text: x[1], sec: x[2] }));
  const left = (mo, w) => vmReciteLeft_(s, mo, 2, w || CL, 44);
  ok('۹.۱۰ سنجهٔ «دو بار»: جمله‌های بازگفتهٔ بیرونِ لحظه، فقط در بخشِ خودش، بی تیتر و بی جملهٔ دوواژه‌ای', left({ at: 22, cut: 10 }) === 8 && left({ at: 6, cut: 8 }) === 10 && left({ at: 6, cut: 26 }) === 0 && left({ at: 16 }) === 18 && left({ at: 16 }, 'پرندهٔ مهاجر از دریا گذشت') === 0,
     J([left({ at: 22, cut: 10 }), left({ at: 6, cut: 8 }), left({ at: 6, cut: 26 }), left({ at: 16 })]));
  const day = (o) => { global.__PROPS[PK.VM_LAST] = J(Object.assign({ key: 'variety:9376', at: '2026-12-30 08:00', ok: true, scenes: 20, clips: 2, moments: 1, cover: true }, o)); return String(vmStatus_().line); };
  const w1 = day({ twice: 18 }), w2 = day({ twice: 18, made: 1 }), w3 = day({ twice: 18, made: 0 }), w4 = day({ twice: 4, made: 1 }), w5 = day({ made: 1 });
  ok('۹.۱۱ خطِ روزانه می‌گوید چند ثانیه دو بار شنیده می‌شود؛ لحظهٔ ساخته‌نشده و یک جملهٔ تصادفی هشدار نمی‌سازد', [w1, w2].every(x => /⚠️ ۱۸ ثانیه از حرفِ کلیپ را گوینده هم می‌گوید/.test(x)) && [w3, w4, w5].every(x => !/دو بار شنیده/.test(x)), J([w2, w3])); }

console.log('=== ۱۰) دفترِ درخواست‌ها از سقفِ یک خانه نمی‌گذرد (۹۲۱۶ نویسه، سقفِ رسمیِ گوگل) ===');
{
  const P = global.__PROPS, len = (t) => Buffer.byteLength(String(t), 'utf8'), keys = () => Object.keys(P).filter(k => k.indexOf(PK.REQ_CHECKS) === 0);
  const wipe = () => { keys().forEach(k => { delete P[k]; }); delete P[PK.REQ_SAVE_ERR]; };
  let boom = 0; const old = global.props_, real = old();
  global.props_ = () => Object.assign({}, real, { setProperty: (k, v) => { if (String(v).length > 9216) throw new Error('Argument too large: value'); if (boom && k.indexOf(PK.REQ_CHECKS) === 0 && !--boom) throw new Error('killed'); real.setProperty(k, v); } });
  const all = JSON.parse(fs.readFileSync('docs/requests.json', 'utf8')).requests.map(r => r.id), why = 'علتِ واقعیِ این ردیف با عدد و نامِ فایل، '.repeat(4).slice(0, 150);
  const put = (ids, v, ev) => { const u = quiet(); try { for (let i = 0; i < ids.length; i += 12) reqIngest_({ requests: ids.slice(i, i + 12).map(id => ({ id, verdict: v, evidence: ev || why })) }); } finally { u(); } };
  const rd = global.reqDefs_; global.reqDefs_ = () => ({ ok: true, list: all.map(id => ({ id, ask: 'خواسته', done: 'معیار', how: '_STATUS.json', ver: '1.0' })) });
  const B = global.Date; let shift = 0; class D extends B { constructor(...x) { if (x.length) super(...x); else super(B.now() + shift); } static now() { return B.now() + shift; } } global.Date = D;
  const setClock = (iso) => { shift = 0; shift = B.parse(iso) - B.now(); };
  wipe(); setClock('2026-12-20T08:00:00Z'); put(all, 'درست'); const n1 = Object.keys(reqLoad_()).length;
  ok('۱۰.۱ همهٔ ردیف‌های واقعیِ دفتر داوری و ذخیره می‌شوند، و هیچ خانه‌ای از سقف نمی‌گذرد', n1 === all.length && all.length > 240 && keys().length > 3 && keys().every(k => len(P[k]) <= 8100) && !P[PK.REQ_SAVE_ERR],
     J([n1, all.length, keys().map(k => len(P[k])), P[PK.REQ_SAVE_ERR]]));
  setClock('2026-12-21T08:00:00Z'); put(all.slice(6), 'درست'); put(all.slice(0, 6), 'نادرست'); const m2 = reqLoad_(), u = quiet(), s2 = reqStatus_(); u();
  ok('۱۰.۲ روزِ دوم: بقیه «انجام و سنجیده»؛ علتِ «نادرست»ها کامل می‌ماند و کلِ دفتر زیرِ سهمِ خودش است', s2.done === all.length - 6 && s2.bad === 6 && all.slice(0, 6).every(id => m2[id].ev === why) &&
     keys().reduce((a, k) => a + len(P[k]), 0) <= 61000, J([s2.done, s2.bad, keys().reduce((a, k) => a + len(P[k]), 0), m2[all[0]].ev.length, m2[all[50]].ev.length]));
  setClock('2026-12-22T08:00:00Z'); boom = 2; put([all[0], all[all.length - 1]], 'درست', 'شاهدِ تازهٔ روزِ سوم'); boom = 0; const m3 = reqLoad_(), v = quiet(), s3 = reqStatus_(); v();
  ok('۱۰.۳ اجرایی که میانِ دو خانه مُرد هیچ ردیفی را گم نمی‌کند، و خودِ ذخیره‌نشدن در ایرادِ روز است', Object.keys(m3).length === all.length && m3[all[0]].v === 'درست' && m3[all[0]].at.slice(0, 10) === '2026-12-22' &&
     s3.ok === false && s3.problems.some(x => /ذخیره نشد/.test(x) && /killed/.test(x)), J([Object.keys(m3).length, m3[all[0]], s3.problems.slice(0, 2)]));
  put([all[1]], 'درست', 'شاهدِ تازه'); const w = quiet(), s4 = reqStatus_(); w();
  ok('۱۰.۴ با ذخیرهٔ سالمِ بعدی هشدار خاموش می‌شود', !P[PK.REQ_SAVE_ERR] && !s4.problems.some(x => /ذخیره نشد/.test(x)));
  const k1 = keys().filter(k => /_1$/.test(k))[0], in1 = Object.keys(JSON.parse(P[k1])).length, keep = P[k1]; P[k1] = '{"R-2026'; const m5 = Object.keys(reqLoad_()).length; P[k1] = keep;
  ok('۱۰.۵ یک خانهٔ خراب فقط همان خانه است', in1 > 10 && m5 === all.length - in1, J([in1, m5]));
  /* دفترِ یک‌خانه‌ایِ پیش از ۲۳.۷ */
  wipe(); P[PK.REQ_CHECKS] = J({ [all[3]]: { at: '2026-12-24 12:14', v: 'درست', ev: 'روزِ اول', n: 1, okDays: 1, okDay: '2026-12-24' } }); setClock('2026-12-26T08:00:00Z'); put([all[3]], 'درست', 'روزِ دوم');
  ok('۱۰.۶ دفترِ پیشین همان‌جا خوانده می‌شود: روزِ دوم به روزِ اول می‌پیوندد، و دفترِ کوچک یک خانه می‌ماند', reqLoad_()[all[3]].okDays === 2 && !!reqLoad_()[all[3]].doneAt && keys().length === 1, J(reqLoad_()));
  P[PK.REQ_CHECKS + '_1'] = J({ [all[3]]: { at: '2026-12-01 10:00', v: 'نادرست', ev: 'کهنه' } }); ok('۱۰.۷ از دو نسخهٔ یک ردیف تازه‌ترش می‌ماند', reqLoad_()[all[3]].v === 'درست');
  put([all[4]], 'درست', 'یک ردیفِ دیگر'); ok('۱۰.۸ خانه‌ای که دیگر لازم نیست برداشته می‌شود', keys().length === 1 && Object.keys(reqLoad_()).length === 2, J(keys()));
  wipe(); global.props_ = old; global.reqDefs_ = rd; global.Date = B;
}

console.log('=== ۱۱) حافظهٔ موتور: خانهٔ نیمه‌بریده و سقفِ کل دیده می‌شود ===');
{
  const P = global.__PROPS, keep = Object.assign({}, P), reset = () => { Object.keys(P).forEach(k => { delete P[k]; }); P[PK.PROP_LIMIT] = 'سنجیده'; };
  const put = (o) => { reset(); Object.assign(P, o); return propsRoom_(); };
  const good = { A_LAST: J({ line: 'خطِ نیم' + Z + 'فاصله … 🎬 و ascii', n: 3 }), B_AT: '2026-12-26 10:00', C_TXT: '[خودکار] این متن است، نه داده', D_LIST: '[1,2,3]', E_LOG: '["الف"]' };
  const g = put(good), sum = (f) => Object.keys(good).reduce((x, k) => x + f(k) + f(good[k]), 0) + f(PK.PROP_LIMIT) + f('سنجیده'), real = sum(Buffer.byteLength);
  ok('۱۱.۱ حافظهٔ سالم ساکت است و اندازه‌اش همان بایتِ واقعی است (فارسی، نیم‌فاصله و شکلک هم)', g.ok && g.line === '' && g.n === 6 && g.bytes === real && g.chars === sum(x => x.length) && real > g.chars && !g.broken.length && !g.near.length, J([g.bytes, real, g.broken]));
  /* همان کاری که یازده جای موتور می‌کند: متنِ JSON را می‌بُرد */
  const list = []; for (let i = 0; i < 300; i++) list.push({ id: 'V' + i, t: 'عنوانِ ویدئو', key: 'SECRET-TOKEN-' + i });
  const cut = J({ items: list }).slice(0, 8500), c = put(Object.assign({}, good, { X_EXT: cut, API: 'SECRET-TOKEN-7' }));
  ok('۱۱.۲ خانه‌ای که بریده شده نامش گفته می‌شود، و مقدارِ هیچ خانه‌ای بیرون نمی‌آید', c.ok === false && c.broken.length === 1 && /^X_EXT /.test(c.broken[0]) && /X_EXT/.test(c.line) && /۱ خانه نیمه‌بریده/.test(c.line) && !/SECRET|عنوانِ ویدئو/.test(J(c)), c.line);
  const n = put(Object.assign({}, good, { N_BIG: J('ا'.repeat(8900)).replace(/^"/, '["').replace(/"$/, '"]') }));
  ok('۱۱.۳ خانهٔ سالمِ نزدیکِ سقف نام برده می‌شود ولی ایراد نیست', n.ok && n.line === '' && n.near.length === 1 && /^N_BIG \(8904\)/.test(n.near[0]), J(n.near));
  const many = {}; for (let i = 0; i < 60; i++) many['K' + i] = 'x'.repeat(i === 7 ? 8600 : 7300); const f = put(many);
  ok('۱۱.۴ نزدیک‌شدن به ۵۰۰ کیلوبایتِ کل یک ایراد است، با بزرگ‌ترین خانه', f.ok === false && /۴۳۹ از ۵۰۰ کیلوبایت/.test(f.line) && /K7 \(8600\)/.test(f.line) && f.top.length === 5, f.line);
  /* نوشتنی که گوگل رد می‌کند */
  reset(); Object.assign(P, good); let threw = ''; const huge = J({ t: 'SECRET-TOKEN ' + 'ی'.repeat(9500) });
  try { props_().setProperty('Y_BIG', huge); } catch (e) { threw = e.message; }
  const r1 = propsRoom_(); ok('۱۱.۵ ذخیرهٔ ردشده ردی می‌گذارد — نام و اندازه، نه مقدار — و خطا مثلِ پیش بالا می‌رود', /too large/.test(threw) && !P.Y_BIG && r1.ok === false && /۱ ذخیره .*Y_BIG \(95\d\d نویسه\)/.test(r1.line) && r1.refused.length === 1 && !/SECRET/.test(J(r1)), J([threw, r1.line]));
  props_().setProperty('Y_BIG', '{}'); ok('۱۱.۶ همان اجرا نسخهٔ کوتاه‌تر را نوشت ⇒ ردی نمی‌ماند', propsRoom_().ok && !propsRoom_().refused.length && P.Y_BIG === '{}');
  P[PK.PROP_REFUSED] = J({ OLD: { at: '2026-01-02 10:00', len: 9999, n: 3, why: 'Argument too large: value' }, SOFT: { at: nowStr_(), len: 40, n: 1, why: 'Service error: Spreadsheets' } });
  const r2 = propsRoom_(); ok('۱۱.۷ ردِ کهنه و خطای گذرای گوگل ایراد نیستند؛ گذرا فقط در وضعیت است', r2.ok && r2.line === '' && r2.refused.length === 1 && /^SOFT/.test(r2.refused[0]), J(r2.refused));
  const px = props_(); ok('۱۱.۸ درِ حافظه همان چهار کار را می‌کند', px.setProperty('Q', 5) === px && px.getProperty('Q') === '5' && px.getProperty('NONE') === null && px.getProperties().Q === '5' && px.deleteProperty('Q') === px && px.getProperty('Q') === null);
  /* سقفِ واقعی: یک بار از خودِ گوگل پرسیده می‌شود (این‌جا بدَل) */
  reset(); delete P[PK.PROP_LIMIT]; const p1 = propsRoom_(), said = P[PK.PROP_LIMIT], p2 = propsRoom_();
  ok('۱۱.۹ سقفِ هر خانه یک بار پرسیده می‌شود: جوابش در وضعیت است، خانهٔ موقت نمی‌ماند، و ردشدنش «ذخیرهٔ ردشده» نیست', /لاتین 9000: پذیرفت · لاتین 9300: Argument too large/.test(p1.limit) && /فارسی 9000: پذیرفت · فارسی 9300: Argument/.test(p1.limit) &&
     p1.ok && !p1.refused.length && Object.keys(P).length === 1 && p2.limit === p1.limit && P[PK.PROP_LIMIT] === said && propProbe_() === false, p1.limit);
  reset(); Object.assign(P, keep, { X_EXT: cut });
  const u = quiet(); let st = null, h = null; try { writeStatus_(getHub_(), 'آزمون'); st = JSON.parse(global.__ROOT_FOLDER._files.find(x => x.getName() === '_STATUS.json').getBlob().getDataAsString()); h = healthCheck(); } finally { u(); }
  ok('۱۱.۱۰ هیچ بخشی دورِ این در نمی‌زند: تنها خودِ `props_` و آن پرسشِ یک‌باره مستقیم به حافظهٔ گوگل دست می‌زنند',
     fs.readdirSync('src').filter(f => /\.gs$/.test(f)).reduce((a, f) => a.concat((fs.readFileSync('src/' + f, 'utf8').match(/PropertiesService\.get\w+/g) || []).map(() => f.slice(0, 2))), []).join() === '00,08');
  ok('۱۱.۱۱ مسیرِ واقعی: در `_STATUS.json` و در ایرادهای ایمیلِ ۱۰ صبح هست', st.props && st.props.broken.length === 1 && h.problems.filter(x => /حافظهٔ موتور/.test(x) && /X_EXT/.test(x)).length === 1, J([st.props && st.props.broken, h.problems.filter(x => /حافظهٔ موتور/.test(x))]));
  reset(); Object.assign(P, keep);
}

summary('۲۳.۷');
