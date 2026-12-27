/**
 * 12_Reports.gs — حلقهٔ بستهٔ «گزارش ← اقدام»
 *
 * ناظرِ روزانه (Cowork) هر روز آرشیو و آخرین قسمت را بررسی می‌کند و گزارشی
 * می‌نویسد. تا امروز آن گزارش فقط در ایمیل و در جلسهٔ Cowork می‌ماند و
 * خواندن و اجرا کردنش با شما بود. از این نسخه:
 *
 *   ۱) گزارش به‌شکل یک فایل کوچک JSON در فولدر OUTPUT نوشته می‌شود
 *      (Cowork نمی‌تواند مستقیم در شیت بنویسد — شیت از بیرون قابل نوشتن نیست).
 *   ۲) موتور آن فایل را برمی‌دارد و هر «مورد» را در یک ردیفِ جدا در تب
 *      «گزارش‌های نظارت» می‌نویسد، با تاریخ و ساعت دقیق و هر چیزی زیر ستونِ خودش.
 *   ۳) ستون «دستور برای مدل» عمداً به‌شکل پرامپت نوشته می‌شود: پیش از ساختِ
 *      هر قسمت، موتور موارد بازِ آن ستون را برمی‌دارد و عیناً به‌عنوان
 *      قاعدهٔ سخت به گزینش و نگارش تزریق می‌کند.
 *   ۴) پس از تولید، موتور جلوی همان ردیف می‌نویسد چه کرد و ردیف بسته می‌شود،
 *      پس دفعهٔ بعد دوباره روی همان کار نمی‌کند — مگر گزارشِ تازه‌ای دوباره
 *      همان ایراد را مطرح کند، که آن‌وقت ردیف با شمارندهٔ «تکرار» باز می‌شود.
 *   ۵) موردی که تغییرِ کد می‌خواهد از دستِ مدلِ داخل اسکریپت خارج است. آن ردیف
 *      «نیازمند تعویض کد» علامت می‌خورد و همان لحظه یک پیام تلگرام می‌آید،
 *      تا بروید کد تازه را از Cowork بردارید و جایگزین کنید.
 */

var REPORT_HEADERS = [
  'شناسه مورد', 'تاریخ گزارش', 'تاریخ ثبت', 'اولویت', 'دسته', 'عنوان', 'شرح',
  'دستور برای مدل', 'مسئول', 'وضعیت', 'اقدام انجام‌شده', 'زمان اقدام',
  'قسمت مرتبط', 'تکرار', 'آخرین تکرار', 'اثر انگشت', 'هشدار تلگرام'
];
var RC = { ID: 1, AT: 2, LOGGED: 3, PRI: 4, CAT: 5, TITLE: 6, DETAIL: 7, INSTR: 8,
           OWNER: 9, STATUS: 10, DONE: 11, DONE_AT: 12, EP: 13, SEEN: 14, LAST_SEEN: 15,
           FP: 16, TG: 17 };

var RST = { NEW: 'تازه', APPLIED: 'اعمال شد', NEEDS_CODE: 'نیازمند تعویض کد',
            INSTALLED: 'کد نصب شد — در انتظارِ تأییدِ ناظر',
            CLOSED: 'بسته شد', SKIPPED: 'نادیده گرفته شد' };
var ROWNER_ENGINE = 'موتور';
var ROWNER_CODE = 'کوورک (تغییر کد)';
// مسئولِ ردیف‌های «کدِ اسکریپتِ منبع». عمداً جدا از ROWNER_CODE است: مسیرِ نصبِ
// خودکار فقط engine.gs را نصب می‌کند، و اگر کدِ آنالایزرِ منبع به آن مسیر برسد
// موتور را با کدِ بیگانه جایگزین می‌کند. این ردیف‌ها هرگز نباید آنجا بروند.
var ROWNER_SRCCODE = 'اسکریپتِ منبع (تشخیص)';

/* دستهٔ سومِ یافته‌ها — آن که تا حالا جا نداشت.
 *
 * ROWNER_SRCCODE یعنی «کدِ تحلیلگر ایراد دارد» و عمداً کلمهٔ «کد» در آن نیست تا
 * هرگز واردِ نصبِ خودکارِ خودِ موتور نشود. اما یک حالتِ سوم هم هست که هیچ‌کدام
 * نبود: «خودِ سازوکارِ موتور برای ادارهٔ کدِ منبع ایراد دارد».
 *
 * نمونه‌های واقعی که همین‌طور پیش آمدند: اثرانگشتِ کدِ زنده در موتور جور دیگری
 * حساب می‌شد و هر نصبی را برای همیشه متوقف می‌کرد؛ داوری ترازو نداشت؛
 * تحلیلگرها هیچ راهی برای خبردادن نداشتند. هیچ‌کدام باگِ تحلیلگر نبودند —
 * برای هرکدام باید *کدِ موتور* عوض می‌شد تا دفعهٔ بعد کدِ منبع را بهتر اداره کند.
 *
 * این مسئول کلمهٔ «کد» را دارد، پس reportRow_ آن را به ROWNER_CODE و وضعیتِ
 * «نیازمند تعویض کد» می‌برد — همان صفی که ناظر و کوورک از رویش نسخهٔ تازهٔ موتور
 * می‌سازند. ردیفِ «نیازمند تعویض کد» فقط یک نشانه است، نه حاملِ کد؛ نصب همیشه
 * از manifest.json و engine.gs گیت‌هاب انجام می‌شود. پس هیچ متنی از کدِ تحلیلگر
 * از این راه به موتور نمی‌رسد. */
var ROWNER_ENGSRC = 'کدِ موتور — بخشِ اسکریپت‌های منبع';

// جمله‌هایی که یعنی «باید کد را عوض کنی». هر ردیفی که در تب گزارش‌ها نوشته
// شود و یکی از این‌ها را داشته باشد، همان لحظه پیام تلگرام می‌فرستد — فرقی
// نمی‌کند از گزارش Cowork آمده باشد یا از وارسیِ نسخهٔ کد.
var CODE_ALERT_PAT =
  /(تعویض کد|کد تازه|کد جدید|نسخهٔ تازهٔ کد|نسخه تازه کد|به‌روزرسانی کد|جایگزینی کد|نیازمند تغییر کد|replace the code)/;

// نشانِ «همین نشانه در خروجیِ همین قسمت دوباره دیده شد». فقط خودِ موتور
// (پاس وفاداری و وارسیِ کاملیِ متن) آن را می‌گذارد، و بستنِ دستور در پایانِ
// همان قسمت روی همین تکیه می‌کند.
var RECUR_MARK = 'دوباره دیده شد در قسمت ';

var REPORT_MAX_ROWS = 800;     // بیش از این، ردیف‌های بستهٔ قدیمی هرس می‌شوند
var CODE_ALERTS_PER_RUN = 3;   // بیش از این هشدار در یک اجرا فرستاده نمی‌شود

// یک بار در هر اجرا کافی است. پیش‌تر این نشانه روی خودِ شیء شیت گذاشته
// می‌شد، ولی getSheetByName هر بار شیء تازه‌ای می‌سازد؛ یعنی هر خواندنِ تب
// سه فرمان setNumberFormat روی هزار ردیف می‌فرستاد — از مسیرهایی که اصلاً
// قرار نبود چیزی بنویسند (مثل خلاصهٔ وضعیت داخل وارسیِ سلامت).
var _reportFmtDone = false;

function ensureReportTab_(hub) {
  var sh = ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
  if (!_reportFmtDone) {
    // ستون‌های تاریخ باید متن بمانند. وگرنه شیت آن‌ها را به Date تبدیل می‌کند و
    // مقایسهٔ «تازه‌ترین گزارش» بر اساس نام روز هفته انجام می‌شد.
    try {
      sh.getRange(1, RC.AT, sh.getMaxRows(), 2).setNumberFormat('@');       // تاریخ گزارش، تاریخ ثبت
      sh.getRange(1, RC.DONE_AT, sh.getMaxRows(), 1).setNumberFormat('@');
      sh.getRange(1, RC.LAST_SEEN, sh.getMaxRows(), 1).setNumberFormat('@');
    } catch (e) {}
    _reportFmtDone = true;
  }
  return sh;
}

// ------------------------------------------------------------- اثر انگشت

/**
 * اثر انگشتِ یک مورد: دسته + عنوانِ نرمال‌شده.
 * شرح هر روز کمی فرق می‌کند (عدد و نمونه عوض می‌شود) ولی عنوانِ ایراد ثابت
 * است؛ پس اثر انگشت روی عنوان بسته می‌شود تا «همان ایراد» شناخته شود.
 */
function reportFp_(f) {
  if (f.key) return 'k:' + txNorm(String(f.key));
  // عنوانِ کامل (نه هشت واژهٔ اولش) و با نگه‌داشتنِ رقم‌ها. با صافیِ قبلی،
  // «ایراد شمارهٔ ۳» و «ایراد شمارهٔ ۱۱» یک اثر انگشت می‌گرفتند و مورد دوم
  // بی‌صدا دور ریخته می‌شد.
  var t = txNorm(String(f.title || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
            .replace(/\s+/g, ' ').trim();
  var c = txNorm(String(f.category || '')).replace(/\s+/g, ' ').trim();
  if (!t) {
    // بی‌عنوان: از خودِ دستور اثر انگشت بساز، وگرنه همهٔ موردهای بی‌عنوان
    // یک اثر انگشت می‌گرفتند و فقط اولی ثبت می‌شد.
    t = txNorm(String(f.instruction || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
          .replace(/\s+/g, ' ').trim().slice(0, 120);
  }
  if (!t) t = 'بی‌عنوان ' + fpHash_(JSON.stringify(f));
  t = t.slice(0, 160);
  // «دسته» را ناظر خودش می‌نویسد و از روزی به روز دیگر کمی فرق می‌کند
  // («گزینش» ← «گزینش محتوا»). اگر در کلید بیاید، همان ایراد ردیف دومی
  // می‌گیرد و شمارندهٔ تکرار هیچ‌وقت بالا نمی‌رود. پس کلید فقط روی عنوان است.
  return t + '|' + fpHash_(t);
}

/** کلیدِ نسخهٔ قبلی (دسته + عنوان) — فقط برای پیدا کردنِ ردیف‌های قدیمی. */
function reportFpLegacy_(f) {
  if (f.key) return 'k:' + txNorm(String(f.key));
  var t = txNorm(String(f.title || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
            .replace(/\s+/g, ' ').trim();
  var c = txNorm(String(f.category || '')).replace(/\s+/g, ' ').trim();
  if (!t) {
    t = txNorm(String(f.instruction || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
          .replace(/\s+/g, ' ').trim().slice(0, 120);
  }
  if (!t) return '';
  return c + '|' + t.slice(0, 160) + '|' + fpHash_(c + '|' + t);
}

/** ردیفِ پیشینِ یک مورد: اول با کلیدِ تازه، بعد با کلیدِ قدیمی. */
function findPrevRow_(state, f, fp) {
  var prev = state.byFp[fp];
  if (prev) return prev;
  var lg = reportFpLegacy_(f);
  return (lg && lg !== fp) ? (state.byFp[lg] || null) : null;
}

/** درهم‌سازِ کوتاه و پایدار — برای اینکه دو عنوانِ بلندِ نزدیک‌به‌هم قاطی نشوند. */
function fpHash_(s) {
  var h = 5381;
  s = String(s || '');
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) & 0x7fffffff;
  return h.toString(36);
}

/** خواندن ردیف‌های موجود، کلیدشده با اثر انگشت. */
function loadReportRows_(hub) {
  var sh = ensureReportTab_(hub);
  var out = { byFp: {}, rows: [], sheet: sh, lastRow: sh.getLastRow() };
  if (sh.getLastRow() < 2) return out;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  for (var i = 0; i < v.length; i++) {
    if (!v[i][RC.ID - 1]) continue;
    var rec = { row: i + 2, vals: v[i], fp: String(v[i][RC.FP - 1]) };
    out.rows.push(rec);
    if (rec.fp) out.byFp[rec.fp] = rec;   // آخرین ردیفِ هر اثر انگشت
  }
  return out;
}

// -------------------------------------------------------- برداشتن گزارش‌ها

/**
 * فایل‌های گزارشِ تازه را از فولدر OUTPUT برمی‌دارد.
 * پس از خواندن، نام فایل با پسوند «.ingested» علامت می‌خورد تا دوباره
 * برداشته نشود. (این فایل‌ها ساختهٔ خودِ ماست، نه شیت منبع.)
 */
function pendingReportFiles_() {
  var out = [];
  // اگر تغییر نامِ فایل به هر دلیلی نگیرد، همین سیاهه جلوی برداشتِ دوباره را
  // می‌گیرد. بی آن، یک گزارش هر دو ساعت دوباره خوانده می‌شد.
  // کلید، شناسهٔ فایل است نه نامش: ناظر ممکن است هر روز همان نامِ ثابت را
  // بنویسد (مثلاً _REPORT-latest.json) و در آن حالت کلیدِ نامی یعنی گزارش‌های
  // روزهای بعد هرگز خوانده نمی‌شدند. شناسه هم کوتاه و ثابت‌طول است، پس
  // سقفِ ۹ کیلوبایتیِ ویژگی‌های اسکریپت با نام‌های بلند پر نمی‌شود.
  var done = {};
  try {
    var raw = props_().getProperty(PK.REPORTS_DONE) || '';
    var arr = raw ? raw.split('|') : [];
    for (var d = 0; d < arr.length; d++) if (arr[d]) done[arr[d]] = true;
  } catch (e0) {}
  try {
    var folder = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
    var it = folder.getFiles();
    while (it.hasNext()) {
      var f = it.next(), n = f.getName();
      if (n.indexOf(CFG.REPORT_FILE_PREFIX) !== 0) continue;
      if (n.indexOf('.ingested') !== -1) continue;
      var id = '';
      try { id = String(f.getId()); } catch (eId) { id = ''; }
      if (id && done[id]) continue;
      if (!id && done[n]) continue;        // بازگشت به کلیدِ نامی اگر شناسه نبود
      out.push(f);
    }
  } catch (e) { logLine_('خواندن فولدر گزارش‌ها ناموفق: ' + e.message); }
  out.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
  return out;
}

/**
 * پوشهٔ بایگانیِ گزارش‌های خوانده‌شده، در OUTPUT. ساخته می‌شود اگر نباشد.
 */
function reportArchiveFolder_() {
  var root = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
  var name = CFG.REPORT_ARCHIVE_FOLDER || 'بایگانی — گزارش‌های خوانده‌شده';
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

/**
 * گزارشِ خوانده‌شده را از ریشه به بایگانی می‌برد.
 * چرا مهم است: ریشهٔ OUTPUT جای فایل‌های زندهٔ موتور است — وضعیت، بانکِ محتوا،
 * درخواست‌های در جریان. گزارشِ خوانده‌شده هیچ‌کدامِ این‌ها نیست و ماندنش فقط
 * دیدِ آدم را کور می‌کند. شکست در جابه‌جایی نباید برداشتِ گزارش را بکشد، پس
 * همه‌چیز در try است و خطایش فقط در سیاهه می‌نشیند.
 */
function archiveReportFile_(file) {
  if (CFG.OUT_TIDY === false) return false;
  try {
    var dest = reportArchiveFolder_();
    // moveTo در همهٔ نسخه‌ها نیست؛ راهِ کهنه (افزودن + برداشتن) همه‌جا هست.
    if (typeof file.moveTo === 'function') { file.moveTo(dest); return true; }
    dest.addFile(file);
    DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID).removeFile(file);
    return true;
  } catch (e) {
    logLine_('بردنِ گزارش به بایگانی ناموفق: ' + e.message);
    return false;
  }
}

/**
 * بایگانیِ کهنه را هرس می‌کند. بی این، همان انباشتی که از ریشه برداشتیم یک
 * لایه پایین‌تر تکرار می‌شد.
 */
function pruneReportArchive_(keepDays) {
  var days = Number(keepDays) > 0 ? Number(keepDays) : Number(CFG.REPORT_KEEP_DAYS || 0);
  if (!(days > 0)) return 0;
  var cut = new Date().getTime() - days * 86400000;
  var n = 0;
  try {
    var it = reportArchiveFolder_().getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (String(f.getName()).indexOf(CFG.REPORT_FILE_PREFIX) !== 0) continue;
      var when = f.getLastUpdated ? f.getLastUpdated() : f.getDateCreated();
      if (when && when.getTime() < cut) { f.setTrashed(true); n++; }
    }
  } catch (e) { logLine_('هرسِ بایگانیِ گزارش‌ها ناموفق: ' + e.message); }
  if (n) logLine_('گزارشِ بایگانیِ کهنه پاک شد: ' + n + ' فایل.');
  return n;
}

/** فایل خوانده‌شده را هم با تغییر نام و هم در سیاههٔ داخلی علامت می‌زند. */
function markReportDone_(file, suffix) {
  var n = '', id = '';
  try { n = file.getName(); } catch (e0) {}
  try { id = String(file.getId()); } catch (e1) {}
  try { if (n) file.setName(n + (suffix || '.ingested')); } catch (e) {}
  // بایگانی پس از نام‌گذاری: اگر جابه‌جایی شکست بخورد، نامِ «.ingested» همچنان
  // جلوی برداشتِ دوباره را می‌گیرد.
  archiveReportFile_(file);
  try {
    var raw = props_().getProperty(PK.REPORTS_DONE) || '';
    var arr = raw ? raw.split('|') : [];
    arr.push(id || n);
    if (arr.length > 60) arr = arr.slice(arr.length - 60);
    props_().setProperty(PK.REPORTS_DONE, arr.join('|'));
  } catch (e2) {}
}

/**
 * خطای گذرا هنگام نوشتنِ یک گزارش: فایل «خراب» علامت نمی‌خورد، فقط یک
 * نشانهٔ تلاش به نامش اضافه می‌شود. بعد از سه تلاشِ ناموفق کنار گذاشته
 * می‌شود تا حلقه گیر نکند.
 */
var REPORT_MAX_TRIES = 3;
function retryOrBury_(file, err) {
  var n = '';
  try { n = file.getName(); } catch (e0) { n = ''; }
  var tries = (String(n).match(/\.try/g) || []).length + 1;
  logLine_('گزارش «' + n + '» پردازش نشد (تلاش ' + tries + ' از ' +
           REPORT_MAX_TRIES + '): ' + err.message);
  if (tries >= REPORT_MAX_TRIES) { markReportDone_(file, '.ingested.bad'); return; }
  try { file.setName(n + '.try'); } catch (e1) {}
}

// بودجهٔ هشدارِ تعویض کد برای کلِ یک اجرا (نه هر فراخوانی). هر ردیفِ
// بازگشایی‌شده alertCodeRows_ را جداگانه صدا می‌زد، پس سقفِ محلی عملاً
// وجود نداشت و بیست‌وپنج بازگشایی یعنی بیست‌وپنج پیام و سی ثانیه خوابِ بی‌فایده.
var _codeAlertsSent = 0;
function resetCodeAlertBudget_() { _codeAlertsSent = 0; }

/* ══ یادداشت یافته نیست (۲۳.۸) ══
 * ۲۶ دسامبر تب درست روی سقفِ ۸۰۰ ردیف بود: ۲۸۳ ردیف هیچ دستوری نداشت و ۲۰۱ تای آن حتی عنوان نداشت. هماهنگ‌کننده هر یک-دو
 * ساعت یک `_REPORT-` با پنج تا نُه یادداشت می‌فرستد و هر کدام ردیفِ خودش را می‌گرفت؛ هرس هم «بسته»ها را یک‌کاسه می‌دید، پس در
 * سیزده روز تاریخچهٔ یافته‌های واقعی از ۵۳۳ به ۲۹۰ ردیف رسید — یک هفتهٔ دیگر هیچ نمی‌ماند، و تاریخچه همان چیزی است که تکرار با
 * آن شناخته می‌شود. چهل یادداشت هم با تکرار «تازه (تکرار)» شده و دیگر هرگز بسته نمی‌شدند.
 * یک تعریف، برای هر سه در (گزارش، یافتهٔ خودِ موتور، هرس): بی دستور، بی صاحبِ کد، و نه «جدی». «جدی»ِ بی‌دستور راهِ خودش را
 * دارد — بازگشایی و ارتقا به صفِ کد. */
var NOTE_DONE_ = 'ثبتِ اطلاعاتی — کاری لازم ندارد';

function reportNote_(f) {
  return !String((f && f.instruction) || '').trim() && String((f && f.owner) || '').indexOf('کد') === -1 &&
         String((f && f.priority) || '').indexOf('جدی') === -1 && !(f && f.resolvedIn);   // «در نسخهٔ X برطرف شد» تاریخچهٔ یافته است
}

/** همان تعریف، روی ردیفِ تب. */
function reportNoteRow_(v) {
  return !String(v[RC.INSTR - 1] || '').trim() && String(v[RC.OWNER - 1] || '') !== ROWNER_CODE &&
         String(v[RC.STATUS - 1] || '') !== RST.NEEDS_CODE && String(v[RC.PRI - 1] || '').indexOf('جدی') === -1;
}

/** یادداشتی که دوباره آمد: متنش تازه می‌شود و شمارنده بالا می‌رود — باز نمی‌شود، و اگر باز مانده بود بسته می‌شود. */
function noteTouch_(v, at, f) {
  var s = String(v[RC.STATUS - 1] || ''), was = parseWhen_(v[RC.LAST_SEEN - 1]), now = parseWhen_(at);
  v[RC.SEEN - 1] = (Number(v[RC.SEEN - 1]) || 1) + 1;
  if (isNaN(was) || isNaN(now) || now >= was) {          // نوبتِ قدیمی متنِ تازه را پس نمی‌زند
    v[RC.LAST_SEEN - 1] = String(at);
    if (f.title) v[RC.TITLE - 1] = String(f.title).slice(0, 300);
    if (f.detail) v[RC.DETAIL - 1] = String(f.detail).slice(0, 2000);
    if (f.priority) v[RC.PRI - 1] = String(f.priority);
  }
  if (s === RST.NEW || s.indexOf('تکرار') !== -1) {
    v[RC.STATUS - 1] = RST.CLOSED; v[RC.DONE - 1] = NOTE_DONE_; v[RC.DONE_AT - 1] = nowStr_();
  }
}

/** یادداشتی که حالا دستور یا صاحبِ کد دارد، یافته است: همان ردیف، با وضعیتِ یافتهٔ تازه — بی مقایسهٔ ساعت‌ها. */
function notePromote_(v, rep, f, fp) {
  var fresh = reportRow_(rep, f, 0, fp);
  [RC.PRI, RC.CAT, RC.TITLE, RC.DETAIL, RC.INSTR, RC.OWNER, RC.STATUS, RC.DONE, RC.DONE_AT, RC.TG].forEach(function (c) {
    if (fresh[c - 1] === '' && (c === RC.TITLE || c === RC.DETAIL)) return;
    v[c - 1] = fresh[c - 1];
  });
  v[RC.SEEN - 1] = (Number(v[RC.SEEN - 1]) || 1) + 1;
  v[RC.LAST_SEEN - 1] = fresh[RC.LAST_SEEN - 1];
}

/* گزارش‌ها همیشه یک شکل ندارند: `{key, severity, text}` بی عنوان و بی شرح بود و بی‌صدا دور ریخته می‌شد؛ `{type, item, detail}` ردیفِ
 * بی‌عنوان می‌ساخت. `severity`/`type` فقط در متن می‌آید: «critical»ِ یک تسکِ ساعتی نباید خودش ردیفِ «جدی» و صفِ کد بسازد. */
function reportItem_(f) {
  if (!f || typeof f !== 'object') return null;
  var o = {}, sv = String(f.severity || f.type || '').trim();
  for (var k in f) if (Object.prototype.hasOwnProperty.call(f, k)) o[k] = f[k];
  if (!o.title) o.title = f.item || f.name || '';
  if (!o.detail) o.detail = f.text || f.note || f.message || '';
  if (!o.title && !o.instruction && !o.detail) return null;
  if (!f.title && o.detail && sv) o.detail = '[' + sv + '] ' + o.detail;
  if (!o.title && reportNote_(o)) o.title = String(f.key || '');
  return o;
}

/** خانوادهٔ فایل: «coordinator» از `_REPORT-coordinator-2026-12-26-2029.json`؛ گزارشِ روزانهٔ ناظر خانواده ندارد (''). */
function reportFamily_(name) {
  var m = String(name || '').replace(CFG.REPORT_FILE_PREFIX, '').replace(/\.(json|try|ingested|bad).*$/i, '')
            .match(/[A-Za-z\u0600-\u06FF][A-Za-z\u0600-\u06FF_-]*/);
  return m ? m[0].replace(/[-_]+$/, '').toLowerCase() : '';
}

/** یادداشت‌های یک نوبت، در یک متن — هر کدام سهمِ برابر دارد تا آخری‌ها نیفتند. متنِ کامل در فایلِ بایگانی‌شده هست. */
function reportDigest_(fam, notes, at) {
  var room = Math.max(60, Math.floor(1990 / notes.length) - 4), L = [];
  for (var i = 0; i < notes.length; i++) {
    var t = String(notes[i].title || ''), d = String(notes[i].detail || '');
    L.push('• ' + (t && d ? t + ': ' + d : (t || d)).replace(/\s+/g, ' ').slice(0, room));
  }
  return { priority: 'اطلاعاتی', category: 'اطلاعاتی', key: 'notes-' + fam, instruction: '', owner: ROWNER_ENGINE,
           title: 'یادداشت‌های «' + fam + '» — آخرین نوبت ' + at + ' (' + notes.length + ' مورد)', detail: L.join('\n') };
}

/* زمانِ گزارشی که `at` ندارد. ناظر و هماهنگ‌کننده `generatedAt` می‌نویسند (سه شکل: «… 20:29»، «… 19:29 Dubai» و ISO با منطقه) و موتور تا
 * ۲۳.۷ ساعتِ **خواندن** را ثبت می‌کرد: گزارشی که پیش از نصبِ یک نسخه نوشته و پس از آن خوانده می‌شد، ردیفِ تازه‌جواب‌گرفته را
 * «دوباره دیده شد» باز می‌کرد. اگر نوشته نامعتبر یا جلوتر از ساختِ خودِ فایل بود، زمانِ ساختِ فایل می‌آید. */
function reportWhen_(rep, file) {
  var made = NaN;
  try { made = file.getDateCreated().getTime(); } catch (e) {}
  if (isNaN(made)) made = new Date().getTime();
  var fmt = function (t) { return Utilities.formatDate(new Date(t), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm'); };
  var m = String(rep.generatedAt || rep.createdAt || '')
            .match(/^\s*(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2}(?:\.\d+)?)?\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})?/);
  if (!m) return fmt(made);
  var out = m[1] + ' ' + m[2];
  if (m[4]) {
    var t = Date.parse(m[1] + 'T' + m[2] + ':00' + (/^[A-Z]/.test(m[4]) ? 'Z' : m[4]));
    if (isNaN(t)) return fmt(made);
    out = fmt(t);
  }
  return out > fmt(made + 15 * 60000) || out < fmt(made - 7 * 86400000) ? fmt(made) : out;
}

/* شناسهٔ گزارش، یکتا در تب. ۲۶ دسامبر ۶۷ شناسه روی ۱۸۸ ردیف مشترک بود (دو فایل در یک دقیقه خوانده شوند، هر دو
 * `RPT-<همان دقیقه>` می‌گرفتند) — و جوابِ یک نسخه به `…#1` همهٔ هم‌نام‌ها را می‌بست. ردیف‌های قدیمی دست نمی‌خورند. */
function reportRid_(rep, state) {
  var rid = String(rep.reportId || '').trim() ||
            'RPT-' + (String(rep.at || nowStr_()).replace(/[^0-9]/g, '').slice(0, 12) || String(new Date().getTime()));
  var used = {}, rows = (state && state.rows) || [];
  for (var i = 0; i < rows.length; i++) used[String(rows[i].vals[RC.ID - 1]).replace(/#[^#]*$/, '')] = true;
  if (!used[rid]) return rid;
  for (var k = 0; k < 25; k++) {
    var c = rid + String.fromCharCode(98 + k);           // b، c، …
    if (!used[c]) return c;
  }
  return rid + '-' + String(new Date().getTime());
}

/** یک مورد را به ردیفِ تب تبدیل می‌کند. */
function reportRow_(rep, f, idx, fp) {
  var owner = (String(f.owner || '').indexOf('کد') !== -1) ? ROWNER_CODE : ROWNER_ENGINE;
  var status = (owner === ROWNER_CODE) ? RST.NEEDS_CODE : RST.NEW;
  var done = '', doneAt = '';
  // موردی که «دستور برای مدل» ندارد کارِ بازی نیست؛ فقط ثبتِ تاریخی است
  // (سرجمعِ گزارش، یادداشت اطلاعاتی). اگر «تازه» بماند، هیچ‌وقت بسته نمی‌شود
  // و هرسِ تب هرگز جا باز نمی‌کند — تب بی‌پایان بزرگ می‌شد.
  if (owner !== ROWNER_CODE && !String(f.instruction || '').trim()) {
    status = RST.CLOSED;
    done = NOTE_DONE_;
    doneAt = nowStr_();
  }
  // اگر ناظر خودش می‌داند این مورد قبلاً برطرف شده (مثلاً در نسخهٔ تازهٔ کد)،
  // ردیف به‌عنوان تاریخچه ثبت می‌شود، نه کارِ باز.
  if (f.resolvedIn) {
    status = RST.APPLIED;
    done = 'در ' + String(f.resolvedIn) + ' برطرف شد' + (f.doneNote ? ' — ' + f.doneNote : '');
    doneAt = nowStr_();
  }
  /* ══ شناسه باید یکتا باشد، وگرنه بستنِ یک ردیف ردیفِ دیگری را هم می‌بندد ══
   * تا امروز گزارشِ بی‌شناسه به رشتهٔ برهنهٔ 'RPT' برمی‌گشت، پس هر گزارشِ
   * بی‌شناسه ردیف‌های `RPT#1`، `RPT#2`… می‌ساخت — و این نام‌ها بینِ گزارش‌های
   * کاملاً متفاوت مشترک می‌شدند.
   *
   * هزینه‌اش را سه گزارشِ پیاپیِ ناظر نوشتند (۱۷، ۱۸ و ۱۹ سپتامبر): «هنوز
   * باز، هنوز جدی»، و هر بار ناظر از بستنِ ردیف‌های واقعاً پاسخ‌گرفته صرفِ‌نظر
   * کرد چون نمی‌توانست مطمئن باشد کدام ردیف را می‌بندد. یعنی یک خطِ کد،
   * سه روز، خودِ سازوکارِ خوداصلاحی را قفل کرده بود.
   *
   * ردیف‌های قدیمی دست نمی‌خورند — قاعدهٔ ثابتِ این مخزن: تحلیل‌های پیشین
   * هرگز خراب نمی‌شوند. این فقط شناسه‌های **تازه** را یکتا می‌کند. */
  var rid = String(rep.reportId || '').trim();
  if (!rid) {
    var stamp = String(rep.at || nowStr_()).replace(/[^0-9]/g, '').slice(0, 12);
    rid = 'RPT-' + (stamp || String(new Date().getTime()));
  }
  var id = rid + '#' + (idx + 1);
  return [id, String(rep.at || nowStr_()), nowStr_(),
          String(f.priority || 'متوسط'), reportCat_(f, owner === ROWNER_CODE),
          String(f.title || '').slice(0, 300), String(f.detail || '').slice(0, 2000),
          String(f.instruction || '').slice(0, 1500), owner, status, done, doneAt,
          rep.episode || '', 1, String(rep.at || nowStr_()), fp, ''];
}

/**
 * برداشتنِ همهٔ گزارش‌های تازه و نوشتنشان در تب.
 * منطق ضدتکرار:
 *   • اثر انگشتِ تازه            → ردیف تازه
 *   • اثر انگشتِ تکراری و ردیفِ باز → فقط شمارندهٔ «تکرار» و «آخرین تکرار»
 *   • اثر انگشتِ تکراری و ردیفِ بسته با گزارشِ تازه‌تر از زمانِ اقدام
 *                                → دوباره باز می‌شود («تازه (تکرار)»)
 */
function ingestReports_(hub, deadline) {
  hub = hub || getHub_();
  var files = pendingReportFiles_();
  if (!files.length) return { files: 0, added: 0, repeated: 0, reopened: 0, codeItems: 0 };

  // این تابع از انتهای همگام‌سازی هم صدا زده می‌شود، یعنی وقتی بیشترِ سقفِ
  // شش‌دقیقه‌ای خرج شده. بی مهلت، چند فایلِ گزارش با چند هشدار تلگرام
  // (که هرکدام تا نود ثانیه عقب‌نشینیِ ۴۲۹ دارد) اجرا را می‌کشتند و
  // checkCodeUpdate_ و writeStatus_ بعدش هرگز اجرا نمی‌شدند.
  var stopAt = deadline || (new Date().getTime() + 90 * 1000);
  resetCodeAlertBudget_();

  var state = loadReportRows_(hub);
  var sh = state.sheet;
  var added = 0, repeated = 0, reopened = 0, codeItems = 0, done = 0;

  for (var i = 0; i < files.length; i++) {
    if (new Date().getTime() > stopAt) {
      logLine_('برداشت گزارش‌ها: ' + (files.length - i) +
               ' فایل به اجرای بعد موکول شد (مهلتِ این اجرا تمام شد).');
      break;
    }
    // هر فایل جداگانه و کامل پردازش می‌شود: خوانده، نوشته، و تازه بعدش
    // «خوانده‌شده» علامت می‌خورد. پیش‌تر همهٔ فایل‌ها با هم پردازش و نوشتن
    // در آخر انجام می‌شد؛ یک خطا وسط کار یعنی موردهای خوانده‌شده دور ریخته
    // می‌شدند در حالی که فایلشان مصرف‌شده علامت خورده بود — و فایلِ خراب هم
    // هر اجرا دوباره خطا می‌داد و کلِ حلقه برای همیشه می‌ایستاد.
    var r = null;
    try {
      r = ingestOneReport_(hub, sh, state, files[i]);
    } catch (eOne) {
      // خطاهای ساختاری داخلِ ingestOneReport_ خودشان رسیدگی می‌شوند؛ این‌جا
      // فقط خطاهای گذرا می‌رسند (وقفهٔ سرویس شیت، شکستِ setValues). آن‌ها
      // نباید گزارشِ سالمِ آن روز را برای همیشه بسوزانند: دو بار دیگر تلاش
      // می‌شود و تازه بعدش «خراب» علامت می‌خورد.
      retryOrBury_(files[i], eOne);
      continue;
    }
    added += r.added; repeated += r.repeated; reopened += r.reopened; codeItems += r.codeItems;
    done++;
  }
  // هشدارهایی که دفعهٔ قبل نرسیدند، دوباره تلاش می‌شوند
  try { retryFailedCodeAlerts_(hub, sh); } catch (eRt) {}
  // پس از پردازشِ همهٔ فایل‌ها، تب هرس می‌شود (نه بین فایل‌ها)
  try { pruneReportTab_(sh); } catch (ePr) { logLine_('هرس تب گزارش‌ها ناموفق: ' + ePr.message); }

  logLine_('گزارش نظارت: ' + done + ' فایل خوانده شد — ' + added + ' مورد تازه، ' +
           repeated + ' تکرار، ' + reopened + ' بازگشایی' +
           (codeItems ? '، ' + codeItems + ' مورد نیازمند تعویض کد' : '') + '.');
  return { files: done, added: added, repeated: repeated,
           reopened: reopened, codeItems: codeItems };
}

/**
 * گزارشی که خوانده نشد، باید *دیده* شود.
 *
 * ══ چرا این لازم شد (۲۵ اوت) ══
 * تسکِ غنی‌سازی هر ساعت یک `_REPORT-enrich-*.json` می‌نویسد. شکلش با آنچه
 * موتور می‌خواند نمی‌خواند، پس **هر ساعت** رد می‌شد، `.ingested.bad` علامت
 * می‌خورد، بایگانی می‌شد — و تنها ردش یک سطر در سیاههٔ داخلی بود. یعنی حلقهٔ
 * بازخوردِ آن تسک ماه‌ها قطع بود و هیچ‌کس خبر نداشت؛ صاحبِ برنامه هم دقیقاً
 * همین را پرسیده بود: «آیا واقعاً به این گزارش‌ها توجهی می‌شود؟»
 *
 * یک گزارشِ ناخوانا از نبودِ گزارش بدتر است: نویسنده‌اش فکر می‌کند خبر داده.
 * پس رد شدن خودش یک یافته می‌شود، با کلیدِ ثابت تا تکرارش شمرده شود، و
 * دستوری که دقیقاً شکلِ درست را می‌گوید.
 */
function reportRejected_(hub, file, why) {
  var nm = String((file && file.getName && file.getName()) || 'بی‌نام');
  try {
    logSelfFinding_(hub || getHub_(), {
      priority: 'متوسط', category: 'گزارش‌های نظارت',
      // کلید بر پایهٔ *خانوادهٔ* نام است نه نامِ کاملِ فایل: هر ساعت یک نامِ
      // تازه یعنی هر ساعت یک ردیفِ تازه، و تکرار — که تنها نشانهٔ «هنوز
      // خراب است» است — هرگز شمرده نمی‌شد.
      key: 'report-unreadable-' + nm.replace(/[0-9]+/g, '#').slice(0, 60),
      title: 'گزارشِ «' + nm + '» خوانده نشد و دور ریخته شد',
      detail: 'علت: ' + String(why || '') + '. فایل با پسوندِ .ingested.bad ' +
              'بایگانی شد. تا وقتی شکلش درست نشود، هرچه آن تسک گزارش می‌کند ' +
              'به هیچ‌کس نمی‌رسد.',
      instruction: 'شکلِ درست: {"generatedAt":"…","source":"…","findings":[' +
                   '{"priority":"جدی|متوسط|جزئی|زیاد|کم","category":"…","key":"…",' +
                   '"title":"…","detail":"…","instruction":"…","owner":"…"}]} — ' +
                   'کلیدِ findings باید آرایه باشد، حتی وقتی خالی است. ' +
                   'و کنارش «checks»: [{"key":"…","verdict":"سالم|ایراد|نشد",' +
                   '"note":"…"}] برای وارسی‌های روزانه.',
      owner: ROWNER_ENGINE
    });
  } catch (e) {}
}

/** یک فایل گزارش: خواندن، نوشتن، و تنها در صورت موفقیت علامت‌زدن. */
function ingestOneReport_(hub, sh, state, file) {
  var out = { added: 0, repeated: 0, reopened: 0, codeItems: 0 };
  var rep;
  try { rep = JSON.parse(file.getBlob().getDataAsString()); }
  catch (e) {
    logLine_('گزارش «' + file.getName() + '» خوانده نشد: ' + e.message);
    reportRejected_(hub, file, 'JSON نبود: ' + String(e.message).slice(0, 120));
    markReportDone_(file, '.ingested.bad');
    return out;
  }
  if (!rep || typeof rep !== 'object' || Object.prototype.toString.call(rep) === '[object Array]') {
    logLine_('گزارش «' + file.getName() + '» ساختار درستی ندارد؛ رد شد.');
    reportRejected_(hub, file, 'شیءِ JSON نبود (آرایه یا مقدارِ ساده بود)');
    markReportDone_(file, '.ingested.bad');
    return out;
  }
  var findings = rep.findings;
  if (Object.prototype.toString.call(findings) !== '[object Array]') {
    logLine_('گزارش «' + file.getName() + '» فیلد findings به‌شکل فهرست ندارد؛ رد شد.');
    reportRejected_(hub, file, 'فیلدِ findings آرایه نبود (' +
                    (findings === undefined ? 'اصلاً نبود' : typeof findings) + ')');
    markReportDone_(file, '.ingested.bad');
    return out;
  }

  try {
    var nChk = monChecksIngest_(rep, file.getName());
    try { codeTaskIngest_(rep); } catch (eCt) {}
    try { var nReq = reqIngest_(rep); if (nReq) logLine_('گزارش نظارت: ' + nReq + ' داوری روی دفترِ درخواست‌ها.'); }
    catch (eRq) {}
    if (nChk) logLine_('گزارش نظارت: ' + nChk + ' وارسیِ روزانه ثبت شد.');
  } catch (eChk) {}

  // خطِ سرجمعِ گزارش هم ثبت می‌شود، وگرنه «ثبتِ کاملِ گزارش» ناقص می‌ماند
  var all = findings.slice(), sumKey = 'summary-' + String(rep.reportId || rep.at || '');
  // کلیدِ سرجمع پیش از پر شدنِ `at` ساخته می‌شود: گزارشِ روزانه `at` ندارد و سرجمعش یک ردیفِ همیشگی است، نه هر روز یکی.
  if (!rep.at) rep.at = reportWhen_(rep, file);
  rep.reportId = reportRid_(rep, state);
  if (rep.summary) {
    all.unshift({ priority: 'اطلاعاتی', category: 'اطلاعاتی', key: sumKey,
                  title: 'سرجمعِ گزارش ' + String(rep.at || ''),
                  detail: String(rep.summary), instruction: '', owner: 'موتور' });
  }
  /* یادداشت‌های یک تسکِ دیگر (نه گزارشِ روزانهٔ ناظر) یک ردیف‌اند و همان ردیف هر نوبت تازه می‌شود. به یافتهٔ واقعی هم دست
     نمی‌زنند: «حل شد»ی که با کلیدِ همان یافته می‌آید نباید آن را «دوباره دیده شد» باز کند. */
  var fam = reportFamily_(file.getName()), items = [], notes = [];
  for (var q = 0; q < all.length; q++) {
    var g = reportItem_(all[q]);
    if (!g) continue;
    if (fam && reportNote_(g)) notes.push(g); else items.push({ f: g, n: q });
  }
  if (notes.length) items.push({ f: reportDigest_(fam, notes, rep.at), n: all.length });

  var add = [], seenHere = {};
  for (var j = 0; j < items.length; j++) {
    var f = items[j].f;
    var fp = reportFp_(f);
    var prev = findPrevRow_(state, f, fp);

    if (prev) {
      if (seenHere[fp]) continue;           // همان مورد دو بار در همین فایل
      seenHere[fp] = true;
      var res = touchExisting_(sh, prev, rep, f);
      if (res === 'reopen') out.reopened++; else out.repeated++;
      continue;
    }
    if (seenHere[fp]) continue;
    seenHere[fp] = true;
    var row = reportRow_(rep, f, items[j].n, fp);
    if (String(row[RC.STATUS - 1]) === RST.NEEDS_CODE) out.codeItems++;
    add.push(row);
    out.added++;
  }

  if (add.length) {
    var start = sh.getLastRow() + 1;
    var need = (start + add.length - 1) - sh.getMaxRows();
    if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
    sh.getRange(start, 1, add.length, REPORT_HEADERS.length).setValues(add);
    // ردیف‌های تازه باید فوراً در نقشهٔ اثر انگشت بنشینند، وگرنه فایلِ بعدی
    // در همین اجرا برایشان ردیف دوم می‌ساخت.
    for (var a = 0; a < add.length; a++) {
      var recNew = { row: start + a, vals: add[a], fp: String(add[a][RC.FP - 1]) };
      state.rows.push(recNew);
      state.byFp[recNew.fp] = recNew;
    }
    alertCodeRows_(hub, start, add, sh);
  }
  markReportDone_(file, '.ingested');
  // هرس این‌جا انجام نمی‌شود: حذفِ ردیف شماره‌ها را جابه‌جا می‌کند و نقشهٔ
  // state که فایلِ بعدیِ همین اجرا با آن کار می‌کند، به ردیف‌های غلط اشاره
  // می‌کرد. هرس یک بار در پایانِ همهٔ فایل‌ها انجام می‌شود.
  return out;
}

/**
 * موردی که قبلاً ردیف دارد.
 * دو نکتهٔ مهم:
 *   • متنِ تازه جایگزین می‌شود. پیش‌تر وقتی ردیف باز بود فقط شمارنده بالا
 *     می‌رفت و شرح و دستورِ تازه دور ریخته می‌شد.
 *   • ردیفی که مالکش «کد» است، هنگام بازگشایی همان «نیازمند تعویض کد» می‌ماند
 *     — وگرنه از شمارشِ کارهای کد بیرون می‌افتاد، هشدار تلگرامش نمی‌رفت، و
 *     در «باز» می‌نشست که هیچ‌وقت پاک نمی‌شد.
 */
function touchExisting_(sh, prev, rep, f) {
  var st = String(prev.vals[RC.STATUS - 1]);
  var isCode = String(prev.vals[RC.OWNER - 1]) === ROWNER_CODE;

  // ردیفی که شما دستی «نادیده گرفته شد» کرده‌اید، دیگر باز نمی‌شود — فقط
  // شمارنده‌اش بالا می‌رود. وگرنه هیچ راهی برای خاموش کردنِ یک موردِ نادرست
  // نبود و هر گزارشِ بعدی دوباره به پرامپت تزریقش می‌کرد.
  if (st === RST.SKIPPED) {
    prev.vals[RC.SEEN - 1] = (Number(prev.vals[RC.SEEN - 1]) || 1) + 1;
    var lsSk = String(rep.at || nowStr_());
    if (parseWhen_(lsSk) >= parseWhen_(String(prev.vals[RC.LAST_SEEN - 1] || '')) ||
        !String(prev.vals[RC.LAST_SEEN - 1] || '')) prev.vals[RC.LAST_SEEN - 1] = lsSk;
    try { sh.getRange(prev.row, 1, 1, REPORT_HEADERS.length).setValues([prev.vals]); } catch (eSk) {}
    return 'repeat';
  }
  if (reportNoteRow_(prev.vals)) {
    var told = !!String(f.instruction || '').trim() || String(f.owner || '').indexOf('کد') !== -1;
    var plain = !told && (reportNote_(f) || !!f.resolvedIn);
    if (plain || told) {                                 // «جدی»ِ بی‌دستور به راهِ قدیمیِ پایین می‌رود (بازگشایی و ارتقا)
      if (plain) noteTouch_(prev.vals, String(rep.at || nowStr_()), f);
      else notePromote_(prev.vals, rep, f, prev.fp);
      sh.getRange(prev.row, 1, 1, REPORT_HEADERS.length).setValues([prev.vals]);
      if (!plain) alertCodeRows_(null, prev.row, [prev.vals], sh);
      return plain ? 'repeat' : 'reopen';
    }
  }
  var doneAt = parseWhen_(prev.vals[RC.DONE_AT - 1]);
  var repAt = parseWhen_(rep.at || nowStr_());
  var isOpen = (st === RST.NEW || st === RST.NEEDS_CODE || st.indexOf('تکرار') !== -1);

  prev.vals[RC.SEEN - 1] = (Number(prev.vals[RC.SEEN - 1]) || 1) + 1;
  // «آخرین تکرار» فقط جلو می‌رود؛ گزارشِ قدیمی نباید تاریخ را عقب بکشد
  var prevSeen = parseWhen_(prev.vals[RC.LAST_SEEN - 1]);
  if (isNaN(prevSeen) || isNaN(repAt) || repAt >= prevSeen) {
    prev.vals[RC.LAST_SEEN - 1] = String(rep.at || nowStr_());
  }
  if (f.detail) prev.vals[RC.DETAIL - 1] = String(f.detail).slice(0, 2000);
  if (f.instruction) prev.vals[RC.INSTR - 1] = String(f.instruction).slice(0, 1500);
  if (f.priority) prev.vals[RC.PRI - 1] = String(f.priority);
  if (f.to) prev.vals[RC.CAT - 1] = reportCat_({ category: prev.vals[RC.CAT - 1], to: f.to }, isCode);   // ۲۳.۵

  /* ══ یافتهٔ «جدی»ِ مالِ موتور که تکرار می‌شود، خودبه‌خود حل نمی‌شود ══
   *
   * `reportRow_` مالک را از روی کلمهٔ «کد» تشخیص می‌دهد: هرچه «کد» نداشته
   * باشد `ROWNER_ENGINE` می‌شود و وضعیتش «تازه» — نه «نیازمند تعویض کد».
   * برای ایرادهای محتوایی درست است: موتور دستورِ اصلاح را به قسمتِ بعد
   * تزریق می‌کند و خودش جبران می‌شود.
   *
   * ولی ۱۰ تا ۲۰ سپتامبر یک ضدنمونه داد: تسکِ غنی‌سازی هر روز یافته‌ای
   * «جدی» با مالکِ «موتور» می‌نوشت — «موتور از ۱۲ سپتامبر هیچ درخواستی
   * ننوشته» — و چون «کد» در مالکش نبود، هرگز وارد صفی نشد که نسخهٔ بعدی از
   * رویش ساخته می‌شود. ده روز دیده شد، نوشته شد، و هیچ‌کس موظف نبود برش
   * دارد. دیدن هیچ‌وقت نیمهٔ گم‌شده نبود؛ **موظف‌شدن** بود.
   *
   * پس: «جدی» + مالِ موتور + `ENGINE_ESCALATE_SEEN` بار دیده‌شده یعنی
   * «قسمتِ بعد درستش می‌کند» دیگر ادعای معتبری نیست. یک بار دیدن ارتقا
   * نمی‌دهد — یک شبِ بد باید بتواند یک شبِ بد بماند. */
  var escalated = false;
  if (!isCode && String(prev.vals[RC.STATUS - 1]) !== RST.SKIPPED) {
    var pri = String(f.priority || prev.vals[RC.PRI - 1] || '');
    var seenN = Number(prev.vals[RC.SEEN - 1]) || 1;
    var need = Math.max(2, Number(CFG.ENGINE_ESCALATE_SEEN) || 3);
    if (pri.indexOf('جدی') !== -1 && seenN >= need) {
      prev.vals[RC.OWNER - 1] = ROWNER_CODE;
      prev.vals[RC.STATUS - 1] = RST.NEEDS_CODE;
      prev.vals[RC.DONE - 1] = 'ارتقا به صفِ کد — ' + seenN +
                               ' بار دیده شد و خودبه‌خود حل نشد.';
      prev.vals[RC.TG - 1] = '';      // هشدارِ تازه لازم است
      isCode = true;
      escalated = true;
    }
  }

  var verdict = 'repeat';
  if (!isOpen && (isNaN(doneAt) || isNaN(repAt) || repAt > doneAt)) {
    prev.vals[RC.STATUS - 1] = isCode ? RST.NEEDS_CODE : (RST.NEW + ' (تکرار)');
    prev.vals[RC.DONE - 1] = 'بازگشایی شد — ایراد دوباره گزارش شد (' +
                             String(rep.at || nowStr_()) + ')';
    prev.vals[RC.TG - 1] = '';        // هشدار تازه لازم است
    verdict = 'reopen';
  }
  sh.getRange(prev.row, 1, 1, REPORT_HEADERS.length).setValues([prev.vals]);
  if (verdict === 'reopen' || escalated) {
    alertCodeRows_(null, prev.row, [prev.vals], sh);
  }
  return escalated && verdict === 'repeat' ? 'escalate' : verdict;
}

/* تب گزارش‌ها نباید بی‌مرز رشد کند. ردیفِ باز هرگز هرس نمی‌شود؛ از بقیه، **تاریخچهٔ یافته‌ها اول جا می‌گیرد** و یادداشت‌ها آنچه
 * می‌ماند (دستِ‌کم یک گوشه، تا تازه‌ترین یادداشت هم دیده شود). در هر دو گروه، آن که دیرتر دیده یا کار رویش شده می‌ماند — نه
 * آن که دیرتر ثبت شده: یافته‌ای که اوت ثبت و دیروز بسته شد تازه‌تر از یادداشتِ هفتهٔ پیش است (۲۳.۸). */
function pruneReportTab_(sh) {
  var last = sh.getLastRow();
  if (last - 1 <= REPORT_MAX_ROWS) return;
  var v = sh.getRange(2, 1, last - 1, REPORT_HEADERS.length).getValues();
  var keep = [], hist = [], notes = [];
  var when = function (r) {
    var best = 0;
    [RC.LAST_SEEN, RC.DONE_AT, RC.LOGGED].forEach(function (c) {
      var t = parseWhen_(r[c - 1]);
      if (!isNaN(t) && t > best) best = t;
    });
    return best;
  };
  for (var i = 0; i < v.length; i++) {
    var st = String(v[i][RC.STATUS - 1]);
    if (st !== RST.APPLIED && st !== RST.CLOSED && st !== RST.SKIPPED) keep.push(v[i]);
    else (st === RST.CLOSED && reportNoteRow_(v[i]) ? notes : hist).push({ r: v[i], t: when(v[i]), i: i });
  }
  var room = REPORT_MAX_ROWS - keep.length, nOpen = keep.length, nHist = hist.length, nNote = notes.length;
  if (room > 0) {
    var forNotes = Math.min(nNote, Math.max(room - nHist, Math.min(60, Math.floor(room / 5))));
    var newest = function (list, n) {
      return list.sort(function (a, b) { return b.t - a.t || b.i - a.i; }).slice(0, Math.max(0, n))
                 .map(function (x) { return x.r; });
    };
    hist = newest(hist, room - forNotes); notes = newest(notes, forNotes);
    keep = hist.concat(notes, keep);
  } else {
    if (nHist + nNote) {
      logLine_('هشدار: ' + nOpen + ' ردیفِ باز در تب گزارش‌ها از سقف ' +
               REPORT_MAX_ROWS + ' گذشته؛ ردیف‌های باز حذف نمی‌شوند.');
    }
    hist = []; notes = [];
  }
  // ترتیب زمانی حفظ شود
  keep.sort(function (a, b) {
    var x = parseWhen_(a[RC.LOGGED - 1]), y = parseWhen_(b[RC.LOGGED - 1]);
    if (isNaN(x) || isNaN(y)) return 0;
    return x - y;
  });
  sh.getRange(2, 1, keep.length, REPORT_HEADERS.length).setValues(keep);
  var tail = (last - 1) - keep.length;
  if (tail > 0) sh.getRange(2 + keep.length, 1, tail, REPORT_HEADERS.length).clearContent();
  logLine_('تب گزارش‌ها هرس شد: ' + tail + ' ردیف رفت (یادداشت ' + (nNote - notes.length) + '، یافتهٔ بسته ' +
           (nHist - hist.length) + ') — ماند: باز ' + nOpen + '، یافتهٔ بسته ' + hist.length + '، یادداشت ' + notes.length + '.');
}

// --------------------------------------------------- هشدار تلگرامِ تعویض کد

/**
 * هر ردیفِ تازه‌نوشته را وارسی می‌کند؛ اگر «باید کد عوض شود» بود، پیام
 * تلگرام می‌فرستد و ستون هشدار را پر می‌کند تا دوباره فرستاده نشود.
 */
function alertCodeRows_(hub, startRow, rows, shOpt) {
  var sh = shOpt || ensureReportTab_(hub || getHub_());
  var delivered = 0;      // فقط ارسال‌های موفق — خروجیِ تابع همین است
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    // فقط ارسالِ موفق جلوی تلاشِ دوباره را می‌گیرد. پیش‌تر «ناموفق» هم در
    // همین ستون می‌نشست و همان ردیف دیگر هرگز هشدار نمی‌گرفت.
    if (String(r[RC.TG - 1] || '').indexOf('ارسال شد') === 0) continue;
    var stt = String(r[RC.STATUS - 1]);
    if (stt === RST.APPLIED || stt === RST.CLOSED || stt === RST.SKIPPED) continue;

    // شرطِ هشدار: یا مالکِ ردیف «کد» است، یا خودِ عنوان/وضعیت/دستور می‌گوید
    // کد باید عوض شود. ستون «شرح» عمداً بیرون است — جمله‌ای مثل «با
    // به‌روزرسانی کد بهتر شد» در شرحِ یک ایرادِ عادی، هشدارِ الکی می‌ساخت.
    var isCode = String(r[RC.OWNER - 1]) === ROWNER_CODE || stt === RST.NEEDS_CODE;
    var says = CODE_ALERT_PAT.test([r[RC.STATUS - 1], r[RC.TITLE - 1], r[RC.INSTR - 1]].join(' '));
    if (!isCode && !says) continue;

    // سقفِ هر اجرا. بی این، بیست‌وپنج ردیفِ کد پشت‌سرهم پیام می‌فرستادند و
    // هر ۴۲۹ تلگرام تا سی ثانیه خواب می‌آورد — یعنی رد شدن از سقف شش دقیقه.
    if (_codeAlertsSent >= CODE_ALERTS_PER_RUN) {
      logLine_('هشدار تعویض کد: ' + (rows.length - i) +
               ' مورد دیگر ماند؛ در اجرای بعد فرستاده می‌شود.');
      break;
    }
    // مکث پیش از ارسالِ بعدی، نه بعد از آخری (خوابِ آخری هیچ فایده‌ای نداشت)
    if (_codeAlertsSent > 0) { try { Utilities.sleep(1200); } catch (e4) {} }

    var msg = '🛠 <b>کد موتور باید تعویض شود</b>\n\n' +
              '<b>' + tgEsc_(String(r[RC.TITLE - 1])) + '</b>\n' +
              tgEsc_(String(r[RC.DETAIL - 1]).slice(0, 600)) + '\n\n' +
              (r[RC.INSTR - 1] ? '<b>چه باید بشود:</b> ' +
                 tgEsc_(String(r[RC.INSTR - 1]).slice(0, 600)) + '\n\n' : '') +
              /* متنِ پیشین از دورانِ پیش از ۵٫۱۲ مانده بود و می‌گفت فایل را
                 از Cowork بردارید و Code.gs را دستی جایگزین کنید — کاری که
                 هشتاد نسخه است لازم نیست. دستوری که غلط باشد از دستورِ
                 نبوده بدتر است: خواننده یا کارِ بیهوده می‌کند یا یاد می‌گیرد
                 کلِ پیام را نخواند. */
              'کد خودش هر شب ساعت ۲:۳۰ از گیت‌هاب نصب می‌شود؛ کاری لازم ' +
              'نیست. اگر همین امروز می‌خواهیدش، از منو «⬆️ بررسی و نصبِ کدِ ' +
              'تازه (همین حالا)» را بزنید.\n' +
              'ردیف مربوطه: تب «' + tgEsc_(CFG.REPORT_TAB) + '» — شناسه ' +
              tgEsc_(String(r[RC.ID - 1]));
    // کانالِ واقعیِ ارسال در سلول نوشته می‌شود. پیش‌تر وقتی تلگرام نمی‌رسید و
    // ایمیلِ جانشین می‌رفت، همان «ارسال شد» ثبت می‌شد و از تب برنمی‌آمد که
    // پیام تلگرامی هرگز نرسیده است.
    var via = '';
    try { if (tgEnabled_() && tgSend_(msg)) via = 'تلگرام'; }
    catch (e) { logLine_('هشدار تلگرامِ تعویض کد نرفت: ' + e.message); }
    // اگر تلگرام تنظیم نشده یا نرسید، دست‌کم ایمیل بزن — این هشدار نباید گم شود
    if (!via) {
      /* تلگرام نرسید؟ ایمیل، ولی در گزارشِ روزانه با بقیه — نه یک ایمیلِ
         جدا به‌ازای هر یافته. یافته‌ها می‌توانند روزی چند تا باشند و
         همان‌جاست که صندوقِ ورودی از دست می‌رود. */
      /* `mailQueue_` خطا پرتاب نمی‌کند؛ false برمی‌گرداند. اگر مقدارش را
         نسنجیم، صفِ پرشده یا خاصیتِ خراب «رسید» شمرده می‌شود و هشدار
         بی‌صدا گم — و همان بدترین حالتی است که این هشدار برای جلوگیری از
         آن ساخته شده. `run_v43_tests.js` ۱۹ همین را نگه می‌دارد. */
      try {
        if (mailQueue_('code-needed', 'کد موتور باید تعویض شود — ' +
                       String(r[RC.TITLE - 1]).slice(0, 80),
                       msg.replace(/<\/?b>/g, ''))) {
          via = 'گزارشِ روزانه (تلگرام نرسید)';
        }
      } catch (e2) {}
    }
    r[RC.TG - 1] = (via ? 'ارسال شد از ' + via + ' ' : 'ناموفق ') + nowStr_();
    try { sh.getRange(startRow + i, RC.TG, 1, 1).setValue(r[RC.TG - 1]); } catch (e3) {}
    if (via) delivered++;
    _codeAlertsSent++;   // بودجه بر پایهٔ «تلاش» است، نه «موفقیت»
  }
  return delivered;
}

/**
 * هشدارهایی که قبلاً نرسیدند (تلگرام و ایمیل هر دو شکست خوردند) دوباره
 * فرستاده می‌شوند. بی این، یک قطعیِ گذرا یعنی «کد باید عوض شود» برای همیشه
 * گم می‌شد و شما هیچ‌وقت خبردار نمی‌شدید.
 */
function retryFailedCodeAlerts_(hub, shOpt) {
  var sh = shOpt || ensureReportTab_(hub || getHub_());
  if (sh.getLastRow() < 2) return 0;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues();
  var n = 0;
  for (var i = 0; i < v.length && _codeAlertsSent < CODE_ALERTS_PER_RUN; i++) {
    var r = v[i], tg = String(r[RC.TG - 1] || '');
    if (tg.indexOf('ارسال شد') === 0) continue;
    var stt = String(r[RC.STATUS - 1]);
    if (stt !== RST.NEEDS_CODE && String(r[RC.OWNER - 1]) !== ROWNER_CODE) continue;
    if (stt === RST.APPLIED || stt === RST.CLOSED || stt === RST.SKIPPED) continue;
    if (codeRowSatisfied_(r)) continue;      // نسخه‌اش رسیده — هشدارِ دوباره بی‌معناست
    if (!tg) continue;                       // هنوز تلاشی نشده — کارِ همین اجرا نیست
    n += alertCodeRows_(hub, i + 2, [r], sh);
  }
  return n;
}

// ------------------------------------------------- وارسیِ نسخهٔ کد

/**
 * آیا نسخهٔ تازه‌ای از کد آماده شده؟
 * Cowork پس از ساختِ کد تازه، فایل _CODE-LATEST.json را در OUTPUT می‌نویسد.
 * موتور نسخهٔ خودش را با آن می‌سنجد و اگر عقب بود، ردیف ثبت و تلگرام می‌فرستد.
 */
/**
 * مقایسهٔ نسخه‌های نقطه‌دار: ۴٫۱۰ از ۴٫۹ جلوتر است (مقایسهٔ متنی برعکس می‌گفت).
 * خروجی: مثبت اگر a جلوتر، منفی اگر b جلوتر، صفر اگر برابر.
 */
function verCmp_(a, b) {
  var pa = String(a).replace(/[^0-9.]/g, '').split('.');
  var pb = String(b).replace(/[^0-9.]/g, '').split('.');
  var n = Math.max(pa.length, pb.length);
  for (var i = 0; i < n; i++) {
    var x = Number(pa[i] || 0), y = Number(pb[i] || 0);
    if (!isFinite(x)) x = 0;
    if (!isFinite(y)) y = 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

function checkCodeUpdate_(hub) {
  hub = hub || getHub_();
  // ممکن است چند فایل هم‌نام در فولدر باشد: ابزارِ Cowork فقط «ساختن» بلد است،
  // بازنویسی نه. پس همه را می‌خوانیم و جلوترین نسخه را برمی‌داریم — وگرنه
  // نسخهٔ قدیمیِ جامانده می‌توانست اعلامِ کدِ تازه را برای همیشه خفه کند.
  var info = null;
  try {
    var folder = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
    var it = folder.getFilesByName(CFG.CODE_FILE), seen = 0;
    while (it.hasNext()) {
      var cf = it.next();
      seen++;
      if (seen > 10) break;
      var cand = null;
      try { cand = JSON.parse(cf.getBlob().getDataAsString()); } catch (eP) { continue; }
      if (!cand || !cand.version) continue;
      if (!info || verCmp_(String(cand.version), String(info.version)) > 0) info = cand;
    }
    if (!info) return null;
  } catch (e) { return null; }
  if (!info || !info.version) return null;
  if (String(info.version) === String(CFG.CODE_VERSION)) return null;
  // فقط جلوتر بودن مهم است. اگر فایل به هر دلیلی عقب‌تر بود (نسخهٔ قدیمی که
  // اشتباهی برگشته، یا کاربر کدِ تازه‌تری نصب کرده)، هشدارِ «کد را تعویض کن»
  // غلط است و کاربر را بی‌جا به‌سمتِ نسخهٔ عقب‌تر می‌فرستد.
  if (verCmp_(String(info.version), String(CFG.CODE_VERSION)) <= 0) return null;

  var seen = props_().getProperty(PK.CODE_SEEN) || '';
  if (seen === String(info.version)) return null;      // یک بار به ازای هر نسخه

  var fp = 'code-update|' + info.version;
  var state = loadReportRows_(hub);
  if (state.byFp[fp]) { props_().setProperty(PK.CODE_SEEN, String(info.version)); return null; }

  var sh = state.sheet;
  // آیا بستهٔ کامل ضمیمه است؟ (fileName/fileId + خودِ فایل در OUTPUT) — پیامِ
  // «کجا بروم و چه کنم» باید از همین‌جا دقیق شود، نه مبهمِ «کد ساخته شد».
  var pkgUrl = '', canAuto = false;
  try {
    if (info.fileName || info.fileId) {
      var pk0 = findCodePkg_(info);
      if (pk0 && pk0.file) { pkgUrl = pk0.file.getUrl(); canAuto = CFG.AUTOUPDATE_ENABLED !== false; }
    }
  } catch (ePk) {}
  var detail = String(info.summary || '').slice(0, 1800) +
               (pkgUrl ? '\nفایلِ کاملِ کد: ' + pkgUrl : '\n⚠ خودِ فایلِ کد ضمیمهٔ اعلان نیست.') +
               (info.sourceReportIds && info.sourceReportIds.length
                  ? '\nپاسخ به ردیف‌های: ' + info.sourceReportIds.join('، ') : '');
  var instr = canAuto
    ? 'نصبِ خودکار روشن است: موتور امشب ساعتِ ' + (CFG.UPDATE_HOUR || 2) +
      ' (دبی) خودش وارسی و نصبش می‌کند و بعدش پیامِ تأیید می‌فرستد. اگر عجله دارید: ' +
      'منو ← «بررسی و نصبِ کدِ تازه (همین حالا)».'
    : (pkgUrl
        ? 'فایل از لینکِ بالا برداشته و کامل جایگزینِ کدِ پروژه شود؛ یا برای نصبِ ' +
          'خودکار، اسکوپِ script.projects را طبقِ راهنمای نصب اضافه کنید.'
        : 'این اعلان بستهٔ کد ندارد؛ سازنده (ناظرِ Cowork) باید فایلِ کامل «_CODE-v' +
          info.version + '.gs» را با sha256 در OUTPUT بگذارد تا نصبِ خودکار ممکن شود.');
  var row = ['CODE-' + info.version, String(info.releasedAt || nowStr_()), nowStr_(),
             'جدی', 'کد اسکریپت',
             'نسخهٔ تازهٔ کد آماده است (' + CFG.CODE_VERSION + ' ← ' + info.version + ')' +
               (canAuto ? ' — نصبِ خودکار امشب' : ''),
             detail, instr,
             ROWNER_CODE, RST.NEEDS_CODE, '', '', '', 1, nowStr_(), fp, ''];
  var start = sh.getLastRow() + 1;
  var need = start - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
  sh.getRange(start, 1, 1, REPORT_HEADERS.length).setValues([row]);
  var delivered = alertCodeRows_(hub, start, [row], sh);
  // «دیده شد» فقط وقتی ثبت می‌شود که هشدار واقعاً رسیده باشد؛ وگرنه یک
  // قطعیِ گذرا یعنی این نسخه هرگز دوباره اعلام نمی‌شد.
  if (delivered) props_().setProperty(PK.CODE_SEEN, String(info.version));
  logLine_('نسخهٔ تازهٔ کد اعلام شد: ' + CFG.CODE_VERSION + ' ← ' + info.version +
           (delivered ? '' : ' (هشدار نرسید؛ اجرای بعد دوباره تلاش می‌شود)'));
  return { from: CFG.CODE_VERSION, to: info.version };
}

// ------------------------------------------- تزریق دستورها به پرامپت قسمت

/**
 * این ایراد مالِ متنِ کدام برنامه است؟ '' یعنی هر دو (۲۳.۳).
 *
 * تا ۲۳.۲ هر دستورِ باز به هر برنامه‌ای می‌رسید که زودتر نوبتش بود، و همان‌جا «اعمال شد» می‌خورد: دستورِ `fidelity`ِ قسمتِ
 * ۱۱۹ «از همه جا» در درس‌نامهٔ ۱۲۵ تزریق و بسته شد و نویسندهٔ «از همه جا» هرگز ندیدش؛ و برعکس، «مثالِ تازه جزوِ درس
 * نیست» به‌عنوانِ قاعدهٔ سخت به نویسندهٔ «از همه جا» می‌رفت. صاحبِ ایراد از کلیدِ خودِ یافته معلوم است.
 */
/* ══ «قاعدهٔ سخت» فقط برای کارِ خودِ نویسنده (۲۳.۵) ══
 * تا ۲۳.۴ هر ردیفی که مسئولش «کد» نبود به نویسندهٔ قسمت می‌رسید. ۲۵ دسامبر از دوازده «قاعدهٔ سخت»ِ قسمتِ فردا ده تا این‌ها
 * بودند: «منوی «بازبینیِ بانک» یک بار اجرا شود»، «در Studio بخش Copyright وارسی شود»، «ستونِ Episode_Seq همان تب را ببین».
 * دو زیان داشت: مهم‌ترین بندِ پرامپت پر از کاری بود که نویسنده نمی‌تواند بکند، و با انتشارِ قسمت همان ردیف «اعمال شد»
 * می‌خورد — کاری که هیچ‌کس نکرده بود (۲۵۷ ردیف در ۱۶۵ دسته) — و با دیدنِ دوباره «تکرارشده» شمرده می‌شد.
 *
 * فهرست مثبت است، نه منفی: ناظر دسته را آزاد می‌نویسد و دستهٔ ناشناس نباید قاعدهٔ سخت شود. سه در دارد: کلیدِ یافتهٔ خودِ
 * موتور دربارهٔ متن، دستهٔ نگارشی، یا خواستِ صریح (`"to": "نویسنده"` در گزارش، یا دستوری که با «نویسنده:» شروع شود). */
var ORDER_KEY_RX_ = /^k: (fidelity|truncated episode|narr id leak|audit (variety|special) [fls]+|sp (id leak|over one file|fidelity|enrich undisclosed|verbatim|coverage gap|no coverage|thin episode)) /;
var ORDER_CAT_RX_ = /^(نگارش|روایت|گزینش|تنوع|محتوا|سنجه محتوا|طول قسمت|پرامپت (روایت|نگارش|گزینش|درس نامه))( |$)|^تکرار( محتوا)?$/;
var ORDER_NOT_RX_ = /^(فعلا )?(فقط گزارش|اقدامی لازم نیست|ادامه بده|فردا |کاری (از .{1,24} )?لازم نیست)/;
function orderNorm_(s) { return txNorm(String(s || '')).replace(/[\u0653-\u065F]/g, '').replace(/\u06C0/g, '\u0647').trim(); }

/** کارِ نویسندهٔ متن است؟ `vals` = ردیفِ تب. */
function orderForWriter_(vals) {
  var ins = orderNorm_(vals[RC.INSTR - 1]);
  if (!ins || ORDER_NOT_RX_.test(ins)) return false;       // «فقط گزارش»، «کاری لازم نیست»: دستور نیست
  if (/^نویسنده( |$)/.test(ins)) return true;
  if (ORDER_KEY_RX_.test(String(vals[RC.FP - 1] || ''))) return true;
  return ORDER_CAT_RX_.test(orderNorm_(vals[RC.CAT - 1]));
}

/** دستهٔ ردیف؛ خواستِ صریحِ ناظر (`to: "نویسنده"`) دسته را نگارشی می‌کند تا همان در بازش کند. */
function reportCat_(f, isCode) {
  var c = String((f && f.category) || 'عمومی');
  if (!isCode && /نویسنده/.test(String((f && f.to) || '')) && !ORDER_CAT_RX_.test(orderNorm_(c))) c = 'نگارش — ' + c;
  return c;
}

function orderShow_(fp, title) {
  var k = String(fp || '');
  if (/^k: (sp|special|audit special) /.test(k)) return ENRICH_SHOW_SPECIAL;
  if (/^k: (variety|fidelity|misfiled|narr id leak|truncated episode|audit variety) /.test(k)) return ENRICH_SHOW_VARIETY;
  /* ۲۳.۵: کلیدِ ناظر آزاد است («content-audit-128»)؛ عنوانی که فقط یکی از دو برنامه را نام می‌برد صاحبش را گفته. */
  var t = orderNorm_(title), sp = t.indexOf('درس نامه') !== -1, va = t.indexOf('از همه جا') !== -1;
  if (sp !== va) return sp ? ENRICH_SHOW_SPECIAL : ENRICH_SHOW_VARIETY;
  return '';
}

/**
 * موارد بازِ مربوط به نویسنده. خروجی همان چیزی است که به پرامپت تزریق می‌شود.
 * موارد «نیازمند تعویض کد» این‌جا نمی‌آیند — مدل نمی‌تواند کاری‌شان بکند؛ و از ۲۳.۵ هر چه کارِ متن نیست هم (`orderForWriter_`).
 * `show` که بیاید، دستورِ برنامهٔ دیگر کنار می‌ماند (و باز، تا نوبتِ برنامهٔ خودش).
 */
function openInstructions_(hub, max, show) {
  var out = [];
  try {
    var st = loadReportRows_(hub);
    for (var i = 0; i < st.rows.length; i++) {
      var v = st.rows[i].vals;
      var status = String(v[RC.STATUS - 1]);
      if (status !== RST.NEW && status.indexOf('تکرار') === -1) continue;
      if (String(v[RC.OWNER - 1]) === ROWNER_CODE) continue;
      var instr = String(v[RC.INSTR - 1] || '').trim();
      if (!instr || !orderForWriter_(v)) continue;
      var whose = orderShow_(v[RC.FP - 1], v[RC.TITLE - 1]);
      if (show && whose && whose !== show) continue;
      out.push({ row: st.rows[i].row, id: String(v[RC.ID - 1]),
                 pri: String(v[RC.PRI - 1]), cat: String(v[RC.CAT - 1]),
                 title: String(v[RC.TITLE - 1]), instruction: instr,
                 // برای بستنِ امنِ ردیف پس از انتشار: اثر انگشت تا اگر ردیف
                 // جابه‌جا شده بود ردیفِ دیگری بسته نشود، و شمارندهٔ تکرار تا
                 // اگر همان نشانه در همین قسمت دوباره دیده شد، باز بماند.
                 fp: String(v[RC.FP - 1] || ''),
                 seen: Number(v[RC.SEEN - 1]) || 1 });
    }
  } catch (e) { logLine_('خواندن دستورهای گزارش ناموفق: ' + e.message); }

  // «جدی» اول می‌آید؛ اگر تعداد زیاد شد، بقیه به قسمت بعد می‌مانند
  var rank = { 'جدی': 0, 'متوسط': 1, 'جزئی': 2, 'پیشنهاد': 3 };
  var rk = function (p) { return rank[p] === undefined ? 2 : rank[p]; };
  out.sort(function (a, b) {
    if (rk(a.pri) !== rk(b.pri)) return rk(a.pri) - rk(b.pri);
    if (a.seen !== b.seen) return b.seen - a.seen;   // آنچه تکرار شده، جلوتر
    return a.row - b.row;                            // بعد قدیمی‌ترین
  });

  var cap = max || CFG.MAX_OPEN_INSTRUCTIONS;
  if (out.length <= cap) return out;

  // اگر همیشه بیش از سقف موردِ «جدی» باز باشد، موردهای کم‌اولویت هرگز نوبت
  // نمی‌گیرند و تا ابد باز می‌مانند. پس دو جای آخر برای قدیمی‌ترین موردهایی
  // کنار گذاشته می‌شود که در برشِ اولویتی جا نمانده‌اند.
  var reserve = Math.min(2, Math.max(0, cap - 1));
  var head = out.slice(0, cap - reserve);
  var inHead = {};
  for (var h = 0; h < head.length; h++) inHead[head[h].row] = true;
  var rest = out.filter(function (x) { return !inHead[x.row]; })
                .sort(function (a, b) { return a.row - b.row; });
  return head.concat(rest.slice(0, reserve));
}

/** بلوکِ متنیِ آماده برای چسباندن به پرامپت. */
function instructionBlock_(list, heading) {
  if (!list || !list.length) return '';
  var L = [heading || 'اصلاح‌های خواسته‌شده از بازبینیِ قسمت قبل (این‌ها قاعدهٔ سخت‌اند):'];
  for (var i = 0; i < list.length; i++) {
    L.push('• [' + list[i].pri + '] ' + list[i].instruction);
  }
  L.push('این اصلاح‌ها بر همهٔ قاعده‌های عمومی مقدم‌اند.');
  L.push('');
  return L.join('\n');
}

/**
 * پس از انتشارِ قسمت: جلوی هر ردیف بنویس چه شد.
 * سه محافظ دارد:
 *   • ردیف دوباره خوانده می‌شود و اثر انگشتش سنجیده می‌شود — اگر تب بین
 *     تزریق و انتشار هرس شده باشد، شمارهٔ ردیف دیگر همان مورد نیست.
 *   • اگر شمارندهٔ «تکرار» از زمان تزریق بالا رفته باشد، یعنی همان نشانه در
 *     خروجیِ همین قسمت دوباره دیده شده؛ ردیف باز می‌ماند تا قسمت بعد هم
 *     دستورش تزریق شود. بی این محافظ، اصلاح فقط یک قسمت در میان می‌رسید.
 *   • ردیفی که وضعیتش دستی عوض شده (مثلاً «نیازمند تعویض کد») دست نمی‌خورد.
 */
function markInstructionsApplied_(hub, list, epNum, note) {
  if (!list || !list.length) return;
  try {
    var st = loadReportRows_(hub);
    var sh = st.sheet;
    var closed = 0, kept = 0, skipped = 0;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (!o || !o.row) continue;
      var row = o.row, cur = null;
      try { cur = sh.getRange(row, 1, 1, REPORT_HEADERS.length).getValues()[0]; }
      catch (eR) { cur = null; }
      // اگر تب بین تزریق و انتشار هرس شده باشد، شماره‌ها جابه‌جا شده‌اند.
      // به‌جای رد کردنِ ردیف (که یعنی دستور تا ابد باز می‌ماند)، همان اثر
      // انگشت را در تب پیدا می‌کنیم.
      var fpOk = cur && cur[RC.ID - 1] && o.fp &&
                 String(cur[RC.FP - 1] || '') === String(o.fp);
      if (!fpOk && o.fp && st.byFp[o.fp]) {
        var alt = st.byFp[o.fp];
        row = alt.row; cur = alt.vals; fpOk = true;
      }
      if (!fpOk) { skipped++; continue; }
      if (String(cur[RC.OWNER - 1]) === ROWNER_CODE ||
          String(cur[RC.STATUS - 1]) === RST.NEEDS_CODE) { skipped++; continue; }
      var stNow = String(cur[RC.STATUS - 1]);
      if (stNow === RST.APPLIED || stNow === RST.CLOSED || stNow === RST.SKIPPED) {
        skipped++; continue;                 // کسی زودتر بسته یا نادیده‌اش گرفته
      }

      // «باز می‌ماند» فقط وقتی که خودِ موتور همان نشانه را در خروجیِ همین
      // قسمت دوباره دیده باشد — نشانش را logSelfFinding_ گذاشته است.
      // سنجیدنِ شمارندهٔ «تکرار» غلط بود: هر گزارشِ روزانهٔ تازه هم آن را بالا
      // می‌برد و دستور هیچ‌وقت بسته نمی‌شد. ستون «قسمت مرتبط» هم امن نیست،
      // چون گزارشِ ناظر خودش شمارهٔ قسمتِ بازبینی‌شده را در آن می‌نویسد.
      if (String(cur[RC.DONE - 1] || '') === RECUR_MARK + epNum) {
        // چهار ستونِ وضعیت/اقدام/زمان/قسمت کنار هم‌اند، پس یک نوشتن به‌جای چهار
        sh.getRange(row, RC.STATUS, 1, 4).setValues([[
          stNow || RST.NEW,
          'در قسمت ' + epNum + ' تزریق شد اما همان نشانه دوباره دیده شد؛ باز می‌ماند.',
          nowStr_(), epNum]]);
        kept++;
        continue;
      }
      sh.getRange(row, RC.STATUS, 1, 4).setValues([[
        RST.APPLIED,
        (note || 'به‌عنوان قاعدهٔ سخت به پرامپت گزینش و نگارش تزریق شد') + ' — قسمت ' + epNum,
        nowStr_(), epNum]]);
      closed++;
    }
    logLine_('گزارش: در قسمت ' + epNum + ' — ' + closed + ' دستور بسته شد' +
             (kept ? '، ' + kept + ' مورد به‌دلیل تکرارِ همان نشانه باز ماند' : '') +
             (skipped ? '، ' + skipped + ' ردیف رد شد' : '') + '.');
  } catch (e) { logLine_('بستنِ دستورهای گزارش ناموفق: ' + e.message); }
}


/* ══ وارسی‌ای که انجام شد، و وارسی‌ای که انجام نشد (۶٫۹۵) ══

   `_REPORT-*.json` فقط `findings` داشت. یعنی تنها راهِ حرف‌زدنِ ناظر
   «چیزی خراب است» بود. وارسیِ سالم هیچ نمی‌گفت — و وارسیِ **نشده** هم
   هیچ نمی‌گفت. دو حالتِ کاملاً متفاوت، یک خروجیِ یکسان.

   دادهٔ واقعیِ ۵ و ۶ سپتامبر: دستور می‌گوید «جزوهٔ مجموعه‌ها — هر روز، بی
   استثنا … خودِ جزوه را باز کن». ناظر در ۵ سپتامبر جزوهٔ «Audi» را واقعاً
   باز کرد و در گزارشش نوشت که بازش کرده — ولی برای پرسشِ *دیگری* (وجودِ
   دادهٔ ارجاع)، و دربارهٔ خودِ جزوه هیچ ننوشت. در ۶ سپتامبر نامِ جزوه در
   گزارش نیست. در هر دو روز، نقشهٔ راهِ همان جزوه دو فصلِ نوشته‌شده را
   «پیشِ رو» نشان می‌داد و ستونِ «نسبتش با این درس» ستونِ کناری‌اش را
   تکرار می‌کرد. هیچ‌کدام گزارش نشد و هیچ‌کس هم نمی‌توانست بفهمد که نشده.

   پس گزارش کانالِ دومی می‌گیرد: `checks`. سکوت دیگر ابهام نیست. */

/** آخرین باری که هر وارسیِ روزانه گزارش شده — از Properties. */
function monChecksLoad_() {
  try { return JSON.parse(props_().getProperty(PK.MON_CHECKS) || '{}') || {}; }
  catch (e) { return {}; }
}

function monChecksSave_(m) {
  try { props_().setProperty(PK.MON_CHECKS, propFit_(m, 'note')); } catch (e) {
    logLine_('وارسی‌های ناظر ذخیره نشد: ' + String(e.message).slice(0, 120));
  }
}

/* ══ سقفِ ۹ کیلوبایتیِ هر Property (۸.۹۲) ══
   `MONITOR_CHECKS_SEEN` به ۶٫۸ کیلوبایت رسیده بود و نوشتنِ بیش از سقف **بی‌صدا** شکست می‌خورد
   (`catch` خالی) — یعنی روزی همهٔ وارسی‌های ناظر ثبت نمی‌شدند و هیچ‌چیز نمی‌گفت. پیش از نوشتن، اگر
   از سقف می‌گذرد، یادداشت‌ها (`field`) از بلندترین کوتاه می‌شوند؛ کلیدها و داوری‌ها هرگز. */
function propFit_(m, field) {
  var LIM = 8600, js = JSON.stringify(m);
  var bytes = function (t) { return Utilities.newBlob(t).getBytes().length; };
  var cut = 200;
  while (bytes(js) > LIM && cut >= 0) {
    for (var k in m) {
      if (m[k] && typeof m[k] === 'object' && typeof m[k][field] === 'string' && m[k][field].length > cut) {
        m[k][field] = m[k][field].slice(0, cut);
      }
    }
    js = JSON.stringify(m);
    cut -= 50;
  }
  return js;
}

/**
 * `checks` یک گزارش را ثبت می‌کند. شکلش:
 *   "checks": [{"key":"handout-read","verdict":"سالم","note":"…"}]
 *
 * ثبت‌کردنی است حتی وقتی کلید در فهرستِ اجباری نیست — فهرست می‌گوید چه
 * چیزی *باید* بیاید، نه چه چیزی مجاز است بیاید.
 */
function monChecksIngest_(rep, fileName) {
  var m = monChecksLoad_(), n = 0, touched = false;
  /* ══ روزِ اول نباید هشدار بدهد (۶٫۹۵) ══
     «هرگز گزارش نشده» روی موتوری که هنوز هیچ گزارشِ روزانه‌ای نگرفته، هشدارِ
     چیزی است که اصلاً فرصتِ رخ‌دادن نداشته — و هشداری که برای هیچ می‌دود،
     همان است که یاد می‌گیرند نخوانندش. پس زمانِ خودِ گزارش‌های روزانه هم
     ثبت می‌شود و سکوت فقط نسبت به آن سنجیده می‌شود.
     نامِ فایل معیارِ «روزانه» است، نه `source`: دستورِ ناظر نامش را دقیقاً
     `_REPORT-YYYYMMDD.json` تعیین کرده و گزارش‌های دیگر (مثلاً غنی‌سازی)
     پسوند دارند. */
  if (/^_REPORT-\d{8}\.json/.test(String(fileName || ''))) {
    var r = m.__rep || {};
    if (!r.firstAt) r.firstAt = nowStr_();
    r.lastAt = nowStr_();
    m.__rep = r; touched = true;
  }
  var arr = (rep && rep.checks) || [];
  if (Object.prototype.toString.call(arr) !== '[object Array]' || !arr.length) {
    if (touched) monChecksSave_(m);
    return 0;
  }
  for (var i = 0; i < arr.length; i++) {
    var c = arr[i] || {};
    var k = String(c.key || '').trim();
    if (!k) continue;
    var prev = m[k] || {};
    var rec = { at: nowStr_(), verdict: String(c.verdict || '').slice(0, 40),
                note: String(c.note || '').slice(0, 300) };
    /* ══ «نشد» زنجیره دارد (۸.۳۲) ══
       تا ۸.۳۱ هر رکورد رکوردِ قبلی را بی‌حافظه می‌پوشاند، پس «نشد»ِ پنجمین
       روز با «نشد»ِ روزِ اول یکی بود — و هر دو «گزارش‌شده» شمرده می‌شدند.
       روزها جدا شمرده می‌شوند، نه گزارش‌ها: دو گزارش در یک روز یک روز است. */
    if (/نشد/.test(rec.verdict)) {
      var today = rec.at.slice(0, 10);
      var was = /نشد/.test(String(prev.verdict || ''));
      rec.skipSince = (was && prev.skipSince) ? String(prev.skipSince) : today;
      rec.skipDays = !was ? 1 : (String(prev.skipDay || '') === today
                                   ? (Number(prev.skipDays) || 1) : (Number(prev.skipDays) || 1) + 1);
      rec.skipDay = today;
    }
    m[k] = rec;
    n++;
  }
  if (n || touched) monChecksSave_(m);
  return n;
}

/* ═══════════════════════ دفترِ درخواست‌های صاحبِ برنامه (۸.۹۲) ═══════════════════════
 * صاحبِ برنامه پرسید: «آیا سیستم به اتوماسیونی رسیده که درخواست‌های جدیدم را بگویم، انجام بدهی و پیگیریِ
 * اجرایشان را به ناظر بسپاری؟» جوابِ راست «بیشترش» بود: ناظر فقط چیزی را می‌پایید که در فهرستِ وارسی‌هایش
 * نوشته شده بود، پس خواسته‌ای که کدش نصب شد، از فردایش زیرِ نظرِ هیچ‌کس نبود.
 *
 * سه نقش، سه جا — و هیچ‌کدام کارِ دیگری را نمی‌کند:
 *  • **تعریف** در ریپو (`docs/requests.json`)، با همان commitی که کدِ درخواست را می‌آورد: خواسته به زبانِ او
 *    (`ask`)، معیارِ سنجش‌پذیرِ «انجام شد» (`done`)، و جایی که شاهد هست (`how`).
 *  • **داوری** از ناظر، از همان درِ همیشگی (`_REPORT-*.json` → `requests`)، با شاهد.
 *  • **وضع** را کد حساب می‌کند، نه مدل: «انجام و سنجیده» یعنی `REQ_OK_DAYS` روزِ **جدا** «درست»؛ یک
 *    «نادرست» شمار را صفر می‌کند؛ درخواستِ نصب‌شده‌ای که سنجیده نشد، خودش ایراد است.
 * و هر روز در ایمیلِ ۱۰ صبح — چون او شیت باز نمی‌کند (۵.۹۰).
 */
var _reqDefsMemo = null;
function reqDefs_() {
  if (_reqDefsMemo !== null) return _reqDefsMemo;
  _reqDefsMemo = { ok: false, list: [], why: '' };
  try {
    var res = UrlFetchApp.fetch(githubRawUrl_(CFG.REQ_FILE || 'docs/requests.json'),
                                { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) { _reqDefsMemo.why = 'دریافت نشد (' + res.getResponseCode() + ')'; return _reqDefsMemo; }
    var d = JSON.parse(res.getContentText());
    var arr = (d && d.requests) || [];
    if (Object.prototype.toString.call(arr) !== '[object Array]') { _reqDefsMemo.why = 'requests فهرست نیست'; return _reqDefsMemo; }
    _reqDefsMemo = { ok: true, list: arr.filter(function (r) { return r && /^R-\d{8}-\d{2}$/.test(String(r.id || '')); }), why: '' };
  } catch (e) { _reqDefsMemo.why = String(e.message).slice(0, 120); }
  return _reqDefsMemo;
}

/* ══ دفتر در چند خانه (۲۳.۷) ══
   همهٔ دفتر در یک Property بود. سنجیده با ۲۵۳ شمارهٔ واقعی: از ۷۲ ردیفِ داوری‌شده `propFit_` همهٔ شاهدها را خالی می‌کرد و
   نزدیکِ ۱۰۰ ردیف متن از سقفِ رسمیِ ۹ کیلوبایت می‌گذشت — همان‌جا که سهمِ ناظر از ۳۱ اکتبر یخ زد. ۲۳.۶ که هر روز ردیف‌های تازه را
   به نوبت می‌دهد، چند روزه به آن می‌رسید. حالا هر خانه یک JSONِ سالمِ جداست، تا ۸ کیلوبایت، ردیف‌ها به ترتیبِ شماره؛ خانهٔ اول همان کلیدِ پیشین است.
   اجرایی که میانِ دو خانه کشته شود چیزی را خراب نمی‌کند: خواندن همه را جمع می‌کند و از دو نسخهٔ یک ردیف تازه‌ترش می‌ماند. */
function reqKey_(k) { return PK.REQ_CHECKS + (k ? '_' + k : ''); }

function reqLoad_() {
  var out = {}, P = props_();
  for (var k = 0; k < 40; k++) {
    var raw = P.getProperty(reqKey_(k)), m = {};
    if (k && !raw) break;
    try { m = JSON.parse(raw || '{}') || {}; } catch (e) {}      // یک خانهٔ خراب فقط همان خانه است
    for (var id in m) if (m[id] && (!out[id] || String(m[id].at || '') >= String(out[id].at || ''))) out[id] = m[id];
  }
  return out;
}

function reqSave_(m) {
  var P = props_(), size = function (t) { return Utilities.newBlob(t).getBytes().length; };
  /* سقفِ همهٔ ویژگی‌های پروژه ۵۰۰ کیلوبایت است؛ سهمِ دفتر ۶۰. اول شاهدِ «انجام و سنجیده»ها کوتاه می‌شود، علتِ بازها آخر. */
  [[true, 60], [true, 0], [false, 120], [false, 60], [false, 0]].forEach(function (s) {
    if (size(JSON.stringify(m)) <= 60000) return;
    for (var id in m) if (!!(m[id].doneAt && m[id].v !== 'نادرست') === s[0]) m[id].ev = String(m[id].ev || '').slice(0, s[1]);
  });
  var box = {}, used = 2, k = 0;
  var put = function () { P.setProperty(reqKey_(k), JSON.stringify(box)); k++; box = {}; used = 2; };
  Object.keys(m).sort().forEach(function (id) {
    var b = size(JSON.stringify(id) + ':' + JSON.stringify(m[id]) + ',');
    if (used > 2 && used + b > 8000) put();
    box[id] = m[id]; used += b;
  });
  put();
  for (; k < 40 && P.getProperty(reqKey_(k)); k++) P.deleteProperty(reqKey_(k));      // خانه‌ای که دیگر لازم نیست
}

/** «درست/سالم» → درست · «نادرست/ایراد» → نادرست · بقیه → نشد. داوریِ بی‌شاهد «درست» شمرده نمی‌شود. */
function reqVerdict_(v, ev) {
  var t = String(v || '').trim();
  if (/^(نادرست|ایراد)/.test(t)) return 'نادرست';
  if (/^(درست|سالم)/.test(t)) return String(ev || '').trim().length >= 8 ? 'درست' : 'نشد';
  return 'نشد';
}

/**
 * داوری‌های `requests`ِ یک گزارش را ثبت می‌کند. شکل:
 *   "requests":[{"id":"R-20261014-01","verdict":"درست|نادرست|نشد","evidence":"…"}]
 * دو داوری در یک روز یک روز است؛ «نادرست» شمارِ روزهای درست را صفر می‌کند.
 */
function reqIngest_(rep) {
  var arr = (rep && rep.requests) || [];
  if (Object.prototype.toString.call(arr) !== '[object Array]' || !arr.length) return 0;
  var m = reqLoad_(), n = 0, now = nowStr_(), today = now.slice(0, 10);
  for (var i = 0; i < arr.length && i < 60; i++) {
    var c = arr[i] || {};
    var id = String(c.id || '').trim();
    if (!/^R-\d{8}-\d{2}$/.test(id)) continue;
    var prev = m[id] || {};
    var ev = String(c.evidence || c.note || '').trim();
    var v = reqVerdict_(c.verdict, ev);
    var rec = { at: now, v: v, ev: ev.slice(0, 220), n: (Number(prev.n) || 0) + 1 };
    /* ۲۳.۶: داور گفت «ریپو در دسترسم نیست» ⇒ این ردیف برای همیشه سهمِ سشنی است که ریپو دارد (`requests.todayRepo`). */
    if (prev.repo || (v === 'نشد' && /ریپو|گیت‌هاب|\brepo(sitory)?\b|github/i.test(ev))) rec.repo = 1;
    if (v === 'درست') {
      /* ۲۳.۶: «نشد» میانِ دو «درست» شمار را صفر نمی‌کند — قاعده «دو روزِ جدا درست، بی نادرست» است. */
      var was = Number(prev.okDays) > 0;
      rec.okDays = !was ? 1 : (String(prev.okDay || '') === today ? (Number(prev.okDays) || 1) : (Number(prev.okDays) || 1) + 1);
      rec.okDay = today;
      if (prev.doneAt) rec.doneAt = prev.doneAt;
      if (!rec.doneAt && rec.okDays >= Math.max(1, Number(CFG.REQ_OK_DAYS) || 2)) rec.doneAt = now;
    } else {
      rec.okDays = 0;                       // نادرست/نشد ⇒ «سنجیده» از نو
      if (v === 'نشد' && Number(prev.okDays) > 0) { rec.okDays = Number(prev.okDays); rec.okDay = prev.okDay; rec.doneAt = prev.doneAt; }
    }
    m[id] = rec;
    n++;
  }
  if (n) {
    try { reqSave_(m); if (props_().getProperty(PK.REQ_SAVE_ERR)) props_().deleteProperty(PK.REQ_SAVE_ERR); }
    catch (e) {
      logLine_('داوری‌های دفترِ درخواست‌ها ذخیره نشد: ' + String(e.message).slice(0, 120));
      try { props_().setProperty(PK.REQ_SAVE_ERR, now + ' — ' + String(e.message).slice(0, 120)); } catch (e2) {}
    }
  }
  return n;
}

/** ۲۳.۶: شاهدِ این ردیف **فقط** در ریپوست (`docs/…json`، گردش‌کار، آزمون)؟ ناظر ریپو ندارد؛ سهمِ سشنی است که دارد. */
function reqNeedsRepo_(d, rec) {
  if (rec && rec.repo) return true;
  var h = String((d || {}).how || '');
  return /docs\/|renders\.json|\.github|src\/|tests\/|run_[a-z0-9_]+|گردش‌کار/.test(h) &&
         !/_STATUS|تبِ |شیت|پوشه|درایو|Drive|OUTPUT|_episode|_media|_ig\.json|ایمیل|تلگرام/.test(h);
}

/**
 * ══ سهمِ یک روز (۱۳.۳، از نو در ۲۳.۶) ══
 * تا ۲۳.۵ ترتیب «نادرست، نیمه‌سنجیده، سنجیده‌نشده» بود و در هر گروه به ترتیبِ شماره — پس ردیفی که ناظر نتوانست بسنجد فردا
 * باز همان اولِ صف بود. ۲۱ تا ۲۶ دسامبر سهمِ هر روز همان هشت ردیف بود، شش تایشان هر روز «نشد»، و ۱۴۸ ردیف هرگز نوبت نگرفتند.
 * حالا: تا `REQ_BAD_MAX` «نادرست»، بعد نیمه‌سنجیده‌ها (روزِ دومشان مانده)، تا دو درخواستِ تازه، و بقیه به ترتیبِ **مدتِ
 * انتظار** — آخرین نگاهِ ناظر، و اگر هرگز ندیده، روزِ خودِ درخواست. «نشد» یعنی تهِ صف.
 */
function reqShare_(rows, max) {
  var old = function (a, b) { return a.since < b.since ? -1 : (a.since > b.since ? 1 : (a.id < b.id ? -1 : 1)); };
  var all = rows.slice().sort(old), out = [];
  [all.filter(function (x) { return x.k === 'bad'; }).slice(0, Math.max(1, Number(CFG.REQ_BAD_MAX) || 2)),
   all.filter(function (x) { return x.k === 'half'; }),
   all.filter(function (x) { return x.k === 'new' && x.wait !== null && x.wait <= (Number(CFG.REQ_NEW_DAYS) || 14); }).reverse().slice(0, 2),
   all].forEach(function (g) {
    g.forEach(function (x) { if (out.length < max && out.indexOf(x) === -1) out.push(x); });
  });
  return out;
}

/** وضعِ هر درخواست — از تعریفِ ریپو و داوری‌های ثبت‌شده، با کد. */
function reqStatus_() {
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  var defs = reqDefs_();
  var out = { ok: true, n: 0, done: 0, half: 0, bad: 0, stale: 0, waiting: 0, owner: 0, items: [], line: '', problems: [],
              today: [], todayRepo: [], todayItems: [] };
  if (!defs.ok) {
    out.ok = false;
    out.line = '📒 دفترِ درخواست‌های شما خوانده نشد (' + (defs.why || 'نامعلوم') + ') — یعنی امروز هیچ درخواستی پیگیری نشد.';
    out.problems.push(out.line);
    return out;
  }
  var m = reqLoad_(), need = Math.max(1, Number(CFG.REQ_OK_DAYS) || 2), staleD = Math.max(1, Number(CFG.REQ_STALE_DAYS) || 2);
  var running = String(CFG.CODE_VERSION || '');
  var age = function (at) { var t = parseWhen_(String(at || '')); return isNaN(t) ? null : Math.floor((new Date().getTime() - t) / 86400000); };
  /* ۲۳.۶: ردیف‌های بازی که کسی باید بسنجد، در دو صف: ناظر، و سشنی که ریپو دارد. */
  /* ══ «کارِ شما» هم نوبت دارد (۲۴.۳) ══ تا ۲۴.۲ هر ردیفِ `owner` هر روز یک سطرِ «⟨شما⟩» بود و هرگز به سهمِ ناظر نمی‌رسید، با اینکه
     دستورِ ناظر همان را می‌خواهد («کارِ شما را هم بسنج»). نتیجه: ۲۷ دسامبر ۹ سطر از ۱۴ کاری بود که انجام شده یا تصمیمش گرفته شده بود، و ۲ تا کارِ خودِ موتور.
     حالا هر کدام سه روزِ اول و بعد هفته‌ای یک روز گفته می‌شود، و همان روز به سهمِ ناظر اضافه می‌شود. نوبت از تاریخ و جای ردیف می‌آید، نه از جوابِ
     ناظر: دستور می‌گوید «اگر هنوز نه، چیزی ننویس»، و صفی که با جواب بچرخد با سکوت می‌ایستد. */
  var ownDue = [], ownN = 0, dayNo = Math.floor(new Date().getTime() / 86400000);
  var q = { mon: [], repo: [] }, seen = { mon: { real: 0, no: 0, doneNow: 0 }, repo: { real: 0, no: 0, doneNow: 0 } }, whys = {};
  for (var i = 0; i < defs.list.length; i++) {
    var d = defs.list[i], rec = m[d.id] || null;
    if (d.closed) continue;                                    // بسته به تصمیمِ صاحبِ برنامه
    out.n++;
    var it = { id: d.id, ask: String(d.ask || '').slice(0, 90), state: '', ev: rec ? String(rec.ev || '') : '', at: rec ? rec.at : '', ver: String(d.ver || '') };
    var born = String(d.at || '') || String(d.id).replace(/^R-(\d{4})(\d{2})(\d{2})-\d+$/, '$1-$2-$3');
    var yours = !!d.owner && !(rec && rec.v === 'درست');         // «نادرست»ِ کارِ شما یعنی هنوز نه — همان «کارِ شما»
    if (rec && rec.okDays >= need && rec.v !== 'نادرست') { it.state = 'انجام و سنجیده شد'; out.done++; }
    else if (d.ver && running && verCmp_(d.ver, running) > 0) { it.state = 'در راهِ نصب (' + d.ver + ')'; out.waiting++; }
    else if (rec && rec.v === 'نادرست' && !yours) {
      it.state = 'نادرست: ' + String(rec.ev || '').slice(0, 120); out.bad++;
      out.problems.push('📒 درخواستِ ' + d.id + ' («' + it.ask + '») — ناظر نادرست دید: ' + String(rec.ev || '').slice(0, 160));
    } else {
      if (yours) { it.state = 'کارِ شما' + (d.ownerHow ? ' — ' + String(d.ownerHow).slice(0, 120) : ''); out.owner++; }
      else if (rec && rec.v === 'درست') { it.state = 'یک روز درست دیده شد؛ روزِ دوم مانده'; out.half++; }
      else { it.state = rec ? 'ناظر نتوانست بسنجد' + (rec.ev ? ' (' + String(rec.ev).slice(0, 80) + ')' : '') : 'هنوز سنجیده نشده'; }
      if (yours) {
        var oAge = age(born), fresh = oAge !== null && oAge < 3;
        if ((dayNo + ownN++) % 7 === 0 || fresh) {
          ownDue.push({ d: d, rec: rec });
          out.problems.push((typeof HY_ === 'string' ? HY_ : '') + 'درخواستِ ' + d.id + ': ' + it.ask +
                            (d.ownerHow ? ' — ' + String(d.ownerHow).slice(0, 160) : '') + (fresh ? '' : ' (یادآوریِ هفتگی)'));
        }
      }
    }
    out.items.push(it);
    if (yours || /^در راهِ نصب/.test(it.state)) continue;        // کارِ شما که یک روز «درست» دیده شد، برای روزِ دوم به صف می‌آید
    var lane = reqNeedsRepo_(d, rec) ? 'repo' : 'mon', isDone = it.state === 'انجام و سنجیده شد';
    if (!isDone) q[lane].push({ id: d.id, ask: it.ask, d: d, rec: rec, since: rec ? String(rec.at) : born, wait: age(rec ? rec.at : born),
                                k: !rec ? 'new' : (rec.v === 'نادرست' ? 'bad' : (rec.v === 'درست' ? 'half' : 'no')) });
    if (rec && age(rec.at) !== null && age(rec.at) < (lane === 'repo' ? 7 : 3)) {
      if (rec.v === 'نشد') { seen[lane].no++; if (lane === 'mon') { var w0 = String(rec.ev || 'بی علت').slice(0, 90); whys[w0] = (whys[w0] || 0) + 1; } }
      else { seen[lane].real++; if (isDone) seen[lane].doneNow++; }
    }
  }
  /* ══ سهمِ امروزِ ناظر (۱۳.۳) ══ ۲۶ اکتبر: ۱۴۷ از ۱۸۰ ردیف هرگز سنجیده نشده بودند. پرامپت از ناظر می‌خواست **هر** ردیفِ
     ناتمام را هر روز بسنجد — صد و چهل ردیف در یک اجرای چنددقیقه‌ای، یعنی در عمل تقریباً هیچ‌کدام. تکلیفی که خواننده‌اش
     نمی‌تواند انجامش دهد، تکلیف نیست. پس موتور هر روز `REQ_DAY_MAX` ردیف را نام می‌برد. */
  var dayMax = Math.max(1, Number(CFG.REQ_DAY_MAX) || 8), repoMax = Math.max(1, Number(CFG.REQ_REPO_DAY_MAX) || 4);
  var shareM = reqShare_(q.mon, dayMax);
  out.today = shareM.map(function (x) { return x.id; });
  out.todayRepo = reqShare_(q.repo, repoMax).map(function (x) { return x.id; });
  /* ۲۳.۶: ناظر ریپو ندارد — ۲۴ دسامبر نوشت «متنِ کاملِ درخواست در ریپو است و این اجرا دسترسی ندارد». شمارهٔ تنها تکلیف نیست. */
  out.todayItems = shareM.map(function (x) {
    return { id: x.id, ask: String(x.d.ask || ''), done: String(x.d.done || ''), how: String(x.d.how || ''), ver: String(x.d.ver || ''),
             last: x.rec ? x.rec.v + ' (' + String(x.rec.at).slice(0, 10) + ')' + (x.rec.ev ? ': ' + String(x.rec.ev) : '') : 'هرگز' };
  });
  ownDue.forEach(function (x) {
    out.today.push(x.d.id);
    out.todayItems.push({ id: x.d.id, ask: String(x.d.ask || ''), done: String(x.d.done || ''), ver: String(x.d.ver || ''),
      how: 'کارِ خودِ صاحبِ برنامه است: فقط اگر انجامش داده «درست» با شاهد بنویس، وگرنه این ردیف را ننویس. شاهد: ' + String(x.d.how || ''),
      last: x.rec ? x.rec.v + ' (' + String(x.rec.at).slice(0, 10) + ')' : 'هرگز' });
  });
  /* ══ چه چیزی ایراد است (۲۳.۶) ══ «دو روز سنجیده نشده» با ۲۱۰ ردیفِ باز و روزی هشت تا همیشه راست است، و هر ردیفش یک سطرِ
     ایمیل بود: ۷۱ سطر از ۱۰۴ «ایراد»ِ ۲۶ دسامبر. ایراد این است که صف **نچرخد**: در سه روزِ گذشته نصفِ سهمِ یک روز هم داوری
     نشده باشد. انتظار با طولِ یک دورِ کامل سنجیده می‌شود و یک سطر است. */
  var turn = Math.ceil(q.mon.length / dayMax), late = q.mon.filter(function (x) { return x.wait !== null && x.wait > turn + staleD; });
  late.sort(function (x, y) { return y.wait - x.wait; });
  out.stale = late.length;
  out.turn = turn;
  out.openMon = q.mon.length; out.openRepo = q.repo.length;
  var lateT = late.length ? fa(late.length) + ' درخواست بیش از یک دورِ کامل سنجیده نشده؛ قدیمی‌ترین ' + late[0].id + ' («' + late[0].ask + '»)، ' + fa(late[0].wait) + ' روز' : '';
  if (q.mon.length && seen.mon.real < Math.min(Math.ceil(dayMax / 2), q.mon.length + seen.mon.doneNow)) {
    var topW = Object.keys(whys).sort(function (x, y) { return whys[y] - whys[x]; })[0];
    out.problems.push('📒 دفترِ درخواست‌ها نمی‌چرخد: ناظر در ۳ روزِ گذشته ' + fa(seen.mon.real) + ' ردیف را با شاهد داوری کرد' +
                      (seen.mon.no ? ' و ' + fa(seen.mon.no) + ' تا «نشد» خورد (بیشتر: «' + topW + '»)' : '') + '.' + (lateT ? ' ' + lateT + '.' : ''));
    out.stuck = true;
  }
  if (q.repo.length >= repoMax && !seen.repo.real) {
    out.problems.push('📒 ' + fa(q.repo.length) + ' درخواست که شاهدشان فقط در ریپوست یک هفته است داوری نشده — سهمِ سشنی است که ریپو دارد: ' + out.todayRepo.join('، ') + '.');
    out.stuck = true;
  }
  /* ۲۳.۷: ذخیره‌نشدن فقط در سیاهه بود؛ دفتری که یخ می‌زند هر روز همان شمارِ دیروز را با اطمینان می‌گوید. */
  var sErr = props_().getProperty(PK.REQ_SAVE_ERR);
  if (sErr) { out.problems.push('📒 آخرین داوری‌های دفترِ درخواست‌ها ذخیره نشد (' + sErr + ') — شمارهای زیر از پیش از آن‌اند.'); out.stuck = true; }
  out.ok = !out.bad && !out.stuck;
  var parts = [];
  if (out.done) parts.push(fa(out.done) + ' انجام و سنجیده');
  if (out.half) parts.push(fa(out.half) + ' منتظرِ روزِ دومِ سنجش');
  if (out.waiting) parts.push(fa(out.waiting) + ' در راهِ نصب');
  if (out.owner) parts.push(fa(out.owner) + ' کارِ شما');
  if (out.bad) parts.push(fa(out.bad) + ' نادرست');
  var rest = out.n - out.done - out.half - out.waiting - out.owner - out.bad;
  if (rest > 0) parts.push(fa(rest) + ' در انتظارِ سنجش');
  out.line = '📒 دفترِ درخواست‌های شما: ' + fa(out.n) + ' درخواست' + (parts.length ? ' — ' + parts.join('، ') : '') + '.' +
    (shareM.length ? ' سهمِ سنجشِ امروزِ ناظر: ' + shareM.map(function (x) { return x.id; }).join('، ') + ' (روزی ' + fa(dayMax) + ' تا؛ یک دورِ کامل ' + fa(turn) + ' روز).' : '') +
    (ownDue.length ? ' نوبتِ هفتگیِ «کارِ شما»: ' + ownDue.map(function (x) { return x.d.id; }).join('، ') + '.' : '') +
    (lateT ? ' ' + lateT + '.' : '') +
    (out.todayRepo.length ? ' سهمِ سشنی که ریپو دارد: ' + out.todayRepo.join('، ') + ' (از ' + fa(q.repo.length) + ' ردیف).' : '') +
    /* ۱۳.۴: «جدولِ پوشش با این درخواست‌ها به‌روز شود و در ایمیل بیاید» — فهرست به ترتیبِ دفتر بود، پس درخواستِ تازه پشتِ
       ۱۲ ردیفِ قدیمی گم می‌شد. حالا: نادرست‌ها، بعد درخواست‌های همین نسخه، بعد بقیه. */
    out.items.filter(function (x) { return x.state !== 'انجام و سنجیده شد'; })
      .map(function (x, ix) { return { x: x, r: /^نادرست/.test(x.state) ? 0 : (x.ver && x.ver === running ? 1 : 2), ix: ix }; })
      .sort(function (a, b) { return a.r - b.r || a.ix - b.ix; }).map(function (o) { return o.x; }).slice(0, 12)
      .map(function (x) { return '\n• ' + x.id + ' «' + x.ask + '» — ' + x.state; }).join('');
  return out;
}

/** وضعِ دفتر را فشرده نگه می‌دارد تا `_STATUS.json` بی خواندنِ ریپو آن را داشته باشد. */
function reqStatusSave_(st) {
  if (!st) return false;
  var c = { at: nowStr_(), ok: !!st.ok, n: st.n, done: st.done, half: st.half, bad: st.bad, stale: st.stale,
            waiting: st.waiting, owner: st.owner, line: String(st.line || '').slice(0, 1800), today: (st.today || []).slice(0, 12),
            todayRepo: (st.todayRepo || []).slice(0, 12), turn: st.turn, openMon: st.openMon, openRepo: st.openRepo,
            items: (st.items || []).map(function (x) { return { id: x.id, state: String(x.state || '').slice(0, 90) }; }) };
  /* ۱۵.۳ — از ۳۱ اکتبر ذخیره نمی‌شد: `_STATUS.requests.at` روی «2026-10-31 10:07» ماند در حالی که reqStatus_ هر روز
     می‌دوید. ۲۱۲ ردیف با متنِ وضعِ هر کدام ~۱۵٫۷ کیلوبایت بود و با هر درخواستِ تازه بزرگ‌تر شد؛ propFit_ فقط `line` را
     کوتاه می‌کرد، پس نوشتن به سقفِ اندازهٔ Properties خورد و در catch گم شد. ناظر هر روز همان «سهمِ امروزِ» کهنه را
     می‌دید و درخواست‌های تازه هرگز به سهم نمی‌رسیدند — همان «N روز است سنجیده نشده»ِ مزمن. حالا پله‌پله کوچک می‌شود:
     متنِ وضع کوتاه، بعد ردیف‌های «انجام و سنجیده» فقط شمرده، بعد فهرست بریده — `today` و شمارش‌ها هرگز. */
  var LIM = 8000, bytes = function (t) { return Utilities.newBlob(t).getBytes().length; };
  var js = JSON.stringify(c);
  if (bytes(js) > LIM) { c.line = c.line.slice(0, 600); c.items.forEach(function (x) { x.state = x.state.slice(0, 40); }); js = JSON.stringify(c); }
  if (bytes(js) > LIM) {
    var doneN = c.items.filter(function (x) { return x.state === 'انجام و سنجیده شد'; }).length;
    c.items = c.items.filter(function (x) { return x.state !== 'انجام و سنجیده شد'; });
    c.itemsDoneHidden = doneN; js = JSON.stringify(c);
  }
  if (bytes(js) > LIM) { c.line = c.line.slice(0, 200); c.items.forEach(function (x) { x.state = x.state.slice(0, 18); }); js = JSON.stringify(c); }
  while (bytes(js) > LIM && c.items.length) { c.items = c.items.slice(0, Math.floor(c.items.length * 0.8)); c.itemsCut = true; js = JSON.stringify(c); }
  /* ۲۳.۶: متنِ سهمِ امروز در خانهٔ خودش؛ جا نشد ⇒ همه با یک نسبت کوتاه می‌شوند و بریده با «…» پیداست. */
  try {
    var tj = '';
    for (var r = 1; r > 0.25; r -= 0.15) {
      var cutTo = function (t, n) { t = String(t || ''); n = Math.round(n * r); return t.length > n ? t.slice(0, n) + '…' : t; };
      tj = JSON.stringify((st.todayItems || []).map(function (x) {
        return { id: x.id, ask: cutTo(x.ask, 460), done: cutTo(x.done, 480), how: cutTo(x.how, 270), ver: x.ver, last: cutTo(x.last, 140) }; }));
      if (bytes(tj) <= LIM) break;
    }
    props_().setProperty(PK.REQ_TODAY, tj);
  } catch (eT) { logLine_('متنِ سهمِ امروزِ دفتر ذخیره نشد: ' + String(eT.message).slice(0, 120)); }
  try { props_().setProperty(PK.REQ_STATUS, js); return true; }
  catch (e) { logLine_('وضعِ دفترِ درخواست‌ها ذخیره نشد (' + bytes(js) + ' بایت): ' + String(e.message).slice(0, 120)); return false; }
}

function reqStatusCached_() {
  var c = null;
  try { c = JSON.parse(props_().getProperty(PK.REQ_STATUS) || 'null'); } catch (e) { return null; }
  if (c) { try { c.todayItems = JSON.parse(props_().getProperty(PK.REQ_TODAY) || '[]') || []; } catch (e2) { c.todayItems = []; } }
  return c;
}

/** چند روز از آخرین گزارشِ این وارسی گذشته — و «هرگز» را از «دیروز» جدا می‌کند. */
function monCheckDays_(rec) {
  var at = String((rec && rec.at) || '');
  if (!at) return null;                       // هرگز گزارش نشده
  var t = parseWhen_(at);            // عدد برمی‌گردانَد، نه Date (بخشِ ۲)
  if (isNaN(t)) return null;
  return Math.max(0, Math.floor((new Date().getTime() - t) / 86400000));
}

/**
 * خطِ وضعیت + یافته برای وارسیِ خاموش.
 *
 * قاعدهٔ ۵٫۹۰: صاحبِ برنامه شیت باز نمی‌کند، پس این هم باید در همان ایمیل
 * دیده شود — و **هر روز**، حتی وقتی همه‌چیز گزارش شده. «همه گزارش شد»
 * خودش خبر است؛ نبودنش از نبودِ مشکل قابلِ تفکیک نیست.
 */
function monChecksStatus_(hub, raise) {
  var want = CFG.MONITOR_CHECKS || [];
  var m = monChecksLoad_();
  var need = Math.max(1, Number(CFG.MONITOR_CHECK_DAYS) || 2);
  // چند روز است که *گزارشِ روزانه* می‌آید — پنجره‌ای که سکوت در آن معنا دارد
  var repAge = monCheckDays_((m.__rep || {}).firstAt ? { at: m.__rep.firstAt } : null);
  /* ══ کلِ گزارش نیامده ≠ وارسی گزارش نشده (۱۳.۷) ══
     `monitor-check-silent` پانزده بار تکرار شد و بیشترش روزهایی بود که **خودِ گزارشِ روزانه** نیامده بود (۲۲ تا ۲۴ اکتبر،
     سقفِ مصرفِ سشنِ ناظر): همهٔ کلیدها با هم «ساکت» می‌شدند و یافته‌ای ثبت می‌شد که دستورش «کلیدِ checks را بنویس» بود —
     برای ناظری که اصلاً ندویده بود. آن خبر مالِ دیده‌بانِ ناظر است (`watchdogHeartbeats_`، ردیفِ `monitor`)، با علتِ
     خودش. پس سکوتِ یک کلید فقط وقتی شمرده می‌شود که گزارشِ روزانه **در همین پنجره رسیده** و آن کلید در آن نبوده. */
  var repLast = monCheckDays_((m.__rep || {}).lastAt ? { at: m.__rep.lastAt } : null);
  var repMissing = repAge !== null && (repLast === null || repLast >= need);
  var rows = [], silent = [], skipped = [];
  var skipNeed = Math.max(1, Number(CFG.MONITOR_SKIP_DAYS) || 2);
  for (var i = 0; i < want.length; i++) {
    var w = want[i] || {};
    var d = monCheckDays_(m[w.key]);
    var r = { key: String(w.key || ''), title: String(w.title || ''),
              at: String((m[w.key] || {}).at || ''),
              verdict: String((m[w.key] || {}).verdict || ''),
              note: String((m[w.key] || {}).note || ''),
              skipDays: Number((m[w.key] || {}).skipDays) || 0,
              days: (d === null ? -1 : d) };
    rows.push(r);
    /* «نشد»ِ کهنه شمرده نمی‌شود: اگر خودِ رکورد قدیمی است، آن «سکوت» است
       و جای دیگری گفته می‌شود — یک ایراد، یک جمله. */
    if (/نشد/.test(r.verdict) && r.skipDays >= skipNeed && d !== null && d < need) skipped.push(r);
    if (repAge === null || repAge < need) continue;   // هنوز پنجره‌ای نیست
    if (repMissing) continue;                          // خودِ گزارش نیامده — یک ایراد، جای دیگر
    if (d === null || d >= need) silent.push(r);
  }
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  var line;
  if (!want.length) line = '';
  else if (repAge === null) {
    line = 'وارسی‌های روزانهٔ ناظر: هنوز هیچ گزارشِ روزانه‌ای ثبت نشده، ' +
           'پس سکوتِ وارسی‌ها هنوز معنایی ندارد.';
  } else if (repAge < need) {
    line = 'وارسی‌های روزانهٔ ناظر: پنجرهٔ سنجش هنوز باز نشده ' +
           '(گزارشِ روزانه ' + (function (n) {
             try { return faDigitsOut_(String(n)); } catch (x) { return String(n); }
           })(repAge) + ' روز است می‌آید).';
  } else if (repMissing) {
    line = 'وارسی‌های روزانهٔ ناظر: گزارشِ روزانه ' +
           (repLast === null ? 'ثبت نشده' : fa(repLast) + ' روز است نیامده') +
           ' — پس هیچ وارسی‌ای امروز گزارش نشده؛ علتش در ردیفِ «ناظر»ِ دیده‌بان است، نه در تک‌تکِ وارسی‌ها.';
  } else if (!silent.length) {
    line = 'وارسی‌های روزانهٔ ناظر: هر ' + fa(want.length) + ' وارسی گزارش شده.';
  } else {
    line = 'وارسی‌های روزانهٔ ناظر: ' + fa(silent.length) + ' از ' + fa(want.length) +
           ' گزارش نشده — ' + silent.map(function (r) {
             return '«' + r.title + '» (' + (r.days < 0 ? 'هرگز' : fa(r.days) + ' روز') + ')';
           }).join(' · ') +
           '. سکوت یعنی نمی‌دانیم انجام شد و سالم بود یا اصلاً انجام نشد.';
  }
  /* ══ «نشد» دو روزِ پیاپی = شکست (۸.۳۲) ══
     ۱ تا ۳ اکتبر پنج وارسیِ «باز کن و ببین» هر روز «نشد» خوردند و این تابع
     نوشت «هر ۹ وارسی گزارش شده» — درست، و بی‌معنا. هیچ ویدئویی تماشا نشد و
     همان ویدئو بی هیچ هشداری عمومی شد. «نشد» یک بار یعنی «امروز نتوانستم»؛
     دو روزِ پیاپی یعنی وارسی وجود ندارد. */
  if (skipped.length) {
    line += (line ? ' ' : '') + '❌ «نشد» ' + fa(skipNeed) + ' روز یا بیشتر پشتِ‌هم: ' +
            skipped.map(function (r) {
              return '«' + r.title + '» (' + fa(r.skipDays) + ' روز' +
                     (r.note ? ' — ' + auditCut_(r.note, 60) : ' — بی علت') + ')';
            }).join(' · ') + '. وارسی‌ای که هر روز «نشد» می‌خورد، انجام نمی‌شود.';
  }
  if (skipped.length && raise === true) {
    try {
      logSelfFinding_(hub || getHub_(), {
        priority: 'جدی', category: 'وارسیِ ناظر',
        key: 'monitor-check-skipped',
        title: 'وارسی‌های روزانه‌ای که ناظر روزهای پیاپی «نشد» می‌زند: ' +
               skipped.map(function (r) { return r.key; }).join('، '),
        detail: line,
        instruction: 'علتِ فنیِ «نشد» را پیدا کن و برطرف کن — ابزار، دسترسی یا دستور. ' +
                     'اگر سشنِ ناظر ابزاری ندارد، دستورش (`_PROMPT-monitor-v*.md`) باید ' +
                     'راهِ دیگری بدهد؛ اگر کاری است که موتور می‌تواند، موتور انجامش بدهد. ' +
                     '«نشد» بی علت پذیرفته نیست.',
        owner: 'کد'
      });
    } catch (eSk) {}
  }
  /* یافته فقط از healthCheck (روزی یک بار) ساخته می‌شود، نه از writeStatus_
     که هر دو ساعت می‌دود: شمارندهٔ «تکرار» سنجهٔ بسته‌نشدنِ حلقه است و اگر
     روزی دوازده بار بالا برود، دیگر چیزی نمی‌سنجد. همان درسِ ۷۲ یافتهٔ
     تکراری، این بار پیش از وقوع. */
  if (silent.length && raise === true) {
    try {
      logSelfFinding_(hub || getHub_(), {
        priority: 'متوسط', category: 'وارسیِ ناظر',
        key: 'monitor-check-silent',
        title: 'وارسی‌های روزانه‌ای که ناظر گزارش نمی‌کند: ' +
               silent.map(function (r) { return r.key; }).join('، '),
        detail: line,
        instruction: 'در `_REPORT-YYYYMMDD.json` کنارِ `findings` کلیدِ `checks` ' +
                     'را هم بنویس: [{"key":"…","verdict":"سالم|ایراد|نشد","note":"…"}] ' +
                     'برای هر وارسیِ روزانه، حتی وقتی نتیجه سالم است. اگر وارسی ' +
                     'انجام نشد، `verdict:"نشد"` با علتش — نه حذفِ ردیف.',
        owner: ROWNER_ENGINE
      });
    } catch (e) {}
  }
  /* `repAt`/`repFirstAt` بیرون داده می‌شوند چون `watchdogHeartbeats_` به شاهدی
     نیاز دارد که **فقط** گزارشِ روزانهٔ ناظر بنویسدش (۸٫۱۷) — `__rep` تنها با
     نامِ `_REPORT-YYYYMMDD.json` مهر می‌خورد، نه با `_REPORT-tts-*` و نه با
     یافته‌های خودِ موتور. اینجا هیچ خواندنِ تازه‌ای نیست؛ همان `m`ِ بالا. */
  return { rows: rows, silent: silent, skipped: skipped, repMissing: repMissing,
           ok: !silent.length && !skipped.length, line: line,
           repAt: String((m.__rep || {}).lastAt || ''),
           repFirstAt: String((m.__rep || {}).firstAt || '') };
}

/** موردی که خودِ موتور پیدا کرده (نه Cowork) را در همان تب ثبت می‌کند. */
/**
 * صفِ «نیازمند تعویض کد» — چند تا، چند وقت، و کِی آخرین بار چیزی بسته شد.
 *
 * ══ چرا این تابع لازم شد (۷٫۴۲) ══
 * ۲۲ سپتامبر صاحبِ برنامه پرسید چرا ۵۴ ردیف باز مانده‌اند و گفت: «علتِ
 * **نبستن** را پیدا کن، نه اینکه دوباره ثبتشان کنی.»
 *
 * علت پیدا شد و یک جمله است: تنها مسیرِ بسته‌شدنِ یک ردیف این است که
 * `manifest.json` شناسه‌اش را **به‌نام** در `sourceReportIds` بیاورد
 * (۵٫۹۳، که خودش درست بود — پیشترش فهرستِ خالی *همه* را می‌بست و یک ردیف
 * مُهرِ چهارده نسخه داشت). ولی از سی نسخهٔ اخیر **یکی** آن فهرست را پر
 * کرده. یعنی صف فقط می‌تواند رشد کند.
 *
 * این همان قاعدهٔ خودِ این پرونده است که یک ماه نقض شده بود: **دری که
 * آدم باید دستی بازش کند، در نیست.**
 *
 * ══ و چرا اینجا «بسته» نمی‌کنیم ══
 * وسوسه‌اش هست: ردیفی که N روز دیده نشده لابد حل شده. ولی اگر خودِ
 * *تشخیص‌دهنده* خراب شده باشد، سکوت یعنی کوری نه سلامت — و بستنِ
 * خودکار آن را برای همیشه پنهان می‌کند. پس فقط **جدا شمرده** می‌شود:
 * «در انتظار» یعنی هنوز تکرار می‌شود، «ساکت» یعنی N روز است دیده نشده.
 * همان تفکیکِ «رهاشده از عقب‌مانده» در ۵٫۸۸ — گزارشِ چیزی که هرگز
 * تکان نمی‌خورد به‌عنوانِ «در انتظار» همان است که هشدار را نویز می‌کند.
 *
 * و «آخرین شاهد» از ستونی می‌آید که **خودِ موتور** می‌نویسد
 * («آخرین تکرار»، در `logSelfFinding_`), نه از مُهری که خودمان بگذاریم:
 * زنگی که نویسنده‌اش هر شب صفرش کند هرگز به صدا درنمی‌آید (۷٫۲۲).
 */
function codeQueue_(hub) {
  var out = { pending: 0, quiet: 0, oldestDays: 0, answeredAt: '',
              answeredVersion: '', noAnswerDays: 0, ok: true, line: '' };
  var st;
  try { st = loadReportRows_(hub || getHub_()); }
  catch (e) { out.error = e.message; return out; }
  if (!st || !st.rows || !st.rows.length) return out;

  var quietDays = Math.max(1, Number(CFG.CODE_QUIET_DAYS) || 14);
  var now = new Date().getTime();
  var days = function (v) {
    var t = parseWhen_(String(v || ''));
    if (isNaN(t)) return -1;
    return Math.floor((now - t) / 86400000);
  };
  var newestAnswer = -1, cand = [];
  for (var i = 0; i < st.rows.length; i++) {
    var r = st.rows[i].vals;
    var stt = String(r[RC.STATUS - 1] || '');
    /* آخرین باری که یک نسخه واقعاً ردیفی را به‌نام بست. متنش را خودِ
       `markCodeRowsInstalled_` می‌نویسد، پس منبعش رویدادِ واقعی است.
       ۲۳.۹: مُهرِ **آخرِ** هر ردیف، و از ردیف‌های همان روز بالاترین نسخه. تا ۲۳.۸ مُهرِ اول خوانده می‌شد: ۲۷ دسامبر «آخرین جواب: ۲۰.۱،
       ۲۶ دسامبر» — روزی که ۲۳.۶ نصب شده بود. */
    var done = String(r[RC.DONE - 1] || '');
    var mv = (done.match(/کدِ نسخهٔ\s*[\d.]+\s*خودکار نصب شد/g) || []).pop();
    if (mv) {
      var da = days(r[RC.DONE_AT - 1]), ver = mv.match(/[\d.]+/)[0];
      if (da >= 0 && (newestAnswer < 0 || da < newestAnswer || (da === newestAnswer && verCmp_(ver, out.answeredVersion) > 0))) {
        newestAnswer = da;
        out.answeredAt = String(r[RC.DONE_AT - 1] || '');
        out.answeredVersion = ver;
      }
    }
    if (stt !== RST.NEEDS_CODE) continue;
    /* آخرین شاهد: آخرین تکرار، وگرنه تاریخِ ثبت، وگرنه تاریخِ گزارش. */
    var seenD = days(r[RC.LAST_SEEN - 1]);
    if (seenD < 0) seenD = days(r[RC.LOGGED - 1]);
    if (seenD < 0) seenD = days(r[RC.AT - 1]);
    if (seenD > out.oldestDays) out.oldestDays = seenD;
    if (seenD >= quietDays) out.quiet++; else {
      out.pending++;
      cand.push({ id: String(r[RC.ID - 1] || ''), pri: String(r[RC.PRI - 1] || ''),
                  title: String(r[RC.TITLE - 1] || ''), instr: String(r[RC.INSTR - 1] || ''),
                  seen: Number(r[RC.SEEN - 1]) || 1,
                  since: String(r[RC.LOGGED - 1] || r[RC.AT - 1] || ''), seenD: seenD });
    }
  }
  out.noAnswerDays = newestAnswer < 0 ? -1 : newestAnswer;
  out.answeredTo = String(props_().getProperty(PK.CODE_ANSWERED) || '');       // جواب‌ها تا کدام نسخه اعمال شده (۲۳.۹، `codeAnsweredTo_`)
  /* ══ فهرستِ خودِ صف، نه فقط شمارش (۸.۹۳) ══
     صاحبِ برنامه خواست «۳۷ ردیف را تعیینِ تکلیف کن» — و فهرست فقط در تبِ ۶۵۵ردیفیِ هابِ ۳۹ مگابایتی بود،
     که نه صادر می‌شود نه از بیرون خواندنی است. شمارِ بی‌نام همان «عددِ بی‌علت» است (۸.۴۸): نمی‌شود دربارهٔ
     ردیفی که دیده نمی‌شود تصمیم گرفت. همین `cand`ِ بالا، فشرده — بی خواندنِ تازه. */
  out.items = cand.slice(0, 60).map(function (c) {
    return { id: c.id, pri: c.pri, title: String(c.title || '').slice(0, 110), seen: c.seen,
             since: String(c.since || '').slice(0, 16), lastDays: c.seenD };
  });
  /* کارِ کدِ امروزِ ناظر — **یک** ردیف، برگزیدهٔ خودِ موتور (۸.۵۵). */
  try { out.task = codeTaskPick_(cand); } catch (eT) { out.task = null; }
  /* ══ `line` وعده داده می‌شد و همیشه خالی بود (۸.۰۶) ══
   * این کلید از روزِ اول در شیء هست و هیچ‌وقت پر نمی‌شد: جمله را
   * `codeQueueLine_` در `healthCheck` می‌ساخت و همان‌جا مصرف می‌کرد. یعنی
   * هرکس `_STATUS.json` را می‌خواند — و ناظر از همان می‌خواند — `line: ''`
   * می‌دید، که «حرفی نیست» خوانده می‌شود، نه «۱۱۱ ردیف در صف است».
   * پر کردنش این‌جا و نه در بخشِ ۸، تا یک تعریف بمانَد (قاعدهٔ `srcJoinJs_`). */
  try { out.line = codeQueueLine_(out); } catch (eL) {}
  return out;
}

/* ══════════════════════════════════════════════════════════════════════
 *  کارِ کدِ امروزِ ناظر (۸.۵۵) — از «دیده شد» تا «درست شد»
 *
 *  صاحبِ برنامه پرسید: «اگر ایمیل‌ها و گزارش‌ها را نمی‌فرستادم، اتوماسیون
 *  ایرادها را می‌فهمید و اصلاح می‌کرد؟» جوابِ راست با دادهٔ ۶ اکتبر: بیشترش را
 *  **می‌دید** — ۳۰ ردیفِ «در انتظار»، ۱۴ ایرادِ مزمن، یافتهٔ کاورِ پلی‌لیست — و
 *  ناظر همان روز نوشت «کدی ساخته نشد: یافتهٔ تازه‌ای که نسخه بخواهد نبود».
 *  تشخیص هرگز نیمهٔ گم‌شده نبود؛ **الزام** بود (۷٫۱۸/۷٫۱۹). صفی که ناظر خودش از
 *  میانش انتخاب کند، صفی است که هر روز «هیچ‌کدام» از آن انتخاب می‌شود.
 *
 *  پس انتخاب کارِ موتور است، نه ناظر: هر روز **یک** ردیف — «جدی» پیش از «متوسط»،
 *  پرتکرارتر پیش از کم‌تکرار، کهنه‌تر پیش از تازه — با کلیدی که همان ردیف را
 *  می‌بندد. ناظر یا نسخه می‌دهد و کلید را در `answers` می‌آورد، یا با **علت**
 *  کنارش می‌گذارد (`codeTask` در `_REPORT`). سکوت شمرده می‌شود.
 * ══════════════════════════════════════════════════════════════════════ */
function codeTaskSkipMap_() {
  try { return JSON.parse(props_().getProperty(PK.CODE_TASK_SKIP) || '{}') || {}; }
  catch (e) { return {}; }
}

function codeTaskPick_(cand) {
  var skip = codeTaskSkipMap_(), now = new Date().getTime();
  var keepMs = Math.max(1, Number(CFG.CODE_TASK_SKIP_DAYS) || 7) * 86400000;
  var rank = function (p) { p = String(p || ''); return p.indexOf('جدی') !== -1 ? 3 : (p.indexOf('متوسط') !== -1 ? 2 : 1); };
  var list = (cand || []).filter(function (c) {
    if (!c.id) return false;
    var key = selfRowKey_(c.id) || c.id;
    /* کارِ خودِ این سازوکار کارِ کد نیست — وگرنه زنگِ «نادیده ماند» خودش کارِ فردا می‌شد. */
    if (/^code-task|^code-queue-stuck/.test(key)) return false;
    var sk = skip[c.id] || skip[key];
    if (sk) { var t = parseWhen_(String(sk.at || '')); if (!isNaN(t) && now - t < keepMs) return false; }
    return true;
  });
  list.sort(function (a, b) {
    var d = rank(b.pri) - rank(a.pri); if (d) return d;
    d = (b.seen || 1) - (a.seen || 1); if (d) return d;
    var ta = parseWhen_(a.since), tb = parseWhen_(b.since);
    if (isNaN(ta)) ta = Infinity; if (isNaN(tb)) tb = Infinity;
    if (ta !== tb) return ta - tb;
    return String(a.id).localeCompare(String(b.id));
  });
  var c = list[0];
  if (!c) return null;
  var st = {};
  try { st = JSON.parse(props_().getProperty(PK.CODE_TASK) || '{}') || {}; } catch (e) { st = {}; }
  return { id: c.id, key: selfRowKey_(c.id) || c.id, title: c.title.slice(0, 200),
           priority: c.pri, seen: c.seen, since: c.since, instruction: c.instr.slice(0, 400),
           days: String(st.id || '') === c.id ? (Number(st.days) || 1) : 0 };
}

/**
 * هر روز از `healthCheck`: همان کار امروز هم هست؟ چند روز است؟ و اگر از
 * `CODE_TASK_IGNORE_DAYS` گذشت، یافتهٔ «جدی» با مسئولِ کد — که همان دم از درِ
 * `alertCodeRows_` به تلگرام می‌رود — یک بار برای هر ردیف. فوری، نه در صفِ ایمیل:
 * خبرِ «ناظر کار را برنداشت» نباید منتظرِ همان چیزی بماند که کار نکرده (۷٫۶۳).
 */
function codeTaskTrack_(hub, q) {
  var out = { task: null, days: 0, escalated: false, line: '' };
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (e) { return String(n); } };
  try {
    var task = q && q.task;
    var today = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd');
    var st = {};
    try { st = JSON.parse(props_().getProperty(PK.CODE_TASK) || '{}') || {}; } catch (e0) { st = {}; }
    if (!task) {
      props_().deleteProperty(PK.CODE_TASK);
      out.line = '🔧 کارِ کدِ امروزِ ناظر: صفِ «در انتظار» کاری ندارد.';
      return out;
    }
    if (String(st.id || '') !== task.id) st = { id: task.id, key: task.key, since: today, days: 1, day: today };
    else if (String(st.day || '') !== today) { st.days = (Number(st.days) || 1) + 1; st.day = today; }
    props_().setProperty(PK.CODE_TASK, JSON.stringify(st));
    out.task = task; out.days = Number(st.days) || 1;
    var lim = Math.max(1, Number(CFG.CODE_TASK_IGNORE_DAYS) || 2);
    out.line = '🔧 کارِ کدِ امروزِ ناظر: «' + auditCut_(task.title, 110) + '» — کلیدِ بستن `' + task.key +
               '` (' + (task.priority || 'بی‌اولویت') + '، ' + fa(task.seen) + ' بار دیده شده' +
               (out.days > 1 ? '، روزِ ' + fa(out.days) + ' روی همین کار' : '') + ').';
    if (out.days > lim) {
      out.line += ' ⚠️ ناظر ' + fa(out.days - 1) + ' روز است نه نسخه داده نه علت گفته.';
      if (String(st.told || '') !== task.id) {
        try {
          logSelfFinding_(hub || getHub_(), {
            priority: 'جدی', category: 'کد', key: 'code-task-ignored',
            title: 'ناظر ' + (out.days - 1) + ' روز است کارِ کدِ تعیین‌شده را برنداشته',
            detail: 'کار: «' + auditCut_(task.title, 160) + '» (کلید `' + task.key + '`، از ' + st.since +
                    '). نه نسخه‌ای آن را بست، نه `codeTask` در `_REPORT` علتِ کنارگذاشتنش را گفت.',
            instruction: 'نسخه‌ای بده که `answers`ِ manifest کلیدِ `' + task.key + '` را دارد؛ یا اگر ' +
                         'کارِ کد نیست، در `_REPORT` بنویس `codeTask: {id, verdict: "رد", why}` با علتِ مشخص.',
            owner: ROWNER_CODE
          });
        } catch (eF) {}
        /* تلگرامِ فوری از همان درِ هر ردیفِ تازهٔ کد می‌رود (`alertCodeRows_` درونِ
           `logSelfFinding_`) — پیامِ دوم یعنی دو خبر برای یک چیز. */
        st.told = task.id; out.escalated = true;
        props_().setProperty(PK.CODE_TASK, JSON.stringify(st));
      }
    }
  } catch (e) { out.line = '🔧 کارِ کدِ امروزِ ناظر: سنجیده نشد (' + e.message + ').'; }
  return out;
}

/**
 * جوابِ ناظر به کارِ امروز، از `_REPORT`: `codeTask: {id, verdict, why}`.
 * «رد» با علتِ کمتر از ده نویسه پذیرفته نمی‌شود: «نشد» بی علت همان سکوت است.
 */
function codeTaskIngest_(rep) {
  try {
    var t = rep && rep.codeTask;
    if (!t || !t.id) return false;
    var v = String(t.verdict || ''), why = String(t.why || '').trim();
    if (!/رد|کنار|نشد|نه/.test(v) || why.length < 10) return false;
    var m = codeTaskSkipMap_();
    m[String(t.id)] = { at: nowStr_(), why: why.slice(0, 300) };
    var keys = Object.keys(m);
    while (keys.length > 40) delete m[keys.shift()];
    props_().setProperty(PK.CODE_TASK_SKIP, JSON.stringify(m));
    return true;
  } catch (e) { return false; }
}

/**
 * سطرِ روزانهٔ صفِ کد — **هر روز**، حتی وقتی صف خالی است.
 *
 * خالی بودنِ سطر نه خبر است نه هشدار؛ فقط شبیهِ سلامت است. همان درسی
 * که `handoutStatus_().line` و `voiceIntake.line` از آن آمدند.
 */
function codeQueueLine_(q) {
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (e) { return String(n); } };
  if (!q || q.error) return 'صفِ تعویضِ کد — خوانده نشد' + (q && q.error ? ': ' + q.error : '') + '.';
  var total = q.pending + q.quiet;
  if (!total) return 'صفِ تعویضِ کد — خالی است.';
  var bits = ['در انتظار: ' + fa(q.pending)];
  if (q.quiet) {
    bits.push('ساکت (بیش از ' + fa(Math.max(1, Number(CFG.CODE_QUIET_DAYS) || 14)) +
              ' روز دیده نشده): ' + fa(q.quiet));
  }
  var line = 'صفِ تعویضِ کد — ' + bits.join(' · ');
  if (q.noAnswerDays < 0) {
    line += ' — و **هیچ نسخه‌ای تا امروز ردیفی را به‌نام نبسته**.';
  } else if (q.noAnswerDays >= Math.max(1, Number(CFG.CODE_NOANSWER_DAYS) || 21)) {
    line += ' — و ' + fa(q.noAnswerDays) + ' روز است هیچ نسخه‌ای ردیفی را ' +
            'به‌نام نبسته (آخری: ' + q.answeredVersion + ').';
  }
  /* «ساکت» ادعای حل‌شدن نیست و نباید این‌طور خوانده شود. */
  if (q.quiet) {
    line += ' «ساکت» یعنی دیده نشده، نه حل‌شده — با تکرار دوباره باز می‌شود.';
  }
  return line;
}

/**
 * صفی که خالی نمی‌شود، **خودش** یافته است.
 *
 * ۷٫۱۸/۷٫۱۹ همین را نوشت: تشخیص هرگز نیمهٔ گم‌شده نبود، **الزام** بود.
 * گزارشی که خوانده و بایگانی شود و هیچ‌کس را مکلف نکند، با نبودنش یکی
 * است. پس وقتی نسخه‌ها پشتِ‌هم بی‌جواب می‌روند و صف پر است، این خودش
 * یک ردیفِ `NEEDS_CODE` می‌شود — یعنی سرِ ساختنِ نسخهٔ بعد دیده می‌شود.
 *
 * و یک شبِ بد یافته نمی‌سازد: آستانه بر حسبِ **روز** است، نه یک اجرا.
 */
function codeQueueStuck_(hub, q) {
  try {
    var need = Math.max(1, Number(CFG.CODE_NOANSWER_DAYS) || 21);
    if (!q || q.error) return false;
    if (q.pending + q.quiet <= 0) return false;
    if (q.noAnswerDays >= 0 && q.noAnswerDays < need) return false;
    logSelfFinding_(hub || getHub_(), {
      priority: 'جدی', category: 'کد', key: 'code-queue-stuck',
      title: 'صفِ «نیازمند تعویض کد» خالی نمی‌شود',
      detail: (q.pending + q.quiet) + ' ردیف باز است (' + q.pending +
              ' در انتظار، ' + q.quiet + ' ساکت) و ' +
              (q.noAnswerDays < 0 ? 'تا امروز هیچ نسخه‌ای'
                                  : q.noAnswerDays + ' روز است هیچ نسخه‌ای') +
              ' ردیفی را به‌نام نبسته.',
      instruction: 'تنها راهِ بسته‌شدنِ یک ردیف این است که ' +
        '`manifest.json` شناسه‌اش را در `sourceReportIds` بیاورد. ' +
        'هنگامِ ساختنِ نسخهٔ بعد، شناسهٔ هر ردیفی را که واقعاً جواب ' +
        'می‌دهی آنجا بنویس. اگر ردیفی دیگر موضوعیت ندارد، دستی ' +
        '«نادیده گرفته شد» بزن — بستنِ خودکارِ ردیفِ ساکت عمداً انجام ' +
        'نمی‌شود، چون سکوت می‌تواند خرابیِ خودِ تشخیص‌دهنده باشد.'
    });
    return true;
  } catch (e) { return false; }
}

/* ══════════════════════════════════════════════════════════════════════
 *  شکافِ «گزارش → اقدام»: ردیف با **ادعا** بسته می‌شود، و هیچ‌کس ادعا را
 *  با خودِ شرطی که ردیف را ساخته نمی‌سنجد.
 *
 *  داستانِ واقعیِ ۲۳ تا ۲۴ سپتامبر، که این بخش از آن آمد:
 *  مدلِ گفتارساز قالبِ «دستورِ لحن» را رد کرد، `ttsCueOffFinding_` یافتهٔ
 *  `tts-cue-unsupported` را ساخت، ۷٫۴۷ درمانش را نوشت و ۷٫۴۸ ردیف را
 *  **به‌نام** بست. و شرط همچنان برقرار بود: لحن خاموش ماند و هر تکه
 *  بی‌لحن ساخته شد. موتور این را می‌دانست — `ttsCueStatus_().ok` نادرست
 *  بود و **هر روز در ایمیلِ ساعت ۱۰ نوشته می‌شد** — ولی صفِ گزارش‌ها آن
 *  ردیف را «نصب شد» می‌دید. دو شاهد در یک سامانه، هر روز ناسازگار، و
 *  هیچ‌جا با هم مقایسه نشدند. ۷٫۳۲ همین را نوشت: *تناقض را نگاه کن،
 *  توجیه نکن* — و این بار تناقض در دفترداریِ خودِ موتور بود.
 *
 *  و چرا `touchExisting_` نجاتش نداد: بازگشایی بر پایهٔ **تکرار** است، و
 *  این یافته‌ها روی **گذار** ساخته می‌شوند نه روی **حالت**. پس از خاموش
 *  شدنِ لحن دیگر هیچ درخواستی رد نمی‌شود، پس یافته هرگز تکرار نمی‌شود،
 *  پس ردیفِ بسته تا ابد بسته می‌ماند — هرچه در واقعیت بگذرد.
 *
 *  ── چهار مرزی که این سازوکار را از باگ‌های پیشینِ همین پرونده جدا می‌کند
 *
 *  ۱) **هیچ‌وقت خودکار نمی‌بندد.** ۷٫۴۲ نوشت: «دیده نشده پس لابد حل شده»
 *     غلط است، چون اگر *تشخیص‌دهنده* خراب شده باشد سکوت یعنی کوری. پس
 *     سنجنده‌ای که بگوید «دیگر برقرار نیست» **هیچ ردیفی را نمی‌بندد**.
 *     این سازوکار یک‌طرفه است: فقط جلوی بستنِ نادرست را می‌گیرد و
 *     ردیفِ نادرست‌بسته را بازمی‌گشاید. (استثناهای بعدی همه با
 *     مشاهده‌اند، نه با سکوت: ۲۱.۴، ۲۳.۷ و `codeStateGone_` در ۲۴.۱.)
 *
 *  ۲) **شکِ سنجنده در را نمی‌بندد.** سنجنده‌ای که نداند یا خطا بدهد،
 *     `unknown` است و رفتار همان می‌شود که امروز هست. وگرنه یک سنجندهٔ
 *     خراب صف را دوباره غیرقابلِ بستن می‌کرد — همان چیزی که ۷٫۴۲ درست
 *     کرد. فقط **مشاهدهٔ مثبت** جلوی بستن را می‌گیرد.
 *
 *  ۳) **دو در، مستقل از هم** (۷٫۳۹/۷٫۴۶). دروازه سرِ نصب جلوی بستنِ تازه
 *     را می‌گیرد؛ ولی ردیفی که **پیش از این نسخه** غلط بسته شده هرگز از
 *     آن دروازه رد نمی‌شود — ۵٫۹۵: *تمیز کردنِ ورودی آنچه را نوشته شده
 *     درست نمی‌کند.* پس `selfVerifySweep_` از `healthCheck` هم می‌دود،
 *     روی زمان‌بندیِ خودش، مستقلِ از شبانه‌ای که ممکن است خودش بمیرد.
 *
 *  ۴) **پوششِ صادق.** سنجنده‌ای که به وضعیتی اشاره کند که وجود ندارد،
 *     بی‌صدا رد نمی‌شود: به نام گزارش می‌شود. و شمارِ ردیف‌های بازی که
 *     هیچ سنجنده‌ای ندارند هر روز گفته می‌شود. سازوکاری که ۶ کلید از ۷۸
 *     را بپوشاند و این را نگوید، همان جملهٔ «همه‌چیز خوب به نظر می‌رسد»
 *     است که این پرونده گران‌ترین جملهٔ خودش می‌داندش.
 * ══════════════════════════════════════════════════════════════════════ */

/**
 * «این یافته را چطور می‌شود همین حالا سنجید» — کلیدِ یافته ← گزاره‌ای روی
 * وضعیتِ زندهٔ موتور.
 *
 * ورودی همان شیئی است که `writeStatus_` از قبل می‌سازد، پس این سازوکار
 * **هیچ خواندنِ تازه‌ای** از درایو یا شیت اضافه نمی‌کند — در اجرایی که سرِ
 * شش دقیقه کشته می‌شود، این شرط است نه سلیقه.
 *
 * هر گزاره باید `true` (شرط هنوز برقرار است)، `false` (نیست) یا `null`
 * («نمی‌دانم») بدهد. `null` یعنی رفتارِ امروز؛ فقط `true` در را می‌بندد.
 */
function selfVerifyMap_() {
  var bad = function (path) {
    /* «ok === false» یعنی همین حالا خراب است. `null`/نبودنِ وضعیت یعنی
       نمی‌دانیم — نه «سالم است»: نبودِ خبر خبرِ خوب نیست. */
    return function (st) {
      var o = st && st[path];
      if (!o || typeof o !== 'object') return null;
      if (typeof o.ok !== 'boolean') return null;
      return o.ok === false;
    };
  };
  return {
    /* آن که این بخش را ساخت. `ttsCueStatus_().ok` نادرست یعنی لحن همین
       حالا خاموش است — هرچه بیانیه ادعا کرده باشد. */
    'tts-cue-unsupported': { what: 'ttsCue', still: bad('ttsCue') },
    /* ۸.۳۹: هر دو از همان وضعیت. «سنجاق برگشت» یا «دگرگونی تمام شد» را
       خودِ آزمون می‌گوید، نه بیانیه. `null` یعنی نمی‌دانیم (۷٫۵۷). */
    'tts-pin-missing':     { what: 'ttsModel', still: function (st) {
      var o = st && st.ttsModel;
      if (!o || typeof o !== 'object' || typeof o.pinMissing !== 'boolean') return null;
      return o.pinMissing;
    } },
    'tts-pin-drift':       { what: 'ttsModel', withdraw: function (st) {
      var o = st.ttsModel;
      if (o.pinMissing) return '';                     // مدل رفته؛ آن خبر ردیفِ خودش را دارد
      return (o.base && o.base.full) ? 'مدلِ صوتی همان‌طور می‌خوانَد که پسندیدید'
                                     : 'هشدار از مرجعِ تک‌برداشت بود؛ مرجعِ چندبرداشتی در حالِ ساخت است';
    }, still: function (st) {
      var o = st && st.ttsModel;
      if (!o || typeof o !== 'object' || typeof o.drift !== 'number') return null;
      return o.drift >= Math.max(1, Number(CFG.TTS_DRIFT_RUNS) || 2);
    } },
    'night-starve':        { what: 'nightStarve', still: bad('nightStarve') },
    'embed-stalled':       { what: 'embed', still: bad('embed') },
    'voice-bridge-stuck':  { what: 'voiceBridge', still: bad('voiceBridge') },
    /* ۷٫۶۶: همان وضعیت هر دو را می‌پوشاند، چون `vbrStatus_().ok` با حجمِ
       زیاد هم نادرست می‌شود. فراگیرتر از لازم است و این جهتِ **بی‌خطر**
       است: سنجنده فقط می‌تواند بستنِ نادرست را رد کند، پس پوشاندنِ یک
       شرطِ اضافه هیچ ردیفی را به‌غلط نمی‌بندد — برعکسش (سنجنده‌ای که
       شرطِ خودش را نبیند) همان چیزی است که ۷٫۵۷ برایش ساخته شد. */
    'voice-bridge-toobig': { what: 'voiceBridge', still: bad('voiceBridge') },
    /* ۲۳.۰: شرطِ خودش، نه `ok`ِ مشترک — تا بستنش به گیرِ دیگری در پل بند نباشد. */
    'voice-side-undelivered': { what: 'voiceBridge', still: function (st) {
      var o = st && st.voiceBridge;
      if (!o || typeof o !== 'object' || typeof o.sideStuck !== 'number') return null;
      return o.sideStuck > 0;
    } },
    /* «قطعهٔ نشنیده» را خودِ وضعیت می‌گوید، پس سنجنده‌اش همان عدد است —
       نه `ok` که موسیقی اصلاً ندارد. `null` یعنی نمی‌دانیم (۷٫۵۷). */
    'music-unheard':       { what: 'music', still: function (st) {
      var o = st && st.music;
      if (!o || typeof o !== 'object') return null;
      if (typeof o.unheard !== 'number') return null;
      return o.unheard > 0;
    } },
    /* قسمت‌های پیاپی بی آهنگ (۸.۵۷) — شمارش از رویدادِ خودِ قسمت‌ها. */
    'music-edge-missing':  { what: 'music', still: function (st) {
      var o = st && st.music && st.music.edgeMiss;
      if (!o || typeof o !== 'object' || typeof o.n !== 'number') return null;
      return o.n >= Math.max(1, Number(CFG.MUSIC_EDGE_MISS_EPS) || 2);
    } },
    /* پلِ آهنگینِ کمتر از کف، پیاپی (۸.۶۰). */
    'music-bridge-thin':   { what: 'music', still: function (st) {
      var o = st && st.music && st.music.edgeMiss;
      if (!o || typeof o !== 'object' || typeof o.brN !== 'number') return null;
      return o.brN >= Math.max(1, Number(CFG.MUSIC_BRIDGE_THIN_EPS) || 2);
    } },
    'voice-intake-stuck':  { what: 'voiceIntake', still: bad('voiceIntake') },
    'audit-queue-stuck':   { what: 'auditQueue', still: bad('auditQueue') },
    /* ۱۳.۷: سنجندهٔ «ساکت» تا امروز `ok` را می‌خواند، و `ok` با «نشد»های پیاپی هم نادرست است — پس تا یک وارسی «نشد»
       می‌خورد، این ردیف هرگز بسته نمی‌شد، حتی وقتی همهٔ ۱۷ وارسی گزارش شده بودند. هر کلید شرطِ خودش را می‌سنجد. */
    'monitor-check-silent':{ what: 'monChecks', still: function (st) {
      var o = st && st.monChecks;
      if (!o || typeof o !== 'object' || Object.prototype.toString.call(o.silent) !== '[object Array]') return null;
      return o.silent.length > 0;
    } },

    /* «گزارشِ روزانه نرفت» (۷٫۶۳). سنجنده‌اش از همان `healthStale` می‌آید
       که خودِ شرط را می‌سازد، پس چیزِ دیگری را نمی‌سنجد. و سرِ ۰۲:۳۰ —
       یعنی همان لحظه‌ای که نصب مُهر می‌زند — مهرِ دیروز «سالم» است، پس
       روزی که همه‌چیز درست است این ردیف بسته می‌شود. */
    'health-silent':       { what: 'healthStale', still: bad('healthStale') },
    /* «ترتیبِ قسمت‌ها» عمداً اینجا نیست: کلیدش `series-order-<مجموعه>` است
       و وضعیتش سراسری. نگاشتنِ یکی به دیگری یعنی با خرابیِ **یک** مجموعه
       ردیفِ همهٔ مجموعه‌ها باز شود — سنجنده‌ای که چیزِ دیگری را می‌سنجد از
       نبودنش بدتر است. پس‌گرفتنش از ۲۴.۳ با کلیدِ همان مجموعه است (`seriesAskGone_`). */
    'handout-viz-stuck':   { what: 'handoutViz', still: bad('handoutViz') },
    /* تصویرهای درس (۷.۹۵). `lvStatus_().ok` فقط با بدهیِ **کهنه** نادرست
       می‌شود، که همان شرطی است که ردیف را ساخت — پس چیزِ دیگری را
       نمی‌سنجد. و «کم‌رفته» عمداً سنجنده ندارد، چون یافته‌ای هم نمی‌سازد:
       کارِ گذشته است و هیچ اصلاحی نمی‌تواند ببنددش. */
    'lv-stuck':            { what: 'lessonVisuals', still: bad('lessonVisuals') },
    /* ۸.۵۲: کلیپ، حرکت و صفِ آزمون — هر کدام شاهدِ جدای خودش را دارد، تا بستنِ یکی
       به حالِ دیگری بند نباشد. */
    'lv-clip-fail':        { what: 'lessonClip', still: bad('lessonClip') },
    'lv-motion-none':      { what: 'lessonMotion', still: bad('lessonMotion') },
    /* ۸.۶۰: کارت‌ها (کم یا یکنواخت) و افتادن به کارتِ ساده — هر کدام شاهدِ خودش. */
    'lv-ov-thin':          { what: 'lessonCards', still: bad('lessonCards') },
    'lv-scene-fallback':   { what: 'lessonSceneFb', still: bad('lessonSceneFb') },
    'lv-aud-stuck':        { what: 'imageAudition', still: bad('imageAudition') },
    'speak-skipped':       { what: 'speakSkip', still: bad('speakSkip') },
    /* صفی که خالی نمی‌شود، خودش یافته است — و همان شرط، سنجنده‌اش هم هست. */
    'code-queue-stuck': {
      what: 'codeQueue',
      still: function (st) {
        var q = st && st.codeQueue;
        if (!q || typeof q !== 'object' || q.error) return null;
        var open = (Number(q.pending) || 0) + (Number(q.quiet) || 0);
        if (open <= 0) return false;
        var need = Math.max(1, Number(CFG.CODE_NOANSWER_DAYS) || 21);
        var d = Number(q.noAnswerDays);
        if (!isFinite(d)) return null;
        return d < 0 || d >= need;
      }
    },
    /* هشدارِ زمان‌بندی: ردیفِ تکراری یا زمان‌بندیِ گم‌شده، هر دو زنده‌اند. */
    'triggers-healed': {
      what: 'triggerNames',
      still: function (st) {
        var t = st && st.triggerNames;
        if (!t || typeof t !== 'object') return null;
        var dup = t.dups, mis = t.missing;
        if (!dup && !mis) return null;
        var n = function (v) {
          return Object.prototype.toString.call(v) === '[object Array]' ? v.length : 0;
        };
        return (n(dup) + n(mis)) > 0;
      }
    }
  };
}

/**
 * یک کلید را بسنج. خروجی همیشه سه‌حالته است، و «نمی‌دانم» با «نیست» یکی
 * گرفته نمی‌شود — همان تفاوتی که ۷٫۴۷ نوشت: «نگاه نکردیم» و «نگاه کردیم
 * و نبود» دو واقعیتِ متفاوت‌اند.
 */
function selfVerifyOne_(key, st) {
  var out = { key: String(key || ''), known: false, still: null, what: '', why: '' };
  if (!out.key) return out;
  var map;
  try { map = selfVerifyMap_(); } catch (eM) { out.why = 'نقشه خوانده نشد'; return out; }
  var ent = map[out.key];
  if (!ent) return out;                       // سنجنده‌ای نیست — پوشش نداده
  out.known = true;
  out.what = String(ent.what || '');
  /* سنجنده‌ای که به وضعیتی اشاره کند که وجود ندارد، **به‌نام** گزارش
     می‌شود. بی‌صدا رد شدن یعنی نقشه می‌تواند کهنه شود و هیچ‌کس نفهمد —
     همان شکلی که در این پرونده بارها «تحلیلی که به تصمیم وصل نشد» بود. */
  if (out.what && st && !(out.what in st)) {
    out.why = 'وضعیتِ «' + out.what + '» در گزارشِ زنده نیست';
    return out;
  }
  try {
    var v = ent.still(st);
    out.still = (v === true || v === false) ? v : null;
    if (out.still === null && !out.why) out.why = 'وضعیت خوانده نشد';
    if (out.still === false && ent.withdraw) out.withdraw = String(ent.withdraw(st) || '');
  } catch (e) { out.why = e.message; }
  return out;
}

/**
 * ردیفی که بسته شده ولی شرطش هنوز برقرار است، **باز می‌شود**.
 *
 * فقط همین یک جهت. هیچ ردیفی اینجا از سکوت بسته نمی‌شود (سه استثنا، هر سه
 * با مشاهده و به‌نام: ادعای نسخه در ۲۱.۴، پرسشِ بی‌شرط در ۲۳.۷، حالتِ رفته در ۲۴.۱)، و ردیفی که شما دستی
 * «نادیده گرفته شد» زده‌اید دست نمی‌خورد — تصمیمِ آدم بر مشاهدهٔ کد مقدم
 * است، همان مرزی که `touchExisting_` از قبل نگه می‌دارد.
 */
/** ادعاهای ردشده سرِ نصب: {کلیدِ یافته: نسخه} — فقط Properties (۲۱.۴). */
function codeClaims_() {
  var c = null;
  try { c = JSON.parse(props_().getProperty(PK.CODE_CLAIMS) || 'null'); } catch (e) { c = null; }
  return (c && typeof c === 'object' && !(c instanceof Array)) ? c : {};
}
function codeClaimsSave_(c) {
  try {
    var ks = Object.keys(c || {});
    if (!ks.length) { props_().deleteProperty(PK.CODE_CLAIMS); return; }
    var o = {};
    ks.slice(-40).forEach(function (k) { o[k] = String(c[k]); });   // سقف: ادعا کوچک است، Properties نه بی‌نهایت
    props_().setProperty(PK.CODE_CLAIMS, JSON.stringify(o));
  } catch (e) {}
}

/**
 * ردیفِ صفِ کد که خودِ موتور از یک **حالت** ساخته، و همان حالت دیگر نیست (۲۴.۱) ⇒ علتِ بستن؛ وگرنه ''.
 *
 * قاعدهٔ ۷٫۴۲ — «دیده نشده پس لابد حل شده» غلط است — برای یافته‌هایی است که روی **گذار** ساخته می‌شوند و دیگر تکرار نمی‌شوند.
 * این دو خانواده از حالت‌اند و هر روز از نو سنجیده می‌شوند، ولی هیچ دری برای بسته‌شدن نداشتند؛ ۲۷ دسامبر ۷۳ ردیف از ۲۲۷ ردیفِ
 * صفِ کد همین‌ها بودند، بعضی از ۲۵ اوت:
 * - `chronic-<هگز>`: سطرِ مزمنِ وارسیِ سلامت. شاهد خودِ حافظهٔ روزهاست (`PK.HEALTH_CHRONIC`): سطری که دو روز نیاید از آن می‌افتد.
 *   پس نبودنِ امضا در حافظه **و** `CHRONIC_GONE_DAYS` روز بی‌تکرار یعنی دیگر مزمن نیست. حافظه‌ای که خوانده نشد یا خالی است
 *   یعنی «نمی‌دانم» و هیچ‌چیز بسته نمی‌شود. اگر همان سطر برگردد، `healthChronicFind_` روزِ سوم ردیف را باز می‌کند.
 * - `promptimpact-<نسخه>`: «دستورِ روتین‌ها با این نسخه هماهنگ نیست». شاهد نسخه‌ای است که خودِ پرامپت‌ها اعلام می‌کنند: وقتی هیچ
 *   خانواده‌ای کهنه نیست و خانواده‌های هدف نسخه‌ای برابر یا بالاتر از آن را اعلام کرده‌اند، هماهنگ است. خانواده‌ها در متنِ ردیف
 *   نوشته‌اند (`promptKindsMark_`)؛ ردیفِ پیش از ۲۴.۱ ندارد ⇒ همه. نسخه از عنوان خوانده می‌شود، چون نقطه در شناسه نمی‌مانَد
 *   (`promptimpact-137`).
 */
function codeStateGone_(r, key, st, chr) {
  var m = String(key || '').match(/^chronic-([0-9a-f]{8})$/);
  if (m) {
    if (!chr || !Object.keys(chr).length || chr[m[1]]) return '';
    var last = parseWhen_(r[RC.LAST_SEEN - 1]) || parseWhen_(r[RC.AT - 1]);
    if (!last) return '';
    var d = Math.floor((new Date().getTime() - last) / 86400000);
    return d >= Math.max(3, Number(CFG.CHRONIC_GONE_DAYS) || 14)
      ? 'این سطر ' + faDigitsOut_(String(d)) + ' روز است در وارسیِ سلامت مزمن نشده (آخرین بار ' +
        Utilities.formatDate(new Date(last), CFG.TIMEZONE, 'yyyy-MM-dd') + ')؛ اگر برگردد، ردیف خودش باز می‌شود' : '';
  }
  if (!/^promptimpact-\d+$/.test(String(key || ''))) return '';
  var v = (String(r[RC.TITLE - 1] || '').match(/نسخهٔ\s*(\d+\.\d+)/) || [])[1];
  var pf = st && st.promptFresh, fam = pf && pf.families;
  if (!v || !fam || !pf.stale || pf.stale.length) return '';
  var want = ((String(r[RC.DETAIL - 1] || '').match(/^\[خانواده: ([^\]]+)\]/) || [])[1] || '').split('، ').filter(String), by = [];
  for (var i = 0; i < fam.length; i++) {
    if (want.length && want.indexOf(fam[i].kind) === -1) continue;
    var fv = String(fam[i].forVer || '');
    if (verCmp_(fv, v) < 0) return '';                 // «—» (نسخه اعلام نشده) از هر نسخه‌ای پایین‌تر است
    by.push(fam[i].kind + ' v' + fam[i].n + ' برای ' + fv);
  }
  return by.length >= Math.max(1, want.length) ? 'دستورِ تازه‌تر این نسخه را می‌پوشانَد (' + by.join('، ') + ')' : '';
}

/**
 * پرسشِ «ترتیبِ قسمت‌های مجموعهٔ X» که دیگر برقرار نیست (۲۴.۳) ⇒ علتِ پس‌گرفتن؛ وگرنه ''.
 * این کلید برای هر مجموعه یکی است، پس سنجندهٔ سراسری ندارد (یادداشتِ `selfVerifyMap_`)؛ شاهدش فهرستِ مجموعه‌هایی است که همین
 * حالا هم مشکوک‌اند و هم نوبتشان نزدیک است. کلیدِ کامل از ستونِ اثرِ انگشت می‌آید: شناسهٔ ردیف حرفِ فارسی را می‌اندازد. فهرست
 * نبود (وضعیتِ نسخهٔ پیش، یا وارسی خوانده نشد) یعنی «نمی‌دانم» و هیچ‌چیز بسته نمی‌شود.
 */
function seriesAskGone_(r, st) {
  var fp = String(r[RC.FP - 1] || ''), near = st && st.seriesOrder && st.seriesOrder.nearKeys;
  if (!/^k: series order /.test(fp) || !near || typeof near.length !== 'number') return '';
  for (var i = 0; i < near.length; i++) if (reportFp_({ key: 'series-order-' + near[i] }).trim() === fp.trim()) return '';
  return 'در وارسیِ امروز این مجموعه یا ترتیبش درست است یا نوبتِ ساختش نزدیک نیست؛ اگر هر دو برقرار شد، همین ردیف خودش باز می‌شود';
}

/** حافظهٔ روزهای وارسیِ سلامت با کلیدِ هشت‌هگز؛ خوانده نشد ⇒ null، یعنی «نمی‌دانم». */
function healthChronicMem_() {
  try {
    var m = JSON.parse(props_().getProperty(PK.HEALTH_CHRONIC) || 'null');
    return (m && typeof m === 'object' && !(m instanceof Array)) ? m : null;
  } catch (e) { return null; }
}

function selfVerifySweep_(hub, st) {
  var out = { checked: 0, reopened: 0, confirmed: 0, live: 0, uncovered: 0, broken: [],
              keys: [], ok: true, line: '' };
  var claims = codeClaims_(), claimsDirty = false, chr = healthChronicMem_(), gone = 0;
  var sh;
  try {
    var state = loadReportRows_(hub || getHub_());
    if (!state || !state.sheet || state.sheet.getLastRow() < 2) { out.line = selfVerifyLine_(out); return out; }
    sh = state.sheet;
  } catch (e) { out.error = e.message; out.ok = false; out.line = selfVerifyLine_(out); return out; }

  var n = sh.getLastRow() - 1;
  var vals;
  try { vals = sh.getRange(2, 1, n, REPORT_HEADERS.length).getValues(); }
  catch (e2) { out.error = e2.message; out.ok = false; out.line = selfVerifyLine_(out); return out; }

  for (var i = 0; i < n; i++) {
    var r = vals[i];
    var stt = String(r[RC.STATUS - 1] || '');
    if (stt === RST.SKIPPED) continue;                 // تصمیمِ آدم
    var key = selfRowKey_(String(r[RC.ID - 1] || ''));
    if (!key) continue;
    var v = selfVerifyOne_(key, st);
    var isOpen = (stt === RST.NEW || stt === RST.NEEDS_CODE || stt.indexOf('تکرار') !== -1);
    if (!v.known) {
      /* ۲۴.۱: حالتی که ردیف را ساخته بود دیگر نیست. سقفِ هر دور برای وقت است، نه برای قاعده: هر نوشتن یک رفت‌وبرگشت است. */
      var ask = isOpen && stt !== RST.NEEDS_CODE;        // پرسش از صاحبِ برنامه، نه کارِ کد (۲۴.۳)
      var goneWhy = ask ? seriesAskGone_(r, st)
        : (stt === RST.NEEDS_CODE && gone < Math.max(1, Number(CFG.CODE_GONE_MAX) || 25)) ? codeStateGone_(r, key, st, chr) : '';
      if (goneWhy) {
        try {
          sh.getRange(2 + i, RC.STATUS, 1, 3).setValues([[RST.CLOSED,
            (String(r[RC.DONE - 1] || '') ? String(r[RC.DONE - 1]) + ' | ' : '') + (ask ? 'پرسش پس گرفته شد: ' : 'با مشاهده بسته شد: ') + goneWhy, nowStr_()]]);
          if (ask) out.withdrawn = (out.withdrawn || 0) + 1; else gone++;
        } catch (eG) { out.ok = false; out.error = eG.message; }
        continue;
      }
      if (isOpen) out.uncovered++;
      continue;
    }
    out.checked++;
    if (v.why && v.still === null) {
      if (out.broken.indexOf(key) === -1) out.broken.push(key + ' (' + v.why + ')');
      continue;
    }
    /* ══ درِ سوم: ادعایی که سرِ نصب زود بود، با مشاهده بسته می‌شود (۲۱.۴) ══
       فقط ردیفِ بازِ «کد» که نسخه‌ای **به‌نام** جوابش را داده و سرِ نصب رد شده بود (`CODE_CLAIMS`)، و فقط
       وقتی سنجنده «نیست» می‌گوید — نه «نمی‌دانم». سکوتِ بی‌ادعا هنوز هیچ ردیفی را نمی‌بندد (۷٫۴۲). متن همان
       «کدِ نسخهٔ X خودکار نصب شد» است تا `codeQueue_` همین را جوابِ نسخه بشمارد. */
    if (v.still === false && stt === RST.NEEDS_CODE && claims[key] &&
        String(r[RC.OWNER - 1] || '').indexOf('کد') !== -1) {
      r[RC.STATUS - 1] = RST.INSTALLED;
      r[RC.DONE - 1] = (String(r[RC.DONE - 1] || '') ? String(r[RC.DONE - 1]) + ' | ' : '') +
                       'کدِ نسخهٔ ' + claims[key] + ' خودکار نصب شد — ادعایش سرِ نصب زود بود و حالا با مشاهده تأیید شد (' +
                       v.what + ')';
      r[RC.DONE_AT - 1] = nowStr_();
      try {
        sh.getRange(2 + i, RC.STATUS, 1, 3).setValues([[r[RC.STATUS - 1], r[RC.DONE - 1], r[RC.DONE_AT - 1]]]);
        out.confirmed++;
        if (out.keys.indexOf(key) === -1) out.keys.push(key);
      } catch (eC) { out.ok = false; out.error = eC.message; }
      continue;
    }
    /* ══ پرسشی که شرطش رفت، پس گرفته می‌شود (۲۳.۷) ══ پرسشِ «مدلِ صوتی دگرگون شده — تصمیمِ شما» از ۱۸ اکتبر روی میزِ
       صاحبِ برنامه بود (۵۳ بار دیده شد) و هیچ‌چیز جمعش نمی‌کرد، حتی وقتی هشدارش از مرجعِ غلط درآمد. فقط کلیدی که نقشه
       برایش `withdraw` دارد، و هرگز ردیفِ «کد»: آن همان قاعدهٔ ۷٫۴۲ را دارد، سکوت نمی‌بنددش. (`reportRow_` صاحبِ
       «کاربر» را «موتور» می‌نویسد؛ پس مرز «کد نیست» است، نه نامِ کاربر.) */
    if (v.still === false && v.withdraw && isOpen && String(r[RC.OWNER - 1] || '').indexOf('کد') === -1) {
      r[RC.DONE - 1] = (String(r[RC.DONE - 1] || '') ? String(r[RC.DONE - 1]) + ' | ' : '') +
                       'پرسش پس گرفته شد: ' + v.withdraw + ' (' + v.what + ')';
      try {
        sh.getRange(2 + i, RC.STATUS, 1, 3).setValues([[RST.CLOSED, r[RC.DONE - 1], nowStr_()]]);
        out.withdrawn = (out.withdrawn || 0) + 1;
        if (out.keys.indexOf(key) === -1) out.keys.push(key);
      } catch (eQ) { out.ok = false; out.error = eQ.message; }
      continue;
    }
    if (v.still !== true) continue;
    out.live++;
    if (out.keys.indexOf(key) === -1) out.keys.push(key);
    if (isOpen) continue;                              // باز است؛ کاری لازم نیست
    /* ══ فقط ردیفِ «کد» به صفِ کد برمی‌گردد (۱۴.۶) ══ ۱۳.۷ ردیفِ `tts-pin-drift` را به «کاربر» داد و
       `logSelfFinding_` آن را از صفِ کد بیرون برد — و همین حلقه هر روز ساعتِ ۱۰ دوباره «نیازمند تعویض کد»ش
       کرد، چون شرطش (دگرگونیِ مدل) برقرار بود. شرط هم باید برقرار بماند: جوابش تصمیمِ صاحبِ برنامه است، نه
       نسخه. پس ۲۹ اکتبر همان ردیف «کارِ کدِ امروز» بود، با تلگرامِ «بازگشایی». بازگشایی یعنی «ادعای نصب در
       برابرِ مشاهده می‌بازد» — ادعایی که فقط ردیفِ کد دارد. */
    if (String(r[RC.OWNER - 1] || '').indexOf('کد') === -1) continue;
    /* بسته بود و شرط برقرار است: ادعا در برابرِ مشاهده می‌بازد. */
    r[RC.STATUS - 1] = RST.NEEDS_CODE;
    r[RC.DONE - 1] = (String(r[RC.DONE - 1] || '') ? String(r[RC.DONE - 1]) + ' | ' : '') +
                     'بازگشایی — بسته بود ولی شرطش هنوز برقرار است (' + v.what + ')';
    r[RC.DONE_AT - 1] = nowStr_();
    r[RC.TG - 1] = '';                                 // هشدارِ تازه لازم است
    try {
      sh.getRange(2 + i, 1, 1, REPORT_HEADERS.length).setValues([r]);
      out.reopened++;
      alertCodeRows_(null, 2 + i, [r], sh);
    } catch (eW) { out.ok = false; out.error = eW.message; }
  }
  /* ادعایی که ردیفِ بازی پشتش نمانده (بسته شد، یا هرگز ردیفی نداشت) پاک می‌شود. */
  if (out.confirmed) {
    var openK = {};
    for (var j = 0; j < n; j++) {
      if (String(vals[j][RC.STATUS - 1] || '') === RST.NEEDS_CODE) openK[selfRowKey_(String(vals[j][RC.ID - 1] || ''))] = true;
    }
    Object.keys(claims).forEach(function (k) { if (!openK[k]) { delete claims[k]; claimsDirty = true; } });
  }
  if (claimsDirty) codeClaimsSave_(claims);
  if (out.broken.length) out.ok = false;
  if (gone) out.gone = gone;
  out.line = selfVerifyLine_(out);
  return out;
}

/** کلیدِ یافته از شناسهٔ ردیف — همان قاعدهٔ ۷٫۴۸ («#۵» کلید نیست). */
function selfRowKey_(rid) {
  var at = String(rid || '').lastIndexOf('#');
  if (at === -1) return '';
  var k = String(rid).slice(at + 1);
  return (k && !/^\d+$/.test(k)) ? k : '';
}

/** سطرِ روزانه — **هر روز**، حتی وقتی هیچ ردیفی بازگشایی نشده. */
function selfVerifyLine_(v) {
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  if (!v || v.error) return 'سنجشِ ردیف‌های بسته — انجام نشد' + (v && v.error ? ': ' + v.error : '') + '.';
  var bits = [];
  bits.push('سنجیده: ' + fa(v.checked));
  if (v.reopened) bits.push('**بازگشایی: ' + fa(v.reopened) + '**');
  if (v.confirmed) bits.push('بسته با مشاهده (ادعای نسخه تأیید شد): ' + fa(v.confirmed));
  if (v.gone) bits.push('ردیفِ کد که شرطش دیگر نیست و بسته شد: ' + fa(v.gone));
  if (v.withdrawn) bits.push('پرسشی که دیگر لازم نیست و پس گرفته شد: ' + fa(v.withdrawn));
  if (v.live) bits.push('شرطش هنوز برقرار: ' + fa(v.live));
  if (v.uncovered) bits.push('بی‌سنجنده (باز): ' + fa(v.uncovered));
  var line = 'سنجشِ ردیف‌های بسته — ' + bits.join(' · ');
  if (v.keys && v.keys.length) line += ' — ' + v.keys.slice(0, 5).join('، ');
  if (v.broken && v.broken.length) {
    line += ' — و **سنجندهٔ خراب**: ' + v.broken.slice(0, 3).join('، ') + '.';
  }
  return line + (v.reopened ? ' ادعای «نصب شد» در برابرِ مشاهدهٔ زنده می‌بازد.' : '');
}

/** ردیفی که مسئولش کد است ولی «تازه…» مانده — در هیچ صفی نیست (۲۳.۴). */
function reportCodeStuck_(vals) {
  var s = String(vals[RC.STATUS - 1] || '');
  return String(vals[RC.OWNER - 1] || '') === ROWNER_CODE && (s === RST.NEW || s.indexOf('تکرار') !== -1);
}

function logSelfFinding_(hub, f) {
  try {
    /* ══ مرز، نه فیلتر سرِ هر فراخوان (۸٫۲۱) ══
     * ۱ اکتبر سیاهه دو بار نوشت «ثبت یافتهٔ خودِ موتور ناموفق: Cannot read
     * properties of undefined (reading 'key')». علت یک فراخوانِ **یک‌آرگومانی**
     * بود: شیءِ یافته در جای `hub` نشست و `f` شد `undefined`. هر دو `catch`
     * خاموشش کردند، پس آن یافته — «یک‌هفتمِ واژه‌ها اعراب نمی‌گیرند»، دقیقاً
     * همان ریشه‌ای که ۸٫۰۳/۸٫۰۴ دنبالش بودند — **هرگز ثبت نشد**.
     *
     * جای درستِ این سد همین‌جاست نه سرِ هر فراخوان: مرزی که هر صدازننده
     * خودش باید رعایتش کند، مرزی است که صدازنندهٔ بعدی فراموشش می‌کند
     * (۵٫۹۵، همان درسِ `engineTextProblems_`). و **بی‌صدا هم درستش نمی‌کند**:
     * اصلاحِ خاموش یعنی همین اشتباه ماه‌ها تکرار شود. */
    if (!f && hub && typeof hub === 'object' && (hub.key || hub.title)) {
      try { logLine_('logSelfFinding_ یک‌آرگومانی صدا زده شد («' +
                     String(hub.key || hub.title).slice(0, 40) +
                     '») — یافته نگه داشته شد، ولی فراخوان باید (hub, f) باشد.'); } catch (eS) {}
      f = hub; hub = null;
    }
    hub = hub || getHub_();
    var fp = reportFp_(f);
    var st = loadReportRows_(hub);
    var prev = findPrevRow_(st, f, fp);
    var sh = st.sheet;
    if (prev) {
      var stt = String(prev.vals[RC.STATUS - 1]);
      if (stt === RST.SKIPPED) return;       // شما دستی خاموشش کرده‌اید
      /* ۲۳.۸: خبرِ بی‌دستورِ خودِ موتور (`enrich-timeout`، `triggers-healed`) هم یادداشت است — با هر تکرار «تازه (تکرار)» می‌شد و
         هیچ‌چیز نمی‌بستش. اگر نسخهٔ تازه‌ای برایش دستور آورد، همان ردیف یافته می‌شود. */
      if (reportNoteRow_(prev.vals)) {
        var plain = reportNote_(f);
        if (plain || String(f.instruction || '').trim() || String(f.owner || '').indexOf('کد') !== -1) {
          if (plain) noteTouch_(prev.vals, nowStr_(), f);
          else notePromote_(prev.vals, { reportId: 'x', at: nowStr_(), episode: f.episode || '' }, f, prev.fp);
          sh.getRange(prev.row, 1, 1, REPORT_HEADERS.length).setValues([prev.vals]);
          if (!plain) alertCodeRows_(hub, prev.row, [prev.vals], sh);
          return;
        }
      }
      prev.vals[RC.SEEN - 1] = (Number(prev.vals[RC.SEEN - 1]) || 1) + 1;
      prev.vals[RC.LAST_SEEN - 1] = nowStr_();
      // نشانِ تکرار در همین قسمت. بستنِ دستور در پایانِ قسمت روی همین تکیه
      // می‌کند، نه روی شمارندهٔ «تکرار» که گزارش‌های روزانه هم بالایش می‌برند.
      if (f.episode) {
        prev.vals[RC.DONE - 1] = RECUR_MARK + f.episode;
        prev.vals[RC.DONE_AT - 1] = nowStr_();
      }
      /* `INSTALLED` هم باید باز شود. یافته‌ای که «کد نصب شد» خورده ولی
         دوباره دیده می‌شود، یعنی آن نصب حلش نکرده — و اگر باز نشود، برای
         همیشه در حالتِ «در انتظارِ تأییدِ ناظر» می‌مانَد و هیچ‌وقت به صف
         برنمی‌گردد. با باگِ مُهرِ خودکارِ ۵٫۹۲ این یعنی ۳۰ یافته می‌توانستند
         تا ابد بسته بمانند بی آنکه کسی سراغشان برود. */
      /* ══ …ولی به صفِ خودش (۲۳.۴) ══ تا ۲۳.۳ هر ردیفی این‌جا «تازه (تکرار)» می‌شد، حتی ردیفی که مسئولش کد است. آن وضعیت
         هیچ خواننده‌ای ندارد: صفِ کد فقط «نیازمند تعویض کد» را می‌شمارد، تزریقِ دستور ردیفِ کد را کنار می‌گذارد، و
         `markCodeRowsInstalled_` هم فقط با شناسه می‌بندد. `monitor-check-skipped` و دو ایرادِ مزمن از ۲۶ اکتبر ۳۰ تا ۴۱ بار
         دیده شدند و در هیچ صفی نبودند — ولی هر روز در «N یافته بیش از یک بار تکرار شده» شمرده می‌شدند. همان قاعده‌ای که
         `touchExisting_` (گزارشِ ناظر) از اول داشت؛ این درِ دوم جا مانده بود. ردیفی که از پیش آن‌جا مانده هم با دیدنِ دوباره برمی‌گردد. */
      if (reportCodeStuck_(prev.vals) || stt === RST.APPLIED || stt === RST.CLOSED || stt === RST.INSTALLED) {
        prev.vals[RC.STATUS - 1] = String(prev.vals[RC.OWNER - 1]) === ROWNER_CODE ? RST.NEEDS_CODE : RST.NEW + ' (تکرار)';
      }
      /* ══ صاحبِ یافته عوض شد (۱۳.۷) ══ `tts-pin-drift` با صاحبِ «کد» ثبت شده بود و پرسشی برای صاحبِ برنامه بود؛ حالا که
         صاحبش «کاربر» است، ردیفِ قدیمی نباید در صفِ کد بماند — وگرنه همان ردیف تا ابد «نیازمند تعویض کد» می‌خورد و هیچ
         نسخه‌ای نمی‌تواند ببندَدش. فقط یک جهت: از صفِ کد بیرون، هرگز به آن (ورود به صفِ کد کارِ `reportRow_` است). */
      try {
        if (f.owner && String(prev.vals[RC.STATUS - 1]) === RST.NEEDS_CODE && !/کد/.test(String(f.owner))) {
          var fresh = reportRow_({ reportId: 'x', at: nowStr_(), episode: f.episode || '' }, f, 0, fp);
          if (String(fresh[RC.STATUS - 1]) !== RST.NEEDS_CODE) {
            prev.vals[RC.OWNER - 1] = fresh[RC.OWNER - 1];
            prev.vals[RC.STATUS - 1] = fresh[RC.STATUS - 1];
            prev.vals[RC.INSTR - 1] = fresh[RC.INSTR - 1];
            prev.vals[RC.TITLE - 1] = fresh[RC.TITLE - 1];
            prev.vals[RC.DETAIL - 1] = fresh[RC.DETAIL - 1];
            prev.vals[RC.DONE - 1] = fresh[RC.DONE - 1] || ('از صفِ کد بیرون رفت: صاحبش «' + String(f.owner) + '» است');
            prev.vals[RC.DONE_AT - 1] = fresh[RC.DONE_AT - 1] || nowStr_();
          }
        }
      } catch (eOw) {}
      /* ══ متنِ ردیف هم با ایراد جلو می‌رود (۲۳.۳) ══ تکرار فقط شمارنده را بالا می‌برد، پس «سنجهٔ محتوا» چهار ماه همان
         توصیهٔ قسمتِ ۲۴ را («در نقلِ اعداد … اندرو تیت») به نویسندهٔ قسمتِ ۱۲۲ می‌داد. یافته‌ای که متنش مالِ همان قسمت
         است `refresh` می‌دهد. ردیفِ صفِ کد دست نمی‌خورد: نسخه‌ای دارد از روی همان متن ساخته می‌شود. */
      if (f.refresh === true && String(prev.vals[RC.OWNER - 1]) !== ROWNER_CODE) {
        prev.vals[RC.PRI - 1] = String(f.priority || prev.vals[RC.PRI - 1]);
        prev.vals[RC.TITLE - 1] = String(f.title || '').slice(0, 300);
        prev.vals[RC.DETAIL - 1] = String(f.detail || '').slice(0, 2000);
        prev.vals[RC.INSTR - 1] = String(f.instruction || '').slice(0, 1500);
      }
      sh.getRange(prev.row, 1, 1, REPORT_HEADERS.length).setValues([prev.vals]);
      return;
    }
    var row = reportRow_({ reportId: 'ENG-' + Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyyMMdd-HHmm'),
                           at: nowStr_(), episode: f.episode || '' }, f, 0, fp);
    // دو یافتهٔ موتور در یک دقیقه شناسهٔ یکسان می‌گرفتند («…#1»)؛ کلیدِ یافته
    // را در شناسه می‌آوریم تا در تب قابل ارجاع باشد.
    // کلیدهای بلند (مثلاً «sp-series-unreadable:<نام دوره>») پس از پاک‌سازی و
    // بریدن در ۲۴ نویسه به هم می‌رسیدند و دو یافتهٔ متفاوت شناسهٔ یکسان می‌گرفتند.
    var idKey = String(f.key || '').replace(/[^A-Za-z0-9-]/g, '');
    if (idKey.length > 24) idKey = idKey.slice(0, 18) + '-' + fpHash_(fp).slice(0, 5);
    row[RC.ID - 1] = String(row[RC.ID - 1]).replace(/#\d+$/, '#' + (idKey || fpHash_(fp)));
    var start = sh.getLastRow() + 1;
    var need = start - sh.getMaxRows();
    if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
    sh.getRange(start, 1, 1, REPORT_HEADERS.length).setValues([row]);
    alertCodeRows_(hub, start, [row]);
  } catch (e) { logLine_('ثبت یافتهٔ خودِ موتور ناموفق: ' + e.message); }
}

/**
 * نسخهٔ هدفِ یک ردیفِ «نیازمند تعویض کد».
 * شناسه به شکلِ «CODE-5.10» است و عنوان به شکلِ «… (5.8 ← 5.10)»؛ در هر دو
 * حالت، بزرگ‌ترین عددِ نسخه‌مانند همان نسخه‌ای است که ردیف انتظارش را می‌کشد.
 * اگر چیزی پیدا نشد '' برمی‌گردد (یعنی نمی‌شود دربارهٔ کهنه‌بودنش قضاوت کرد).
 */
function codeRowTargetVer_(vals) {
  // ارقامِ فارسی اول لاتین می‌شوند. عنوانِ این ردیف‌ها را آدم (یا ناظرِ Cowork)
  // فارسی می‌نویسد — «نسخهٔ ۴٫۳ آماده است» — و \d در جاوااسکریپت فقط 0-9 است.
  // بی این تبدیل، شمارهٔ نسخه اصلاً پیدا نمی‌شد، ردیف هرگز بسته نمی‌شد و هر روز
  // یک «نیازمند تعویض کد»ِ دروغین می‌ساخت — دقیقاً همان چیزی که ۵٫۱۳ قرار بود
  // از بین ببرد. faDigits_ ممیزِ «٫» را هم به «.» برمی‌گرداند.
  var txt = faDigits_(String(vals[RC.ID - 1] || '') + ' ' +
                      String(vals[RC.TITLE - 1] || ''));
  var m = txt.match(/\d+\.\d+(\.\d+)?/g);
  if (!m || !m.length) return '';
  var best = m[0];
  for (var i = 1; i < m.length; i++) if (verCmp_(m[i], best) > 0) best = m[i];
  return best;
}

/**
 * آیا این ردیفِ «نیازمند تعویض کد» را نسخهٔ در حالِ اجرا از قبل پوشش داده؟
 * هر نسخهٔ کامل همهٔ اصلاح‌های اعلام‌شده تا آن لحظه را در خود دارد، پس ردیفی
 * که نسخهٔ هدفش از نسخهٔ در حالِ اجرا بالاتر نیست، دیگر کاری برای انجام ندارد.
 *
 * بی این وارسی، ردیف‌هایی که پیش از سازوکارِ نصبِ خودکار ساخته شده‌اند (یا هر
 * وقت کد دستی چسبانده شود و afterCodeSwap اجرا نشود) تا ابد «در انتظار» می‌مانند
 * و هر روز یک ایرادِ دروغین می‌سازند.
 */
function codeRowSatisfied_(vals) {
  var want = codeRowTargetVer_(vals);
  if (!want) return false;
  return verCmp_(want, CFG.CODE_VERSION) <= 0;
}

/**
 * ══ صفی که فقط با دستِ صاحبِ برنامه خالی می‌شد (۶٫۸۶) ══
 *
 * دو عددِ ۲ سپتامبر: «۶۵ دستورِ بازِ بازبینی» و «۶۸ یافته بیش از یک بار
 * تکرار شده». و در همان ایمیل، ناظر از صاحبِ برنامه خواست سه ردیفِ ۱۰ اوت
 * را دستی «نادیده گرفته شد» بزند — «تنها راهی که برای همیشه خاموششان
 * می‌کند». خواستهٔ صریحِ او دقیقاً خلافِ این است: «این ایمیل‌ها باید صرفاً
 * جهتِ اطلاعِ من باشد؛ ناظر خودش باید همه‌چیز را ببیند و خودکار اصلاح کند.»
 *
 * علتِ ساختاریِ صف: ردیفِ بی‌کد فقط وقتی بسته می‌شود که در پرامپتِ یک قسمت
 * **تزریق** شود و آن قسمت منتشر گردد. تزریق سقف دارد (`MAX_OPEN_INSTRUCTIONS`
 * = ۱۲). پس ردیفِ سیزدهم به بعد هرگز نوبت نمی‌گیرد، هرگز بسته نمی‌شود، و
 * صف فقط بالا می‌رود. تنها درِ خروجِ دیگر، دستِ آدم بود.
 *
 * درِ خودکار: ردیفی که `REPORT_STALE_DAYS` روز است **دوباره دیده نشده**،
 * بسته می‌شود. این دربارهٔ نشانه است، نه دربارهٔ نسخه — و همان تفاوتی است که
 * ۵٫۹۳ را لازم کرد: آنجا ردیف‌ها با *نصبِ یک نسخه* بسته می‌شدند («نسخه هر
 * چیزی را حل کرده») که ادعایی بی‌پشتوانه بود؛ اینجا شهادت این است که نشانه
 * سه هفته در هیچ قسمتی دیده نشده.
 *
 * و مثلِ هر بستنِ دیگری در این تب، بازگشت‌پذیر است: `reportRow_` ردیفِ
 * «بسته شد» را با دیدنِ دوبارهٔ همان اثرِ انگشت باز می‌کند. پس بدترین حالت
 * این است که فردا برگردد — نه اینکه چیزی گم شود.
 */
function reportStale_(hub, days) {
  var out = { closed: 0, kept: 0, requeued: 0, notes: 0 };
  var lim = Math.max(7, Number(days || CFG.REPORT_STALE_DAYS) || 21);
  try {
    var st = loadReportRows_(hub || getHub_());
    var sh = st.sheet;
    var cut = new Date().getTime() - lim * 86400000;
    for (var i = 0; i < st.rows.length; i++) {
      var r = st.rows[i], v = r.vals, s = String(v[RC.STATUS - 1]);
      /* فقط ردیفِ بازِ بی‌کد. ردیفِ «نیازمند تعویض کد» صفِ ساختِ نسخهٔ بعد
         است و بستنش با گذرِ زمان، عیناً همان اشتباهِ ۵٫۹۳ می‌شود. */
      /* ══ دو در که بسته بود (۸.۸۷) ══
         ۱۳ اکتبر صفِ «باز» ۴۳ ردیف داشت و ده‌ها تای آن از ۱۰ تا ۲۴ اوت بودند — «نسخهٔ تازهٔ کد آماده
         است (5.0 ← 5.1)»، «دستورِ روتین‌ها با نسخهٔ 5.35 هماهنگ نیست» — یعنی دو ماه بی هیچ تکرار.
         این در آن‌ها را نمی‌دید چون (۱) مالکشان «کوورک (تغییر کد)» بود و هر ردیفِ آن مالک کنار
         گذاشته می‌شد، و (۲) وضعیتِ «کد نصب شد — در انتظارِ تأییدِ ناظر» اصلاً در فهرست نبود.
         مرزِ درست وضعیت است، نه مالک: فقط «نیازمند تعویض کد» صفِ ساختِ نسخه است و با زمان بسته
         نمی‌شود (۵٫۹۳). ردیفِ «نصب شد» که ۲۱ روز نشانه‌اش برنگشته، همان تأییدی است که منتظرش بود. */
      var stOpen = (s === RST.NEW || s.indexOf('تکرار') !== -1 || s === RST.INSTALLED);
      if (!stOpen) continue;
      /* ۲۳.۸: ردیفِ بی‌دستور این‌جا کنار گذاشته می‌شد، پس یادداشتی که یک بار با تکرار «تازه (تکرار)» شده بود هرگز بسته نمی‌شد
         (۴۰ ردیف) و هرس هم جایش را پس نمی‌گرفت. یادداشت همین امشب بسته می‌شود؛ «جدی»ِ بی‌دستور همان مهلتِ بقیه را دارد. */
      if (reportNoteRow_(v)) {
        try { sh.getRange(r.row, RC.STATUS, 1, 3).setValues([[RST.CLOSED, NOTE_DONE_, nowStr_()]]); out.notes++; } catch (eN) {}
        continue;
      }
      /* شیت تاریخ را **شیءِ Date** پس می‌دهد، نه متن (۸.۷۲). تا ۸.۷۱ این‌جا
         `new Date(String(d).replace(' ', 'T'))` بود؛ رشتهٔ «Mon Aug 10 2026 …» با T
         خراب و NaN می‌شد، و `!t` هر ردیف را «تازه» نگه می‌داشت — یعنی این در هرگز
         هیچ ردیفی را نبست و ردیف‌های ۱۰ اوت دو ماه بعد هنوز باز بودند. */
      var t = parseWhen_(v[RC.LAST_SEEN - 1] || v[RC.AT - 1] || '');
      if (isNaN(t) || t > cut) {
        /* ۲۳.۴: ردیفِ کدی که پیش از این نسخه در «تازه (تکرار)» گم شده بود، همین امشب به صفِ خودش برمی‌گردد. */
        if (reportCodeStuck_(v)) {
          try { sh.getRange(r.row, RC.STATUS).setValue(RST.NEEDS_CODE); out.requeued++; } catch (eQ) {}
        }
        out.kept++; continue;
      }
      try {
        sh.getRange(r.row, RC.STATUS).setValue(RST.CLOSED);
        sh.getRange(r.row, RC.DONE).setValue(s === RST.INSTALLED
          ? 'تأیید — کد نصب شد و نشانه ' + lim + ' روز برنگشت؛ با تکرارِ دوباره خودش باز می‌شود'
          : 'کهنه — ' + lim + ' روز دیده نشد؛ با تکرارِ دوباره خودش باز می‌شود');
        sh.getRange(r.row, RC.DONE_AT).setValue(nowStr_());
        out.closed++;
      } catch (eW) {}
    }
    if (out.closed) {
      logLine_('گزارش‌ها: ' + out.closed + ' ردیفِ کهنه (بیش از ' + lim +
               ' روز دیده‌نشده) بسته شد؛ تکرار دوباره بازشان می‌کند.');
    }
    if (out.notes) logLine_('گزارش‌ها: ' + out.notes + ' یادداشتِ بی‌دستور که با تکرار باز مانده بود، بسته شد.');
    if (out.requeued) logLine_('گزارش‌ها: ' + out.requeued + ' ردیفِ کد که در «تازه (تکرار)» مانده بود به صفِ کد برگشت.');
  } catch (e) { logLine_('هرسِ ردیف‌های کهنه نشد: ' + e.message); }
  return out;
}

/** خلاصهٔ تب گزارش‌ها برای فایل وضعیت و برای ناظر روزانه. */
function reportSummary_(hub) {
  var out = { total: 0, open: 0, info: 0, applied: 0, installed: 0, needsCode: 0, repeated: 0,
              openWriter: 0, openOther: 0, repeatedOther: 0, injectable: 0, waiting: 0,
              openItems: [], codeItems: [], lastReportAt: '' };
  try {
    var st = loadReportRows_(hub);
    out.total = st.rows.length;
    for (var i = 0; i < st.rows.length; i++) {
      var v = st.rows[i].vals, s = String(v[RC.STATUS - 1]);
      var at = String(v[RC.AT - 1]);
      if (at > out.lastReportAt) out.lastReportAt = at;
      /* «تکرارشده» فقط ردیفِ هنوز‌باز (۸.۸۷). تا امروز هر ردیفی که روزی دو بار دیده شده بود — حتی
         بسته‌شده و اعمال‌شده — شمرده می‌شد؛ عددی که فقط بالا می‌رفت (۱۲۴، ۱۲۵…) و هرگز با رفعِ چیزی
         پایین نمی‌آمد: هشداری که هیچ کاری خاموشش نمی‌کند، همان است که یاد می‌گیرند نخوانندش. */
      var rep2 = (Number(v[RC.SEEN - 1]) || 1) > 1;
      // ردیفِ بی‌دستور صرفاً ثبتِ تاریخی است (سرجمعِ گزارش، یادداشت). بسته
      // ثبت می‌شود تا هرس بتواند جا باز کند، ولی در شمارش «اعمال شد» نمی‌آید.
      if (s === RST.APPLIED || s === RST.CLOSED) {
        if (!String(v[RC.INSTR - 1] || '').trim()) out.info++; else out.applied++;
        continue;
      }
      if (s === RST.NEEDS_CODE) {
        // نسخهٔ در حالِ اجرا از این ردیف جلوتر (یا برابر) است؟ پس کارش انجام
        // شده — چه با نصبِ خودکار، چه با چسباندنِ دستی.
        if (codeRowSatisfied_(v)) { out.applied++; continue; }
        out.needsCode++;
        /* ۱۳.۷: ردیفِ صفِ کد در شمارِ «تکرارشده» نیست. یافته‌ای که خودِ موتور ثبت می‌کند **هر روز** دوباره دیده می‌شود
           (`logSelfFinding_` شمارنده را بالا می‌برد) تا وقتی نسخه‌ای ببندَدش — پس هر ردیفِ این صف، دیر یا زود «تکرارشده»
           بود و عدد (۱۱۰) فقط با بزرگ شدنِ صف بالا می‌رفت. همین ایرادِ مزمنِ `chronic-7df6bcbc` را یازده بار ساخت: هشداری
           که هیچ کارِ ناظر خاموشش نمی‌کرد، چون حلقه‌اش «گزارش ← دستور» نبود، «یافته ← نسخه» بود. صفِ کد سنجهٔ خودش را دارد
           (`codeQueue_`، `code-queue-stuck`) و این عدد فقط دستورهای باز را می‌شمارد — همان جایی که تکرار یعنی دستورِ قبلی
           جواب نداده. */
        out.repeatedCode = (out.repeatedCode || 0) + (rep2 ? 1 : 0);
        out.codeItems.push({ id: String(v[RC.ID - 1]), title: String(v[RC.TITLE - 1]),
                             at: at, telegram: String(v[RC.TG - 1]) });
        continue;
      }
      if (s === RST.SKIPPED) continue;
      /* ۲۳.۴: «کد نصب شد — در انتظارِ تأییدِ ناظر» جوابش را گرفته؛ نه دستورِ باز است (هرگز تزریق نمی‌شود) نه نشانهٔ
         «اقدامِ قبلی جواب نداده». اگر نشانه برگردد، خودش باز می‌شود و همان‌وقت شمرده می‌شود. */
      if (s === RST.INSTALLED) { out.installed++; continue; }
      if (reportCodeStuck_(v)) {                       // صفِ کد، حتی پیش از آنکه کارِ شبانه برش گرداند
        out.needsCode++;
        out.repeatedCode = (out.repeatedCode || 0) + (rep2 ? 1 : 0);
        out.codeItems.push({ id: String(v[RC.ID - 1]), title: String(v[RC.TITLE - 1]),
                             at: at, telegram: String(v[RC.TG - 1]) });
        continue;
      }
      // موردی که «دستور برای مدل» ندارد صرفاً اطلاعاتی است؛ کاری برای انجام
      // ندارد، پس نباید در شمارِ «در انتظار اقدام» بیاید.
      if (!String(v[RC.INSTR - 1] || '').trim()) { out.info++; continue; }
      /* ۲۳.۵: «باز» دو جور است. دستورِ نویسنده تزریق می‌شود و تکرارش یعنی «اقدامِ قبلی جواب نداد». یافتهٔ دیگر (تریگر،
         موسیقی، یوتیوب، تصمیمِ شما) هرگز به کسی «اعمال» نمی‌شود؛ تکرارش فقط یعنی هنوز هست، و شمردنش در آن حلقه همان
         هشداری بود که هیچ کاری خاموشش نمی‌کرد. */
      var forW = orderForWriter_(v);
      out.open++;
      if (forW) out.openWriter++; else out.openOther++;
      if (rep2) { if (forW) out.repeated++; else out.repeatedOther++; }
      out.openItems.push({ id: String(v[RC.ID - 1]), pri: String(v[RC.PRI - 1]),
                           cat: String(v[RC.CAT - 1]), title: String(v[RC.TITLE - 1]),
                           seen: Number(v[RC.SEEN - 1]) || 1, to: forW ? 'نویسنده' : '' });
    }
    /* ══ چند تای این صف واقعاً به قسمتِ بعد می‌رسد ══
       سطرِ سلامت می‌گفت «۶۵ دستورِ باز … که در قسمتِ بعدی اعمال می‌شود» و
       این ساده غلط بود: سقفِ تزریق ۱۲ است. جمله‌ای که کارِ نکرده را
       انجام‌شده نشان دهد، بدتر از نبودنش است — همان قاعدهٔ «دستورهایی که
       از حقیقتشان جا مانده‌اند». */
    out.injectable = Math.min(out.openWriter, Number(CFG.MAX_OPEN_INSTRUCTIONS) || 12);
    out.waiting = Math.max(0, out.openWriter - out.injectable);
  } catch (e) {}
  return out;
}

/** اجرای دستی از منو. */
function runIngestReports() {
  var hub = getHub_();
  var r = ingestReports_(hub);
  var c = checkCodeUpdate_(hub);
  var s = reportSummary_(hub);
  var m = 'گزارش‌های خوانده‌شده: ' + r.files + '\n' +
          'مورد تازه: ' + r.added + ' · تکرار: ' + r.repeated + ' · بازگشایی: ' + r.reopened + '\n\n' +
          'باز برای نویسندهٔ قسمت‌ها: ' + s.openWriter + '\n' +
          'بازِ دیگر (کارِ متن نیست): ' + s.openOther + '\n' +
          'نیازمند تعویض کد: ' + s.needsCode + '\n' +
          'اعمال‌شده تا امروز: ' + s.applied +
          (c ? '\n\n⚠️ نسخهٔ تازهٔ کد آماده است: ' + c.from + ' ← ' + c.to : '');
  var ui = ui_(); if (ui) ui.alert('گزارش‌های نظارت', m, ui.ButtonSet.OK); else console.log(m);
  return { ingest: r, code: c, summary: s };
}
