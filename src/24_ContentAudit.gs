/* ═════════════════════════════════════════════════════════════════════════
   24_ContentAudit.gs — دیدبانِ محتوا

   ══ چه چیزی را حل می‌کند ══
   پاسِ وفاداریِ زمانِ تولید (fidelityCheck_) واژه‌ای است. نقل‌قولی که در متنِ
   خام نیست، جملهٔ سی‌واژه‌ای، نویسهٔ عربی و عبارتِ پیوندِ کلیشه‌ای را می‌گیرد.
   ولی سه پرسشی که صاحبِ برنامه می‌پرسد از جنسِ دیگری‌اند:

     • این عکس/ویدیو اصلاً برای این بخش درست انتخاب شده بود؟
     • پیوندی که بین این چند آیتمِ بی‌ربط ساخته شده، واقعی است یا سرِهم‌بندی؟
     • چیزی گفته شده که در خودِ خام نبوده؟

   هیچ‌کدام با شمردنِ واژه فهمیده نمی‌شود؛ قضاوتِ معنایی می‌خواهد. و این
   قضاوت را نمی‌شود وسطِ تولید کرد: مهلتِ شش‌دقیقه‌ایِ Apps Script جا ندارد،
   و اگر مدل بد جواب دهد قسمت خراب می‌شود. پس کار دو تکه شده است:

     ۱) لحظهٔ تولید — «عکس‌برداری». همان‌جا که متنِ نهایی و متن‌های خام هر دو
        در حافظه‌اند، یک پرونده نوشته می‌شود. این تنها لحظه‌ای است که این دو
        کنارِ هم‌اند.
     ۲) فردا — «داوری». عکس خوانده می‌شود و مدل سرِ فرصت قضاوت می‌کند.

   ══ چرا عکس، و نه خواندنِ دوبارهٔ شیت ══
   تحلیلگرهای منبع ردیف‌ها را بازنویسی می‌کنند. اگر فردا متنِ نهایی را با
   ردیفِ امروزِ شیت بسنجیم، داریم آن را با متنی می‌سنجیم که ممکن است بعد از
   ساختِ قسمت عوض شده باشد — و نتیجه بی‌معنی است. عکس، متنِ خام را همان‌طور
   که واقعاً به مدل داده شد نگه می‌دارد.

   ══ چرا هر پادکستِ آینده هم خودبه‌خود پوشش داده می‌شود ══
   اینجا هیچ فهرستی از برنامه‌ها نیست. داوری هر عکسی را که در پوشه ببیند
   می‌سنجد، و خودِ عکس نامِ برنامه و هدفش را با خود دارد. یعنی یک پادکستِ
   تازه فقط کافی است هنگام تولید `auditSnap_` را صدا بزند؛ از همان شب در
   گزارش‌ها و تب می‌آید، بی آنکه یک خط از این فایل عوض شود. فهرستی که باید
   به‌روز نگه داشته شود، فهرستی است که یک روز فراموش می‌شود.

   ══ مرزِ «مدل پیشنهاد می‌دهد، کد تصمیم می‌گیرد» ══
   مدل فقط برچسب می‌زند. شدت، مسئول، و اینکه اصلاً یافته‌ای ثبت شود یا نه را
   کد تعیین می‌کند. مدلی که یک روز بدخلقی کند نباید بتواند نسخهٔ کد بسازد.

   ══ دو مسیرِ اصلاح، نه یکی ══
   • ایرادِ مدل (منبعِ نامناسب، پیوندِ ساختگی، حرفِ فراتر از خام) →
     `ROWNER_ENGINE` → دستور در تب گزارش‌ها → قسمتِ بعد همان را در پرامپت
     می‌بیند و خودش را اصلاح می‌کند.
   • ایرادِ سازوکار (بخش‌ها اصلاً منبع نگرفته‌اند، اِسناد به شناسهٔ ناموجود،
     عکس نوشته نشده) → `ROWNER_CODE` → صفِ «نیازمند تعویض کد» → نسخهٔ تازهٔ
     موتور. این همان چیزی است که با دستور به مدل حل نمی‌شود، چون مدل اصلاً
     مقصر نیست.
   یک شبِ بدِ اِسناد می‌تواند اتفاقی باشد؛ `AUDIT_CODE_AFTER` شبِ پیاپی یعنی
   سازوکار خراب است. بی این شمارنده، یک اختلالِ گذرا یک نسخهٔ بی‌مورد می‌ساخت.
   ═════════════════════════════════════════════════════════════════════════ */

/** پوشهٔ عکس‌های محتوا در OUTPUT؛ اگر نبود ساخته می‌شود. */
function auditFolder_() {
  var root = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
  var name = CFG.AUDIT_FOLDER || 'بایگانی — سنجهٔ محتوا';
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

function auditSnapName_(show, epNum) {
  return '_AUDIT-' + String(show || 'show') + '-' + ('000' + epNum).slice(-3) + '.json';
}

/** نوشتنِ یک JSON در پوشهٔ عکس‌ها (ریشه را شلوغ نمی‌کند). */
function auditPutJson_(name, obj) {
  var folder = auditFolder_();
  var body = JSON.stringify(obj);
  var it = folder.getFilesByName(name);
  if (it.hasNext()) {
    var f = it.next();
    f.setContent(body);
    while (it.hasNext()) { try { it.next().setTrashed(true); } catch (e) {} }
    return f;
  }
  return folder.createFile(Utilities.newBlob(body, 'application/json', name));
}

function auditReadJson_(file) {
  try { return JSON.parse(file.getBlob().getDataAsString('UTF-8')); }
  catch (e) { return null; }
}

function auditCut_(s, n) {
  var t = String(s === null || s === undefined ? '' : s);
  return t.length > n ? t.slice(0, n) : t;
}

/* ──────────────────────────── ۱) عکس‌برداری ──────────────────────────── */

/**
 * عکسِ یک قسمت: متنِ نهایی، متن‌های خامی که ازشان ساخته شده، و نشانه‌های
 * واژه‌ایِ همان لحظه.
 *
 * از دلِ تولید صدا زده می‌شود، دقیقاً کنارِ fidelityCheck_ — تنها جایی که هر
 * دو طرفِ مقایسه در دست‌اند. شکستش نباید تولید را بکشد، پس فراخوانش در
 * try/catch است و خودش هم چیزی پرتاب نمی‌کند.
 *
 *   show   کلیدِ برنامه ('variety' | 'special' | هر کلیدِ تازه)
 *   meta   {showName, episode, title, category, targetMin}
 *   ep     {hook, outro, connection, sections:[{heading, narration, sourceIds}]}
 *   items  [{id, kind, topic, msg, summary, body}]  — متنِ خام
 *   lex    خروجیِ fidelityCheck_ (اختیاری)
 */
function auditSnap_(show, meta, ep, items, lex) {
  if (CFG.AUDIT_ENABLED === false) return null;
  meta = meta || {};
  /* هرگز کمتر از آنچه نویسنده دید (۲۳.۳): سقفِ عکس ۱۲۰۰ بود و سقفِ نویسنده ۱۶۰۰، و همان تفاوت «فراتر از خام» می‌ساخت. */
  var bodyMax = Math.max(Number(CFG.AUDIT_BODY_MAX) || 0, ITEM_SEEN_.body);
  var narrMax = Number(CFG.AUDIT_NARR_MAX) || 4000;

  var used = {}, secs = [];
  var raw = (ep && ep.sections) || [];
  for (var i = 0; i < raw.length; i++) {
    var s = raw[i] || {};
    var ids = [];
    for (var k = 0; k < (s.sourceIds || []).length; k++) {
      var id = String(s.sourceIds[k] || '').trim();
      if (id) { ids.push(id); used[id] = 1; }
    }
    secs.push({ i: i, heading: auditCut_(s.heading, 200),
                narration: auditCut_(s.narration, narrMax), ids: ids });
  }

  // فقط منابعی که واقعاً اِسناد داده شده‌اند نگه داشته می‌شوند، به‌علاوهٔ
  // سقفی از بقیه: بی آن سقف، عکسِ یک قسمتِ پرمنبع از حدِ فایل می‌گذشت.
  var src = {}, extra = 0;
  for (var j = 0; j < (items || []).length; j++) {
    var it = items[j] || {};
    var iid = String(it.id || '');
    if (!iid) continue;
    if (!used[iid]) { if (extra >= 30) continue; extra++; }
    /* ══ متنِ خودِ درس کامل ذخیره می‌شود (۸.۶۶) ══
     * `whole` یعنی «این خودِ متنِ درس است، نه یک قلمِ بانک». داورِ درس‌نامه
     * بخش را با همین متن می‌سنجد؛ ۱۲۰۰ نویسه از قطعه‌ای چهارده‌هزارنویسه‌ای
     * یعنی مثالِ خودِ کتاب «فراتر از خام» (درس‌های ۳۹ و ۴۰: باد و بلوط،
     * پس‌زدنِ خودرو، دارکوب). `len` طولِ واقعی است، تا داوری بداند چه دید. */
    var whole = it.whole === true;
    var bMax = whole ? Math.max(bodyMax, Number(CFG.AUDIT_LESSON_BODY_MAX) || 16000) : bodyMax;
    var bodyS = String(it.body === null || it.body === undefined ? '' : it.body);
    src[iid] = { kind: String(it.kind || ''), topic: auditCut_(it.topic, ITEM_SEEN_.topic),
                 msg: auditCut_(it.msg, ITEM_SEEN_.msg), summary: auditCut_(it.summary, bodyMax),
                 body: auditCut_(bodyS, bMax), len: bodyS.length };
    if (whole) src[iid].whole = true;
    /* ۲۳.۳: عینِ متنی که نویسنده از این منبع در پرسشِ خودش دید — نه بازسازیِ آن. نویسندهٔ درس‌نامه قلم‌های بانک را از
       جای دیگری و کوتاه‌تر می‌بیند، پس برای آن همان فیلدهای بالا بس است. */
    else if (used[iid] && String(show) !== ENRICH_SHOW_SPECIAL) src[iid].seen = itemSeenText_(it);
  }

  var snap = {
    v: 1, show: String(show || ''), showName: String(meta.showName || ''),
    episode: Number(meta.episode) || 0, at: nowStr_(),
    title: auditCut_(meta.title, 300), category: String(meta.category || ''),
    targetMin: Number(meta.targetMin) || 0,
    hook: auditCut_((ep && ep.hook) || '', 1500),
    outro: auditCut_((ep && ep.outro) || '', 1500),
    connection: auditCut_((ep && ep.connection) || '', 1500),
    sections: secs, sources: src,
    lex: (lex || []).slice(0, 20).map(function (x) {
      return { kind: String(x.kind || ''), section: String(x.section || ''),
               text: auditCut_(x.text, 200) };
    })
  };

  try {
    auditPutJson_(auditSnapName_(show, snap.episode), snap);
    logLine_('عکسِ محتوای «' + (snap.showName || snap.show) + '» قسمت ' +
             snap.episode + ' گرفته شد (' + secs.length + ' بخش، ' +
             Object.keys(src).length + ' منبع).');
    return snap;
  } catch (e) {
    logLine_('عکسِ محتوا گرفته نشد: ' + e.message);
    return null;
  }
}

/* ──────────────────────── ۲) وارسی‌های قطعی (بی مدل) ──────────────────── */

/**
 * آنچه بی پرسیدن از مدل معلوم است: آیا اصلاً اِسناد انجام شده؟
 *
 * این‌ها ایرادِ کد را از ایرادِ نگارش جدا می‌کنند. بخشی که هیچ شناسه‌ای ندارد
 * یعنی موتور نتوانسته منبع را به بخش وصل کند؛ هر قضاوتی دربارهٔ «انتخابِ
 * درست» روی چنین بخشی بی‌پایه است.
 */
function auditDeterministic_(snap) {
  var out = { sections: 0, noSrc: 0, broken: 0, brokenIds: [], attribPct: 0, dup: 0 };
  var secs = (snap && snap.sections) || [], src = (snap && snap.sources) || {};
  var seen = {};
  out.sections = secs.length;
  for (var i = 0; i < secs.length; i++) {
    var ids = secs[i].ids || [];
    if (!ids.length) { out.noSrc++; continue; }
    for (var k = 0; k < ids.length; k++) {
      if (!Object.prototype.hasOwnProperty.call(src, ids[k])) {
        out.broken++;
        if (out.brokenIds.length < 8) out.brokenIds.push(ids[k]);
      }
      if (seen[ids[k]]) out.dup++;
      seen[ids[k]] = 1;
    }
  }
  out.attribPct = out.sections
    ? Math.round(((out.sections - out.noSrc) / out.sections) * 100) : 0;
  return out;
}

/* ────────────────────────── ۳) داوریِ معنایی ──────────────────────────── */

/* همهٔ فیلدها رشته‌اند. مدلِ این ریپو هر schema حاویِ integer/number/boolean را
   رد می‌کند؛ run_real_test.js این قاعده را روی کلِ کد نگه می‌دارد. */
var AUDIT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string' },
    advice: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          i: { type: 'string' },
          fit: { type: 'string' },
          linked: { type: 'string' },
          faithful: { type: 'string' },
          why: { type: 'string' }
        },
        required: ['i', 'fit', 'linked', 'faithful', 'why']
      }
    }
  },
  required: ['verdict', 'sections']
};

var AUDIT_FIT_BAD = 'نامناسب';
var AUDIT_LINK_BAD = 'ساختگی';
var AUDIT_FAITH_BAD = 'فراتر';

/**
 * متنِ خودِ درس، یک بار و کامل، برای داورِ درس‌نامه (۸.۶۶).
 *
 * تا ۸.۶۵ هر بخش متنِ خامش را با `auditSourceText_` می‌گرفت: ۹۰۰ نویسهٔ اول از
 * ۱۲۰۰ِ ذخیره‌شده، از قطعه‌ای تا چهارده‌هزار نویسه. داور خودش نوشت «مثالِ وزشِ باد
 * و درختانِ بلوط در متنِ خام (C1 و C2) نیست و از متنِ اصلیِ کتاب که در تکه‌ها
 * غایب است آمده» — مثالِ خودِ آئودی، که در `_AUDIT-special-062.json` درست در
 * نویسهٔ ۱۱۰۰ِ C2 شروع می‌شد و بریده شده بود. پس «فراتر از خام» هر شب برای
 * درسِ وفادار، و دستوری به قسمتِ بعد که «فقط آنچه در خام هست را بگو»: یعنی
 * مثال‌های کتاب را کنار بگذار (۶٫۱۰، این بار از درِ سقف).
 *
 * متنِ درس = منبعی با `whole`، یا در عکس‌های پیش از ۸.۶۶ هر شناسهٔ `C<n>`ِ
 * درس‌نامه. هر کدام یک بار، به ترتیبِ شماره، و کل زیرِ AUDIT_LESSON_PROMPT_MAX.
 * آنچه کامل دیده نشد در `cut` می‌آید و کد (نه فقط پرامپت) «فراتر»ِ آن بخش را
 * «نسنجیده» می‌شمارد: نبودنِ مثال در یک بریده شاهدِ افزودن نیست.
 */
function auditLessonText_(snap) {
  var out = { text: '', ids: [], shown: {}, cut: {} };
  /* میان‌بُر، نه سد: در «از همه جا» نه `whole` هست نه شناسهٔ C<n> (شناسه‌ها
     شناسهٔ درایوند)، پس پالایهٔ پایین هم همان را می‌دهد (شکستنش سبز ماند، ۷٫۷۱). */
  if (!snap || String(snap.show) !== ENRICH_SHOW_SPECIAL) return out;
  var src = snap.sources || {};
  var legacy = Number(CFG.AUDIT_BODY_MAX) || 1200;
  var ids = Object.keys(src).filter(function (k) {
    return src[k] && (src[k].whole === true || /^C[0-9]+$/.test(k));
  }).sort(function (a, b) {
    var na = /^C([0-9]+)$/.exec(a), nb = /^C([0-9]+)$/.exec(b);
    if (na && nb) return Number(na[1]) - Number(nb[1]);
    return a < b ? -1 : a > b ? 1 : 0;
  });
  if (!ids.length) return out;
  var total = 0;
  for (var i = 0; i < ids.length; i++) total += String(src[ids[i]].body || '').length;
  var cap = Number(CFG.AUDIT_LESSON_PROMPT_MAX) || 48000;
  var parts = [];
  for (var j = 0; j < ids.length; j++) {
    var s = src[ids[j]], body = String(s.body || '');
    var room = total > cap ? Math.floor(cap * body.length / total) : body.length;
    var shown = body.slice(0, room);
    var len = Number(s.len) > 0 ? Number(s.len) : (body.length >= legacy ? 0 : body.length);
    var whole = len > 0 && shown.length >= len;
    if (!whole) out.cut[ids[j]] = true;
    out.shown[ids[j]] = true;
    out.ids.push(ids[j]);
    parts.push('• ' + ids[j] + (whole ? '' : ' [بریده: فقط ' + shown.length + ' نویسهٔ اول' +
               (len ? ' از ' + len : '') + ' دیده می‌شود]') + ':\n' + shown);
  }
  out.text = parts.join('\n\n');
  return out;
}

/** عکسِ پیش از ۲۳.۳ کمتر از آنچه نویسندهٔ «از همه جا» دید ذخیره می‌کرد (موضوع و پیام ۳۰۰، متن ۱۲۰۰ نویسه). کم آمده؟ */
function auditStoredCut_(s) {
  if (!s || s.seen) return false;
  var b = String(s.body || '').length;
  var len = Number(s.len) > 0 ? Number(s.len) : (b >= 1200 ? ITEM_SEEN_.body : b);
  return b < Math.min(len, ITEM_SEEN_.body) ||
         String(s.topic || '').length === 300 || String(s.msg || '').length === 300;
}

/**
 * متنِ منبع‌های غیرِدرس، همان‌قدر که نویسنده دید (۲۳.۳). برمی‌گرداند `{text:{id}, cut:{id}}`.
 *
 * تا ۲۳.۲ موضوع + پیام + خلاصه + متنِ فایل به هم می‌چسبید و سرِ ۹۰۰ نویسه بریده می‌شد؛ متنِ خودِ فایل آخرِ صف است، پس
 * همان می‌افتاد. قسمتِ ۱۲۲: «فراتر از خام: ۴»، و هر چهار جزئیات در متنِ همان فایل‌ها بود. حالا کاملِ آنچه ذخیره شده
 * می‌رود، زیرِ یک سقفِ کل؛ و اگر جایی کم آمد `cut` می‌گوید تا «فراتر»ِ آن بخش «نسنجیده» شمرده شود.
 */
function auditItemTexts_(snap, shown) {
  var out = { text: Object.create(null), cut: Object.create(null) };
  var src = (snap && snap.sources) || {}, secs = (snap && snap.sections) || [];
  var lesson = String((snap && snap.show) || '') === ENRICH_SHOW_SPECIAL;
  var full = Object.create(null), total = 0;
  for (var i = 0; i < secs.length; i++) {
    var ids = secs[i].ids || [];
    for (var k = 0; k < ids.length; k++) {
      var s = src[ids[k]];
      if (!s || (shown && shown[ids[k]])) continue;
      if (full[ids[k]] === undefined) {
        full[ids[k]] = s.seen ? String(s.seen)
          : [s.topic, s.msg, s.summary, s.body].filter(function (x) { return x; }).join(' — ');
      }
      total += full[ids[k]].length;
    }
  }
  var cap = Number(CFG.AUDIT_LESSON_PROMPT_MAX) || 48000;
  for (var id in full) {
    var room = total > cap ? Math.floor(cap * full[id].length / total) : full[id].length;
    out.text[id] = full[id].slice(0, room);
    if (room < full[id].length || (!lesson && auditStoredCut_(src[id]))) out.cut[id] = true;
  }
  return out;
}

/** کدام بخش‌ها دستِ‌کم یک منبع را بریده دیدند — قطعهٔ درس (`auditLessonText_`) یا آیتم (`auditItemTexts_`). */
function auditCutSecs_(snap) {
  var lt = auditLessonText_(snap), tx = auditItemTexts_(snap, lt.shown), out = [];
  var secs = (snap && snap.sections) || [];
  for (var i = 0; i < secs.length; i++) {
    var ids = secs[i].ids || [], c = false;
    for (var k = 0; k < ids.length; k++) if (lt.cut[ids[k]] || tx.cut[ids[k]]) c = true;
    out.push(c);
  }
  return out;
}

/** متنِ خامِ یک بخش، همان‌طور که به مدلِ داور نشان داده می‌شود. */
function auditSourceText_(snap, ids, shown, texts) {
  var out = [], tx = texts || auditItemTexts_(snap, shown);
  for (var i = 0; i < ids.length; i++) {
    var s = (snap.sources || {})[ids[i]];
    if (!s) { out.push('• ' + ids[i] + ' — [این شناسه در منابع نیست]'); continue; }
    if (shown && shown[ids[i]]) {
      out.push('• ' + ids[i] + ' — [قطعه‌ای از متنِ خودِ درس؛ متنش بالا در «متنِ خامِ درس» آمده]');
      continue;
    }
    out.push('• ' + ids[i] + (s.kind ? ' (' + s.kind + ')' : '') +
             (tx.cut[ids[i]] ? ' [بریده: همهٔ این منبع دیده نمی‌شود]' : '') + ':\n' + tx.text[ids[i]]);
  }
  return out.join('\n');
}

function auditModel_(snap) {
  var secs = (snap.sections || []);
  if (!secs.length) return null;

  var lt = auditLessonText_(snap), tx = auditItemTexts_(snap, lt.shown);
  var narrMax = Number(CFG.AUDIT_NARR_MAX) || 4000;   // همهٔ آنچه ذخیره شده؛ ۲۵۰۰ درسِ ۱۲۵ را بریده نشان می‌داد (۲۳.۳)
  var blocks = [];
  if (lt.text) {
    blocks.push('### متنِ خامِ درس (همهٔ قطعه‌ها، یک بار)\n' + lt.text);
  }
  for (var i = 0; i < secs.length; i++) {
    var ids = secs[i].ids || [];
    blocks.push(
      '### بخش ' + i + ' — «' + (secs[i].heading || '—') + '»\n' +
      'متنِ خامی که این بخش از آن ساخته شده:\n' +
      (ids.length ? auditSourceText_(snap, ids, lt.shown, tx) : '[هیچ منبعی به این بخش اِسناد داده نشده]') +
      '\n\nمتنِ نهایی که گوینده خوانده:\n' + auditCut_(secs[i].narration, narrMax));
  }

  /* درس‌نامه «آموزش» است و برنامهٔ ترکیبی «گزارش». یک معیار برای هر دو،
     یکی از آن دو را هر شب بی‌دلیل رد می‌کند. */
  var isLesson = String(snap.show) === ENRICH_SHOW_SPECIAL;
  var prompt = [
    'تو داورِ کیفیتِ یک برنامهٔ رادیوییِ فارسی هستی. یک قسمتِ ساخته‌شده را با',
    'موادِ خامش می‌سنجی. کارِ تو بازنویسی نیست — فقط قضاوت.',
    '',
    'برنامه: ' + (snap.showName || snap.show),
    'قسمت: ' + snap.episode + ' — «' + (snap.title || '—') + '»' +
      (snap.category ? ' | دسته: ' + snap.category : ''),
    '',
    'برای هر بخش سه چیز را جدا جدا قضاوت کن:',
    ''
  ].concat(isLesson ? [
    /* ══ چرا درس‌نامه معیارِ خودش را دارد (۶٫۱۰) ══
     * معیارِ زیر برای «از همه جا از همه رنگ» نوشته شده بود، جایی که موادِ
     * خام تکه‌های جدا از هم‌اند (یک کلیپ، یک عکس، یک سند) و کارِ متن
     * **گزارش‌کردنِ** آن‌هاست. درس‌نامه دقیقاً برعکس است: ماده یک متنِ
     * پیوستهٔ درسی است و کارِ قسمت **آموزش‌دادنِ** آن — توضیح، مثال،
     * بازگفتن به زبانِ ساده. با معیارِ برنامهٔ ترکیبی، هر جملهٔ آموزشی
     * «فراتر از خام» و هر جملهٔ ربط «پیوندِ ساختگی» شمرده می‌شود.
     *
     * و این فقط نویز نبود: یافته هر شب یک دستور به قسمتِ بعد می‌داد که
     * «چیزی به خام اضافه نکن» — یعنی بازخوردی که درس را **بدتر** می‌کرد.
     * قسمت ۱۵ هر شش بخشش هم «فراتر» بود هم «ساختگی»؛ صد درصدِ یک قسمت
     * غلط‌بودن، تقریباً همیشه یعنی معیار غلط است، نه متن. */
    '۱) fit — آیا این متنِ درسی برای این بخش درست انتخاب شده؟',
    '   «مناسب» یعنی بخش واقعاً همین مطلبِ درسی را می‌آموزد.',
    '   «نامناسب» یعنی ماده ربطی به موضوعِ بخش ندارد. اگر مطمئن نیستی «نامعلوم».',
    '',
    '۲) linked — این‌جا مادهٔ خام **یک متنِ پیوستهٔ درسی** است، نه چند تکهٔ',
    '   جدا. پس پرسش این نیست که چطور به هم وصل شده‌اند. پرسش این است که',
    '   آیا ترتیبِ آموزش با خودِ درس می‌خوانَد یا مطلبی جابه‌جا و بی‌مقدمه',
    '   آمده. جمله‌های ربطِ آموزشی («حالا ببینیم…», «پس تا اینجا…») **ایراد',
    '   نیستند** — کارِ معلم‌اند. «واقعی» یا «ساختگی» یا «بی‌ربط».',
    '',
    '۳) faithful — کارِ این قسمت **آموزشِ** متنِ درسی است، نه نقلِ آن.',
    '   پس توضیح‌دادن، مثال‌زدن، ساده‌کردن، تکرار برای جاافتادن و مقدمه‌چینی',
    '   **وفادارند** — حتی اگر عینِ واژه‌هایشان در خام نباشد.',
    '   «فراتر» فقط وقتی است که ادعایی افزوده شده که در درس **ریشه ندارد**:',
    '   حکمی که متن نداده، نسبتی به کسی که متن نداده، عدد یا تاریخ یا نقلی',
    '   که در خام نیست، یا نتیجه‌ای که با خودِ درس ناسازگار است.',
    '   اگر مطلب در درس هست و فقط به زبانِ دیگری گفته شده: «وفادار».',
    '   متنِ خامِ درس یک بار در بالا آمده؛ پیش از «فراتر» همهٔ آن را بگرد، نه فقط',
    '   آغازِ قطعه را — مثال‌های کتاب اغلب در میانه یا پایانِ قطعه‌اند. قطعه‌ای که',
    '   «[بریده]» دارد کامل دیده نمی‌شود؛ نبودنِ مطلب در آن دلیلِ «فراتر» نیست.',
    '   اگر بخشی منبعی با شناسهٔ BRIDGE دارد، آن هم متنِ خامِ همان بخش است: ارجاعی به یک',
    '   مجموعهٔ درسیِ دیگر که در موتور کشف و با کتابِ آن مجموعه سنجیده شده.',
    ''
  ] : [
    '۱) fit — آیا این موادِ خام برای این بخش انتخابِ درستی بوده‌اند؟',
    '   «مناسب» یعنی این ماده واقعاً همان چیزی است که بخش دربارهٔ آن حرف می‌زند.',
    '   «نامناسب» یعنی ماده ربطی به موضوعِ بخش ندارد یا آن‌قدر کم‌مایه است که',
    '   نمی‌شد از آن یک بخش ساخت. اگر مطمئن نیستی «نامعلوم».',
    '',
    '۲) linked — پیوندِ معنایی. موادِ خامِ یک قسمت طبیعتاً از هم جدا هستند',
    '   (یک کلیپ، یک عکس، یک سند). سؤال این است که آیا متنِ نهایی پیوندی',
    '   ساخته که واقعاً در خودِ مواد ریشه دارد، یا فقط با جمله‌های عمومی',
    '   («در دنیای پرشتاب امروز…») آن‌ها را به هم چسبانده.',
    '   «واقعی» یا «ساختگی» یا «بی‌ربط».',
    '',
    '۳) faithful — آیا متنِ نهایی چیزی می‌گوید که در موادِ خام نیست؟',
    '   «وفادار» یعنی هر ادعا در خام ریشه دارد. «فراتر» یعنی حرف، انگیزه،',
    '   احساس، علت یا شرایطی به آن نسبت داده شده که در خام نبوده.',
    '   توصیفِ روان و بازنویسیِ ادبی ایراد نیست؛ افزودنِ ادعا ایراد است.',
    '   پیش از «فراتر» همهٔ متنِ منبعِ همان بخش را تا آخر بگرد — جزئیات اغلب در «خلاصه» و',
    '   «متن/گفتار داخل فایل»اند، نه در موضوع. منبعی که «[بریده]» دارد کامل دیده نمی‌شود؛',
    '   نبودنِ مطلب در آن دلیلِ «فراتر» نیست. ولی «ژانر»، «نقش در روایت» و «خوانشِ سردبیر»',
    '   برداشتِ سردبیرند، نه متنِ خام: ادعایی که فقط در آن‌هاست، در خام نیست.',
    ''
  ]).concat([
    'قاعده‌ها:',
    '  • i را همان شمارهٔ بخش بده، به رقمِ لاتین و به‌صورتِ رشته.',
    '  • why را در یک جملهٔ کوتاهِ فارسی بنویس و اگر ایرادی هست، دقیقاً به',
    '    همان جای متن اشاره کن. جملهٔ کلی ننویس.',
    '  • بخشی که هیچ منبعی ندارد را «نامعلوم» بده و در why همین را بگو.',
    '  • سخت‌گیر باش ولی منصف. اگر کارِ درستی انجام شده، بگو «مناسب» و',
    '    «واقعی» و «وفادار» — علامت‌زدنِ بی‌مورد همان‌قدر بد است که ندیدنِ ایراد.',
    '  • verdict یکی از «خوب» یا «قابل قبول» یا «ضعیف».',
    '  • advice یک جملهٔ کوتاه: در قسمتِ بعد چه کاری را جور دیگری انجام دهد.',
    '',
    blocks.join('\n\n')
  ]).join('\n');

  try {
    var r = geminiText_(prompt, AUDIT_SCHEMA, 4096);
    if (!r || !r.sections) return null;
    return r;
  } catch (e) {
    logLine_('داوریِ محتوا انجام نشد: ' + e.message);
    return null;
  }
}

/** برچسب‌های مدل را می‌شمارد. مدل هرچه بگوید، شمارش کارِ کد است.
 *  cutSecs (اختیاری، از `auditCutSecs_`): بخشی که متنِ درسش را بریده دید،
 *  «فراتر»ش در `unsure` شمرده می‌شود نه `unfaith` — سنجه‌ای که ورودی‌اش ناقص
 *  بود، شاهدِ افزودن نیست (۸.۶۶). «پیوند» و «انتخاب» همان می‌مانند. */
function auditTally_(judged, secs, cutSecs) {
  var out = { unfit: 0, fake: 0, unfaith: 0, unsure: 0, worst: '', n: 0 };
  var rows = (judged && judged.sections) || [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i] || {};
    var idx = parseInt(faDigits_(String(r.i)), 10);
    var head = (secs[idx] && secs[idx].heading) ? secs[idx].heading : String(r.i);
    var bad = '';
    if (String(r.fit || '').indexOf(AUDIT_FIT_BAD) !== -1) { out.unfit++; bad = 'منبعِ نامناسب'; }
    if (String(r.linked || '').indexOf(AUDIT_LINK_BAD) !== -1 ||
        String(r.linked || '').indexOf('بی‌ربط') !== -1) { out.fake++; bad = bad || 'پیوندِ ساختگی'; }
    if (String(r.faithful || '').indexOf(AUDIT_FAITH_BAD) !== -1) {
      if (cutSecs && cutSecs[idx]) out.unsure++;
      else { out.unfaith++; bad = bad || 'فراتر از خام'; }
    }
    out.n++;
    if (bad && !out.worst) {
      out.worst = '[' + bad + '] بخش «' + head + '»: ' + auditCut_(r.why, 220);
    }
  }
  return out;
}

/* ──────────────────────────── ۴) ثبت در شیت ──────────────────────────── */

function auditTab_(hub) {
  var name = CFG.TAB_AUDIT || 'سنجهٔ محتوا';
  var sh = hub.getSheetByName(name);
  if (!sh) {
    sh = hub.insertSheet(name);
    sh.getRange(1, 1, 1, AUDIT_HEADERS.length).setValues([AUDIT_HEADERS]);
    try { sh.setFrozenRows(1); } catch (e) {}
  }
  return sh;
}

function auditWriteRow_(hub, snap, det, tal, judged, lexN, snapUrl) {
  var sh = auditTab_(hub);
  var row = [];
  row[AC.AT - 1] = nowStr_();
  row[AC.SHOW - 1] = snap.showName || snap.show;
  row[AC.EP - 1] = snap.episode;
  row[AC.TITLE - 1] = snap.title || '';
  row[AC.CAT - 1] = snap.category || '';
  row[AC.SECS - 1] = det.sections;
  row[AC.NOSRC - 1] = det.noSrc;
  row[AC.BROKEN - 1] = det.broken;
  row[AC.ATTRIB - 1] = det.attribPct + '٪';
  row[AC.UNFIT - 1] = tal ? tal.unfit : '';
  row[AC.FAKE - 1] = tal ? tal.fake : '';
  row[AC.UNFAITH - 1] = tal ? tal.unfaith : '';
  row[AC.LEX - 1] = lexN;
  row[AC.VERDICT - 1] = judged ? String(judged.verdict || '') : 'داوری نشد';
  row[AC.WORST - 1] = tal ? tal.worst : '';
  row[AC.ADVICE - 1] = judged ? auditCut_(judged.advice, 400) : '';
  row[AC.SNAP - 1] = snapUrl || '';
  for (var i = 0; i < AUDIT_HEADERS.length; i++) if (row[i] === undefined) row[i] = '';
  sh.getRange(sh.getLastRow() + 1, 1, 1, AUDIT_HEADERS.length).setValues([row]);
  return sh;
}

/* ───────────────────── ۵) تبدیلِ یافته به اقدام ───────────────────────── */

/**
 * دو مسیر، و مرزشان.
 *
 * ایرادِ نگارش دستور می‌گیرد و قسمتِ بعد خودش را درست می‌کند. ایرادِ سازوکار
 * دستور نمی‌گیرد — چون مدل مقصر نیست و هرچه به او بگویی عوض نمی‌شود؛ آن باید
 * نسخهٔ تازهٔ موتور بشود.
 */
function auditFindings_(hub, snap, det, tal, judged) {
  var who = (snap.showName || snap.show);
  var head = 'قسمت ' + snap.episode + ' «' + who + '»';

  /* ── وقتی هیچ بخشی منبعی ندارد، داوریِ مدل شهادت نیست ──
   * داور هر بخش را در برابرِ متنِ خامِ همان بخش می‌سنجد. اگر هیچ بخشی
   * منبعی نگرفته باشد، داور چیزی برای مقایسه ندارد و طبیعتاً همه را
   * «پیوندِ ساختگی» و «فراتر از خام» علامت می‌زند — و خودش هم صریح
   * می‌گوید چرا: «هیچ منبع خامی برای این بخش ارائه نشده است».
   *
   * شمردنِ آن به‌عنوانِ ایرادِ نگارش، هر شب یک هشدارِ «جدی»ِ دروغ می‌سازد و
   * دستوری به قسمتِ بعد می‌دهد که ربطی به مشکل ندارد. ایراد در سازوکارِ
   * اِسناد است و مسیرِ کد پایین‌تر خودش سراغش می‌رود. */
  var blind = !!(det && det.sections && det.noSrc === det.sections);
  if (blind && tal && (tal.unfit || tal.fake || tal.unfaith)) {
    logLine_('سنجهٔ محتوا ' + head + ': هیچ بخشی منبعی نگرفته بود، پس داوریِ ' +
             'اِسناد و وفاداری معتبر نیست و به‌عنوان ایرادِ نگارش ثبت نشد.');
  }

  // ── مسیرِ مدل ──
  if (!blind && tal && (tal.unfit || tal.fake || tal.unfaith)) {
    var bits = [];
    if (tal.unfit) bits.push('منبعِ نامناسب: ' + tal.unfit);
    if (tal.fake) bits.push('پیوندِ ساختگی: ' + tal.fake);
    if (tal.unfaith) bits.push('فراتر از خام: ' + tal.unfaith);
    var instr = '';
    if (tal.unfaith) {
      instr += 'در قسمتِ قبل چیزهایی گفتی که در متنِ خام نبود — انگیزه، احساس یا ' +
               'علتی که خودت اضافه کردی. فقط آنچه در خام هست را بگو؛ توصیف کن، ' +
               'تفسیر نکن. ';
    }
    if (tal.fake) {
      instr += 'پیوندِ بین آیتم‌ها را با جمله‌های عمومی نساز. اگر دو آیتم واقعاً ' +
               'ربطی ندارند، پیوندِ مصنوعی درست نکن و ساده از یکی به دیگری برو. ';
    }
    if (tal.unfit) {
      instr += 'آیتمی که مایهٔ کافی برای یک بخش ندارد یا به موضوع نمی‌خورد را ' +
               'انتخاب نکن، حتی اگر لازم باشد قسمت کوتاه‌تر شود. ';
    }
    if (judged && judged.advice) instr += 'توصیهٔ داور: ' + auditCut_(judged.advice, 300);
    try {
      logSelfFinding_(hub, {
        priority: (tal.unfaith || tal.fake) ? 'جدی' : 'متوسط',
        category: 'سنجهٔ محتوا',
        key: 'audit-' + snap.show + '-' +
             (tal.unfaith ? 'f' : '') + (tal.fake ? 'l' : '') + (tal.unfit ? 's' : ''),
        title: 'سنجهٔ محتوا در ' + head + ' — ' + bits.join('، '),
        detail: auditCut_(tal.worst, 500),
        instruction: instr,
        refresh: true,      // تکرارِ همین کلید، متنِ ردیف را هم تازه می‌کند — وگرنه توصیهٔ ۳۱ اوت تا دسامبر تزریق می‌شد (۲۳.۳)
        owner: ROWNER_ENGINE, episode: snap.episode
      });
    } catch (e) {}
  }

  // ── مسیرِ کد ──
  // اِسنادِ شکسته یعنی متنِ نهایی به شناسه‌ای ارجاع داده که در منابع نیست.
  // این را هیچ دستوری به مدل درست نمی‌کند.
  if (det.broken) {
    try {
      logSelfFinding_(hub, {
        priority: 'جدی',
        category: 'سنجهٔ محتوا',
        key: 'audit-broken-attrib',
        title: 'اِسنادِ شکسته در ' + head + ': ' + det.broken + ' شناسه در منابع نیست',
        detail: 'شناسه‌ها: ' + det.brokenIds.join('، ') +
                ' — یعنی scrubSourceIds_ نگذاشته باید نگذارد، یا منبع پیش از ' +
                'عکس‌برداری از فهرست افتاده. مقایسهٔ متنِ نهایی با خام برای این ' +
                'بخش‌ها بی‌پایه است.',
        instruction: 'در کدِ موتور بررسی شود که چرا شناسهٔ اِسنادشده در فهرستِ ' +
                     'منابعِ همان قسمت نیست.',
        owner: ROWNER_CODE, episode: snap.episode
      });
    } catch (e) {}
  }

  // اِسنادِ ضعیف چند شبِ پیاپی → سازوکار خراب است، نه یک اتفاق.
  /* ══ شمارنده باید برای هر برنامه جدا باشد (باگِ ۲۵ اوت) ══
   * این هشدار درست نوشته شده بود — «چرا sourceIds پر نمی‌شود» با owner کد —
   * ولی یک شمارندهٔ مشترک داشت. درس‌نامه هر شب ۰٪ می‌گرفت و شمارنده را بالا
   * می‌برد، و «از همه جا از همه رنگ» با ۱۰۰٪ همان شب صفرش می‌کرد. عدد بین ۰
   * و ۱ نوسان می‌کرد و هرگز به سه نمی‌رسید، پس هشداری که دقیقاً برای همین
   * ساخته شده بود یک بار هم فیره نکرد — و به‌جایش هر شب یک ایرادِ «جدی»ِ
   * اشتباه به گردنِ نگارش می‌افتاد.
   *
   * هشداری که دو برنامه در یک شمارنده شریک باشند، هشدارِ هیچ‌کدام نیست. */
  var badKey = PK.AUDIT_BAD + '_' + String(snap.show || '');
  var minPct = Number(CFG.AUDIT_MIN_ATTRIB_PCT) || 60;
  if (det.sections && det.attribPct < minPct) {
    var bad = 0;
    try { bad = Number(props_().getProperty(badKey) || '0') || 0; } catch (e0) {}
    bad++;
    try { props_().setProperty(badKey, String(bad)); } catch (e1) {}
    if (bad >= (Number(CFG.AUDIT_CODE_AFTER) || 3)) {
      try {
        logSelfFinding_(hub, {
          priority: 'جدی',
          category: 'سنجهٔ محتوا',
          key: 'audit-attrib-low-' + String(snap.show || ''),
          title: 'اِسنادِ منبع در «' + who + '» ' + bad + ' شب پیاپی ضعیف بوده ' +
                 '(آخرین: ' + det.attribPct + '٪ در ' + head + ')',
          detail: det.noSrc + ' بخش از ' + det.sections + ' هیچ منبعی نگرفته‌اند. ' +
                  'تا وقتی بخش‌ها به منبع وصل نشوند، سنجشِ «انتخابِ درست» و ' +
                  '«وفاداری» ممکن نیست — دیدبان عملاً کور است.',
          instruction: 'در کدِ موتور بررسی شود که چرا sourceIds برای بخش‌ها پر ' +
                       'نمی‌شود (پرامپت، طرحواره، یا scrubSourceIds_).',
          owner: ROWNER_CODE, episode: snap.episode
        });
      } catch (e2) {}
    }
  } else if (det.sections) {
    try { props_().setProperty(badKey, '0'); } catch (e3) {}
  }
}

/* ────────────────────────────── ۶) گرداننده ──────────────────────────── */

/** عکس‌هایی که هنوز داوری نشده‌اند. کلید، شناسهٔ فایل است نه نامش. */
/**
 * ══ صفی که رشد می‌کند و هیچ‌کس نمی‌پرسد (۶٫۳۳) ══
 *
 * از ۲۵ اوت صفِ داوری به‌جای کم‌شدن از ۴ به ۶ رسیده بود، و سه شب هیچ
 * اتفاقی نیفتاد. موتور خودش خبر نداشت: `auditRun_` وقتی از بودجهٔ شبانه جا
 * می‌ماند اصلاً **اجرا نمی‌شود**، پس هر هشداری که داخلش باشد هم اجرا
 * نمی‌شود. تنها کسی که فهمید، آدمی بود که گزارشِ ناظر را خواند.
 *
 * پس این سنجه جای دیگری زندگی می‌کند: `healthCheck` ساعتِ ۱۰، که بودجهٔ
 * شبانه گرسنه‌اش نمی‌کند. و مثلِ بقیهٔ سطرها **هر روز** هست، حتی وقتی صف
 * خالی است — سکوت را نمی‌شود از مرگ تشخیص داد.
 *
 * «رشد» با «بلند» یکی نیست: صفِ شش‌تایی که دارد کم می‌شود سالم است. پس
 * بلندترین صفی که دیده شده و تاریخش نگه داشته می‌شود، و هر بار که صف
 * کوتاه‌تر شد، شمارنده صفر می‌گیرد.
 */
function auditQueueStatus_(hub) {
  var out = { line: '', ok: true, n: 0, days: 0 };
  try {
    var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
    /* ══ «کوتاه نشده» با «گیر کرده» یکی نبود (۱۳.۷) ══
       `audit-queue-stuck` چهارده بار تکرار شد، و سنجه‌اش این بود: «صف از روزی که دیده شد کوتاه‌تر نشده». صفی که هر روز دو
       قسمت می‌گیرد و هر شب دو قسمت داوری می‌کند، هر روزِ ساعتِ ۱۰ همان عدد را دارد — روان است و «گیر» خوانده می‌شد؛ و صفی
       که یک قسمتش هفته‌ها نوبت نگیرد ولی بقیه بیایند و بروند، گاهی کوتاه‌تر می‌شد و شمارنده صفر می‌گرفت. پرسشِ درست
       «قدیمی‌ترین قسمتِ در صف چند روز است منتظر است؟» است: داوری هر شب از قدیمی‌ترین شروع می‌کند (`donePending_`)،
       پس اگر آن یکی دو شب مانده، داوری واقعاً نوبت نمی‌گیرد. */
    var files = [];
    try { files = auditPending_(); } catch (eP) { return out; }
    var n = files.length;
    out.n = n;
    var tMin = 0;
    for (var fi = 0; fi < files.length; fi++) {
      var tc = 0;
      try { tc = files[fi].getDateCreated().getTime(); } catch (eT) { tc = 0; }
      if (tc && (!tMin || tc < tMin)) tMin = tc;
    }
    var days = (n && tMin) ? Math.max(0, Math.floor((Date.now() - tMin) / 86400000)) : 0;
    out.days = days;

    if (!n) { out.line = 'سنجهٔ محتوا: صفِ داوری خالی است.'; return out; }
    out.line = 'سنجهٔ محتوا: ' + fa(n) + ' قسمت در صفِ داوری' +
               (days ? '؛ قدیمی‌ترینش ' + fa(days) + ' روز است منتظر است' : '') + '.';
    var lim = Math.max(1, Number(CFG.AUDIT_STUCK_DAYS) || 2);
    if (days >= lim) {
      out.ok = false;
      out.line += ' یعنی داوری اصلاً نوبت نمی‌گیرد.';
      if (hub) {
        try {
          logSelfFinding_(hub, {
            priority: 'جدی', category: 'سنجهٔ محتوا', key: 'audit-queue-stuck',
            title: 'قدیمی‌ترین قسمتِ صفِ داوریِ محتوا ' + days + ' روز است منتظر است (' + n + ' قسمت در صف)',
            detail: 'داوری هر شب از قدیمی‌ترین شروع می‌کند؛ قسمتی که ' + days + ' شب مانده یعنی `auditRun_` در کارِ شبانه ' +
                    'نوبت نمی‌گیرد یا روی همان قسمت خطا می‌دهد.',
            instruction: 'ترتیبِ کارِ شبانه را ببین: سنجهٔ محتوا باید جلوتر از ' +
                         'کارهای اختیاری باشد. و سیاههٔ شب را برای سطرِ ' +
                         '«وقت نرسید: سنجهٔ محتوا» بگرد.',
            owner: ROWNER_CODE, episode: 0
          });
        } catch (eF) {}
      }
    }
  } catch (e) {}
  return out;
}

/* ══ فهرستِ «داوری‌شده» که از خودِ پوشه کوچک‌تر بود (۹.۹۶) ══
 *
 * `auditMarkDone_` فقط ۸۰ شناسهٔ آخر را نگه می‌داشت، و پوشه ۴۵ روز عکس نگه
 * می‌دارد — دو برنامه، روزی دو عکس، یعنی ~۹۰. پس قدیمی‌ترین‌ها هر شب از فهرست
 * می‌افتادند و دوباره «داوری‌نشده» می‌شدند: ۲۱ اکتبر داوریِ شبانه قسمت‌های ۳۵ و ۳۶ِ
 * شهریور را **دوباره** داوری کرد، صف ماه‌ها روی ۹ ماند، و `audit-queue-stuck`
 * می‌گفت «داوری نوبت نمی‌گیرد» در حالی که هر شب نوبتش را صرفِ تکرار می‌کرد.
 *
 * درمان سقفِ بزرگ‌تر نیست — آن فقط مرز را جابه‌جا می‌کند. فهرست حالا فقط شناسهٔ
 * فایل‌هایی را نگه می‌دارد که هنوز در پوشه‌اند (هر بار که صف خوانده می‌شود هرس
 * می‌شود)، پس طولش با خودِ پوشه می‌رود، نه با یک عددِ ثابت. سقفِ `DONE_IDS_MAX`
 * فقط نگهبانِ اندازهٔ یک ویژگی (۹ کیلوبایت) است. همین برای `_BRIDGE-` (بخشِ ۳۱).
 */
function doneIdsRead_(key) {
  var set = Object.create(null);
  try {
    var raw = props_().getProperty(key) || '';
    var arr = raw ? raw.split('|') : [];
    for (var d = 0; d < arr.length; d++) if (arr[d]) set[arr[d]] = 1;
  } catch (e) {}
  return set;
}

/** فهرست را به شناسه‌های هنوز موجود کوتاه می‌کند؛ فقط اگر چیزی افتاد می‌نویسد. */
function doneIdsKeep_(key, done, live) {
  try {
    var keep = [], dropped = 0;
    for (var id in done) { if (live[id]) keep.push(id); else dropped++; }
    if (dropped) props_().setProperty(key, keep.join('|'));
  } catch (e) {}
}

function doneIdsAdd_(key, id) {
  try {
    var raw = props_().getProperty(key) || '';
    var arr = raw ? raw.split('|') : [];
    if (arr.indexOf(String(id)) === -1) arr.push(String(id));
    var cap = Number(CFG.DONE_IDS_MAX) || 240;
    if (arr.length > cap) arr = arr.slice(arr.length - cap);
    props_().setProperty(key, arr.join('|'));
  } catch (e) {}
}

/** عکس‌های `prefix`ِ پوشهٔ سنجه که در فهرستِ `key` نیستند — قدیمی‌ها اول. */
function donePending_(key, prefix, onErr) {
  var out = [], done = doneIdsRead_(key), live = Object.create(null), listed = false;
  try {
    var it = auditFolder_().getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (String(f.getName()).indexOf(prefix) !== 0) continue;
      var id = String(f.getId());
      live[id] = 1;
      if (done[id]) continue;
      out.push(f);
    }
    listed = true;
  } catch (e) { if (onErr) onErr(e); }
  // فقط وقتی کلِ پوشه خوانده شد هرس کن — پویشِ نیمه‌کاره نباید فهرست را پاک کند.
  // و پوشهٔ خالی‌خوانده (خطای گذرا) هم نه: یعنی داوریِ دوبارهٔ همه.
  if (listed && Object.keys(live).length) doneIdsKeep_(key, done, live);
  // قدیمی‌ها اول: اگر سقفِ هر دور اجازه ندهد، عقب‌مانده‌ها جا نمانند.
  out.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
  return out;
}

function auditPending_() {
  return donePending_(PK.AUDIT_DONE, '_AUDIT-', function (e) {
    logLine_('خواندنِ پوشهٔ عکس‌های محتوا ناموفق: ' + e.message);
  });
}

function auditMarkDone_(file) {
  doneIdsAdd_(PK.AUDIT_DONE, file.getId());
}

/**
 * وقتی خودِ سنجه درست شد: حکم‌های قبلی یک بار پس گرفته و عکس‌های نام‌برده دوباره داوری می‌شوند (۲۳.۳).
 *
 * حکمِ غلط خودبه‌خود درست نمی‌شود. قسمتِ ۱۲۲ با متنِ بریده «فراتر: ۴» گرفته بود و همان عدد در `_STATUS` و «ایرادِ مزمن»
 * می‌ماند؛ و دستورِ همان حکم‌ها هر روز به‌عنوانِ «قاعدهٔ سخت» به نویسنده می‌رسید. پس برای هر نامِ تازه در
 * `CFG.AUDIT_REJUDGE` («variety-122») یک بار: ۱) عکس از فهرستِ داوری‌شده‌ها بیرون می‌آید تا همان شب دوباره داوری شود
 * (عکسی که هرس شده هم «انجام‌شده» است)؛ ۲) ردیف‌های بازِ `audit-<برنامه>-…` بسته می‌شوند. ایرادی که واقعی باشد گم
 * نمی‌شود: `logSelfFinding_` ردیفِ بسته را با نخستین دیده‌شدنِ دوباره باز می‌کند، این بار با متنِ همان قسمت.
 */
function auditRejudge_(hub) {
  var want = (CFG.AUDIT_REJUDGE || []).map(String).filter(String);
  var raw = props_().getProperty(PK.AUDIT_REJUDGED) || '';
  var was = raw ? raw.split('|') : [];
  var todo = want.filter(function (x) { return was.indexOf(x) === -1; });
  if (!todo.length) return 0;
  var ids = Object.create(null), n = 0, folder = auditFolder_();
  for (var i = 0; i < todo.length; i++) {
    var m = /^(.+)-(\d+)$/.exec(todo[i]);
    if (!m) continue;
    var it = folder.getFilesByName(auditSnapName_(m[1], Number(m[2])));
    while (it.hasNext()) { ids[String(it.next().getId())] = 1; n++; }
  }
  if (n) {
    var done = props_().getProperty(PK.AUDIT_DONE) || '';
    props_().setProperty(PK.AUDIT_DONE, done.split('|').filter(function (x) { return x && !ids[x]; }).join('|'));
  }
  var st = loadReportRows_(hub), shut = 0;
  for (var r = 0; r < st.rows.length; r++) {
    var v = st.rows[r].vals, s = String(v[RC.STATUS - 1]);
    if (!/^k: audit (variety|special) [fls]+ $/.test(String(v[RC.FP - 1] || ''))) continue;
    if (s !== RST.NEW && s.indexOf('تکرار') === -1) continue;
    st.sheet.getRange(st.rows[r].row, RC.STATUS, 1, 3).setValues([[RST.CLOSED,
      'پس گرفته شد (نسخهٔ ' + CFG.CODE_VERSION + ') — سنجه‌ای که این را گفته بود متنِ منبع را بریده می‌دید؛ ' +
      'اگر با سنجهٔ درست دوباره دیده شود، خودش باز می‌شود', nowStr_()]]);
    shut++;
  }
  // فقط نام‌های امروزِ پیکربندی می‌مانند، پس این ویژگی هرگز بزرگ نمی‌شود.
  props_().setProperty(PK.AUDIT_REJUDGED, want.join('|'));
  logLine_('سنجهٔ محتوا درست شد: ' + n + ' قسمت دوباره داوری می‌شود (' + todo.join('، ') + ') و ' +
           shut + ' دستورِ کهنه پس گرفته شد.');
  return n;
}

/**
 * یک دورِ داوری. از کارِ شبانه صدا زده می‌شود.
 * برمی‌گرداند {done, skipped, results:[…]}
 */
function auditRun_(maxN, deadline) {
  var res = { done: 0, skipped: 0, results: [] };
  if (CFG.AUDIT_ENABLED === false) return res;
  var cap = Number(maxN) > 0 ? Number(maxN) : (Number(CFG.AUDIT_MAX_PER_RUN) || 3);
  var hub;
  try { hub = getHub_(); } catch (eH) { return res; }

  try { auditRejudge_(hub); } catch (eRj) { logLine_('داوریِ دوباره آماده نشد: ' + eRj.message); }
  var files = auditPending_();
  for (var i = 0; i < files.length && res.done < cap; i++) {
    /* متنِ کاملِ درس پرسش را بزرگ‌تر کرد (۸.۶۶)؛ پس قسمتِ بعدی فقط وقتی شروع
       می‌شود که مهلت مانده — نخستین همیشه. خرج ≤ نگهبان (۷٫۳۱). */
    if (res.done && Number(deadline) > 0 && Date.now() > Number(deadline)) { res.stopped = 'مهلت'; break; }
    var f = files[i];
    var snap = auditReadJson_(f);
    if (!snap || !snap.sections) {
      // عکسِ ناخوانا نباید هر شب دوباره امتحان شود
      auditMarkDone_(f); res.skipped++; continue;
    }
    var det = auditDeterministic_(snap);
    var judged = null, tal = null;
    try { judged = auditModel_(snap); } catch (eM) { judged = null; }
    if (judged) tal = auditTally_(judged, snap.sections, auditCutSecs_(snap));

    var url = '';
    try { url = f.getUrl(); } catch (eU) {}
    try { auditWriteRow_(hub, snap, det, tal, judged, (snap.lex || []).length, url); }
    catch (eW) { logLine_('ثبتِ ردیفِ سنجهٔ محتوا ناموفق: ' + eW.message); }
    try { auditFindings_(hub, snap, det, tal, judged); } catch (eF) {}

    auditMarkDone_(f);
    res.done++;
    res.results.push({
      show: snap.show, showName: snap.showName, episode: snap.episode,
      sections: det.sections, noSrc: det.noSrc, broken: det.broken,
      attribPct: det.attribPct,
      unfit: tal ? tal.unfit : null, fake: tal ? tal.fake : null,
      unfaith: tal ? tal.unfaith : null,
      unsure: tal ? tal.unsure : null,
      verdict: judged ? String(judged.verdict || '') : 'داوری نشد',
      worst: tal ? tal.worst : ''
    });
  }

  if (res.done) {
    try {
      props_().setProperty(PK.AUDIT_LAST, JSON.stringify({
        at: nowStr_(), items: res.results.slice(-4)
      }));
    } catch (eP) {}
    logLine_('سنجهٔ محتوا: ' + res.done + ' قسمت داوری شد.');
  }
  return res;
}

/** بایگانیِ عکس‌ها را هرس می‌کند. */
function auditPrune_(keepDays) {
  var days = Number(keepDays) > 0 ? Number(keepDays) : Number(CFG.AUDIT_KEEP_DAYS || 0);
  if (!(days > 0)) return 0;
  var cut = new Date().getTime() - days * 86400000;
  var n = 0;
  try {
    var it = auditFolder_().getFiles();
    while (it.hasNext()) {
      var f = it.next();
      if (String(f.getName()).indexOf('_AUDIT-') !== 0) continue;
      var when = f.getLastUpdated ? f.getLastUpdated() : f.getDateCreated();
      if (when && when.getTime() < cut) { f.setTrashed(true); n++; }
    }
  } catch (e) {}
  if (n) logLine_('عکسِ محتوای کهنه پاک شد: ' + n + ' فایل.');
  return n;
}

/** خلاصه برای _STATUS.json — همان چیزی که ناظرِ روزانه می‌خواند. */
function auditStatus_() {
  var out = { enabled: CFG.AUDIT_ENABLED !== false, pending: 0, lastAt: '', items: [] };
  try { out.pending = auditPending_().length; } catch (e) {}
  try {
    var raw = props_().getProperty(PK.AUDIT_LAST) || '';
    if (raw) {
      var j = JSON.parse(raw);
      out.lastAt = String(j.at || '');
      out.items = j.items || [];
    }
  } catch (e2) {}
  /* بدترینِ برنامه‌ها، نه یک عددِ مشترک — و کدام‌شان، چون «۳ شب بد» بی نامِ
     برنامه هیچ چیزی به ناظر نمی‌گوید. */
  try {
    var allP = props_().getProperties(), worst = 0, worstShow = '';
    for (var pk in allP) {
      if (!Object.prototype.hasOwnProperty.call(allP, pk)) continue;
      if (pk.indexOf(PK.AUDIT_BAD + '_') !== 0) continue;
      var vN = Number(allP[pk]) || 0;
      if (vN > worst) { worst = vN; worstShow = pk.slice((PK.AUDIT_BAD + '_').length); }
    }
    out.badNights = worst;
    out.badShow = worstShow;
  } catch (e3) {}
  return out;
}

/** اجرای دستی از منو. */
function runContentAudit() {
  var r = auditRun_();
  var ui = null;
  try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  var lines = ['🔎 سنجهٔ محتوا', ''];
  if (!r.done) {
    lines.push('عکسِ داوری‌نشده‌ای نبود.');
    lines.push('(عکس هنگام ساختِ هر قسمت گرفته می‌شود؛ داوری شبِ بعد انجام می‌گیرد.)');
  } else {
    for (var i = 0; i < r.results.length; i++) {
      var x = r.results[i];
      lines.push('• ' + (x.showName || x.show) + ' قسمت ' + x.episode + ' — ' + x.verdict);
      lines.push('   بخش‌ها: ' + x.sections + ' · اِسناد: ' + x.attribPct + '٪' +
                 (x.broken ? ' · اِسنادِ شکسته: ' + x.broken : ''));
      if (x.unfit !== null) {
        lines.push('   منبعِ نامناسب: ' + x.unfit + ' · پیوندِ ساختگی: ' + x.fake +
                   ' · فراتر از خام: ' + x.unfaith);
      }
      if (x.worst) lines.push('   ' + auditCut_(x.worst, 180));
      lines.push('');
    }
    lines.push('نتیجه در تبِ «' + (CFG.TAB_AUDIT || 'سنجهٔ محتوا') + '» ثبت شد.');
  }
  var msg = lines.join('\n');
  if (ui) ui.alert(msg); else logLine_(msg);
  return r;
}
