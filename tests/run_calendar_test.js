/* تقویمِ تولید (بخشِ ۲۵).
 *
 * چرا آزمونِ سخت‌گیر: این تنها جایی است که صاحبِ برنامه می‌تواند تولید را
 * متوقف کند. اگر خاموشی کار نکند، قسمت ساخته و منتشر می‌شود در روزی که
 * نباید — و اگر برعکس، دروازه اشتباهی ببندد، پادکست بی‌صدا قطع می‌شود و
 * هیچ خطایی هم نمی‌آید. هر دو سمت اینجا سنجیده می‌شوند.
 */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };

const hub = getHub_();
const sh = () => calTab_(hub);
const rowOf = key => {
  const s = sh(), last = s.getLastRow();
  const v = s.getRange(2, 1, last - 1, CAL_HEADERS.length).getValues();
  for (let i = 0; i < v.length; i++) if (String(v[i][CC.KEY - 1]) === key) return i + 2;
  return -1;
};
const setCell = (key, col, val) => sh().getRange(rowOf(key), col).setValue(val);
const today = calToday_();

console.log('=== ۱) ردیف خودبه‌خود ساخته می‌شود ===');
{
  const g = calGate_('variety', 'از همه جا از همه رنگ');
  ok('۱.۱ برنامهٔ تازه به‌طور پیش‌فرض روشن است', g.ok === true, g.why);
  ok('۱.۲ ردیفش در تب ساخته شد', rowOf('variety') > 0);
  const v = sh().getRange(rowOf('variety'), 1, 1, CAL_HEADERS.length).getValues()[0];
  ok('۱.۳ پیش‌فرض: فعال و همهٔ روزها',
     String(v[CC.ON - 1]) === 'بله' && String(v[CC.DAYS - 1]) === 'همه');
  ok('۱.۴ و تصمیم در همان ردیف نوشته شد — این تنها راهِ اطمینان است',
     String(v[CC.LAST - 1]).indexOf('روزِ ساخت') !== -1, String(v[CC.LAST - 1]));
}

console.log('=== ۲) توقفِ موقت ===');
{
  setCell('variety', CC.ON, 'خیر');
  const g = calGate_('variety', 'از همه جا از همه رنگ');
  ok('۲.۱ «خیر» جلوی تولید را می‌گیرد', g.ok === false, g.why);
  ok('۲.۲ و دلیلش نوشته می‌شود', g.why.indexOf('فعال') !== -1, g.why);
  const v = sh().getRange(rowOf('variety'), CC.LAST).getValue();
  ok('۲.۳ در تب هم ثبت شد', String(v).indexOf('تعطیل') !== -1, String(v));

  setCell('variety', CC.ON, 'بله');
  ok('۲.۴ و با «بله» دوباره از سر گرفته می‌شود',
     calGate_('variety', 'ب').ok === true);
  // املاهای گوناگون
  for (const no of ['خاموش', 'no', 'FALSE', 'تعطیل', '0']) {
    setCell('variety', CC.ON, no);
    ok('۲ «' + no + '» هم یعنی خاموش', calGate_('variety', 'ب').ok === false);
  }
  setCell('variety', CC.ON, 'بله');
}

console.log('=== ۳) روزهای هفته ===');
{
  setCell('variety', CC.DAYS, today.weekday);
  ok('۳.۱ روزِ امروز در فهرست باشد → ساخته می‌شود',
     calGate_('variety', 'ب').ok === true);
  const other = FA_WEEKDAYS.filter(d => d !== today.weekday)[0];
  setCell('variety', CC.DAYS, other);
  const g = calGate_('variety', 'ب');
  ok('۳.۲ نباشد → تعطیل', g.ok === false, g.why);
  ok('۳.۳ و دلیل نامِ روز را می‌گوید', g.why.indexOf(today.weekday) !== -1, g.why);
  setCell('variety', CC.DAYS, 'همه');
  ok('۳.۴ «همه» یعنی هر روز', calGate_('variety', 'ب').ok === true);
  setCell('variety', CC.DAYS, '');
  ok('۳.۵ خالی هم یعنی هر روز — پیش‌فرضِ امن', calGate_('variety', 'ب').ok === true);
  setCell('variety', CC.DAYS, 'همه');
}

console.log('=== ۴) استثنا برای یک بازه ===');
{
  const j = today.j, jy = Math.floor(j / 10000), jm = Math.floor(j / 100) % 100, jd = j % 100;
  const fa = (y, m, d) => y + '/' + m + '/' + d;
  // بازه‌ای که امروز داخلش است
  setCell('variety', CC.EXC, fa(jy, jm, Math.max(1, jd - 1)) + ' تا ' + fa(jy, jm, jd + 1) + ' = تعطیل');
  const g = calGate_('variety', 'ب');
  ok('۴.۱ بازهٔ شمسی امروز را تعطیل می‌کند', g.ok === false, g.why);
  ok('۴.۲ و متنِ خودِ استثنا در دلیل می‌آید', g.why.indexOf('تا') !== -1, g.why);

  // بازه‌ای که امروز بیرونش است
  setCell('variety', CC.EXC, fa(jy, jm, jd) + ' تا ' + fa(jy, jm, jd) + ' = تعطیل');
  ok('۴.۳ یک روزِ تکی هم کار می‌کند', calGate_('variety', 'ب').ok === false);
  setCell('variety', CC.EXC, fa(jy - 1, 1, 1) + ' تا ' + fa(jy - 1, 1, 5) + ' = تعطیل');
  ok('۴.۴ بازهٔ گذشته اثری ندارد', calGate_('variety', 'ب').ok === true);

  // میلادی
  const g2 = today.g, gy = Math.floor(g2 / 10000), gm = Math.floor(g2 / 100) % 100, gd = g2 % 100;
  setCell('variety', CC.EXC, gy + '-' + gm + '-' + gd + ' = تعطیل');
  ok('۴.۵ تاریخِ میلادی هم پذیرفته است', calGate_('variety', 'ب').ok === false);

  // رقمِ فارسی
  setCell('variety', CC.EXC, faDigitsOut_(jy) + '/' + faDigitsOut_(jm) + '/' + faDigitsOut_(jd) + ' = تعطیل');
  ok('۴.۶ رقمِ فارسی هم خوانده می‌شود', calGate_('variety', 'ب').ok === false);
}

console.log('=== ۵) استثنای استثنا ===');
{
  const j = today.j, jy = Math.floor(j / 10000), jm = Math.floor(j / 100) % 100, jd = j % 100;
  const fa = (y, m, d) => y + '/' + m + '/' + d;
  // یک بازهٔ بلندِ تعطیل، و وسطش یک روزِ فعال. بی این، بازهٔ بلند هیچ راهِ
  // فرار نداشت و برای یک روز باید کلِ استثنا پاک می‌شد.
  setCell('variety', CC.EXC,
    fa(jy, jm, 1) + ' تا ' + fa(jy, jm, 29) + ' = تعطیل\n' + fa(jy, jm, jd) + ' = فعال');
  const g = calGate_('variety', 'ب');
  ok('۵.۱ «فعال» بر «تعطیل» مقدم است', g.ok === true, g.why);
  ok('۵.۲ و در تصمیم هم پیداست', g.why.indexOf('استثنای فعال') !== -1, g.why);

  // و «فعال» حتی روزِ هفته را هم دور می‌زند
  setCell('variety', CC.DAYS, FA_WEEKDAYS.filter(d => d !== today.weekday)[0]);
  ok('۵.۳ استثنای فعال، محدودیتِ روزِ هفته را هم دور می‌زند',
     calGate_('variety', 'ب').ok === true);
  setCell('variety', CC.DAYS, 'همه');
  setCell('variety', CC.EXC, '');
}

console.log('=== ۶) هر پادکستِ آینده ===');
{
  // هیچ‌جای بخشِ ۲۵ فهرستی از برنامه‌ها نیست. یک کلیدِ ناشناخته باید همان‌قدر
  // کار کند که variety می‌کند — وگرنه ادعای «برنامه‌های بعدی» توخالی است.
  const g = calGate_('podcast-tazeh', 'برنامهٔ تازه');
  ok('۶.۱ برنامهٔ ناشناخته پیش‌فرضِ روشن می‌گیرد', g.ok === true);
  ok('۶.۲ و ردیفِ خودش را دارد', rowOf('podcast-tazeh') > 0);
  setCell('podcast-tazeh', CC.ON, 'خیر');
  ok('۶.۳ و مستقل خاموش می‌شود',
     calGate_('podcast-tazeh', 'برنامهٔ تازه').ok === false &&
     calGate_('variety', 'ب').ok === true);
}

console.log('=== ۷) مرزهایی که نباید شکسته شوند ===');
{
  const p3 = fs.readFileSync('src/03_Producer.gs', 'utf8');
  const p14 = fs.readFileSync('src/14_Special.gs', 'utf8');
  const p5 = fs.readFileSync('src/05_Setup.gs', 'utf8');

  ok('۷.۱ دروازه در تولیدِ «از همه جا» هست', /calGate_\(ENRICH_SHOW_VARIETY/.test(p3));
  ok('۷.۲ و در درس‌نامه', /calGate_\(ENRICH_SHOW_SPECIAL/.test(p14));
  ok('۷.۳ فقط وقتی manual نیست', /if \(!opt\.manual\)[\s\S]{0,400}calGate_\(ENRICH_SHOW_VARIETY/.test(p3));
  ok('۷.۴ اجرای دستیِ منو با manual صدا زده می‌شود',
     /produceEpisode\(\{ manual: true \}\)/.test(p5) &&
     /produceSpecialEpisode\(\{ manual: true \}\)/.test(p5));
  // ادامهٔ کارِ نیمه‌تمام هرگز نباید از دروازه رد شود
  /* ۸.۵۴ بدنهٔ ادامه را با شاهدِ اجرا (`runEnter_`) پوشاند؛ ادعا همان است — ادامه
     مستقیم به صداگذاری می‌رود و هیچ دروازه‌ای نمی‌پرسد — پس بدنه سنجیده می‌شود، نه شکلِ یک‌خطی. */
  const contBody = (p3.match(/function produceEpisodeContinue\(\)\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
  ok('۷.۵ ادامهٔ صداگذاری از دروازه رد نمی‌شود',
     /return renderAudioStep_\(\);/.test(contBody) && !/calGate_/.test(contBody));
  ok('۷.۶ اگر تقویم بترکد، تولید ادامه می‌یابد — سکوتِ ناخواسته بدتر است',
     /catch \(eCal\)[\s\S]{0,120}logLine_/.test(p3));
}

console.log('=== ۸) دیده‌شدن در وضعیت ===');
{
  const st = calStatus_();
  ok('۸.۱ همهٔ برنامه‌ها در وضعیت می‌آیند', st.shows.length >= 2);
  const v = st.shows.filter(s => s.key === 'variety')[0];
  ok('۸.۲ با آخرین تصمیمشان', !!v && v.last.length > 0, v && v.last);
  const p8 = fs.readFileSync('src/08_Health.gs', 'utf8');
  ok('۸.۳ و کلیدِ calendar در _STATUS.json هست', /calendar:.*calStatus_\(\)/.test(p8));
}

console.log('=== ۹) تقویم از داخلِ تختهٔ مجموعه‌ها ===');
{
  /* خواستهٔ صاحبِ برنامه: تقویم باید ذیلِ همان جایی باشد که مجموعه‌ها را
   * مدیریت می‌کند، نه گزینه‌ای جدا در منو.
   *
   * و نگرانیِ صریحش: «نکنه از ظاهر فکر کنم درسته ولی پر از باگ باشه».
   * پس اینجا *رفتار* سنجیده می‌شود نه ظاهر: پس از هر ذخیره، خودِ دروازه —
   * همان calGate_ که سنجه‌های بالا داشت — پرسیده می‌شود.
   */
  const hubSS = getHub_();
  const oldT = hubSS.getSheetByName(CFG.CAL_TAB);
  if (oldT) hubSS.deleteSheet(oldT);

  const d0 = calBoardData_();
  ok('۹.۱ تخته همان بار اول ردیفِ هر دو برنامه را می‌سازد',
     d0.shows.length === 2, JSON.stringify(d0.shows.map(s => s.key)));
  ok('۹.۲ و پیش‌فرض: روشن، با هر هفت روز تیک‌خورده',
     d0.shows.every(s => s.on === true && s.allDays === true &&
                    s.days.length === 7 && s.days.every(Boolean)),
     JSON.stringify(d0.shows[0]));

  const k = d0.shows[0].key, nm = d0.shows[0].name;
  const ALL = FA_WEEKDAYS.map(() => true);

  calBoardSave_(k, false, ALL, '');
  ok('۹.۳ خاموش‌کردن از تخته، دروازه را می‌بندد',
     calGate_(k, nm).ok === false, calGate_(k, nm).why);
  ok('۹.۴ و برنامهٔ دیگر دست‌نخورده می‌ماند',
     calGate_(d0.shows[1].key, d0.shows[1].name).ok === true);

  calBoardSave_(k, true, ALL, '');
  ok('۹.۵ روشن‌کردن دوباره، از سر می‌گیرد', calGate_(k, nm).ok === true);
  ok('۹.۶ و هفت تیک به «همه» تبدیل می‌شود، نه فهرستِ هفت‌تایی',
     calBoardData_().shows.filter(s => s.key === k)[0].allDays === true);

  const today = calToday_();
  const idx = FA_WEEKDAYS.indexOf(today.weekday);
  calBoardSave_(k, true, FA_WEEKDAYS.map((_, i) => i === idx), '');
  ok('۹.۷ فقط روزِ امروز تیک بخورد → ساخته می‌شود', calGate_(k, nm).ok === true);
  const not = FA_WEEKDAYS.map((_, i) => i !== idx);
  calBoardSave_(k, true, not, '');
  const g = calGate_(k, nm);
  ok('۹.۸ امروز تیک نخورده باشد → تعطیل', g.ok === false, g.why);
  ok('۹.۹ و تیک‌ها همان‌طور که ذخیره شده‌اند برمی‌گردند — نه بیشتر نه کمتر',
     JSON.stringify(calBoardData_().shows.filter(s => s.key === k)[0].days) ===
     JSON.stringify(not));

  // مرزی که مبهم بود: هیچ روزی تیک نخورده
  const r0 = calBoardSave_(k, true, FA_WEEKDAYS.map(() => false), '');
  ok('۹.۱۰ «روشن ولی هیچ روزی» صریحاً به خاموش تبدیل می‌شود',
     r0.on === false && /خاموش/.test(r0.note), JSON.stringify(r0));
  ok('۹.۱۱ و دروازه هم همان را می‌گوید', calGate_(k, nm).ok === false);

  // استثناها از همان کادر
  const jy = Math.floor(today.j / 10000), jm = Math.floor(today.j / 100) % 100,
        jd = today.j % 100;
  calBoardSave_(k, true, ALL, jy + '/' + jm + '/' + jd + ' = تعطیل');
  ok('۹.۱۲ استثنای امروز از کادرِ تخته اثر می‌گذارد', calGate_(k, nm).ok === false);
  ok('۹.۱۳ و متنش سالم برمی‌گردد',
     calBoardData_().shows.filter(s => s.key === k)[0].exceptions.indexOf('تعطیل') !== -1);
  calBoardSave_(k, true, ALL, '');
  ok('۹.۱۴ و برداشتنش هم اثر می‌گذارد', calGate_(k, nm).ok === true);

  // پادکستِ آینده هنوز خودبه‌خود می‌آید
  calGate_('podcast-1407', 'برنامهٔ ۱۴۰۷');
  ok('۹.۱۵ برنامهٔ ناشناخته خودش در تخته پیدا می‌شود',
     calBoardData_().shows.filter(s => s.key === 'podcast-1407').length === 1);

  // و پوستهٔ تخته
  const u = uiCalSave(k, false, ALL, '');
  ok('۹.۱۶ uiCalSave پیامِ خواندنی می‌دهد', u.ok === true && /متوقف/.test(u.message),
     u.message);
  ok('۹.۱۷ و واقعاً اثر گذاشته', calGate_(k, nm).ok === false);
  const bad = uiCalSave(null, true, null, null);
  ok('۹.۱۸ ورودیِ خراب پنجره را نمی‌ترکاند', bad && typeof bad.ok === 'boolean',
     JSON.stringify(bad));
  uiCalSave(k, true, ALL, '');
  ok('۹.۱۹ و در پایان همه‌چیز به حالِ سالم برگشت', calGate_(k, nm).ok === true);
}

console.log('\n══ ۸) روزی یک قسمتِ تازه — و تلاشِ دوباره‌ای که بی‌حافظه بود ══');
/* ══ ۲۳ سپتامبر، دو قسمتِ «از همه جا از همه رنگ» ══
   ۴۹ ساعتِ ۰۷:۲۱ تمام شد و ۰۷:۲۳ قسمتِ ۵۰ از نو نوشته شد — و قسمتِ دوم
   **بی غنی‌سازی** بود (مهلتش نبود)، ۵:۲۵ در برابرِ ۱۰:۲۷.

   علت: `produceEpisodeRetry` هیچ حافظه‌ای ندارد. قفل که گرفته بود یک
   تلاشِ دوباره زمان‌بندی شد؛ تا آن تلاش رسید `PK.PENDING` خالی بود، و
   خالی بودنِ آن برای `produceEpisode` یعنی «قسمتِ تازه بساز».

   این سنجه‌ها **اجرا** می‌کنند، نه اینکه متن را بخوانند. */
{
  const P = global.__PROPS;
  const clearMade = () => {
    for (const k of Object.keys(P)) {
      if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
    }
  };
  clearMade();
  ok('۸.۱ روزِ خالی یعنی هنوز ساخته نشده',
     epMadeToday_(ENRICH_SHOW_VARIETY) === false);

  epMarkMade_(ENRICH_SHOW_VARIETY);
  ok('۸.۲ پس از مُهر، همان برنامه «امروز ساخته شده» است',
     epMadeToday_(ENRICH_SHOW_VARIETY) === true);
  ok('۸.۳ ولی برنامهٔ دیگر دست‌نخورده می‌مانَد',
     epMadeToday_(ENRICH_SHOW_SPECIAL) === false,
     'وگرنه یک مُهر هر دو پادکست را می‌خواباند');

  /* ══ ۸.۳-ب — جهتی که ۷٫۴۴ نسنجید و ۲۴ سپتامبر هزینه‌اش را داد ══
     سنجهٔ ۸.۳ می‌پرسید «آیا مُهرِ یکی، دیگری را هم خوابانده؟» — یعنی
     مثبتِ کاذب. زیانِ واقعی **منفیِ کاذب** بود: مُهرِ دومی، مُهرِ اولی
     را پاک می‌کرد، چون هر دو در یک ویژگی می‌نشستند. ترتیبِ تریگرها
     (۰۴:۰۰ و ۰۵:۰۰) یعنی تا ساعتِ هفت خانه `special|…` بود، و آن صبح
     «از همه جا از همه رنگ» دو قسمت داد: ۵۱ در ۰۷:۱۵ و ۵۲ در ۰۷:۵۲.
     سنجهٔ کهنه سبز بود — **یک ادعا می‌تواند خوانشِ غلط را به همان
     محکمی قفل کند که خوانشِ درست را** (۷٫۴۶). */
  epMarkMade_(ENRICH_SHOW_SPECIAL);
  ok('۸.۳-ب و مُهرِ برنامهٔ دوم، مُهرِ اولی را پاک نمی‌کند',
     epMadeToday_(ENRICH_SHOW_VARIETY) === true &&
     epMadeToday_(ENRICH_SHOW_SPECIAL) === true,
     'مُهری که دو برنامه در آن شریک باشند، مُهرِ هیچ‌کدام نیست (۵٫۹۶)');

  /* مُهرِ دیروز نباید امروز را ببندد. */
  clearMade();
  P[PK.EP_MADE_DAY + '_' + ENRICH_SHOW_VARIETY] = ENRICH_SHOW_VARIETY + '|2000-01-01';
  ok('۸.۴ مُهرِ روزِ دیگر امروز را نمی‌بندد',
     epMadeToday_(ENRICH_SHOW_VARIETY) === false);

  /* و حالا از **خودِ دروازه** بپرس. */
  delete P[PK.PENDING];
  epMarkMade_(ENRICH_SHOW_VARIETY);
  const r = produceEpisode();
  ok('۸.۵ مسیرِ خودکار قسمتِ دومِ امروز را نمی‌سازد',
     r && r.ok === false && r.reason === 'already-today',
     'گرفت: ' + JSON.stringify(r));

  /* ۸.۵-ب همان، ولی پس از آنکه درس‌نامه هم مُهر زده — یعنی دقیقاً
     وضعیتِ ساعتِ هفتِ صبح. این سنجه است که ۲۴ سپتامبر را می‌گرفت. */
  delete P[PK.PENDING];
  epMarkMade_(ENRICH_SHOW_SPECIAL);
  const r2 = produceEpisode();
  ok('۸.۵-ب و پس از مُهرِ درس‌نامه هم همچنان نمی‌سازد',
     r2 && r2.ok === false && r2.reason === 'already-today',
     'گرفت: ' + JSON.stringify(r2 && r2.reason) +
     ' — این همان حالتی است که صبحِ ۲۴ سپتامبر دو قسمت ساخت');

  /* و درِ صاحبِ برنامه باز می‌مانَد — همان قاعدهٔ `calGate_`. */
  const rm = produceEpisode({ manual: true });
  ok('۸.۶ ولی اجرای دستی از این نگهبان رد می‌شود',
     !(rm && rm.reason === 'already-today'),
     'گرفت: ' + JSON.stringify(rm && rm.reason));

  /* ══ ۸.۸ — خانهٔ مشترکِ کدِ قبلی، در روزِ نصب ══
     موتور می‌تواند وسطِ روز نصب شود (۷٫۴۶ ساعتِ ۰۹:۴۳). برنامه‌ای که
     همان روز و با کدِ قبلی مُهر خورده، خانهٔ تازه‌اش خالی است. */
  clearMade();
  const today8 = String(nowStr_()).slice(0, 10);
  P[PK.EP_MADE_DAY] = ENRICH_SHOW_SPECIAL + '|' + today8;
  ok('۸.۸ مُهرِ خانهٔ مشترکِ کدِ قبلی همچنان شمرده می‌شود',
     epMadeToday_(ENRICH_SHOW_SPECIAL) === true);
  ok('۸.۸-ب ولی فقط برای برنامهٔ خودش',
     epMadeToday_(ENRICH_SHOW_VARIETY) === false,
     'مقدارِ یک برنامه نباید برای برنامهٔ دیگر «ساخته شده» معنی بدهد');
  epMarkMade_(ENRICH_SHOW_VARIETY);
  ok('۸.۸-پ و خانهٔ مشترک پاک نمی‌شود — وگرنه مُهرِ آن یکی می‌رود',
     epMadeToday_(ENRICH_SHOW_SPECIAL) === true &&
     epMadeToday_(ENRICH_SHOW_VARIETY) === true,
     'همان سوراخ، از درِ دیگر');
  clearMade();
  delete P[PK.EP_MADE_DAY];
  /* ۹.۵۹: ۱۹ اکتبر — مُهرِ ۰۵:۰۲، اجرای کشته‌شده پیش از نوشتن، و ۰۸:۰۰ «امروز ساخته شده». */
  const spN = P[PK.SP_EP_NUM], spP = P[PK.SP_PENDING];
  P[PK.SP_EP_NUM] = '75'; delete P[PK.SP_PENDING];
  epMarkMade_(ENRICH_SHOW_SPECIAL, 76);
  ok('۸.۹ مُهر با شماره، ولی قسمتِ ۷۶ نه نوشته شد نه در جریان ⇒ «ساخته نشده» — درس‌نامهٔ آن روز ساخته می‌شود',
     epMadeToday_(ENRICH_SHOW_SPECIAL) === false);
  P[PK.SP_PENDING] = '{"ep":76}';
  ok('۸.۹-ب همان مُهر با قسمتِ در جریان ⇒ «ساخته شده» (ادامه کارِ PENDING است، دومی نه)', epMadeToday_(ENRICH_SHOW_SPECIAL) === true);
  delete P[PK.SP_PENDING]; P[PK.SP_EP_NUM] = '76';
  ok('۸.۹-پ شماره ثبت شده ⇒ «ساخته شده»', epMadeToday_(ENRICH_SHOW_SPECIAL) === true);
  ok('۸.۹-ت هر دو درِ ساخت شماره را در مُهر می‌گذارند',
     /epMarkMade_\(ENRICH_SHOW_SPECIAL, epNum\)/.test(fs.readFileSync('src/14_Special.gs', 'utf8')) &&
     /epMarkMade_\(ENRICH_SHOW_VARIETY, epNum\)/.test(fs.readFileSync('src/03_Producer.gs', 'utf8')));
  if (spN === undefined) delete P[PK.SP_EP_NUM]; else P[PK.SP_EP_NUM] = spN;
  if (spP === undefined) delete P[PK.SP_PENDING]; else P[PK.SP_PENDING] = spP;
  clearMade();
}
/* و قرینه‌اش در درس‌نامه — باگی که در یکی از دو قرینه پیدا شود، در هر دو
   درست می‌شود (۵٫۹۵). این سنجه از متن می‌پرسد چون اجرای کاملِ درس‌نامه
   مجموعه و مکان‌نما می‌خواهد؛ ولی خودِ `epMadeToday_` بالا اجرا شد. */
ok('۸.۷ درس‌نامه هم همین نگهبان را دارد',
   /epMadeToday_\(ENRICH_SHOW_SPECIAL\)/.test(
     fs.readFileSync('src/14_Special.gs', 'utf8')),
   'وگرنه فردا همان دو قسمت برای درس‌نامه تکرار می‌شود');

console.log('\n══ ۸-ب) قسمتی که امروز ساخته نشد، خودش جبران می‌شود (۹.۶۰) ══');
{
  /* ۱۹ اکتبر: مُهرِ «ساخته شد» بی‌شماره (کدِ قدیم)، هیچ ردیفی با تاریخِ امروز در تبِ درس‌نامه، و پیامِ ناظر «از منو بزنید». */
  const P = global.__PROPS;
  const td = '2026-10-19';
  const kSpL = P[PK.SP_LAST], kEpL = P[PK.EP_LAST];
  P[PK.SP_LAST] = JSON.stringify({ episode: 75, at: '2026-10-18 08:44' });     // دیروز
  P[PK.EP_LAST] = JSON.stringify({ episode: 77, at: '2026-10-19 07:21' });     // امروز
  for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
  delete P[PK.SP_PENDING]; delete P[PK.PENDING];
  P[PK.EP_MADE_DAY + '_' + ENRICH_SHOW_SPECIAL] = ENRICH_SHOW_SPECIAL + '|' + td;   // مُهرِ بی‌شمارهٔ کدِ قدیم
  global.__TRIGGERS.length = 0;
  const kNow = global.nowStr_; global.nowStr_ = () => td + ' 11:40';
  const early = epCatchUp_({ hour: 8, today: td });
  ok('۸-ب.۱ پیش از «ساعتِ برنامه + ۱» هیچ کاری نمی‌کند', early.length === 0 && global.__TRIGGERS.length === 0);
  const r1 = epCatchUp_({ hour: 11, today: td });
  const fns = global.__TRIGGERS.map(t => t.getHandlerFunction());
  ok('۸-ب.۲ درس‌نامهٔ بی‌قسمتِ امروز ⇒ مُهرِ بی‌پشتوانه برداشته و تلاشِ دوباره خودش زمان‌بندی شد', r1.length === 1 &&
     r1[0].show === ENRICH_SHOW_SPECIAL && r1[0].stamped === true && fns.indexOf('produceSpecialEpisodeRetry') !== -1 &&
     epMadeToday_(ENRICH_SHOW_SPECIAL) === false, JSON.stringify(r1) + ' ' + JSON.stringify(fns));
  ok('۸-ب.۳ «از همه جا» که قسمتِ امروزش تحویل شده دست نمی‌خورد — دومی ساخته نمی‌شود', fns.indexOf('produceEpisodeRetry') === -1);
  epCatchUp_({ hour: 12, today: td }); epCatchUp_({ hour: 13, today: td });
  const nRetry = global.__TRIGGERS.filter(t => t.getHandlerFunction() === 'produceSpecialEpisodeRetry').length;
  ok('۸-ب.۴ سقفِ روزانه: اجرایی که هر بار می‌میرد چرخه نمی‌شود', String(P[PK.EP_MADE_DAY + '_cu_' + ENRICH_SHOW_SPECIAL]) === td + '|2' && nRetry === 1,
     String(P[PK.EP_MADE_DAY + '_cu_' + ENRICH_SHOW_SPECIAL]));
  P[PK.SP_PENDING] = '{"ep":76}';
  delete P[PK.EP_MADE_DAY + '_cu_' + ENRICH_SHOW_SPECIAL]; global.__TRIGGERS.length = 0;
  ok('۸-ب.۵ قسمتِ در جریان ⇒ کارِ جبران نیست (ادامه‌اش با epStallKick_)', epCatchUp_({ hour: 11, today: td }).length === 0);
  delete P[PK.SP_PENDING];
  ok('۸-ب.۶ سیم: ساعتیِ همیشگی صدایش می‌زند', /epCatchUp_\(\)/.test(String(vbrCollectHourly)));
  ok('۸-ب.۷ ساعتی است، پس هاب را باز نمی‌کند — شاهد از Properties', !/getHub_/.test(String(epCatchUp_)));
  delete P[PK.SP_LAST]; delete P[PK.EP_LAST]; delete P[PK.EP_MADE_DAY + '_cu_' + ENRICH_SHOW_SPECIAL]; global.__TRIGGERS.length = 0;
  ok('۸-ب.۸ بی هیچ قسمتِ تحویل‌شدهٔ ثبت‌شده، داوری نمی‌کند', epCatchUp_({ hour: 11, today: td }).length === 0 && global.__TRIGGERS.length === 0);
  /* ۸-ب.۹ (۱۷.۰): ۴ نوامبر — سه دستهٔ علمی پس از دروازه «کم» خوردند، سقفِ ۲ تمام شد و دستهٔ چهارم هرگز امتحان نشد.
     هر دستهٔ کنارگذاشتهٔ امروز یک نوبتِ اضافه می‌دهد؛ بی دستهٔ کنارگذاشته همان سقفِ ۲. */
  {
    P[PK.SP_LAST] = JSON.stringify({ episode: 93, at: td + ' 08:51' });            // درس‌نامهٔ امروز ساخته شد
    P[PK.EP_LAST] = JSON.stringify({ episode: 92, at: '2026-10-18 07:54' });       // «از همه جا»ی امروز نه
    for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
    delete P[PK.PENDING]; delete P[PK.SP_PENDING]; delete P[PK.VG_SKIP];
    const runs = () => { const r = []; for (const h of [9, 10, 11, 12, 13, 14, 15]) r.push(epCatchUp_({ hour: h, today: td }).length); return r.reduce((a, b) => a + b, 0); };
    global.__TRIGGERS.length = 0;
    const plain = runs();
    ok('۸-ب.۹-الف بی دستهٔ کنارگذاشته ⇒ همان سقفِ ۲', plain === 2, String(plain));
    for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
    P[PK.VG_SKIP] = JSON.stringify({ day: td, cats: ['علمی و آموزشی', 'روانشناسی و رشد فردی', 'فرهنگی، تاریخی و ادبی'] });
    const more = runs();
    ok('۸-ب.۹-ب سه دستهٔ کنارگذاشته ⇒ ۵ نوبت، تا دستهٔ چهارم هم امتحان شود', more === 5, String(more));
    P[PK.VG_SKIP] = JSON.stringify({ day: td, cats: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] });
    for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
    const capped = runs();
    ok('۸-ب.۹-ج سقفِ اضافه طولِ قفلِ دسته است، نه بی‌نهایت', capped === 2 + (CFG.CAT_LOCK || []).length, String(capped));
    delete P[PK.VG_SKIP];
  }
  if (kSpL === undefined) delete P[PK.SP_LAST]; else P[PK.SP_LAST] = kSpL;
  if (kEpL === undefined) delete P[PK.EP_LAST]; else P[PK.EP_LAST] = kEpL;
  global.nowStr_ = kNow; global.__TRIGGERS.length = 0;
  for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
}

console.log('\n══ ۹) شبی که کشته شد — نشانه‌ای که از کشته‌شدن جان به در ببرد ══');
/* ══ ۲۱ تا ۲۳ سپتامبر ══
   از بلوکِ «اثر انگشتِ معنایی» به بعد هیچ‌چیز اجرا نشد — نه اثر انگشت،
   نه انتشارِ یوتیوب، نه داوریِ ارجاع‌ها. و `nightStarve` هر روز می‌گفت
   «هر شب فهرست تا آخر می‌رود».

   چرا دروغ نمی‌گفت و باز هم غلط بود: اپس‌اسکریپت اجرا را سرِ شش دقیقه
   **می‌کُشد**، و همان کُشتن `nightEnd_` را هم می‌کُشد — یعنی تنها
   شاهدی که `nightStarve` از آن تغذیه می‌کند، دقیقاً در حالتی که لازم
   است نوشته نمی‌شود. نشانه باید **پیش از** کار نوشته شود. */
{
  const P = global.__PROPS;
  delete P[PK.NIGHT_AT];
  ok('۹.۱ بی هیچ ضربانی، ادعایی هم نیست', nightDeath_().died === false);

  // شبِ امروز، وسطِ کار: هنوز مرگ نیست — ممکن است ادامه داشته باشد.
  nightAtSave_('اثر انگشتِ معنایی');
  ok('۹.۲ شبِ جاری «مُرده» شمرده نمی‌شود', nightDeath_().died === false,
     'وگرنه هر شب وسطِ کار یک هشدارِ دروغ می‌داد');

  // همان ضربان، ولی مالِ روزی گذشته و بی «پایان» ⇒ آن شب مُرد.
  P[PK.NIGHT_AT] = JSON.stringify(
    { day: 'روزِ-گذشته', at: 'اثر انگشتِ معنایی', ts: '2026-09-23 02:46' });
  const d = nightDeath_();
  ok('۹.۳ شبِ گذشته‌ای که به «پایان» نرسیده، مُرده است',
     d.died === true && d.at === 'اثر انگشتِ معنایی',
     'گرفت: ' + JSON.stringify(d));

  /* ══ و «پایان» را **خودِ موتور** باید بنویسد ══
     اولش اینجا با دست `at: 'پایان'` گذاشته بودم و سنجه سبز ماند حتی
     وقتی آن سطر را از `nightEnd_` برداشتم — یعنی حالتی را می‌سنجید که
     سیستمِ واقعی شاید هرگز نسازد (درسِ ۷٫۲۲). پس از خودِ `nightEnd_`
     پرسیده می‌شود. */
  delete P[PK.NIGHT_AT];
  _nightMore = '';                       // یعنی فهرست تا آخر رفت
  nightEnd_(0);
  const done = JSON.parse(P[PK.NIGHT_AT] || 'null');
  ok('۹.۴ پایانِ سالم را خودِ `nightEnd_` مُهر می‌زند',
     !!done && done.at === 'پایان',
     'گرفت: ' + JSON.stringify(done));

  // و آن مُهر، فردا مرگ گزارش نمی‌کند.
  P[PK.NIGHT_AT] = JSON.stringify(
    { day: 'روزِ-گذشته', at: done && done.at, ts: '2026-09-23 02:46' });
  ok('۹.۴-ب و شبی که تا آخر رفت، فردا مرگ نیست',
     nightDeath_().died === false,
     'وگرنه هر شبِ سالم هم هشدار می‌داد — همان هشداری که نادیده‌اش می‌گیرند');
  delete P[PK.NIGHT_AT];
}
/* و ضربان باید **پیش** از کار نوشته شود، نه پس از آن: بلوکی که وقت را
   خورد و اجرا را به کشتن داد، اگر پس از کار ثبت شود هرگز ثبت نمی‌شود. */
ok('۹.۵ ضربان پیش از کار نوشته می‌شود، نه پس از آن', (function () {
   const src = fs.readFileSync('src/21_SelfUpdate.gs', 'utf8');
   const i = src.indexOf('if (nightLeft_() >= needMs) {');
   if (i < 0) return false;
   const body = src.slice(i, i + 400);
   return body.indexOf('nightAtSave_(what)') !== -1 &&
          body.indexOf('nightAtSave_(what)') < body.indexOf('return true');
 })(), 'وگرنه نشانه فقط وقتی هست که لازمش نداریم');


/* ══ ۹.۲۰ شبی که ۰۲:۴۶ کشته شد، ساعتِ ۱۰ِ **همان روز** دیده می‌شود (۸.۴۴) ══
   تا ۸.۴۳ «همان روز ⇒ هنوز در جریان» بود. تنها پرسنده وارسیِ سلامتِ ۱۰:۰۰
   همان روز است و تا ۱۰ِ فردا شبِ تازه ضربان را رونویسی کرده — پس `died`
   هرگز true نمی‌شد. ۵ اکتبر همان ایمیل «❌ اجرای ناتمام: selfUpdateDaily» و
   «هر شب فهرست تا آخر می‌رود» را کنارِ هم داشت.
   حالت را **خودِ موتور** می‌سازد (`nightAtSave_`)، و فقط ساعتش را عقب
   می‌بریم — روزش همان است که موتور نوشت، یعنی همان چیزی که قاعدهٔ قدیم
   «در جریان» می‌خواند (۷٫۲۲: حالتی که تولید واقعاً می‌سازد). */
{
  const P = global.__PROPS;
  const ago = (min) => Utilities.formatDate(new Date(Date.now() - min * 60000),
                                            CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
  delete P[PK.NIGHT_AT];
  nightAtSave_('اثر انگشتِ معنایی');
  const v = JSON.parse(P[PK.NIGHT_AT]);
  const lim = Number(CFG.NIGHT_DEATH_MIN) || 40;
  v.ts = ago(lim + 400);                         // ۰۲:۴۱ در برابرِ ۱۰:۰۹
  P[PK.NIGHT_AT] = JSON.stringify(v);
  const d6 = nightDeath_();
  ok('۹.۲۰ شبِ امروز که ساعت‌ها پیش ایستاد و به «پایان» نرسید، مُرده است',
     d6.died === true && d6.day === nightDay_() && d6.at === 'اثر انگشتِ معنایی',
     'گرفت: ' + JSON.stringify(d6));

  // و کمی پیش (کمتر از آستانه) هنوز «در جریان» است — ادامه‌ها یک دقیقه فاصله دارند.
  v.ts = ago(Math.max(1, lim - 20));
  P[PK.NIGHT_AT] = JSON.stringify(v);
  ok('۹.۲۰-ب ضربانِ تازه هنوز «در جریان» است', nightDeath_().died === false);

  /* ۹.۲۱ شبی که **خودش** سرِ سقفِ اجراها ایستاد، کشته نشده — `nightStarve`
     می‌گویدش. مهر را خودِ `nightEnd_` می‌زند، نه دست. */
  delete P[PK.NIGHT_AT];
  const keepMax = CFG.NIGHT_MAX_RUNS;
  CFG.NIGHT_MAX_RUNS = 1;
  _nightMore = 'بلوکی که نرسید';
  nightEnd_(0);
  CFG.NIGHT_MAX_RUNS = keepMax; _nightMore = '';
  const capd = JSON.parse(P[PK.NIGHT_AT] || 'null');
  ok('۹.۲۱ ایستادن سرِ سقفِ اجراها مهرِ «پایان» دارد',
     !!capd && capd.at.indexOf('پایان') === 0, 'گرفت: ' + JSON.stringify(capd));
  capd.ts = ago(lim + 400); P[PK.NIGHT_AT] = JSON.stringify(capd);
  ok('۹.۲۱-ب و فردا صبح «کشته شد» خوانده نمی‌شود', nightDeath_().died === false);
  nightStarveSave_({});

  /* ۹.۲۲ و جملهٔ سالمِ `nightStarve` طرفِ دروغِ تناقض نمی‌شود. */
  delete P[PK.NIGHT_AT];
  nightAtSave_('اثر انگشتِ معنایی');
  const v7 = JSON.parse(P[PK.NIGHT_AT]); v7.ts = ago(lim + 400);
  P[PK.NIGHT_AT] = JSON.stringify(v7);
  const line7 = String(nightStarveStatus_().line || '');
  ok('۹.۲۲ شبِ کشته‌شده با «هر شب فهرست تا آخر می‌رود» گزارش نمی‌شود',
     line7.indexOf('تا آخر می‌رود') === -1 && line7.indexOf('اثر انگشتِ معنایی') !== -1,
     line7);
  delete P[PK.NIGHT_AT];
  ok('۹.۲۲-ب بی ضربانِ کشته، همان جملهٔ سالم', /تا آخر می‌رود/.test(String(nightStarveStatus_().line || '')));
}

console.log('\n══ ۱۰) ۱۹.۷ — روزهای هفته دقیق، جبران در روزِ تعطیل، و هشدارِ «N ساعت پیش» ══');
{
  /* ۱۰.۱ «شنبه» درونِ «دوشنبه» است: indexOf شنبه را روزِ تولید می‌دید. */
  ok('۱۰.۱ «یکشنبه، سه‌شنبه» شنبه را روزِ تولید نمی‌کند', calDayOk_('یکشنبه، سه‌شنبه', 'شنبه') === false &&
     calDayOk_('یکشنبه، سه‌شنبه', 'یکشنبه') === true && calDayOk_('یکشنبه، سه‌شنبه', 'سه‌شنبه') === true);
  const pat = 'شنبه، دوشنبه، چهارشنبه، جمعه';
  const want = { 'شنبه': true, 'یکشنبه': false, 'دوشنبه': true, 'سه‌شنبه': false, 'چهارشنبه': true, 'پنجشنبه': false, 'جمعه': true };
  ok('۱۰.۲ الگوی یک‌روزدرمیان: هر هفت روز درست', FA_WEEKDAYS.every(w => calDayOk_(pat, w) === want[w]),
     FA_WEEKDAYS.map(w => w + ':' + calDayOk_(pat, w)).join(' '));
  ok('۱۰.۳ «پنج شنبه»/«سه شنبه» با فاصله هم شناخته می‌شوند، و «همه»/خالی یعنی همه',
     calDayOk_('پنج شنبه', 'پنجشنبه') && calDayOk_('سه شنبه', 'سه‌شنبه') && !calDayOk_('پنج شنبه', 'شنبه') &&
     calDayOk_('همه', 'جمعه') && calDayOk_('', 'جمعه'));
  /* ۱۰.۴ تخته همان را نشان می‌دهد — وگرنه ذخیرهٔ بعدیِ تخته تیکِ ناخواسته را واقعی می‌کرد. */
  const kOn = sh().getRange(rowOf('variety'), CC.ON).getValue(), kDays = sh().getRange(rowOf('variety'), CC.DAYS).getValue();
  setCell('variety', CC.ON, 'بله'); setCell('variety', CC.DAYS, 'دوشنبه');
  const bd = calBoardData_().shows.filter(x => x.key === 'variety')[0];
  ok('۱۰.۴ تخته: «دوشنبه» فقط دوشنبه را تیک می‌زند، نه شنبه', bd && bd.days.filter(Boolean).length === 1 &&
     bd.days[FA_WEEKDAYS.indexOf('دوشنبه')] === true && bd.days[FA_WEEKDAYS.indexOf('شنبه')] === false, JSON.stringify(bd && bd.days));
  /* ۱۰.۵ رفت‌وبرگشتِ تخته الگو را عوض نمی‌کند. */
  const ticks = FA_WEEKDAYS.map(w => want[w]);
  calBoardSave_('variety', true, ticks, '');
  const bd2 = calBoardData_().shows.filter(x => x.key === 'variety')[0];
  ok('۱۰.۵ ذخیره و خواندنِ دوبارهٔ تخته همان چهار روز را می‌دهد', JSON.stringify(bd2.days) === JSON.stringify(ticks),
     String(sh().getRange(rowOf('variety'), CC.DAYS).getValue()));

  /* ۱۰.۶ جبران در روزِ تعطیل: دروازه «تعطیل» گفته ⇒ نه تلاش، نه ایمیل. */
  const P = global.__PROPS, td = calToday_().iso;
  const offDay = FA_WEEKDAYS.filter(w => w !== today.weekday)[0];
  setCell('variety', CC.DAYS, offDay);
  const g = calGate_('variety', 'از همه جا از همه رنگ');
  ok('۱۰.۶ دروازه امروز «تعطیل» و تصمیم در Properties', g.ok === false && calOffToday_('variety', td) === true, g.why);
  P[PK.EP_LAST] = JSON.stringify({ episode: 90, at: '2000-01-01 07:00' });
  for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
  delete P[PK.PENDING]; delete P[PK.SP_PENDING]; delete P[PK.SP_LAST];
  global.__TRIGGERS.length = 0;
  const kNow = global.nowStr_; global.nowStr_ = () => td + ' 11:40';
  const r = epCatchUp_({ hour: 11, today: td });
  ok('۱۰.۷ روزِ تعطیل ⇒ «از همه جا» جبران نمی‌شود و تریگری ساخته نمی‌شود', r.length === 0 &&
     !global.__TRIGGERS.some(t => t.getHandlerFunction() === 'produceEpisodeRetry'), JSON.stringify(r));
  /* ۱۰.۸ همان روز اگر تقویم «ساخته شد» گفته بود، جبران مثلِ قبل می‌رود — درمان فقط روزِ تعطیل را می‌بیند. */
  setCell('variety', CC.DAYS, 'همه'); calGate_('variety', 'از همه جا از همه رنگ');
  for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
  global.__TRIGGERS.length = 0;
  const r2 = epCatchUp_({ hour: 11, today: td });
  ok('۱۰.۸ روزِ تولیدِ بی‌قسمت ⇒ جبران همچنان راه می‌افتد', r2.length === 1 && r2[0].show === 'variety', JSON.stringify(r2));
  global.nowStr_ = kNow; global.__TRIGGERS.length = 0;
  for (const k of Object.keys(P)) if (k.indexOf(PK.EP_MADE_DAY) === 0) delete P[k];
  delete P[PK.EP_LAST];

  /* ۱۰.۹ روزهای تعطیل از فردای آخرین قسمت تا امروز شمرده می‌شوند. */
  const twoAgo = new Date().getTime() - 2 * 86400000;
  setCell('variety', CC.DAYS, 'همه');
  ok('۱۰.۹ «همه» ⇒ صفر روزِ تعطیل', calOffDaysSince_(hub, 'variety', twoAgo) === 0);
  setCell('variety', CC.ON, 'خیر');
  ok('۱۰.۱۰ خاموش ⇒ هر دو روزِ پس از آخرین قسمت (دیروز و امروز) تعطیل', calOffDaysSince_(hub, 'variety', twoAgo) === 2,
     String(calOffDaysSince_(hub, 'variety', twoAgo)));
  ok('۱۰.۱۱ برنامه‌ای که ردیف ندارد ⇒ صفر (رفتارِ پیشین)', calOffDaysSince_(hub, 'no-such-show', twoAgo) === 0);
  ok('۱۰.۱۲ سیم: هر دو هشدارِ «N ساعت پیش» در سلامت تقویم را می‌پرسند',
     /calOffDaysSince_\([^)]*'variety', epMs\)/.test(fs.readFileSync('src/08_Health.gs', 'utf8')) &&   // healthCheck در منو پیچیده می‌شود ⇒ از متن
     /calOffDaysSince_\(null, 'special'/.test(String(specialProblems_)));

  /* ۱۰.۱۳ اجرای واقعیِ هشدار: درس‌نامهٔ ۴۰ ساعت پیش. */
  const kSpOn = sh().getRange(rowOf('special'), CC.ON).getValue(), kSpDays = sh().getRange(rowOf('special'), CC.DAYS).getValue();
  const spSt = (h) => ({ special: { enabled: true, series: 3, episodes: 10, lastMail: 'ارسال شد', lastTg: '',
                                    lastAt: Utilities.formatDate(new Date(new Date().getTime() - h * 3600000), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm') } });
  const has = (arr) => arr.some(x => /ساعت پیش بوده/.test(x));
  setCell('special', CC.ON, 'بله'); setCell('special', CC.DAYS, 'همه');
  ok('۱۰.۱۳ «همه» و ۴۰ ساعت بی‌قسمت ⇒ هشدار (رفتارِ پیشین)', has(specialProblems_(spSt(40))));
  setCell('special', CC.ON, 'خیر');
  ok('۱۰.۱۴ روزهای پس از آخرین قسمت تعطیل ⇒ ۴۰ ساعت ایراد نیست', !has(specialProblems_(spSt(40))));
  ok('۱۰.۱۵ ولی ۱۲ روز بی‌قسمت با تقویمِ روشن باز هشدار است', (setCell('special', CC.ON, 'بله'), has(specialProblems_(spSt(12 * 24)))));
  setCell('special', CC.ON, kSpOn); setCell('special', CC.DAYS, kSpDays);
  setCell('variety', CC.ON, kOn); setCell('variety', CC.DAYS, kDays);
}

console.log('\n✅ همه گذشت (' + pass + ' سنجه)');
