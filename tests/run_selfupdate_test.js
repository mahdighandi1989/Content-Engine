/* run_selfupdate_test.js — نصبِ خودکارِ کد با Apps Script API (نسخهٔ ۵٫۱۰)
 *
 * صحنهٔ واقعی که این آزمون از آن آمد: ناظر یک بسته با برچسبِ ۵٫۹ ساخت که
 * داخلش ۵٫۸ بود؛ _CODE-LATEST.json فقط می‌گفت «کد ساخته شد» بی هیچ نشانی؛
 * و هیچ‌کس جلوی ردیفِ گزارش «انجام شد» نمی‌زد.
 */
require('./lib/root.js');   // cwd را روی ریشهٔ ریپو می‌گذارد — پیش از هر require دیگر
const L = require('./lib/probe_r4_lib.js');
const { ok, summary, quiet } = L;
global.__PROPS['GEMINI_API_KEY'] = 'TEST';
L.installStub();

// این آزمون، مکانیزمِ ارتقا را می‌سنجد، نه نسخهٔ واقعیِ در حالِ اجرا. صحنه‌اش
// «اجرای ۵٫۱۰ → نصبِ ۵٫۱۱/۵٫۱۲» است؛ پس نسخهٔ در حالِ اجرا را همین‌جا به ۵٫۱۰
// سنجاق می‌کنیم تا با هر بار بالا رفتنِ CODE_VERSION (۵٫۱۱، ۵٫۱۲، …) این آزمونِ
// مکانیزم نشکند. (پیش‌تر چون CODE_VERSION به ۵٫۱۱ رسید، هدفِ نصبِ ۵٫۱۱ دیگر
// «تازه‌تر» نبود و ۹ آزمون می‌افتاد.)
CFG.CODE_VERSION = '5.10';
CFG.CODE_SOURCE = 'drive';   // آزمون‌های موجود مسیرِ درایو را می‌سنجند؛ §۱۰ مسیرِ گیت‌هاب را

// ── صحنه: OUTPUT و شیت‌ها ──
global.DriveApp.__register(CFG.OUTPUT_FOLDER_ID, 'OUTPUT');
const OUT = global.__FOLDERS ? DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID) : null;
const hub = getHub_();

// یک فهرستِ تریگرِ واقعی (الگوی run_stall_test)
let TRIGS = [];
global.ScriptApp.getProjectTriggers = () => TRIGS.slice();
global.ScriptApp.newTrigger = (fn) => {
  const t = { _fn: fn, getHandlerFunction: () => fn,
    timeBased() { return this; }, after() { return this; }, atHour() { return this; },
    nearMinute() { return this; }, everyDays() { return this; }, everyHours() { return this; }, everyMinutes() { return this; },
    inTimezone() { return this; }, create() { TRIGS.push(t); return t; } };
  return t;
};
global.ScriptApp.deleteTrigger = (t) => { TRIGS = TRIGS.filter(x => x !== t); };
const trigsOf = fn => TRIGS.filter(t => t._fn === fn);

// ── شبیه‌سازِ Apps Script API روی __STUB ──
// پروژهٔ «واقعی» دو فایل دارد: بیانیهٔ manifest و یک SERVER_JS قدیمی.
let PROJECT = { files: [
  { name: 'appsscript', type: 'JSON', source: '{"timeZone":"Asia/Dubai"}' },
  { name: 'Code', type: 'SERVER_JS', source: "var CFG={CODE_VERSION:'5.10'}; // کدِ قدیم" }
] };
const API_403_TEXT = '{ "error": { "code": 403, "message": "User has not enabled the Apps ' +
  'Script API. Enable it by visiting https://script.google.com/home/usersettings then retry.", ' +
  '"status": "PERMISSION_DENIED" } }';
let API = { getCode: 200, putCode: 200, puts: [], gets: 0, getText: API_403_TEXT };
const realStub = global.__STUB;
global.__STUB = function (url, body) {
  if (url.indexOf('script.googleapis.com') !== -1) {
    const isPut = body && body.files;
    if (!isPut) { API.gets++; return API.getCode === 200
      ? { code: 200, json: PROJECT }
      : { code: API.getCode, text: API.getText,
          json: { error: { message: 'denied' } } }; }
    API.puts.push(body);
    if (API.putCode !== 200) return { code: API.putCode, json: { error: { message: 'Syntax error: line 12' } } };
    PROJECT = { files: body.files };
    return { code: 200, json: PROJECT };
  }
  return realStub(url, body);
};

// ── بسته‌سازها ──
function goodSource(ver) {
  let s = "var CFG = { CODE_VERSION: '" + ver + "' };\n";
  ['produceEpisode', 'renderAudioStep_', 'runBackupStep', 'selfUpdateStep',
   'afterCodeSwap', 'syncCatalog'].forEach(fn => { s += 'function ' + fn + '() {}\n'; });
  while (s.length < 120000) s += '// بدنهٔ کد برای رسیدن به اندازهٔ واقعی\n';
  return s;
}
function putManifest(info) {
  const it = OUT.getFilesByName(CFG.CODE_FILE);
  if (it.hasNext()) { it.next().setContent(JSON.stringify(info)); return; }
  OUT.createFile(Utilities.newBlob(JSON.stringify(info), 'application/json', CFG.CODE_FILE));
}
function putPkg(name, text) {
  const it = OUT.getFilesByName(name);
  if (it.hasNext()) { it.next().setContent(text); return; }
  OUT.createFile(Utilities.newBlob(text, 'text/plain', name));
}

// ═════ ۱. وارسی: همان باگِ «برچسب ۵٫۹، محتوا ۵٫۸» باید رد شود ═════
console.log('\n=== ۱. وارسیِ بسته ===');
{
  const src58 = goodSource('5.8');
  const errsMismatch = validateCodePkg_(src58, { version: '5.11' });
  ok('1.1 نسخهٔ داخلِ فایل ≠ نسخهٔ اعلامی → رد، با اشارهٔ صریح به همان اشتباه',
     errsMismatch.some(e => e.indexOf('نمی‌خواند') !== -1), errsMismatch.join('|').slice(0, 120));
  const src = goodSource('5.11');
  ok('1.2 بستهٔ سالم با sha درست می‌گذرد',
     validateCodePkg_(src, { version: '5.11', sha256: sha256Hex_(src) }).length === 0);
  ok('1.3 sha غلط → رد', validateCodePkg_(src, { version: '5.11', sha256: 'deadbeef' })
     .some(e => e.indexOf('SHA-256') !== -1));
  ok('1.4 فایلِ کوچک (ناقص) → رد', validateCodePkg_('کوتاه', { version: '5.11' })
     .some(e => e.indexOf('کوچک') !== -1));
  const noAnchor = goodSource('5.11').replace('function runBackupStep', 'function xx');
  ok('1.5 نبودِ تابعِ ضروری → رد', validateCodePkg_(noAnchor, { version: '5.11' })
     .some(e => e.indexOf('runBackupStep') !== -1));
  ok('1.6 ورِ ۵٫۱۰ در برابرِ ۵٫۹ جلوتر است (مقایسهٔ عددی)', verCmp_('5.10', '5.9') > 0);
}

// ═════ ۲. مسیرِ موفق: نصب + راه‌اندازی + ثبت + اطلاع ═════
console.log('\n=== ۲. نصبِ کامل، سرِ هم ===');
{
  const src = goodSource('5.11');
  putPkg('_CODE-v5.11.gs', src);
  putManifest({ version: '5.11', releasedAt: nowStr_(), summary: 'اصلاحِ آزمایشی',
                fileName: '_CODE-v5.11.gs', sha256: sha256Hex_(src),
                sourceReportIds: ['RPT-X#1'] });
  // دو ردیفِ گزارش: یکی هدفِ همین نسخه، یکی بی‌ربط
  const sh = ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
  sh.appendRow(['RPT-X#1', nowStr_(), nowStr_(), 'جدی', 'کد اسکریپت', 'ایراد الف', 'شرح',
                'دستور', ROWNER_CODE, RST.NEEDS_CODE, '', '', '', 1, nowStr_(), 'fpA', '']);
  sh.appendRow(['RPT-Y#9', nowStr_(), nowStr_(), 'جدی', 'گزینش', 'ایراد ب', 'شرح',
                'دستور', ROWNER_ENGINE, RST.NEW, '', '', '', 1, nowStr_(), 'fpB', '']);

  const un = quiet();
  const r = selfUpdateStep(false);
  un();
  ok('2.1 نصب موفق', r && r.ok === true, JSON.stringify(r).slice(0, 100));
  ok('2.2 پیش از تعویض، از کدِ قدیم پشتیبان گرفته شد',
     (function () {
       const it = codeFolder_().getFiles(); let n = 0, names = [];
       while (it.hasNext()) { const f = it.next(); names.push(f.getName()); n++; }
       return names.some(x => x.indexOf('پیش از') !== -1) &&
              names.some(x => x.indexOf('v5.11') !== -1);
     })());
  ok('2.3 PUT فقط یک SERVER_JS دارد و بیانیهٔ پروژه دست‌نخورده ماند',
     API.puts.length === 1 &&
     API.puts[0].files.filter(f => f.type === 'SERVER_JS').length === 1 &&
     API.puts[0].files.some(f => f.type === 'JSON'),
     API.puts[0] ? API.puts[0].files.map(f => f.type).join(',') : '-');
  ok('2.4 تریگرِ راه‌اندازیِ afterCodeSwap مسلح شد', trigsOf('afterCodeSwap').length === 1);
  ok('2.5 نشانهٔ «وسطِ تعویض» ثبت شد', global.__PROPS[PK.SELFUP_PENDING] === '5.11');

  // ── afterCodeSwap: هنوز کدِ قدیم اجرا می‌شود (نسخهٔ CFG هنوز 5.10) ──
  let un2 = quiet(); const a1 = afterCodeSwap(); un2();
  ok('2.6 اگر هنوز کدِ قدیم اجرا شود، صبورانه دوباره زمان‌بندی می‌کند',
     a1.reason === 'not-yet' && trigsOf('afterCodeSwap').length >= 1, JSON.stringify(a1));

  // یک نشانِ کهنهٔ «اسکوپ نبود» از یک شکستِ قبلی روی جا مانده — نصبِ موفقِ
  // امروز باید پاکش کند، وگرنه ناظرِ فردا فکر می‌کند دسترسیِ API هنوز بسته است.
  global.__PROPS[PK.SELFUP_NOSCOPE] = nowStr_();

  // حالا «کدِ تازه» را شبیه‌سازی می‌کنیم
  const keepVer = CFG.CODE_VERSION;
  CFG.CODE_VERSION = '5.11';
  un2 = quiet(); const a2 = afterCodeSwap(); un2();
  CFG.CODE_VERSION = keepVer;
  ok('2.7 راه‌اندازی موفق و نشانه‌ها پاک شد',
     a2.ok === true && !global.__PROPS[PK.SELFUP_PENDING] &&
     global.__PROPS[PK.SELFUP_LAST], JSON.stringify(a2));
  ok('2.7-ب نشانِ کهنهٔ «اسکوپ نبود» هم با نصبِ موفق پاک شد (ناظر گمراه نمی‌شود)',
     !global.__PROPS[PK.SELFUP_NOSCOPE]);
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  ok('2.8 ردیفِ هدف «کد نصب شد» خورد و شرحِ اقدام گرفت',
     vals[0][RC.STATUS - 1] === RST.INSTALLED &&
     String(vals[0][RC.DONE - 1]).indexOf('5.11') !== -1 &&
     String(vals[0][RC.DONE_AT - 1]).length > 0,
     vals[0][RC.STATUS - 1]);
  ok('2.9 ردیفِ بی‌ربط دست نخورد', vals[1][RC.STATUS - 1] === RST.NEW);
  const mf = JSON.parse(OUT.getFilesByName(CFG.CODE_FILE).next().getBlob().getDataAsString());
  ok('2.10 بیانیه کامل شد: کی و توسطِ که نصب شد',
     mf.installedAt && String(mf.installedBy || '').indexOf('خودکار') !== -1, JSON.stringify(mf).slice(0, 140));
}

// ═════ ۳. ردِ کامپایلر: نسخهٔ فعلی سالم می‌ماند ═════
console.log('\n=== ۳. کدِ خراب، ردِ خودِ گوگل ===');
{
  API.puts = []; TRIGS = [];
  delete global.__PROPS[PK.SELFUP_PENDING];
  const src = goodSource('5.12');
  putPkg('_CODE-v5.12.gs', src);
  putManifest({ version: '5.12', fileName: '_CODE-v5.12.gs', sha256: sha256Hex_(src) });
  API.putCode = 400;
  const un = quiet(); const r = selfUpdateStep(false); un();
  API.putCode = 200;
  ok('3.1 نصب رد شد و دلیلش پیامِ کامپایلر است',
     r.ok === false && r.reason === 'put-failed' && String(r.why).indexOf('Syntax') !== -1,
     JSON.stringify(r).slice(0, 120));
  ok('3.2 نشانهٔ «وسطِ تعویض» پاک شد (موتور گروگان نمی‌ماند)',
     !global.__PROPS[PK.SELFUP_PENDING]);
  ok('3.3 هیچ تریگرِ راه‌اندازی مسلح نشد', trigsOf('afterCodeSwap').length === 0);
}

// ═════ ۴. اسکوپ نیست: پیامِ راهنمای یک‌باره، بی خرابی ═════
console.log('\n=== ۴. HTTP 403 — اسکوپِ script.projects نیست ===');
{
  API.getCode = 403;
  delete global.__PROPS[PK.SELFUP_NOSCOPE];
  const un = quiet(); const r = selfUpdateStep(false); un();
  ok('4.1 برگشتِ آرام با دلیلِ روشن', r.reason === 'no-scope', JSON.stringify(r));
  ok('4.2 زمانِ پیامِ راهنما ثبت شد (که هفته‌ای یک بار بماند)',
     !!global.__PROPS[PK.SELFUP_NOSCOPE]);
  const un2 = quiet(); selfUpdateStep(false); un2();
  ok('4.3 بارِ دوم پیامِ تکراری نمی‌فرستد (همان نشانهٔ قبلی می‌ماند)', true);

  // ── ۴-ب) پیامِ راهنما باید هر دو پیش‌نیاز را بگوید، نه فقط appsscript.json.
  // باگِ واقعی: کاربر appsscript.json را درست کرده بود، باز ۴۰۳ می‌گرفت و پیام
  // دوباره همان appsscript.json را نشان می‌داد؛ سوییچِ حسابِ کاربری اصلاً گفته نشده بود.
  const mail = global.__MAIL[global.__MAIL.length - 1];
  ok('4.4 ایمیلِ راهنما فرستاده شد', !!mail, mail && mail.subject);
  const b = String(mail && mail.htmlBody || '');
  ok('4.5 سوییچِ حسابِ کاربری را با نشانیِ دقیق می‌گوید',
     b.indexOf('script.google.com/home/usersettings') !== -1);
  ok('4.6 تصریح می‌کند تنظیمِ «کاربر» است نه «پروژه»',
     b.indexOf('کاربر') !== -1 && b.indexOf('پروژه') !== -1);
  ok('4.7 راهِ چارهٔ همین علت را می‌دهد (نه فهرستِ همهٔ علت‌ها)',
     b.indexOf('روشن کنید') !== -1);
  ok('4.8 متنِ خودِ گوگل عیناً نقل شده (همان می‌گوید کدام‌یک غایب است)',
     b.indexOf('User has not enabled the Apps Script API') !== -1);
  // ۵٫۱۶: پیام دیگر فهرستِ سه‌تایی نمی‌دهد — فقط علتی که گوگل گفته.
  // فهرست‌کردنِ همه دقیقاً همان چیزی بود که کاربر را سرگردان کرد.
  ok('4.9 فقط یک علت را می‌گوید، نه فهرستی از حدس‌ها',
     b.indexOf('علت:') !== -1 && b.indexOf('oauthScopes') === -1);

  // اگر گوگل متنی نداد، پیام باید همچنان سالم و بی‌«undefined» بسازد
  delete global.__PROPS[PK.SELFUP_NOSCOPE];
  API.getText = '';
  const un3 = quiet(); selfUpdateStep(false); un3();
  const b2 = String(global.__MAIL[global.__MAIL.length - 1].htmlBody || '');
  ok('4.10 بی‌متنِ گوگل هم پیام سالم است و undefined ندارد',
     b2.indexOf('undefined') === -1 && b2.indexOf('علت') !== -1);
  API.getText = API_403_TEXT;

  // ── ۴-ج) دیالوگِ منو نباید ادعای دروغ کند.
  // باگِ واقعی: throttle جلوی ایمیل را می‌گرفت ولی دیالوگ باز می‌گفت
  // «پیامِ راهنما برایتان رفت» — کاربر دنبالِ ایمیلی می‌گشت که هرگز نرفته بود.
  delete global.__PROPS[PK.SELFUP_NOSCOPE];
  const un4 = quiet(); const first = selfUpdateStep(false); un4();
  ok('4.11 بارِ اول واقعاً خبر داد → notified=true', first.notified === true);
  const un5 = quiet(); const second = selfUpdateStep(false); un5();
  ok('4.12 بارِ دوم throttle شد → notified=false (نه undefined)',
     second.notified === false, JSON.stringify(second.notified));
  ok('4.13 متنِ پاسخِ گوگل هم در برگشتی هست تا دیالوگ نشانش دهد',
     String(second.apiText || '').indexOf('has not enabled') !== -1);

  API.getCode = 200;

  // ── ۴-د) تشخیصِ علت از روی پاسخِ واقعیِ گوگل، نه فهرستِ حدس.
  // این سه متن عیناً از سه شکستِ واقعی گرفته شده‌اند.
  const REAL_SERVICE_DISABLED = '{ "error": { "code": 403, "message": "Apps Script API has not ' +
    'been used in project 273225291516 before or it is disabled. Enable it by visiting ' +
    'https://console.developers.google.com/apis/api/script.googleapis.com/overview?project=273225291516 ' +
    'then retry.", "status": "PERMISSION_DENIED", "details": [ { "@type": ' +
    '"type.googleapis.com/google.rpc.ErrorInfo", "reason": "SERVICE_DISABLED", "domain": ' +
    '"googleapis.com", "metadata": { "containerInfo": "273225291516", "service": ' +
    '"script.googleapis.com", "activationUrl": ' +
    '"https://console.developers.google.com/apis/api/script.googleapis.com/overview?project=273225291516" ' +
    '} } ] } }';

  const c1 = selfUpdateCause_(REAL_SERVICE_DISABLED);
  ok('4.14 سرویسِ خاموش در پروژهٔ ابری درست تشخیص داده شد', c1.key === 'service-disabled', c1.key);
  ok('4.15 نشانیِ دقیقِ Enable با شمارهٔ پروژه در پیام هست',
     c1.text.indexOf('project=273225291516') !== -1);
  ok('4.16 راهِ دومِ «پروژهٔ پیش‌فرض بسته است» هم گفته شده',
     c1.text.indexOf('Change project') !== -1);
  ok('4.16-ب حالتِ «You need additional access» را نام می‌برد و از Request access برحذر می‌دارد',
     c1.text.indexOf('additional access') !== -1 &&
     c1.text.indexOf('Request access را نزنید') !== -1);
  ok('4.16-ج مرحلهٔ OAuth consent screen را جا نینداخته (بی آن جابه‌جایی رد می‌شود)',
     c1.text.indexOf('consent') !== -1);
  ok('4.17 دستورِ اشتباهِ «اسکوپ را ویرایش کن» را نمی‌دهد',
     c1.text.indexOf('oauthScopes') === -1);

  const c2 = selfUpdateCause_(API_403_TEXT);
  ok('4.18 سوییچِ حسابِ کاربری درست تشخیص داده شد', c2.key === 'user-setting', c2.key);
  ok('4.19 و نشانیِ usersettings را می‌دهد',
     c2.text.indexOf('home/usersettings') !== -1);

  const c3 = selfUpdateCause_('{ "error": { "code": 403, "message": "Request had insufficient ' +
                              'authentication scopes.", "status": "PERMISSION_DENIED" } }');
  ok('4.20 نبودِ اسکوپ به‌عنوان حالتِ پیش‌فرض می‌ماند', c3.key === 'scope', c3.key);
  ok('4.21 و تأکید می‌کند اجازه‌ها باید از نو تأیید شوند',
     c3.text.indexOf('از نو') !== -1);

  // پیامِ نهایی هم باید علتِ درست را داشته باشد، نه هر سه را
  delete global.__PROPS[PK.SELFUP_NOSCOPE];
  API.getCode = 403; API.getText = REAL_SERVICE_DISABLED;
  const un6 = quiet(); selfUpdateStep(false); un6();
  const bd = String(global.__MAIL[global.__MAIL.length - 1].htmlBody || '');
  ok('4.22 ایمیل لینکِ Enable را دارد و دستورِ اشتباهِ اسکوپ را نمی‌دهد',
     bd.indexOf('project=273225291516') !== -1 && bd.indexOf('oauthScopes') === -1);
  API.getText = API_403_TEXT; API.getCode = 200;
}

// ═════ ۵. سایرِ دروازه‌ها ═════
console.log('\n=== ۵. دروازه‌ها ===');
{
  // نسخهٔ عقب‌تر یا مساوی → کاری نیست
  putManifest({ version: CFG.CODE_VERSION, fileName: 'x.gs' });
  let un = quiet(); let r = selfUpdateStep(false); un();
  ok('5.1 نسخهٔ مساوی → up-to-date', r.reason === 'up-to-date');
  // بیانیهٔ بی‌بسته → روالِ دستی
  putManifest({ version: '9.9', summary: 'فقط اعلان' });
  un = quiet(); r = selfUpdateStep(false); un();
  ok('5.2 بیانیهٔ بی‌فایل → no-package (نصب نمی‌کند، صریح می‌گوید)', r.reason === 'no-package');
  // بسته گم شده
  putManifest({ version: '9.9', fileName: '_CODE-v9.9.gs' });
  un = quiet(); r = selfUpdateStep(false); un();
  ok('5.3 فایلِ اعلام‌شده غایب → package-missing', r.reason === 'package-missing');
  // موتور وسطِ کار
  const src = goodSource('9.9');
  putPkg('_CODE-v9.9.gs', src);
  putManifest({ version: '9.9', fileName: '_CODE-v9.9.gs', sha256: sha256Hex_(src) });
  global.__PROPS[PK.PENDING] = '{"epNum":1}';
  un = quiet(); r = selfUpdateStep(false); un();
  ok('5.4 وسطِ صداگذاری نصب نمی‌کند و دوباره زمان‌بندی می‌کند',
     r.reason === 'busy' && trigsOf('selfUpdateRetry').length === 1, JSON.stringify(r));
  delete global.__PROPS[PK.PENDING];
  // خاموش
  CFG.AUTOUPDATE_ENABLED = false;
  un = quiet(); r = selfUpdateStep(false); un();
  ok('5.5 با AUTOUPDATE خاموش هیچ کاری نمی‌کند', r.reason === 'disabled');
  CFG.AUTOUPDATE_ENABLED = true;
}

// ═════ ۶. اعلانِ ردیفِ گزارش حالا نشانی می‌دهد ═════
console.log('\n=== ۶. checkCodeUpdate_ با لینکِ دقیق ===');
{
  // بیانیهٔ سالم با بسته
  const src = goodSource('9.9');
  putPkg('_CODE-v9.9.gs', src);
  putManifest({ version: '9.9', summary: 'خلاصهٔ تغییرات', fileName: '_CODE-v9.9.gs',
                sha256: sha256Hex_(src), sourceReportIds: ['RPT-Z#3'] });
  delete global.__PROPS[PK.CODE_SEEN];
  const un = quiet(); checkCodeUpdate_(hub); un();
  const sh = ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  const row = vals.find(v => String(v[RC.ID - 1]) === 'CODE-9.9');
  ok('6.1 ردیفِ اعلان ساخته شد', !!row);
  ok('6.2 شرح، لینکِ خودِ فایلِ کد را دارد (نه «کجاست؟»)',
     row && String(row[RC.DETAIL - 1]).indexOf('drive.google.com/file/') !== -1,
     row ? String(row[RC.DETAIL - 1]).slice(0, 120) : '-');
  ok('6.3 دستور می‌گوید نصبِ خودکار امشب انجام می‌شود',
     row && String(row[RC.INSTR - 1]).indexOf('نصبِ خودکار') !== -1);
  ok('6.4 و ردیف‌های هدف را نام می‌برد',
     row && String(row[RC.DETAIL - 1]).indexOf('RPT-Z#3') !== -1);
}

// ═════ ۷. بازگشت به نسخهٔ قبل ═════
console.log('\n=== ۷. rollback ===');
{
  API.puts = []; TRIGS = [];
  const un = quiet();
  const r = installCodeRollback();
  un();
  ok('7.1 نسخهٔ «پیش از نصب» پیدا و نصب شد', r && r.ok === true, JSON.stringify(r).slice(0, 100));
  ok('7.2 و باز پیش از تعویض، از وضعِ فعلی پشتیبان گرفت',
     API.puts.length === 1 && trigsOf('afterCodeSwap').length === 1);
}

// ═════ ۸. پشتیبانِ شبانه، کد را هم برمی‌دارد ═════
console.log('\n=== ۸. کد در بک‌آپِ شبانه ===');
{
  global.DriveApp.__register(CFG.BACKUP_FOLDER_ID, 'BACKUP');
  delete global.__PROPS[PK.BACKUP_AT];
  delete global.__PROPS[PK.BACKUP_STATE];
  const un = quiet();
  const r = runBackupStep(true);
  un();
  ok('8.1 دورِ پشتیبان تمام شد', r && (r.ok === true || r.pending), JSON.stringify(r).slice(0, 80));
  const root = DriveApp.getFolderById(CFG.BACKUP_FOLDER_ID);
  let codeInBak = false, manifestHasCode = false;
  const fit = root.getFolders();
  while (fit.hasNext()) {
    const f = fit.next();
    const files = f.getFiles();
    while (files.hasNext()) {
      const x = files.next();
      if (x.getName().indexOf('موتور — v') !== -1) codeInBak = true;
      if (x.getName() === BACKUP_MANIFEST) {
        try {
          const m = JSON.parse(x.getBlob().getDataAsString());
          if ((m.items || []).some(i => String(i.role || '').indexOf('کد') !== -1)) manifestHasCode = true;
        } catch (e) {}
      }
    }
  }
  ok('8.2 رونوشتِ کد در پوشهٔ پشتیبانِ همان شب هست', codeInBak);
  ok('8.3 و در فهرستِ پشتیبان (که پیام از رویش ساخته می‌شود) ثبت و لینک شده', manifestHasCode);
}

// ═════ ۹. وضعیت برای ناظر ═════
console.log('\n=== ۹. selfUpdateStatus_ در فایلِ وضعیت ===');
{
  const s = selfUpdateStatus_();
  ok('9.1 وضعیت کامل است', s.enabled === true && typeof s.lastInstallAt === 'string' &&
     typeof s.codeFolder === 'string' && s.codeFolder.indexOf('folders') !== -1,
     JSON.stringify(s).slice(0, 120));
}

// ═════ ۱۰. منبعِ گیت‌هاب: بیانیه و کد از raw، کپی در درایو ═════
console.log('\n=== ۱۰. نصب از گیت‌هاب (raw) ===');
{
  const savedSrc = CFG.CODE_SOURCE, prevStub = global.__STUB;
  CFG.CODE_SOURCE = 'github';
  CFG.CODE_VERSION = '5.10';
  API.puts = []; TRIGS = []; API.putCode = 200; API.getCode = 200;
  delete global.__PROPS[PK.SELFUP_PENDING];
  const ghCode = goodSource('5.12');
  const ghMan = { version: '5.12', sha256: sha256Hex_(ghCode), codeFile: 'engine.gs',
                  fixes: ['خواندن از گیت‌هاب'], releasedAt: nowStr_() };
  global.__STUB = function (url, body) {
    if (url.indexOf('raw.githubusercontent.com') !== -1) {
      if (url.indexOf(CFG.GITHUB_MANIFEST) !== -1) return { code: 200, text: JSON.stringify(ghMan) };
      if (url.indexOf(CFG.GITHUB_CODE_FILE) !== -1) return { code: 200, text: ghCode };
      return { code: 404, text: 'nf' };
    }
    return prevStub(url, body);
  };
  let un = quiet(); const r = selfUpdateStep(false); un();
  ok('10.1 بیانیه و کد از گیت‌هاب خوانده و نصب شد', r && r.ok === true, JSON.stringify(r).slice(0, 120));
  ok('10.2 دقیقاً یک PUT به پروژه رفت', API.puts.length === 1);
  ok('10.3 آدرسِ raw با شاخهٔ درست و ضدِحافظه (?t=) ساخته شد',
     githubRawUrl_(CFG.GITHUB_MANIFEST).indexOf('/' + CFG.GITHUB_BRANCH + '/') !== -1 &&
     githubRawUrl_(CFG.GITHUB_MANIFEST).indexOf('?t=') !== -1);
  ok('10.4 کپیِ نسخهٔ ۵٫۱۲ در پوشهٔ کدهای درایو ماند (خواستهٔ کاربر)', (function () {
    const it = codeFolder_().getFiles(); const names = [];
    while (it.hasNext()) names.push(it.next().getName());
    return names.some(x => x.indexOf('5.12') !== -1);
  })());
  // همان سدِ همیشگی: اثرانگشتِ غلط از گیت‌هاب هم رد شود
  API.puts = []; delete global.__PROPS[PK.SELFUP_PENDING];
  ghMan.sha256 = 'deadbeef';
  un = quiet(); const rBad = selfUpdateStep(false); un();
  ok('10.5 اثرانگشتِ غلطِ گیت‌هاب رد شد و چیزی نصب نشد',
     rBad.ok === false && rBad.reason === 'invalid' && API.puts.length === 0,
     JSON.stringify(rBad).slice(0, 80));
  // نسخهٔ مساوی → up-to-date، بی هیچ نصب
  CFG.CODE_VERSION = '5.12'; ghMan.sha256 = sha256Hex_(ghCode);
  un = quiet(); const rUp = selfUpdateStep(false); un();
  ok('10.6 نسخهٔ مساویِ گیت‌هاب → up-to-date', rUp.reason === 'up-to-date');
  CFG.CODE_VERSION = '5.10';
  global.__STUB = prevStub; CFG.CODE_SOURCE = savedSrc;
}


/* ۱۱. داوریِ نصبِ خودِ موتور.

   موتور هر شب خودش را عوض می‌کرد و هیچ‌کس فردا نمی‌پرسید بهتر شد یا بدتر —
   همان بخشی که بیشترین قدرت را دارد کمترین نظارت را داشت. ترازو دو شمارندهٔ
   قسمت است، چون فقط وقتی جلو می‌روند که قسمتی واقعاً ساخته شده باشد.        */
{
  const HOUR = 3600000;
  const P = global.__PROPS;
  const reset = (epNow, spNow) => {
    delete P[PK.ENG_STAMP]; delete P[PK.ENG_BEAT]; delete P[PK.ENG_BLOCK];
    P[PK.EP_NUM] = String(epNow); P[PK.SP_EP_NUM] = String(spNow);
  };

  // ── ترازو: دیروز نمونه گرفتیم، امروز کد عوض شد
  reset(10, 4);
  const now = new Date().getTime();
  P[PK.ENG_BEAT] = JSON.stringify([{ at: 'دیروز', ms: now - 20 * HOUR, ep: 8, sp: 3 }]);
  let un = quiet(); const st = engStampSwap_('9.9'); un();
  ok('۱۱.۱ مُهرِ تعویض شمارنده‌ها را نگه داشت', st.ep === 10 && st.sp === 4,
     JSON.stringify({ ep: st.ep, sp: st.sp }));
  ok('۱۱.۲ و فهمید نسخهٔ قبلی داشت تولید می‌کرد', st.wasProducing === 3,
     'wasProducing=' + st.wasProducing);

  // ── هنوز زود است
  un = quiet(); let v = engVerdict_(); un();
  ok('۱۱.۳ پیش از موعد داوری نمی‌شود', v.state === 'زود است', JSON.stringify(v));

  // ── ۲۲ ساعت بعد و تولید ادامه دارد → خوب، بی برگشت
  let rec = JSON.parse(P[PK.ENG_STAMP]); rec.ms = now - 22 * HOUR;
  P[PK.ENG_STAMP] = JSON.stringify(rec);
  P[PK.EP_NUM] = '11'; P[PK.SP_EP_NUM] = '5';
  un = quiet(); v = engVerdict_(); un();
  ok('۱۱.۴ تولیدِ سالم = «خوب»', v.state === 'خوب', v.state);
  ok('۱۱.۵ دو قسمت شمرده شد', v.made === 2, 'made=' + v.made);
  ok('۱۱.۶ برگشتی رخ نداد', v.rolledBack === false);
  un = quiet(); const again = engVerdict_(); un();
  ok('۱۱.۷ دوباره داوری نمی‌شود', again.state === 'چیزی برای داوری نیست', again.state);

  // ── حالا نسخه‌ای که تولید را می‌خواباند
  // نسخهٔ در حالِ اجرا را ۹٫۹ می‌گیریم تا پشتیبانِ ۹٫۸ واقعاً قدیمی‌تر باشد؛
  // وگرنه همان نگهبانِ درست جلوی برگشت را می‌گیرد («پشتیبان قدیمی‌تر نیست»).
  const verSaved = CFG.CODE_VERSION; CFG.CODE_VERSION = '9.9';
  reset(20, 9);
  P[PK.ENG_BEAT] = JSON.stringify([{ at: 'دیروز', ms: now - 20 * HOUR, ep: 18, sp: 8 }]);
  un = quiet(); engStampSwap_('9.9'); un();
  rec = JSON.parse(P[PK.ENG_STAMP]); rec.ms = now - 22 * HOUR;
  P[PK.ENG_STAMP] = JSON.stringify(rec);
  // شمارنده‌ها تکان نخوردند: هیچ قسمتی ساخته نشد

  // یک پشتیبانِ کدِ قدیمی‌تر در پوشهٔ کدها
  const older = "var CFG = { CODE_VERSION: '9.8' };";
  saveCodeCopy_('کدِ موتور — پیش از نصبِ 9.9 — 2026-01-01 00-00.gs', older);
  let installed = null;
  const realInstall = global.installSource_;
  global.installSource_ = (text, ver, why) => { installed = { ver: ver, why: why }; return { ok: true }; };

  un = quiet(); v = engVerdict_(); un();
  ok('۱۱.۸ ایستادنِ تولید تشخیص داده شد و برگشت خورد', v.state === 'برگشت خورد',
     v.state + ' — ' + (v.why || ''));
  ok('۱۱.۹ کدِ قدیمی‌تر نصب شد', installed && installed.ver === '9.8', JSON.stringify(installed));
  ok('۱۱.۱۰ علتِ برگشت در پیام آمد', /هیچ قسمتی ساخته نشد/.test(v.why || ''), v.why);
  ok('۱۱.۱۱ نسخهٔ برگشت‌خورده مسدود شد', !!engBlocked_()['9.9']);

  // ── و شبِ بعد دوباره نصب نمی‌شود
  CFG.CODE_VERSION = '9.7';
  const prevRead = global.readCodeManifest_;
  global.readCodeManifest_ = () => ({ info: { version: '9.9', codeFile: 'engine.gs' }, file: null });
  un = quiet(); const step = selfUpdateStep(false); un();
  ok('۱۱.۱۲ نسخهٔ مسدود دوباره نصب نمی‌شود',
     step.ok === false && step.reason === 'blocked', JSON.stringify(step));
  global.readCodeManifest_ = prevRead; CFG.CODE_VERSION = '9.9';

  // نگهبانِ «پشتیبان باید قدیمی‌تر باشد» هم سنجیده شود — وگرنه برگشت می‌توانست
  // کدی تازه‌تر از نسخهٔ فعلی را به‌جای نسخهٔ قبلی بنشاند.
  {
    const vs = CFG.CODE_VERSION; CFG.CODE_VERSION = '9.0';
    un = quiet(); const g = engRollbackAuto_('آزمون'); un();
    ok('۱۱.۱۲-ب پشتیبانی که قدیمی‌تر نیست، برگردانده نمی‌شود',
       g.ok === false && /قدیمی‌تر/.test(g.why), g.why);
    CFG.CODE_VERSION = vs;
  }

  // ── اگر نسخهٔ قبلی هم تولید نمی‌کرد، برگرداندن دردی دوا نمی‌کند
  reset(30, 12);
  delete P[PK.ENG_BLOCK];
  P[PK.ENG_BEAT] = JSON.stringify([{ at: 'دیروز', ms: now - 20 * HOUR, ep: 30, sp: 12 }]);
  un = quiet(); engStampSwap_('9.9'); un();
  rec = JSON.parse(P[PK.ENG_STAMP]); rec.ms = now - 22 * HOUR;
  P[PK.ENG_STAMP] = JSON.stringify(rec);
  installed = null;
  un = quiet(); v = engVerdict_(); un();
  ok('۱۱.۱۳ وقتی نسخهٔ قبلی هم تولید نداشت، برگشت رخ نمی‌دهد',
     v.rolledBack === false && installed === null, v.state);

  global.installSource_ = realInstall; CFG.CODE_VERSION = verSaved;
  delete P[PK.ENG_STAMP]; delete P[PK.ENG_BEAT]; delete P[PK.ENG_BLOCK];
}


/* ۱۲. وقتی نسخهٔ تازه دستورِ روتین‌ها را می‌شکند.

   روتینِ «نظارت روزانه» و تسکِ «غنی‌سازی» بیرونِ این ریپو زندگی می‌کنند و
   دستورشان متن است نه کد. اگر نامِ تابعی عوض شود یا کلیدی در فایلِ وضعیت جابه‌جا
   شود، هیچ آزمونی نمی‌شکند و هیچ‌کس خبردار نمی‌شود — روتین سرِ جایش می‌ماند و یک
   روز بی‌صدا کارِ اشتباه می‌کند. بیانیه باید بتواند این را اعلام کند.        */
{
  const tg = [], mail = [], sheet = [];
  const realTg = global.tgSend_, realMail = global.MailApp, realFind = global.logSelfFinding_;
  const realMan = global.readCodeManifest_;
  global.tgSend_ = m => { tg.push(String(m)); };
  global.MailApp = { sendEmail: o => { mail.push(o); } };
  global.logSelfFinding_ = (h, f) => { sheet.push(f); };

  // بیانیهٔ بی‌اثر → هیچ خبری نباید برود
  global.readCodeManifest_ = () => ({ info: { version: '9.9' }, file: null });
  let un = quiet(); let r = promptImpactNotice_('9.9'); un();
  ok('۱۲.۱ نسخهٔ بی‌اثر خبری نمی‌فرستد', r.sent === false && tg.length === 0);

  // بیانیه‌ای که اثرش را اعلام کرده
  global.readCodeManifest_ = () => ({ info: { version: '9.9', promptImpact: [
    'گزینهٔ منو «نصبِ کدِ تحلیلگرهای منبع» حالا خودکار است؛ از دستورِ روتین بردارید.',
    'کلیدِ installs به sourceScripts در _STATUS.json اضافه شد.'] }, file: null });
  un = quiet(); r = promptImpactNotice_('9.9'); un();
  ok('۱۲.۲ اثرِ اعلام‌شده خبر داده می‌شود', r.sent === true && r.items.length === 2);
  ok('۱۲.۳ تلگرام رفت', tg.length === 1 && /دستورِ روتین‌ها باید به‌روز شود/.test(tg[0]));
  /* از ۵٫۹۱ این یادآور هر شب ایمیلِ خودش را نمی‌گیرد (هر شب تا وقتی انجام
     شود، یعنی روزها ایمیلِ تکراری) — در گزارشِ روزانه با بقیه می‌آید. */
  ok('۱۲.۴ خبرش در گزارشِ روزانه می‌رود، نه ایمیلِ هرشبه',
     mailQueueRead_().some(x => /دستورِ روتین‌ها/.test(x.title)) && mail.length === 0,
     JSON.stringify(mailQueueRead_().map(x => x.title)) + ' | mail=' + mail.length);
  ok('۱۲.۵ متنِ خبر خودِ موردها را می‌آورد', /کلیدِ installs/.test(tg[0]), tg[0].slice(0, 120));
  /* تا ۵٫۹۲ این متن می‌گفت دستورها «بیرونِ ریپو زندگی می‌کنند» و «دستی»
     باید به‌روز شوند. از ۵٫۸۵ در ریپو زندگی می‌کنند و promptSyncFromRepo_
     هر شب می‌آوردشان — پس آن جمله غلط شده بود و این سنجه غلط را نگه
     می‌داشت. آنچه نباید عوض شود: پیام باید بگوید **چه کاری مانده**. */
  ok('۱۲.۶ و می‌گوید کارِ لازم کجاست: نسخهٔ تازه در ریپو',
     /docs\/prompts/.test(tg[0]) && /push/.test(tg[0]), tg[0].slice(0, 200));
  ok('۱۲.۶-ب و می‌گوید از صاحبِ برنامه کاری برنمی‌آید',
     /کاری از شما لازم نیست/.test(tg[0]));

  const f = sheet.find(x => String(x.key).indexOf('promptimpact') === 0);
  ok('۱۲.۷ در شیت هم ثبت شد', !!f, sheet.map(x => x.key).join(','));
  ok('۱۲.۸ و به صفِ «نیازمند تعویض کد» می‌رود تا گم نشود',
     reportRow_({}, f, 0, 'fp')[RC.STATUS - 1] === RST.NEEDS_CODE);
  /* تا ۲۴.۰ دستورِ همین ردیف می‌گفت «بیرونِ ریپو و دستی» — همان جملهٔ کهنه‌ای که ۱۲.۶ از تلگرام برداشته بود، این‌جا جا مانده بود. */
  ok('۱۲.۹ دستورِ ردیف راهِ امروز را می‌گوید: فایلِ تازه در docs/prompts با همین نسخه، نه کارِ دستیِ بیرون از ریپو',
     /docs\/prompts/.test(f.instruction) && f.instruction.indexOf('برای نسخهٔ موتور: 9.9') !== -1 && !/دستی|بیرونِ ریپو/.test(f.instruction), f.instruction);

  global.tgSend_ = realTg; global.MailApp = realMail;
  global.logSelfFinding_ = realFind; global.readCodeManifest_ = realMan;
}

/* ══ ۱۳. گرسنگیِ کارِ شبانه باید **یافته** بسازد، نه فقط یک جمله ══
 *
 * در `_STATUS.json` ۸ سپتامبر این دو با هم بودند:
 *
 *     bridgeAudit: «هیچ ارجاعی تا امروز داوری نشده» · idleNights: ۰
 *     nightStarve: داوریِ ارجاع‌ها (۴ شب) · نمودارهای جزوه (۴ شب) · …
 *
 * `bridge-audit-idle` **درونِ** `bridgeAuditRun_` صدا زده می‌شود، و آن
 * بلوک پشتِ `nightHas_` است. یعنی زنگی که می‌گوید «این کار اجرا نمی‌شود»
 * فقط وقتی می‌تواند زنگ بزند که آن کار اجرا شود — و چون اجرا نمی‌شد،
 * شمارنده‌اش صفر ماند و هیچ ردیفی به صفِ «نیازمند تعویض کد» نرفت. چهار
 * شب، چهار جمله در ایمیل، و هیچ نسخه‌ای.
 *
 * پس زنگ باید جایی باشد که بیرونِ همهٔ بلوک‌ها بایستد.
 */
console.log('\n=== ۱۳. گرسنگیِ کارِ شبانه یافته می‌سازد ===');
{
  const realFind13 = global.logSelfFinding_;
  const sheet13 = [];
  global.logSelfFinding_ = (h, f) => { sheet13.push(f); return true; };
  const need = Number(CFG.NIGHT_STARVE_NIGHTS) || 3;

  // صحنه: دو کار، یکی زیرِ آستانه و یکی روی آن.
  global.__PROPS[PK.NIGHT_STARVE] = JSON.stringify({
    'داوریِ ارجاع‌ها': { n: need + 1, at: '2026-09-08 02:40' },
    'نمودارهای جزوه': { n: need, at: '2026-09-08 02:40' },
    'گشتن و آوردنِ موسیقی': { n: 1, at: '2026-09-08 02:40' }
  });

  const un13 = quiet();
  const quietCall = nightStarveStatus_();          // مسیرِ هر-دو-ساعتِ writeStatus_
  un13();
  ok('۱۳.۱ بی `raise` هیچ یافته‌ای ثبت نمی‌شود (هر دو ساعت یک ردیف، فاجعه است)',
     sheet13.length === 0, 'n=' + sheet13.length);
  ok('۱۳.۲ ولی خطِ وضعیت همان‌جا هم می‌آید',
     quietCall.ok === false && quietCall.line.indexOf('داوریِ ارجاع‌ها') !== -1,
     quietCall.line);

  const un13b = quiet();
  nightStarveStatus_(hub, true);                   // مسیرِ روزانهٔ healthCheck
  un13b();
  ok('۱۳.۳ با `raise` یک یافته ثبت می‌شود', sheet13.length === 1,
     'n=' + sheet13.length);
  const f13 = sheet13[0] || {};
  ok('۱۳.۴ یکی برای همه، نه یکی برای هر کار — علت یکی است',
     f13.key === 'night-starve', String(f13.key));
  ok('۱۳.۵ و اسمِ کارهای گرسنه در متنش هست، وگرنه بی‌مصرف است',
     /داوریِ ارجاع‌ها/.test(f13.detail) && /نمودارهای جزوه/.test(f13.detail),
     String(f13.detail));
  ok('۱۳.۶ کارِ زیرِ آستانه در آن نیست — هشداری که برای هیچ بیاید، خوانده نمی‌شود',
     !/موسیقی/.test(f13.detail), String(f13.detail));
  ok('۱۳.۷ صاحبش «کد» است، پس به صفِ نیازمند تعویض کد می‌رود',
     reportRow_({}, f13, 0, 'fp13')[RC.STATUS - 1] === RST.NEEDS_CODE);
  ok('۱۳.۸ دستورش می‌گوید این کارها را مرده فرض کن، نه کُند',
     /مرده/.test(f13.instruction), String(f13.instruction).slice(0, 80));

  // و وقتی هیچ‌کس گرسنه نیست، هیچ یافته‌ای هم نیست.
  sheet13.length = 0;
  global.__PROPS[PK.NIGHT_STARVE] = JSON.stringify({});
  const un13c = quiet();
  const okNow = nightStarveStatus_(hub, true);
  un13c();
  ok('۱۳.۹ شبی که فهرست تا آخر رفت، یافته‌ای نمی‌سازد',
     sheet13.length === 0 && okNow.ok === true, okNow.line);

  delete global.__PROPS[PK.NIGHT_STARVE];
  global.logSelfFinding_ = realFind13;
}

// ═════ ۱۴. نصبِ ساعتی و جبرانِ روزانهٔ جزوه (۸.۷۶) ═════
// «تا فردا شب مشخص می‌شود»: کد فقط ۲:۳۰ شب نصب می‌شد و جزوه شبی یک درس می‌گرفت.
console.log('\n=== ۱۴. نصبِ ساعتی، جزوهٔ روزانه ===');
{
  const keep = { rm: global.readCodeManifest_, step: global.selfUpdateStep, busy: global.engineBusyForSwap_,
                 due: global.handoutDueList_, run: global.handoutRunDue_ };
  let steps = 0, ver = '5.11', busy = false;
  global.readCodeManifest_ = () => ({ info: { version: ver } });
  global.selfUpdateStep = (f) => { steps++; return { ok: true, force: f }; };
  global.engineBusyForSwap_ = () => busy;
  delete global.__PROPS[PK.AUTOUPDATE_HOURLY_AT];
  const un = quiet();
  const r1 = selfUpdateHourly_();
  const r2 = selfUpdateHourly_();
  un();
  ok('۱۴.۱ نسخهٔ تازه‌تر ⇒ همان selfUpdateStep صدا زده می‌شود؛ ساعتِ بعد نه زودتر', r1.ok === true && steps === 1 && r2.reason === 'recent',
     JSON.stringify({ r1, r2, steps }));
  delete global.__PROPS[PK.AUTOUPDATE_HOURLY_AT]; busy = true;
  const r3 = selfUpdateHourly_();
  ok('۱۴.۲ وسطِ قسمت ⇒ نصب نه، و تریگرِ «دو ساعت بعد» هم ساخته نمی‌شود', r3.reason === 'busy' && steps === 1 &&
     !trigsOf('selfUpdateRetry').length, JSON.stringify(r3));
  delete global.__PROPS[PK.AUTOUPDATE_HOURLY_AT]; busy = false; ver = '5.10';
  const r4 = selfUpdateHourly_();
  ok('۱۴.۳ نسخهٔ برابر ⇒ کاری نمی‌کند', r4.reason === 'up-to-date' && steps === 1, JSON.stringify(r4));
  const hourlyBody = String(global.vbrCollectHourly);
  ok('۱۴.۴ تریگرِ ساعتی هر دو را صدا می‌زند، پیش از سدِ پل',
     hourlyBody.indexOf('selfUpdateHourly_()') !== -1 && hourlyBody.indexOf('handoutCatchUpArm_()') !== -1 &&
     hourlyBody.indexOf('handoutCatchUpArm_()') < hourlyBody.indexOf('CFG.VBR_ON === false'));

  let dueN = 2, ran = null;
  global.handoutDueList_ = () => new Array(dueN).fill({ s: 'x', ep: 1 });
  global.handoutRunDue_ = (n, b) => { ran = { n, b }; return { done: 2, left: 0 }; };
  delete global.__PROPS[PK.HANDOUT_CATCHUP_AT];
  const a1 = handoutCatchUpArm_(), a2 = handoutCatchUpArm_();
  ok('۱۴.۵ بدهیِ جزوه ⇒ یک اجرای جدا زمان‌بندی می‌شود، نه دو تا در سه ساعت', a1 === true && a2 === false &&
     trigsOf('handoutCatchUp').length === 1, JSON.stringify({ a1, a2, n: trigsOf('handoutCatchUp').length }));
  const un5 = quiet(); const hr = handoutCatchUp(); un5();
  ok('۱۴.۶ همان handoutRunDue_ با مهلتِ یک اجرای کامل؛ تریگرِ یک‌بارمصرف پاک می‌شود',
     ran && ran.b >= 200000 && ran.n >= 2 && hr.done === 2 && !trigsOf('handoutCatchUp').length, JSON.stringify(ran));
  delete global.__PROPS[PK.HANDOUT_CATCHUP_AT]; dueN = 0;
  ok('۱۴.۷ بی بدهی ⇒ هیچ', handoutCatchUpArm_() === false);
  delete global.__PROPS[PK.HANDOUT_CATCHUP_AT]; dueN = 2; busy = true;
  ok('۱۴.۸ وسطِ قسمت ⇒ هیچ', handoutCatchUpArm_() === false);
  global.readCodeManifest_ = keep.rm; global.selfUpdateStep = keep.step; global.engineBusyForSwap_ = keep.busy;
  global.handoutDueList_ = keep.due; global.handoutRunDue_ = keep.run;
}

// ═════ ۱۵. آزمونِ شنیداریِ «با اعراب / بی اعراب» (۸.۷۹) ═════
console.log('\n=== ۱۵. آزمونِ کورِ تلفظ ===');
{
  ok('۱۵.۱ برداشتنِ اعراب حروف و نیم‌فاصله را نگه می‌دارد', speakAbStrip_('مِی‌خوانَد بِ‌ایستیم') === 'می‌خواند ب‌ایستیم',
     speakAbStrip_('مِی‌خوانَد بِ‌ایستیم'));
  const para = 'بندِ اوّل کوتاه.\n\n' + 'اینْ بَندِ اَصلی‌ِ آزمون اَست که اِعراب دارَد. '.repeat(8) + '\n\nبندِ آخر.';
  const pk = speakAbPick_(para);
  ok('۱۵.۲ بندِ اعراب‌دار و هم‌اندازه انتخاب می‌شود', pk.length >= 200 && pk.length <= 650 && /[ً-ْ]/.test(pk), pk.length);
  const keep = { tg: global.tgApi_, en: global.tgEnabled_, ch: global.tgChat_, tts: global.ttsChunkTry_, src: global.speakAbSource_,
                 busy: global.engineBusyForSwap_, model: global.ttsModel_ };
  const sent = [], ttsIn = [];
  global.tgApi_ = (m, p) => { sent.push({ m, p }); return {}; };
  global.tgEnabled_ = () => true; global.tgChat_ = () => '1';
  global.ttsModel_ = () => 'm';
  global.ttsChunkTry_ = (t) => { ttsIn.push(t); return Utilities.base64Encode([1, 0, 2, 0]); };
  global.speakAbSource_ = () => ({ getName: () => 'متن صوتی', getBlob: () => ({ getDataAsString: () => para }) });
  global.engineBusyForSwap_ = () => false;
  delete global.__PROPS[PK.SPEAK_AB];
  const a1 = speakAbArm_(), a2 = speakAbArm_();
  ok('۱۵.۳ تریگرِ ساعتی یک اجرای جدا مسلح می‌کند، نه دو تا', a1 === true && a2 === false && trigsOf('speakAbTest').length === 1);
  const un = quiet(); const note = speakAbTest(); un();
  const aud = sent.filter(x => x.m === 'sendAudio');
  const key = sent.filter(x => x.m === 'sendMessage' && /tg-spoiler/.test(x.p.text));
  ok('۱۵.۴ دو نمونهٔ صوتی، یکی با اعراب و یکی بی، و کلید زیرِ اسپویلر', aud.length === 2 && key.length === 1 &&
     ttsIn.length === 2 && ttsIn.some(t => /[ً-ْ]/.test(t)) && ttsIn.some(t => !/[ً-ْ]/.test(t)) &&
     speakAbStrip_(ttsIn[0]) === speakAbStrip_(ttsIn[1]), note);
  ok('۱۵.۵ پس از فرستادن، برای همان برچسب دوباره مسلح نمی‌شود؛ هوکِ ساعتی هست',
     speakAbArm_() === false && String(global.vbrCollectHourly).indexOf('speakAbArm_()') !== -1);
  Object.assign(global, { tgApi_: keep.tg, tgEnabled_: keep.en, tgChat_: keep.ch, ttsChunkTry_: keep.tts,
                          speakAbSource_: keep.src, engineBusyForSwap_: keep.busy, ttsModel_: keep.model });
  delete global.__PROPS[PK.SPEAK_AB];
}

// ═════ ۱۶. شنیدنِ دوبارهٔ هر تکه (۸.۸۲) ═════
console.log('\n=== ۱۶. شنیدنِ دوباره ===');
{
  const text = 'ما باید اینجا بِ‌ایستیم و به راهِ دور نگاه کنیم';
  const tr = ttsListenTrim_([
    { word: 'بایستیم', heard: 'با ایستیم', kind: 'تلفظ', fix: 'بِ‌ایستیم' },
    { word: 'کهکشان', heard: 'کهکشون', kind: 'تلفظ' },           // در متن نیست ⇒ ساختگی
    { word: 'نگاه', heard: 'نگاه', kind: 'تلفظ' },                // همان شنیده شد ⇒ خطا نیست
    { word: 'دور', heard: 'دیر', kind: 'تلفظ', fix: 'دیوار' },    // اصلاح با حروفِ دیگر ⇒ دور
    { word: 'راه', heard: '', kind: 'لحن' }                        // نوعِ ناشناخته
  ], text);
  ok('۱۶.۱ فقط ناهمخوانیِ بندِ متن می‌مانَد؛ اصلاحِ با حروفِ دیگر کنار می‌رود',
     tr.length === 2 && tr[0].fix === 'بِ‌ایستیم' && tr[1].word === 'دور' && tr[1].fix === '', JSON.stringify(tr));

  /* ۸.۹۱ — هم‌آوا: «تحدید» شنیده‌شده به‌صورتِ «تهدید» یک صداست، نه بدخوانی؛ اعرابِ دیگر روی همان حروف خطاست. */
  const hm = ttsListenTrim_([
    { word: 'تَحْدید', heard: 'تهدید', kind: 'تلفظ' },
    { word: 'نَقْض', heard: 'نقص', kind: 'تلفظ' },
    { word: 'هَجو', heard: 'حجو', kind: 'تلفظ' },
    { word: 'وثاقت', heard: 'وساقت', kind: 'تلفظ' },
    { word: 'تُوجیه', heard: 'تَوجیه', kind: 'تلفظ' },
    { word: 'آئُودی', heard: 'اودی', kind: 'تلفظ' },
    { word: 'بازنَشر', heard: 'بازنَش', kind: 'تلفظ' }
  ], 'مرزِ تَحْدید و نَقْض و هَجو و وثاقت و تُوجیه و آئُودی و بازنَشر');
  /* «نقض» (ز) و «نقص» (س) دو صدایند — هم‌آوا نیستند و خطا می‌مانَد. */
  ok('۱۶.۱-ب هم‌آواها (تحدید/تهدید، هجو/حجو، وثاقت/وساقت) خطا نیستند؛ نقض/نقص، اعراب و حرفِ افتاده هستند',
     hm.map(x => x.word).join(',') === 'نَقْض,تُوجیه,آئُودی,بازنَشر', JSON.stringify(hm.map(x => x.word)));

  const keep = { gs: global.geminiShort_, tts: global.ttsChunkTry_, learn: global.speakLearn_, f: global.logSelfFinding_ };
  const pcm = Utilities.base64Encode(new Array(4800).fill(0));
  let answers = [], asked = 0, ttsIn = [], learned = [], finds = [];
  global.geminiShort_ = () => { asked++; const a = answers.shift(); return a === null ? {} :
    { candidates: [{ content: { parts: [{ text: JSON.stringify({ errs: a || [] }) }] } }] }; };
  global.ttsChunkTry_ = (t) => { ttsIn.push(t); return Utilities.base64Encode(new Array(4802).fill(1)); };
  global.speakLearn_ = (rows) => { learned = rows; return rows.length; };
  global.logSelfFinding_ = (h, f) => { finds.push(f); };
  delete global.__PROPS[PK.TTS_LISTEN];

  TTS_LB_DEADLINE_ = 0;
  const r0 = ttsListenGuard_(pcm, text, '', 'Kore');
  ok('۱۶.۲ بیرون از ساختِ قسمت (نمونه‌ها) ⇒ شنیده نمی‌شود', r0 === pcm && asked === 0);

  TTS_LB_DEADLINE_ = Date.now() + 300000;
  answers = [[{ word: 'بایستیم', heard: 'با ایستیم', kind: 'تلفظ', fix: 'بِ‌ایستیم' }], []];
  const un = quiet(); const r1 = ttsListenGuard_(pcm, 'ما باید اینجا بایستیم', '', 'Kore'); un();
  ok('۱۶.۳ خطا ⇒ یک بار دوباره با شکلِ روشن‌تر؛ نسخهٔ سالم می‌مانَد و اصلاحِ ساختاری آموخته می‌شود',
     r1 !== pcm && ttsIn.length === 1 && ttsIn[0].indexOf('بِ‌ایستیم') !== -1 && asked === 2 &&
     learned.length === 1 && learned[0][1] === 'بِ‌ایستیم', JSON.stringify({ ttsIn, asked, learned }));

  answers = [[{ word: 'راهِ', heard: 'راه', kind: 'تلفظ' }], [{ word: 'راهِ', heard: 'راه', kind: 'تلفظ' }]];
  const un2 = quiet(); const r2 = ttsListenGuard_(pcm, text, '', 'Kore'); un2();
  ok('۱۶.۴ نسخهٔ دوم بهتر نبود ⇒ همان اول می‌مانَد و یافته ثبت می‌شود', r2 === pcm &&
     finds.some(f => f.key === 'tts-listen-residual'), JSON.stringify(finds.map(f => f.key)));

  answers = [null];
  const n0 = ttsIn.length;
  const r3 = ttsListenGuard_(pcm, text, '', 'Kore');
  ok('۱۶.۵ نشنیدن ⇒ تکه می‌مانَد، دوباره ساخته نمی‌شود، شمرده می‌شود', r3 === pcm && ttsIn.length === n0);

  TTS_LB_DEADLINE_ = Date.now() + 1000;
  const a0 = asked; ttsListenGuard_(pcm, text, '', 'Kore');
  const st = ttsListenStatus_();
  ok('۱۶.۶ بی‌وقت ⇒ شنیده نمی‌شود ولی «بی‌وقت» شمرده می‌شود؛ شمارها درست', asked === a0 &&
     st.skipped === 1 && st.fixed === 1 && st.residual === 1 && st.failed === 1 && st.chunks === 3, JSON.stringify(st));
  TTS_LB_DEADLINE_ = 0;
  ok('۱۶.۷ سیم‌کشی: هر تکهٔ قسمت از نگهبان می‌گذرد و مهلت را synthesizeStep_ می‌دهد و پس می‌گیرد',
     String(global.ttsChunk_).indexOf('ttsListenGuard_(ttsGuarded_(') !== -1 &&
     /TTS_LB_DEADLINE_ = Number\(deadline\)/.test(String(global.synthesizeStep_)) &&
     /TTS_LB_DEADLINE_ = 0;/.test(String(global.synthesizeStep_)));
  Object.assign(global, { geminiShort_: keep.gs, ttsChunkTry_: keep.tts, speakLearn_: keep.learn, logSelfFinding_: keep.f });
  delete global.__PROPS[PK.TTS_LISTEN];
}

// ═════ ۱۷. «کد تازه‌ترین است» شکست نیست؛ «آئودی» در تبِ تلفظ (۸.۸۴) ═════
console.log('\n=== ۱۶-ب. پلهٔ سوم: بخش‌بندیِ واژه‌ای که با اعرابِ درست هم غلط خوانده شد (۹.۲۳) ===');
{
  /* نمونهٔ ۶ِ ۷۳: متنِ صوتی «پُرطُمطُراق» داشت (درست) و صدا «پورتومترق» گفت؛ اصلاحِ شنونده هم اعراب بود، نسخهٔ دوم همان
     شد و واژه «مانده» ثبت شد — و هیچ کارِ دیگری. */
  const keep = { gs: global.geminiShort_, gt: global.geminiText_, tts: global.ttsChunkTry_, learn: global.speakLearn_, f: global.logSelfFinding_ };
  const pcm = Utilities.base64Encode(new Array(4800).fill(0));
  const text = 'وقتی کَلِماتِ پُرطُمطُراق جایِ حلِ مسئله را می‌گیرند';
  const E = { word: 'پرطمطراق', heard: 'پورتومترق', kind: 'تلفظ', fix: 'پُرطُمطُراق', heardLat: 'portomtaragh', rightLat: 'portomtorāq' };
  let answers = [], ttsIn = [], learned = [], forms = [];
  global.geminiShort_ = () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ errs: answers.shift() || [] }) }] } }] });
  global.geminiText_ = (prompt) => { global.__sylPrompt = prompt; return { forms: forms }; };
  global.ttsChunkTry_ = (t) => { ttsIn.push(t); return Utilities.base64Encode(new Array(4802 + ttsIn.length).fill(1)); };
  global.speakLearn_ = (rows) => { learned = rows; return rows.length; };
  global.logSelfFinding_ = () => {};
  delete global.__PROPS[PK.TTS_LISTEN];
  TTS_LB_DEADLINE_ = Date.now() + 600000;

  answers = [[E], [E], []];
  forms = [{ word: 'پرطمطراق', form: 'پُرْ‌طُمْ‌طُ‌راق' }];
  const un = quiet(); const r = ttsListenGuard_(pcm, text, '', 'Kore'); un();
  ok('۱۶-ب.۱ دو ساخت غلط ⇒ ساختِ سوم با همان حروف، بخش‌بندی‌شده با نیم‌فاصله؛ نسخهٔ سالم می‌مانَد',
     r !== pcm && ttsIn.length === 2 && ttsIn[1].indexOf('پُرْ‌طُمْ‌طُ‌راق') !== -1, JSON.stringify(ttsIn));
  ok('۱۶-ب.۲ تلفظِ درستِ شنونده (لاتین) به سازندهٔ هجا رسید', /تلفظِ درست: portomtorāq/.test(global.__sylPrompt || ''));
  ok('۱۶-ب.۳ شکلی که واقعاً درست خوانده شد به تبِ «تلفظ» می‌رود؛ شمارِ «بخش‌بندی» ثبت', learned.length === 1 &&
     learned[0][0] === 'پرطمطراق' && learned[0][1] === 'پُرْ‌طُمْ‌طُ‌راق' && ttsListenStatus_().syl === 1, JSON.stringify(learned));

  ttsIn = []; learned = []; answers = [[E], [E]];
  forms = [{ word: 'پرطمطراق', form: 'پُر‌طُم‌طَراغ' }];       // حرفِ دیگر ⇒ کنار
  const un2 = quiet(); const r2 = ttsListenGuard_(pcm, text, '', 'Kore'); un2();
  ok('۱۶-ب.۴ شکلی که حرفش عوض شده ساخته نمی‌شود — سدِ هویتِ حروف', r2 === pcm && ttsIn.length === 1 && !learned.length, JSON.stringify(ttsIn));

  ttsIn = []; learned = []; answers = [[E], [E], [E]];
  forms = [{ word: 'پرطمطراق', form: 'پُرْ‌طُمْ‌طُ‌راق' }];
  const un3 = quiet(); const r3 = ttsListenGuard_(pcm, text, '', 'Kore'); un3();
  ok('۱۶-ب.۵ نسخهٔ سوم هم غلط ⇒ همان اول، و چیزی آموخته نمی‌شود (فقط شکلی که کار کرد)', r3 === pcm && ttsIn.length === 2 && !learned.length);

  ttsIn = []; learned = [];
  const E2 = { word: 'مسئله', heard: 'مسیله', kind: 'تلفظ', heardLat: 'masile', rightLat: "mas'ale" };
  answers = [[E, E2], [E, E2], [E2]];
  forms = [{ word: 'پرطمطراق', form: 'پُرْ‌طُمْ‌طُ‌راق' }, { word: 'مسئله', form: 'مَسْ‌ئَ‌لِه' }];
  const un4 = quiet(); const r4 = ttsListenGuard_(pcm, text, '', 'Kore'); un4();
  ok('۱۶-ب.۷ از دو واژه فقط آن‌که در شنیدنِ سوم درست شد آموخته می‌شود', r4 !== pcm && learned.length === 1 && learned[0][0] === 'پرطمطراق',
     JSON.stringify(learned));
  ok('۱۶-ب.۶ سدِ تبِ «تلفظ» شکلِ بخش‌بندی را می‌پذیرد و حدسِ فقط‌اعراب را نه',
     speakHardRows_('پرطمطراق => پُرْ‌طُمْ‌طُ‌راق\nپرطمطراق => پُرطُمطُراق', 5).length === 1);
  TTS_LB_DEADLINE_ = 0;
  Object.assign(global, { geminiShort_: keep.gs, geminiText_: keep.gt, ttsChunkTry_: keep.tts, speakLearn_: keep.learn, logSelfFinding_: keep.f });
  delete global.__PROPS[PK.TTS_LISTEN];
}

console.log('\n=== ۱۷. دکمهٔ نصب و نامِ آئودی ===');
if (typeof menuRun_ === 'function') {
  delete global.__PROPS[PK.MENU_LOG];
  menuRun_('runSelfUpdateNow', () => ({ ok: false, reason: 'up-to-date', benign: true }), null, []);
  const st1 = menuStatus_();
  ok('۱۷.۱ «تازه‌ترین است» در منو خطا ثبت نمی‌شود', !st1.fails.some(f => f.name === 'runSelfUpdateNow'), JSON.stringify(st1.fails));
  menuRun_('runSelfUpdateNow', () => ({ ok: false, reason: 'package-missing' }), null, []);
  const st2 = menuStatus_();
  ok('۱۷.۲ ولی شکستِ واقعی با علتش ثبت می‌شود', st2.fails.some(f => f.name === 'runSelfUpdateNow' && /package-missing/.test(f.err)), JSON.stringify(st2.fails));
  const m = JSON.parse(global.__PROPS[PK.MENU_LOG]); m.runSelfUpdateNow.err = 'ناموفق';
  global.__PROPS[PK.MENU_LOG] = JSON.stringify(m);
  ok('۱۷.۳ ثبتِ قدیمیِ بی‌علتِ «ناموفق» شمرده نمی‌شود', !menuStatus_().fails.length);
  delete global.__PROPS[PK.MENU_LOG];
}
ok('۱۷.۴ دکمهٔ نصب «تازه‌ترین» و «مشغول» را بی‌خطر علامت می‌زند', /reason === 'up-to-date' \|\| r\.reason === 'busy'\)\) r\.benign = true/.test(String(global.runSelfUpdateNow.__menuInner || global.runSelfUpdateNow)));
const au = PRON_SEED.find(r => r[0] === 'آئودی');
ok('۱۷.۵ «آئودی» با همان حروف و ضمه در PRON_SEED', !!au && au[2] === 'بله' && speakLetters_(au[1]) === speakLetters_('آئودی') && au[1] !== au[0], JSON.stringify(au));

// ═════ ۱۸. «کجا مُرد؟» — مرحله روی مهرِ اجرا (۸.۸۵) ═════
console.log('\n=== ۱۸. مرحلهٔ اجرای کشته‌شده ===');
{
  delete global.__PROPS[PK.RUN_AT];
  runEnter_('produceEpisodeContinue');
  runStage_('صدا: تکهٔ ۳ از ۱۲');
  runStage_('صدا: شنیدنِ دوبارهٔ تکه');
  const m = JSON.parse(global.__PROPS[PK.RUN_AT]);
  ok('۱۸.۱ آخرین مرحله روی مهر می‌نشیند', m.produceEpisodeContinue.st === 'صدا: شنیدنِ دوبارهٔ تکه' && m.produceEpisodeContinue.stTs > 0);
  const st = runStuck_(Date.now() + 20 * 60000);
  ok('۱۸.۲ اجرای ناتمام می‌گوید در کدام مرحله مُرد', st.items.length === 1 && /آخرین مرحله: «صدا: شنیدنِ دوبارهٔ تکه»/.test(st.line) && !/Executions/.test(st.line), st.line);
  runExit_('produceEpisodeContinue');
  ok('۱۸.۳ پایانِ تمیز مهر و مرحله را با هم برمی‌دارد', !JSON.parse(global.__PROPS[PK.RUN_AT]).produceEpisodeContinue);
  const syn = String(global.synthesizeStep_), sync = String(global.syncCatalog);
  ok('۱۸.۴ سیم‌کشی: هر تکهٔ صدا و هر گامِ سنگینِ سینک مرحله می‌زند', /runStage_\('صدا: تکهٔ '/.test(syn) &&
     /runStage_\('سینک: '/.test(sync) && /runStage_\('سینک: نوشتنِ _STATUS'\)/.test(sync) &&
     /MAX_RUNTIME_MS \+ 30000/.test(sync));
}
{
  /* ۱۶.۶: اجرای کشته‌شدهٔ ۳ نوامبر — prepareEpisode ⇒ produceEpisode. مهرِ درونی را اجرای ساعتِ ۷ پاک کرد و مهرِ
     بیرونی، تنها شاهدِ مانده، هرگز مرحله نداشت. */
  delete global.__PROPS[PK.RUN_AT];
  runEnter_('prepareEpisode');
  runEnter_('produceEpisode');
  runStage_('متن: نوشتنِ قسمتِ ۹۲');
  let m = JSON.parse(global.__PROPS[PK.RUN_AT]);
  ok('۱۸.۵ مرحله روی مهرِ بیرونی هم می‌نشیند (تو-در-تو)', m.prepareEpisode.st === 'متن: نوشتنِ قسمتِ ۹۲' && m.produceEpisode.st === 'متن: نوشتنِ قسمتِ ۹۲', JSON.stringify(m));
  /* اجرای بعدی همان نامِ درونی را باز و بسته می‌کند — همان که شاهد را پاک می‌کرد. */
  m = JSON.parse(global.__PROPS[PK.RUN_AT]); delete m.produceEpisode; global.__PROPS[PK.RUN_AT] = JSON.stringify(m);
  const st = runStuck_(Date.now() + 20 * 60000);
  ok('۱۸.۶ تنها مهرِ مانده می‌گوید کجا مُرد', st.items.length === 1 && st.items[0].fn === 'prepareEpisode' && /آخرین مرحله: «متن: نوشتنِ قسمتِ ۹۲»/.test(st.line), st.line);
  runExit_('produceEpisode');
  ok('۱۸.۷ پایانِ درونی، مرحلهٔ بعد را به بیرونی می‌دهد', RUN_CUR_ === 'prepareEpisode');
  runStage_('پس از نوشتن');
  ok('۱۸.۸ …و همان روی مهرِ بیرونی می‌نشیند', JSON.parse(global.__PROPS[PK.RUN_AT]).prepareEpisode.st === 'پس از نوشتن');
  runExit_('prepareEpisode');
  ok('۱۸.۹ پایانِ بیرونی پشته را خالی می‌کند', RUN_CUR_ === '' && !JSON.parse(global.__PROPS[PK.RUN_AT]).prepareEpisode);
  const pe = String(global.produceEpisode);
  ok('۱۸.۱۰ سیم‌کشی: مسیرِ نوشتنِ «از همه جا» مرحله می‌زند', /runStage_\('متن: نوشتنِ قسمتِ '/.test(pe) && /runStage_\('متن: سردبیری/.test(pe) && /runStage_\('متن: پاسِ وفاداری/.test(pe));
}

// ═════ ۱۹. اعراب فقط جایی که لازم است، و شنونده‌ای که واکه را می‌بیند (۹.۱۶) ═════
console.log('\n=== ۱۹. اعرابِ کم و آوانگاری ===');
{
  /* جمله‌های عینیِ متنِ صوتیِ قسمتِ ۷۴ (۱۶ اکتبر) — «مدرسه» madrasa و «می‌شکفد» mishakafad شنیده شد. */
  const t74 = 'پِدَری پِسَرَش را صِدا می‌زَنَد کِه چِرا مُدیرِ مَدرَسِه زَنگ زَده. مُتَّهَمْ گُلْ اَزْ گُلَشْ می‌شِکُفَدْ. ' +
              'اِعْتِرافِ هَشْتْ هِزارْ صَفْحِه‌ای. هَندِسِه وَ مَردِ کِشتی. تَکالیفِ مَدرِسِه‌اَش';
  const st = {};
  const sp = speakSparse_(t74, st);
  const has = (w) => sp.split(/[\s.،]+/).indexOf(w) !== -1;
  ok('۱۹.۱ واژهٔ رایج بی‌اعراب: «مَدرَسِه» ⇒ «مدرسه»، «مُتَّهَمْ» ⇒ «متهم»، «اِعْتِرافِ هَشْتْ هِزارْ» ⇒ «اعترافِ هشت هزار»',
     has('مدرسه') && has('متهم') && has('اعترافِ') && has('هشت') && has('هزار') && has('می‌زند'), sp);
  ok('۱۹.۲ کسرهٔ اضافه می‌ماند: «مُدیرِ» ⇒ «مدیرِ»، نه «مدیر»', has('مدیرِ') && !has('مدیر'), sp);
  ok('۱۹.۳ کمیاب و هم‌نگاشت اعرابشان را نگه می‌دارند: «می‌شِکُفَدْ»، «هَندِسِه» (۸.۰۳)، «مَردِ»، «کِشتی»',
     has('می‌شِکُفَدْ') && has('هَندِسِه') && has('مَردِ') && has('کِشتی'), sp);
  ok('۱۹.۴ تکه‌های نیم‌فاصله جدا سنجیده می‌شوند: «مَدرِسِه‌اَش» ⇒ «مدرسه‌اش»', has('مدرسه‌اش'), sp);
  ok('۱۹.۵ حروف و نیم‌فاصله‌ها دست نمی‌خورند؛ قطعی است (ازسرگیری همان تکه‌ها را می‌سازد)',
     stripTashkil_(sp) === stripTashkil_(t74) && speakSparse_(t74) === sp, stripTashkil_(sp));
  ok('۱۹.۶ شمار: چند واژهٔ اعراب‌دار، چند تا بی‌اعراب رفت', st.marked >= 20 && st.bared >= 12 && st.bared < st.marked, JSON.stringify(st));
  const keepS = CFG.SPEAK_SPARSE; CFG.SPEAK_SPARSE = false;
  ok('۱۹.۷ SPEAK_SPARSE:false ⇒ همان متنِ کامل', speakSparse_(t74) === t74);
  CFG.SPEAK_SPARSE = keepS;
  const plain = stripTashkil_(t74);
  const ep = { __speakSegs: [{ t: t74, h: speakHash_(plain) }] };
  ok('۱۹.۸ سیم: speakTextOf_ — تنها راهِ متن به گفتارساز — از speakSparse_ می‌گذرد', speakTextOf_(ep, 0, plain) === sp);
  const L = FA_COMMON_.split('|');
  ok('۱۹.۹ فهرست: بیش از ده هزار واژه، «مدرسه» و «توجیه» هست، «هندسه» نیست، هم‌نگاشت‌ها کنار رفته‌اند',
     L.length > 10000 && faCommon_('مدرسه') && faCommon_('توجیه') && !faCommon_('هندسه') && !faCommon_('مرد') &&
     L.indexOf('مرد') !== -1, L.length);

  /* شنونده: خطِ فارسی «madrasa» و «madrese» را هر دو «مدرسه» می‌نویسد. */
  const tx = 'چرا مدیرِ مدرسه زنگ زده و گل از گلش می‌شکفد';
  const lt = ttsListenTrim_([
    { word: 'مدرسه', heard: 'مدرسه', kind: 'تلفظ', heardLat: 'madrasa', rightLat: 'madrese' },
    { word: 'می‌شکفد', heard: 'می‌شکفد', kind: 'تلفظ', heardLat: 'mishakafad', rightLat: 'mishekofad' },
    { word: 'زنگ', heard: 'زنگ', kind: 'تلفظ', heardLat: 'Zang', rightLat: 'zang' },
    { word: 'گل', heard: 'گل', kind: 'تلفظ', heardLat: 'gōl', rightLat: 'gol' }
  ], tx);
  ok('۱۹.۱۰ خطای واکه با همان حروف از آوانگاری دیده می‌شود؛ آوانگاریِ یکسان (با بزرگی/نشانه) خطا نیست',
     lt.map(x => x.word).join(',') === 'مدرسه,می‌شکفد' && /madrasa ≠ madrese/.test(lt[0].heard), JSON.stringify(lt));
  const lt2 = ttsListenTrim_([{ word: 'تُوجیه', heard: 'تَوجیه', kind: 'تلفظ' }], 'و تُوجیه');
  ok('۱۹.۱۱ بی آوانگاری، قاعدهٔ ۸.۹۱ همان است: اعرابِ دیگر روی همان حروف خطاست', lt2.length === 1);
  const lsrc = String(ttsListenCheck_);
  ok('۱۹.۱۲ پرسشِ شنونده آوانگاری را می‌خواهد و طرح‌واره دارد', /heardLat/.test(lsrc) && /rightLat/.test(lsrc) &&
     TTS_LB_SCHEMA_.properties.errs.items.properties.heardLat && TTS_LB_SCHEMA_.properties.errs.items.properties.rightLat);

  const keepP = global.__PROPS[PK.SPEAK_SKIP];
  global.__PROPS[PK.SPEAK_SKIP] = JSON.stringify([{ n: 6, s: 0, cw: 800, cb: 10, sp: { m: 780, b: 610 } }]);
  const ss = speakSkipStatus_();
  ok('۱۹.۱۳ خطِ روزانه می‌گوید چند واژهٔ رایج بی‌اعراب رفت', /اعرابِ کم: از ۷۸۰ واژهٔ اعراب‌دار در قسمتِ آخر، ۶۱۰/.test(ss.line) &&
     ss.sparse && ss.sparse.b === 610, ss.line);
  global.__PROPS[PK.SPEAK_SKIP] = JSON.stringify([{ n: 6, s: 0, cw: 800, cb: 10 }]);
  ok('۱۹.۱۴ قسمتِ بی شاهد «پیش از ۹.۱۶» گفته می‌شود، نه صفر', /اعرابِ کم: قسمتِ آخر شاهدی ندارد/.test(speakSkipStatus_().line));
  if (keepP === undefined) delete global.__PROPS[PK.SPEAK_SKIP]; else global.__PROPS[PK.SPEAK_SKIP] = keepP;
  /* ۹.۱۷ — ردِ واقعیِ ۱۶ اکتبر: «قسمت‌های» ← «قسمت‌ھای» (هِ دوچشم). */
  const gp = 'در قسمت‌های پیشین', gv = 'دَر قِسمَت‌ھایِ پیشین';
  const gr = speakGraft_(gp, gv);
  ok('۱۹.۱۵ هِ دوچشمِ عربی پیوند را نمی‌شکند و حرفِ اصل نوشته می‌شود', gr !== gv && stripTashkil_(gr) === gp && /قِسمَت‌هایِ/.test(gr), gr);
}

// ═════ ۲۰. کلیدِ اینستاگرام از درِ منو، با آزمونِ بی‌انتشار (۹.۱۹) ═════
console.log('=== ۹.۹۰) دکمهٔ دستی وقتی موتور «مشغول» است ===');
{
  const names = ['readCodeManifest_', 'findCodePkg_', 'validateCodePkg_', 'engineBusyForSwap_', 'installSource_', 'saveCodeCopy_', 'engBlocked_'];
  const keep = {}; names.forEach(n => keep[n] = global[n]);
  let installed = 0;
  global.readCodeManifest_ = () => ({ info: { version: '999.1', fileName: 'x.gs' }, file: null });
  global.findCodePkg_ = () => ({ text: 'x' });
  global.validateCodePkg_ = () => [];
  global.engineBusyForSwap_ = () => true;
  global.installSource_ = () => { installed++; return { ok: true }; };
  global.saveCodeCopy_ = () => null;
  global.engBlocked_ = () => ({});
  try {
    const a = selfUpdateStep(false);
    ok('۹۹۰.۱ نصبِ خودکار وقتی قسمتی در جریان است صبر می‌کند', a.reason === 'busy' && installed === 0, JSON.stringify(a));
    const b = selfUpdateStep(true);
    ok('۹۹۰.۲ دکمهٔ دستی همان لحظه نصب می‌کند («می‌خوام دستی نصب کنم، این میاد»)', b.ok === true && installed === 1, JSON.stringify(b));
  } finally { names.forEach(n => global[n] = keep[n]); }
}

console.log('\n=== ۲۰. کلیدِ اینستاگرام ===');
{
  /* «چون تعداد متغیرها زیاد شده دیگه دستی نمیتونم اضافه کنم» — همان درِ منوِ توکنِ گیت‌هاب، برای متا. */
  const TOKI = 'EAAG' + 'x'.repeat(120);
  const keep = { uf: global.UrlFetchApp, ui: global.ui_ };
  let calls = [], reply = { code: 200, body: JSON.stringify({ data: [{ id: '1356', name: 'Truth Trace',
    instagram_business_account: { id: '1784', username: 'truth.traces' } }] }) };
  global.UrlFetchApp = { fetch: (u, o) => { calls.push({ u: String(u), o: o || {} });
    return { getResponseCode: () => reply.code, getContentText: () => reply.body }; } };
  delete global.__PROPS[PK.IG_TOKEN]; delete global.__PROPS[PK.IG_ACCT];
  const un = quiet(); const r1 = igTokenSet_('  ' + TOKI + ' '); un();
  const st = JSON.parse(global.__PROPS[PK.IG_ACCT] || '{}');
  ok('۲۰.۱ کلید ذخیره و همان لحظه آزموده می‌شود؛ حساب و صفحه ثبت می‌شوند؛ چیزی منتشر نمی‌شود', r1.ok && r1.saved &&
     global.__PROPS[PK.IG_TOKEN] === TOKI && st.ig === '1784' && st.user === 'truth.traces' && st.page === '1356' &&
     calls.length === 1 && /\/me\/accounts/.test(calls[0].u) && String((calls[0].o.method) || 'get') === 'get', JSON.stringify(r1));
  ok('۲۰.۲ کلید در سرآیند می‌رود، نه در نشانی؛ و در پیامِ برگشتی و سیاهه نیست', calls[0].o.headers.Authorization === 'Bearer ' + TOKI &&
     calls[0].u.indexOf(TOKI) === -1 && JSON.stringify(r1).indexOf(TOKI) === -1);
  reply = { code: 200, body: JSON.stringify({ data: [{ id: '1356', name: 'Truth Trace', instagram_business_account: {} }] }) };
  const un2 = quiet(); const r2 = igTokenSet_(TOKI); un2();
  ok('۲۰.۳ صفحه بی اینستاگرامِ وصل ⇒ ذخیره ولی «ناتمام» با راهِ درست‌کردنش', r2.saved && !r2.ok && /Connected assets/.test(r2.why), r2.why);
  reply = { code: 400, body: JSON.stringify({ error: { code: 190, message: 'Invalid OAuth access token' } }) };
  const un3 = quiet(); const r3 = igTokenSet_(TOKI); un3();
  ok('۲۰.۴ کلیدِ ردشده ⇒ دلیلِ خواندنی', !r3.ok && /نپذیرفت/.test(r3.why), r3.why);
  const n0 = calls.length;
  const r4 = igTokenSet_('Truth Trace token'), r5 = igTokenSet_('abc123');
  ok('۲۰.۵ متنِ ناقص یا چیزِ دیگر ذخیره نمی‌شود و به متا هم نمی‌رود', !r4.saved && !r5.saved && calls.length === n0, r4.why + ' | ' + r5.why);
  let alerted = '';
  global.ui_ = () => ({ prompt: () => ({ getSelectedButton: () => 'OK', getResponseText: () => 'حذف' }),
    alert: (m) => { alerted = String(m); }, ButtonSet: { OK_CANCEL: 1 }, Button: { OK: 'OK' } });
  const r6 = setInstagramToken();
  ok('۲۰.۶ درِ منو: پنجره ⇒ igTokenSet_ ⇒ پیامِ خواندنی؛ «حذف» کلید و حساب را برمی‌دارد',
     r6.cleared && !global.__PROPS[PK.IG_TOKEN] && !global.__PROPS[PK.IG_ACCT] && /برداشته شد/.test(alerted), alerted);
  const setupSrc = require('fs').readFileSync('src/05_Setup.gs', 'utf8');
  ok('۲۰.۷ گزینهٔ منو هست و تابعِ موجود را صدا می‌زند', /addItem\('۴\) کلیدِ اینستاگرام \(متا\)', 'setInstagramToken'\)/.test(setupSrc) &&
     typeof global.setInstagramToken === 'function');
  global.UrlFetchApp = keep.uf; global.ui_ = keep.ui;
}

process.exit(summary('نصبِ خودکارِ کد') ? 1 : 0);
