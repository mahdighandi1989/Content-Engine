/* run_recap_test.js — قسمتِ مرورِ بزرگ (بخشِ ۳۰).
 *
 * خواستهٔ صاحبِ برنامه:
 *
 *   «چون الان بالای ۱۷ قسمت پادکست درس‌نامه تولید شده و مفاهیم سخته، یه
 *    پادکست به صورت استثنا … تا همهٔ مفاهیم قسمت‌های گذشته رو اون یه نفر با
 *    همون لحن و سادگی و مثال‌های بسیار ملموس … بیاد توضیح بده … و این هم در
 *    یوتیوب دقیقاً در جای خودش در اون پلی‌لیست درس‌نامهٔ مربوطه ذخیره بشه و
 *    کپشن و اسمش … همه درست ثبت بشه … متن اعراب‌گذاری بشه و مجدد بررسی بشه
 *    و فولدر داشته باشه در قسمت مربوطه در درایو.»
 *
 * بیشترِ آن خواسته‌ها را این بخش *نمی‌سازد* — تحویلشان می‌دهد به ماشینی که
 * از قبل هست. پس سنجهٔ اصلیِ اینجا این است که تحویل درست انجام شود:
 * `PK.SP_PENDING` روی مرحلهٔ `speak`، پوشه سرِ جایش، و ردیف در تب. اگر آن
 * سه درست باشند، اعراب‌گذاری و بازبینی و موسیقی و ایمیل و یوتیوب همان‌هایی
 * هستند که سی و نه سشنِ آزمونِ دیگر نگهشان می‌دارند.
 */
require('./lib/root.js');
const fs = require('fs');
const { Spread } = require('./lib/mock.js');
const DIR = 'src/';
const FILES = ['00_Config.gs','01_Taxonomy.gs','02_Sync.gs','03_Producer.gs','04_Mailer.gs',
  '05_Setup.gs','06_Models.gs','07_Telegram.gs','08_Health.gs','09_DateWords.gs',
  '10_Sources.gs','11_SourceHealth.gs','12_Reports.gs','13_Series.gs','14_Special.gs',
  '15_Board.gs','16_Curate.gs','17_Backup.gs','18_Files.gs','19_Enrich.gs','20_Voices.gs',
  '21_SelfUpdate.gs','22_SourceScripts.gs','23_Music.gs','24_ContentAudit.gs','25_Calendar.gs',
  '26_Handout.gs','27_YouTube.gs','28_SourceQuality.gs','29_Explain.gs','30_Recap.gs','31_Bridge.gs','32_Persona.gs', '33_VoiceIntake.gs', '34_Search.gs', '35_Embed.gs', '36_VoiceBridge.gs', '37_VarietyMedia.gs', '38_Instagram.gs', '39_MusicReview.gs'];
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync(DIR + f, 'utf8');
(0, eval)(src);

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };
const quiet = () => { const o = console.log; console.log = () => {}; return () => { console.log = o; }; };
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

// ── فیکسچر: هاب، رجیستری، پوشهٔ مجموعه، جزوه، و n قسمتِ ثبت‌شده ──────────
const hub = new Spread('هاب');
global.__SS = { [CFG.HUB_ID || 'HUB']: hub };
global.getHub_ = () => hub;
const sf = global.__ROOT_FOLDER.createFolder('۰۱ — معرفت‌شناسی');

function setSeries(key, name, folderId) {
  const reg = ensureTab_(hub, CFG.SERIES_TAB, SERIES_HEADERS);
  const row = new Array(SERIES_HEADERS.length).fill('');
  row[SC.KEY - 1] = key; row[SC.NAME - 1] = name;
  row[SC.FOLDER - 1] = folderId; row[SC.LEVEL - 1] = 'مقدماتی';
  row[SC.CAT - 1] = 'علمی و آموزشی';
  reg.getRange(reg.getLastRow() + 1, 1, 1, SERIES_HEADERS.length).setValues([row]);
}
/* شماره‌ها **ادامه** پیدا می‌کنند، از یک شروع نمی‌شوند: در شیتِ واقعی هر
   درس یک ردیف با شمارهٔ یکتا دارد، و فیکسچری که دو بار ۱..۳ بنویسد چیزی را
   می‌سنجد که هرگز پیش نمی‌آید — و از ۶٫۴۰ که `recapEpsMap_` تکراری را کنار
   می‌گذارد، همان فیکسچر بی‌جهت شکست می‌خورد. */
const __partNo = Object.create(null);
function addParts(name, n) {
  const sp = ensureTab_(hub, CFG.SPECIAL_TAB, SPECIAL_HEADERS);
  for (let i = 0; i < n; i++) {
    const r = new Array(SPECIAL_HEADERS.length).fill('');
    __partNo[name] = (__partNo[name] || 0) + 1;
    r[0] = __partNo[name]; r[XC.SERIES - 1] = name;
    r[XC.TITLE - 1] = 'درسِ ' + __partNo[name];
    sp.getRange(sp.getLastRow() + 1, 1, 1, SPECIAL_HEADERS.length).setValues([r]);
  }
}
const BOOK = {
  seriesKey: 'kEp', seriesName: 'معرفت‌شناسی', chapters: [
    { id: 'c1', title: 'مبانی', sections: [
      { id: 's1', title: 'تعریفِ معرفت', body: 'معرفت باورِ صادقِ موجه است. ' .repeat(20) },
      { id: 's2', title: 'باور و صدق', body: 'باور حالتی ذهنی است. '.repeat(20) }] },
    { id: 'c2', title: 'انواعِ علم', sections: [
      { id: 's3', title: 'حضوری و حصولی', body: 'علمِ حضوری بی‌واسطه است. '.repeat(20) }] }
  ], refs: [], episodes: []
};
sf.createFile(Utilities.newBlob(JSON.stringify(BOOK), 'application/json', handoutJsonName_()));
setSeries('kEp', 'معرفت‌شناسی', sf.getId());
addParts('معرفت‌شناسی', 9);
/* از ۸.۳۶ «خودکار» یعنی «هر چند درس»ِ هر مجموعه (پیش‌فرض ۱۵). فیکسچرِ این
   فایل نُه درس دارد و از روزِ اول با کفِ هشت نوشته شده، پس پیش‌فرض این‌جا
   هشت می‌شود؛ خودِ پیش‌فرضِ ۱۵ و ستونِ هر مجموعه در §۱۸ سنجیده می‌شوند. */
CFG.RECAP_EVERY = 8;

console.log('=== ۱) انتخابِ مجموعه: نوبتِ دوره‌ای، و درِ بازگشت (۸.۳۶) ===');
{
  delete global.__PROPS[PK.RECAP_DONE];
  const reg = readSeriesReg_(hub);
  const first = (r) => { const a = recapCandidates_(hub, r, ''); return a.length ? a[0] : null; };
  let p = first(reg);
  ok('۱.۱ مجموعه‌ای که به «هر چند درس»ش رسیده انتخاب می‌شود', p && p.name === 'معرفت‌شناسی', p && p.name);
  ok('۱.۲ و شمارِ قسمت‌هایش از تب خوانده می‌شود', p.made === 9, String(p.made));

  /* «مروری که چیزی برای مرور ندارد» نباید ساخته شود — و زیرِ عددِ خودِ
     مجموعه هنوز نوبتش نیست (مجموعه تمام نشده، پس مرورِ پایانی هم نه). */
  CFG.RECAP_EVERY = 20;
  ok('۱.۳ زیرِ عددِ خودش، هیچ', first(reg) === null);
  CFG.RECAP_EVERY = 8;

  /* مرور تا درسِ نُه ⇒ «پس از آن» صفر درس ⇒ نوبت نیست. تا ۸.۳۵ این سنجه
     می‌گفت «مرور گرفته ⇒ دیگر هرگز»؛ حالا فقط «تا وقتی درسِ تازه نیامده». */
  recapMarkDone_('kEp', 12, 9, 2, 2, [], { mode: 'all', upto: 9 });
  ok('۱.۴ مجموعه‌ای که تا آخرین درسش مرور گرفته، دوباره انتخاب نمی‌شود',
     first(reg) === null);
  /* درِ بازگشت (۵.۹۵) دیگر `recapReopen_` نیست، که «تا کجا» را پیش از موفقیت
     پاک می‌کرد: تیکِ تخته با کلید می‌آید و قفل را نادیده می‌گیرد. */
  ok('۱.۵ ولی درِ بازگشت هست: با کلید، قفل نادیده گرفته می‌شود',
     recapCandidates_(hub, reg, 'kEp').length === 1);
  ok('۱.۶ و کلیدِ ناموجود چیزی نمی‌سازد',
     recapCandidates_(hub, reg, 'نیست').length === 0);
}

console.log('=== ۲) ورودی: جزوهٔ همان مجموعه، نه هفده پوشه ===');
{
  const t = recapBookText_(BOOK, 100000);
  ok('۲.۱ عنوانِ فصل‌ها می‌آید', t.indexOf('مبانی') !== -1 && t.indexOf('انواعِ علم') !== -1);
  ok('۲.۲ و متنِ بخش‌ها', t.indexOf('علمِ حضوری بی‌واسطه است') !== -1);
  /* ══ ۶٫۸۲ — سقف تنه را کوتاه می‌کند، فصل را نمی‌اندازد ══
     قاعده تا امروز در کامنتِ همین تست نوشته بود («سقف باید همه‌جا ببُرد، نه
     فقط ته») ولی کد «هرچه اول آمد» بود: روی جزوهٔ واقعیِ معرفت‌شناسی
     (۱۵ فصل، ۷۲ بخش) با سقفِ ۱۲٬۰۰۰ متن سرِ فصلِ هفتم قطع می‌شد — و همان
     ۱۲٬۰۰۰ ورودیِ کشفِ ارجاعِ مرورِ بزرگ است. پس نیمهٔ دومِ مجموعه هرگز
     نمی‌توانست ارجاعی بگیرد.
     سنجه هم عوض شد: «طول کم است» را کد قبلی هم پاس می‌کرد. آنچه باید
     ثابت شود این است که **هیچ فصلی غایب نیست** — و مخصوصاً آخری، چون
     همان است که همیشه اول قربانی می‌شد. */
  const big = { chapters: [] };
  for (let i = 1; i <= 12; i++) {
    big.chapters.push({ id: 'C' + i, title: 'فصلِ شمارهٔ ' + i, sections: [
      { id: 'S' + i, title: 'بخشِ شمارهٔ ' + i, body: ('متنی طولانی. '.repeat(60)) }] });
  }
  const cut = recapBookText_(big, 2000);
  let allThere = true;
  for (let i = 1; i <= 12; i++) {
    if (cut.indexOf('فصلِ شمارهٔ ' + i) === -1) allThere = false;
    if (cut.indexOf('بخشِ شمارهٔ ' + i) === -1) allThere = false;
  }
  ok('۲.۳ هیچ فصلی حذف نمی‌شود — سهمِ تنه کم می‌شود، نه شمارِ فصل‌ها',
     allThere && cut.indexOf('جا نشد') === -1, String(cut.length));
  ok('۲.۳-ب و آخرین فصل — که همیشه اولین قربانیِ بریدنِ ته بود — هست',
     cut.indexOf('فصلِ شمارهٔ 12') !== -1 && cut.indexOf('بخشِ شمارهٔ 12') !== -1);
  /* و سهمِ تنه‌ها باید *برابر* باشد، نه «هرچه اول آمد». */
  const seg = cut.split('\n').filter((x) => x.indexOf('•') === 0);
  const lens = seg.map((x) => x.length);
  ok('۲.۳-پ سهمِ برابر: بلندترین و کوتاه‌ترین بخش تقریباً هم‌اندازه‌اند',
     seg.length === 12 && (Math.max.apply(null, lens) - Math.min.apply(null, lens)) < 8,
     seg.length + ' | ' + Math.max.apply(null, lens) + '-' + Math.min.apply(null, lens));
  ok('۲.۴ متنِ خیلی بلندِ یک بخش هم کوتاه می‌شود',
     recapBookText_({ chapters: [{ title: 'ف', sections: [
       { title: 'ب', body: 'x'.repeat(5000) }] }] }, 100000).length < 1500);
}

console.log('=== ۳) پرامپت: «ملموس» یک قاعده است، نه یک صفت ===');
{
  let sent = '';
  global.__STUB = (url, body) => {
    sent = String(body.contents[0].parts[0].text);
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
      title: 'مرورِ بزرگ', hook: 'قلاب.',
      sections: [{ heading: 'یک', narration: 'م'.repeat(400), tone: 'خودمانی' },
                 { heading: 'دو', narration: '' },
                 { heading: 'سه', narration: 'ن'.repeat(400) }],
      outro: 'پایان.', summary: 'خ.' }) }] } }] } };
  };
  const ep = recapWrite_(BOOK, 'معرفت‌شناسی');
  ok('۳.۱ نمونه‌های ملموس در پرامپت نام برده شده‌اند',
     sent.indexOf('صفِ نانوایی') !== -1 && sent.indexOf('اجاره‌خانه') !== -1);
  ok('۳.۲ و ضدنمونه هم — «فرض کنید فیلسوفی…»',
     sent.indexOf('فرض کنید فیلسوفی') !== -1);
  ok('۳.۳ «همهٔ مفاهیمِ مهم را پوشش بده»', sent.indexOf('پوشش بده') !== -1);
  ok('۳.۴ ترتیب از ساده به سخت، نه ترتیبِ کتاب',
     sent.indexOf('از ساده به سخت') !== -1);
  ok('۳.۵ و مرزِ «از محتوای درس عدول نکن»', sent.indexOf('عدول نکن') !== -1);
  ok('۳.۶ متنِ جزوه واقعاً داخلِ پرامپت است',
     sent.indexOf('علمِ حضوری بی‌واسطه است') !== -1);

  ok('۳.۷ بخشِ خالی دور انداخته می‌شود', ep && ep.sections.length === 2,
     ep && String(ep.sections.length));
  ok('۳.۸ و قسمت خودش را «مرور» علامت می‌زند', ep.isRecap === true);
  ok('۳.۹ بخش‌ها chunkNos خالی دارند (مکان‌نمای درس جلو نمی‌رود)',
     ep.sections.every(s => (s.chunkNos || []).length === 0));

  global.__STUB = () => ({ code: 200, json: { candidates: [{ content: { parts: [{
    text: JSON.stringify({ title: 'x', hook: '', sections: [], outro: '' }) }] } }] } });
  ok('۳.۱۰ پاسخِ بی‌بخش یعنی null، نه یک قسمتِ خالی',
     recapWrite_(BOOK, 'م') === null);
}

console.log('=== ۴) صدا: کلِ قسمت با صدای «آن یک نفر» ===');
{
  /* ══ چرا این بلوک شکلِ عجیبی دارد ══
   * نسخهٔ اولِ recapCast_ کلیدِ `mates` را می‌خواند — کلیدی که روی *پرونده*
   * اصلاً ذخیره نمی‌شود (ensureCast_ آن را هنگام برگرداندن از all.slice(1)
   * می‌سازد). تابع بی‌صدا false می‌داد و مرور با صدای همیشگی خوانده می‌شد.
   * پس نمونهٔ اینجا عمداً *دقیقاً* همان چیزی است که روی پرونده می‌نشیند:
   * {lead, all, genders, note} و نه یک شیءِ ساختگیِ راحت‌تر. */
  const stored = () => ({ __cast: { lead: 'Kore', all: ['Kore', 'Puck', 'Charon'],
                                    genders: ['f', 'm', 'm'], note: '' } });
  const ep = stored();
  ok('۴.۱ همراهِ اول می‌شود گویندهٔ اصلیِ این قسمت',
     recapCast_(ep) === true && ep.__cast.lead === 'Puck', ep.__cast.lead);
  /* گویندهٔ اصلیِ همیشگی حذف نمی‌شود — همراه می‌شود. حذفش یعنی بخش‌هایی که
     نقش‌گزینی به او می‌داد، بی‌صاحب می‌ماندند. */
  ok('۴.۲ و گویندهٔ اصلیِ همیشگی همراه می‌شود، نه حذف',
     ep.__cast.all.length === 3 && ep.__cast.all[1] === 'Kore',
     JSON.stringify(ep.__cast.all));
  ok('۴.۳ جنسیت‌ها با ترتیبِ تازه جابه‌جا می‌شوند',
     ep.__cast.genders.join('') === 'mfm', ep.__cast.genders.join(''));
  /* و آنچه ensureCast_ بعداً از همین پرونده می‌سازد، باید همان باشد —
     وگرنه دو جای کد دو نظرِ متفاوت دربارهٔ گویندهٔ این قسمت دارند. */
  const back = ensureCast_(ep, ENRICH_SHOW_SPECIAL, 1, 'علمی و آموزشی');
  ok('۴.۴ و ensureCast_ هم همان را می‌خوانَد',
     back.lead === 'Puck' && back.mates[0] === 'Kore', JSON.stringify(back));
  ok('۴.۵ با یک صدا، چیزی عوض نمی‌شود',
     recapCast_({ __cast: { lead: 'Kore', all: ['Kore'], genders: ['f'] } }) === false);
  ok('۴.۶ و بی نقش‌گزینی هم', recapCast_({}) === false);
}

console.log('=== ۵) تحویل به ماشینِ درس‌نامه ===');
{
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.SP_PENDING];
  global.__PROPS[PK.SP_EP_NUM] = '17';
  global.__STUB = (url, body) => {
    const t = String(body.contents[0].parts[0].text);
    if (url.indexOf('/v1beta/models?') !== -1) return { code: 200, json: { models: [
      { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } };
    if (t.indexOf('مرورِ بزرگ') === -1 && t.indexOf('پادکستِ آموزشی') === -1) {
      return { code: 200, json: { candidates: [{ content: { parts: [{ text: '{}' }] } }] } };
    }
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
      title: 'هرچه تا اینجا گفتیم، خیلی ساده', hook: 'یه مرورِ بزرگ.',
      sections: [{ heading: 'معرفت یعنی چه', narration: 'م'.repeat(900), tone: 'خودمانی' },
                 { heading: 'علمِ حضوری', narration: 'ن'.repeat(900), tone: 'خودمانی' }],
      outro: 'تا قسمتِ بعد.', summary: 'مرورِ همهٔ مفاهیم.' }) }] } }] } };
  };
  const un = quiet();
  const r = runRecapEpisode({});
  un();
  ok('۵.۱ ساخته شد', r.ok === true, JSON.stringify(r));
  /* شماره‌اش از همه بالاتر است — و بخشِ ۲۷ جایگاهِ ویدئو را از «چند قسمتِ
     منتشرشده شمارهٔ کمتری دارند» حساب می‌کند، پس مرور خودبه‌خود ته
     پلی‌لیستِ همان مجموعه می‌نشیند. کدِ جایگاهِ ویژه‌ای لازم نیست — و کدِ
     ویژه همان چیزی است که فردا از قلم می‌افتد. */
  ok('۵.۲ شمارهٔ قسمت، بعدیِ درس‌نامه است', r.episode === 18, String(r.episode));

  const st = JSON.parse(global.__PROPS[PK.SP_PENDING]);
  /* این سنجهٔ اصلیِ این بخش است: تحویل روی مرحلهٔ speak. از آنجا به بعد
     اعراب‌گذاری، بازبینیِ ۶٫۲۰، نقش‌گزینی، موسیقی، ادغام، ایمیل، تلگرام و
     بدهیِ یوتیوب همان‌هایی هستند که آزمون‌های دیگر نگهشان می‌دارند. */
  ok('۵.۳ و روی مرحلهٔ «متنِ صوتی» تحویل داده شد (نه enrich، نه explain)',
     st.phase === 'speak', st.phase);

  const folder = DriveApp.getFolderById(st.folderId);
  ok('۵.۴ پوشه‌اش زیرِ پوشهٔ همان مجموعه است',
     folder.getName().indexOf('مرورِ بزرگ') !== -1, folder.getName());
  ok('۵.۵ و نامش شمارهٔ قسمت را دارد', /قسمت 018/.test(folder.getName()), folder.getName());

  const meta = JSON.parse(folder.getFilesByName('_special.json').next()
                                .getBlob().getDataAsString());
  ok('۵.۶ _special.json همان‌جاست و نشانِ مرور دارد',
     meta.recap === true && meta.epNum === 18);
  ok('۵.۷ و مجموعه‌اش را می‌شناسد (پلی‌لیست و جزوه از همین می‌آیند)',
     meta.seriesKey === 'kEp' && meta.seriesName === 'معرفت‌شناسی');
  /* و در مسیرِ واقعی هم واقعاً عوض شده باشد — نه فقط در آزمونِ تکیِ بالا.
     نقش‌گزینیِ عادی همیشه all[0] را گویندهٔ اصلی می‌گذارد؛ اگر lead هنوز
     همان باشد، recapCast_ در عمل کاری نکرده. */
  ok('۵.۸ صدای مرور با گویندهٔ پیش‌فرضِ نقش‌گزینی فرق دارد',
     meta.ep.__cast && meta.ep.__cast.all.length > 1 &&
     meta.ep.__cast.lead === meta.ep.__cast.all[0] &&
     meta.ep.__cast.all[1] !== meta.ep.__cast.lead,
     JSON.stringify(meta.ep.__cast));

  const sp = hub.getSheetByName(CFG.SPECIAL_TAB);
  const last = sp.getRange(sp.getLastRow(), 1, 1, SPECIAL_HEADERS.length).getValues()[0];
  ok('۵.۹ ردیفش در تبِ قسمت‌ها ثبت شد', Number(last[0]) === 18 &&
     String(last[XC.SERIES - 1]) === 'معرفت‌شناسی');
  ok('۵.۱۰ و صریح می‌گوید درسِ تازه نیست',
     String(last[13]).indexOf('مرور است') !== -1, String(last[13]));

  ok('۵.۱۱ مجموعه علامتِ «مرور گرفت» خورد', !!recapDone_()['kEp']);
  const un2 = quiet();
  const again = runRecapEpisode({});
  un2();
  ok('۵.۱۲ و اجرای دوباره، قسمتِ دوم نمی‌سازد', again.ok === false, again.reason);
}

console.log('=== ۶) جزوه: مرور فصلی اضافه نمی‌کند ===');
{
  /* اگر مرور به‌عنوان «قسمت» شمرده شود، تا ابد «واردنشده» می‌مانَد:
     پرکنندهٔ عقب‌ماندگی هر شب صفش می‌کند، مدل چیزی برای افزودن پیدا
     نمی‌کند، و پس از HANDOUT_TRY_MAX «رهاشده» ثبت می‌شود — یک هشدارِ
     دائمی برای کاری که اصلاً قرار نبود انجام شود. */
  const eps = handoutSeriesEpisodes_(sf);
  ok('۶.۱ قسمتِ مرور در فهرستِ قسمت‌های جزوه نیست', !eps['18'], JSON.stringify(Object.keys(eps)));

  const other = sf.createFolder('قسمت 007');
  other.createFile(Utilities.newBlob(JSON.stringify({ epNum: 7, seriesKey: 'kEp' }),
                                     'application/json', '_special.json'));
  ok('۶.۲ ولی قسمتِ عادی هست', !!handoutSeriesEpisodes_(sf)['7']);
}

console.log('=== ۷) کارنامه ===');
{
  const s = recapStatus_();
  ok('۷.۱ سطرِ روزانه ساخته می‌شود و نامِ مجموعه را دارد',
     s.line.indexOf('معرفت‌شناسی') !== -1, s.line);
  ok('۷.۲ عددهایش فارسی‌اند', /[۰-۹]/.test(s.line) && !/\d/.test(s.line), s.line);
  delete global.__PROPS[PK.RECAP_DONE];
  ok('۷.۳ و پیش از هر مروری، خودش را اعلام می‌کند',
     recapStatus_().line.indexOf('هنوز') !== -1, recapStatus_().line);
}

console.log('=== ۸) دو قسمت هم‌زمان، هرگز ===');
{
  global.__PROPS[PK.SP_PENDING] = JSON.stringify({ epNum: 5, phase: 'audio' });
  /* PK.SP_PENDING یک کلید بیشتر نیست: دو قسمتِ هم‌زمان یعنی یکی از آن دو
     نیمه‌کاره رها می‌شود و هیچ خطایی هم نمی‌دهد. */
  ok('۸.۱ وقتی درس‌نامه‌ای در حالِ صداگذاری است، مرور ساخته نمی‌شود',
     runRecapEpisode({ force: true }).reason === 'busy');
  ok('۸.۲ و کارِ شبانه هم همین را می‌گوید', recapNightly_().reason === 'busy');
  delete global.__PROPS[PK.SP_PENDING];
  const keep = CFG.RECAP_ENABLED;
  CFG.RECAP_ENABLED = false;
  ok('۸.۳ خاموشیِ صریح یعنی کارِ شبانه هم کاری نمی‌کند',
     recapNightly_().reason === 'off');
  CFG.RECAP_ENABLED = keep;
}

console.log('=== ۹) مجموعهٔ بی‌جزوه صف را نمی‌بندد ===');
{
  /* ══ چرا این سنجه هست ══
   * نسخهٔ اول فقط «بهترین» نامزد را برمی‌گرداند و اگر آن یکی جزوه نداشت
   * همان‌جا می‌ایستاد. یعنی یک مجموعهٔ بی‌جزوه با بیشترین قسمت، صف را برای
   * همیشه می‌بست: هر شب همان انتخاب می‌شد، هر شب «جزوه ندارد» می‌گرفت، و
   * مجموعه‌ای که آماده بود هرگز نوبت نمی‌گرفت — بی هیچ خطایی. */
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.SP_PENDING];
  const big = global.__ROOT_FOLDER.createFolder('۰۲ — مجموعهٔ بی‌جزوه');
  setSeries('kNoBook', 'بی‌جزوه', big.getId());
  addParts('بی‌جزوه', 30);                       // از «معرفت‌شناسی» پرقسمت‌تر
  const reg = readSeriesReg_(hub);
  const cands = recapCandidates_(hub, reg, '');
  ok('۹.۱ نامزدها مرتب‌اند و بی‌جزوه اولِ صف است',
     cands.length >= 2 && cands[0].name === 'بی‌جزوه', cands.map(c => c.name).join(','));

  global.__PROPS[PK.SP_EP_NUM] = '40';
  global.__STUB = () => ({ code: 200, json: { candidates: [{ content: { parts: [{
    text: JSON.stringify({ title: 'مرور', hook: 'ه.',
      sections: [{ heading: 'ی', narration: 'م'.repeat(900) }], outro: 'پ.' }) }] } }] } });
  const un = quiet();
  const r = runRecapEpisode({});
  un();
  ok('۹.۲ ولی مروری که ساخته می‌شود مالِ مجموعهٔ آماده است',
     r.ok === true && r.series === 'معرفت‌شناسی', JSON.stringify(r));
  ok('۹.۳ و مجموعهٔ بی‌جزوه علامتِ «انجام شد» نمی‌خورد',
     !recapDone_()['kNoBook']);
}

console.log('\n=== ۱۰) جدولِ پوشش برای مرور، سه صفر نمی‌گوید ===');
{
  /* ══ گزارشِ واقعیِ صاحبِ برنامه (۲۷ اوت) ══
   * «نمی‌دونم تا کدوم قسمت پوشش داده.» ایمیلِ قسمت ۱۹ نوشته بود
   * «قسمت ۰ — مرورِ همهٔ درس‌ها · قطعه‌ها ۰ تا ۰ از ۰» — چون مرور از هیچ
   * قطعه‌ای ساخته نمی‌شود و جدولِ پوشش برای درسِ عادی نوشته شده بود.
   * جوابش همان‌جا در پرونده بود (recapChapters / recapParts). */
  const meta = { recap: true, recapChapters: 15, recapParts: 18,
                 partSeq: 0, partName: '', fromNo: 0, toNo: 0, totalChunks: 0 };
  const rng = coverRangeText_(meta, meta);
  ok('۱۰.۱ بازهٔ پوشش، شمارِ درس و فصل را می‌گوید',
     rng.indexOf('18') !== -1 && rng.indexOf('15') !== -1, rng);
  ok('۱۰.۲ و سه صفرِ بی‌معنی در آن نیست', rng.indexOf('0 تا 0') === -1, rng);
  ok('۱۰.۳ خطِ یک‌سطری هم همین را می‌گوید',
     coverShortText_(meta).indexOf('مرورِ بزرگ') === 0, coverShortText_(meta));
  /* و درسِ عادی باید دقیقاً همان چیزِ قبلی بماند — این تغییر فقط دربارهٔ مرور
     است و نباید شکلِ گزارشِ روزانهٔ درس‌نامه را جابه‌جا کند. */
  const norm = { partSeq: 3, partName: 'فصلِ سوم', fromNo: 4, toNo: 9, totalChunks: 22 };
  ok('۱۰.۴ درسِ عادی دست‌نخورده',
     coverShortText_(norm) === 'قسمت 3 — قطعهٔ 4 تا 9 از 22', coverShortText_(norm));
}

console.log('\n=== ۱۱) ردیفِ خودِ مرور، درس حساب نمی‌شود ===');
{
  /* ══ چرا این سنجه هست ══
   * مرور هم یک ردیف در تبِ درس‌نامه می‌گذارد. اگر شمارنده آن را هم بشمرد،
   * مجموعه‌ای که ۹ درس داشت و مرور گرفت، ۱۰ نشان می‌دهد — یعنی تخته برای
   * همیشه می‌گوید «یک درس عقب است» و تیکش هر شب دوباره می‌خورد. همان
   * فیلتری که بخشِ ۲۶ برای جزوه دارد. */
  const before = recapPartsMap_(hub)['معرفت‌شناسی'];
  const sp = ensureTab_(hub, CFG.SPECIAL_TAB, SPECIAL_HEADERS);
  const r = new Array(SPECIAL_HEADERS.length).fill('');
  r[0] = 99; r[XC.SERIES - 1] = 'معرفت‌شناسی';
  r[XC.PARTS - 1] = RECAP_ROW_MARK + ' (9 قسمت)';
  sp.getRange(sp.getLastRow() + 1, 1, 1, SPECIAL_HEADERS.length).setValues([r]);
  ok('۱۱.۱ ردیفِ مرور به شمارِ درس‌ها اضافه نمی‌شود',
     recapPartsMap_(hub)['معرفت‌شناسی'] === before,
     before + ' → ' + recapPartsMap_(hub)['معرفت‌شناسی']);
  /* و نشان یک نسخه بیشتر ندارد: همان رشته‌ای که نوشته می‌شود، خوانده می‌شود. */
  ok('۱۱.۲ نشانِ ردیف یک نسخه دارد',
     fs.readFileSync('src/30_Recap.gs', 'utf8')
       .split('مرورِ همهٔ درس‌ها').length - 1 === 1);
}

console.log('\n=== ۱۲) تخته: «تا کجا مرور شده» و تیکِ پیش‌فرض ===');
{
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_Q];
  setSeries('kNew', 'مجموعهٔ تازه', sf.getId());     // بی هیچ قسمتی
  const reg = readSeriesReg_(hub);

  let m = recapBoardMap_(hub, reg);
  ok('۱۲.۱ مجموعهٔ بی‌قسمت واجدِ شرایط نیست',
     m['kNew'] && m['kNew'].made === 0 && m['kNew'].eligible === false);
  ok('۱۲.۲ مجموعهٔ باقسمت هست و هنوز مرور ندارد',
     m['kEp'].eligible === true && !m['kEp'].done && m['kEp'].covered === 0);

  /* «تا کجا» نصفِ دیگرِ خبر است: تا ۶٫۲۹ فقط تاریخ ذخیره می‌شد. */
  recapMarkDone_('kEp', 12, 9, 2);
  addParts('معرفت‌شناسی', 3);                        // سه درسِ تازه پس از مرور
  m = recapBoardMap_(hub, reg);
  ok('۱۲.۳ پوششِ مرور ثبت شده', m['kEp'].covered === 9, String(m['kEp'].covered));
  ok('۱۲.۴ و «سه درسِ تازه پس از آن» حساب می‌شود',
     m['kEp'].behind === 3, String(m['kEp'].behind));

  // ── تیکِ پیش‌فرض: سه حالت، و هر سه باید از هم دیده شوند ──
  const cellDone = recapCell_({ key: 'kEp', recap: m['kEp'] });
  const cellNone = recapCell_({ key: 'kNew', recap: m['kNew'] });
  delete global.__PROPS[PK.RECAP_DONE];
  const mFresh = recapBoardMap_(hub, reg);
  const cellReady = recapCell_({ key: 'kEp', recap: mFresh['kEp'] });

  ok('۱۲.۵ رسیده به کف و مرورنشده → پیش‌فرض تیک‌خورده',
     cellReady.indexOf('checked') !== -1 && cellReady.indexOf('data-def="1"') !== -1);
  /* ولی «یک درس ساخته شده» پیش‌فرضِ تیک نمی‌گیرد: ۲۶۴ مجموعه هست و فشردنِ
     دکمه آن‌وقت ده‌ها مرورِ تک‌درسی سفارش می‌داد. تیکش خاموش است ولی
     **غیرفعال نیست** — تصمیم دستِ آدم می‌ماند. */
  const keepEv = CFG.RECAP_EVERY; CFG.RECAP_EVERY = 99;
  const cellThin = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg)['kEp'] });
  CFG.RECAP_EVERY = keepEv;
  ok('۱۲.۵-ب هنوز نوبتش نیست: تیکِ خاموش ولی زدنی، با دلیل و «کِی»ِ نوشته‌شده',
     cellThin.indexOf('checked') === -1 && cellThin.indexOf('disabled') === -1 &&
     cellThin.indexOf('data-def="0"') !== -1 && cellThin.indexOf('هنوز نوبتِ مرورِ خودکارش') !== -1 &&
     /پس از [۰-۹]+ درسِ دیگر/.test(cellThin), cellThin.replace(/<[^>]+>/g, ' ').slice(0, 220));
  ok('۱۲.۶ مرورشده → تیکِ خاموش، ولی زدنی',
     cellDone.indexOf('checked') === -1 && cellDone.indexOf('disabled') === -1 &&
     cellDone.indexOf('data-def="0"') !== -1);
  ok('۱۲.۷ بی‌قسمت → تیکِ غیرفعال، با دلیلِ نوشته‌شده',
     cellNone.indexOf('disabled') !== -1 &&
     cellNone.indexOf('قسمتی ساخته نشده') !== -1);
  ok('۱۲.۸ و خانهٔ مرورشده می‌گوید تا کجا',
     cellDone.indexOf('تا درسِ') !== -1 && cellDone.indexOf('قسمت ') !== -1, cellDone.slice(0, 90));
}

console.log('\n=== ۱۳) صف: سفارشِ آدم، و چیزی که نباید سفارش بگیرد ===');
{
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_DONE];
  const un = quiet();
  let q = recapQueueSet_(['kEp', 'kNew', 'kEp'], hub);
  un();
  ok('۱۳.۱ مجموعهٔ بی‌قسمت پذیرفته نمی‌شود', q.n === 1 && q.skipped === 1,
     JSON.stringify(q.list.map(x => x.key)));
  ok('۱۳.۲ و تکراری دوبار وارد نمی‌شود', recapQueue_().length === 1);
  /* **جایگزین می‌کند، نه اضافه** — تخته حالِ کاملِ تیک‌ها را می‌فرستد، پس
     برداشتنِ تیک باید واقعاً برداشتن باشد. */
  recapQueueSet_([], hub);
  ok('۱۳.۳ فرستادنِ فهرستِ خالی یعنی صف خالی می‌شود', recapQueue_().length === 0);
  ok('۱۳.۴ صفِ خالی، «empty» می‌گوید نه شکست',
     recapRunNext_().reason === 'empty');
}

console.log('\n=== ۱۴) اجرا از صف: مقدم بر انتخابِ موتور، و بی گرسنگی ===');
{
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.SP_PENDING];
  global.__PROPS[PK.SP_EP_NUM] = '30';
  recapQueueSet_(['kEp'], hub);

  /* درس‌نامه‌ای در جریان = صف دست‌نخورده می‌ماند. اگر اینجا سفارش را
     می‌انداختیم، تیکِ کاربر بی‌صدا گم می‌شد. */
  global.__PROPS[PK.SP_PENDING] = '{}';
  ok('۱۴.۱ وقتی درس‌نامه‌ای در جریان است، صف دست نمی‌خورد',
     recapRunNext_().reason === 'busy' && recapQueue_().length === 1);
  delete global.__PROPS[PK.SP_PENDING];

  global.__STUB = () => ({ code: 200, json: { candidates: [{ content: { parts: [{
    text: JSON.stringify({ title: 'مرور', hook: 'ه.',
      sections: [{ heading: 'ی', narration: 'م'.repeat(900) }], outro: 'پ.' }) }] } }] } });
  const un = quiet();
  const r = recapRunNext_();
  un();
  ok('۱۴.۲ سفارش اجرا شد', r.ok === true && r.series === 'معرفت‌شناسی', JSON.stringify(r));
  ok('۱۴.۳ و از صف برداشته شد', recapQueue_().length === 0);

  /* سفارشی که نشود، صف را برای بقیه نمی‌بندد — همان گرسنگی‌ای که
     recapCandidates_ یک بار داشت. */
  delete global.__PROPS[PK.SP_PENDING];
  delete global.__PROPS[PK.RECAP_Q];
  setSeries('kNoBk', 'بی‌جزوهٔ صف', global.__ROOT_FOLDER.createFolder('۰۲ — بی‌جزوهٔ صف').getId());
  addParts('بی‌جزوهٔ صف', 9);
  recapQueueSet_(['kNoBk'], hub);
  const un2 = quiet();
  let last = null;
  for (let i = 0; i < (CFG.RECAP_TRY_MAX || 3); i++) {
    delete global.__PROPS[PK.SP_PENDING];
    last = recapRunNext_();
  }
  un2();
  ok('۱۴.۴ سفارشِ نشدنی بعد از سقفِ تلاش کنار می‌رود',
     recapQueue_().length === 0 && last && last.dropped === true, JSON.stringify(last));

  /* و کارِ شبانه صف را مقدم می‌داند. اگر برعکس بود، تیکِ دیشبِ صاحبِ برنامه
     یک شب دیگر عقب می‌افتاد و دلیلش را هیچ‌جا نمی‌دید. */
  delete global.__PROPS[PK.SP_PENDING];
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_Q];
  recapQueueSet_(['kEp'], hub);
  const un3 = quiet();
  const n = recapNightly_();
  un3();
  ok('۱۴.۵ کارِ شبانه اول صف را خالی می‌کند',
     n.ok === true && n.series === 'معرفت‌شناسی' && recapQueue_().length === 0,
     JSON.stringify(n));
}

console.log('\n=== ۱۵) دکمهٔ تخته، سرتاسری ===');
{
  delete global.__PROPS[PK.SP_PENDING];
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_Q];
  const un = quiet();
  const r = uiRecapQueue(['kEp']);
  un();
  ok('۱۵.۱ پاسخ قالبِ {ok,message} دارد',
     r && r.ok === true && typeof r.message === 'string', JSON.stringify(r).slice(0, 90));
  ok('۱۵.۲ و می‌گوید کدام مجموعه همین حالا نوشته شد',
     r.message.indexOf('معرفت‌شناسی') !== -1, r.message);
  const un2 = quiet();
  const r0 = uiRecapQueue([]);
  un2();
  ok('۱۵.۳ تیکِ خالی، پیامِ روشن می‌دهد نه سکوت',
     r0.ok === false && r0.message.indexOf('تیک نخورده') !== -1, r0.message);
}

console.log('\n=== ۱۶) صف در سطرِ روزانه دیده می‌شود ===');
{
  /* ۵٫۹۰: «صاحبِ برنامه هیچ‌وقت شیت باز نمی‌کند، پس چیزی نباید فقط در یک
     شیت (یا اینجا: فقط در Properties) زندگی کند.» سفارشی که ثبت شود و در
     گزارشِ روزانه نیاید، از نظرِ او ثبت نشده. */
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_DONE];
  ok('۱۶.۱ بی صف و بی مرور، سطر همان چیزِ همیشگی است',
     recapStatus_().line.indexOf('هنوز برای هیچ') !== -1, recapStatus_().line);
  const un = quiet(); recapQueueSet_(['kEp'], hub); un();
  const st = recapStatus_();
  ok('۱۶.۲ صف در همان سطر می‌آید و می‌گوید بعدی کیست',
     st.queued === 1 && st.line.indexOf('در صف') !== -1 &&
     st.line.indexOf('معرفت‌شناسی') !== -1, st.line);
  delete global.__PROPS[PK.RECAP_Q];
}

console.log('\n=== ۱۷) پوشش اندازه‌گیری می‌شود، ادعا نمی‌شود ===');
{
  /* ══ گزارشِ ناظر، ۲۷ اوت ══
   * «۱۱ بخشِ مرور روی ۱۲ فصل می‌نشیند و دقیقاً همان دو فصلی که ساعاتی پیش
   * از مرور به جزوه اضافه شده بودند در آن نیامده‌اند. با این‌همه، فیلدِ
   * ثبت‌شده می‌گوید هر ۱۵ فصل پوشش دارد.»
   * درست بود: `nCh` شمارِ فصل‌های *در دست* بود، نه فصل‌های *گفته‌شده*. */
  const bk = { chapters: [
    { id: 'c1', title: 'تعریفِ معرفت', sections: [{ id: 's1', title: 'باور صادق' }] },
    { id: 'c2', title: 'علمِ حضوری و حصولی', sections: [{ id: 's2', title: 'تمایز' }] },
    { id: 'c3', title: 'پلورالیسمِ دینی', sections: [{ id: 's3', title: 'تعددِ قرائت‌ها' }] }
  ] };
  const epFull = { hook: 'ببین، معرفت یعنی باور صادق.', outro: 'تمام.', sections: [
    { heading: 'یک', narration: 'دربارهٔ تعریفِ معرفت حرف زدیم و باور صادق را دیدیم.' },
    { heading: 'دو', narration: 'حالا علمِ حضوری در برابرِ حصولی، با مثالِ درد.' },
    { heading: 'سه', narration: 'و پلورالیسمِ دینی و تعددِ قرائت‌ها.' }] };
  let c = recapCoverage_(epFull, bk);
  ok('۱۷.۱ متنی که هر سه فصل را می‌گوید، ۳ از ۳', c.n === 3 && c.total === 3 && !c.missed.length,
     JSON.stringify(c));

  /* و همان متن، بی دو بخشِ آخر — دقیقاً شکلِ قسمت ۱۹. */
  const epGap = { hook: epFull.hook, outro: 'تمام.', sections: epFull.sections.slice(0, 2) };
  c = recapCoverage_(epGap, bk);
  ok('۱۷.۲ فصلی که هیچ ردی ندارد، پوشش‌داده شمرده نمی‌شود',
     c.n === 2 && c.total === 3 && c.missed.length === 1, JSON.stringify(c));
  ok('۱۷.۳ و اسمش گفته می‌شود، نه فقط شمارش',
     c.missed[0].indexOf('پلورالیسم') !== -1, c.missed[0]);

  /* ══ و عمداً محافظه‌کار ══
     فصلی که فقط *یکی* از واژه‌های شاخصش آمده، «آمده» شمرده می‌شود. هشداری
     که برای فصلِ بازگوشدهٔ به‌زبانِ‌دیگر بلند شود، همان هشداری است که
     خوانده نمی‌شود. */
  const epThin = { hook: '', outro: '', sections: [
    { heading: '', narration: 'یک جمله دربارهٔ قرائت‌ها.' }] };
  c = recapCoverage_(epThin, { chapters: [bk.chapters[2]] });
  ok('۱۷.۴ یک واژهٔ شاخص هم کافی است (سنجه محافظه‌کار است)',
     c.n === 1 && !c.missed.length, JSON.stringify(c));

  /* فصلِ بی‌عنوان قابلِ داوری نیست — «نمی‌دانم» را «نشده» گزارش نمی‌کنیم. */
  c = recapCoverage_({ sections: [] }, { chapters: [{ title: '', sections: [] }] });
  ok('۱۷.۵ فصلِ بی‌واژهٔ شاخص، «نیامده» اعلام نمی‌شود', c.n === 1 && !c.missed.length);
  ok('۱۷.۶ جزوهٔ خالی هم خطا نمی‌دهد', recapCoverage_({}, {}).total === 0);
  ok('۱۷.۷ و اعراب مانعِ تطبیق نیست',
     recapCoverage_({ sections: [{ narration: 'پُلورالیسمِ دینی' }] },
                    { chapters: [bk.chapters[2]] }).n === 1);

  /* سیاههٔ فصل‌ها واقعاً به پرامپت می‌رود — «همه» یک صفت است، سیاهه یک سنجه. */
  const pr = recapPrompt_(bk, 'م', 5000);
  ok('۱۷.۸ عنوانِ هر سه فصل در پرامپت هست',
     bk.chapters.every(x => pr.indexOf(x.title) !== -1));
}

console.log('\n=== ۱۸) عددِ ثبت‌شده و ستونِ تخته هم همان اندازه‌گیری است ===');
{
  delete global.__PROPS[PK.RECAP_DONE];
  recapMarkDone_('kEp', 21, 18, 12, 15, ['پلورالیسمِ دینی', 'تعددِ قرائت‌ها']);
  const d = recapDone_()['kEp'];
  ok('۱۸.۱ هر دو عدد ثبت می‌شوند', d.ch === 12 && d.chAll === 15, JSON.stringify(d));
  const reg = readSeriesReg_(hub);
  const m = recapBoardMap_(hub, reg)['kEp'];
  ok('۱۸.۲ نقشهٔ تخته فاصله را می‌شناسد', m.chOk === 12 && m.chAll === 15 && m.chGap === 3);
  const cell = recapCell_({ key: 'kEp', recap: m });
  /* ══ و بی واژهٔ «جزوه» (۶٫۴۰) ══
   * صاحبِ برنامه: «چه ربطی به جزوه داشت؟ مرور برای تولیدِ پادکسته.» جزوه
   * فقط انبارِ متنِ درس‌های گذشته است؛ اسمِ انبار به کارِ کسی که یک قسمتِ
   * پادکست می‌خواهد نمی‌آید و فقط یک مفهومِ تازه برای فهمیدن اضافه می‌کند. */
  ok('۱۸.۳ خانه «۱۲ مبحث از ۱۵» می‌گوید، نه «۱۵ مبحث»',
     cell.indexOf('مبحث از') !== -1 && cell.indexOf('ردی در متنِ مرور ندارد') !== -1,
     cell.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 120));
  ok('۱۸.۳-ب و واژهٔ «جزوه»/«فصل» در آن خانه نیست',
     cell.indexOf('جزوه') === -1 && cell.indexOf('فصل') === -1);
  ok('۱۸.۴ و نامِ مبحثِ نیامده را هم می‌آورد', cell.indexOf('پلورالیسم') !== -1);
  /* و همان در ایمیل و تلگرام. */
  const meta = { recap: true, recapChapters: 12, recapChaptersAll: 15, recapParts: 18 };
  ok('۱۸.۵ جدولِ پوشش هم ادعای کامل نمی‌کند',
     coverRangeText_(meta, meta).indexOf('12 مبحث از 15') !== -1 &&
     coverRangeText_(meta, meta).indexOf('نیامده') !== -1, coverRangeText_(meta, meta));
  /* و دامنه در همان سطری که کاربر در ایمیل و تلگرام می‌بیند می‌آید — چون
     همان‌جاست که می‌پرسد «این مرور روی چه چیزی بود؟» */
  const metaP = { recap: true, recapChapters: 2, recapChaptersAll: 2, recapParts: 18,
                  recapMode: 'pick', recapScope: 'فقط درس‌های ۱، ۴' };
  ok('۱۸.۵-ب و دامنه را هم می‌گوید وقتی کلِ مجموعه نبوده',
     coverRangeText_(metaP, metaP).indexOf('دامنه: فقط درس‌های ۱، ۴') !== -1,
     coverRangeText_(metaP, metaP));
  ok('۱۸.۵-پ ولی برای مرورِ کامل، دامنه‌ای نمی‌چسباند',
     coverRangeText_(meta, meta).indexOf('دامنه') === -1);
  /* پروندهٔ قدیمی که chAll ندارد، نباید «۳ فصل نیامده» بسازد. */
  delete global.__PROPS[PK.RECAP_DONE];
  recapMarkDone_('kEp', 21, 18, 15);
  const m2 = recapBoardMap_(hub, reg)['kEp'];
  ok('۱۸.۶ پروندهٔ پیش از ۶٫۳۳ فاصلهٔ ساختگی نمی‌سازد', m2.chGap === 0 && m2.chAll === 15);
  delete global.__PROPS[PK.RECAP_DONE];
}

console.log('\n=== ۱۹) عکسِ محتوای درس‌نامه بی‌شرطِ خراب ===');
{
  /* ══ خطری که ۶٫۳۰ خودش ساخت، و اصلاحی که خودش باگِ تازه شد (۷٫۰۵) ══
   * مرور از قطعهٔ خام نوشته نمی‌شود، پس اگر به auditSnap_ می‌رسید اِسنادش
   * صفر درصد می‌شد و شمارندهٔ مشترکِ `audit-attrib-low` را بی‌جهت بالا
   * می‌برد. جوابِ ۶٫۳۰ یک `if (meta && meta.recap)` در همین‌جا بود — ولی
   * `produceSpecialEpisode` هرگز `meta` تعریف نمی‌کند؛ مرور از تابعِ کاملاً
   * جداگانهٔ `runRecapEpisode` (بخشِ ۳۰) نوشته می‌شود که مستقیم
   * `writeSpecialJson_` را صدا می‌زند و هرگز به این تابع نمی‌رسد. یعنی آن
   * شرط برای قسمتِ عادی هم `ReferenceError: meta is not defined` می‌داد،
   * try/catchِ زیرش می‌بلعیدش، و auditSnap_ برای *هیچ* قسمتِ درس‌نامه‌ای
   * اجرا نمی‌شد — نه فقط برای مرورها. شاهد: آخرین `_AUDIT-special-*.json`
   * در درایو مالِ قسمتِ ۱۸ بود در حالی که تولید تا ۴۰ رفته بود.
   * پس این تست دیگر دنبالِ آن شرط نمی‌گردد؛ دنبالِ نبودنش می‌گردد. */
  const src = fs.readFileSync('src/14_Special.gs', 'utf8');
  const i = src.indexOf('auditSnap_(ENRICH_SHOW_SPECIAL');
  ok('۱۹.۱ فراخوانِ عکسِ محتوا در produceSpecialEpisode هست', i > 0);
  ok('۱۹.۲ و دیگر پشتِ ارجاعی به «meta» (که در این تابع تعریف نمی‌شود) نیست',
     src.lastIndexOf('meta && meta.recap', i === -1 ? 0 : i) === -1);
  ok('۱۹.۳ علتِ نبودنِ شرط در کامنت مستند است، نه در سکوت',
     src.indexOf('produceSpecialEpisode`) نمی‌رسد') !== -1 ||
     src.indexOf('هرگز `meta` تعریف نمی‌کند') !== -1 ||
     src.indexOf('در این تابع اصلاً تعریف نشده') !== -1);
}

console.log('\n=== ۲۰) دامنهٔ مرور: سه انتخاب، نه یک رفتارِ ثابت ===');
{
  /* ══ گزارشِ صاحبِ برنامه، ۲۸ اوت ══
   * «دیشب یه بار مرور انجام شد روی چند درس. یکی دو تا درسم بعدش اضافه شد.
   *  الان می‌خوام مرور بزنم و می‌خوام خودم انتخاب کنم رو کدوم درس‌ها باشه:
   *  یا همهٔ درس‌ها دوباره از ابتدا، یا صرفاً درس‌های انتخاب‌شده، یا صرفاً
   *  درس‌های بعد از آخرین مرور. ولی این نمی‌فهمم چی می‌گه، خیلی گیج‌کننده‌ست.»
   *
   * سه خواسته بود و ابزار یکی: تیک فقط می‌گفت «بساز» و همیشه کلِ جزوه را
   * می‌گرفت. `addedIn` از اولِ بخشِ ۲۶ روی هر فصل و هر بخش هست، پس دامنه
   * یک صافی است — نه سازوکارِ تازه، فقط اجازهٔ گفتنِ چیزی که داده‌اش بود. */
  const B = { seriesKey: 'kEp', seriesName: 'معرفت‌شناسی', refs: [], episodes: [], chapters: [
    { id: 'c1', title: 'مبانی', addedIn: '1', sections: [
      { id: 's1', title: 'تعریفِ معرفت', body: 'الف. '.repeat(30), addedIn: '1' },
      { id: 's2', title: 'باور و صدق', body: 'ب. '.repeat(30), addedIn: '4' }] },
    { id: 'c2', title: 'انواعِ علم', addedIn: '7', sections: [
      { id: 's3', title: 'حضوری و حصولی', body: 'ج. '.repeat(30), addedIn: '7' }] },
    { id: 'c3', title: 'پلورالیسم', addedIn: '11', sections: [
      { id: 's4', title: 'کثرت‌گرایی', body: 'د. '.repeat(30), addedIn: '11' }] }
  ] };

  ok('۲۰.۱ «۳، ۵، ۷-۹» به شماره‌ها باز می‌شود',
     recapParseEps_('۳، ۵، ۷-۹').join(',') === '3,5,7,8,9', recapParseEps_('۳، ۵، ۷-۹').join(','));
  ok('۲۰.۲ تکراری و بی‌ترتیب هم درست می‌شود',
     recapParseEps_('12, 4, 12').join(',') === '4,12');
  ok('۲۰.۳ «تا» هم مثلِ خط‌تیره فهمیده می‌شود',
     recapParseEps_('۲ تا ۴').join(',') === '2,3,4');

  const all = recapScopeBook_(B, 'all', {});
  ok('۲۰.۴ «همه» کتاب را دست نمی‌زند و «تا کجا» را می‌داند',
     all.n === 3 && all.book === B && all.upto === 11, JSON.stringify({n: all.n, u: all.upto}));

  const since = recapScopeBook_(B, 'since', { after: 7 });
  ok('۲۰.۵ «پس از درسِ ۷» فقط فصلِ تازه را می‌آورد',
     since.n === 1 && since.book.chapters[0].id === 'c3',
     JSON.stringify(since.book.chapters.map(c => c.id)));
  ok('۲۰.۶ و برچسبش می‌گوید از کجا',
     since.label.indexOf('پس از درسِ') !== -1, since.label);
  ok('۲۰.۷ «پس از» بی مرورِ قبلی، همان «همه» است',
     recapScopeBook_(B, 'since', { after: 0 }).n === 3);

  const pick = recapScopeBook_(B, 'pick', { eps: [1, 11] });
  ok('۲۰.۸ «انتخابی» دقیقاً همان درس‌ها را می‌آورد',
     pick.n === 2 && pick.book.chapters[0].id === 'c1' && pick.book.chapters[1].id === 'c3',
     JSON.stringify(pick.book.chapters.map(c => c.id)));
  /* صافی روی **بخش** است نه فقط فصل: فصلِ «مبانی» دو بخش دارد که یکی از
     درسِ ۱ آمده و یکی از درسِ ۴. اگر صافی فصلی بود، انتخابِ درسِ ۱ متنِ
     درسِ ۴ را هم با خودش می‌آورد — یعنی «فقط این درس» دروغ می‌شد. */
  ok('۲۰.۹ و بخش‌به‌بخش می‌بُرد، نه فصل‌به‌فصل',
     pick.book.chapters[0].sections.length === 1 &&
     pick.book.chapters[0].sections[0].id === 's1');
  ok('۲۰.۱۰ انتخابِ خالی یعنی دامنهٔ خالی، نه «همه»',
     recapScopeBook_(B, 'pick', { eps: [] }).n === 0);
  ok('۲۰.۱۱ شماره‌ای که درس ندارد، مرورِ خالی می‌سازد نه مرورِ کامل',
     recapScopeBook_(B, 'pick', { eps: [99] }).n === 0);

  /* ══ کتابِ اصلی هرگز خراب نمی‌شود ══
   * جزوه حافظهٔ مجموعه است. اگر بریدن روی خودِ شیء انجام می‌شد، یک مرورِ
   * «فقط درسِ ۱» می‌توانست فصل‌های دیگر را از جزوه پاک کند — و جزوه
   * append-only است دقیقاً برای اینکه چنین چیزی نشود. */
  ok('۲۰.۱۲ کتابِ اصلی دست‌نخورده می‌مانَد',
     B.chapters.length === 3 && B.chapters[0].sections.length === 2);

  ok('۲۰.۱۳ شماره‌های ناموجود کنار گذاشته می‌شوند',
     recapEpsClean_([3, 4, 5], [3, 5]).join(',') === '3,5');
  ok('۲۰.۱۴ ولی وقتی فهرستِ موجود نداریم، چیزی حذف نمی‌شود',
     recapEpsClean_([3, 4, 5], []).join(',') === '3,4,5');

  /* ══ دامنه باید در خودِ پرامپت گفته شود ══
   * مدلی که چهار فصل می‌بیند ولی به او گفته‌ایم «همهٔ چیزهایی که تا حالا
   * گفتیم»، در قلاب ادعای مرورِ کامل می‌کند. ادعا و اندازه باید یکی باشند —
   * همان قاعدهٔ ۶٫۳۳ برای پوششِ فصل‌ها. */
  const pAll = recapPrompt_(B, 'معرفت‌شناسی', 9000, all);
  const pPick = recapPrompt_(pick.book, 'معرفت‌شناسی', 9000, pick);
  ok('۲۰.۱۵ پرامپتِ «همه» همان جملهٔ همیشگی را دارد',
     pAll.indexOf('یه مرورِ بزرگ از همهٔ چیزهایی') !== -1 &&
     pAll.indexOf('فقط بخشی از مجموعه') === -1);
  ok('۲۰.۱۶ پرامپتِ دامنه‌دار، دامنه را می‌گوید',
     pPick.indexOf('فقط بخشی از مجموعه') !== -1 &&
     pPick.indexOf(pick.label) !== -1);
  /* دستورِ قلاب هم عوض می‌شود، نه فقط یک هشدارِ اضافه: اگر جملهٔ «یه مرورِ
     بزرگ از همهٔ چیزهایی که تا حالا گفتیم» سرِ جایش بماند، پرامپت هم‌زمان
     دو چیزِ متضاد می‌خواهد و مدل معمولاً صریح‌ترین را برمی‌دارد. */
  ok('۲۰.۱۷ و ادعای «همه» را از دهانِ مدل برمی‌دارد',
     pPick.indexOf('یه مرورِ بزرگ از همهٔ چیزهایی') === -1 &&
     pPick.indexOf('**نگو** «همهٔ چیزهایی که تا حالا گفتیم»') !== -1);
  ok('۲۰.۱۸ سیاههٔ فصل‌ها هم فقط فصل‌های دامنه است',
     pPick.indexOf('پلورالیسم') !== -1 && pPick.indexOf('انواعِ علم') === -1);
}

console.log('\n=== ۲۱) دامنه از تخته تا پرونده، بی جاافتادگی ===');
{
  /* شماره‌های درس از همان یک خواندنِ تب می‌آیند — جعبهٔ انتخاب بی آن‌ها
     نمی‌داند چه چیزی اصلاً وجود دارد، و آدم شماره‌ای می‌نویسد که هیچ درسی
     ندارد و مرورِ خالی می‌گیرد بی آنکه بفهمد چرا. */
  const eps = recapEpsMap_(hub)['معرفت‌شناسی'] || [];
  const nums = eps.map(x => x.n);
  ok('۲۱.۱ شماره و عنوانِ هر درس خوانده می‌شود، نه فقط شمارش',
     eps.length > 0 && nums.indexOf(1) !== -1 && nums.indexOf(99) === -1 &&
     typeof eps[0].title === 'string' && eps[0].title !== '',
     JSON.stringify(eps.slice(0, 4)));
  ok('۲۱.۲ و شمارش دقیقاً از همان می‌آید',
     recapPartsMap_(hub)['معرفت‌شناسی'] === eps.length);
  /* یک درس، یک تیک: ردیفِ تکراری دو تیکِ هم‌شماره می‌ساخت و آدم نمی‌فهمید
     کدام‌یک را زده. */
  ok('۲۱.۲-ب شماره‌ها بی‌تکرار و مرتب‌اند',
     nums.slice().sort((a, b) => a - b).join(',') === nums.join(',') &&
     new Set(nums).size === nums.length, JSON.stringify(nums));

  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.SP_PENDING];
  const un0 = quiet();
  let q = recapQueueSet_(['kEp'], hub, { kEp: { mode: 'pick', eps: [1, 4] } });
  un0();
  ok('۲۱.۳ دامنه روی خودِ سفارش می‌نشیند',
     q.list[0].mode === 'pick' && q.list[0].eps.join(',') === '1,4',
     JSON.stringify(q.list[0]));
  /* سفارشِ «انتخابی» بدونِ شماره، سفارشِ هیچ است. ساختنش یعنی یک قسمتِ
     خالی در پلی‌لیست — و آن، برخلافِ یک قسمتِ دیرشده، برنمی‌گردد. */
  const un1 = quiet();
  q = recapQueueSet_(['kEp'], hub, { kEp: { mode: 'pick', eps: [] } });
  un1();
  ok('۲۱.۴ «انتخابی» بی شماره، سفارش نمی‌شود', q.n === 0 && q.skipped === 1);

  // ── سرتاسری: تیک → صف → قسمت → پرونده ──
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.SP_PENDING];
  global.__PROPS[PK.SP_EP_NUM] = '40';
  const bk = { seriesKey: 'kEp', seriesName: 'معرفت‌شناسی', refs: [], episodes: [], chapters: [
    { id: 'c1', title: 'مبانی', addedIn: '1', sections: [
      { id: 's1', title: 'تعریفِ معرفت', body: 'الف. '.repeat(30), addedIn: '1' }] },
    { id: 'c2', title: 'پلورالیسم', addedIn: '9', sections: [
      { id: 's2', title: 'کثرت‌گرایی', body: 'ب. '.repeat(30), addedIn: '9' }] }
  ] };
  /* همان پرونده را عوض می‌کنیم، نه یک پروندهٔ دومِ هم‌نام: `handoutRead_`
     با getFilesByName می‌خواند و آن قول نمی‌دهد کدام‌یک را برگرداند — دقیقاً
     همان `dups`ی که outLayoutCheck_ در ریشهٔ OUTPUT گزارش می‌کند. */
  const itB = sf.getFilesByName(handoutJsonName_());
  if (itB.hasNext()) itB.next().setContent(JSON.stringify(bk));
  else sf.createFile(Utilities.newBlob(JSON.stringify(bk), 'application/json', handoutJsonName_()));
  global.__STUB = () => ({ code: 200, json: { candidates: [{ content: { parts: [{
    text: JSON.stringify({ title: 'مرورِ مبانی', hook: 'ه.',
      sections: [{ heading: 'تعریفِ معرفت', narration: 'تعریفِ معرفت. '.repeat(60) }],
      outro: 'پ.' }) }] } }] } });
  const un2 = quiet();
  const r = uiRecapQueue(['kEp'], { kEp: { mode: 'pick', eps: '۱' } });
  un2();
  ok('۲۱.۵ دکمه با دامنه کار می‌کند و دامنه را می‌گوید',
     r.ok === true && r.message.indexOf('دامنه') !== -1, r.message);

  const done = recapDone_()['kEp'];
  ok('۲۱.۶ پروندهٔ «تا کجا» دامنه را هم نگه می‌دارد',
     done && done.mode === 'pick' && (done.eps || []).join(',') === '1' && done.upto === 1,
     JSON.stringify(done));

  /* و تخته دیگر «تا درسِ ۱۹» نمی‌گوید وقتی فقط درسِ ۱ مرور شده. */
  const reg2 = readSeriesReg_(hub);
  const cell = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg2)['kEp'] });
  ok('۲۱.۷ خانهٔ تخته «درس‌های انتخابی» را می‌گوید، نه «تا درسِ N»',
     cell.indexOf('درس‌های انتخابی') !== -1 && cell.indexOf('تا درسِ') === -1,
     cell.replace(/<[^>]*>/g, ' ').slice(0, 120));
}

console.log('\n=== ۲۲) خانهٔ تخته: سه گزینه، و «نمی‌دانم» که صفر گزارش نمی‌شود ===');
{
  const reg = readSeriesReg_(hub);
  delete global.__PROPS[PK.RECAP_DONE];
  const fresh = recapBoardMap_(hub, reg)['kEp'];
  const cellFresh = recapCell_({ key: 'kEp', recap: fresh });
  ok('۲۲.۱ مجموعهٔ مرورنشده دو گزینه دارد، نه سه',
     cellFresh.indexOf('value="all"') !== -1 &&
     cellFresh.indexOf('value="pick"') !== -1 &&
     cellFresh.indexOf('value="since"') === -1);
  /* ══ تیک، نه تایپ (۶٫۴۰) ══
   * صاحبِ برنامه: «چرا تایپ کنم؟ مگه نمی‌شه درس‌ها رو بتونم تیک بزنم؟»
   * شمارهٔ درس چیزی نیست که کسی از حفظ بداند، و فهرستش همین حالا در دستِ
   * کد است — خواستنش از آدم یعنی ابزار کارِ خودش را به او سپرده. */
  ok('۲۲.۲ درس‌ها تیک‌خورند، نه جعبهٔ متن',
     cellFresh.indexOf('class="rcEp"') !== -1 &&
     cellFresh.indexOf('class="rcEps"') === -1 &&
     cellFresh.indexOf('type="text"') === -1);
  ok('۲۲.۲-ب و هر تیک شماره و عنوانِ همان درس را دارد',
     cellFresh.indexOf('درسِ ۱ — درسِ 1') !== -1 ||
     /درسِ ۱ — /.test(cellFresh.replace(/<[^>]*>/g, '')),
     cellFresh.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 160));
  ok('۲۲.۲-پ و دکمهٔ «همه»/«هیچ» دارد — بیست تیک زدن هم یک تایپِ دیگر است',
     cellFresh.indexOf('rcEpsAll(this,1)') !== -1 &&
     cellFresh.indexOf('rcEpsAll(this,0)') !== -1);
  ok('۲۲.۳ فهرستِ درس‌ها پیش‌فرض پنهان است',
     cellFresh.indexOf('rcEpsBox') !== -1 && cellFresh.indexOf('display:none') !== -1);

  recapMarkDone_('kEp', 50, 9, 2, 3, [], { mode: 'all', eps: [], upto: 9 });
  const cellDone = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg)['kEp'] });
  ok('۲۲.۴ مجموعهٔ مرورشده گزینهٔ «پس از مرورِ قبلی» هم می‌گیرد',
     cellDone.indexOf('value="since"') !== -1 &&
     cellDone.indexOf('بعد از درسِ') !== -1, cellDone.replace(/<[^>]*>/g, ' ').slice(0, 160));

  /* ══ پرونده‌های کهنه: «نامعلوم» جوابِ آخر نبود (۶٫۴۱) ══
   * ۶٫۳۹ فهمید که «تا درسِ ۰ · ۱۹ درسِ تازه پس از آن» عددِ ساختگی است و
   * «نامعلوم» گذاشت. صاحبِ برنامه پرسید: «چرا نوشته نامعلوم؟ مگه جایی ثبت
   * نشده؟» — و حق داشت: **ثبت شده بود، فقط نه در آن فیلد.** شمارهٔ قسمتِ
   * خودِ مرور هست، و شماره‌ها سراسری و صعودی‌اند؛ مروری که پیش از ۶٫۳۹
   * ساخته شده دامنه نداشته، پس به‌اجبار کلِ آن‌چه آن روز بود را گفته.
   *
   * و بهای آن «نامعلوم» پنهان بود: گزینهٔ «فقط درس‌های پس از مرورِ قبلی»
   * برای تنها مجموعه‌ای که مرور داشت نمایش داده نمی‌شد — یعنی همان دامنه‌ای
   * که او از اول خواسته بود، دست‌نیافتنی مانده بود. */
  const nums = (recapEpsMap_(hub)['معرفت‌شناسی'] || []).map(x => x.n);
  const top = nums.filter(n => n < 19).sort((a, b) => b - a)[0];
  global.__PROPS[PK.RECAP_DONE] = JSON.stringify({ kEp: { at: '۱۴۰۴/۰۶/۰۵', ep: 19 } });
  const mOld = recapBoardMap_(hub, reg)['kEp'];
  ok('۲۲.۵ مرزِ پروندهٔ کهنه از شمارهٔ قسمتش درمی‌آید',
     mOld.unknown === false && mOld.upto === top && mOld.uptoFrom === 'برآورد',
     JSON.stringify({ u: mOld.upto, from: mOld.uptoFrom, top: top }));
  const cellOld = recapCell_({ key: 'kEp', recap: mOld });
  ok('۲۲.۶ و خانه می‌گوید برآورد است، نه اینکه ثبت شده بوده',
     cellOld.indexOf('تا درسِ ' + faNum_(top)) !== -1 &&
     cellOld.indexOf('از شمارهٔ قسمتش حساب شد') !== -1 &&
     cellOld.indexOf('تا درسِ ۰') === -1,
     cellOld.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 120));
  ok('۲۲.۷ و حالا گزینهٔ «پس از مرورِ قبلی» در دسترس است',
     cellOld.indexOf('value="since"') !== -1 &&
     cellOld.indexOf('بعد از درسِ ' + faNum_(top)) !== -1);

  /* ولی برآورد در برابرِ عددِ ثبت‌شده می‌بازد. اگر پرونده گفته آن مرور ۹ درس
     را پوشش داده و برآورد ۱۱ درس زیرِ مرز می‌شمرد، استنتاج غلط است و باید
     کنار برود — نه اینکه عددِ ضبط‌شده را نقض کند. */
  global.__PROPS[PK.RECAP_DONE] = JSON.stringify({
    kEp: { at: '۱۴۰۴/۰۶/۰۵', ep: 19, parts: 2 } });
  const mConf = recapBoardMap_(hub, reg)['kEp'];
  ok('۲۲.۸ برآوردی که با عددِ ثبت‌شده نخواند، پذیرفته نمی‌شود',
     mConf.upto === 0 && mConf.covered === 2 && mConf.uptoFrom === '',
     JSON.stringify({ u: mConf.upto, c: mConf.covered, f: mConf.uptoFrom }));

  /* و پس از یک مرورِ «انتخابی»، «پس از مرورِ قبلی» نمی‌آید: اگر درس‌های ۳ و
     ۹ مرور شده باشند، «پس از ۹» درس‌های ۴ تا ۸ را بی‌صدا می‌اندازد. */
  global.__PROPS[PK.RECAP_DONE] = JSON.stringify({
    kEp: { at: '۱۴۰۴/۰۶/۰۵', ep: 19, mode: 'pick', eps: [3, 9], upto: 9, parts: 9 } });
  const cellPick = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg)['kEp'] });
  ok('۲۲.۹ پس از مرورِ انتخابی، «پس از مرورِ قبلی» پیشنهاد نمی‌شود',
     cellPick.indexOf('value="since"') === -1 &&
     cellPick.indexOf('درس‌های انتخابی') !== -1);
  delete global.__PROPS[PK.RECAP_DONE];
}

console.log('\n=== ۲۳) خودِ دکمه واقعاً تیک‌ها را جمع می‌کند ===');
{
  /* ══ چرا این سنجه هست ══
   * «دکمه‌ای که بی‌صدا کاری نمی‌کند، بدترین شکلِ خرابی در این پنجره است»
   * (۵٫۶۱). `run_wiring_test.js` ۵٫۲ فقط ثابت می‌کند تابعِ سمتِ سرور وجود
   * دارد؛ درباره‌ی جاوااسکریپتِ خودِ پنجره چیزی نمی‌گوید. یک غلطِ املایی در
   * `rcEpsPicked` هیچ خطایی نمی‌دهد و هیچ آزمونی را نمی‌شکند — فقط دامنه
   * خالی می‌رود و مرور روی کلِ مجموعه ساخته می‌شود. پس اسکریپتِ واقعیِ
   * رندرشده اجرا می‌شود، نه بازنویسی‌اش. */
  const html = seriesBoardHtml_(seriesBoardData_());
  const blocks = (html.match(/<script>([\s\S]*?)<\/script>/g) || [])
    .map(b => b.replace(/^<script>/, '').replace(/<\/script>$/, ''));
  ok('۲۳.۱ تختهٔ واقعی اسکریپت دارد', blocks.length > 0);

  // ── یک DOM کوچک، فقط همان چیزهایی که این توابع لمس می‌کنند ──
  const mk = (tag, cls, key, extra) =>
    Object.assign({ tagName: tag, className: cls, dataset: { key: key },
                    checked: false, value: '', style: {} }, extra || {});
  const nodes = [
    mk('INPUT', 'rcChk', 'kEp', { checked: true, dataset: { key: 'kEp', def: '1' } }),
    mk('SELECT', 'rcMode', 'kEp', { value: 'pick' }),
    mk('DIV', 'rcEpsBox', 'kEp'),
    mk('INPUT', 'rcEp', 'kEp', { value: '3' }),
    mk('INPUT', 'rcEp', 'kEp', { value: '7' }),
    mk('INPUT', 'rcEp', 'kEp', { value: '9' }),
    mk('INPUT', 'rcEp', 'kOther', { value: '2' })
  ];
  /* گزینشگری که نمی‌شناسیم، آرایهٔ خالی می‌دهد — نه استثنا. توابعِ دیگرِ
     همان اسکریپت (مثلاً `busy`) هم روی همین DOM اجرا می‌شوند و شکستنِ آن‌ها
     چیزی دربارهٔ مرور ثابت نمی‌کند. */
  const pick = (sel) => {
    const m = String(sel).match(/^(\w+)\.(\w+)$/);
    if (!m) return [];
    return nodes.filter(n => n.tagName === m[1].toUpperCase() && n.className === m[2]);
  };
  let sent = null;
  const msgEl = { textContent: '' };
  const said = () => String(msgEl.textContent || '');
  const spare = Object.create(null);
  const doc = { querySelectorAll: pick,
                getElementById: (id) => (id === 'rcMsg' ? msgEl
                  : (spare[id] || (spare[id] = { textContent: '', innerHTML: '',
                                                 style: {}, disabled: false }))) };
  const goog = { script: { run: {
    withSuccessHandler() { return this; }, withFailureHandler() { return this; },
    uiRecapQueue(k, sc) { sent = { keys: k, scopes: sc }; } } } };
  const api = new Function('document', 'google', 'busy', 'say', 'done', 'fail',
    blocks[blocks.length - 1] +
    ';return {rcScopes:rcScopes,rcEpsAll:rcEpsAll,rcEpsPicked:rcEpsPicked,' +
    'rcModeChange:rcModeChange,recapRun:recapRun,rcSay:rcSay};'
  )(doc, goog, () => {}, () => {}, () => {}, () => {});
  global.window = global.window || { scrollTo: () => {} };

  nodes[3].checked = true; nodes[5].checked = true;   // درسِ ۳ و ۹
  ok('۲۳.۲ تیکِ درس‌ها واقعاً جمع می‌شود',
     api.rcEpsPicked('kEp').join(',') === '3,9', JSON.stringify(api.rcEpsPicked('kEp')));
  ok('۲۳.۳ و تیکِ مجموعهٔ دیگر با آن قاتی نمی‌شود',
     api.rcEpsPicked('kOther').length === 0);

  api.rcEpsAll({ dataset: { key: 'kEp' } }, 1);
  ok('۲۳.۴ دکمهٔ «همه» همهٔ درس‌های همان مجموعه را می‌زند',
     api.rcEpsPicked('kEp').join(',') === '3,7,9' && !nodes[6].checked);
  api.rcEpsAll({ dataset: { key: 'kEp' } }, 0);
  ok('۲۳.۵ و «هیچ» برشان می‌دارد', api.rcEpsPicked('kEp').length === 0);

  /* «انتخابی» بی هیچ تیکی نباید بی‌صدا به «همه» تبدیل شود — باید همان‌جا
     بگوید چه چیزی کم است، وگرنه آدم دکمه را می‌زند و مرورِ کلِ مجموعه
     می‌گیرد بی آنکه بفهمد چرا. */
  api.recapRun({});
  ok('۲۳.۶ «انتخابی» بی تیک، نمی‌رود و علتش را می‌گوید',
     sent === null && said().indexOf('تیک بخورد') !== -1, said());

  nodes[4].checked = true;                              // درسِ ۷
  api.recapRun({});
  ok('۲۳.۷ و با تیک، دامنه واقعاً به سرور می‌رسد',
     sent && sent.keys.join(',') === 'kEp' &&
     sent.scopes.kEp.mode === 'pick' && sent.scopes.kEp.eps.join(',') === '7',
     JSON.stringify(sent));

  // و فهرست فقط در حالتِ «انتخابی» باز می‌شود.
  nodes[1].value = 'all'; api.rcModeChange(nodes[1]);
  const hidden = nodes[2].style.display === 'none';
  nodes[1].value = 'pick'; api.rcModeChange(nodes[1]);
  ok('۲۳.۸ فهرستِ درس‌ها فقط در حالتِ «انتخابی» باز می‌شود',
     hidden && nodes[2].style.display === '');
}

console.log('\n=== ۲۴) «اگر هیچ نکنم چه می‌شود؟» — جواب روی همان ردیف ===');
{
  /* ══ گزارشِ صاحبِ برنامه ══
   * «خب الان رو چی بزنم؟ خودکار ساخته می‌شه یا اگر بخوام جلوتر انجام بشه
   *  مثلاً الان چی کار کنم؟ … آیا همین‌جوری می‌افته رو دورِ انجامِ خودکار تا
   *  زمانی که تیکش بردارم؟»
   *
   * جعبهٔ بالای تخته سازوکارِ صف را توضیح می‌داد، ولی جوابِ سؤالی که آدم
   * جلوی یک ردیفِ مشخص دارد آنجا نبود. و جواب برای دو حالت **متضاد** است:
   * مجموعه‌ای که هنوز مرور نگرفته خودش شبانه نوبت می‌گیرد، ولی مجموعه‌ای که
   * یک بار گرفته هرگز دوباره خودکار نمی‌گیرد — `recapCandidates_` با
   * `done[key]` ردش می‌کند. بدونِ این جمله، آدم منتظرِ چیزی می‌ماند که قرار
   * نیست بیاید. */
  const reg = readSeriesReg_(hub);
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_Q];
  /* ══ ۸.۳۶: جواب‌ها عوض شدند، پرسش نه ══ «مرور گرفته ⇒ هرگز دوباره» دیگر
     درست نیست: هر مجموعه هر چند درس یک بار خودکار مرور می‌گیرد. پس این بند
     حالا **کِی** را می‌پرسد، و هر جمله را با رفتارِ واقعیِ انتخابِ خودکار
     کنارِ هم می‌سنجد — وگرنه روزی یکی از آن دو عوض می‌شود و آن‌یکی می‌ماند. */
  const cellNew = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg)['kEp'] });
  ok('۲۴.۱ مرورنشده و نوبت‌رسیده: «شبانه خودش ساخته می‌شود» — و واقعاً نامزد است',
     cellNew.indexOf('شبانه خودش ساخته می‌شود') !== -1 &&
     recapCandidates_(hub, reg, '').filter(c => c.rec.key === 'kEp').length === 1);

  recapMarkDone_('kEp', 50, 9, 2, 3, [], { mode: 'all', eps: [], upto: 9 });
  const mD = recapBoardMap_(hub, reg)['kEp'];
  const cellDone2 = recapCell_({ key: 'kEp', recap: mD });
  ok('۲۴.۲ مرورشده با درس‌های کمتر از عددش: «بعدی پس از N درسِ دیگر»، با عددِ درست',
     mD.since === 3 && mD.left === 5 &&
     cellDone2.indexOf('مرورِ خودکارِ بعدی پس از ۵ درسِ دیگر') !== -1,
     JSON.stringify({ since: mD.since, left: mD.left }));
  ok('۲۴.۳ و انتخابِ خودکار واقعاً ردش می‌کند',
     recapCandidates_(hub, reg, '').filter(c => c.rec.key === 'kEp').length === 0);
  const keep24 = CFG.RECAP_EVERY; CFG.RECAP_EVERY = 3;
  let c24 = [], cell24 = '';
  try {
    c24 = recapCandidates_(hub, reg, '').filter(c => c.rec.key === 'kEp');
    cell24 = recapCell_({ key: 'kEp', recap: recapBoardMap_(hub, reg)['kEp'] });
  } finally { CFG.RECAP_EVERY = keep24; }
  ok('۲۴.۴ و وقتی درس‌های پس از مرور به عددش برسد، دوباره نامزد است — «پس از آخرین مرور»',
     c24.length === 1 && c24[0].due.mode === 'since' &&
     cell24.indexOf('پس از مرورِ قبلی') !== -1, JSON.stringify(c24.map(c => c.due)));
  delete global.__PROPS[PK.RECAP_DONE];

  const panel = recapPanelHtml_(seriesBoardData_());
  ok('۲۴.۵ جعبه می‌گوید تیک‌ها تکرار نمی‌شوند، و مرورِ خودکار هر چند درس است',
     panel.indexOf('تکرار نمی‌شوند') !== -1 && panel.indexOf('ذخیره نمی‌شوند') !== -1 &&
     panel.indexOf('هر ' + faDigitsOut_(String(CFG.RECAP_EVERY)) + ' درس یک بار') !== -1 &&
     panel.indexOf('مرورِ پایانی') !== -1 && panel.indexOf('دیگر خودکار مرور نمی‌گیرد') === -1);
  ok('۲۴.۶ و دکمه می‌گوید «همین حالا»',
     panel.indexOf('همین حالا بساز') !== -1);
}

console.log('=== ۲۶) قرینهٔ ۶٫۸۳ در مرور (۶٫۸۳) ===');
{
  /* در قسمتِ ۲۷ بلوکِ ارجاع در پرامپت بود و نویسنده نادیده‌اش گرفت. چارهٔ
     درس یک خط در «ساختار خروجی» بود؛ مرور همان شکل را دارد، پس همان خط
     اینجا هم لازم است — «قرینه‌ای که یک بار درست شود، یک بار درست شده است». */
  const pr = recapPrompt_(BOOK, 'معرفت‌شناسی', 9000, 'همه',
                          bridgeRecapBlock_([{ ep: '3', refSeries: 'خداشناسی',
                            kind: 'پیش‌نیاز', at: 'الف', claim: 'ادعا',
                            relation: 'نسبت' }]));
  ok('۲۶.۱ بلوکِ ارجاع در پرامپتِ مرور هست', pr.indexOf('خداشناسی') !== -1);
  ok('۲۶.۲ و کنارش دستورِ صریحِ «باید در متنِ یکی از بخش‌ها بیاید»',
     pr.indexOf('اختیاری نیستند') !== -1 && pr.indexOf('نامِ صریحِ آن مجموعه') !== -1);
  ok('۲۶.۳ مروری بی ارجاع، آن دستور را هم ندارد',
     recapPrompt_(BOOK, 'معرفت‌شناسی', 9000, 'همه', '').indexOf('اختیاری نیستند') === -1);
}

console.log('=== ۲۵) نیمهٔ ۶٫۸۱ که باید به مرور هم می‌رسید (۶٫۸۲) ===');
{
  /* سؤالِ صاحبِ برنامه: «الان که باگ ارجاع دیدی، توی قسمت مرور بزرگ که
     می‌شه ارجاع داد هم ببین آیا این باگ برطرف شده؟»
     نیمی از آن رایگان درست بود: مرور همان `bridgeFor_` را صدا می‌زند، پس
     پیش‌آهنگ و خواندنِ ژرفِ کتابِ *مرجع* را به ارث برد. نیمهٔ دیگر نه —
     خلاصهٔ **خودِ مجموعه** از `recapBookText_` می‌آمد و آن هنوز از سرِ
     متن می‌بُرید. */
  const src = fs.readFileSync('src/30_Recap.gs', 'utf8');
  ok('۲۵.۱ ورودیِ کشفِ ارجاعِ مرور از همان تابعِ کتاب می‌آید',
     /digest: recapBookText_\(book, 12000\)/.test(src));
  ok('۲۵.۲ و آن تابع دیگر «هرچه اول آمد» نیست — سهمِ برابر می‌دهد',
     /Math\.floor\(\(lim - fixed\) \/ nSec\)/.test(src) &&
     src.indexOf("L.push('… (ادامهٔ کتاب جا نشد)')") === -1);
  /* و سنجهٔ رفتاری، نه متنی: کتابی به اندازهٔ جزوهٔ واقعی، با همان سقفی که
     مرور واقعاً می‌فرستد. پیش از ۶٫۸۲ فصلِ هفتم به بعد اصلاً نمی‌رسید. */
  const real = { seriesKey: 'kR', seriesName: 'ر', chapters: [] };
  for (let i = 1; i <= 15; i++) {
    const secs = [];
    for (let j = 1; j <= 5; j++) {
      secs.push({ id: 'S' + i + '_' + j, title: 'بخشِ ' + i + '-' + j,
                  body: 'جمله‌ای از متنِ درس. '.repeat(32) });
    }
    real.chapters.push({ id: 'C' + i, title: 'فصلِ ' + i, sections: secs });
  }
  const dg = recapBookText_(real, 12000);
  let seen = 0;
  for (let i = 1; i <= 15; i++) if (dg.indexOf('فصلِ ' + i) !== -1) seen++;
  ok('۲۵.۳ هر پانزده فصل به کشفِ ارجاعِ مرور می‌رسند، نه هفت‌تای اول',
     seen === 15, seen + ' فصل از ۱۵');
  ok('۲۵.۴ و همهٔ ۷۵ بخش هم نام برده می‌شوند',
     (function () {
       for (let i = 1; i <= 15; i++) for (let j = 1; j <= 5; j++) {
         if (dg.indexOf('بخشِ ' + i + '-' + j) === -1) return false;
       }
       return true;
     })());
  /* و همان تابع ورودیِ خودِ نویسندهٔ مرور است، جایی که `recapChecklist_`
     نامِ هر فصل را می‌دهد و می‌گوید «هیچ‌کدام نباید غایب باشد». مدل نباید
     مأمورِ مرورِ فصلی شود که متنش را ندیده. */
  const wr = recapBookText_(real, 42000);
  let seen2 = 0;
  for (let i = 1; i <= 15; i++) if (wr.indexOf('فصلِ ' + i) !== -1) seen2++;
  const chk = recapChecklist_(real);
  ok('۲۵.۵ سیاههٔ تیک و متنِ فرستاده‌شده یکی‌اند — ادعا و اندازه (۶٫۳۹)',
     seen2 === 15 && chk.indexOf('فصلِ 15') !== -1, seen2 + ' فصل از ۱۵');
}

console.log('\n✅ همه گذشت (' + pass + ' سنجه)');

/* ══ ۱۵) ارجاعِ تازه در خودِ مرور (۶٫۶۹) ══
   تیکِ مرجع باید برای مرورِ مجموعهٔ تمام‌شده هم معنا داشته باشد — با عینِ
   چهار قطعهٔ مسیرِ درس‌ها: کشف، صافی، قراردادِ بندِ کامل، سنجشِ پس از
   نوشتن. نقشه ثبت نمی‌شود؛ فقط گفته‌شده. */
console.log('\n=== ۱۵) ارجاعِ تازه در خودِ مرور ===');
{
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.SP_PENDING];
  global.__PROPS[PK.SP_EP_NUM] = '50';
  // مجموعهٔ مرجع، با جزوه
  const refF = global.__ROOT_FOLDER.createFolder('۰۹ — مرجع آئودی');
  setSeries('kRef', 'معرفت‌شناسی آئودی', refF.getId());
  refF.createFile(Utilities.newBlob(JSON.stringify({
    seriesName: 'معرفت‌شناسی آئودی', revision: 1, refs: [], episodes: [{ n: '40' }],
    chapters: [{ id: 'c1', title: 'معیارِ توجیه', sections: [
      { id: 'x1', title: 'چرا معیار', body: 'بی معیارِ توجیه، ادعا از حدس جدا نمی‌شود.' }] }]
  }), 'application/json', handoutJsonName_()));
  // تیکِ مرجع روی مجموعهٔ اصلی
  {
    const rg = readSeriesReg_(hub);
    const rc = rg.byKey['kEp'];
    rc.vals[SC.XREF - 1] = 'kRef';
    rg.sheet.getRange(rc.row, SC.XREF, 1, 1).setValue('kRef');
  }
  recapQueueSet_(['kEp'], hub);
  /* ۲۳.۹: همان بخشِ آئودی دو درس پیش‌تر گفته شده. در یک درس تکراری بود و کنار می‌رفت؛ کارِ مرور دوباره‌گفتن است (۱۵.۵). */
  ensureTab_(hub, CFG.BRIDGE_TAB, BRIDGE_HEADERS).appendRow(['2026-08-01 07:00', '49', 'معرفت‌شناسی', 'معرفت‌شناسی آئودی', 'پیش‌نیاز', 'x',
    'بی معیارِ توجیه ادعا از حدس جدا نمی‌شود', 'y', 'z', 'kEp', 'x1 — چرا معیار']);
  const keepGem = global.geminiText_;
  const prompts = [];
  global.geminiText_ = function (prompt) {
    prompts.push(String(prompt));
    if (String(prompt).indexOf('کشفِ **نسبت**') !== -1) {
      return { links: [{ seriesKey: 'kRef', kind: 'پیش‌نیاز', atHeading: 'معیارِ توجیه',
        claim: 'بی معیارِ توجیه ادعا از حدس جدا نمی‌شود',
        quote: 'بی معیارِ توجیه، ادعا از حدس جدا نمی‌شود',
        relation: 'ابزارِ سنجشِ همهٔ ادعاهای این مرور را می‌دهد',
        say: 'یادت هست در معرفت‌شناسی آئودی معیارِ توجیه را ساختیم؟ همان معیار این‌جا ادعاها را می‌سنجد.',
        strength: 'قوی' }], none: '' };
    }
    return { title: 'مرورِ بزرگ', hook: 'ه.', outro: 'پ.', summary: 'خ',
      sections: [{ heading: 'جمع‌بندی', narration:
        'یادت هست در مجموعهٔ معرفت‌شناسی آئودی معیارِ توجیه را ساختیم؟ ' +
        'آن معیار دقیقاً همین‌جا به کار می‌آید و ادعاهای این مرور را می‌سنجد. ' +
        'پس آن مجموعه پیش‌نیازِ باورپذیریِ همین حرف‌هاست. ' +
        'حالا برویم سراغِ خودِ مفاهیم. ' + 'م'.repeat(700) }] };
  };
  const un15 = quiet();
  const r15 = recapRunNext_();
  un15();
  global.geminiText_ = keepGem;
  ok('۱۵.۱ مرور با مرجعِ تیک‌خورده ساخته شد', r15.ok === true, JSON.stringify(r15).slice(0, 120));
  ok('۱۵.۲ کشف با همان پرامپتِ درس‌ها انجام شد (کلِ جزوهٔ مرجع، نسبت‌ها)',
     prompts.some(x => x.indexOf('کشفِ **نسبت**') !== -1 &&
                       x.indexOf('معیارِ توجیه') !== -1));
  ok('۱۵.۳ پرامپتِ نوشتن قراردادِ بندِ کامل و مرزِ ستون‌فقرات را دارد',
     prompts.some(x => x.indexOf('هر ارجاع یک بندِ کاملِ سه تا پنج جمله‌ای') !== -1 &&
                       x.indexOf('ستون‌فقرات است') !== -1));
  // سیاهه: فقط ارجاعِ گفته‌شده
  const bt = hub.getSheetByName(CFG.BRIDGE_TAB || 'ارجاع‌های میان‌مجموعه‌ای');
  const rows15 = bt ? bt.getRange(1, 1, bt.getLastRow(), bt.getLastColumn()).getValues() : [];
  ok('۱۵.۴ ارجاعِ گفته‌شده در سیاهه ثبت شد',
     rows15.some(rr => rr.join(' ').indexOf('معرفت‌شناسی آئودی') !== -1 &&
                       rr.join(' ').indexOf('51') !== -1));
  // پروندهٔ قسمت
  const fo15 = DriveApp.getFolderById(
    JSON.parse(global.__PROPS[PK.SP_PENDING]).folderId);
  const meta15 = JSON.parse(fo15.getFilesByName('_special.json').next().getBlob().getDataAsString());
  ok('۱۵.۵ پروندهٔ مرور ارجاع را با جزئیات دارد و گذرا نیست',
     meta15.bridges.length === 1 && meta15.bridges[0].series === 'معرفت‌شناسی آئودی' &&
     meta15.bridges[0].kind === 'پیش‌نیاز' && meta15.bridges[0].thin === false,
     JSON.stringify(meta15.bridges));
  ok('۱۵.۶ حرفی که درسِ ۴۹ گفته بود در مرور کنار نرفت، و پرونده جای «چه نرسید» را دارد (۲۳.۹)',
     bridgeSaid_(hub, { seriesName: 'معرفت‌شناسی', seriesKey: 'kEp', epNum: 51 }, bridgeCorpus_(readSeriesReg_(hub), ['kRef'])).list.length === 1 &&
     meta15.bridges.length === 1 && JSON.stringify(meta15.bridgesDropped) === '[]', JSON.stringify([meta15.bridges, meta15.bridgesDropped]));
  delete global.__PROPS[PK.SP_PENDING];
}

/* ══ ۶٫۶۸ — سقفِ مرور، هدفِ کامل است نه یک فایل ══ */
console.log('\n=== سقفِ متنِ مرورِ بزرگ ===');
{
  const full = Math.round((Number(CFG.SPECIAL_TARGET_MINUTES) || 15) * speechCps_() * 60 * 1.1);
  ok('سقفِ مرور از هدفِ کاملِ پیکربندی می‌آید، نه از سقفِ یک فایل',
     recapCap_() === Math.max(full, 9000) && recapCap_() > specialFileCap_(),
     recapCap_() + ' در برابرِ یک‌فایلِ ' + specialFileCap_());
  /* و رزروِ درس‌ها (غنی‌سازی/عصری‌سازی) رویش اثر ندارد — در مسیرِ مرور نیستند */
  ok('و از سقفِ نوشتنِ درس (که رزرو خورده) بلندتر است',
     recapCap_() > specialMaxChars_(), recapCap_() + ' > ' + specialMaxChars_());
}

console.log('\n=== ۲۷) «هر ۱۵ درس یک مرور» — عددِ هر مجموعه، از تخته تا کارِ شبانه (۸.۳۶) ===');
{
  /* ══ خواستهٔ صاحبِ برنامه، ۴ اکتبر ══
   * «هر ۱۵ درس یک مرورِ خودکار بساز ولی تنظیمات هم باید در بورد … به‌روز بشه
   *  که بتونم تغییرات لازم از اونجا بدم و **حتماً تغییرات اعمال بشه** و این
   *  ۱۵ تا هاردکد نباشه … و برای درس‌هایی که ممکن ۱۵ تا درس هم نشن و کمتر
   *  باشن چی؟»
   * پس هر ادعا از **درِ تولید** سنجیده می‌شود: ذخیره با همان تابعی که تخته
   * صدا می‌زند، و نتیجه با همان تابعی که کارِ شبانه صدا می‌زند. */
  const { makeCtx, scripts, vm } = require('./lib/dialogdom.js');
  const keepEvery = CFG.RECAP_EVERY;
  CFG.RECAP_EVERY = 15;                          // پیش‌فرضِ واقعی، برای این بند
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_Q];
  delete global.__PROPS[PK.RECAP_AUTO_FAIL];
  delete global.__PROPS[PK.SP_PENDING];

  /* مجموعه‌ای با جزوه‌ای که `addedIn` دارد — تا «پس از آخرین مرور» واقعاً
     دامنه داشته باشد، نه همیشه «همه». */
  const pf = global.__ROOT_FOLDER.createFolder('۰۹ — دوره‌ای');
  const mkBook = (n) => ({ seriesKey: 'kP', seriesName: 'دوره‌ای', refs: [], episodes: [],
    chapters: Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), title: 'مبحثِ ' + (i + 1),
      addedIn: i + 1, sections: [{ id: 'ps' + (i + 1), title: 'بخشِ ' + (i + 1), addedIn: i + 1,
        body: ('متنِ درسِ ' + (i + 1) + '. ').repeat(30) }] })) });
  const putBook = (n) => {
    const it = pf.getFilesByName(handoutJsonName_());
    while (it.hasNext()) it.next().setTrashed(true);
    pf.createFile(Utilities.newBlob(JSON.stringify(mkBook(n)), 'application/json', handoutJsonName_()));
  };
  setSeries('kP', 'دوره‌ای', pf.getId());
  addParts('دوره‌ای', 14);
  putBook(14);
  const regOf = () => readSeriesReg_(hub);
  const dueKeys = () => recapPeriodicDue_(hub, regOf()).map(d => d.key);
  const cellOf = (k) => { const reg = regOf(); return recapCell_(Object.assign(
    { key: k, recapEvery: String(reg.byKey[k].vals[SC.RECAP_EVERY - 1] == null ? '' :
                                 reg.byKey[k].vals[SC.RECAP_EVERY - 1]).trim() },
    { recap: recapBoardMap_(hub, reg)[k] })); };
  /* بقیهٔ مجموعه‌های این فایل خاموش می‌شوند تا هر سنجه فقط دربارهٔ خودش باشد. */
  for (const k of ['kEp', 'kNoBook', 'kNoBk', 'kNew']) {
    try { const r0 = regOf().byKey[k]; if (r0) r0.sheet = null; } catch (e) {}
  }
  const offOthers = () => {
    const reg = regOf();
    for (const k of Object.keys(reg.byKey)) {
      if (k === 'kP' || k === 'kT' || k === 'kH') continue;
      reg.sheet.getRange(reg.byKey[k].row, SC.RECAP_EVERY).setValue('خاموش');
    }
  };
  offOthers();

  /* ۲۷.۱ — پیش‌فرض ۱۵ است و هاردکد نیست: خانهٔ خالی همان پیش‌فرض است، و
     عوض‌شدنِ پیش‌فرض بی دست‌زدن به رجیستری اثر می‌کند. */
  ok('۲۷.۱ خانهٔ خالی = پیش‌فرضِ ۱۵؛ با ۱۴ درس نوبت نیست، با ۱۵ هست',
     recapEveryOf_(regOf().byKey['kP'].vals).n === 15 && dueKeys().indexOf('kP') === -1 &&
     (addParts('دوره‌ای', 1), putBook(15), dueKeys().indexOf('kP') !== -1),
     JSON.stringify(recapPeriodicDue_(hub, regOf())));
  CFG.RECAP_EVERY = 20;
  ok('۲۷.۱-ب پیش‌فرض عوض شود، همهٔ خانه‌های خالی با آن عوض می‌شوند',
     dueKeys().indexOf('kP') === -1);
  CFG.RECAP_EVERY = 15;

  /* ۲۷.۲ — روی خودِ تخته: جعبه رندر می‌شود، پیش‌فرض را با عددش نشان می‌دهد،
     و تغییرِ آن واقعاً `uiRecapEverySave` را با کلید و مقدار صدا می‌زند. */
  const page = seriesBoardHtml_(seriesBoardData_(hub));
  const h = makeCtx({ html: page });
  let jsErr = '';
  for (const b of scripts(page)) { try { vm.runInContext(b, h.ctx, { timeout: 5000 }); } catch (e) { jsErr = e.message; } }
  const sel = h.dom.all.filter(n => n.tag === 'select' && n.className === 'rcEvery' &&
                                    n.dataset.key === 'kP')[0];
  ok('۲۷.۲ جعبهٔ «مرورِ خودکار» روی خانهٔ همان مجموعه است و پیش‌فرضش «هر ۱۵ درس» را می‌گوید',
     !jsErr && !!sel && /پیش‌فرض — هر ۱۵ درس<\/option>/.test(page) &&
     /onchange="recapEvery\(this\)"/.test(page), jsErr || String(!!sel));
  sel.value = '10';
  h.ctx.__sel = sel;
  vm.runInContext('recapEvery(__sel);', h.ctx, { timeout: 5000 });
  const call = h.calls.filter(c => c.fn === 'uiRecapEverySave').pop();
  ok('۲۷.۲-ب تغییرِ جعبه همان تابعِ سرور را با کلید و عدد صدا می‌زند',
     !!call && call.args[0] === 'kP' && call.args[1] === '10' && typeof global.uiRecapEverySave === 'function',
     JSON.stringify(call && call.args));

  /* ۲۷.۳ — «حتماً تغییرات اعمال بشه»: ذخیره با همان آرگومان‌ها، و کارِ شبانه
     همان را می‌بیند. ۲۰ درسِ کمتر یعنی «نوبت نیست»، ۱۰ یعنی «هست». */
  const realRc = global.boardReceipt_;
  let rc = null;
  global.boardReceipt_ = function (okk, title, lines) { rc = { okk, title, lines: (lines || []).map(String) };
    return realRc.apply(null, arguments); };
  let r20, r10;
  try {
    r20 = uiRecapEverySave('kP', '20');
    const due20 = dueKeys().indexOf('kP') === -1;
    const rc20 = rc;
    r10 = uiRecapEverySave.apply(null, call.args);
    ok('۲۷.۳ «هر ۲۰»: نوبت نیست و رسید می‌گوید «پس از ۵ درسِ دیگر»',
       r20.ok === true && due20 && rc20 && rc20.lines.join(' ').indexOf('پس از ۵ درسِ دیگر') !== -1,
       JSON.stringify(rc20));
    ok('۲۷.۳-ب «هر ۱۰» از تخته: رجیستری ۱۰ دارد، کارِ شبانه نامزدش می‌کند، رسید همین را می‌گوید',
       r10.ok === true && Number(regOf().byKey['kP'].vals[SC.RECAP_EVERY - 1]) === 10 &&
       dueKeys().indexOf('kP') !== -1 && rc.lines.join(' ').indexOf('نوبتش رسیده') !== -1,
       JSON.stringify(rc));
    /* ۲۷.۴ — ناخوانا با نام رد می‌شود و خانهٔ قبلی دست نمی‌خورد (۷.۴۱)؛ رقمِ
       فارسی پذیرفته می‌شود چون در شیت تایپ می‌شود. */
    const bad = uiRecapEverySave('kP', 'هفت‌تا');
    ok('۲۷.۴ ناخوانا رد می‌شود و ۱۰ سرِ جایش می‌مانَد',
       bad.ok === false && /هفت‌تا/.test(bad.message) &&
       Number(regOf().byKey['kP'].vals[SC.RECAP_EVERY - 1]) === 10, bad.message);
    const fa = uiRecapEverySave('kP', '۱۲');
    ok('۲۷.۴-ب «۱۲» با رقمِ فارسی پذیرفته می‌شود — و جعبه همان را انتخاب‌شده نشان می‌دهد',
       fa.ok === true && recapEveryOf_(regOf().byKey['kP'].vals).n === 12 &&
       /<option value="12" selected>/.test(cellOf('kP')) &&
       !/<option value="" selected>/.test(cellOf('kP')));
    /* ۲۷.۵ — «خاموش» یعنی هیچ مرورِ خودکاری، حتی با درس‌های بسیار. */
    uiRecapEverySave('kP', 'خاموش');
    ok('۲۷.۵ «خاموش»: نامزد نیست و خانه همین را می‌گوید',
       dueKeys().indexOf('kP') === -1 && cellOf('kP').indexOf('مرورِ خودکار برای این مجموعه خاموش است') !== -1 &&
       /<option value="خاموش" selected>/.test(cellOf('kP')));
    uiRecapEverySave('kP', '');
    ok('۲۷.۵-ب و «پیش‌فرض» خانه را خالی می‌کند — دوباره هر ۱۵',
       String(regOf().byKey['kP'].vals[SC.RECAP_EVERY - 1]).trim() === '' && dueKeys().indexOf('kP') !== -1);
  } finally { global.boardReceipt_ = realRc; }

  /* ۲۷.۶ — کارِ شبانه، سرتاسری: بارِ اول «همه»، و پس از ۱۵ درسِ دیگر «فقط پس
     از آخرین مرور» — با دامنه‌ای که واقعاً فقط درس‌های تازه را دارد. */
  global.__PROPS[PK.SP_EP_NUM] = '200';
  let lastPrompt = '';
  global.__STUB = (url, body) => {
    let t = '';
    try { t = String(body.contents[0].parts[0].text); } catch (e) { t = ''; }
    if (t.indexOf('مبحثِ ') !== -1) lastPrompt = t;
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
      title: 'مرور', hook: 'ه.', sections: [{ heading: 'ی', narration: 'م'.repeat(900) }],
      outro: 'پ.' }) }] } }] } };
  };
  const un = quiet();
  const n1 = recapNightly_();
  un();
  const d1 = recapDone_()['kP'] || {};
  ok('۲۷.۶ شبِ اول: مرورِ «همه» ساخته شد، تا درسِ ۱۵',
     n1.ok === true && n1.series === 'دوره‌ای' && d1.mode === 'all' && d1.upto === 15,
     JSON.stringify({ n1: { ok: n1.ok, s: n1.series, r: n1.reason }, d1 }));
  delete global.__PROPS[PK.SP_PENDING];
  const un2 = quiet();
  const n2 = recapNightly_();
  un2();
  ok('۲۷.۶-ب شبِ بعد، بی درسِ تازه: هیچ — و نمی‌گوید «خراب»، می‌گوید بعدی کِی',
     n2.ok === false && n2.reason === 'none' && n2.next && n2.next.name === 'دوره‌ای' && n2.next.left === 15 &&
     /بعدی «دوره‌ای» پس از ۱۵ درسِ دیگر/.test(recapStatus_().line),
     JSON.stringify(n2) + ' · ' + recapStatus_().line);
  addParts('دوره‌ای', 15);
  putBook(30);
  lastPrompt = '';
  const un3 = quiet();
  const n3 = recapNightly_();
  un3();
  const d3 = recapDone_()['kP'] || {};
  ok('۲۷.۶-پ پس از ۱۵ درسِ تازه: خودکار «فقط پس از آخرین مرور»، تا درسِ ۳۰',
     n3.ok === true && d3.mode === 'since' && d3.upto === 30 && /پس از درسِ ۱۵/.test(String(n3.scope)),
     JSON.stringify({ ok: n3.ok, r: n3.reason, scope: n3.scope, d3 }));
  ok('۲۷.۶-ت و دامنه واقعاً فقط درس‌های تازه را به نویسنده داد',
     lastPrompt.indexOf('مبحثِ 16') !== -1 && lastPrompt.indexOf('مبحثِ 30') !== -1 &&
     !/مبحثِ (1[0-5]|[1-9])(?!\d)/.test(lastPrompt),
     'گرفت: ' + (lastPrompt.match(/مبحثِ \d+/g) || []).slice(0, 4).join('، '));
  delete global.__PROPS[PK.SP_PENDING];
  /* ۲۷.۶-ث — درِ عمومیِ بی‌کلید (`runRecapEpisode({})`) همان راهِ کارِ شبانه
     را می‌رود: «خودکار» یک تعریف دارد، با دامنه و حافظهٔ شکستش. */
  addParts('دوره‌ای', 15);
  putBook(45);
  const un3b = quiet();
  const n3b = runRecapEpisode({});
  un3b();
  const d3b = recapDone_()['kP'] || {};
  ok('۲۷.۶-ث `runRecapEpisode({})` هم «پس از آخرین مرور» می‌سازد، نه «همه»',
     n3b.ok === true && d3b.mode === 'since' && d3b.upto === 45, JSON.stringify({ r: n3b.reason, d3b }));
  delete global.__PROPS[PK.SP_PENDING];

  /* ۲۷.۷ — «اگر ۱۵ تا نشد چی؟»: مجموعهٔ تمام‌شده با ≥ RECAP_TAIL_MIN درس، مرورِ
     پایانی می‌گیرد؛ با کمتر، نه — و خانه هر دو را با عدد می‌گوید. */
  uiRecapEverySave('kP', 'خاموش');
  const tf = global.__ROOT_FOLDER.createFolder('۱۰ — کوتاه');
  setSeries('kT', 'کوتاه', tf.getId());
  addParts('کوتاه', 2);
  tf.createFile(Utilities.newBlob(JSON.stringify({ seriesKey: 'kT', seriesName: 'کوتاه', refs: [], episodes: [],
    chapters: [1, 2, 3, 4].map(i => ({ id: 't' + i, title: 'مبحثِ کوتاهِ ' + i, addedIn: i,
      sections: [{ id: 'ts' + i, title: 'ب' + i, addedIn: i, body: 'متن. '.repeat(40) }] })) }),
    'application/json', handoutJsonName_()));
  const setDone = (k) => { const reg = regOf(); reg.sheet.getRange(reg.byKey[k].row, SC.STATUS).setValue(SST.DONE); };
  ok('۲۷.۷ مجموعهٔ کوتاهِ در جریان (۲ درس): نوبت نیست', dueKeys().indexOf('kT') === -1);
  setDone('kT');
  ok('۲۷.۷-ب تمام‌شده با ۲ درس (کمتر از ۳): باز هم نه، و خانه دلیلش را درست می‌گوید',
     dueKeys().indexOf('kT') === -1 && cellOf('kT').indexOf('کمتر از ۳') !== -1 &&
     /* هرگز مرور نگرفته — پس «پس از مرورِ قبلی» دروغ است */
     cellOf('kT').indexOf('فقط ۲ درس دارد') !== -1 && cellOf('kT').indexOf('پس از مرورِ قبلی') === -1,
     cellOf('kT').replace(/<[^>]+>/g, ' ').slice(0, 200));
  addParts('کوتاه', 2);
  const tDue = recapPeriodicDue_(hub, regOf()).filter(d => d.key === 'kT')[0];
  ok('۲۷.۷-پ تمام‌شده با ۴ درس: مرورِ پایانی، «همه» — و خانه «مرورِ پایانی» می‌گوید',
     !!tDue && tDue.why === 'tail' && tDue.mode === 'all' &&
     cellOf('kT').indexOf('مرورِ پایانیِ ۴ درسِ آخر') !== -1, JSON.stringify(tDue));
  const un4 = quiet();
  const n4 = recapNightly_();
  un4();
  ok('۲۷.۷-ت و کارِ شبانه همان را می‌سازد', n4.ok === true && n4.series === 'کوتاه', JSON.stringify(n4));
  delete global.__PROPS[PK.SP_PENDING];

  /* ۲۷.۸ — شکستِ خودکار شمرده می‌شود و «رهاشده» تا درسِ تازه؛ و درسِ تازه
     دوباره درش را باز می‌کند (۵.۸۸). */
  const hf = global.__ROOT_FOLDER.createFolder('۱۱ — بی‌جزوهٔ دوره‌ای');
  setSeries('kH', 'بی‌جزوهٔ دوره‌ای', hf.getId());
  addParts('بی‌جزوهٔ دوره‌ای', 16);
  const tries = Math.max(1, Number(CFG.RECAP_TRY_MAX) || 3);
  const un5 = quiet();
  for (let i = 0; i < tries; i++) { delete global.__PROPS[PK.SP_PENDING]; recapNightly_(); }
  un5();
  const f8 = recapAutoFailRead_()['kH'] || {};
  const w8 = recapAutoLast_() || {};
  ok('۲۷.۸ بی‌جزوه: ' + tries + ' بار شمرده شد و دیگر نامزد نیست',
     f8.n === tries && f8.why === 'no-handout' && dueKeys().indexOf('kH') === -1 &&
     cellOf('kH').indexOf('بار نشد') !== -1, JSON.stringify(f8));
  /* «بعدی» یعنی هنوز نرسیده؛ مجموعه‌ای که همین حالا نوبت دارد (حتی رهاشده)
     «پس از ۰ درس» یا «پس از −۱ درس» نیست. */
  ok('۲۷.۸-پ شاهدِ «بعدی» هرگز مجموعهٔ نوبت‌دار را با صفر یا منفی نمی‌گوید',
     !w8.next || w8.next.left > 0, JSON.stringify(w8.next));
  addParts('بی‌جزوهٔ دوره‌ای', 1);
  ok('۲۷.۸-ب درسِ تازه دوباره امتحانش می‌کند', dueKeys().indexOf('kH') !== -1);

  /* ۲۷.۹ — باگِ همسایه که همین بند پیدا کرد: سفارشی که شکست بخورد، «تا کجا»
     را پاک نمی‌کند. تا ۸.۳۵ `recapReopen_` پیش از کار پاک می‌کرد و مرورِ بعدی
     دوباره از درسِ یک می‌شد. */
  recapMarkDone_('kH', 150, 10, 3, 3, [], { mode: 'all', upto: 10 });
  delete global.__PROPS[PK.SP_PENDING];
  recapQueueSet_(['kH'], hub, { kH: { mode: 'since' } });
  const un6 = quiet();
  const q9 = recapRunNext_();
  un6();
  ok('۲۷.۹ سفارشِ شکست‌خورده «تا درسِ ۱۰» را نگه می‌دارد',
     q9.ok === false && q9.reason === 'no-handout' && (recapDone_()['kH'] || {}).upto === 10,
     JSON.stringify({ q9, d: recapDone_()['kH'] }));
  recapQueueSave_([]);

  /* ۲۷.۱۰ — سطرِ روزانه هاب نمی‌خوانَد: در `writeStatus_` است، داغ‌ترین مسیر
     (۷.۶۳/۷.۷۲)؛ «بعدی کِی» از شاهدِ کارِ شبانه می‌آید. */
  const realHub = global.getHub_;
  let hubReads = 0;
  global.getHub_ = function () { hubReads++; return realHub.apply(null, arguments); };
  let st10;
  try { st10 = recapStatus_(); } finally { global.getHub_ = realHub; }
  ok('۲۷.۱۰ سطرِ روزانه هاب را نمی‌خوانَد و «مرورِ خودکار» را می‌گوید — به فارسی، بی «پس از ۰ درس»',
     hubReads === 0 && /مرورِ خودکار هر ۱۵ درس/.test(st10.line) && /جزوه ندارد/.test(st10.line) &&
     !/پس از ۰ درس/.test(st10.line) && !/no-handout/.test(st10.line), hubReads + ' · ' + st10.line);

  CFG.RECAP_EVERY = keepEvery;
  delete global.__PROPS[PK.RECAP_DONE];
  delete global.__PROPS[PK.RECAP_AUTO_FAIL];
  delete global.__PROPS[PK.SP_PENDING];
}


console.log('\n=== ۲۸) دامنهٔ مرور با شمارهٔ درسِ همین مجموعه، نه شمارهٔ سراسری (۸.۶۴) ===');
{
  /* ══ شکلِ تولید، نه شکلِ آسان (۷.۲۲) ══
   * مرورِ بزرگِ آئودی (special:63) در صدا گفت «درس‌های بعد از درسِ سی و سه» و ۸.۶۳ عنوانش را «مرورِ
   * درس‌های ۳۴ تا ۶۱» می‌کرد: `addedIn`ِ جزوه شمارهٔ **سراسریِ** قسمت است. پس پوشهٔ مجموعه همان شکلِ واقعی را
   * دارد — درس‌ها از قسمتِ ۲۲، مرورِ نخست ۳۴، جزوه تا ۶۱ — و مرور از درِ عمومیِ `runRecapEpisode` ساخته می‌شود. */
  delete global.__PROPS[PK.SP_PENDING];
  const af = global.__ROOT_FOLDER.createFolder('۱۱ — آئودیِ آزمون');
  for (let n = 22; n <= 61; n++) {
    af.createFolder('قسمت ' + String(n).padStart(3, '0') + ' — 20261001 — ' + (n === 34 ? 'مرورِ بزرگ — مرور' : 'درس'));
  }
  const eps = []; for (let n = 22; n <= 61; n++) if (n !== 34) eps.push(n);
  af.createFile(Utilities.newBlob(JSON.stringify({ seriesKey: 'kA', seriesName: 'آئودیِ آزمون', refs: [], episodes: [],
    chapters: eps.map(n => ({ id: 'a' + n, title: 'مبحثِ ' + n, addedIn: n,
      sections: [{ id: 'as' + n, title: 'بخشِ ' + n, addedIn: n, body: ('متنِ درسِ ' + n + '. ').repeat(20) }] })) }),
    'application/json', handoutJsonName_()));
  setSeries('kA', 'آئودیِ آزمون', af.getId());
  addParts('آئودیِ آزمون', 39);
  delete global.__PROPS[PK.RECAP_DONE];
  recapMarkDone_('kA', 34, 12, 3, 3, [], { mode: 'all', upto: 33 });
  global.__PROPS[PK.SP_EP_NUM] = '62';
  let wp = '';
  global.__STUB = (url, body) => {
    let t = '';
    try { t = String(body.contents[0].parts[0].text); } catch (e) { t = ''; }
    if (t.indexOf('مبحثِ ') !== -1) wp = t;
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
      title: 'مرور', hook: 'ه.', sections: [{ heading: 'ی', narration: 'م'.repeat(900) }], outro: 'پ.' }) }] } }] } };
  };
  const un = quiet();
  const r = runRecapEpisode({ key: 'kA', mode: 'since' });
  un();
  let meta = null;
  const fit = af.getFolders();
  while (fit.hasNext()) {
    const f = fit.next();
    if (!/قسمت 063/.test(f.getName())) continue;
    const j = f.getFilesByName('_special.json');
    if (j.hasNext()) meta = JSON.parse(j.next().getBlob().getDataAsString());
  }
  ok('۲۸.۱ پروندهٔ مرور شمارهٔ درس‌ها را دارد: ۱۳ تا ۳۹ — نه ۳۴ تا ۶۱',
     r.ok === true && meta && meta.recapLessonFrom === 13 && meta.recapLessonTo === 39 && meta.recapUpto === 61,
     JSON.stringify({ r: r.reason, m: meta && { f: meta.recapLessonFrom, t: meta.recapLessonTo, u: meta.recapUpto, s: meta.recapScope } }));
  ok('۲۸.۲ و نویسنده و ایمیل «درس‌های ۱۳ تا ۳۹» می‌شنوند، نه «پس از درسِ ۳۳»',
     /فقط درس‌های ۱۳ تا ۳۹/.test(wp) && !/پس از درسِ ۳۳/.test(wp) &&
     meta && meta.recapScope === 'فقط درس‌های ۱۳ تا ۳۹' && /دامنه: فقط درس‌های ۱۳ تا ۳۹/.test(coverRangeText_(meta, meta)),
     (wp.match(/فقط درس‌های[^.*\n]*/) || [''])[0] + ' · ' + (meta && meta.recapScope));
  ok('۲۸.۳ عنوانِ یوتیوب همان را می‌گیرد — هم از پرونده و هم از پوشه برای پروندهٔ پیش از ۸.۶۴',
     meta && ytRecapRange_(meta, null) === 'درس‌های ۱۳ تا ۳۹' &&
     ytRecapRange_({ recap: true, recapMode: 'since', recapScope: 'فقط درس‌های پس از درسِ ۳۳', recapUpto: 61 },
                   ytSeriesLessons_(af)) === 'درس‌های ۱۳ تا ۳۹',
     meta && ytRecapRange_(meta, null));
  /* «انتخابی» برچسب می‌گیرد و بازه نه: درس‌های ۱ و ۴، «۱ تا ۴» نیستند. */
  const pk = recapLessonScope_({ mode: 'pick', eps: [22, 25, 34] }, ytSeriesLessons_(af));
  ok('۲۸.۴ انتخابی ⇒ «فقط درس‌های ۱، ۴»، بی بازه؛ و بی فهرست ⇒ هیچ (شمارهٔ سراسری درس خوانده نمی‌شود)',
     pk && pk.label === 'فقط درس‌های ۱، ۴' && !pk.from && !pk.to &&
     recapLessonScope_({ mode: 'since', after: 33, upto: 61 }, []) === null, JSON.stringify(pk));
  delete global.__PROPS[PK.SP_PENDING];
  delete global.__PROPS[PK.RECAP_DONE];
}
