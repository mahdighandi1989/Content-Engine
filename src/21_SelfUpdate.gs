/**
 * 21_SelfUpdate.gs — نصبِ خودکارِ کدِ تازه با Google Apps Script API
 *
 * ══ مسئله‌ای که این بخش حل می‌کند ══
 *
 * تا امروز چرخهٔ «کد باید عوض شود» دستی و آشفته بود: ناظرِ Cowork در تبِ
 * گزارش‌ها می‌نوشت «نیازمند تعویض کد»، جایی یک _CODE-LATEST.json می‌گذاشت که
 * فقط می‌گفت «نسخهٔ تازه ساخته شد» — بی اینکه بگوید خودِ کد کجاست — و کاربر
 * باید در سشن‌های ساعت‌به‌ساعت دنبالِ فایل می‌گشت، دستی کپی می‌کرد، و هیچ‌کس
 * هم جلوی ردیفِ گزارش «انجام شد» نمی‌زد. یک بار هم بسته‌ای با برچسبِ ۵٫۹
 * ساخته شد که داخلش ۵٫۸ بود — چون برچسب و محتوا دو جای جدا نوشته می‌شدند.
 *
 * ══ چرخهٔ تازه ══
 *
 *   ۱) ناظرِ Cowork کدِ کامل را می‌سازد و دو چیز در OUTPUT می‌گذارد:
 *      خودِ فایلِ کامل («_CODE-v<نسخه>.gs») و بیانیهٔ «_CODE-LATEST.json» با
 *      نسخه، خلاصه، نامِ فایل، اثرانگشتِ SHA-256 و شناسهٔ ردیف‌های گزارشی
 *      که این کد جوابشان است.
 *   ۲) موتور هر شب (پیش از پشتیبان‌گیری) selfUpdateStep را اجرا می‌کند:
 *      بسته را برمی‌دارد، سخت‌گیرانه وارسی می‌کند — از جمله اینکه نسخهٔ
 *      نوشته‌شده «داخلِ خودِ فایل» با نسخهٔ اعلامی یکی باشد (همان دامِ
 *      ۵٫۹/۵٫۸) — از کدِ فعلی نسخهٔ پشتیبان می‌گیرد، و با Apps Script API
 *      کدِ پروژه را جایگزین می‌کند. فایلِ خراب اصلاً نصب نمی‌شود: خودِ
 *      گوگل هنگامِ ذخیره کد را کامپایل می‌کند و خطای ساختاری را رد می‌دهد.
 *   ۳) بلافاصله یک تریگرِ یک‌بارمصرف afterCodeSwap را صدا می‌زند که دیگر با
 *      «کدِ تازه» اجرا می‌شود: زمان‌بندی‌ها را وارسی می‌کند، جلوی ردیف‌های
 *      گزارش «کد نصب شد» می‌زند، بیانیه را با ساعتِ نصب کامل می‌کند و در
 *      تلگرام و ایمیل با لینکِ دقیقِ نسخهٔ ذخیره‌شده خبر می‌دهد.
 *   ۴) ناظرِ فردا می‌بیند نسخهٔ در حالِ اجرا همان است، ردیف را «تأیید» و
 *      بسته می‌کند. هیچ‌جای این چرخه دستِ کاربر لازم نیست.
 *
 * هر نسخه — قبلی و تازه — در پوشهٔ «کدها» داخلِ OUTPUT می‌ماند و هر شب
 * همراهِ شیت‌ها پشتیبان گرفته و در پیامِ پشتیبان لینک می‌شود.
 *
 * ══ اگر دسترسیِ API نبود ══
 *
 * این قابلیت سه پیش‌نیازِ یک‌بارهٔ *جدا از هم* دارد و هر سه باید برقرار باشند:
 *
 *   ۱) سوییچِ «Google Apps Script API» در تنظیماتِ کاربریِ حساب:
 *      https://script.google.com/home/usersettings
 *      این تنظیمِ «کاربر» است، نه «پروژه» — در appsscript.json دیده نمی‌شود و
 *      از داخلِ ویرایشگر هم پیدا نیست. خاموش بودنش دقیقاً HTTP 403 می‌دهد.
 *   ۲) اسکوپِ script.projects در appsscript.json — و تأییدِ دوبارهٔ اجازه‌ها،
 *      چون افزودنِ اسکوپ به‌تنهایی توکنِ قبلی را عوض نمی‌کند.
 *   ۳) فعال‌بودنِ سرویسِ script.googleapis.com در پروژهٔ ابریِ (GCP) متصل به
 *      اسکریپت. این سومی جای کاملاً دیگری است و در تجربهٔ واقعی همان بود که
 *      همه را گمراه کرد: دوتای اول درست بودند و باز ۴۰۳ می‌آمد.
 *
 * هیچ‌کدام جای دیگری را جبران نمی‌کند. پیشتر این کامنت فرض کرده بود مورد ۱
 * «روشن شده» و پیامِ خطا فقط مورد ۲ را می‌گفت — نتیجه‌اش این بود که کاربر
 * appsscript.json را درست می‌کرد، باز ۴۰۳ می‌گرفت و دلیلش را نمی‌فهمید.
 * اگر هر کدام نباشد موتور خراب نمی‌شود: پیامِ روشن می‌دهد (همراهِ متنِ خودِ
 * گوگل، که معمولاً مستقیم می‌گوید کدام‌یک است) و روالِ اعلامِ دستی برقرار می‌ماند.
 */

var SELFUP_ANCHORS = ['function produceEpisode', 'function renderAudioStep_',
                      'function runBackupStep', 'function selfUpdateStep',
                      'function afterCodeSwap', 'function syncCatalog'];

/**
 * آدرسِ محتوای هر اسکریپت. اینجا (بخشِ ۲۱) تعریف می‌شود نه در ۲۲، چون بخشِ
 * پایین‌تر نباید به بالاتر وابسته باشد: در فایلِ سرِهم‌شده hoisting نجاتش
 * می‌دهد، ولی هر بارگذارِ جزئی (آزمون‌ها) با ReferenceError می‌شکند.
 */
function scriptContentUrlFor_(scriptId) {
  return 'https://script.googleapis.com/v1/projects/' +
         encodeURIComponent(scriptId) + '/content';
}

function scriptContentUrl_() {
  return scriptContentUrlFor_(ScriptApp.getScriptId());
}

/** فراخوانِ Apps Script API با هویتِ خودِ کاربر. */
function scriptApiFetch_(method, payloadOpt) {
  var opt = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
  };
  if (payloadOpt !== undefined) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(payloadOpt);
  }
  var res = UrlFetchApp.fetch(scriptContentUrl_(), opt);
  var out = { code: res.getResponseCode(), text: res.getContentText(), json: null };
  try { out.json = JSON.parse(out.text); } catch (e) {}
  return out;
}

function sha256Hex_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
                                      String(text), Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = (bytes[i] + 256) % 256;
    hex += (b < 16 ? '0' : '') + b.toString(16);
  }
  return hex;
}

/** بیانیهٔ کد (جلوترین نسخه، همان قاعدهٔ checkCodeUpdate_). */
/** آدرسِ raw یک فایل در ریپوی گیت‌هاب، با ضدِ حافظهٔ پنهانِ CDN. */
function githubRawUrl_(file) {
  return 'https://raw.githubusercontent.com/' + CFG.GITHUB_OWNER + '/' + CFG.GITHUB_REPO +
         '/' + CFG.GITHUB_BRANCH + '/' + file + '?t=' + (new Date().getTime());
}

/**
 * بیانیه مستقیم از raw گیت‌هاب.
 * ۱۳.۲: یک تلاشِ دوباره پس از دو ثانیه. ۲۵ اکتبر دکمهٔ «نصبِ کدِ تازه (همین حالا)» دو بار پیاپی «no-manifest» گرفت
 * در حالی که manifest در همان ساعت معتبر بود (۱۲.۵ تا ۱۲.۷ همه `version` داشتند) و نصبِ ساعتیِ ۰۱:۲۶ همان را خواند —
 * یعنی خطای گذرای شبکه، و صاحبِ برنامه برای یک خطای گذرا تا نصبِ ساعتی صبر کرد.
 */
function readCodeManifestGithub_() {
  for (var a = 0; a < 2; a++) {
    if (a) { try { Utilities.sleep(2000); } catch (eS) {} }
    try {
      var res = UrlFetchApp.fetch(githubRawUrl_(CFG.GITHUB_MANIFEST),
                  { muteHttpExceptions: true, followRedirects: true });
      if (res.getResponseCode() !== 200) continue;
      var info = JSON.parse(res.getContentText());
      if (!info || !info.version) continue;
      return { info: info, file: null };   // روی گیت‌هاب فایلِ قابلِ‌بازنویسی نداریم
    } catch (e) {}
  }
  return null;
}

function readCodeManifest_() {
  if (CFG.CODE_SOURCE === 'github') return readCodeManifestGithub_();
  var info = null, file = null;
  try {
    var it = outFolder_().getFilesByName(CFG.CODE_FILE), seen = 0;
    while (it.hasNext() && seen++ < 10) {
      var f = it.next(), cand = null;
      try { cand = JSON.parse(f.getBlob().getDataAsString()); } catch (e) { continue; }
      if (!cand || !cand.version) continue;
      if (!info || verCmp_(String(cand.version), String(info.version)) > 0) {
        info = cand; file = f;
      }
    }
  } catch (e) {}
  return info ? { info: info, file: file } : null;
}

/** خودِ بستهٔ کد: با شناسه اگر داده شده، وگرنه با نام در OUTPUT. */
function findCodePkg_(info) {
  if (CFG.CODE_SOURCE === 'github') {
    try {
      var gf = String(info.codeFile || CFG.GITHUB_CODE_FILE);
      var gres = UrlFetchApp.fetch(githubRawUrl_(gf),
                   { muteHttpExceptions: true, followRedirects: true });
      if (gres.getResponseCode() !== 200) return null;
      return { file: null, text: gres.getContentText() };
    } catch (eg) { return null; }
  }
  try {
    if (info.fileId) {
      var f0 = DriveApp.getFileById(String(info.fileId));
      return { file: f0, text: f0.getBlob().getDataAsString() };
    }
  } catch (e0) {}
  try {
    if (info.fileName) {
      var it = outFolder_().getFilesByName(String(info.fileName));
      if (it.hasNext()) {
        var f1 = it.next();
        return { file: f1, text: f1.getBlob().getDataAsString() };
      }
    }
  } catch (e1) {}
  return null;
}

/**
 * وارسیِ سخت‌گیرانهٔ بسته. فهرستِ ایرادها را برمی‌گرداند؛ خالی یعنی سالم.
 * مهم‌ترینش «نسخهٔ داخلِ فایل»: همان چیزی که یک بار ۵٫۸ ماند و برچسب ۵٫۹ خورد.
 */
/**
 * آیا این متن اصلاً «کدِ موتور» است؟ — یک تعریف، نه دو تا.
 *
 * ══ چرا این تابع هست ══
 * پوشهٔ «کدها» دو خانوادهٔ فایل دارد: پشتیبانِ خودِ موتور («موتور — …») و
 * پشتیبانِ تحلیلگرهای منبع («منبع — …»). هر دو در نامشان «پیش از» دارند.
 * `engRollbackAuto_` این را می‌دانست و فیلتر می‌کرد؛ دکمهٔ دستیِ
 * `installCodeRollback` — که خودِ آن تابع «قرینه»‌اش می‌نامد — نمی‌دانست و
 * تازه‌ترین فایلِ «پیش از»دار را برمی‌داشت. هر شب که یک تحلیلگر نصب می‌شود،
 * تازه‌ترینْ مالِ تحلیلگر است: فشردنِ آن دکمه یک تحلیلگرِ ۵۰ کیلوبایتی را
 * به‌جای موتور در پروژه می‌نشاند. کامپایلرِ گوگل هم قبولش می‌کند (جاوااسکریپتِ
 * سالمی است) و بعدش نه منویی مانده نه تولیدی.
 *
 * فیلترِ نام لازم است ولی کافی نیست: نام را آدم هم می‌تواند عوض کند. پس
 * دروازهٔ اصلی این‌جاست و درست پیش از نوشتن در پروژه اجرا می‌شود — همان
 * حرفی که CLAUDE.md می‌زند: مرزی که فقط با اصلاحِ ورودی نگه داشته شود،
 * نگه داشته نشده.
 */
function engineTextProblems_(text) {
  var t = String(text || ''), errs = [];
  if (t.length < 100000) {
    errs.push('متن برای کدِ موتور خیلی کوچک است (' + t.length + ' نویسه)');
  }
  /* سقف از CFG (۸.۳۶): تا ۸.۳۵ عددِ ثابتِ ۳٬۰۰۰٬۰۰۰ بود و engine.gs به
     ۲٬۹۹۹٬۹۷۵ رسیده بود — نسخهٔ بعد نصب نمی‌شد و شکلِ پشتیبانش همین حالا رد
     می‌شد. `tools/build.js` در ۹۰٪ آن می‌ایستد. */
  var cap = Number(CFG.ENGINE_MAX_CHARS) || 6000000;
  if (t.length > cap) errs.push('متن به‌طرزِ نامعقولی بزرگ است (' + t.length + ' > ' + cap + ')');
  for (var i = 0; i < SELFUP_ANCHORS.length; i++) {
    if (t.indexOf(SELFUP_ANCHORS[i]) === -1) {
      errs.push('تابعِ ضروری «' + SELFUP_ANCHORS[i] + '» در متن نیست');
    }
  }
  return errs;
}

function validateCodePkg_(text, info) {
  var errs = engineTextProblems_(text);
  var t = String(text || '');
  var m = t.match(/CODE_VERSION:\s*'([^']+)'/);
  if (!m) errs.push('CODE_VERSION داخلِ فایل پیدا نشد');
  else if (String(m[1]) !== String(info.version)) {
    errs.push('نسخهٔ داخلِ فایل (' + m[1] + ') با نسخهٔ اعلامی (' + info.version +
              ') نمی‌خواند — همان اشتباهی که یک بار با برچسبِ ۵٫۹ و محتوای ۵٫۸ رخ داد');
  }
  if (info.sha256) {
    var got = sha256Hex_(t);
    if (got !== String(info.sha256).toLowerCase()) {
      errs.push('اثرانگشتِ SHA-256 نمی‌خواند (فایل ناقص رسیده یا عوض شده)');
    }
  }
  return errs;
}

/** وسطِ کارِ حساس؟ (صداگذاری، پشتیبان‌گیری) — نصب به بعد موکول می‌شود. */
function engineBusyForSwap_() {
  var p = props_();
  return !!(p.getProperty(PK.PENDING) || p.getProperty(PK.SP_PENDING) ||
            p.getProperty(PK.BACKUP_STATE));
}

/** پوشهٔ «کدها» داخل OUTPUT — بایگانیِ همهٔ نسخه‌ها. */
function codeFolder_() {
  var root = outFolder_();
  var it = root.getFoldersByName(CFG.CODE_FOLDER);
  if (it.hasNext()) return it.next();
  return root.createFolder(CFG.CODE_FOLDER);
}

function saveCodeCopy_(name, text) {
  var folder = codeFolder_();
  var it = folder.getFilesByName(name);
  if (it.hasNext()) { var f = it.next(); f.setContent(text); return f; }
  return folder.createFile(Utilities.newBlob(text, 'text/plain', name));
}

/** تازه‌ترین فایلِ پوشهٔ کدها — برای پشتیبانِ شبانه و پیام‌ها. */
function latestCodeCopy_() {
  try {
    var it = codeFolder_().getFiles(), best = null, bestT = 0;
    while (it.hasNext()) {
      var f = it.next();
      var t = f.getLastUpdated ? f.getLastUpdated().getTime() : 0;
      if (t >= bestT) { bestT = t; best = f; }
    }
    return best;
  } catch (e) { return null; }
}

/**
 * از پاسخِ خودِ گوگل می‌فهمد کدام‌یک از سه پیش‌نیاز غایب است و فقط همان را
 * می‌گوید. فهرست‌کردنِ هر سه‌تا کاربر را سرگردان می‌کند — بارِ اول دقیقاً همین
 * شد: پیام «appsscript.json» را نشان داد، کاربر همان را درست کرده بود، و علتِ
 * واقعی چیزِ سومی بود (سرویس در پروژهٔ ابری فعال نبود) که اصلاً گفته نمی‌شد.
 *
 * برمی‌گرداند { key, text }.
 */
function selfUpdateCause_(full) {
  var t = String(full || '');

  // ۱) سرویس در پروژهٔ ابریِ متصل به اسکریپت فعال نیست (SERVICE_DISABLED)
  if (t.indexOf('SERVICE_DISABLED') !== -1 || t.indexOf('has not been used in project') !== -1) {
    var url = '';
    var m = t.match(/"activationUrl"\s*:\s*"([^"]+)"/);
    if (m) url = m[1].replace(/\\u003d/g, '=').replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    if (!url) {
      var pm = t.match(/project[ =]([0-9]{6,})/);
      url = 'https://console.developers.google.com/apis/api/script.googleapis.com/overview' +
            (pm ? '?project=' + pm[1] : '');
    }
    return { key: 'service-disabled', text:
      'علت: خودِ «Apps Script API» در پروژهٔ ابری (Google Cloud) که این اسکریپت به آن وصل است ' +
      'فعال نیست. این با سوییچِ تنظیماتِ کاربری و با اسکوپِ appsscript.json فرق دارد و ' +
      'جای دیگری روشن می‌شود.\n\n' +
      'چاره (یک‌باره): این نشانی را باز کنید و دکمهٔ Enable را بزنید، بعد دو-سه دقیقه صبر ' +
      'کنید تا در سامانهٔ گوگل جا بیفتد:\n' + url + '\n\n' +
      'اگر کنسول گفت «You need additional access» یا resourcemanager.projects.get غایب است، ' +
      'یعنی این یک پروژهٔ «پیش‌فرضِ» Apps Script است و گوگل هیچ‌کس را داخلش راه نمی‌دهد — ' +
      'دکمهٔ Request access را نزنید، صاحبی نیست که تأیید کند. راهِ درست این است که اسکریپت ' +
      'را به یک پروژهٔ ابریِ «استاندارد» ببرید:\n' +
      '  ۱) یک پروژهٔ استاندارد بردارید — یکی از پروژه‌های موجودتان هم می‌شود، ' +
      'یا تازه بسازید: https://console.cloud.google.com/projectcreate\n' +
      '  ۲) در همان پروژه Apps Script API را روشن کنید:\n' +
      '     https://console.cloud.google.com/apis/library/script.googleapis.com\n' +
      '  ۳) در همان پروژه OAuth consent screen را پر کنید (نوعِ External، فقط نام و ایمیل) — ' +
      'بی این، Apps Script اجازهٔ جابه‌جایی نمی‌دهد.\n' +
      '  ۴) شمارهٔ پروژه (Project number) را از صفحهٔ اصلیِ کنسول بردارید.\n' +
      '  ۵) در ویرایشگرِ Apps Script: Project Settings → Google Cloud Platform (GCP) Project → ' +
      'Change project → همان شماره → Set project.\n' +
      '  ۶) یک تابع را دستی اجرا کنید و اجازه‌ها را از نو تأیید کنید (کلاینتِ OAuth عوض شده).' };
  }

  // ۲) سوییچِ حسابِ کاربری خاموش است
  if (t.indexOf('home/usersettings') !== -1 || t.indexOf('User has not enabled') !== -1) {
    return { key: 'user-setting', text:
      'علت: سوییچِ «Google Apps Script API» در تنظیماتِ حسابِ کاربری خاموش است. این تنظیمِ ' +
      '«کاربر» است نه «پروژه»، و در ویرایشگر پیدا نیست.\n\n' +
      'چاره (یک‌باره): https://script.google.com/home/usersettings را باز کنید، ' +
      '«Google Apps Script API» را روشن کنید و چند دقیقه صبر کنید.' };
  }

  // ۳) اسکوپ در توکن نیست
  return { key: 'scope', text:
    'علت (محتمل‌ترین): توکنِ اجازه اسکوپِ script.projects را ندارد.\n\n' +
    'چاره (یک‌باره): در ویرایشگر، Project Settings → «Show \"appsscript.json\"» را روشن کنید، ' +
    'اسکوپ را در فهرستِ oauthScopes بگذارید، ذخیره کنید، و بعد اجازه‌ها را *از نو* تأیید کنید — ' +
    'افزودنِ اسکوپ به‌تنهایی توکنِ قبلی را عوض نمی‌کند. اگر پنجرهٔ تأیید نیامد، دسترسیِ پروژه ' +
    'را در https://myaccount.google.com/permissions پس بگیرید و یک تابع را دستی اجرا کنید.\n\n' +
    'برای دیدنِ اسکوپ‌های واقعیِ توکن، از منو «🔎 عیب‌یابیِ نصبِ خودکار» را بزنید.' };
}

/**
 * پیامِ یک‌بارهٔ «دسترسی نیست» — با راهِ دقیقِ درست‌کردن، بی تکرارِ روزانه.
 * `apiTextOpt` متنِ خامِ پاسخِ گوگل است؛ همان معمولاً می‌گوید کدام پیش‌نیاز
 * غایب است (مثلاً «User has not enabled the Apps Script API»)، پس عیناً نقل
 * می‌شود تا کاربر دنبالِ پیش‌نیازِ اشتباه نگردد.
 */
function selfUpdateNoScope_(code, apiTextOpt) {
  var last = props_().getProperty(PK.SELFUP_NOSCOPE) || '';
  var ageH = last ? (new Date().getTime() - parseWhen_(last)) / 3600000 : 1e9;
  // هفته‌ای یک بار بس است — ولی خبرش را برگردان، وگرنه منو ادعای دروغ می‌کند
  if (ageH < 24 * 6) return false;
  props_().setProperty(PK.SELFUP_NOSCOPE, nowStr_());
  var full = String(apiTextOpt || '');
  var cause = selfUpdateCause_(full);
  var api = full.replace(/\s+/g, ' ').slice(0, 300);
  var msg = 'نصبِ خودکارِ کد فعال نشد (HTTP ' + code + ').\n\n' + cause.text +
            (api ? '\n\nپاسخِ خودِ گوگل:\n' + api : '') +
            '\n\nتا آن موقع، کدِ تازه فقط «اعلام» می‌شود و نصبش دستی می‌ماند — مثل قبل.';
  logLine_('نصب خودکار: دسترسیِ Apps Script API نیست (HTTP ' + code + ')' +
           (api ? ' — ' + api.slice(0, 120) : '') + '.');
  try { tgSend_('🛠 ' + tgEsc_(msg)); } catch (e) {}
  try {
    MailApp.sendEmail({ to: CFG.EMAIL_TO, subject: 'موتور محتوا — نصبِ خودکارِ کد یک اجازهٔ یک‌باره می‌خواهد',
                        htmlBody: '<div dir="rtl">' + esc_(msg).replace(/\n/g, '<br>') + '</div>' });
  } catch (e2) {}
  return true;
}

/**
 * نصبِ یک متنِ کد در خودِ پروژه. مشترکِ نصبِ خودکار و بازگشت به نسخهٔ قبل.
 * برمی‌گرداند: { ok, code, reason }
 */
function installSource_(text, wantVersion, label) {
  // ── هرچه می‌خواهد در پروژهٔ خودِ موتور بنشیند، اول باید *موتور* باشد ──
  // این تنها دروازهٔ مشترکِ هر سه مسیر است: نصبِ خودکار، برگشتِ خودکار، و
  // دکمهٔ دستیِ بازگشت. جای درستِ مرز همین‌جاست، نه در سه فیلترِ نام.
  var guard = engineTextProblems_(text);
  if (guard.length) {
    logLine_('نصب رد شد (' + label + '): ' + guard.join(' | '));
    return { ok: false, reason: 'not-engine', errors: guard, why: guard.join(' · ') };
  }

  // ── کدِ فعلیِ پروژه (هم آزمونِ اسکوپ است، هم مادهٔ پشتیبان) ──
  var cur = scriptApiFetch_('get');
  if (cur.code === 401 || cur.code === 403) {
    var notified = selfUpdateNoScope_(cur.code, cur.text);
    return { ok: false, reason: 'no-scope', code: cur.code, notified: notified,
             apiText: String(cur.text || '').replace(/\s+/g, ' ').slice(0, 300) };
  }
  if (cur.code !== 200 || !cur.json || !cur.json.files) {
    logLine_('نصب خودکار: خواندنِ کدِ فعلی ناموفق (HTTP ' + cur.code + ').');
    return { ok: false, reason: 'get-failed', code: cur.code };
  }

  // ── پشتیبان از کدِ در حالِ اجرا، پیش از هر تغییری ──
  var curSrc = '';
  for (var i = 0; i < cur.json.files.length; i++) {
    var f = cur.json.files[i];
    if (f.type === 'SERVER_JS') {
      curSrc += '\n/* ═══ ' + f.name + ' ═══ */\n' + String(f.source || '');
    }
  }
  var stamp = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd HH-mm');
  var bak = null;
  try {
    bak = saveCodeCopy_('موتور — v' + CFG.CODE_VERSION + ' — پیش از ' + label + ' — ' + stamp + '.gs', curSrc);
  } catch (eB) { logLine_('نصب خودکار: ذخیرهٔ نسخهٔ پشتیبانِ کد ناموفق: ' + eB.message); }

  // ── ساختنِ فهرستِ فایل‌های تازه: هرچه SERVER_JS بود، یک فایلِ واحد می‌شود ──
  var keep = [], firstJsName = null;
  for (var k = 0; k < cur.json.files.length; k++) {
    var fk = cur.json.files[k];
    if (fk.type === 'SERVER_JS') { if (!firstJsName) firstJsName = fk.name; continue; }
    keep.push({ name: fk.name, type: fk.type, source: fk.source });
  }
  keep.push({ name: firstJsName || 'موتور-محتوا', type: 'SERVER_JS', source: String(text) });

  // نشانهٔ «وسطِ تعویض» پیش از PUT می‌نشیند تا اگر اجرا همین‌جا کشته شد،
  // afterCodeSwap یا دورِ فردا بتواند وضع را جمع کند.
  props_().setProperty(PK.SELFUP_PENDING, String(wantVersion));

  var put = scriptApiFetch_('put', { files: keep });
  if (put.code !== 200) {
    props_().deleteProperty(PK.SELFUP_PENDING);
    var why = put.json && put.json.error && put.json.error.message
                ? String(put.json.error.message).slice(0, 300) : ('HTTP ' + put.code);
    logLine_('نصب خودکار: ذخیرهٔ کد رد شد — ' + why);
    try {
      tgSend_('🛠 نصبِ خودکارِ کدِ نسخهٔ ' + tgEsc_(String(wantVersion)) + ' انجام نشد: ' +
              tgEsc_(why) + '\nنسخهٔ فعلی دست‌نخورده و سالم است.' +
              (put.code === 400 ? '\n(ردِ کامپایلرِ گوگل یعنی فایل خطای ساختاری داشت — ' +
               'به سازنده‌اش برگردانده می‌شود.)' : ''));
    } catch (eT) {}
    return { ok: false, reason: 'put-failed', code: put.code, why: why };
  }

  // موفق. اجرای فعلی هنوز با کدِ قدیم است؛ راه‌اندازیِ نو با تریگرِ تازه.
  try {
    var ts = ScriptApp.getProjectTriggers();
    for (var d = 0; d < ts.length; d++) {
      if (ts[d].getHandlerFunction() === 'afterCodeSwap') ScriptApp.deleteTrigger(ts[d]);
    }
    ScriptApp.newTrigger('afterCodeSwap').timeBased().after(90 * 1000).create();
  } catch (eTr) {}
  logLine_('کدِ نسخهٔ ' + wantVersion + ' در پروژه ذخیره شد (' + label +
           ')؛ راه‌اندازیِ دوباره تا دو دقیقهٔ دیگر.');
  return { ok: true, backup: bak ? bak.getUrl() : '' };
}

/**
 * گامِ روزانهٔ نصبِ خودکار — پیش از پشتیبانِ شبانه.
 * force=true از منو می‌آید. ۹.۹۰: «مشغول بودن» دیگر جلوی دکمه را نمی‌گیرد — «می‌خوام دستی نصب کنم، این میاد» (موتور وسطِ کار
 * است؛ دو ساعت دیگر). وقتی قسمتی در جریان است تقریباً همیشه «مشغول» است، پس دکمهٔ دستی عملاً هیچ‌وقت کار نمی‌کرد. اجرای در جریان
 * با کدِ خودش تمام می‌شود و ادامه‌اش با کدِ تازه، از همان مرحله (`SPEAK_PHASES_` نامِ ناشناخته را جلو می‌برد، ۶.۲۲)؛
 * `afterCodeSwap` تریگرِ ادامه را پاک نمی‌کند. نصبِ خودکار همان احتیاطِ قبل را دارد.
 */
function selfUpdateStep(force) {
  if (CFG.AUTOUPDATE_ENABLED === false) return { ok: false, reason: 'disabled' };
  var got = readCodeManifest_();
  if (!got) return { ok: false, reason: 'no-manifest' };
  var info = got.info;
  if (verCmp_(String(info.version), String(CFG.CODE_VERSION)) <= 0) {
    return { ok: false, reason: 'up-to-date', current: CFG.CODE_VERSION };
  }
  // نسخه‌ای که دیشب برگشت خورد، امشب دوباره نصب نشود — وگرنه چرخهٔ
  // نصب/برگشت راه می‌افتد و هر شب یک بار تولید را می‌خواباند.
  var eBlocked = {};
  try { eBlocked = engBlocked_(); } catch (eB) {}
  if (eBlocked[String(info.version)]) {
    logLine_('نسخهٔ ' + info.version + ' پیشتر برگشت خورده؛ نصبِ خودکارش رد شد.');
    return { ok: false, reason: 'blocked', version: info.version };
  }
  // بیانیهٔ بی‌بسته: همان روالِ قدیمِ «فقط اعلام» — ولی این را هم صریح بگو.
  // در حالتِ گیت‌هاب، کد همیشه از codeFile/GITHUB_CODE_FILE گرفته می‌شود، پس این
  // بند فقط برای حالتِ درایو است.
  if (CFG.CODE_SOURCE !== 'github' && !info.fileName && !info.fileId) {
    logLine_('کدِ ' + info.version + ' اعلام شده ولی خودِ فایل ضمیمه نیست (fileName/fileId خالی)؛ ' +
             'نصبِ خودکار ممکن نیست — روالِ دستی برقرار است.');
    return { ok: false, reason: 'no-package' };
  }
  var pkg = findCodePkg_(info);
  if (!pkg) {
    logLine_('کدِ ' + info.version + ': فایلِ اعلام‌شده («' + (info.fileName || info.fileId) +
             '») در OUTPUT پیدا نشد؛ نصب نشد.');
    return { ok: false, reason: 'package-missing' };
  }
  var errs = validateCodePkg_(pkg.text, info);
  if (errs.length) {
    logLine_('کدِ ' + info.version + ' ردِ وارسی شد: ' + errs.join(' | '));
    try {
      tgSend_('🛠 کدِ اعلامیِ نسخهٔ ' + tgEsc_(String(info.version)) + ' نصب نشد — ردِ وارسی:\n• ' +
              tgEsc_(errs.join('\n• ')) + '\nنسخهٔ فعلی (' + tgEsc_(CFG.CODE_VERSION) +
              ') سالم و برقرار است.');
    } catch (eT) {}
    try { noteCodeRows_(info, 'نصب خودکار رد شد: ' + errs.join(' | ')); } catch (eN) {}
    return { ok: false, reason: 'invalid', errors: errs };
  }
  var busyNow = engineBusyForSwap_();
  if (busyNow && force) logLine_('نصبِ دستیِ کدِ ' + info.version + ' با اینکه موتور وسطِ کار است — به خواستِ صاحبِ برنامه؛ ادامهٔ کار با کدِ تازه.');
  if (busyNow && !force) {
    // وسطِ صداگذاری یا پشتیبان، کد خودکار عوض نمی‌شود؛ دو ساعت دیگر دوباره.
    try {
      var ts = ScriptApp.getProjectTriggers();
      for (var i = 0; i < ts.length; i++) {
        if (ts[i].getHandlerFunction() === 'selfUpdateDaily') continue;
      }
      /* ۹.۷۰: یک تریگر بس است — هر «مشغول» یکی تازه می‌ساخت (selfUpdateRetry ×۴ در سلامتِ ۲۰ اکتبر). */
      var hasRetry = false;
      for (var j = 0; j < ts.length; j++) if (ts[j].getHandlerFunction() === 'selfUpdateRetry') hasRetry = true;
      if (!hasRetry) ScriptApp.newTrigger('selfUpdateRetry').timeBased().after(2 * 60 * 60 * 1000).create();
    } catch (eS) {}
    logLine_('نصبِ کدِ ' + info.version + ' به دو ساعت بعد موکول شد (موتور وسطِ کار است).');
    return { ok: false, reason: 'busy', retry: true };
  }
  // نسخهٔ تازه هم در بایگانیِ «کدها» ذخیره می‌شود — همین نسخه لینکِ پیام‌هاست.
  var stored = null;
  try {
    stored = saveCodeCopy_('موتور — v' + info.version + ' — ' +
                           Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd') + '.gs',
                           pkg.text);
  } catch (eC) {}
  var r = installSource_(pkg.text, info.version, 'نصبِ نسخهٔ ' + info.version);
  if (r.ok) {
    r.storedUrl = stored ? stored.getUrl() : '';
    // بیانیه همین حالا مُهرِ «در حالِ نصب» می‌گیرد؛ afterCodeSwap کاملش می‌کند.
    try {
      info.installStartedAt = nowStr_();
      info.storedUrl = r.storedUrl;
      if (got.file) got.file.setContent(JSON.stringify(info, null, 1));
    } catch (eM) {}
  }
  return r;
}

/* ═════════════════════════════════════════════════════════════════════════
   نقشهٔ پوشهٔ OUTPUT

   خواسته این بود: «هر تغییری و جابه‌جایی، علاوه بر گیت‌هاب، آنجا هم ثبت شود».
   دو نسخهٔ دستیِ یک متن همیشه از هم دور می‌افتند — پس فقط یکی نوشته می‌شود:
   docs/drive_layout.md در ریپو. موتور شبانه آن را می‌خواند و اگر با فایلِ
   داخلِ OUTPUT فرق داشت، بازنویسی‌اش می‌کند. یعنی تاریخچهٔ گیت خودش دفترِ
   ثبتِ تغییرهاست و در درایو هم همان متن می‌نشیند، بی آنکه کسی یادش بماند.

   اگر شبکه نبود یا فایل در ریپو نبود، هیچ اتفاقی نمی‌افتد: نسخهٔ قبلی سرِ
   جایش می‌ماند. یک نقشهٔ کمی کهنه از هیچ نقشه بهتر است.
   ═════════════════════════════════════════════════════════════════════════ */

function outReadmeSync_() {
  var name = String(CFG.OUT_README || '');
  var path = String(CFG.OUT_README_PATH || '');
  if (!name || !path) return { ok: false, reason: 'تنظیم نشده' };
  var body = '';
  try {
    var res = UrlFetchApp.fetch(githubRawUrl_(path),
                { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return { ok: false, reason: 'کد ' + res.getResponseCode() };
    body = res.getContentText();
  } catch (e) { return { ok: false, reason: e.message }; }
  if (!body || body.length < 40) return { ok: false, reason: 'متنِ خالی' };

  try {
    var folder = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
    var it = folder.getFilesByName(name);
    if (it.hasNext()) {
      var f = it.next();
      var cur = '';
      try { cur = f.getBlob().getDataAsString('UTF-8'); } catch (eR) { cur = ''; }
      // نسخه‌های تکراریِ هم‌نام کنار گذاشته می‌شوند تا خواننده سرگردان نشود
      while (it.hasNext()) { try { it.next().setTrashed(true); } catch (eT) {} }
      if (cur === body) return { ok: true, changed: false };
      f.setContent(body);
      logLine_('نقشهٔ پوشهٔ OUTPUT تازه شد.');
      return { ok: true, changed: true };
    }
    folder.createFile(Utilities.newBlob(body, 'text/markdown', name));
    logLine_('نقشهٔ پوشهٔ OUTPUT نوشته شد.');
    return { ok: true, changed: true, created: true };
  } catch (e2) { return { ok: false, reason: e2.message }; }
}

/* ══════════════════ مهلتِ کارِ شبانه ══════════════════

   Apps Script هر اجرا را پس از شش دقیقه می‌کشد — بی خطا، بی پیام، وسطِ کار.
   کارِ شبانه سال‌ها زیرِ این سقف بود، تا اینکه ۵٫۵۵–۵٫۶۷ کارِ موسیقی را به
   آن افزود: گشتن در اینترنت، دانلود با سقفِ ۱۵۰ ثانیه، و پویشی که بایتِ هر
   فایلِ بانک را می‌خواند. آن‌وقت هرچه پس از موسیقی بود گرسنه ماند.

   و آنچه پس از آن بود، بی‌اهمیت نبود: بایگانیِ نسخه‌های کهنهٔ پرامپت، هرسِ
   گزارش‌ها، یادآورِ تازگیِ دستور — و در انتهای همه، **خودِ نصبِ کد**.
   یعنی مهم‌ترین کارِ شب پشتِ صفِ سنگین‌ترین کارها ایستاده بود.

   نشانهٔ بیرونی‌اش را صاحبِ برنامه دید: ۲۳ اوت هشت نسخهٔ کهنهٔ پرامپت هنوز
   در ریشه بودند، با اینکه promptPrune_ از ۵٫۴۷ نوشته و وصل و آزموده شده
   بود. تابع سالم بود؛ نوبتش نمی‌رسید.

   دو درمان: ترتیب (ارزان و حیاتی اول، سنگین آخر) و نگهبانِ زمان که به‌جای
   کشته‌شدنِ خاموش، صریح می‌گوید چه چیزی این شب اجرا نشد. */

var _nightT0 = 0;
var _nightSkipTo = null;    // تا رسیدن به این بلوک، رد شو (ادامهٔ همین شب)
var _nightMore = '';        // این‌جا ایستادیم؛ ادامه لازم است
var _nightKiller = null;    // بلوکی که اجرای پیشینِ همین شب را کُشت؛ این بار رد می‌شود (۸.۵۳)
/* ۱۳.۲: چرا آخرین `nightHas_` «نه» گفت — 'done' (اجرای پیشینِ امشب انجامش داد)، 'killed' (اجرای پیشین وسطِ همین بلوک
   کشته شد)، 'more' (وقتِ این اجرا تمام است؛ ادامه می‌آید). بی این، شاهدِ هر بلوک یک «وقت نماند»ِ واحد می‌نوشت و اجرای ادامه
   — که موسیقی را دیگر نمی‌دید چون اجرای اول انجامش داده بود — نتیجهٔ واقعی را با «وقت نماند» بازنویسی می‌کرد. */
var _nightNo = '';
/* ضربانِ بخشِ نخست (داوری، نصب، خانه‌داری) — پیش از هر بلوکِ `nightHas_`.
   ۶ اکتبر اجرای اول همین‌جا کشته شد و ضربانِ دیشب سرِ جایش ماند: شاهدی که
   بخشی از شب را نمی‌بیند، همان بخش را بی‌نام می‌گذارد (۷.۴۴). */
var NIGHT_FIRST_AT_ = 'نصب و خانه‌داری';

/* آغازِ یک اجرا: ساعت و **حالتِ همان اجرا** هر دو از نو. اگر `_nightMore`
   بینِ دو اجرا بمانَد، اجرای بعدی از همان اول خودش را تمام‌شده می‌بیند. */
function nightStart_() {
  _nightT0 = new Date().getTime();
  _nightMore = '';
}

/** میلی‌ثانیهٔ باقی‌مانده از سهمِ این اجرا. */
function nightLeft_() {
  if (!_nightT0) nightStart_();
  var budget = Math.max(30000, Number(CFG.NIGHT_BUDGET_MS) || 270000);
  return budget - (new Date().getTime() - _nightT0);
}

/* ══ صف، نه فقط اولویت (۶٫۸۹) ══

   بلوک‌های سنگینِ شبانه به ترتیبِ اهمیت‌اند و هرکدام پشتِ `nightHas_`
   می‌نشیند. این تا وقتی درست است که بودجه به همه برسد؛ نمی‌رسد. بودجه
   ۲۷۰ ثانیه است و `bridgeAuditRun_` یازدهمین بلوک — یعنی نه «گاهی جا
   می‌مانَد»، بلکه **هرگز نوبت نمی‌گیرد**. گزارشِ ۳ سپتامبر همین را با
   عدد گفت: «۰ ارجاع داوری شده · ۷ در صف · هیچ ارجاعی تا امروز داوری
   نشده.»

   جوابِ غلط این است که آن یکی را ببریم بالاتر: آن‌وقت هرچه پایین‌تر از
   او بماند گرسنه می‌شود و ما فقط جای گرسنگی را عوض کرده‌ایم. همین شکل
   در ۵٫۸۸ برای پویشِ جزوه‌ها پیش آمد و جوابش آنجا هم «بالاتر ببر» نبود:
   پنجرهٔ چرخان با مکان‌نما.

   پس ترتیب دست نمی‌خورَد و به‌جایش **گرسنگی شمرده می‌شود**: کاری که چند
   شب پیاپی نوبت نگرفت، شبِ بعد سهمش از بودجه کنار گذاشته می‌شود و
   بلوک‌های جلوتر باید همان‌قدر زودتر بایستند. یعنی نوبتش سرِ جای خودش
   در ترتیب می‌رسد، بی آنکه اهمیتِ چیزی عوض شود.

   و شمارش در `_STATUS.json` دیده می‌شود، چون همین نامرئی‌بودن بود که
   گذاشت یک قابلیت هفته‌ها بی‌صدا اجرا نشود. */
/* ══ یک شب، چند اجرا (۶٫۹۷) ══

   رزروِ ۶٫۸۹ کار می‌کرد و کافی نبود، و عددها می‌گویند چرا. بودجهٔ یک اجرا
   ۲۷۰ ثانیه است. جمعِ **کف**ِ نگهبان‌های همین تابع ۶۲۰ ثانیه است — بی آنکه
   حساب کنیم خودِ کار چقدر طول می‌کشد و چقدرش پیش از اولین بلوکِ سنگین
   خرج می‌شود. یعنی کسری از جنسِ ۲٫۳ برابر، نه از جنسِ «گاهی جا نمی‌شود».

   رزرو شبی **یک** کار را نوبت‌دار می‌کند، با سقفِ ۲۵٪ بودجه. در برابرِ
   هشت کارِ گرسنه که هر روز کارِ تازه هم به آن‌ها اضافه می‌شود، این یعنی
   نوبتِ هرکدام هشت شب یک بار — و جزوه‌ای که هر روز یک درسِ تازه می‌گیرد،
   هر شب عقب‌تر می‌رود. ۷ سپتامبر همین شد: هشت کار گرسنه، پنج‌تا سه‌شبه،
   و جزوهٔ «Audi» دو روز دست‌نخورده در حالی که فیکسش نصب شده بود.

   جوابِ درست بزرگ‌کردنِ سهم نیست؛ **تمام‌کردنِ کار** است. همان کاری که
   `renderAudioStep_` سالهاست می‌کند: وقتی بودجه تمام شد، جای توقف را
   بنویس و یک اجرای دیگر برای یک دقیقهٔ بعد بگذار. کارِ شبانه از یک اجرای
   شش‌دقیقه‌ای به زنجیره‌ای از اجراها تبدیل می‌شود که تا آخرِ فهرست
   می‌رود. ترتیب دست نمی‌خورَد و اهمیتِ چیزی عوض نمی‌شود.

   و «گرسنگی» معنایش عوض می‌شود، و این عوض‌شدن خودش یک تصحیح است: پیش از
   این «امشب نوبت نگرفت» شمرده می‌شد، که هر شب برای نیمی از فهرست راست
   بود و برای همین چیزی نمی‌گفت. حالا فقط چیزی شمرده می‌شود که **حتی با
   ادامه‌ها هم** تمام نشد — یعنی واقعاً کارِ زیادی هست، نه اینکه یک اجرا
   کوتاه است. */

function nightStarve_() {
  try { return JSON.parse(props_().getProperty(PK.NIGHT_STARVE) || '{}') || {}; }
  catch (e) { return {}; }
}

function nightStarveSave_(m) {
  try { props_().setProperty(PK.NIGHT_STARVE, JSON.stringify(m)); } catch (e) {}
}

/** امروزِ تقویمِ برنامه — مرزِ «همین شب» با «شبِ بعد». */
function nightDay_() {
  try { return Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'); }
  catch (e) { return String(new Date().getTime()); }
}

function nightStepLoad_() {
  try { return JSON.parse(props_().getProperty(PK.NIGHT_STEP) || 'null'); }
  catch (e) { return null; }
}

function nightStepSave_(o) {
  try { props_().setProperty(PK.NIGHT_STEP, JSON.stringify(o)); } catch (e) {}
}

function nightStepClear_() {
  try { props_().deleteProperty(PK.NIGHT_STEP); } catch (e) {}
}

/**
 * آغازِ یک اجرا — و اینکه اجرای چندمِ امشب است.
 *
 * مکان‌نمای روزِ دیگر دور ریخته می‌شود: شبی که نیمه‌کاره مانده و روزش
 * گذشته، باید از سرِ فهرست شروع شود، نه از وسطِ دیشب.
 */
function nightBegin_() {
  nightStart_();                 // ساعت و حالتِ اجرا
  var st = nightStepLoad_();
  if (st && String(st.day || '') !== nightDay_()) { nightStepClear_(); st = null; }
  _nightSkipTo = st ? String(st.next || '') || null : null;
  _nightKiller = null;
  /* ══ اجرای پیشین کشته شد؟ (۸.۵۳) ══
     مکان‌نمایی که `guard` دارد را خودِ اجرای پیشین **پیش از کار** نوشت
     (`nightGuardArm_`)، و اگر آن اجرا به `nightEnd_` رسیده بود، پاک یا
     بازنویسی‌اش کرده بود. پس رسیدنِ ما به این‌جا با آن مکان‌نما یعنی کشته
     شد. ضربانی که **پس از** آن مکان‌نما نوشته شده می‌گوید کجا: همان بلوک
     یک بار رد می‌شود (وگرنه هر ادامه همان‌جا می‌مُرد تا سقفِ اجراها)، و
     مرگ در بخشِ نخست یعنی بلوک‌های سنگین از سر. */
  if (st && st.guard) {
    var hb = null;
    try { hb = JSON.parse(props_().getProperty(PK.NIGHT_AT) || 'null'); } catch (eH) { hb = null; }
    var at = hb ? String(hb.at || '') : '';
    if (hb && String(hb.day || '') === nightDay_() && String(hb.ts || '') >= String(st.ts || '') &&
        at && at.indexOf('پایان') !== 0 && at !== NIGHT_FIRST_AT_) {
      _nightSkipTo = at;
      _nightKiller = at;
    }
  }
  /* «نخستین اجرا» یعنی امشب هنوز مکان‌نمایی نیست — نه «مکان‌نما بلوکی را
     نام نمی‌برد». مکان‌نمای نگهبانِ اجرایی که در بخشِ نخست کشته شد هیچ
     بلوکی را نام نمی‌برد؛ با تعریفِ قدیم، ادامه‌اش داوری و نصب و خانه‌داری
     را از نو می‌دوید و همان‌جا دوباره می‌مُرد. */
  return { first: !st, runs: st ? (Number(st.runs) || 0) : 0,
           resumed: !!(st && st.guard), killer: _nightKiller };
}

/**
 * نگهبانِ ادامه — پیش از هر کار (۸.۵۳).
 *
 * ۶ اکتبر، شبِ نصبِ ۸.۴۳ تا ۸.۵۲: اجرای اول داوری کرد، نصب کرد، و در
 * خانه‌داری سرِ شش دقیقه کشته شد. `nightEnd_` تنها جایی بود که ادامه را
 * زمان‌بندی می‌کرد و با همان کشته‌شدن مُرد، پس **هیچ** بلوکِ سنگینی آن شب
 * اجرا نشد — از جمله صفِ گویندگان، و آموزشِ دوبارهٔ گلدوز که قرار بود همان
 * شب شروع شود. ۷.۴۴ مرگ را **دیدنی** کرد؛ هیچ‌چیز آن را **جبران** نمی‌کرد.
 *
 * پس هر اجرا پیش از هر کار ادامه‌ای برای **پس از** سقفِ شش‌دقیقه می‌گذارد.
 * اجرایی که به `nightEnd_` برسد آن را برمی‌دارد یا با ادامهٔ عادی عوض می‌کند؛
 * اجرایی که کشته شود، ادامه‌اش را از پیش دارد. سقفِ اجراها همان است، پس
 * حلقه ته دارد.
 */
function nightGuardArm_(night) {
  var out = { armed: false, why: '' };
  try {
    var max = Math.max(1, Number(CFG.NIGHT_MAX_RUNS) || 8);
    var runs = Number(night && night.runs) || 0;
    if (runs + 1 >= max) { out.why = 'سقفِ اجراها'; return out; }
    nightStepSave_({ day: nightDay_(), next: _nightSkipTo || '', runs: runs + 1,
                     guard: 1, ts: nowStr_() });
    clearNightTriggers_();
    ScriptApp.newTrigger('selfUpdateContinue').timeBased()
      .after(Math.max(400000, Number(CFG.NIGHT_GUARD_MS) || 420000)).create();
    out.armed = true;
  } catch (e) { out.why = String((e && e.message) || e).slice(0, 80); }
  return out;
}

/** بلوکی که اجرای پیشین را کُشت، امشب رد می‌شود — و این **شمرده** می‌شود. */
function nightKilledNote_(what) {
  try {
    var m = nightStarve_();
    var r = m[what] || { n: 0 };
    r.n = (Number(r.n) || 0) + 1;
    r.at = nowStr_();
    r.killed = (Number(r.killed) || 0) + 1;
    r.killDay = nightDay_();
    m[what] = r;
    nightStarveSave_(m);
  } catch (e) {}
  try {
    logLine_('کارِ شبانه: اجرای پیشین وسطِ «' + what + '» کشته شد — این بلوک امشب رد شد ' +
             'و بقیهٔ فهرست ادامه دارد.');
  } catch (e2) {}
}

/**
 * آیا برای کاری که دستِ‌کم needMs می‌خواهد وقت هست؟
 *
 * سه حالت، و حالتِ وسط تازه است: بلوکی که در اجرای پیشینِ **همین شب**
 * انجام شده رد می‌شود، بی آنکه چیزی شمرده یا لاگ شود. اگر آن را گرسنه
 * می‌شمردیم، هر ادامه برای همهٔ بلوک‌های جلوترش یک شبِ گرسنگیِ دروغ ثبت
 * می‌کرد.
 */
function nightHas_(needMs, what) {
  _nightNo = '';
  if (_nightSkipTo) {
    if (what !== _nightSkipTo) { _nightNo = 'done'; return false; }   // اجرای پیشینِ امشب انجامش داده
    _nightSkipTo = null;                       // رسیدیم؛ از این‌جا عادی
    if (_nightKiller && what === _nightKiller) {
      _nightKiller = null;                     // همین بلوک اجرای پیشین را کُشت (۸.۵۳)
      nightKilledNote_(what);
      _nightNo = 'killed';
      return false;
    }
  }
  if (_nightMore) { _nightNo = 'more'; return false; }   // این اجرا تمام است؛ بقیه در ادامه
  if (nightLeft_() >= needMs) {
    /* ══ ضربان، **پیش** از کار ══
       اگر پس از کار نوشته شود، دقیقاً بلوکی که وقت را خورد و اجرا را به
       کشتن داد، هرگز ثبت نمی‌شود — یعنی نشانه‌ای که فقط وقتی هست که
       لازمش نداریم. */
    nightAtSave_(what);
    return true;
  }
  _nightMore = what;                           // نقطهٔ توقف
  _nightNo = 'more';
  return false;
}

/** آخرین بلوکی که واردش شدیم، با روزش. */
function nightAtSave_(what) {
  try {
    props_().setProperty(PK.NIGHT_AT, JSON.stringify(
      { day: nightDay_(), at: String(what || ''), ts: nowStr_() }));
  } catch (e) {}
}

/**
 * شبی که **کشته شد** — نه شبی که وقت کم آورد.
 *
 * تفاوتشان همه‌چیز است: «وقت تمام شد سرِ X» یعنی `nightEnd_` اجرا شد،
 * ادامه زمان‌بندی شد و کار جلو می‌رود. ولی وقتی اپس‌اسکریپت اجرا را سرِ
 * شش دقیقه می‌کُشد، `nightEnd_` هم می‌میرد: نه ادامه‌ای زمان‌بندی می‌شود،
 * نه چیزی ثبت — و `nightStarve` که فقط از `nightEnd_` تغذیه می‌شود،
 * می‌گوید همه‌چیز خوب است.
 *
 * پس نشانه را از جای دیگری می‌گیریم: اگر ضربانِ آخرین بلوکِ **روزِ
 * گذشته** روی «پایان» نایستاده باشد، آن شب وسطِ همان بلوک مُرد.
 */
function nightDeath_() {
  var out = { died: false, at: '', day: '', ts: '' };
  try {
    var v = JSON.parse(props_().getProperty(PK.NIGHT_AT) || 'null');
    if (!v || !v.day) return out;
    out.day = String(v.day); out.at = String(v.at || ''); out.ts = String(v.ts || '');
    // «پایان» و «پایان — …» هر دو یعنی شب خودش ایستاد (سقفِ اجراها هم)
    if (out.at.indexOf('پایان') === 0) return out;
    /* ══ «هنوز در جریان» با سنِ ضربان، نه با روزش (۸.۴۴) ══
       تا ۸.۴۳ این‌جا «همان روز ⇒ هنوز در جریان» بود. کارِ شبانه ۰۲:۳۰ است و
       تنها پرسنده‌اش وارسیِ سلامتِ ۱۰:۰۰ِ **همان روز**؛ پس شبی که ۰۲:۴۶ کشته
       شد هر بار «در جریان» خوانده می‌شد، و تا فردا شبِ تازه ضربان را رونویسی
       می‌کرد. ۵ اکتبر همین شد: «❌ اجرای ناتمام: selfUpdateDaily» در همان ایمیل
       بود و کنارش «هر شب فهرست تا آخر می‌رود». زنگی که شرطِ به صدا درآمدنش
       هرگز برقرار نمی‌شود (۷٫۲۲). روزِ دیگر هنوز کافی است؛ سنِ ضربان حالا
       هم کافی است. */
    if (String(nightDay_()) === out.day) {
      var age = parseWhen_(nowStr_()) - parseWhen_(out.ts);
      var lim = Math.max(10, Number(CFG.NIGHT_DEATH_MIN) || 40) * 60000;
      if (!(age >= lim)) return out;               // تازه، یا نامعلوم ⇒ ادعا نکن
    }
    out.died = true;
  } catch (e) {}
  return out;
}

/**
 * جملهٔ سالمِ `nightStarve` — فقط وقتی راست است (۸.۴۴).
 *
 * `nightStarve` از `nightEnd_` تغذیه می‌شود و شبی که کشته شد به آن نمی‌رسد،
 * پس فهرستِ خالی‌اش یعنی «گرسنگی ندیدم»، نه «شب تا آخر رفت». ۵ اکتبر همان
 * ایمیل هم «❌ اجرای ناتمام: selfUpdateDaily» داشت و هم «هر شب فهرست تا آخر
 * می‌رود». دو شاهد در یک سامانه که هر روز با هم نمی‌خوانند، خودش یافته است
 * (۷٫۵۷) — و جملهٔ سالم نباید طرفِ دروغِ آن تناقض باشد.
 */
function nightHealthyLine_() {
  var d = null;
  try { d = nightDeath_(); } catch (e) { d = null; }
  if (d && d.died) {
    return 'کارِ شبانه: شبِ ' + d.day + ' به «پایان» نرسید — وسطِ «' + d.at +
           '» کشته شد (جزئیات در ایرادها).';
  }
  return 'کارِ شبانه: هر شب فهرست تا آخر می‌رود.';
}

/**
 * پایانِ یک اجرا: یا فهرست تمام شده، یا ادامه‌ای لازم است.
 *
 * سقفِ شمارِ اجراها هست چون حلقه‌ای که خودش خودش را زمان‌بندی کند، اگر
 * روزی گیر کند، تا ابد می‌دود. و رسیدن به سقف خودش خبر است: یعنی کارِ
 * یک شب در چند اجرا هم جا نشد.
 */
function nightEnd_(runs) {
  var m = nightStarve_();
  if (!_nightMore) {
    nightAtSave_('پایان');        // این شب تا آخر رفت — نشانه‌اش بماند
    nightStepClear_();
    try { clearNightTriggers_(); } catch (eG) {}   // نگهبانِ ادامه دیگر لازم نیست (۸.۵۳)
    /* بلوکی که امشب اجرایی را کُشت و رد شد، «تا آخر رفت» نیست: می‌مانَد تا
       شب‌های پیاپی‌اش شمرده شود. بقیه پاک. */
    if (Object.keys(m).length) {
      var keep = {}, today = nightDay_();
      for (var km in m) if (Object.prototype.hasOwnProperty.call(m, km) && m[km] && m[km].killDay === today) keep[km] = m[km];
      nightStarveSave_(keep);
    }
    logLine_('کارِ شبانه: فهرست تا آخر رفت' +
             (runs ? ' (' + (runs + 1) + ' اجرا)' : '') + '.');
    return { done: true, runs: runs + 1 };
  }
  var max = Math.max(1, Number(CFG.NIGHT_MAX_RUNS) || 8);
  if (runs + 1 >= max) {
    var r = m[_nightMore] || { n: 0 };
    r.n = (Number(r.n) || 0) + 1;
    r.at = nowStr_();
    m[_nightMore] = r;
    nightStarveSave_(m);
    nightStepClear_();
    try { clearNightTriggers_(); } catch (eG2) {}
    /* شب **خودش** ایستاد و `nightStarve` می‌گویدش؛ بی این مهر، ضربانِ
       آخرین بلوک فردا صبح «کشته شد» خوانده می‌شد (۸.۴۴). */
    nightAtSave_('پایان — سقفِ اجراها');
    logLine_('کارِ شبانه: پس از ' + max + ' اجرا هنوز به «' + _nightMore +
             '» نرسیدیم — امشب همین‌جا بس است (' + r.n + ' شبِ پیاپی).');
    return { done: false, runs: runs + 1 };
  }
  nightStepSave_({ day: nightDay_(), next: _nightMore, runs: runs + 1 });
  try {
    clearNightTriggers_();
    ScriptApp.newTrigger('selfUpdateContinue').timeBased()
      .after(Math.max(30000, Number(CFG.NIGHT_CONTINUE_MS) || 60000)).create();
    logLine_('کارِ شبانه: وقت تمام شد سرِ «' + _nightMore +
             '» — ادامه‌اش تا یک دقیقهٔ دیگر (اجرای ' + (runs + 2) + ').');
  } catch (eT) {
    /* اگر ادامه زمان‌بندی نشد، مکان‌نما می‌مانَد ولی امشب کسی برنمی‌گردد.
       این را باید دید، وگرنه دقیقاً همان سکوتی می‌شود که این نسخه برای
       رفعش نوشته شده. */
    nightStepClear_();
    var q = m[_nightMore] || { n: 0 };
    q.n = (Number(q.n) || 0) + 1; q.at = nowStr_();
    m[_nightMore] = q; nightStarveSave_(m);
    nightAtSave_('پایان — ادامه زمان‌بندی نشد');   // گرسنگی گفته می‌شود، نه «کشته شد»
    logLine_('کارِ شبانه: ادامه زمان‌بندی نشد (' + eT.message +
             ') — «' + _nightMore + '» امشب اجرا نشد.');
  }
  return { done: false, runs: runs + 1 };
}

function clearNightTriggers_() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    if (ts[i].getHandlerFunction() === 'selfUpdateContinue') ScriptApp.deleteTrigger(ts[i]);
  }
}

/** ادامهٔ کارِ شبانه — تریگرِ یک‌بارمصرفِ خودش را اول پاک می‌کند. */
function selfUpdateContinue() {
  try { clearNightTriggers_(); } catch (e) {}
  return selfUpdateDaily();
}

/**
 * خطِ وضعیت: کدام کار چند شب است نوبت نمی‌گیرد.
 *
 * بی این، «هیچ ارجاعی تا امروز داوری نشده» تنها نشانهٔ موجود بود — و آن
 * را باید کسی در یک تبِ دیگر می‌دید. گرسنگی باید همان‌جا اعلام شود که
 * بقیهٔ سلامت اعلام می‌شود.
 */
function nightStarveStatus_(hub, raise) {
  var m = nightStarve_(), rows = [];
  for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) {
    rows.push({ what: k, nights: Number(m[k].n) || 0, killed: Number(m[k].killed) || 0 });
  }
  rows.sort(function (a, b) { return b.nights - a.nights; });
  var need = Number(CFG.NIGHT_STARVE_NIGHTS) || 3;
  var bad = rows.filter(function (r) { return r.nights >= need; });
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  if (raise === true && bad.length) nightStarveFinding_(hub, bad, need);
  /* از ۶٫۹۷ اینجا فقط چیزی می‌آید که **حتی با ادامه‌های همان شب هم** به آن
     نرسیدیم. پیش از این «امشب نوبت نگرفت» شمرده می‌شد، که هر شب برای نیمی
     از فهرست راست بود — و خطی که هر شب چیزی می‌گوید، چیزی نمی‌گوید. */
  return {
    rows: rows,
    ok: !bad.length,
    line: rows.length
      ? ('کارِ شبانه: با همهٔ ادامه‌ها هم به این‌ها نرسید — ' +
         rows.slice(0, 4).map(function (r) {
           return r.what + ' (' + fa(r.nights) + ' شب' + (r.killed ? '، اجرا را کُشت و رد شد' : '') + ')';
         }).join(' · '))
      : nightHealthyLine_()
  };
}

/* ══ زنگی که داخلِ همان کاری باشد که پایش نمی‌رسد، هرگز به صدا درنمی‌آید ══
   (۶٫۹۸)

   امروز در `_STATUS.json` این دو جمله کنارِ هم بودند:

       bridgeAudit: «هیچ ارجاعی تا امروز داوری نشده» · idleNights: ۰
       handoutViz : «هیچ دوری تا امروز اجرا نشده»    · at: ''

   «هیچ‌وقت اجرا نشده» و «شمارندهٔ شب‌های بد صفر است» با هم متناقض به نظر
   می‌رسند، ولی نیستند: `bridge-audit-idle` **درونِ** `bridgeAuditRun_` صدا
   زده می‌شود و `handout-viz-stuck` درونِ همان بلوکی که پر نمی‌شود. هر دو
   پشتِ `nightHas_` نشسته‌اند. یعنی زنگی که می‌گوید «این کار اجرا نمی‌شود»
   فقط وقتی می‌تواند زنگ بزند که آن کار اجرا شود. هر دو ساختارا
   دست‌نیافتنی بودند — نه خراب، بلکه بی‌معنا.

   و گرسنگی خودش هیچ یافته‌ای نمی‌ساخت: `nightStarveStatus_` فقط یک جمله
   در ایمیلِ سلامت می‌گذاشت. قاعدهٔ خودِ این ریپو دربارهٔ جزوه همین را گفته
   بود و اینجا به کار بسته نشده بود: «یک جمله در ایمیلِ سلامت فردا جایگزین
   می‌شود، یافته نمی‌شود». چهار شب پیاپی، چهار جمله، و هیچ ردیفی در صفِ
   `NEEDS_CODE` — یعنی هیچ نسخه‌ای از این خبر ساخته نشد.

   `nightEnd_` تنها ناظری است که **بیرونِ** همهٔ بلوک‌ها می‌ایستد و می‌داند
   کدام‌شان نوبت نگرفت. پس زنگ اینجاست، نه داخلِ هیچ‌کدام.

   یک یافته برای همهٔ کارهای گرسنه، نه یکی برای هرکدام: علت همیشه یکی است
   (کارِ شب در بودجه جا نمی‌شود) و نُه ردیف برای یک علت، همان هیاهویی است
   که آدم یاد می‌گیرد نخوانَد. */
function nightStarveFinding_(hub, bad, need) {
  try {
    var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
    var list = bad.map(function (r) {
      return r.what + ' (' + fa(r.nights) + ' شب)';
    }).join(' · ');
    var max = Math.max(1, Number(CFG.NIGHT_MAX_RUNS) || 8);
    logSelfFinding_(hub, {
      priority: 'جدی', category: 'کد', key: 'night-starve',
      title: 'کارهای شبانه‌ای که حتی با ادامه‌ها هم نوبت نمی‌گیرند',
      detail: fa(bad.length) + ' کار دستِ‌کم ' + fa(need) + ' شبِ پیاپی، با ' +
              fa(max) + ' اجرای همان شب هم، اجرا نشد: ' + list,
      instruction: 'این یافته جای آن زنگ‌هایی است که نمی‌توانند به صدا ' +
                   'درآیند: `bridge-audit-idle` و `handout-viz-stuck` هر ' +
                   'دو درونِ بلوکی هستند که اجرا نمی‌شود. پس هر قابلیتی که ' +
                   'در فهرستِ بالاست را مرده فرض کن، نه کُند. یا بودجهٔ ' +
                   'کارِ شب (NIGHT_BUDGET_MS / NIGHT_MAX_RUNS) کم است، یا ' +
                   'یکی از بلوک‌های جلوتر بیش از سهمش می‌خورَد، یا این کار ' +
                   'باید زمان‌بندیِ خودش را داشته باشد. ترتیبِ بلوک‌ها در ' +
                   '`selfUpdateDaily` (بخشِ ۲۱) و نگهبانِ `nightHas_` را ببین.',
      owner: 'کد'
    });
  } catch (e) {
    try { logLine_('ثبتِ یافتهٔ گرسنگیِ کارِ شبانه ناموفق: ' + e.message); } catch (e2) {}
  }
}

/**
 * کارِ شبانه — به ترتیبِ اهمیت، نه به ترتیبِ تاریخِ افزوده‌شدن.
 *
 * ۱) داوریِ نصبِ دیشب (باید پیش از نصبِ امشب باشد، وگرنه دو نصب قاطی می‌شوند)
 * ۲) نصبِ کد — مهم‌ترین کارِ شب
 * ۳) خانه‌داریِ ارزان و کران‌دار
 * ۴) کارِ سنگین، هرکدام با نگهبانِ زمان
 */
/* ══ گشتن و آوردنِ موسیقی، و «سهمِ تضمینی»اش (۱۳.۲) ══
   ۲۶ اکتبر `music.seekLast`: «ran=false، وقتِ کارِ شبانه نماند». این بلوک پشتِ ده بلوکِ دیگر است؛ هر شبی که آن‌ها وقت را
   بخورند، بانک پر نمی‌شود — بی صدا و هر شب. حالا اگر دیشب گشتن اجرا نشد، امشب **پیش از** بلوک‌های سنگین می‌رود
   (`musicNightDue_`)، و جای همیشگی‌اش فقط وقتی کار می‌کند که امروز هنوز نرفته. */
function musicNightDue_() {
  try {
    var v = JSON.parse(props_().getProperty(PK.MUSIC_SEEK_LAST) || 'null');
    if (!v || !v.at) return false;
    if (String(v.at).slice(0, 10) === nowStr_().slice(0, 10)) return false;   // امروز رفته (یا رد شده)
    return v.ran === false && String(v.skip || '').indexOf('شنیده‌نشده') === -1;
  } catch (e) { return false; }
}
function musicNightToday_() {
  try {
    var v = JSON.parse(props_().getProperty(PK.MUSIC_SEEK_LAST) || 'null');
    if (!v || String(v.at || '').slice(0, 10) !== nowStr_().slice(0, 10)) return false;
    /* رفته، یا امشب یک بار وسطش کشته شد — دومی را همان شب دوباره امتحان نمی‌کنیم (فردا شب بدهی است و اول می‌رود). */
    return v.ran === true || String(v.skip || '').indexOf('کشته') !== -1;
  } catch (e) { return false; }
}
function musicNight_(what) {
  if (musicNightToday_()) return false;
  /* و **آوردن، وقتی انبارِ شنیده‌نشده پر است، اصلاً شروع نمی‌شود.**
     آوردنِ چیزی که نمی‌توانیم پخشش کنیم نه بانک را بهتر می‌کند نه عدد را —
     فقط هر دو را بدتر می‌کند، و از بیرون شبیهِ «داریم کار می‌کنیم» است. */
  var mUnheard = 0;
  try { mUnheard = Number((musicStatus_() || {}).unheard) || 0; } catch (eMu) {}
  /* رهاشده‌ها (مدل چهار بار نشنیدشان) جلوی آوردنِ قطعهٔ تازه را نمی‌گیرند (۸.۵۴):
     تا ۸.۵۳ اگر انبار از سقف بالا بود و بخشی از آن هرگز شنیده نمی‌شد، بانک برای
     همیشه نه شنیده می‌شد نه پُر — قفلی که از بیرون فقط «۷۱ شنیده‌نشده» بود. */
  try {
    var wSk = JSON.parse(props_().getProperty(PK.MUSIC_REHEAR_LAST) || 'null');
    /* ۲۳.۴: شاهدی که شناسه دارد از خودِ `unheard` کم شده (`musicStatus_`)؛ دوباره کم نمی‌شود. */
    if (wSk && !wSk.skippedIds && Number(wSk.skipped) > 0) mUnheard = Math.max(0, mUnheard - Number(wSk.skipped));
  } catch (eSk) {}
  var mStop = Math.max(1, Number(CFG.MUSIC_UNHEARD_STOP) || 25);
  /* ۱۲.۸: نتیجهٔ گشتنِ هر شب در `_STATUS.json` (`music.seekLast`) — «چرا چیزی نیامد» تا امروز هیچ ردی نداشت. */
  var mLog = { at: nowStr_(), ran: false, skip: '', why: '', slots: [], looked: 0, added: 0, notes: [], fetch: null };
  if (mUnheard >= mStop) {
    mLog.skip = mUnheard + ' قطعهٔ شنیده‌نشده (سقف ' + mStop + ')';
    logLine_('آوردنِ موسیقی امشب رد شد: ' + mUnheard + ' قطعهٔ شنیده‌نشده در بانک ' +
             '(سقف ' + mStop + '). اول همان‌ها شنیده می‌شوند.');
  } else if (nightHas_(90000, what)) {
    mLog.ran = true;
    /* ۱۳.۲: سهمِ زمان از **باقی‌ماندهٔ همین اجرا**، نه از عددهای ثابت: نگهبان ۹۰ ثانیه می‌خواست ولی گشتن تا ۶۰ و آوردن تا
       ۱۵۰ ثانیه می‌توانست بخورد — ۲۱۰ ثانیه پشتِ دری که ۹۰ را می‌سنجید، یعنی کشته‌شدن سرِ شش دقیقه و ردشدنِ بلوک در اجرای بعد. */
    var mLeft = Math.max(20000, nightLeft_() - 15000);
    try {
      var miss = musicThinSlots_();
      // کمبودی نبود یعنی «پوشش کامل است»، نه «کار تمام است». بانکی که همهٔ
      // قطعه‌هایش ده بار پخش شده‌اند، برای شنونده همان بانکِ خالی است. پس
      // شبی که کمبودی نیست، سراغِ فرسوده‌ترین خانواده می‌رویم.
      var why = 'کمبود';
      if (!miss.length) { miss = musicRotateSlots_(); why = 'چرخش'; }
      mLog.why = why; mLog.slots = miss.slice(0, 6);
      if (miss.length) {
        logLine_('گشتنِ موسیقی (' + why + '): ' + miss.join('، '));
        var sk = musicSeek_(miss, false, { ms: Math.min(Number(CFG.MUSIC_SEEK_MS) || 60000, Math.round(mLeft * 0.4)) }) || {};
        mLog.looked = Number(sk.looked) || 0; mLog.added = Number(sk.added) || 0;
        mLog.notes = (sk.notes || []).slice(0, 4).map(function (x) { return String(x).slice(0, 140); });
      }
    } catch (eMS) { mLog.notes.push('خطا: ' + String(eMS.message).slice(0, 140)); logLine_('گشتنِ موسیقی انجام نشد: ' + eMS.message); }
    try { var fr = musicFetch_({ budget: Math.max(20000, Math.min(Number(CFG.MUSIC_FETCH_BUDGET_MS) || 150000, nightLeft_() - 15000)) }) || {}; mLog.fetch = { read: Number(fr.read) || 0, added: Number(fr.added) || 0, failed: Number(fr.failed) || 0 }; }
    catch (eMF) { mLog.notes.push('آوردن: ' + String(eMF.message).slice(0, 140)); logLine_('آوردنِ موسیقی انجام نشد: ' + eMF.message); }
  } else if (_nightNo === 'done') {
    return false;                 // اجرای پیشینِ امشب انجامش داد — شاهدش را بازنویسی نکن
  } else if (_nightNo === 'killed') {
    mLog.skip = 'اجرای پیشینِ امشب وسطِ همین بلوک کشته شد (شش دقیقه)';
  } else {
    mLog.skip = 'وقتِ این اجرا تمام شد — در اجرای ادامهٔ همین شب';
  }
  try { props_().setProperty(PK.MUSIC_SEEK_LAST, JSON.stringify(mLog).slice(0, 4000)); } catch (eMl) {}
  return mLog.ran;
}

function selfUpdateDaily() {
  /* شاهدِ اجرا (۸.۱۱): مهر **پیش از** کار، تا از کشته‌شدنِ اجرا جان
     به در ببرد — ۷.۴۴، این بار برای همهٔ تریگرها نه فقط شبانه.
     `finally` پایانِ تمیز را تضمین می‌کند؛ کشته‌شدنِ سرِ شش دقیقه را
     نه — و دقیقاً همان حالتی است که این شاهد برایش ساخته شده. */
  runEnter_('selfUpdateDaily');
  try {
  var night = nightBegin_();
  /* نگهبانِ ادامه **پیش از** هر کار (۸.۵۳) — حتی پیش از داوری و نصب، چون
     ۶ اکتبر اجرای اول در همان بخش کشته شد. */
  nightGuardArm_(night);
  if (!night.first) {
    logLine_('کارِ شبانه: ادامهٔ همین شب (اجرای ' + (night.runs + 1) +
             ') — از «' + (_nightKiller ? 'پس از ' + _nightKiller : (_nightSkipTo || 'آغازِ بلوک‌های سنگین')) +
             '»' + (night.resumed ? '؛ اجرای پیشین کشته شده بود' : '') + '.');
  }
  var installed = { ok: false };
  if (night.first) {
  nightAtSave_(NIGHT_FIRST_AT_);   // ضربانِ بخشِ نخست (۸.۵۳)

  // ۱) داوریِ تعویضِ دیشبِ خودِ موتور — پیش از هر نصبِ تازه، وگرنه نصبِ امشب
  // با تعویضِ دیشب قاطی می‌شود و معلوم نیست کدام تولید را خوابانده.
  try { engVerdict_(); } catch (eEV) { logLine_('داوریِ کدِ موتور ناموفق: ' + eEV.message); }

  // ۲) نصبِ کد. تا ۵٫۶۷ این آخرین خطِ تابع بود و هر شب پشتِ سرِ گشتنِ
  // موسیقی و دانلود و پویش و داوریِ محتوا می‌ایستاد — یعنی شبی که آن‌ها
  // طول می‌کشیدند، کدِ تازه اصلاً نصب نمی‌شد و هیچ خطایی هم بلند نمی‌شد.
  try { installed = selfUpdateStep(false); }
  catch (e) { logLine_('نصبِ خودکارِ کد ناموفق: ' + e.message); }

  // ۳) خانه‌داری: ارزان، کران‌دار، و هرکدام یک وعده به صاحبِ برنامه.
  try { outReadmeSync_(); } catch (eRM) { logLine_('نقشهٔ پوشه تازه نشد: ' + eRM.message); }
  /* دستورهای تازه از ریپو. **پیش از** promptPrune_ و promptFreshNag_، وگرنه
     نسخه‌ای که همین حالا آمده تا فردا شب نه بایگانی‌کننده می‌بیندش و نه
     یادآور — یعنی موتور همان شب بابتِ دستوری که خودش تازه آورده، هشدار
     می‌دهد. */
  try { promptSyncFromRepo_(); }
  catch (ePS) { logLine_('دستورهای تازه از ریپو نیامدند: ' + ePS.message); }
  try { pruneReportArchive_(); } catch (ePA) {}
  /* و هرسِ ردیف‌های کهنهٔ خودِ تب (۶٫۸۶) — کنارِ بقیهٔ خانه‌تکانی، نه پشتِ
     نگهبانِ بودجه: یک بازخوانیِ تب است و اگر جا نیفتد، صف همان می‌مانَد که
     امروز هست، یعنی ۶۵ ردیفی که هیچ درِ خروجِ خودکاری ندارند. */
  try { reportStale_(getHub_()); } catch (eRS) { logLine_('هرسِ ردیف‌های کهنه نشد: ' + eRS.message); }
  try { promptPrune_(); } catch (ePP) {}
  // هرسِ پرونده‌های غنی‌سازی. تا ۵٫۵۰ این تابع نوشته شده بود ولی هیچ‌جا صدا
  // زده نمی‌شد — یعنی «ده روز و پاک می‌شوند» که در نقشهٔ پوشه نوشته بودیم
  // هرگز اتفاق نمی‌افتاد و ریشه آرام‌آرام پر می‌شد، درست مثل گزارش‌ها.
  try { pruneEnrichFiles_(); } catch (ePE) {}
  // و وارسیِ تازگیِ دستورها — هر شب، تا انجام شود.
  try { promptFreshNag_(); } catch (ePF) {}
  // نمونهٔ روزانهٔ شمارنده‌ها، پس از داوری تا ترازوی امروز نمونهٔ دیروز باشد.
  try { engHeartbeat_(); } catch (eHB) {}
  // جدولِ «صداها»: ردیفِ بذر یک بار ساخته می‌شود و **خاموش** است. خبرش
  // یک بار می‌رود، وگرنه ردیفی در یک تبِ تازه را کسی پیدا نمی‌کند —
  // همان درسِ «چیزی که فقط در یک شیت زندگی کند، دیده نمی‌شود».
  try {
    if (personaSeed_()) {
      // ══ چرا اینجا نمی‌نویسد «روشنش کن» ══
      // نیمی از کار آماده است (شیوهٔ خواندن) و نیمِ دیگر نه (رنگِ صدا،
      // که بیرون از موتور اجرا می‌شود). صاحبِ برنامه صریح گفت:
      // «شیوهٔ خواندنِ رضوی روی صدای جمینای بی‌معنی است.» دعوت به
      // روشن کردنِ زودهنگام، همان «دستورِ کهنه»ای می‌شود که این
      // مخزن یک بخشِ کامل دربارهٔ آن دارد — با این تفاوت که از روزِ
      // اول کهنه است.
      mailQueue_('صدای تازه در جدولِ «صداها» — فعلاً خاموش بماند',
                 'ردیفِ «بهروز رضوی» در تبِ «صداها» ساخته شد و ' +
                 '**خاموش** است. همین درست است: این ردیف فقط شیوهٔ ' +
                 'خواندن را عوض می‌کند (مکث و کشش و دامنه)، نه رنگِ ' +
                 'صدا را. رنگِ صدا بیرون از موتور اجرا می‌شود و پلش ' +
                 'هنوز ساخته نشده. تا آن وقت روشنش نکنید؛ خبرش ' +
                 'داده می‌شود.');
    }
  } catch (ePS) { logLine_('بذرِ جدولِ صداها ناموفق: ' + ePS.message); }

  // ۴) کارِ سنگین. هرکدام فقط اگر وقتش باشد؛ وگرنه صریح گزارش می‌شود و
  // فردا شب نوبتش می‌رسد. نبودنِ یک شبِ این‌ها هزینه‌ای ندارد؛ نبودنِ نصب
  // و خانه‌داری دارد.
  if (nightHas_(60000, 'وارسی و چرخهٔ اسکریپت‌های منبع')) {
    var srcAudit = null;
    try { srcAudit = auditSourceScripts(); } catch (eSS) {}
    try { srcNightly_(srcAudit); }
    catch (eSN) { logLine_('چرخهٔ تحلیلگرهای منبع ناموفق: ' + eSN.message); }
  }

  // بانکِ موسیقی: فایلِ تازه‌ای که کاربر در پوشه گذاشته، شبانه دیده و
  // برچسب‌گذاری می‌شود. ترتیبِ درونی مهم است: اول آوردن، بعد پویش —
  // برعکسش یعنی هر فایل یک شب دیر وارد بانک می‌شود.
  // ردهای ناحقِ نسخه‌های پیش — یک بار، پیش از گشتن، تا همان شب آورده شوند
  try { musicUnblock_(); } catch (eUB) {}
  // یکی‌کردنِ نسخه‌های هم‌نامِ _MUSIC-FEED.json — بی‌قیدوشرط، حتی وقتی
  // بانک پر است و امشب فچ/سیک چیزی برای نوشتن ندارند (۶٫۹۶).
  try { musicFeedDedup_(); } catch (eFD) {}

  }   // ── پایانِ کارهای ارزان؛ این‌ها فقط در نخستین اجرای هر شب می‌دوند ──
  // تریگرهای یک‌بارمصرفِ جامانده، پیش از آنکه ادامهٔ قسمتِ صبح به سقفِ بیست بخورد (۱۷.۳)؛
  // بیرونِ «نخستین اجرا» تا شبِ نصبِ خودش هم بدود. ارزان است: یک فهرستِ تریگر.
  try { trigMakeRoom_(); } catch (eTR) {}

  /* ۱۳.۲: دیشب گشتنِ موسیقی اجرا نشد ⇒ امشب پیش از همهٔ بلوک‌های سنگین (بیرون از «نخستین اجرا»، تا شبِ نصب و اجرای ادامه هم برسد). */
  if (musicNightDue_()) musicNight_('گشتن و آوردنِ موسیقی (بدهیِ دیشب)');

  /* ══ گویندهٔ تازه (بخشِ ۳۳) — و چرا از بلوکِ «نخستین اجرا» بیرون آمد (۷٫۲۹) ══

     ۲۱ سپتامبر، نخستین استفادهٔ واقعیِ این بخش: صاحبِ برنامه ساعت ۲۲:۲۳
     پوشهٔ «محمد تقی پور گلدوز» را با ۲۷ فایلِ mp3 (~۹۷ مگابایت) گذاشت.
     کارِ شبانه ۰۲:۳۰ دوید و `_VOICE-QUEUE.json` **دست نخورد**. هیچ خطایی
     هم بلند نشد.

     علت ساختاری بود، نه کدِ بخشِ ۳۳: همان شب نسخهٔ ۷٫۲۷ نصب شد. اجرای
     **اول** با کدِ قدیمی (۷٫۱۶) دوید — کدی که اصلاً بخشِ ۳۳ نداشت — و
     `afterCodeSwap` اجرای دومی با کدِ تازه به راه انداخت. در آن اجرا
     `night.first` دیگر **false** بود، پس کلِ بلوکِ «کارهای ارزان» رد شد و
     `vintNightly_` هرگز صدا زده نشد. نتیجه: شبی که نسخهٔ تازه‌ای نصب
     می‌شود، هر کارِ تازه‌ای که داخلِ آن بلوک باشد **آن شب اصلاً اجرا
     نمی‌شود** — دقیقاً شبی که تازه آمده است.

     این همان شکلِ آشناست، یک لایه بالاتر: نگهبان درست بود، آستانه درست
     بود، و مسیری که باید موفق می‌شد تا اجرا اتفاق بیفتد، وجود نداشت.

     بیرون آوردنش امن است چون `vintNightly_` **idempotent** است: صف را با
     rev بالاتر دوباره می‌نویسد و هیچ چیزی را دو بار نمی‌سازد. و
     `_nightSkipTo` جلوی تکرارِ بی‌جا در همان شب را می‌گیرد. `srcNightly_`
     عمداً داخل ماند — آن نصب می‌کند، و نصبِ دوباره بی‌خطر نیست.

     و **پیش از** کارهای سنگین، چون پاسخِ اکشن اگر امشب خوانده نشود،
     فردا شب دو برابر عقب است. */
  /* ══ آیا گزارشِ روزانه رفت؟ (۷٫۶۳) ══
     بیرونِ بلوکِ «نخستین اجرا» به همان دلیلِ ۷٫۲۹، و **بی نگهبانِ زمان**:
     دو خواندنِ Properties و یک نگاه به `health` که همین حالا در دست است.
     اگر پشتِ `nightHas_` می‌نشست، شبی که وقت کم می‌آید هم شبی است که
     «هیچ گزارشی نرفته» باید گفته شود — و همان شب ساکت می‌ماند.
     و قرینه‌اش: `healthCheck` خبرِ مرگِ شبانه را می‌دهد (`nightDeath_`)،
     شبانه خبرِ مرگِ سلامت را. هیچ‌کدام شاهدِ خودش نیست. */
  try { healthDeadCheck_(null); }
  catch (eHD) { logLine_('وارسیِ سکوتِ گزارشِ روزانه ناموفق: ' + eHD.message); }

  /* آزمونِ مدلِ صوتی (۸.۳۹) — درِ دوم کنارِ `healthCheck`، بی نگهبانِ زمان
     چون فقط Properties می‌خوانَد و یک تریگرِ یک‌باره می‌سازد؛ خودِ آزمون
     در اجرای جداست. سنجاقی که امشب رفته باشد، تا ۱۰ صبح منتظر نمی‌مانَد. */
  try { ttsAuditArm_(); }
  catch (eTA) { logLine_('زمان‌بندیِ آزمونِ مدلِ صوتی ناموفق: ' + eTA.message); }

  if (nightHas_(25000, 'گویندهٔ تازه')) {
    try { vintNightly_(false); }
    catch (eVI) { logLine_('دورِ گویندگانِ تازه ناموفق: ' + eVI.message); }
  }

  /* پلِ رنگِ صدا — همان دلیلِ بالا: پاسخی که امشب برداشته نشود، فردا شب
     دو برابر عقب است. و ارزان است: خواندنِ یک نقشه و یک صف، بی هیچ
     پردازشِ صوتی (آن بیرون اتفاق می‌افتد). */
  if (nightHas_(25000, 'پلِ رنگِ صدا')) {
    try { vbrNightly_(null); }
    catch (eVB) { logLine_('دورِ پلِ صدا ناموفق: ' + eVB.message); }
  }

  /* ══ سنجهٔ محتوا، پیش از کارهای اختیاری (۶٫۳۳) ══
     ۶٫۳۲ این بند را از پشتِ «مرورِ بزرگ» جلو آورد و درست بود، ولی کافی
     نبود: هنوز پشتِ گشتنِ موسیقی (۹۰ ثانیه)، پویش و بازبینیِ شنیداریِ بانک
     (۷۵ ثانیه) و انتشارِ یوتیوب می‌نشست. صفِ داوری هر روز دو تا رشد می‌کند
     و از ۲۵ اوت از ۴ به ۶ رسیده بود — یعنی سه شبِ پیاپی اصلاً نرسید.

     قاعده‌اش ساده است و در CLAUDE.md هم هست: **کاری که صفش هر روز رشد
     می‌کند، جلوتر از کاری می‌آید که خودش می‌گوید «امشب نشد، فردا».**
     پرکردنِ بانکِ موسیقی و بازشنیدنش دقیقاً از آن جنس‌اند؛ داوریِ قسمتِ
     امشب نیست. هزینه‌اش هم کران دارد: `AUDIT_MAX_PER_RUN` سه قسمت. */
  if (nightHas_(45000, 'سنجهٔ محتوا')) {
    try { auditRun_(0, Date.now() + (Number(CFG.AUDIT_RUN_MS) || 38000)); }
    catch (eCA) { logLine_('سنجهٔ محتوا اجرا نشد: ' + eCA.message); }
    try { auditPrune_(); } catch (eCP) {}
  }

  /* ══ بازبینیِ شنیداری **پیش از** گشتن و آوردن (۸.۰۳) ══
   * تا ۸.۰۲ ترتیب برعکس بود: اول قطعهٔ تازه می‌آمد، بعد اگر وقت می‌مانْد
   * نامعلوم‌ها شنیده می‌شدند. یعنی چیزی که بانک را **بزرگ** می‌کند مقدم بود
   * بر چیزی که بانک را **قابلِ استفاده** می‌کند. سنجیده شد: ۲۹ سپتامبر ۶۲
   * شنیده‌نشده، ۳۰ سپتامبر ۶۸ — عدد فقط بالا می‌رفت.
   * قطعه‌ای که مدل نشنیدش هرگز پخش نمی‌شود (۵٫۶۵/۷٫۶۸، و آن مرز درست است)،
   * پس هر شبی که این بلوک اجرا نشود، یک شبِ دیگر با قسمت‌های بی‌آغاز و
   * بی‌پایان است — که صاحبِ برنامه با گوشش شنید و گزارش کرد. */
  if (CFG.MUSIC_REHEAR !== false && nightHas_(45000, 'بازبینیِ شنیداریِ نامعلوم‌ها')) {
    try {
      var rh = musicRecheck_(null, { onlyUnknown: true,
                 cap: Math.max(1, Number(CFG.MUSIC_REHEAR_MAX) || 3),
                 budgetMs: 90000 });
      if (rh && (rh.heard || rh.moved || rh.tried)) {
        logLine_('بازبینیِ شنیداری: ' + (rh.heard || 0) + ' تأیید، ' +
                 (rh.moved || 0) + ' کنار گذاشته، ' + (rh.tried || 0) +
                 ' بار مدل جواب نداد.');
      }
      /* شاهد، همان شکلِ اجرای جدا (۸.۵۴) — خطِ روزانه از همین می‌خوانَد. `skipped`
         را فقط وقتی می‌نویسد که این اجرا کلِ صف را دیده، وگرنه شمارِ رهاشده‌ها
         از اجرای جدا کم‌شماری می‌شد. */
      musicRehearNight_(rh);
    } catch (eRH) { logLine_('بازبینیِ شنیداری انجام نشد: ' + eRH.message); }
  }

  musicNight_('گشتن و آوردنِ موسیقی');
  /* ۱۳.۲: شبه‌علم هرگز «آموزشیِ مطمئن» نمی‌ماند — ردیف‌هایی که پیش از این نسخه داوری شدند هم (یک خواندنِ رجیستری). */
  if (nightHas_(15000, 'نشانِ شبه‌علم')) { try { judgePseudoSweep_(); } catch (ePs) { logLine_('نشانِ شبه‌علم: ' + ePs.message); } }
  // پویش جداست: ارزان‌تر از آوردن است و فایلی که کاربر دستی گذاشته را هم
  // می‌بیند، پس حتی در شبِ شلوغ هم ارزشِ تلاش دارد.
  if (nightHas_(30000, 'پویش و برچسبِ بانکِ موسیقی')) {
    try { musicScan_(); musicAutoTag_(); try { musicLicenseCount_(); } catch (eLc) {} }
    catch (eMU) { logLine_('پویشِ شبانهٔ موسیقی ناموفق: ' + eMU.message); }
  }

  /* ── تورِ ایمنیِ جزوه ──
   * جزوه معمولاً در پایانِ خودِ قسمت ساخته می‌شود. این‌جا فقط بدهیِ باقی‌مانده
   * پرداخت می‌شود: قسمتی که وقتِ اجرایش نرسیده بود، یا شبی که مدل جواب نداد.
   * بی این، «به‌روزرسانی با هر تولید» به یک وعده تبدیل می‌شد که هر بار که
   * اجرا شلوغ بود، بی‌صدا شکسته می‌شد. */
  /* ۱۸۰ ثانیه، نه ۶۰ (۸.۷۲): یک درسِ آئودی (۱۸ فصل) خودش دو سه دقیقه مدل می‌خواهد، و
     شبِ ۱۱ اکتبر همین بلوک با ۶۰ ثانیهٔ تضمینی وارد شد، دو درس را پشتِ‌هم و بی سقفِ زمان
     ساخت و اجرا را سرِ شش دقیقه کشت — جزوه همان شب عقب ماند. */
  if (CFG.HANDOUT_ENABLED !== false && nightHas_(Number(CFG.HANDOUT_NIGHT_NEED_MS) || 180000, 'جزوهٔ مجموعه‌ها')) {
    /* کاوشِ گذشته اول، و ارزان: هیچ فراخوانِ مدلی ندارد و مکان‌نما دارد، پس
       هر شب چند مجموعه جلو می‌رود تا همه دیده شوند. بی این، جزوه فقط از
       نصبِ ۵٫۸۵ به بعد را می‌شناخت و درس‌های گذشته هرگز وارد نمی‌شدند. */
    try {
      var bf = handoutBackfill_(Number(CFG.HANDOUT_SCAN_MAX) || 25);
      if (bf.queued) {
        logLine_('جزوه: ' + bf.queued + ' درسِ گذشته از ' + bf.series +
                 ' مجموعه به صف رفت.');
      }
    } catch (eBf) { logLine_('کاوشِ قسمت‌های گذشتهٔ جزوه انجام نشد: ' + eBf.message); }
    try {
      /* درسِ دوم فقط وقتی شروع می‌شود که پس از اولی هنوز جای یک درسِ کامل هست؛ «دستِ‌کم
         یکی» را خودِ handoutRunDue_ تضمین می‌کند. بودجهٔ ۱ یعنی «فقط همان یکی». */
      var hdBudget = Math.max(1, nightLeft_() - (Number(CFG.HANDOUT_NIGHT_NEED_MS) || 180000));
      var hd = handoutRunDue_(Math.max(1, Number(CFG.HANDOUT_MAX_PER_RUN) || 2), hdBudget);
      if (hd.tried) {
        logLine_('جزوهٔ شبانه: ' + hd.done + ' به‌روز شد، ' + hd.left + ' در صف' +
                 (hd.notes.length ? ' — ' + hd.notes.join(' · ') : '') + '.');
      }
    } catch (eHd) { logLine_('جزوهٔ شبانه اجرا نشد: ' + eHd.message); }
    /* مهاجرتِ یک‌بارهٔ عنوانِ فصل‌ها. خودش را که تمام شد خاموش می‌کند، پس
       بارِ همیشگی نیست؛ ولی تا تمام نشده هر شب چند مجموعه جلو می‌رود.
       آخرِ بلوک است تا اگر بودجه ته کشید، چیزی که واقعاً درس وارد می‌کند
       قربانیِ یک اصلاحِ آرایشی نشود. */
  }

  /* ══ چرا این دو از دلِ بلوکِ جزوه بیرون آمدند (۶٫۹۰) ══
     تا امروز هر دو **داخلِ** همان `if` بودند، یعنی نگهبانِ زمانشان بعد از
     کاوشِ ۲۵ مجموعه و دو فراخوانِ مدل سنجیده می‌شد — و تقریباً هیچ‌وقت
     ۶۰ ثانیه نمانده بود. نتیجه: «نمودارهای جزوه: هنوز دوری اجرا نشده»،
     روزها، به‌عنوان یک جملهٔ خنثی در گزارش.
     بدتر: چون تودرتو بودند، شبی که بلوکِ بیرونی هم جا نمی‌شد، نگهبانشان
     اصلاً **سنجیده نمی‌شد** — پس نه اجرا می‌شدند، نه گرسنگی‌شان شمرده
     می‌شد. حالا هم‌ترازِ بقیه‌اند و شمارندهٔ گرسنگیِ ۶٫۸۹ می‌بیندشان. */

  /* جبرانِ نمودار برای درس‌های قبلی — خواستهٔ صریح: «برای درس‌های قبلی هم
     حتماً باید این انجام بشه». مکان‌نما دارد و هر شب چند فراخوان. */
  if (CFG.HANDOUT_ENABLED !== false && nightHas_(60000, 'نمودارهای جزوه')) {
    try { handoutVizSweep_(Number(CFG.HANDOUT_VIZ_SWEEP) || 6, 120000); }
    catch (eVz) { logLine_('جاروی نمودارهای جزوه ناموفق: ' + eVz.message); }
  }
  if (CFG.HANDOUT_ENABLED !== false && nightHas_(30000, 'مرتب‌سازیِ عنوانِ فصل‌های جزوه')) {
    try {
      var rt = handoutRetitle_(12, 45000);
      if (rt.titles) {
        mailQueue_('جزوه', 'عنوانِ فصل‌های کهنه مرتب شد',
                   rt.titles + ' عنوانِ فصل در ' + rt.series + ' مجموعه از پیشوندِ ' +
                   '«فصل N:» پاک شد و فهرست‌شان از نو ساخته شد.' +
                   (rt.names.length ? '\n' + rt.names.slice(0, 6).join(' · ') : ''));
      }
    } catch (eRt) { logLine_('مرتب‌سازیِ عنوانِ فصل‌ها انجام نشد: ' + eRt.message); }
  }

  /* گذشته‌نگرِ نسبت‌های خالی در سیاههٔ ارجاع‌ها (۷٫۱۹) — همان جایگاهِ
     مرتب‌سازیِ عنوان‌ها: یک اصلاحِ ارزانِ گذشته‌نگر، پیش از کارهای سنگین. */
  /* ══ اثر انگشتِ معنایی (بخشِ ۳۵) ══
     پشتِ `nightHas_` مثلِ هر چیزِ دیگری که به شبانه اضافه می‌شود — قاعدهٔ
     ۵٫۶۸ استثنا ندارد. و **پس از** خانه‌داری، چون یک شب دیر ساخته شدنِ
     بردارها هزینه‌ای ندارد ولی یک شب نصب‌نشدنِ کد دارد.

     بودجه‌اش از همه بیشتر است چون کارِ واقعی می‌کند: تا ۱۲۰۰ ردیف، هر
     دسته یک فراخوانِ شبکه. مکان‌نما دارد، پس شبی که جا نشود فردا از
     همان‌جا ادامه می‌دهد — و شمارندهٔ گرسنگیِ ۶٫۸۹ می‌بیندش اگر هرگز
     نوبتش نرسد. */
  /* نگهبانش بزرگ است، عمداً — ولی نه بزرگ‌تر از کلِ بودجه (۷٫۳۰).
     ۷٫۲۸ این عدد را به ۳۰۰۰۰۰ رساند تا «در نخستین اجرای هر شب تقریباً
     هیچ‌وقت رد نشود»، بی‌آنکه بسنجد کلِ `NIGHT_BUDGET_MS` خودش فقط
     ۲۷۰۰۰۰ است. یعنی از همان شبِ نصب، `nightLeft_()` هرگز نمی‌توانست به
     ۳۰۰۰۰۰ برسد — نه امشب، نه هیچ شبِ دیگر — و `nightHas_` همیشه false
     برمی‌گرداند. چون این گیت اولین‌بار `_nightMore` را می‌نشاند، هر
     بلوکِ بعدی (از جمله `گذشته‌نگرِ نسبتِ ارجاع‌ها`ی همین شب) هم بی‌صدا
     رد می‌شد — نه فقط اثر انگشت. ۲۳۰۰۰۰ همان عددی است که در ۷٫۲۷ واقعاً
     کار می‌کرد و هنوز حاشیهٔ کافی روی بودجهٔ کارِ درونی (`EMB_BUDGET_MS`
     ۲۰۰۰۰۰) دارد. `run_oneshot_test.js` ۳۳ اکنون هر عددِ `nightHas_` را
     از رویِ خودِ کد استخراج می‌کند و مطمئن می‌شود هیچ‌کدام از
     `NIGHT_BUDGET_MS` بزرگ‌تر نیست — تا نگهبانِ بعدی هم همین اشتباه را
     نسازد. */
  if (CFG.EMB_ON !== false && nightHas_(230000, 'اثر انگشتِ معنایی')) {
    try { embNightly_(); }
    catch (eEm) { logLine_('دورِ اثر انگشتِ معنایی ناموفق: ' + eEm.message); }
  }

  if (CFG.BRIDGE_ENABLED !== false && nightHas_(30000, 'گذشته‌نگرِ نسبتِ ارجاع‌ها')) {
    try {
      var bf = bridgeRelationBackfill_(Number(CFG.BRIDGE_RELFIX_MAX) || 24, 8192);
      if (bf.fixed) {
        mailQueue_('ارجاع', 'نسبتِ ' + bf.fixed + ' ارجاعِ گذشته پر شد',
                   bf.fixed + ' ردیف از ' + bf.gap + ' ردیفِ خالیِ دیده‌شده در سیاههٔ ' +
                   '«ارجاع‌های میان‌مجموعه‌ای» حالا نسبتِ واقعی دارند؛ جزوه‌ها با ' +
                   'جاروی شبانهٔ خودشان به‌روز می‌شوند.');
      }
    } catch (eBf) { logLine_('گذشته‌نگرِ نسبتِ ارجاع‌ها انجام نشد: ' + eBf.message); }
  }

  /* داوریِ تعویضِ مدل — پیش از کارِ سنگین، چون ارزان است و اگر مدلِ تازه
     بدتر بوده، بهتر است همین امشب برگردد نه فردا شب. */
  try {
    var mv = modelVerdict_();
    if (mv.ran) {
      logLine_('داوریِ مدل: ' + mv.verdict + ' — ' + mv.why);
      if (mv.verdict === 'بدتر') {
        mailQueue_('model', 'مدلِ تازه بدتر بود و برگشت خورد',
          mv.why + '. مدل به فهرستِ ردشده‌ها رفت و دیگر انتخاب نمی‌شود.');
      }
    }
  } catch (eMv) { logLine_('داوریِ مدل نشد: ' + eMv.message); }

  /* ── انتشار در یوتیوب ──
   * پس از جزوه و پیش از سنجهٔ محتوا، و پشتِ نگهبانِ زمانِ خودش. آپلود
   * سنگین است (چند ده مگابایت در هر ویدئو)، پس سقفِ کوچک و بودجهٔ صریح
   * دارد: هر شب چند تا، نه همه. کاوشِ گذشته مکان‌نما دارد و ارزان است. */
  if (CFG.YT_ENABLED !== false && nightHas_(60000, 'انتشار در یوتیوب')) {
    try {
      var yb = ytBackfill_(Number(CFG.YT_BACKFILL_WALK) || 12);
      if (yb.queued) logLine_('یوتیوب: ' + yb.queued + ' قسمتِ گذشته به صف رفت.');
    } catch (eYb) { logLine_('کاوشِ قسمت‌های گذشته برای یوتیوب نشد: ' + eYb.message); }
    /* برداشتِ ویدئوهای آماده **پیش از** آپلود: ویدئویی که امشب رسیده باید
       همین امشب منتشر شود، نه فردا شب. */
    /* ══ بودجه از واقعیت گرفته می‌شود، نه از عدد ثابت (۶٫۷) ══
     * `nightHas_(60000)` یعنی «دستِ‌کم یک دقیقه مانده» — و بعد یک کارِ
     * ۱۵۰ثانیه‌ای شروع می‌شد. گوگل اجرا را در شش دقیقه **بی هیچ خطایی**
     * می‌کشد، پس نتیجه‌اش یک شبِ نیمه‌کاره بود که هیچ‌جا ثبت نمی‌شد. حالا هر
     * گام سهمِ خودش را از آنچه *واقعاً* مانده می‌گیرد. */
    var ytLeft = function () { return Math.max(0, nightLeft_()); };
    try {
      var yc = ytRenderCollect_(Math.min(Number(CFG.YT_COLLECT_MS) || 120000,
                                         Math.max(20000, ytLeft() - 90000)));
      if (yc.got) logLine_('یوتیوب: ' + yc.got + ' ویدئوی آماده از ریپو برداشته شد.');
    } catch (eYc0) { logLine_('برداشتِ ویدئوهای آماده نشد: ' + eYc0.message); }
    try {
      var yr = ytRunDue_(Number(CFG.YT_MAX_PER_RUN) || 2,
                         Math.min(Number(CFG.YT_MS) || 150000,
                                  Math.max(20000, ytLeft() - 60000)));
      if (yr.tried || yr.waiting || yr.busy) {
        /* ۲۲.۵: «منتظرِ ویدئو» برای هر انتظاری نوشته می‌شد — دو شب برای قسمتی که نگه داشته شده بود، نه منتظرِ ویدئو. */
        logLine_('یوتیوبِ شبانه: ' + yr.done + ' منتشر شد، ' + yr.waiting + ' منتظر، ' + yr.left + ' در صف.' +
                 ((yr.waiting || yr.busy) && yr.notes && yr.notes.length ? ' — ' + yr.notes.slice(0, 3).join(' · ').slice(0, 300) : ''));
      }
    } catch (eYr) { logLine_('انتشارِ شبانهٔ یوتیوب نشد: ' + eYr.message); }
    try { if (ytLeft() > 40000) ytPlaylistSync_(Math.min(45000, ytLeft() - 25000)); } catch (eYp) {}
    try { if (ytLeft() > 45000) ytPlDescSync_(Math.min(40000, ytLeft() - 35000)); } catch (eYpd) { logLine_('توضیحِ پلی‌لیست‌ها نشد: ' + eYpd.message); }
    try { if (ytLeft() > 35000) ytChannelSync_(false); } catch (eYc) {}
    /* ویدئوهایی که به‌خاطرِ نشتی در unlisted مانده‌اند — تنها راهِ دیگرشان
       دکمهٔ دستیِ منو بود که کسی نمی‌زند (۷٫۱۴). */
    try {
      if (ytLeft() > 25000) ytRedoStuckNightly_(Math.min(30000, ytLeft() - 15000));
    } catch (eYd) { logLine_('دوباره‌سنجیِ ویدئوهای unlisted نشد: ' + eYd.message); }
    /* بازخورد: چه دیده شد، چه پسند خورد، چه کامنتی آمد. هر ~۲۰ ساعت، و
       آخرِ صف چون هیچ چیزی به آن وابسته نیست — ولی نتیجه‌اش فردا در
       پرامپتِ عنوانِ قسمتِ بعدی می‌نشیند. */
    try {
      if (CFG.YT_STATS !== false && ytStatsDue_() && ytLeft() > 30000) {
        var ystat = ytStatsRun_(Math.min(Number(CFG.YT_STATS_MS) || 60000,
                                         Math.max(15000, ytLeft() - 15000)));
        if (ystat.videos) {
          logLine_('بازخوردِ یوتیوب: ' + ystat.videos + ' ویدئو، ' +
                   ystat.newViews + ' نمایشِ تازه، ' + ystat.comments + ' کامنتِ تازه.');
        }
      }
    } catch (eYst) { logLine_('بازخوردِ یوتیوب گرفته نشد: ' + eYst.message); }
    /* ۹.۱۳: «چرا» — ماندگاری، منبعِ بیننده، کلیک روی کاور. */
    try {
      if (CFG.YT_ANALYTICS !== false && ytaDue_() && ytLeft() > 25000) {
        var yga = ytaRun_(Math.min(Number(CFG.YTA_MS) || 60000, Math.max(15000, ytLeft() - 15000)));
        if (!yga.ok && yga.why) logLine_('آمارِ رشدِ یوتیوب: ' + yga.why);
      }
    } catch (eYga) { logLine_('آمارِ رشدِ یوتیوب گرفته نشد: ' + eYga.message); }
    /* و آخر از همه، اشتراک‌های موقت پس گرفته می‌شوند — بعد از آپلود، تا
       ویدئویی که همین اجرا منتشر شد صوتش را زیرِ پا از دست ندهد. */
    try {
      var ys = ytShareSweep_();
      if (ys) logLine_('یوتیوب: اشتراکِ موقتِ ' + ys + ' قسمت پس گرفته شد.');
    } catch (eYs) { logLine_('پس‌گرفتنِ اشتراکِ موقت نشد: ' + eYs.message); }
  }

  /* نظارتِ کیفیِ استخراج — هفتگی و پشتِ نگهبانِ زمانِ خودش. آخرِ صف است چون
     هیچ چیزی به آن وابسته نیست و هفته‌ای یک بار می‌دود؛ ولی چون `sqDue_`
     نوبت را نگه می‌دارد، شبی که وقت نرسد فردا شب جبران می‌شود. */
  if (CFG.SQ_ENABLED !== false && nightHas_(40000, 'کیفیتِ استخراج')) {
    try {
      var sq = sqRun_(Math.min(Number(CFG.SQ_MS) || 120000,
                               Math.max(20000, nightLeft_() - 20000)));
      if (sq.ran) {
        logLine_('کیفیتِ استخراج: ' + sq.ran + ' تحلیلگر بررسی شد، ' +
                 sq.findings + ' یافته ثبت شد.');
      }
    } catch (eSq) { logLine_('نظارتِ کیفیِ استخراج نشد: ' + eSq.message); }
  }

  /* قسمتِ مرورِ بزرگ (۶٫۲۲، فراخوانِ رو به جلو ۲۱ ← ۳۰، پس در try).
     پشتِ یک بودجهٔ بزرگ: کارِ کمیابی است (یک بار برای هر مجموعه) و هیچ‌چیز
     به آن وابسته نیست، پس اگر امشب جا نشد فردا شب هست. */
  /* داوریِ کیفیتِ ارجاع (۶٫۴۶) — سبک است (دو فراخوان) ولی مثلِ هر کارِ
     اختیاری پشتِ نگهبانِ بودجه، طبقِ قاعدهٔ ۵٫۶۸. */
  if (CFG.BRIDGE_AUDIT !== false && nightHas_(40000, 'داوریِ ارجاع‌ها')) {
    try { bridgeAuditRun_(Number(CFG.BRIDGE_AUDIT_MAX) || 2); }
    catch (eBa) { logLine_('داوریِ ارجاع‌ها نشد: ' + eBa.message); }
  }
  /* ── نمونهٔ «روحِ خواندن» — وقتی یادآور عوض شود، نه هر شب ──
   * صاحبِ برنامه هیچ شیتی باز نمی‌کند و هیچ منویی نمی‌زند، پس نمونه‌ای که
   * فقط با دکمه ساخته شود، ساخته نمی‌شود. ولی هر شب ساختنش هم دو فراخوانِ
   * مدل و دو نوشتنِ درایو است برای فایلی که عوض نمی‌شود.
   *
   * ══ و نشانه چرا شمارهٔ نسخه نیست ══
   * اولین نگارشِ این بلوک `CODE_VERSION` را نشانه می‌گذاشت، با این استدلال
   * که «اگر یادآور عوض شود نمونهٔ تازه لازم است». ولی این مخزن روزی یک
   * نسخه می‌دهد (۷٫۰۵ تا ۷٫۰۹ یعنی پنج روزِ پشتِ‌هم)، پس آن نشانه **هر شب**
   * عوض می‌شد و نمونه هر شب دوباره ساخته می‌شد: دقیقاً همان کاری که کامنت
   * می‌گفت نمی‌کند. نشانه حالا خودِ متنِ یادآور است — همان چیزی که از اول
   * ادعا می‌شد. اگر یادآور عوض شود نمونهٔ تازه می‌آید، و اگر نه، هیچ.
   *
   * بودجه ۴۰ ثانیه نیست: هر نمونه از `ttsChunkTry_` می‌گذرد که تا سه تلاش
   * با خوابِ فزاینده دارد، و دو نمونه در کار است. بودجه‌ای که از کارِ واقعی
   * کوچک‌تر باشد یعنی کارِ نیمه‌کاره‌ای که وسطش کشته می‌شود.
   */
  // پس گرفتنِ اشتراکِ نمونه‌های دیروزی — پیش از ساختنِ تازه، و بی سدّ بودجه.
  // خانه‌داری است نه کارِ سنگین: یک پیمایشِ پوشه. پشتِ `nightHas_` گذاشتنش
  // یعنی شبی که وقت کم بیاید، فایل‌ها عمومی می‌مانند — و همان شب‌ها شب‌های
  // شلوغ‌اند، یعنی دقیقاً وقتی که نباید.
  try { styleProbeUnshare_(); } catch (eSU) {}
  /* و قرینه‌اش برای پوشهٔ «voice cloning» (۸.۰۶) — همان دلیل، به همان
     ترتیب: **بی سدّ بودجه**، چون شبِ شلوغ همان شبی است که پوشه نباید باز
     بمانَد. و مثل آن یکی، دری دوم روی `healthCheck` دارد (۷٫۳۹/۷٫۴۶). */
  try { vintFolderClose_(); } catch (eVF) {}
  try {
    var spKey = String(CFG.SPEAK_STYLE_HINT || '');
    var spDone = props_().getProperty(PK.STYLE_PROBE_DONE) || '';
    if (spKey && spDone !== spKey && nightHas_(150000, 'نمونهٔ روحِ خواندن')) {
      var spR = runStyleProbe();
      if (spR && spR.ok) props_().setProperty(PK.STYLE_PROBE_DONE, spKey);
    }
  } catch (eSP) { logLine_('نمونهٔ سبک: ' + eSP.message); }

  if (CFG.RECAP_ENABLED !== false && nightHas_(60000, 'قسمتِ مرورِ بزرگ')) {
    try {
      var rc = recapNightly_();
      if (rc && rc.ok) {
        logLine_('مرورِ بزرگ: «' + rc.series + '» به صفِ صداگذاری رفت (قسمت ' + rc.episode + ').');
      }
    } catch (eRc) { logLine_('مرورِ بزرگ اجرا نشد: ' + eRc.message); }
  }

  /* ۱۳.۷: دفترِ NotebookLM (فقط خواندن) پیش از ریلزِ فردا، و نشانیِ ویدئوهای قسمت‌های پیشین در «فایل تصویری». هر دو بخشِ
     ۲۷/۳۸اند (جلوتر از این بخش)، پس با typeof و try — شکستشان شب را نمی‌اندازد. */
  if (nightHas_(20000, 'دفترِ NotebookLM')) {
    try {
      if (typeof extNlmSync_ === 'function') {
        var xn = extNlmSync_();
        logLine_('دفترِ NotebookLM (فقط خواندن): ' + (xn && xn.series ? xn.series.length : 0) + ' مجموعه' + (xn && xn.why ? ' — ' + xn.why : '') + '.');
      }
    } catch (eXn) { logLine_('دفترِ NotebookLM: ' + eXn.message); }
  }
  if (nightHas_(20000, 'گزارشِ ماهانهٔ ذخیرهٔ علمی')) {   // ۲۰.۶
    try { var ss = sciStockMonthly_(); if (ss) logLine_(ss.line); } catch (eSs) { logLine_('ذخیرهٔ علمی: ' + eSs.message); }
  }
  if (nightHas_(45000, 'نشانیِ ویدئوها در شیت')) {
    try {
      if (typeof vidLinkBackfill_ === 'function') {
        var vb = vidLinkBackfill_(40000);
        if (vb && (vb.rows || vb.wrote)) logLine_('«فایل تصویری»: ' + vb.rows + ' ردیف سنجیده، ' + vb.wrote + ' نوشته' + (vb.done ? ' — دورِ قسمت‌های پیشین تمام شد' : '') + '.');
      }
    } catch (eVb) { logLine_('«فایل تصویری»: ' + eVb.message); }
  }

  try { nightEnd_(night.runs); }
  catch (eNE) { logLine_('پایانِ کارِ شبانه ثبت نشد: ' + eNE.message); }
  return installed;

  } finally { runExit_('selfUpdateDaily'); }
}

function selfUpdateRetry() { return selfUpdateDaily(); }

/**
 * اولین اجرای پس از تعویض — این تابع دیگر با «کدِ تازه» اجرا می‌شود.
 * راه‌اندازی، ثبت، و اطلاع‌رسانی؛ و اگر تعویض واقعاً ننشسته بود، اعلامِ صریح.
 */
function afterCodeSwap() {
  // تریگرِ یک‌بارمصرف پس از شلیک در فهرست می‌ماند و از سقفِ بیست‌تایی جا می‌گیرد (۱۷.۳)؛
  // اول خودش را پاک می‌کند — راهِ «هنوز ننشسته» پایین‌تر یکی تازه می‌سازد.
  try { clearRetryTriggers_('afterCodeSwap'); } catch (eCl) {}
  var want = props_().getProperty(PK.SELFUP_PENDING) || '';
  if (!want) return { ok: false, reason: 'nothing-pending' };
  if (String(CFG.CODE_VERSION) !== String(want)) {
    // هنوز کدِ قدیم اجرا شده؟ (انتشارِ نسخه چند ثانیه طول می‌کشد.) یک تلاشِ
    // دیگر؛ اگر باز نشد، یعنی تعویض ننشسته و باید صادقانه گفته شود.
    var tries = Number(props_().getProperty(PK.SELFUP_TRIES) || 0) + 1;
    if (tries <= 2) {
      props_().setProperty(PK.SELFUP_TRIES, String(tries));
      try { ScriptApp.newTrigger('afterCodeSwap').timeBased().after(3 * 60 * 1000).create(); } catch (e) {}
      return { ok: false, reason: 'not-yet', running: CFG.CODE_VERSION };
    }
    props_().deleteProperty(PK.SELFUP_PENDING);
    props_().deleteProperty(PK.SELFUP_TRIES);
    logLine_('تعویضِ کد به ' + want + ' ننشست؛ نسخهٔ در حالِ اجرا ' + CFG.CODE_VERSION + ' است.');
    try { tgSend_('🛠 تعویضِ خودکارِ کد به ' + tgEsc_(want) + ' کامل نشد؛ نسخهٔ در حالِ اجرا ' +
                  tgEsc_(CFG.CODE_VERSION) + ' است. راهنمای نصب را ببینید یا دستی جایگزین کنید.'); } catch (e) {}
    return { ok: false, reason: 'mismatch' };
  }
  props_().deleteProperty(PK.SELFUP_PENDING);
  props_().deleteProperty(PK.SELFUP_TRIES);
  props_().deleteProperty(PK.SELFUP_NOSCOPE);
  props_().setProperty(PK.SELFUP_LAST, nowStr_());

  // زمان‌بندی‌ها با پیکربندیِ نسخهٔ تازه وارسی/تکمیل می‌شوند
  try { ensureScheduledTriggers_(); } catch (e1) {}
  /* ۲۲.۵: نسخهٔ تازه شاید همان درمانِ صف باشد — دورِ یوتیوب چند دقیقهٔ دیگر، نه تا دو ساعت (بخشِ ۲۷ پس از این بخش ⇒ try). */
  try { ytSoonCheck_(true); } catch (eYs) {}
  /* ۱۳.۰: دورِ داوریِ مفهومی پس از نصب خودش شروع می‌شود (بخشِ ۱۶ پیش از ۲۱ است؛ try برای بارگذارِ جزئیِ آزمون‌ها). */
  try { judgeTickArm_(15); } catch (eJt) {}

  // مُهرِ تعویض: شمارنده‌های همین لحظه، تا فردا بشود پرسید «این نسخه تولید را
  // خواباند یا نه». پیش از این، تعویضِ کدِ موتور هیچ داوری‌ای نداشت.
  try { engStampSwap_(want); } catch (eStamp) {}

  // بیانیه کامل می‌شود: کی، توسطِ که، کجا ذخیره شده
  var storedUrl = '', bakUrl = '';
  try {
    var got = readCodeManifest_();
    if (got && String(got.info.version) === String(want)) {
      got.info.installedAt = nowStr_();
      got.info.installedBy = 'خودِ موتور (نصبِ خودکار با Apps Script API)';
      got.info.installedVersion = String(CFG.CODE_VERSION);
      storedUrl = String(got.info.storedUrl || '');
      if (got.file) got.file.setContent(JSON.stringify(got.info, null, 1));
    }
  } catch (e2) {}

  // اگر این نسخه چیزی را عوض کرده که روتین‌ها و تسک‌ها به آن تکیه دارند —
  // نامِ تابع، گزینهٔ منو، کلیدِ فایلِ وضعیت، ساعتِ زمان‌بندی — بیانیه‌اش را در
  // promptImpact نوشته است. آن‌جا چیزی هست یعنی «دستورِ روتین هم باید عوض شود»،
  // و این چیزی است که هیچ‌کس خودبه‌خود نمی‌فهمد: کد عوض می‌شود، روتین سرِ جایش
  // می‌ماند و یک روز بی‌صدا کارِ اشتباه می‌کند.
  // و مهم‌تر از خبردادن: ثبتِ «بدهی». خبر یک‌بار می‌آید و رد می‌شود؛ این عدد
  // می‌ماند تا وقتی فایلِ دستور در درایو خودش را با آن هماهنگ کند.
  //
  // بدهی فقط وقتی ثبت می‌شود که خودِ نسخه اعلام کرده باشد چیزی را لمس کرده
  // (promptImpact خالی نباشد). پیشتر هر نصبی بدهی می‌ساخت، پس ۵٫۴۹ و ۵٫۵۰ و
  // ۵٫۵۱ — که هیچ‌کدام به دستورها ربطی نداشتند — هم می‌خواستند فایلِ تازه.
  // هشداری که برای هیچ می‌آید، هشداری است که کسی جدی‌اش نمی‌گیرد.
  try {
    var pi = promptImpactNotice_(want);
    if (pi && pi.sent) promptDueSet_(want, pi.kinds);
  } catch (ePI) {}

  // ردیف‌های گزارش: «کد نصب شد — در انتظارِ تأییدِ ناظر»
  var marked = 0;
  try { marked = markCodeRowsInstalled_(want); } catch (e3) {}

  var msg = '✅ کدِ نسخهٔ ' + want + ' خودکار نصب و راه‌اندازی شد.\n' +
            (marked ? '📋 ' + marked + ' ردیفِ «نیازمند تعویض کد» در تبِ گزارش‌ها «نصب شد» خورد ' +
                      'و تأییدِ نهایی با ناظرِ فرداست.\n' : '') +
            (storedUrl ? '📄 نسخهٔ ذخیره‌شده در پوشهٔ «' + CFG.CODE_FOLDER + '»: ' + storedUrl + '\n' : '') +
            'نسخهٔ قبلی هم در همان پوشه با برچسبِ «پیش از نصب» مانده و از منو قابلِ بازگشت است.';
  try { tgSend_(tgEsc_(msg)); } catch (e4) {}
  // خبرِ روزمره: تلگرام همین حالا، ایمیل در گزارشِ ساعت ۱۰ با بقیه.
  try { mailQueue_('code', 'کدِ نسخهٔ ' + want + ' خودکار نصب شد', msg); } catch (e5) {}
  logLine_('afterCodeSwap: نسخهٔ ' + want + ' برقرار شد؛ ' + marked + ' ردیفِ گزارش به‌روز شد.');
  return { ok: true, version: want, marked: marked };
}

/**
 * جواب‌ها تا کدام نسخه اعمال شده‌اند (۲۳.۹)؟ حافظه همان نسخه‌ای است که آخرین بار از `markCodeRowsInstalled_` گذشت — نه «بالاترین»:
 * پس از بازگشت به نسخهٔ پیشین، جوابِ نسخهٔ برگشته با نصبِ بعدی دوباره نوبت می‌گیرد. نصبِ نخست با این حافظه از خودِ مُهرها می‌پرسد.
 */
function codeAnsweredTo_(vals, version) {
  var at = String(props_().getProperty(PK.CODE_ANSWERED) || '');
  if (at) return at;
  vals.forEach(function (r) {
    (String(r[RC.DONE - 1] || '').match(/کدِ نسخهٔ\s*[\d.]+\s*خودکار نصب شد/g) || []).forEach(function (m) {
      var v = m.match(/[\d.]+/)[0];
      if (verCmp_(v, version) < 0 && (!at || verCmp_(v, at) > 0)) at = v;
    });
  });
  return at;
}

/** ردیف‌های «نیازمند تعویض کد» که این نسخه جوابشان است، مُهرِ نصب می‌گیرند. */
function markCodeRowsInstalled_(version) {
  var hub = getHub_();
  var st = loadReportRows_(hub);
  if (!st || !st.sheet || st.sheet.getLastRow() < 2) return 0;
  var sh = st.sheet;
  var n = sh.getLastRow() - 1;
  var vals = sh.getRange(2, 1, n, REPORT_HEADERS.length).getValues();
  /* ══ فهرستِ نسخه‌ای که نصب نشد، با خودش از بین می‌رود (۷٫۵۰) ══
     موتور فقط **بالاترین** نسخه را نصب می‌کند، و `sourceReportIds` به یک
     نسخه چسبیده است. پس هر نسخه‌ای که پیش از نصب، نسخهٔ بالاتری جایش را
     بگیرد، فهرستِ بستنش را هم با خودش می‌بَرد.

     این حدس نیست: ۷٫۴۸ ساعتِ ۱۱:۱۰ با `["tts-cue-unsupported"]` رفت، و
     ساعتی بعد ۷٫۴۹ روی main نشست با فهرستِ خودش — پس آن ردیف هرگز بسته
     نمی‌شد. و امروز موتور از ۷٫۴۳ مستقیم به ۷٫۴۶ پرید؛ پرش قاعده است نه
     استثنا، چون چهار نویسنده روی این مخزن می‌نویسند.

     `answers` نقشه‌ای است که فقط **اضافه** می‌شود: `{نسخه: [کلیدها]}`.
     هر نویسنده فقط ردیفِ خودش را می‌افزاید و لازم نیست بداند کدام نسخه
     نصب شده — موتور جوابِ همهٔ نسخه‌های پریده را هم اعمال می‌کند.

     این سومین لایهٔ همان در است: ۷٫۴۲ در را پشتِ کارِ دستی گذاشت، ۷٫۴۸
     کلیدش را در دسترس کرد، و اینجا معلوم شد در فقط برای **یک** نسخه باز
     می‌شود و کلیدِ بقیه دور ریخته می‌شد. */
  /* ══ …و هر جواب **یک بار** اعمال می‌شود (۲۳.۹) ══
     تا ۲۳.۸ هر نصب **اجتماعِ همهٔ** جواب‌های تاریخ را دوباره اعمال می‌کرد، با این یادداشت که «تکرارش بی‌ضرر است و هیچ حافظه‌ای
     لازم نیست». برای ردیفِ بسته درست بود و برای ردیفی که **پس از جواب دوباره باز شده** غلط: آن ردیف خودش شاهد است که جواب کافی
     نبود، و نصبِ بعدی — که هیچ کاری رویش نکرده — دوباره «کد نصب شد» می‌زدش و از صفِ کد بیرون می‌بُرد. دادهٔ زندهٔ ۲۷ دسامبر:
     `run-died` را ۲۰.۱ جواب داد و پنج نصبِ بی‌ربطِ دیگر هم بستش، و ۲۳.۸ که هیچ جوابی نداشت دو ردیفِ زنده را بست (`ig-stuck` ۳۶ بار
     دیده شده بود). پس فقط جوابِ نسخه‌هایی اعمال می‌شود که پس از آخرین اعمال آمده‌اند — یکی، یا چند تای پریده. بیانیه‌ای که خوانده
     نشد حافظه را جلو نمی‌بَرد، پس چیزی جا نمی‌افتد. کلیدی که جا مانده زیرِ نسخهٔ **تازه** می‌رود، نه
     زیرِ نسخه‌ای که نصب شده: آن دیگر خوانده نمی‌شود. */
  var ids = {}, from = codeAnsweredTo_(vals, version), read = false;
  try {
    var got = readCodeManifest_();
    read = !!(got && got.info);
    var src = (got && got.info && got.info.sourceReportIds) || [];
    for (var s = 0; s < src.length; s++) ids[String(src[s])] = true;
    var ans = (got && got.info && got.info.answers) || null;
    if (ans && typeof ans === 'object') {
      for (var v in ans) {
        if (!Object.prototype.hasOwnProperty.call(ans, v)) continue;
        if ((from && verCmp_(v, from) <= 0) || verCmp_(v, version) > 0) continue;
        var lst = ans[v];
        if (Object.prototype.toString.call(lst) !== '[object Array]') continue;
        for (var a = 0; a < lst.length; a++) ids[String(lst[a])] = true;
      }
    }
  } catch (e) {}
  var marked = 0, refused = 0;
  var claims = codeClaims_();
  /* ══ وضعیتِ زنده **تنبل** خوانده می‌شود، و این احتیاط نیست، لازم است ══
     این تابع از دلِ `afterCodeSwap` صدا زده می‌شود — همان مسیری که
     زمان‌بندی‌ها را دوباره می‌چیند. اگر آنجا بمیرد، موتور بی‌زمان‌بندی
     می‌مانَد و هیچ خطایی هم ثبت نمی‌شود (اپس‌اسکریپت سرِ شش دقیقه بی‌صدا
     می‌کُشد). پس `writeStatus_` فقط وقتی خوانده می‌شود که واقعاً ردیفی
     سرِ راه باشد که هم بیانیه ادعایش را کرده و هم **سنجنده‌ای دارد** —
     که در بیشترِ نسخه‌ها هیچ‌وقت پیش نمی‌آید و هزینه‌اش صفر است.
     یک‌بار برای کلِ حلقه، نه به‌ازای هر ردیف. */
  var liveSt, liveTried = false;
  var live = function () {
    if (liveTried) return liveSt;
    liveTried = true;
    try { liveSt = writeStatus_(hub, 'سنجشِ ادعای نسخه'); } catch (eS) { liveSt = null; }
    return liveSt;
  };
  for (var i = 0; i < n; i++) {
    var r = vals[i];
    var isCode = String(r[RC.OWNER - 1]) === ROWNER_CODE ||
                 String(r[RC.STATUS - 1]) === RST.NEEDS_CODE;
    if (!isCode) continue;
    var stt0 = String(r[RC.STATUS - 1]);
    if (stt0 === RST.CLOSED || stt0 === RST.INSTALLED) continue;
    /* ══ چرا «فهرستِ خالی» یعنی هیچ، نه همه (باگِ ۵٫۹۳) ══
     * تا ۵٫۹۲ این‌جا نوشته بود: اگر بیانیه `sourceReportIds` نداده، این
     * نسخه **همهٔ** ردیف‌های بازِ «نیازمند تعویض کد» را پوشش می‌دهد —
     * با این استدلال که «هر نسخهٔ کامل، همهٔ اصلاح‌های اعلام‌شده تا آن
     * لحظه را در خود دارد».
     *
     * استدلال غلط بود: نسخه همهٔ **کدِ** تا آن لحظه را دارد، ولی این
     * دلیل نمی‌شود که آن یافته را **حل کرده باشد**. و چون تقریباً همهٔ
     * نسخه‌ها `sourceReportIds` خالی می‌دهند، در عمل هر نصب همهٔ یافته‌های
     * باز را «نصب شد» می‌زد.
     *
     * دادهٔ واقعیِ ۲۴ اوت: یک ردیف (`RPT-2026-08-10-1235#5`) مُهرِ چهارده
     * نسخهٔ مختلف را داشت — ۵٫۵۱ تا ۵٫۹۲ — و هیچ‌کدام سراغش نرفته بودند.
     * ۲۶ ردیف بیش از سه مُهر داشتند. پیامِ هرشبهٔ «۳۰ ردیف نصب شد» هم از
     * همین می‌آمد.
     *
     * حالا: فهرستِ خالی یعنی این نسخه جوابِ هیچ یافته‌ای نیست. فقط
     * ردیف‌هایی مُهر می‌خورند که بیانیه **به‌نام** اعلامشان کرده. */
    /* ══ و کلیدِ یافته هم پذیرفته است، نه فقط شناسهٔ کاملِ ردیف (۷٫۴۸) ══
       شناسهٔ ردیف `ENG-<yyyyMMdd-HHmm>#<کلید>` است، و آن مُهرِ زمانی زمانِ
       **نخستین** دیده‌شدنِ یافته است — نه امروز. کسی که امروز همان یافته را
       حل می‌کند آن تاریخ را ندارد، و برای به‌دست آوردنش باید هابِ ۲۹
       مگابایتی خوانده شود.
       ۷٫۴۲ نوشت «دری که آدم باید بازش کند، در نیست» و تنها درِ بستنِ ردیف
       را همین‌جا گذاشت. این یک لایه پایین‌تر است و همان نتیجه را می‌دهد:
       **دری که کلیدش به‌سختی به دست بیاید هم در نیست.** از سی نسخه یکی
       این فهرست را پر کرده بود؛ علتش تنبلی نبود، نداشتنِ شناسه بود.
       پس `sourceReportIds: ["tts-cue-unsupported"]` هم می‌بندد.

       و «#۵» کلید نیست: در شناسهٔ گزارش‌های معمولی (`RPT-…#5`) آن عدد
       شمارهٔ یافته در همان گزارش است. پذیرفتنش یعنی نوشتنِ «5» در بیانیه
       ردیفی را ببندد که هیچ ربطی به این نسخه ندارد. */
    var rid = String(r[RC.ID - 1]);
    var rkey = '';
    var hashAt = rid.lastIndexOf('#');
    if (hashAt !== -1) {
      var kk = rid.slice(hashAt + 1);
      if (kk && !/^\d+$/.test(kk)) rkey = kk;
    }
    var hit = ids[rid] || (rkey && ids[rkey]) || rid === 'CODE-' + version;
    if (!hit) continue;
    /* ══ ادعا در برابرِ مشاهده: بیانیه می‌گوید «جواب دادم»، ولی شرط زنده است ══
       تا اینجا بستنِ ردیف فقط به یک **ادعا** تکیه داشت — نامِ کلید در
       `sourceReportIds` — و هیچ‌چیز آن ادعا را با شرطی که ردیف را ساخته
       نمی‌سنجید. ۲۳ سپتامبر همین شد: ۷٫۴۸ ردیفِ `tts-cue-unsupported` را
       به‌نام بست در حالی که لحن همچنان خاموش بود و `ttsCueStatus_()` هر
       روز در ایمیل همین را می‌گفت. دو شاهد، هیچ مقایسه‌ای.

       فقط **مشاهدهٔ مثبت** جلوی بستن را می‌گیرد: سنجندهٔ نداشته یا
       خطادار (`null`) رفتار را عوض نمی‌کند، وگرنه یک سنجندهٔ خراب صف را
       دوباره غیرقابلِ بستن می‌کرد — همان دری که ۷٫۴۲ باز کرد. */
    var vlive = null;
    try {
      /* اول ارزان: این کلید اصلاً سنجنده دارد؟ فقط اگر داشت، وضعیتِ
         زنده خوانده می‌شود. */
      if (rkey && selfVerifyMap_()[rkey]) vlive = selfVerifyOne_(rkey, live());
    } catch (eV) { vlive = null; }
    if (vlive && vlive.known && vlive.still === true) {
      r[RC.DONE - 1] = (String(r[RC.DONE - 1] || '') ? String(r[RC.DONE - 1]) + ' | ' : '') +
                       'نسخهٔ ' + version + ' ادعای جواب کرد ولی شرط هنوز برقرار است (' +
                       vlive.what + ') — باز ماند.';
      r[RC.DONE_AT - 1] = nowStr_();
      try {
        sh.getRange(2 + i, RC.DONE, 1, 2).setValues([[r[RC.DONE - 1], r[RC.DONE_AT - 1]]]);
      } catch (eW) {}
      refused++;
      /* ══ ادعای ردشده فراموش نمی‌شود (۲۱.۴) ══
         ۲۱.۲ ردیفِ `lv-ov-thin` را جواب داد و سرِ نصب درست رد شد: درمان فقط روی **درسِ بعدی** دیده می‌شد و
         آخرین درس هنوز نحیف بود. ۱۶ دسامبر درسِ ۱۲۷ معیار را برآورد (۱۴ کارت، کف ۱۲) و ردیف باز ماند، چون
         تنها درِ بستن همین تابع است و فقط سرِ نصبِ نسخهٔ **بعدی** می‌دود — ناظر سه روز «کارِ کدِ امروز» را
         همان ردیفِ حل‌شده دید. پس ادعا این‌جا نگه داشته می‌شود و `selfVerifySweep_` روزی که مشاهده «نیست»
         گفت، با همان سنجنده می‌بندد. */
      if (rkey) claims[rkey] = String(version);
      continue;
    }
    if (rkey && claims[rkey]) delete claims[rkey];
    r[RC.STATUS - 1] = RST.INSTALLED;
    r[RC.DONE - 1] = String(r[RC.DONE - 1] || '');
    r[RC.DONE - 1] = (r[RC.DONE - 1] ? r[RC.DONE - 1] + ' | ' : '') +
                     'کدِ نسخهٔ ' + version + ' خودکار نصب شد';
    r[RC.DONE_AT - 1] = nowStr_();
    sh.getRange(2 + i, RC.STATUS, 1, 3).setValues([[r[RC.STATUS - 1], r[RC.DONE - 1], r[RC.DONE_AT - 1]]]);
    marked++;
  }
  codeClaimsSave_(claims);
  if (read) props_().setProperty(PK.CODE_ANSWERED, String(version));
  if (refused) {
    try { logLine_('markCodeRowsInstalled_: ' + refused + ' ردیف باز ماند — شرطشان هنوز برقرار بود.'); } catch (eL) {}
  }
  return marked;
}

/** یادداشتِ ردِ نصب جلوی ردیفِ CODE-<نسخه>. */
function noteCodeRows_(info, note) {
  var hub = getHub_();
  var st = loadReportRows_(hub);
  if (!st || !st.sheet || st.sheet.getLastRow() < 2) return;
  var sh = st.sheet;
  var n = sh.getLastRow() - 1;
  var vals = sh.getRange(2, 1, n, REPORT_HEADERS.length).getValues();
  for (var i = 0; i < n; i++) {
    if (String(vals[i][RC.ID - 1]) !== 'CODE-' + info.version) continue;
    sh.getRange(2 + i, RC.DONE, 1, 2).setValues([[note, nowStr_()]]);
    return;
  }
}

/** منو: بازگشت به تازه‌ترین نسخهٔ «پیش از نصب». */
function installCodeRollback() {
  var ui = ui_();
  var it = null, best = null, bestT = 0;
  try {
    it = codeFolder_().getFiles();
    while (it.hasNext()) {
      var f = it.next();
      var nm = String(f.getName());
      // فقط پشتیبانِ کدِ خودِ موتور. فایل‌های «منبع — …» مالِ تحلیلگرهای
      // منبع‌اند و هر شب یکی‌شان تازه می‌شود — بی این خط، تازه‌ترین فایلِ
      // «پیش از»دارِ پوشه معمولاً مالِ تحلیلگر است. (قرینه‌اش در
      // engRollbackAuto_ همین فیلتر را داشت؛ این یکی نداشت.)
      if (nm.indexOf('پیش از') === -1 || nm.indexOf('منبع — ') === 0) continue;
      var t = f.getLastUpdated ? f.getLastUpdated().getTime() : 0;
      if (t >= bestT) { bestT = t; best = f; }
    }
  } catch (e) {}
  if (!best) {
    if (ui) ui.alert('هیچ نسخهٔ پشتیبانی از کدِ موتور در پوشهٔ «' + CFG.CODE_FOLDER +
                     '» پیدا نشد.\n(فایل‌های «منبع — …» مالِ تحلیلگرهای منبع‌اند و ' +
                     'به‌جای موتور نصب نمی‌شوند.)');
    return { ok: false, reason: 'no-backup' };
  }
  var text = best.getBlob().getDataAsString();
  var bad = engineTextProblems_(text);
  if (bad.length) {
    if (ui) ui.alert('بازگشت به نسخهٔ پشتیبانِ کد',
      'تازه‌ترین پشتیبان («' + best.getName() + '») کدِ کاملِ موتور نیست و نصب نشد:\n• ' +
      bad.join('\n• ') + '\n\nکدِ فعلی دست‌نخورده ماند.', ui.ButtonSet.OK);
    return { ok: false, reason: 'not-engine', errors: bad };
  }
  var m = text.match(/CODE_VERSION:\s*'([^']+)'/);
  var ver = m ? m[1] : 'قبلی';
  if (ui) {
    var ans = ui.alert('بازگشت به نسخهٔ پشتیبانِ کد',
      'کدِ فعلی (نسخهٔ ' + CFG.CODE_VERSION + ') با «' + best.getName() + '» ' +
      'جایگزین شود؟\nنسخهٔ داخلِ آن فایل: ' + ver + '\n' +
      'از کدِ فعلی هم پیش از تعویض، پشتیبان گرفته می‌شود.', ui.ButtonSet.YES_NO);
    if (ans !== ui.Button.YES) return { cancelled: true };
  }
  var r = installSource_(text, ver, 'بازگشت به نسخهٔ ' + ver);
  if (ui) {
    ui.alert(r.ok ? 'انجام شد؛ راه‌اندازیِ دوباره تا دو دقیقهٔ دیگر.'
                  : 'انجام نشد: ' + (r.why || r.reason));
  }
  return r;
}

/** منو: بررسی و نصبِ همین حالا. */
/**
 * نصبِ ساعتی، نه فقط شبانه (۸.۷۶).
 *
 * «تا فردا شب مشخص می‌شود» جوابِ هر درمانی بود، چون کد فقط ساعتِ ۲:۳۰ نصب می‌شد — و شبی که نصب می‌شد،
 * خودِ آن اجرای شبانه هنوز کدِ قبلی بود (۷٫۲۹)؛ پس درمانی که ظهر push شد، دست‌کم ۳۶ ساعت بعد اولین بار
 * می‌دوید. حالا تریگرِ ساعتی یک بار در ساعت `manifest.json` را می‌خوانَد و اگر نسخهٔ تازه‌تری هست، **همان
 * `selfUpdateStep`** را صدا می‌زند — همان سه سدِ sha و نسخه و تابع‌های لازم، هیچ راهِ دومی برای نصب.
 * وسطِ صداگذاری یا پشتیبان کاری نمی‌کند و تریگرِ «دو ساعت بعد» هم نمی‌سازد: ساعتِ بعد خودش دوباره می‌پرسد.
 */
function selfUpdateHourly_() {
  /* ══ تریگرهای نسخهٔ تازه، حتی وقتی کد دستی جای‌گذاری شد (۹.۷۶) ══
     «دستی نصب کردم» — ولی تریگرِ تازهٔ ۹.۷۵ (`tgPollTick`) فقط در `afterCodeSwap` (نصبِ خودکار) یا همگام‌سازیِ دوساعته ساخته
     می‌شد؛ پس کارت‌های موسیقی تا دو ساعت نمی‌رفتند. حالا یک بار برای هر نسخه، در همین گذرِ ساعتی، و تکراری‌ها هم کنار. */
  try { trigEnsureForVersion_(); } catch (eTv) {}
  if (CFG.AUTOUPDATE_ENABLED === false || CFG.AUTOUPDATE_HOURLY === false) return { ok: false, reason: 'off' };
  var p = props_(), now = new Date().getTime();
  var last = Number(p.getProperty(PK.AUTOUPDATE_HOURLY_AT) || 0);
  if (last && now - last < 50 * 60000) return { ok: false, reason: 'recent' };
  p.setProperty(PK.AUTOUPDATE_HOURLY_AT, String(now));
  if (engineBusyForSwap_()) return { ok: false, reason: 'busy' };
  var got = readCodeManifest_();
  if (!got || !got.info) return { ok: false, reason: 'no-manifest' };
  if (verCmp_(String(got.info.version), String(CFG.CODE_VERSION)) <= 0) return { ok: false, reason: 'up-to-date' };
  var r = selfUpdateStep(false);
  try { logLine_('نصبِ ساعتی: نسخهٔ ' + got.info.version + ' — ' + (r.ok ? 'نصب شد' : (r.reason || 'نشد'))); } catch (eL) {}
  return r;
}

/** دکمهٔ «نصبِ کدِ تازه (همین حالا)»: همان `selfUpdateStep`، با پیامِ روشن برای هر حالت — برای وقتی که نمی‌خواهید تا نصبِ ساعتی صبر کنید. */
function runSelfUpdateNow() {
  var r = selfUpdateStep(true);
  if (r && (r.reason === 'up-to-date' || r.reason === 'busy')) r.benign = true;   // ۸.۸۴: شکست نیست
  var ui = ui_();
  if (!ui) return r;
  var msg = r.ok ? 'کدِ تازه ذخیره شد؛ راه‌اندازی تا دو دقیقهٔ دیگر و بعدش پیامِ تأیید می‌آید.'
    : r.reason === 'up-to-date' ? 'کدِ در حالِ اجرا (' + CFG.CODE_VERSION + ') تازه‌ترین است.'
    : r.reason === 'no-manifest'
        ? (CFG.CODE_SOURCE === 'github'
             ? 'اعلانِ نسخه از گیت‌هاب خوانده نشد (manifest.json).\n' +
               'یعنی یا شبکه در دسترس نبود یا فایل هنوز آن‌جا نیست — ' +
               'کدِ در حالِ اجرا دست‌نخورده و سالم است.'
             : 'هیچ اعلانِ کدی (_CODE-LATEST.json) در OUTPUT نیست.')
    : r.reason === 'no-package'
        ? 'کد اعلام شده ولی خودِ فایل ضمیمه نیست؛ نصبِ خودکار ممکن نیست.'
    : r.reason === 'package-missing'
        ? (CFG.CODE_SOURCE === 'github'
             ? 'خودِ فایلِ کد (engine.gs) از گیت‌هاب گرفته نشد.'
             : 'فایلِ اعلام‌شده در پوشهٔ OUTPUT پیدا نشد.')
    : r.reason === 'blocked'
        ? 'نسخهٔ ' + (r.version || '') + ' پیشتر برگشت خورده و نصبِ خودکارش مسدود است.'
    : r.reason === 'disabled' ? 'نصبِ خودکار در تنظیمات خاموش است (AUTOUPDATE_ENABLED).'
    : r.reason === 'invalid' ? 'بسته ردِ وارسی شد:\n• ' + (r.errors || []).join('\n• ')
    : r.reason === 'busy' ? 'موتور وسطِ کار است؛ دو ساعت دیگر خودش دوباره تلاش می‌کند.'
    : r.reason === 'no-scope'
        ? 'دسترسیِ API باز نیست (HTTP ' + r.code + ').\n\n' +
          (r.notified
             ? 'پیامِ راهنما برایتان ایمیل/تلگرام شد.'
             : 'پیامِ راهنما همین چند روزِ پیش فرستاده شده، پس دوباره فرستاده نشد.') +
          (r.apiText ? '\n\nپاسخِ خودِ گوگل:\n' + r.apiText : '') +
          '\n\nبرای اینکه دقیقاً بدانید کدام اجازه کم است، از همین منو ' +
          '«🔎 عیب‌یابیِ نصبِ خودکار» را بزنید.'
    : 'انجام نشد: ' + (r.why || r.reason);
  ui.alert('نصبِ خودکارِ کد', msg, ui.ButtonSet.OK);
  return r;
}

/**
 * عیب‌یابیِ نصبِ خودکار — فقط می‌خواند، هیچ‌چیز را عوض نمی‌کند.
 *
 * ۴۰۳ دو علتِ کاملاً جدا دارد و از بیرون شبیه هم‌اند. این تابع قطعی جوابش را
 * می‌دهد: اسکوپ‌هایی که توکنِ در حالِ اجرا *واقعاً* دارد را از tokeninfo گوگل
 * می‌گیرد و بعد همان فراخوانِ واقعیِ Apps Script API را می‌زند و پاسخِ خام را
 * نشان می‌دهد. نکتهٔ کلیدی: افزودنِ اسکوپ به appsscript.json به‌تنهایی کافی
 * نیست — تا وقتی اجازه‌ها دوباره تأیید نشوند، توکن همان اسکوپ‌های قبلی را دارد.
 */
function selfUpdateDiagnose_() {
  var L = [];
  var sid = '';
  try { sid = ScriptApp.getScriptId(); } catch (e) {}
  L.push('scriptId: ' + sid);
  L.push('نسخهٔ در حالِ اجرا: ' + CFG.CODE_VERSION);

  var tok = '';
  try { tok = ScriptApp.getOAuthToken(); } catch (e) { L.push('گرفتنِ توکن ناموفق: ' + e.message); }

  var scopes = '';
  if (tok) {
    try {
      var ti = UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=' +
                                 encodeURIComponent(tok), { muteHttpExceptions: true });
      if (ti.getResponseCode() === 200) {
        scopes = String((JSON.parse(ti.getContentText()) || {}).scope || '');
      } else {
        L.push('tokeninfo HTTP ' + ti.getResponseCode());
      }
    } catch (e) { L.push('tokeninfo ناموفق: ' + e.message); }
  }
  var want = 'https://www.googleapis.com/auth/script.projects';
  var has = scopes.indexOf(want) !== -1;
  L.push('');
  L.push('اسکوپِ script.projects در توکن: ' + (has ? 'هست ✅' : 'نیست ❌  ← همین علتِ ۴۰۳ است'));
  if (!has) {
    L.push('  چاره: اسکوپ را در appsscript.json بگذارید و بعد اجازه‌ها را *از نو* تأیید کنید');
    L.push('  (اگر پنجرهٔ تأیید نیامد، دسترسیِ پروژه را در');
    L.push('   https://myaccount.google.com/permissions پس بگیرید و یک تابع را دستی اجرا کنید).');
  }
  L.push('');
  L.push('همهٔ اسکوپ‌های توکن:');
  var list = scopes.split(/\s+/);
  for (var i = 0; i < list.length; i++) if (list[i]) L.push('  • ' + list[i]);

  if (sid && tok) {
    try {
      var res = UrlFetchApp.fetch(scriptContentUrl_(), { method: 'get', muteHttpExceptions: true,
                                  headers: { Authorization: 'Bearer ' + tok } });
      var body = String(res.getContentText() || '');
      L.push('');
      L.push('فراخوانِ واقعیِ Apps Script API → HTTP ' + res.getResponseCode());
      if (res.getResponseCode() !== 200) {
        L.push('');
        L.push(selfUpdateCause_(body).text);
        L.push('');
      }
      L.push(body.replace(/\s+/g, ' ').slice(0, 600));
    } catch (e) { L.push('فراخوانِ API ناموفق: ' + e.message); }
  }
  return L.join('\n');
}

/** اجرای عیب‌یاب از منو. */
function runSelfUpdateDiagnose() {
  var txt = selfUpdateDiagnose_();
  logLine_('عیب‌یابیِ نصبِ خودکار اجرا شد.');
  var ui = ui_();
  if (ui) ui.alert('🔎 عیب‌یابیِ نصبِ خودکار', txt, ui.ButtonSet.OK);
  try {
    MailApp.sendEmail({ to: CFG.EMAIL_TO, subject: 'موتور محتوا — عیب‌یابیِ نصبِ خودکار',
      htmlBody: '<div dir="rtl" style="font-family:Tahoma"><pre style="white-space:pre-wrap">' +
                esc_(txt) + '</pre></div>' });
  } catch (e) {}
  return txt;
}

/** خلاصهٔ وضعیت برای _STATUS.json و ناظر. */
function selfUpdateStatus_() {
  return {
    enabled: CFG.AUTOUPDATE_ENABLED !== false,
    lastInstallAt: props_().getProperty(PK.SELFUP_LAST) || '',
    midSwapTo: props_().getProperty(PK.SELFUP_PENDING) || '',
    noScopeSince: props_().getProperty(PK.SELFUP_NOSCOPE) || '',
    codeFolder: (function () { try { return codeFolder_().getUrl(); } catch (e) { return ''; } })()
  };
}

/**
 * «این نسخه چه چیزی را در روتین‌ها و تسک‌ها می‌شکند؟»
 *
 * روتینِ «نظارت روزانه» و تسکِ «غنی‌سازی» بیرون از این ریپو زندگی می‌کنند و
 * دستورشان متن است، نه کد. پس وقتی نامِ تابعی عوض شود، گزینهٔ منویی جابه‌جا شود
 * یا کلیدی در _STATUS.json تغییر کند، هیچ آزمونی نمی‌شکند و هیچ‌کس خبردار
 * نمی‌شود — روتین سرِ جایش می‌ماند و یک روز بی‌صدا کارِ اشتباه می‌کند.
 *
 * درمانش این است که سازندهٔ نسخه همان‌جا که manifest را می‌نویسد، اثرش را هم
 * اعلام کند. `promptImpact` فهرستی از جمله‌هاست: هرکدام می‌گوید کدام دستور باید
 * چه شود. اگر خالی باشد، هیچ خبری نمی‌رود.
 */
/* ═════════════════════════════════════════════════════════════════════════
   تازگیِ دستورِ روتین‌ها — یادآوری که خودش خفه نمی‌شود

   ══ چرا لازم شد ══
   promptImpactNotice_ از قبل خبر می‌داد: تلگرام، ایمیل، و یک ردیف در تب
   گزارش‌ها. ولی عنوانِ آن ردیف شمارهٔ نسخه را در خود داشت، و
   codeRowSatisfied_ هر ردیفی را که نسخهٔ هدفش از نسخهٔ در حالِ اجرا جلوتر
   نباشد «انجام‌شده» می‌شمارد. نتیجه: یادآور همان شبی که کد نصب می‌شد خودش
   را می‌بست. یک بار می‌گفت و برای همیشه ساکت می‌شد — و دستور دست‌نخورده
   می‌ماند بی‌آنکه چیزی خطا بدهد. دقیقاً همین اتفاق برای ۵٫۴۶ افتاد.

   ══ چه چیزی عوض شد ══
   خبر جای خودش، ولی حالا یک «بدهی» هم ثبت می‌شود: نسخه‌ای که از آن به بعد
   دستور باید به‌روز شود. و هر فایلِ دستور در سرش اعلام می‌کند برای کدام
   نسخهٔ موتور نوشته شده:

       > برای نسخهٔ موتور: 5.48

   هر شب این دو با هم سنجیده می‌شوند. تا وقتی اعلامِ فایل از بدهی عقب‌تر
   باشد — یا اصلاً نباشد — هشدار تکرار می‌شود. و لحظه‌ای که فایلِ تازه با
   عددِ درست گذاشته شود، خودبه‌خود ساکت می‌شود. کسی چیزی را دستی نمی‌بندد.

   ══ چرا این یکی خودش را نمی‌بندد ══
   ردیفی که این وارسی می‌سازد هیچ شمارهٔ نسخه‌ای در شناسه و عنوانش ندارد، پس
   codeRowTargetVer_ چیزی پیدا نمی‌کند و codeRowSatisfied_ محافظه‌کارانه
   false برمی‌گرداند. همان رفتاری که برای «ردیفِ بی‌نسخه» مستند شده است.
   ═════════════════════════════════════════════════════════════════════════ */

var PROMPT_FOR_RE = /برای\s+نسخهٔ?\s*موتور\s*:\s*v?([0-9.]+)/;

/**
 * بدهی را ثبت می‌کند؛ فقط جلو می‌رود، هرگز عقب نمی‌آید.
 *
 * `kinds` می‌گوید کدام خانواده‌های دستور را این نسخه لمس کرده — مثلاً
 * ['monitor']. خالی یعنی «نمی‌دانم، پس همه» که محافظه‌کارانه است.
 * بی این، تقویمِ ۵٫۵۲ که فقط به کارِ ناظر ربط دارد، تسکِ غنی‌سازی را هم کهنه
 * اعلام می‌کرد و هر شب یک هشدارِ دروغ می‌ساخت — و مکانیزمی که گرگ‌گرگ می‌کند،
 * همان مکانیزمی است که آدم یاد می‌گیرد نادیده‌اش بگیرد.
 */
function promptDueSet_(version, kinds) {
  var v = String(version || '').trim();
  if (!v) return '';
  var ks = (kinds || []).map(function (k) { return String(k).trim(); })
                        .filter(function (k) { return !!k; });
  try {
    var cur = String(props_().getProperty(PK.PROMPT_DUE) || '');
    if (cur && verCmp_(v, cur) <= 0) return cur;
    props_().setProperty(PK.PROMPT_DUE, v);
    props_().setProperty(PK.PROMPT_DUE_KINDS, ks.join(','));
    return v;
  } catch (e) { return ''; }
}

/** خانواده‌هایی که بدهیِ جاری به آن‌ها مربوط است. خالی یعنی همه. */
function promptDueKinds_() {
  try {
    return String(props_().getProperty(PK.PROMPT_DUE_KINDS) || '')
      .split(',').map(function (k) { return k.trim(); })
      .filter(function (k) { return !!k; });
  } catch (e) { return []; }
}

/** «برای نسخهٔ موتور: x.y» را از سرِ فایل می‌خواند. نبودش یعنی نامعلوم. */
function promptDeclaredVer_(file) {
  try {
    var head = String(file.getBlob().getDataAsString('UTF-8')).slice(0, 1500);
    var m = faDigits_(head).match(PROMPT_FOR_RE);
    return m ? String(m[1]).replace(/\.$/, '') : '';
  } catch (e) { return ''; }
}

/**
 * وضعِ تازگیِ دستورها.
 * {due, families:[{kind, n, forVer, stale}], stale:[…]}
 */
function promptFreshStatus_() {
  var out = { due: '', kinds: [], families: [], stale: [] };
  try { out.due = String(props_().getProperty(PK.PROMPT_DUE) || ''); } catch (e0) {}
  out.kinds = promptDueKinds_();
  var top = Object.create(null);
  try {
    var it = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID).getFiles();
    while (it.hasNext()) {
      var f = it.next();
      var m = String(f.getName()).match(PROMPT_RE);
      if (!m) continue;
      var n = parseInt(m[2], 10);
      if (!isFinite(n)) continue;
      if (!top[m[1]] || n > top[m[1]].n) top[m[1]] = { file: f, n: n };
    }
  } catch (e) { return out; }

  for (var k in top) {
    if (!Object.prototype.hasOwnProperty.call(top, k)) continue;
    var forVer = promptDeclaredVer_(top[k].file);
    // بی بدهی، هیچ‌چیز کهنه نیست — نبودِ اعلام به‌تنهایی ایراد نیست.
    // و اگر بدهی خانوادهٔ هدف دارد، خانوادهٔ بیرونِ آن فهرست دست‌نخورده است.
    var mine = !out.kinds.length || out.kinds.indexOf(k) !== -1;
    var stale = !!out.due && mine && (!forVer || verCmp_(forVer, out.due) < 0);
    out.families.push({ kind: k, n: top[k].n, forVer: forVer || '—', stale: stale });
    if (stale) out.stale.push(k);
  }
  out.families.sort(function (a, b) { return a.kind < b.kind ? -1 : 1; });
  return out;
}

/**
 * یادآورِ شبانه. تا انجام نشود هر شب تکرار می‌شود؛ همین که فایلِ تازه با
 * عددِ درست بیاید، دیگر ردیفی ساخته نمی‌شود و ردیفِ باز را ناظر می‌بندد.
 */
function promptFreshNag_() {
  var st = promptFreshStatus_();
  if (!st.stale.length) return st;
  var bits = [];
  for (var i = 0; i < st.families.length; i++) {
    var f = st.families[i];
    bits.push(f.kind + ' (v' + f.n + ' برای ' + f.forVer + ')' + (f.stale ? ' ← کهنه' : ''));
  }
  try {
    logSelfFinding_(getHub_(), {
      // عمداً بی شمارهٔ نسخه در شناسه و عنوان — وگرنه همین یادآور هم مثل
      // نسخهٔ قبلی‌اش خودش را «انجام‌شده» علامت می‌زد.
      priority: 'جدی', category: 'دستورِ روتین‌ها', key: 'prompt-stale',
      title: 'دستورِ روتین/تسک از کدِ در حالِ اجرا عقب مانده است',
      detail: 'بدهی از نسخهٔ ' + st.due + ' — وضعِ فایل‌ها: ' + bits.join(' · '),
      instruction: 'برای هر خانوادهٔ کهنه یک فایلِ _PROMPT-<نوع>-v<N+1>.md در ' +
                   '**docs/prompts/ ریپو** بساز و در سرش بنویس «برای نسخهٔ ' +
                   'موتور: ' + st.due + '»، و push کن. موتور همان شب خودش ' +
                   'به درایو می‌آوردش (promptSyncFromRepo_) و نسخهٔ کهنه را ' +
                   'بایگانی می‌کند — بارگذاریِ دستی لازم نیست. تا این کار ' +
                   'نشود این هشدار هر شب تکرار می‌شود.',
      owner: ROWNER_ENGINE
    });
  } catch (e) {}
  logLine_('دستورِ روتین‌ها عقب مانده: ' + st.stale.join('، ') + ' (بدهی ' + st.due + ').');
  return st;
}

/** خانواده‌های هدفِ یک تغییر، در متنِ خودِ ردیف (۲۴.۱) — وگرنه بعداً کسی نمی‌داند کدام دستور باید تازه می‌شد. */
function promptKindsMark_(kinds) { return kinds && kinds.length ? '[خانواده: ' + kinds.join('، ') + '] ' : ''; }

function promptImpactNotice_(version) {
  var got = readCodeManifest_();
  var list = (got && got.info && got.info.promptImpact) || [];
  var kinds = (got && got.info && got.info.promptImpactKinds) || [];
  if (!list.length) return { sent: false, kinds: kinds };

  /* از ۵٫۸۵ دستورها هم در ریپو زندگی می‌کنند و `promptSyncFromRepo_` هر شب
     نسخه‌های تازه را به درایو می‌آورد. پس جملهٔ «دستی به‌روز کنید» دیگر
     درست نیست: کاری که مانده، **نوشتنِ نسخهٔ تازه در ریپو** است. */
  var body = 'نسخهٔ ' + version + ' چیزهایی را عوض کرده که دستورِ روتین‌ها و تسک‌ها ' +
             'به آن‌ها تکیه دارند:\n\n• ' + list.join('\n• ') +
             '\n\nتا وقتی نسخهٔ تازهٔ دستور نوشته نشود، روتین همان کارِ قدیم را ' +
             'می‌کند بی‌آنکه خطایی بدهد. کارِ لازم در ریپوست: فایلِ ' +
             '_PROMPT-<نوع>-v<N+1>.md در docs/prompts/ ساخته و push شود؛ ' +
             'موتور خودش همان شب به درایو می‌آوردش. کاری از شما لازم نیست.';
  try { tgSend_('🧭 ' + tgEsc_('دستورِ روتین‌ها باید به‌روز شود — نسخهٔ ' + version + '\n' + body)); } catch (e) {}
  try { mailQueue_('prompt', 'دستورِ روتین‌ها باید به‌روز شود (نسخهٔ ' + version + ')', body); }
  catch (e2) {}
  try {
    logSelfFinding_(getHub_(), { priority: 'جدی', category: 'دستورِ روتین‌ها',
      key: 'promptimpact-' + version,
      title: 'دستورِ روتین‌ها/تسک‌ها با نسخهٔ ' + version + ' هماهنگ نیست',
      detail: promptKindsMark_(kinds) + list.join(' ؛ '),
      instruction: 'فایلِ _PROMPT-<نوع>-v<N+1>.md با این فهرست در docs/prompts/ ریپو ساخته شود و در سرش «برای نسخهٔ ' +
                   'موتور: ' + version + '» بنویسد؛ موتور همان شب به درایو می‌آوردش و با دیدنِ همان نسخه این ردیف را می‌بندد.',
      owner: ROWNER_ENGSRC });
  } catch (e3) {}
  logLine_('اثرِ نسخهٔ ' + version + ' بر دستورِ روتین‌ها اعلام شد: ' + list.length + ' مورد.');
  return { sent: true, items: list, kinds: kinds };
}

/* ────────── راه‌اندازِ گردش‌کارهای گیت‌هاب با توکنِ صاحبِ برنامه (۸.۵۸) ──────────
 *
 * ۸.۵۵ کرانِ رندر را ده‌دقیقه‌ای کرد چون «هر ساعت» در عمل هر ۳ تا ۹ ساعت دوید. از
 * لحظهٔ عوض‌شدنش (۶ اکتبر ۱۳:۱۳ گرینویچ) تا ۱۸:۵۴ گیت‌هاب رندر را **یک بار** خودش
 * راه انداخت، به‌جای ~۳۴ بار، در حالی که گردش‌کارهای دیگرِ همین مخزن را می‌انداخت. زمان‌بندیِ گیت‌هاب
 * وعده نیست؛ «بهترین تلاش» است، و این مخزن زیرِ آن دیده نمی‌شود. وعدهٔ ۸.۵۵ از
 * **تنظیم** می‌آمد، نه از رویداد (۸.۵۴).
 *
 * موتور خودش می‌داند کِی کاری برای رانر نوشته؛ پس خودش رانر را راه می‌اندازد —
 * `workflow_dispatch`، با توکنی که فقط صاحبِ برنامه می‌سازد و فقط در Script
 * Properties می‌نشیند. ریپو عمومی است؛ توکن **هرگز** در کد، سیاهه، `_STATUS.json`
 * یا پیام نمی‌آید. سنجهٔ ۸۸.۵ این را از خروجیِ واقعی می‌سنجد.
 *
 * مرزها:
 * - **بی توکن یعنی رفتارِ دیروز**، و هیچ فراخوانِ شبکه‌ای (همهٔ مجموعه‌های قدیمی
 *   بی توکن‌اند؛ یک فراخوانِ تازه پاسخ‌های بدَل را جابه‌جا می‌کرد، ۷.۶۶).
 * - **پیامِ شکست علت و کار را به نام می‌گوید** (۴۰۱/۴۰۳/۴۰۴ هر کدام یک کارِ متفاوت
 *   از او می‌خواهند)، و توکنی که رد شد تا عوض نشده هر ساعت دوباره امتحان نمی‌شود:
 *   اثرِ انگشتِ کوتاهش نگه داشته می‌شود و توکنِ تازه همان لحظه امتحان می‌شود.
 * - **انقضا پیش از رسیدن گفته می‌شود**: گیت‌هاب تاریخش را در سرآیندِ هر پاسخ
 *   می‌دهد؛ توکنی که بی‌صدا منقضی شود همان «زنگی که فقط در حالتِ سالم کار
 *   می‌کند» است.
 */
function ghToken_() {
  try { return String(props_().getProperty(PK.GH_TOKEN) || '').trim(); } catch (e) { return ''; }
}

/** اثرِ انگشتِ کوتاهِ توکن — فقط برای «عوض شد یا نه»، هرگز خودِ توکن. */
function ghTokenFp_(tok) {
  if (!tok) return '';
  try {
    var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok, Utilities.Charset.UTF_8);
    var h = '';
    for (var i = 0; i < 4; i++) { var b = (d[i] + 256) % 256; h += (b < 16 ? '0' : '') + b.toString(16); }
    return h;
  } catch (e) { return String(tok.length); }
}

function ghKickState_() {
  try { var s = JSON.parse(props_().getProperty(PK.GH_KICK) || '{}'); return (s && typeof s === 'object') ? s : {}; }
  catch (e) { return {}; }
}
function ghKickSave_(s) { try { props_().setProperty(PK.GH_KICK, JSON.stringify(s)); } catch (e) {} }

/** پاسخِ گیت‌هاب ⇒ جمله‌ای که می‌گوید او چه کند. */
function ghKickWhy_(code, body) {
  var msg = '';
  try { var j = JSON.parse(body || '{}'); msg = String((j && j.message) || ''); } catch (e) { msg = ''; }
  if (!msg) msg = String(body || '').slice(0, 160);
  msg = msg.replace(/\s+/g, ' ').slice(0, 160);
  if (code === 401) return 'گیت‌هاب توکن را نپذیرفت (۴۰۱) — منقضی شده یا ناقص کپی شده؛ توکنِ تازه بسازید و جایش بگذارید.';
  if (code === 403) return 'توکن اجازهٔ راه‌اندازیِ گردش‌کار ندارد (۴۰۳) — در تنظیماتِ توکن، «Actions» باید «Read and write» باشد.' + (msg ? ' (' + msg + ')' : '');
  if (code === 404) return 'گیت‌هاب با این توکن مخزن یا گردش‌کار را نمی‌بیند (۴۰۴) — در «Repository access» مخزنِ ' + CFG.GITHUB_REPO + ' انتخاب نشده، یا «Actions» اجازه ندارد.';
  if (code === 422) return 'گیت‌هاب درخواست را نپذیرفت (۴۲۲): ' + msg;
  if (code === -1) return 'به گیت‌هاب نرسید: ' + msg;
  return 'پاسخِ ' + code + ' از گیت‌هاب' + (msg ? ': ' + msg : '');
}

/** «2026-10-06 12:00:00 UTC» ⇒ زمان؛ نامعلوم ⇒ NaN. */
function ghExpParse_(s) {
  s = String(s || '').trim();
  if (!s) return NaN;
  var t = Date.parse(s.replace(/\s*UTC$/i, 'Z').replace(' ', 'T'));
  if (isNaN(t)) t = Date.parse(s);
  return t;
}

/**
 * یک گردش‌کار را راه بینداز. `opt.force` فاصلهٔ کمینه را نادیده می‌گیرد (نه سقفِ
 * روزانه را). هیچ‌وقت پرتاب نمی‌کند.
 */
function ghKick_(wf, why, opt) {
  opt = opt || {};
  wf = String(wf || CFG.GH_RENDER_WF || 'render.yml');
  var tok = ghToken_();
  if (!tok) return { ok: false, noToken: true, why: 'بی توکن' };
  var st = ghKickState_(), w = st[wf] || {};
  var now = new Date(), nowMs = now.getTime(), nowS = nowStr_();
  var fp = ghTokenFp_(tok);
  var bad = /^(401|403|404)$/.test(String(w.code || ''));
  /* توکنی که رد شد، تا عوض نشده هر بار دوباره امتحان نمی‌شود؛ توکنِ تازه
     (اثرِ انگشتِ دیگر) همان لحظه امتحان می‌شود. */
  if (bad && w.fp === fp && !opt.force) {
    var badMs = Math.max(1, Number(CFG.GH_KICK_BAD_H) || 6) * 3600000;
    var tBad = parseWhen_(String(w.at || ''));
    if (!isNaN(tBad) && nowMs - tBad < badMs) return { ok: false, skipped: true, why: w.why };
  }
  if (!opt.force && !(bad && w.fp !== fp)) {
    var gapMs = Math.max(1, Number(CFG.GH_KICK_GAP_MIN) || 10) * 60000;
    var tLast = parseWhen_(String(w.at || ''));
    if (!isNaN(tLast) && nowMs - tLast < gapMs) return { ok: false, skipped: true, why: 'تازه راه افتاده بود' };
  }
  var day = Utilities.formatDate(now, CFG.TIMEZONE || 'Asia/Dubai', 'yyyy-MM-dd');
  if (w.day !== day) { w.day = day; w.nDay = 0; }
  var cap = Math.max(1, Number(CFG.GH_KICK_MAX_DAY) || 40);
  if ((Number(w.nDay) || 0) >= cap) return { ok: false, skipped: true, why: 'سقفِ روزانهٔ ' + cap + ' راه‌اندازی' };
  var url = 'https://api.github.com/repos/' + CFG.GITHUB_OWNER + '/' + CFG.GITHUB_REPO +
            '/actions/workflows/' + encodeURIComponent(wf) + '/dispatches';
  var code = 0, body = '', res = null;
  try {
    res = UrlFetchApp.fetch(url, {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json',
                 'X-GitHub-Api-Version': '2022-11-28' },
      payload: JSON.stringify({ ref: CFG.GITHUB_BRANCH || 'main' }) });
    code = Number(res.getResponseCode()) || 0;
    body = String(res.getContentText() || '');
  } catch (e) { code = -1; body = String((e && e.message) || e); }
  try {
    var hd = (res && res.getAllHeaders) ? (res.getAllHeaders() || {}) : {};
    for (var hk in hd) {
      if (Object.prototype.hasOwnProperty.call(hd, hk) &&
          /^github-authentication-token-expiration$/i.test(hk)) st.exp = String(hd[hk]);
    }
  } catch (eH) {}
  w.at = nowS; w.fp = fp; w.code = code;
  w.nDay = (Number(w.nDay) || 0) + 1;
  if (code === 204) {
    w.okAt = nowS; w.n = (Number(w.n) || 0) + 1; w.fail = 0; w.why = String(why || '');
    st[wf] = w; ghKickSave_(st);
    return { ok: true };
  }
  w.fail = (Number(w.fail) || 0) + 1; w.failAt = nowS; w.why = ghKickWhy_(code, body);
  st[wf] = w; ghKickSave_(st);
  try { logLine_('راه‌اندازیِ «' + wf + '» نشد: ' + w.why); } catch (eL) {}
  return { ok: false, code: code, why: w.why };
}

/** کاری برای رانر نوشته شد: نشانهٔ «منتظر» و همان لحظه یک راه‌اندازی. */
function ghRenderDue_(why) {
  if (CFG.GH_KICK_ON === false) return null;
  /* ۱۶.۵ — «رندر ۶ ساعت کارِ منتظر دارد (از ۰۲:۴۱)» در حالی که صفِ ویدئو ۰ ردیفِ «در انتظار» داشت و اجراهای #۹۴۷/#۹۴۸ هر کدام
     ۱۶ ثانیه بی‌کار برگشتند. نشانهٔ «منتظر» را فقط برداشتنِ **ویدئو** پاک می‌کند (`ytRenderDone_`)، ولی کاورِ پلی‌لیست، بنر،
     پیش‌نمایشِ موسیقی و ریلز هم آن را می‌گذاشتند — کاری که هیچ‌وقت «ویدئوی رسیده» نمی‌شود. پس فقط درخواستِ ویدئو نشانه
     می‌گذارد؛ بقیه یک راه‌اندازی می‌گیرند و cronِ ساعتیِ رانر پشتیبانشان است. */
  if (!/^درخواستِ رندرِ/.test(String(why || ''))) return ghKick_(CFG.GH_RENDER_WF || 'render.yml', why);
  try { props_().setProperty(PK.GH_RENDER_DUE, nowStr_() + '|' + String(why || '').slice(0, 80)); } catch (e) {}
  /* ۱۳.۹: DUE با هر درخواستِ تازه بازنویسی می‌شود، پس «از کِی منتظر» را نمی‌گوید — SINCE فقط بارِ اول. */
  try { if (!props_().getProperty(PK.GH_RENDER_SINCE)) props_().setProperty(PK.GH_RENDER_SINCE, nowStr_()); } catch (e2) {}
  return ghKick_(CFG.GH_RENDER_WF || 'render.yml', why);
}

function ghRenderDueClear_() {
  try { props_().deleteProperty(PK.GH_RENDER_DUE); } catch (e) {}
  try { props_().deleteProperty(PK.GH_RENDER_SINCE); props_().deleteProperty(PK.GH_RENDER_TOLD); } catch (e2) {}
}

/**
 * ۱۳.۹ — «هشدار برای رندر ۶ ساعت بدون آپلود». ۲۷ اکتبر رانر از ۱۵:۲۹ تا ۲۳:۵۷ هر بار
 * سرِ خواندنِ ریلیز مُرد و تنها خبرش ایمیل‌های خطای گیت‌هاب بود. این در ساعتی است و فقط
 * Properties می‌خوانَد؛ برای هر نوبتِ انتظار یک پیام، نه هر ساعت یکی.
 */
function ghRenderStallTell_() {
  var since = '';
  try { since = String(props_().getProperty(PK.GH_RENDER_SINCE) || ''); } catch (e) { return null; }
  if (!since) return null;
  var t = parseWhen_(since);
  var hrs = isNaN(t) ? 0 : (new Date().getTime() - t) / 3600000;
  if (hrs < Math.max(1, Number(CFG.GH_RENDER_ALERT_H) || 6)) return null;
  try { if (String(props_().getProperty(PK.GH_RENDER_TOLD) || '') === since) return null; } catch (e2) { return null; }
  var w = ghKickState_()[CFG.GH_RENDER_WF || 'render.yml'] || {};
  var msg = '⚠️ رندرِ ویدئو ' + faDigitsOut_(String(Math.floor(hrs))) + ' ساعت است کارِ منتظر دارد و هیچ ویدئویی برنداشته شده (از ' + since + ').' +
            (w.why ? '\nآخرین راه‌اندازی: ' + String(w.at || '') + ' — ' + String(w.why) : '') +
            '\nلاگِ آخرین اجرا: github.com/' + CFG.GITHUB_OWNER + '/' + CFG.GITHUB_REPO + '/actions/workflows/' + (CFG.GH_RENDER_WF || 'render.yml');
  var ok = false;
  try { ok = !!(tgEnabled_() && tgSend_(tgEsc_(msg))); } catch (eT) { ok = false; }
  try { logLine_(msg.replace(/\n/g, ' · ')); } catch (eL) {}
  if (ok) { try { props_().setProperty(PK.GH_RENDER_TOLD, since); } catch (eS) {} }
  return { hrs: Math.floor(hrs), told: ok };
}

/**
 * درِ ساعتی: فقط Script Properties (۷.۶۳/۷.۸۴). اگر کاری منتظر مانده و آخرین
 * راه‌اندازی کهنه است، دوباره — چون راه‌اندازیِ موفق هم ممکن است پشتِ اجرای
 * دیگری صف بکشد و آن اجرا کارِ تازه را نبیند. نشانه پس از `GH_RENDER_DUE_H`
 * ساعت خودش می‌افتد؛ برداشتِ ویدئو آن را زودتر پاک می‌کند.
 */
function ghRenderKickDue_() {
  if (CFG.GH_KICK_ON === false) return null;
  var v = '';
  try { v = String(props_().getProperty(PK.GH_RENDER_DUE) || ''); } catch (e) { return null; }
  if (!v) return null;
  var t = parseWhen_(v.split('|')[0]);
  var maxMs = Math.max(1, Number(CFG.GH_RENDER_DUE_H) || 24) * 3600000;
  if (isNaN(t) || new Date().getTime() - t > maxMs) { ghRenderDueClear_(); return null; }
  /* ۱۶.۵: نشانه‌ای که پیش از این نسخه از کارِ غیرِویدئویی گذاشته شد، این‌جا پاک می‌شود — نه ۲۴ ساعت بعد. */
  if (!/^درخواستِ رندرِ/.test(v.split('|').slice(1).join('|'))) { ghRenderDueClear_(); return null; }
  try { ghRenderStallTell_(); } catch (eSt) {}
  if (!ghToken_()) return null;
  var w = ghKickState_()[CFG.GH_RENDER_WF || 'render.yml'] || {};
  var tLast = parseWhen_(String(w.at || ''));
  var retryMs = Math.max(1, Number(CFG.GH_KICK_RETRY_MIN) || 50) * 60000;
  if (!isNaN(tLast) && new Date().getTime() - tLast < retryMs) return null;
  return ghKick_(CFG.GH_RENDER_WF || 'render.yml', 'کارِ رندر هنوز منتظر است');
}

/**
 * یک جمله برای هر روز، از Properties (بی هیچ خواندنِ شبکه). بی توکن «کارِ شما»
 * است نه ایراد — تصمیمِ اوست. شکستِ راه‌اندازی و نزدیکیِ انقضا ایراد است.
 */
function ghKickStatus_() {
  var wf = CFG.GH_RENDER_WF || 'render.yml';
  var out = { on: CFG.GH_KICK_ON !== false, token: !!ghToken_(), line: '', problem: '',
              exp: '', expDays: null, due: '', render: null };
  var st = ghKickState_(), w = st[wf] || {};
  out.render = { at: String(w.at || ''), okAt: String(w.okAt || ''), code: Number(w.code) || 0,
                 n: Number(w.n) || 0, nDay: Number(w.nDay) || 0, day: String(w.day || ''),
                 fail: Number(w.fail) || 0, why: String(w.why || '') };
  try { out.due = String(props_().getProperty(PK.GH_RENDER_DUE) || '').split('|')[0]; } catch (e) {}
  out.exp = String(st.exp || '');
  var te = ghExpParse_(out.exp);
  if (!isNaN(te)) out.expDays = Math.floor((te - new Date().getTime()) / 86400000);
  if (!out.on) { out.line = 'راه‌اندازِ رندر: خاموش (تنظیم).'; return out; }
  if (!out.token) {
    out.line = '⟨شما⟩ راه‌اندازِ رندر: توکنِ گیت‌هاب گذاشته نشده — ویدئوها منتظرِ زمان‌بندیِ ' +
               'خودِ گیت‌هاب می‌مانند که ساعت‌ها جا می‌اندازد. بگذاریدش: منوی موتور ⇐ «۳) توکنِ گیت‌هاب» (ساختنش: README، «توکنِ راه‌اندازِ رندر»).';
    return out;
  }
  var today = Utilities.formatDate(new Date(), CFG.TIMEZONE || 'Asia/Dubai', 'yyyy-MM-dd');
  /* خطای دسترسی همان بارِ اول ایراد است (کاری از او می‌خواهد)؛ خطای شبکه فقط
     وقتی تکرار شد — یک قطعیِ گذرا نباید ایمیلِ روز را قرمز کند. */
  var authBad = /^(401|403|404|422)$/.test(String(out.render.code));
  var failing = out.render.code && out.render.code !== 204 &&
                (authBad ? out.render.fail > 0 : out.render.fail >= 2);
  if (failing) {
    out.problem = 'راه‌اندازِ رندر نشد (' + out.render.fail + ' بارِ پیاپی، آخرین ' + out.render.at + '): ' + out.render.why;
    out.line = '❌ ' + out.problem;
    return out;
  }
  var warn = Math.max(1, Number(CFG.GH_TOKEN_WARN_DAYS) || 14);
  if (out.expDays !== null && out.expDays <= warn) {
    out.problem = 'توکنِ راه‌اندازِ رندر ' + (out.expDays < 0 ? 'منقضی شده' : out.expDays + ' روزِ دیگر منقضی می‌شود') +
                  ' (' + out.exp + ') — توکنِ تازه بسازید و جایِ قبلی بگذارید.';
  }
  out.line = 'راه‌اندازِ رندر: توکن هست · ' +
    (out.render.okAt ? 'آخرین راه‌اندازی ' + out.render.okAt + ' · امروز ' +
       (out.render.day === today ? out.render.nDay : 0) + ' بار' : 'هنوز لازم نشده') +
    (out.due ? ' · کارِ منتظر از ' + out.due : '') +
    (out.expDays !== null ? ' · انقضا ' + out.expDays + ' روزِ دیگر' : '') + '.';
  return out;
}

/* ══ جای گذاشتنِ توکن، از منو (۸.۵۹) ══
   ۸.۵۸ گفت «توکن را در Script Properties بگذارید» و همان شب معلوم شد او
   نمی‌تواند: صفحهٔ تنظیماتِ Apps Script وقتی ویژگی‌ها از ۵۰ بیشتر باشند
   فهرست را **فقط‌خواندنی** می‌کند و می‌گوید «از راهِ PropertiesService». این
   پروژه بیش از ۵۰ دارد. پس دستوری که دادیم انجام‌شدنی نبود — همان شکلِ
   `LV_GEN_ENABLED` در ۸.۱۵: دستوری بی در.

   درِ درست همان است که «۱) ثبت کلید Gemini» از روزِ اول بوده: منو. و ذخیره
   به‌تنهایی کافی نیست؛ همان لحظه یک بار گیت‌هاب پرسیده می‌شود، چون «ذخیره
   شد» بی آزمون همان ادعای بی‌ورودی است (۷.۷۹) — او فقط وقتی می‌فهمد توکن
   درست ساخته شده که گیت‌هاب ۲۰۴ داده باشد.

   مرزها:
   • توکن هرگز برگردانده، نشان داده یا ثبت نمی‌شود — فقط اثرِ انگشتِ کوتاهش.
   • متنی که شکلِ توکنِ گیت‌هاب ندارد **رد** می‌شود و چیزی ذخیره نمی‌شود: نامِ
     توکن یا نیمی از آن که اشتباهی کپی شود، باید همان‌جا گفته شود، نه فردا با ۴۰۱.
   • توکنِ ردشده (۴۰۱/۴۰۳/۴۰۴) **می‌مانَد**: ۴۰۳ را با عوض‌کردنِ دسترسیِ همان توکن
     در گیت‌هاب می‌شود درست کرد، بی ساختنِ دوباره؛ و خطِ روزانه کارِ بعدی را می‌گوید.
   • انقضای توکنِ قبلی پاک می‌شود — توکنِ «بی انقضا» سرآیندی نمی‌فرستد و تاریخِ
     کهنه وگرنه هشدارِ دروغ می‌داد. */
function ghTokenSet_(raw) {
  var s = String(raw == null ? '' : raw).replace(/^[\s"'«»`]+|[\s"'«»`]+$/g, '');
  if (!s) return { ok: false, saved: false, why: 'چیزی چسبانده نشد.' };
  if (/^(حذف|پاک|delete|clear)$/i.test(s)) {
    try { props_().deleteProperty(PK.GH_TOKEN); } catch (eD) {}
    return { ok: true, saved: false, cleared: true,
             why: 'توکن برداشته شد؛ از این پس رانرِ ویدئو فقط با زمان‌بندیِ خودِ گیت‌هاب می‌دود.' };
  }
  if (/\s/.test(s)) return { ok: false, saved: false,
    why: 'متن فاصله یا خطِ تازه دارد — احتمالاً چیزِ دیگری هم با توکن کپی شده. فقط خودِ توکن را بچسبانید.' };
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(s)) return { ok: false, saved: false,
    why: 'این شکلِ توکنِ گیت‌هاب نیست: توکن با github_pat_ شروع می‌شود و ده‌ها نویسه دارد. ' +
         'نامِ توکن یا تکه‌ای از آن کافی نیست؛ دکمهٔ کپیِ کنارِ خودِ توکن را بزنید.' };
  props_().setProperty(PK.GH_TOKEN, s);
  var fp = ghTokenFp_(s);
  try { var st = ghKickState_(); delete st.exp; ghKickSave_(st); } catch (eS) {}
  var r = {};
  try { r = ghKick_(CFG.GH_RENDER_WF || 'render.yml', 'آزمونِ توکن', { force: true }) || {}; }
  catch (eK) { r = { ok: false, why: String((eK && eK.message) || eK) }; }
  var out = { ok: !!r.ok, saved: true, fp: fp, code: r.ok ? 204 : (Number(r.code) || 0),
              skipped: !!r.skipped, why: String(r.why || '') };
  if (r.ok) {
    var ks = {};
    try { ks = ghKickStatus_(); } catch (eT) {}
    out.why = 'گیت‌هاب پذیرفت (۲۰۴) و رانرِ ویدئو همین حالا یک بار راه افتاد. از این پس موتور هر بار ' +
              'کاری برای رانر بنویسد خودش راهش می‌اندازد. ' +
              (ks.expDays !== null && ks.expDays !== undefined ? 'انقضا: ' + ks.expDays + ' روزِ دیگر.' : 'تاریخِ انقضا ندارد.');
  }
  try { logLine_('توکنِ راه‌اندازِ رندر گذاشته شد (اثرِ انگشت ' + fp + '): ' +
                 (r.ok ? 'گیت‌هاب پذیرفت' : 'آزمون: ' + out.why)); } catch (eL) {}
  return out;
}

/* ══ کلیدِ اینستاگرام (۹.۱۹) ══
   «چون تعداد متغیرها در اسکریپت زیاد شده دیگه دستی نمیتونم اضافه کنم» — صفحهٔ تنظیماتِ Apps Script با بیش از ۵۰
   ویژگی فقط‌خواندنی است (۸.۵۹)، پس کلیدِ متا هم از همان درِ منو می‌نشیند که توکنِ گیت‌هاب. و ذخیره «انجام شد» نیست:
   کلید همان لحظه با Graph API آزموده می‌شود — صفحه‌هایی که می‌بیند و حسابِ اینستاگرامِ وصل به آن — بی هیچ انتشاری.
   خودِ کلید هیچ‌جا نوشته یا چاپ نمی‌شود: نه در سیاهه، نه در پنجره؛ فقط اثرِ انگشتِ هشت‌حرفی. و در سرآیندِ
   Authorization می‌رود، نه در نشانی — نشانی در سیاهه‌ها و خطاها می‌ماند. */
function igToken_() {
  try { return String(props_().getProperty(PK.IG_TOKEN) || '').trim(); } catch (e) { return ''; }
}

/** با کلید از Graph می‌پرسد: کدام صفحه‌ها و کدام حسابِ اینستاگرامِ وصل ⇒ {ok, ig, user, page, pageName, code, why}. */
function igCheck_(tok) {
  var url = String(CFG.IG_GRAPH || 'https://graph.facebook.com/v23.0') +
            '/me/accounts?fields=id,name,instagram_business_account%7Bid,username%7D&limit=25';
  var res;
  try {
    res = UrlFetchApp.fetch(url, { method: 'get', muteHttpExceptions: true,
                                   headers: { Authorization: 'Bearer ' + tok } });
  } catch (e) { return { ok: false, code: -1, why: 'به متا نرسید: ' + String((e && e.message) || e).slice(0, 120) }; }
  var code = res.getResponseCode(), j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (eJ) { j = {}; }
  if (code !== 200) {
    var m = String((j.error && j.error.message) || '').replace(/\s+/g, ' ').slice(0, 160);
    if (code === 401 || (j.error && j.error.code === 190)) return { ok: false, code: code, why: 'متا کلید را نپذیرفت — منقضی یا ناقص کپی شده. (' + m + ')' };
    return { ok: false, code: code, why: 'پاسخِ ' + code + ' از متا' + (m ? ': ' + m : '') };
  }
  var pages = (j.data instanceof Array) ? j.data : [];
  if (!pages.length) return { ok: false, code: 200, why: 'کلید درست است ولی هیچ صفحهٔ فیسبوکی نمی‌بیند — در System users ← engine-bot ← Assign assets صفحه را با Full control بدهید و کلید را از نو بسازید.' };
  for (var i = 0; i < pages.length; i++) {
    var a = pages[i] && pages[i].instagram_business_account;
    if (a && a.id) return { ok: true, code: 200, ig: String(a.id), user: String(a.username || ''),
                            page: String(pages[i].id || ''), pageName: String(pages[i].name || '') };
  }
  return { ok: false, code: 200, why: 'صفحهٔ «' + String(pages[0].name || '') + '» دیده شد ولی حسابِ اینستاگرامی به آن وصل نیست — در Pages ← Connected assets وصلش کنید.' };
}

/** چسباندن ⇒ ذخیره ⇒ آزمونِ بی‌انتشار. آزمودنی، جدا از پنجره. */
function igTokenSet_(raw) {
  var s = String(raw == null ? '' : raw).replace(/^[\s"'«»`]+|[\s"'«»`]+$/g, '');
  if (!s) return { ok: false, saved: false, why: 'چیزی چسبانده نشد.' };
  if (/^(حذف|پاک|delete|clear)$/i.test(s)) {
    try { props_().deleteProperty(PK.IG_TOKEN); props_().deleteProperty(PK.IG_ACCT); } catch (eD) {}
    return { ok: true, saved: false, cleared: true, why: 'کلیدِ اینستاگرام برداشته شد.' };
  }
  if (/\s/.test(s)) return { ok: false, saved: false,
    why: 'متن فاصله یا خطِ تازه دارد — احتمالاً چیزِ دیگری هم با کلید کپی شده. فقط خودِ کلید را بچسبانید.' };
  if (!/^EA[A-Za-z0-9]{40,}$/.test(s)) return { ok: false, saved: false,
    why: 'این شکلِ کلیدِ متا نیست: کلید با EA شروع می‌شود و صدها نویسه دارد. دکمهٔ Copyِ کنارِ همان کلیدی را بزنید که Generate token ساخت.' };
  props_().setProperty(PK.IG_TOKEN, s);
  var fp = ghTokenFp_(s);
  var r = igCheck_(s);
  var out = { ok: !!r.ok, saved: true, fp: fp, code: r.code, why: String(r.why || '') };
  if (r.ok) {
    try { props_().setProperty(PK.IG_ACCT, JSON.stringify({ ig: r.ig, user: r.user, page: r.page, pageName: r.pageName,
                                                            at: nowStr_(), fp: fp })); } catch (eS) {}
    out.ig = r.ig; out.user = r.user;
    out.why = 'متا پذیرفت: صفحهٔ «' + r.pageName + '» و اینستاگرامِ @' + r.user + ' دیده شد. چیزی منتشر نشد.';
  }
  try { logLine_('کلیدِ اینستاگرام گذاشته شد (اثرِ انگشت ' + fp + '): ' + (r.ok ? '@' + r.user : out.why)); } catch (eL) {}
  return out;
}

/** درِ منو برای کلیدِ اینستاگرام. */
function setInstagramToken() {
  var ui = ui_();
  if (!ui) throw new Error('این گزینه را از داخل شیت CONTENT-HUB اجرا کنید.');
  var cur = igToken_();
  var r = ui.prompt('کلیدِ اینستاگرام (متا)',
    'کلیدی را که در System users ← engine-bot ← Generate token ساختید (با EA شروع می‌شود) این‌جا بچسبانید.\n' +
    'جای دیگری نچسبانید — نه ایمیل، نه تلگرام، نه شیت.\n' +
    (cur ? 'کلیدی از قبل هست (اثرِ انگشت ' + ghTokenFp_(cur) + ')؛ چسباندنِ تازه جایش را می‌گیرد. برای برداشتنش بنویسید «حذف».' : ''),
    ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  var out = igTokenSet_(r.getResponseText());
  var head = out.cleared ? '🗑 ' : out.ok ? '✅ ذخیره شد. ' : out.saved ? '⚠️ ذخیره شد، ولی: ' : '❌ ذخیره نشد: ';
  ui.alert(head + out.why + (out.fp ? '\n(اثرِ انگشتِ کلید: ' + out.fp + ')' : ''));
  return out;
}

/** درِ منو. پنجره‌ای مثلِ «ثبت کلید Gemini»؛ کار در `ghTokenSet_` است تا آزمودنی باشد. */
function setGitHubToken() {
  var ui = ui_();
  if (!ui) throw new Error('این گزینه را از داخل شیت CONTENT-HUB اجرا کنید.');
  var cur = ghToken_();
  var r = ui.prompt('توکنِ گیت‌هاب — راه‌اندازِ خودکارِ ویدئو',
    'توکنی را که در گیت‌هاب ساختید (با github_pat_ شروع می‌شود) این‌جا بچسبانید.\n' +
    'جای دیگری نچسبانید — نه ایمیل، نه تلگرام، نه شیت.\n' +
    (cur ? 'توکنی از قبل هست (اثرِ انگشت ' + ghTokenFp_(cur) + ')؛ چسباندنِ تازه جایش را می‌گیرد. ' +
           'برای برداشتنش بنویسید «حذف».' : ''),
    ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return null;
  var out = ghTokenSet_(r.getResponseText());
  var head = out.cleared ? '🗑 ' : out.ok ? '✅ ذخیره شد. ' : out.saved ? '⚠️ ذخیره شد، ولی: ' : '❌ ذخیره نشد: ';
  ui.alert(head + out.why + (out.fp ? '\n(اثرِ انگشتِ توکن: ' + out.fp + ')' : ''));
  return out;
}
