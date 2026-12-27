/**
 * 15_Board.gs — تختهٔ مجموعه‌های آموزشی
 *
 * یک پنجرهٔ تصویری که از منوی خودِ شیت باز می‌شود و سه کار می‌کند:
 *   ۱) مجموعه‌ها را ذیل دستهٔ مرتبطشان فهرست می‌کند، به همان ترتیبِ اولویت
 *      (مقدماتی ← پیشرفته) که برنامهٔ درسی تعیین کرده.
 *   ۲) پیشرفت را نشان می‌دهد: نمودار دایره‌ای برای کلِ کار و نمودار میله‌ای
 *      برای هر مجموعه — چند درصدِ قطعه‌هایش به پادکست تبدیل شده.
 *   ۳) اجازه می‌دهد یک مجموعه یا یک دسته را دستی انتخاب کنید («سنجاق»). از آن
 *      لحظه موتور روی همان کار می‌کند و به ترتیب جلو می‌رود؛ همین که تمامش کرد،
 *      سنجاق خودش برداشته می‌شود و موتور به مجموعه‌ای که قبلاً نیمه‌کاره
 *      گذاشته بود برمی‌گردد — مگر شما دوباره چیز دیگری سنجاق کنید.
 *
 * نمودارها SVG‌ی خالص‌اند و در همان اسکریپت ساخته می‌شوند؛ هیچ کتابخانه یا
 * منبع بیرونی لازم نیست (که در پنجره‌های Apps Script هم مسدود است).
 */

// ------------------------------------------------------------ داده

/**
 * وضعیتِ کاملِ همهٔ مجموعه‌ها، گروه‌شده بر اساس دسته و مرتب بر اساس اولویت.
 * همین ساختار هم به پنجره می‌رود و هم در آزمون‌ها سنجیده می‌شود.
 */
function seriesBoardData_(hub) {
  hub = hub || getHub_();
  var reg = readSeriesReg_(hub);
  var parts = readSeriesParts_(hub);
  var pin = seriesPin_();
  var current = null, planInfo = { pinExhausted: false };
  try {
    planInfo = pickSeriesPlan_(hub, reg, parts);
    current = planInfo.rec;
  } catch (e) { current = null; planInfo = { pinExhausted: false }; }
  var curKey = current ? current.key : '';

  // نقشه‌ها باید بی‌نیا باشند: سلولی که مقدارش «constructor» یا «toString» است
  // در شیءِ سادهٔ جاوااسکریپت «موجود» به نظر می‌رسد و کلِ تخته را می‌شکست.
  var levelRank = Object.create(null);
  levelRank['مقدماتی'] = 0; levelRank['میانی'] = 1; levelRank['پیشرفته'] = 2;
  var lvRank = function (x) {
    return Object.prototype.hasOwnProperty.call(levelRank, x) ? levelRank[x] : 1;
  };
  /* بخشِ ۲۶ جلوتر از این است، پس try/catch: در فایلِ سرِهم‌شده hoisting
     نجاتش می‌دهد، ولی بارگذارِ جزئیِ آزمون‌ها با ReferenceError می‌شکند و
     نباید کلِ تخته را زمین بزند. */
  var hoMap = Object.create(null), hoDue = Object.create(null);
  try { hoMap = handoutBoardMap_(hub); } catch (eH) {}
  try { hoDue = handoutDueByKey_(); } catch (eH2) {}
  /* و مرورِ بزرگ — بخشِ ۳۰، باز هم جلوتر، باز هم try/catch. رجیستری همین‌جا
     خوانده شده، پس دوباره خوانده نمی‌شود. */
  var rcMap = Object.create(null);
  try { rcMap = recapBoardMap_(hub, reg); } catch (eR) {}
  /* یک خواندن برای هر ۲۶۴ ردیف، نه یکی به‌ازای هر مجموعه — همان قاعده‌ای که
     ۵٫۸۷ و ۶٫۲۲ گذاشتند و ۶٫۴۰ دوباره رعایتش کرد. */
  var bxOpts = [];
  try { bxOpts = bridgeCandidates_(hub, reg); } catch (eB) { bxOpts = []; }
  /* وارسیِ ترتیب — همان‌جایی که مجموعه انتخاب می‌شود. هشداری که در ایمیل
     بماند و کنارِ دکمهٔ «کار روی این» نباشد، سرِ بزنگاه دیده نمی‌شود. */
  var ordMap = Object.create(null);
  try {
    var ordAll = seriesOrderCheck_(hub, reg, parts);
    for (var oi = 0; oi < (ordAll.series || []).length; oi++) {
      ordMap[ordAll.series[oi].key] = ordAll.series[oi];
    }
  } catch (eO) {}

  var rows = [];
  for (var i = 0; i < reg.rows.length; i++) {
    var v = reg.rows[i].vals;
    var key = reg.rows[i].key;
    var list = parts.byKey[key] || [];
    var totChunks = 0, doneChunks = 0, donePartsN = 0, partRows = [];
    for (var p = 0; p < list.length; p++) {
      var pv = list[p].vals;
      var n = Number(pv[SP.CHUNKS - 1]) || 0;
      // مکان‌نما می‌تواند کسری باشد (قطعهٔ نیمه‌برش‌خورده)
      var d = Math.min(n, Math.max(0, Number(pv[SP.DONE_TO - 1]) || 0));
      totChunks += n; doneChunks += d;
      if (n > 0 && d >= n) donePartsN++;
      partRows.push({ file: String(pv[SP.FILE - 1] || ''),
                      name: String(pv[SP.NAME - 1] || ''),
                      seq: Number(pv[SP.SEQ - 1]) || 0,
                      chunks: n, done: d,
                      pct: n ? Math.round((d / n) * 100) : 0,
                      episodes: String(pv[SP.EPISODES - 1] || '').trim(),
                      link: String(pv[SP.LINK - 1] || '') });
    }
    partRows.sort(function (a, b) { return a.seq - b.seq || (a.name < b.name ? -1 : 1); });
    var st = String(v[SC.STATUS - 1] || SST.NEW);
    // ستون می‌تواند یک تاریخِ چسبیده داشته باشد؛ شمردنِ واژه‌ها ۲۲ می‌داد
    // جایی که ۱۳ شماره بود. (توضیحِ کامل کنارِ epNumsOf_ در بخشِ ۱۳.)
    var epList = epNumsOf_(v[SC.EPISODES - 1]);
    rows.push({
      key: key,
      name: String(v[SC.NAME - 1] || key),
      /* ۱۱.۷: گروهِ تخته فقط از دستهٔ دستی (یا رفتارِ پیشین با SERIES_AUTO_CAT_TRUST)؛ خودکار فقط پیشنهاد. */
      cat: seriesCatTrusted_(v) || SERIES_NOMAN_TITLE,
      catAuto: String(v[SC.CAT - 1] || '').trim(),
      catOrigin: seriesCatOrigin_(v),
      level: String(v[SC.LEVEL - 1] || '').trim(),
      levelRank: lvRank(String(v[SC.LEVEL - 1] || '').trim()),
      topic: String(v[SC.TOPIC - 1] || ''),
      /* سبکِ تصویر — ستونش از ۷.۹۶ هست و هیچ‌وقت روی تخته نیامد (۸.۱۳).
         صاحبِ برنامه پرسید «کجای این قسمت تنظیماتِ ویدئو را گذاشتی؟» و
         جوابِ راست «هیچ‌جا» بود: کنترلی که جای کارش نباشد پیدا نمی‌شود
         (۵.۶۱/۷.۳۵). رشتهٔ خالی یعنی «خودش انتخاب کند». */
      lvStyle: String(v[SC.LVSTYLE - 1] || '').trim(),
      /* ── و سطحِ تصویرسازی، که همان عیب را یک ستون آن‌طرف‌تر داشت (۸٫۱۵) ──
         ستونش از ۸٫۰۱ هست و خواستهٔ صریحِ خودِ او بود — «در مجموعه‌ها جایی
         باشه بتونم انتخاب کنم برای هر نوع چطور باشه» — و ۸٫۱۳ که درِ سبک را
         ساخت، این یکی را ندید. یعنی جوابِ «همهٔ تنظیم‌های ویدئو روی تخته
         هست؟» باز هم «نه» بود، و این بار در نسخه‌ای که همین عیب را تعمیر
         می‌کرد. رشتهٔ خالی یعنی «کم» (پیش‌فرض)، نه «نگفته». */
      lvLevel: String(v[SC.LVLEVEL - 1] || '').trim(),
      /* «نوشته روی تصویر» (۸.۴۵) — کنارِ سطح، در همان خانه؛ خالی یعنی پیش‌فرض. */
      lvText: String(v[SC.LVTEXT - 1] || '').trim(),
      /* «جان‌بخشیِ تصویر» (۸.۵۴) — همان خانه؛ خالی یعنی پیش‌فرض. */
      lvMotion: String(v[SC.LVMOTION - 1] || '').trim(),
      /* «فعال (تولیدِ موازی)» (۱۱.۵) — همان تابعی که انتخاب‌کننده می‌خوانَد. */
      par: seriesParOn_(v),
      eligible: (function () { try { return seriesEligible_(v, key, null); } catch (eEl) { return null; } })(),   // بخشِ ۱۶ پس از ۱۵ است   // ۱۲.۶: برای ستونِ «آمادگیِ موازی» — همان سدِ seriesParPick_
      /* «مرورِ هر چند درس» (۸.۳۶) — خامِ خانه؛ خالی یعنی پیش‌فرض. */
      recapEvery: String(v[SC.RECAP_EVERY - 1] == null ? '' : v[SC.RECAP_EVERY - 1]).trim(),
      order: Number(v[SC.ORDER - 1]) || 999,
      // ── تنظیمِ دستیِ شما ──
      morder: isFinite(seriesMOrder_(v)) ? seriesMOrder_(v) : null,
      mcat: String(v[SC.MCAT - 1] || '').trim(),
      msub: seriesSubOf_(v),
      locked: seriesManualLock_(v),
      status: st,
      kind: String(v[SC.KIND - 1] || ''),
      src: String(v[SC.SRC - 1] || ''),
      parts: Number(v[SC.PARTS - 1]) || list.length,
      donePartsN: donePartsN,
      chunks: totChunks || (Number(v[SC.CHUNKS - 1]) || 0),
      doneChunks: doneChunks,
      pct: totChunks ? Math.round((doneChunks / totChunks) * 100)
                     : (st === SST.DONE ? 100 : 0),
      episodes: epList.length,
      lastEpAt: String(v[SC.LAST_EP_AT - 1] || ''),
      note: String(v[SC.NOTE - 1] || ''),
      related: String(v[SC.RELATED - 1] || ''),
      xref: String(v[SC.XREF - 1] || ''),
      isCurrent: key === curKey,
      isPinned: !!(pin && pin.kind === 'series' && pin.value === key),
      // ── داوریِ محتوایی ──
      about: String(v[SC.ABOUT - 1] || '').trim(),
      why: String(v[SC.WHY - 1] || '').trim(),
      cscore: Number(v[SC.CSCORE - 1]) || 0,
      judgedAt: String(v[SC.JUDGED - 1] || '').trim(),
      manual: String(v[SC.MANUAL - 1] || '').trim(),
      isCourse: seriesIsCourse_(v),                  // true / false / null
      // داوریِ بی‌مدل: در تخته صریح گفته می‌شود که این تصمیم از قاعده‌های خودیِ
      // موتور آمده، نه از مدل — تا حرفِ ماشین با حرفِ مدل قاتی نشود.
      byRule: String(v[SC.WHY - 1] || '').indexOf(JUDGE_LOCAL_MARK) !== -1,
      unsure: String(v[SC.IS_COURSE - 1] || '') === SJ.UNSURE &&
              !String(v[SC.MANUAL - 1] || '').trim(),
      // «کارِ ناتمام دارد؟» — دکمهٔ انتخاب بر همین تکیه می‌کند، نه بر درصد.
      // ردیفِ «نادیده گرفته شد» هرگز نوبت تولید نمی‌گیرد، پس هرچقدر هم قطعهٔ
      // نساخته داشته باشد، انتخابش بی‌اثر است و دکمه‌اش باید خاموش باشد؛ وگرنه
      // کاربر انتخاب می‌کرد، بنر می‌گفت «فعال است» و موتور چیز دیگری می‌ساخت.
      // حالِ جزوه — از تبِ «کاربردِ جزوه»، یک خواندن برای کلِ تخته
      handout: hoMap[key] || null,
      handoutDue: hoDue[key] || 0,
      recap: rcMap[key] || null,
      /* `orderWarn` و نه `order`: ردیفِ تخته از قبل کلیدِ `order` دارد —
         رتبهٔ اولویت، یک عدد. نشستنِ یک شیء رویش هیچ خطایی نمی‌داد و فقط
         مرتب‌سازیِ تخته را بی‌صدا خراب می‌کرد. */
      orderWarn: ordMap[key] || null,
      hasWork: (function () {
        if (st === SST.SKIPPED) return false;
        for (var w = 0; w < partRows.length; w++) {
          if (!partRows[w].chunks) return true;
          if (partRows[w].done < partRows[w].chunks) return true;
        }
        return false;
      })(),
      partRows: partRows
    });
  }

  // ── جدا کردنِ «آموزشی» از «آموزشی نیست» ──
  // خواستهٔ صریح: چیزی که آموزشی نیست نباید در فهرستِ انتخاب قاطی شود، ولی دور
  // هم ریخته نشود؛ پایین با دلیلش دیده می‌شود و می‌توان دستی نظر را عوض کرد.
  var excluded = [];
  var live = [];
  for (var e0 = 0; e0 < rows.length; e0++) {
    // مجموعه‌ای که خودتان انتخابش کرده‌اید هرگز به بخشِ کنارگذاشته‌ها نمی‌رود:
    // انتخابِ دستیِ شما بالاتر از داوری است و همان لحظه هم تولید می‌شود، پس
    // دیدنش در فهرستِ «آموزشی نیست» فقط گیج‌کننده بود.
    // ردیفِ قفل‌شده با تنظیمِ دستی هم مثل سنجاق‌شده در فهرستِ زنده می‌ماند:
    // موتور می‌سازدش (قفل یعنی واجدِ شرط)، پس نمایشش در «آموزشی نیست» تناقضِ
    // روی یک صفحه بود. یک استثنا: «آموزشی نیست»ِ دستیِ خودِ شما (SMAN.NO) از
    // قفل هم بالاتر است — همان‌طور که در seriesEligible_ هم وتوی شماست.
    var vetoed = rows[e0].manual === SMAN.NO;
    if (rows[e0].isCourse === false && !rows[e0].isPinned &&
        (!rows[e0].locked || vetoed)) {
      excluded.push(rows[e0]);
    } else live.push(rows[e0]);
  }
  excluded.sort(function (a, b) {
    if (a.cscore !== b.cscore) return b.cscore - a.cscore;
    return a.name < b.name ? -1 : 1;
  });

  // گروه‌بندی بر اساس دسته، و درونِ هر دسته ترتیبِ اولویت
  var byCat = Object.create(null), catOrder = [];
  for (var r = 0; r < live.length; r++) {
    var c = live[r].cat;
    if (!byCat[c]) { byCat[c] = []; catOrder.push(c); }
    byCat[c].push(live[r]);
  }
  var groups = [];
  for (var g = 0; g < catOrder.length; g++) {
    var arr = byCat[catOrder[g]];
    arr.sort(function (a, b) {
      // «در حال تولید» همیشه بالای دسته، بعد شمارهٔ دستیِ شما، بعد ترتیبِ
      // برنامهٔ درسی، بعد سطح
      var ra = a.status === SST.ACTIVE ? 0 : 1, rb = b.status === SST.ACTIVE ? 0 : 1;
      if (ra !== rb) return ra - rb;
      var ma = a.morder !== null ? a.morder - 1000000 : a.order;
      var mb = b.morder !== null ? b.morder - 1000000 : b.order;
      if (ma !== mb) return ma - mb;
      if (a.levelRank !== b.levelRank) return a.levelRank - b.levelRank;
      return a.name < b.name ? -1 : 1;
    });
    var tc = 0, dc = 0, eps = 0;
    for (var q = 0; q < arr.length; q++) { tc += arr[q].chunks; dc += arr[q].doneChunks;
                                          eps += arr[q].episodes; }
    groups.push({
      cat: catOrder[g], series: arr,
      chunks: tc, doneChunks: dc, episodes: eps,
      pct: tc ? Math.round((dc / tc) * 100) : 0,
      // کم‌ترین اولویتِ واقعیِ دسته، نه اولویتِ ردیفِ اول. ردیفِ اول بعد از
      // مرتب‌سازیِ «در حال تولید اول» می‌آید، پس می‌توانست اولویت ۵۰ باشد در
      // حالی که همان دسته مجموعهٔ اولویت ۱ هم داشت — و ترتیبِ دسته‌ها برعکس شود.
      minOrder: (function () {
        var m = 999;
        for (var z = 0; z < arr.length; z++) {
          var o = arr[z].morder !== null ? arr[z].morder - 1000000 : arr[z].order;
          if (o < m) m = o;
        }
        return m;
      })(),
      // مقدماتی‌ترین سطح و بهترین امتیازِ داوری در این دسته — برای مرتب‌کردنِ
      // خودِ دسته‌ها وقتی همه‌شان مجموعهٔ شمارهٔ ۱ دارند.
      minLevel: (function () {
        var m = 9;
        for (var z2 = 0; z2 < arr.length; z2++) if (arr[z2].levelRank < m) m = arr[z2].levelRank;
        return m;
      })(),
      bestScore: (function () {
        var m = 0;
        for (var z3 = 0; z3 < arr.length; z3++) if (arr[z3].cscore > m) m = arr[z3].cscore;
        return m;
      })(),
      hasWork: arr.some(function (x) { return x.hasWork; }),
      pinned: !!(pin && pin.kind === 'cat' && pin.value === catOrder[g]),
      hasCurrent: arr.some(function (x) { return x.isCurrent; })
    });
  }
  // دسته‌ای که موتور الان در آن کار می‌کند اول می‌آید، بعد بر پایهٔ اولویت
  groups.sort(function (a, b) {
    var na = a.cat === SERIES_NOMAN_TITLE ? 1 : 0, nb = b.cat === SERIES_NOMAN_TITLE ? 1 : 0;   // ۱۱.۷: بی‌دسته‌دستی آخر
    if (na !== nb) return na - nb;
    if (a.hasCurrent !== b.hasCurrent) return a.hasCurrent ? -1 : 1;
    if (a.minOrder !== b.minOrder) return a.minOrder - b.minOrder;
    if (a.minLevel !== b.minLevel) return a.minLevel - b.minLevel;
    if (a.bestScore !== b.bestScore) return b.bestScore - a.bestScore;
    return a.cat < b.cat ? -1 : 1;
  });

  var tot = { series: rows.length, done: 0, active: 0, queued: 0, reopened: 0, skipped: 0,
              chunks: 0, doneChunks: 0, episodes: 0 };
  for (var t = 0; t < rows.length; t++) {
    var x = rows[t];
    if (x.status === SST.DONE) tot.done++;
    else if (x.status === SST.ACTIVE) tot.active++;
    else if (x.status === SST.REOPENED) tot.reopened++;
    else if (x.status === SST.SKIPPED) tot.skipped++;
    else tot.queued++;
    tot.chunks += x.chunks; tot.doneChunks += x.doneChunks; tot.episodes += x.episodes;
  }
  tot.pct = tot.chunks ? Math.round((tot.doneChunks / tot.chunks) * 100) : 0;

  var spEps = 0;
  try {
    var sh = hub.getSheetByName(CFG.SPECIAL_TAB);
    if (sh && sh.getLastRow() >= 2) spEps = sh.getLastRow() - 1;
  } catch (eS) {}

  // نامِ خواندنیِ انتخاب دستی (نه کلیدِ درونی) — برای نمایش در پنجره و در هشدارها
  var pinShow = pin ? { kind: pin.kind, value: String(pin.value || ''),
                        name: pinLabel_(hub, pin, reg), at: pin.at || '',
                        // کارِ سنجاق تمام شده و در اجرای بعد خودش برداشته می‌شود.
                        // بی این نشان، بنر می‌گفت «موتور سراغ چیز دیگری نمی‌رود» و
                        // درست زیرش می‌نوشت «الان روی این کار می‌شود: مجموعهٔ دیگر».
                        exhausted: !!planInfo.pinExhausted } : null;

  var jsum = { course: 0, notCourse: excluded.length, unjudged: 0, unsure: 0, byRule: 0 };
  for (var jj = 0; jj < live.length; jj++) {
    // «مشکوک» داوری شده است، فقط قطعی نیست. شمردنش در «داوری‌نشده» باعث می‌شد
    // بنرِ بالای تخته بگوید هیچ‌کاری انجام نشده.
    if (live[jj].unsure) jsum.unsure++;
    else if (live[jj].isCourse === null) jsum.unjudged++;
    else jsum.course++;
    if (live[jj].byRule) jsum.byRule++;
  }
  for (var jx = 0; jx < excluded.length; jx++) if (excluded[jx].byRule) jsum.byRule++;

  return {
    groups: groups, totals: tot, pin: pinShow,
    bridgeOptions: bxOpts,
    excluded: excluded, judge: jsum,
    rejected: (function () { try { return seriesRejected_(); } catch (eRj) { return null; } })(),
    receipt: (function () { try { return boardReceiptRead_(); } catch (eRc) { return null; } })(),
    judgedAt: String(props_().getProperty(PK.JUDGE_AT) || ''),
    current: current ? { key: curKey, name: String(current.vals[SC.NAME - 1] || curKey),
                         cat: String(current.vals[SC.CAT - 1] || MISC_TITLE),
                         status: String(current.vals[SC.STATUS - 1] || '') } : null,
    scannedAt: String(props_().getProperty(PK.SERIES_SCAN_AT) || ''),
    rescanHours: CFG.SERIES_RESCAN_HOURS,
    version: String(CFG.CODE_VERSION || ''),
    episodesMade: spEps,
    enabled: !!CFG.SPECIAL_ENABLED,
    specialHour: CFG.SPECIAL_HOUR,
    now: nowStr_()
  };
}

// ------------------------------------------------------------ نمودارها

function bEsc_(s) {
  // نویسهٔ سطر تازه هم باید کدگذاری شود: مرورگر داخلِ attribute، CR را به LF
  // تبدیل می‌کند و آن‌وقت رشته‌ای که از data-key برمی‌گردد دیگر با کلیدِ واقعی
  // یکی نیست — دکمه برای همیشه بی‌اثر می‌ماند.
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\r/g, '&#13;').replace(/\n/g, '&#10;').replace(/\t/g, '&#9;');
}

/** حلقهٔ دایره‌ای پیشرفت: چند درصدِ کلِ قطعه‌های آموزشی به پادکست تبدیل شده. */
function donutSvg_(pct, label, sub) {
  var R = 54, C = 2 * Math.PI * R;
  var p = Number(pct);
  if (!isFinite(p)) p = 0;
  var on = Math.max(0, Math.min(100, p)) / 100 * C;
  return '' +
    '<svg viewBox="0 0 140 140" width="140" height="140" role="img">' +
    '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="#e6e9f0" stroke-width="16"/>' +
    '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="#2e5cb8" stroke-width="16"' +
    ' stroke-linecap="round" stroke-dasharray="' + on.toFixed(1) + ' ' + (C - on).toFixed(1) + '"' +
    ' transform="rotate(-90 70 70)"/>' +
    '<text x="70" y="66" text-anchor="middle" font-size="26" font-weight="bold" fill="#1f3864">' +
    faNum_(Math.round(p)) + '٪</text>' +
    '<text x="70" y="88" text-anchor="middle" font-size="11" fill="#5a6478">' +
    bEsc_(label) + '</text>' +
    (sub ? '<text x="70" y="104" text-anchor="middle" font-size="10" fill="#8a93a5">' +
           bEsc_(sub) + '</text>' : '') +
    '</svg>';
}

/** دایرهٔ سهم‌بندیِ وضعیت مجموعه‌ها (تمام‌شده / در حال تولید / در نوبت / …). */
function pieSvg_(slices) {
  var total = 0, i;
  for (i = 0; i < slices.length; i++) {
    var sv = Number(slices[i].n);
    if (isFinite(sv) && sv > 0) total += sv;
  }
  if (!total) {
    return '<svg viewBox="0 0 140 140" width="140" height="140">' +
           '<circle cx="70" cy="70" r="54" fill="#e6e9f0"/></svg>';
  }
  var out = ['<svg viewBox="0 0 140 140" width="140" height="140" role="img">'];
  var a0 = -Math.PI / 2;
  for (i = 0; i < slices.length; i++) {
    var sn = Number(slices[i].n);
    if (!isFinite(sn) || sn <= 0) continue;
    var frac = sn / total;
    var a1 = a0 + frac * 2 * Math.PI;
    if (frac >= 0.9999) {
      out.push('<circle cx="70" cy="70" r="54" fill="' + slices[i].color + '"/>');
      break;
    }
    var x0 = (70 + 54 * Math.cos(a0)).toFixed(2), y0 = (70 + 54 * Math.sin(a0)).toFixed(2);
    var x1 = (70 + 54 * Math.cos(a1)).toFixed(2), y1 = (70 + 54 * Math.sin(a1)).toFixed(2);
    out.push('<path d="M70,70 L' + x0 + ',' + y0 + ' A54,54 0 ' +
             (frac > 0.5 ? 1 : 0) + ',1 ' + x1 + ',' + y1 + ' Z" fill="' + slices[i].color +
             '"><title>' + bEsc_(slices[i].label + ': ' + slices[i].n) + '</title></path>');
    a0 = a1;
  }
  out.push('<circle cx="70" cy="70" r="26" fill="#fff"/>');
  out.push('</svg>');
  return out.join('');
}

/** میلهٔ افقیِ پیشرفتِ یک مجموعه. */
function barSvg_(pct, w, color) {
  w = Number(w) || 150;
  var p = Number(pct);
  if (!isFinite(p)) p = 0;
  var on = Math.max(0, Math.min(100, p)) / 100 * w;
  return '<svg viewBox="0 0 ' + w + ' 12" width="' + w + '" height="12" role="img">' +
         '<rect x="0" y="2" width="' + w + '" height="8" rx="4" fill="#e6e9f0"/>' +
         (on > 0 ? '<rect x="0" y="2" width="' + on.toFixed(1) + '" height="8" rx="4" fill="' +
                   (color || '#2e5cb8') + '"/>' : '') +
         '</svg>';
}

/** رقم فارسی، برای اینکه اعداد پنجره با بقیهٔ برنامه یکدست باشند. */
function faNum_(n) {
  var d = '۰۱۲۳۴۵۶۷۸۹';
  var v = (n === null || n === undefined || (typeof n === 'number' && !isFinite(n))) ? 0 : n;
  return String(v).replace(/[0-9]/g, function (c) { return d.charAt(Number(c)); });
}

// ------------------------------------------------------------ پنجره

var BOARD_CSS =
  'body{font-family:Tahoma,"Segoe UI",Arial,sans-serif;direction:rtl;text-align:right;' +
  'background:#f4f6fa;color:#1a2233;margin:0;padding:14px;line-height:1.7;font-size:13px}' +
  '.hd{background:linear-gradient(135deg,#1f3864,#2e5cb8);color:#fff;border-radius:12px;' +
  'padding:14px 18px;margin-bottom:12px}' +
  '.hd h1{margin:0 0 4px;font-size:17px}.hd .s{opacity:.85;font-size:12px}' +
  '.card{background:#fff;border-radius:12px;padding:14px 16px;margin-bottom:12px;' +
  'box-shadow:0 1px 6px rgba(20,30,60,.07)}' +
  '.row{display:flex;gap:14px;align-items:center;flex-wrap:wrap}' +
  '.tile{flex:1;min-width:96px;background:#f7f9fd;border-radius:10px;padding:9px 11px}' +
  '.tile b{display:block;font-size:19px;color:#1f3864}' +
  '.tile span{font-size:11px;color:#5a6478}' +
  '.lg{font-size:11px;color:#5a6478;margin-top:6px}' +
  '.lg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-left:4px}' +
  'h2{font-size:14px;color:#1f3864;margin:16px 0 6px;padding-bottom:5px;' +
  'border-bottom:2px solid #e8eefc;display:flex;justify-content:space-between;align-items:center}' +
  /* ══ ظاهرِ تخته: دو اشتباه، پشتِ سرِ هم (۶٫۵۱ و ۶٫۵۲) ══
   *
   * ۶٫۵۱ درست تشخیص داد که بدنهٔ صفحه افقی می‌لغزید و نوارِ جست‌وجوی
   * `position:sticky` روی جدول می‌افتاد — و جدول را داخلِ جعبهٔ لغزانِ
   * خودش گذاشت. ولی همراهش `overflow-wrap:anywhere` هم گذاشت، و آن یکی
   * فاجعه بود: با `width:100%` جدول به عرضِ ظرف چسبیده است، و «هرجا
   * می‌توانی بشکن» به مرورگر می‌گوید کمینهٔ عرضِ هر ستون **یک نویسه**
   * است. پس یازده ستون تا یک حرف فشرده شدند و «Epistemology» عمودی،
   * حرف‌به‌حرف، زیرِ هم چیده شد. دکمه‌ها هم همین‌طور.
   *
   * درسِ درست: در جدولی که داخلِ جعبهٔ لغزان است، **کف عرض** لازم است،
   * نه اجازهٔ شکستن. `min-width` به ستون‌ها جا می‌دهد و اگر کم آمد جعبه
   * می‌لغزد؛ فقط ستونِ نام حق دارد واژهٔ بلند را بشکند، آن هم با کفِ
   * عرضِ خودش، و دکمه و نشان هرگز نمی‌شکنند. */
  '.tw{overflow-x:auto;max-width:100%}' +
  'table{width:100%;border-collapse:collapse;font-size:12px}' +
  '.tw>table{min-width:1180px}' +
  '.nm{min-width:200px;max-width:224px;overflow-wrap:break-word}' +
  '.bxc{min-width:150px;max-width:175px}.rcc{min-width:140px;max-width:168px}' +
  /* ستونِ دکمه‌ها آخرین ستون است، یعنی در چیدمانِ راست‌به‌چپ سمتِ **چپ** —
     و وقتی جدول از جعبه پهن‌تر شود، اولین چیزی که از دید بیرون می‌رود
     همان است: دکمه‌ها. در نمایشگرِ کوچک این حتمی است. پس چسبیده می‌ماند.
     رنگِ پس‌زمینه لازم است وگرنه ردیف از زیرش رد می‌شود. */
  '.act{min-width:150px;position:sticky;left:0;background:#fff;z-index:2;' +
  'box-shadow:6px 0 6px -6px rgba(20,30,60,.18)}' +
  'tr.now .act{background:#eaf6ec}tr.pinned .act{background:#fff6e5}' +
  '.rcc select,.rcc input{max-width:150px;box-sizing:border-box}' +
  'button,.bdg{white-space:nowrap}' +
  'th{background:#eef2fb;color:#1f3864;padding:6px 8px;text-align:right;font-weight:normal;' +
  'font-size:11px}' +
  'td{border-bottom:1px solid #eef0f5;padding:6px 8px;vertical-align:middle}' +
  '.now{background:#eaf6ec!important}.pinned{background:#fff6e5!important}' +
  '.bdg{display:inline-block;border-radius:20px;padding:1px 9px;font-size:10px;color:#fff}' +
  /* سه مربعِ پالتِ واقعی — انتخابی که نتیجه‌اش دیده نشود، انتخاب نیست (۸.۱۳) */
  '.sw{display:inline-block;width:10px;height:10px;border-radius:2px;' +
  'border:1px solid #c7cdd8;margin-left:2px;vertical-align:-1px}' +
  '.sty select{max-width:140px;font-size:11px}' +
  '.b-act{background:#166534}.b-done{background:#5a6478}.b-new{background:#2e5cb8}' +
  '.b-re{background:#b45309}.b-skip{background:#9ca3af}.b-man{background:#7c3aed}' +
  '.abt{font-size:11px;color:#cbd5e1;margin-top:2px;line-height:1.6}' +
  '.exc{opacity:.85}.exc td{background:#241f1f}' +
  '.rej{opacity:.85}.rej td{background:#1f2124}' +
  '.lvl{font-size:10px;color:#5a6478}' +
  /* فهرستِ درس‌ها برای انتخابِ دامنهٔ مرور (۶٫۴۰): جعبه‌ای که خودش می‌پیچد،
     چون یک مجموعه می‌تواند بیست درس داشته باشد و خانهٔ جدول باریک است. */
  '.rcLes{display:block;font-size:11px;line-height:1.7;white-space:nowrap;' +
  'overflow:hidden;text-overflow:ellipsis}' +
  '.rcEpsBox{max-height:150px;overflow-y:auto;border:1px solid #dfe5f2;' +
  'border-radius:6px;padding:4px 6px;background:#fafbff}' +
  'button{font-family:inherit;font-size:11px;border:1px solid #2e5cb8;background:#fff;' +
  'color:#2e5cb8;border-radius:7px;padding:4px 10px;cursor:pointer}' +
  'button:hover{background:#eef2fb}button[disabled]{opacity:.45;cursor:default}' +
  'button.pin{background:#2e5cb8;color:#fff}' +
  '.warn{background:#fff6e5;border:1px solid #f0d9a8;border-radius:10px;padding:10px 12px;' +
  'font-size:12px;margin-bottom:12px}' +
  '.ok{background:#eaf6ec;border:1px solid #c7e4cd;border-radius:10px;padding:10px 12px;' +
  'font-size:12px;margin-bottom:12px}' +
  '.sub{font-size:11px;color:#5a6478}' +
  '#msg{position:sticky;top:0;z-index:9}';

function badgeOf_(st) {
  if (st === SST.ACTIVE) return '<span class="bdg b-act">در حال تولید</span>';
  if (st === SST.DONE) return '<span class="bdg b-done">تمام‌شده</span>';
  if (st === SST.REOPENED) return '<span class="bdg b-re">قسمت تازه</span>';
  if (st === SST.SKIPPED) return '<span class="bdg b-skip">نادیده</span>';
  return '<span class="bdg b-new">در نوبت</span>';
}

/**
 * ساختِ HTML پنجره. تابعِ خالص است (فقط از داده می‌سازد) تا در آزمون هم
 * قابل سنجش باشد.
 */
// JSON برای جاسازی امن داخلِ یک تگِ <script>: نویسه‌های < و > و جداکننده‌های
// خطِّ یونیکد را escape می‌کند تا نه از تگ بیرون بزند (</script>) و نه جاوااسکریپت
// را بشکند. مقدار در زمانِ اجرا دقیقاً همان رشتهٔ اصلی می‌ماند.
function jsonScript_(o) {
  return JSON.stringify(o)
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

function seriesBoardHtml_(d) {
  var H = [];
  // فهرستِ دسته‌های موجود، برای فرمِ تنظیمِ دستی: هم دسته‌های استانداردِ
  // تاکسونومی، هم هر دسته‌ای که همین حالا روی تخته هست.
  var catList = [], seenC = Object.create(null);
  try {
    for (var ci = 0; ci < TAXONOMY.length; ci++) {
      var ct = String(TAXONOMY[ci].title || '');
      if (ct && !seenC[ct]) { seenC[ct] = 1; catList.push(ct); }
    }
  } catch (eTx) {}
  for (var gi = 0; gi < d.groups.length; gi++) {
    var gc = String(d.groups[gi].cat || '');
    if (gc && gc !== MISC_TITLE && !seenC[gc]) { seenC[gc] = 1; catList.push(gc); }
  }

  H.push('<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">');
  H.push('<style>' + BOARD_CSS + '</style></head><body>');
  H.push('<script>var MO_CATS=' + jsonScript_(catList) + ';</script>');
  H.push('<div id="msg"></div>');

  /* رسیدِ آخرین کار — بالای صفحه، با ساعتش. این تنها چیزی است که پس از
     بازخوانیِ خودکارِ صفحه باقی می‌ماند. */
  if (d.receipt) {
    var rc = d.receipt;
    H.push('<div class="card" style="border-right:4px solid ' +
           (rc.ok ? '#166534' : '#b91c1c') + '">' +
           '<b>' + (rc.ok ? '✓ ' : '⚠ ') + bEsc_(String(rc.title)) + '</b>' +
           '<span class="sub"> — ' + bEsc_(String(rc.at || '')) + '</span>');
    for (var rl = 0; rl < (rc.lines || []).length; rl++) {
      H.push('<div class="sub" style="margin-top:3px">• ' + bEsc_(String(rc.lines[rl])) + '</div>');
    }
    H.push('</div>');
  }

  // ── فرمِ تنظیمِ دستی (یکجا؛ جای سه پنجرهٔ پشتِ‌هم) ──
  H.push(
    '<div id="moOv" data-key="" style="display:none;position:fixed;inset:0;' +
    'background:rgba(0,0,0,.55);z-index:60">' +
    '<div style="max-width:470px;margin:6% auto;background:#fff;color:#1a2030;' +
    'border-radius:12px;padding:18px 20px;box-shadow:0 10px 40px rgba(0,0,0,.3)">' +
    '<div id="moTitle" style="font-weight:bold;font-size:15px;margin-bottom:12px"></div>' +
    '<div style="margin:10px 0"><div style="font-size:12px;color:#5a6478;margin-bottom:3px">' +
    'شمارهٔ دستی (۱ = اولِ صف؛ خالی = بی‌شماره)</div>' +
    '<input id="moNum" type="text" inputmode="numeric" style="width:100%;box-sizing:border-box;' +
    'padding:8px;border:1px solid #cbd5e1;border-radius:7px;font:inherit"></div>' +
    '<div style="margin:10px 0"><div style="font-size:12px;color:#5a6478;margin-bottom:3px">دسته</div>' +
    '<select id="moCat" onchange="moCatChange()" style="width:100%;box-sizing:border-box;' +
    'padding:8px;border:1px solid #cbd5e1;border-radius:7px;font:inherit"></select>' +
    '<input id="moNew" placeholder="نامِ دستهٔ نو" style="display:none;width:100%;box-sizing:border-box;' +
    'margin-top:6px;padding:8px;border:1px solid #cbd5e1;border-radius:7px;font:inherit"></div>' +
    '<div style="margin:10px 0"><div style="font-size:12px;color:#5a6478;margin-bottom:3px">' +
    'زیردسته (اختیاری)</div>' +
    '<input id="moSub" type="text" style="width:100%;box-sizing:border-box;padding:8px;' +
    'border:1px solid #cbd5e1;border-radius:7px;font:inherit"></div>' +
    '<div style="font-size:11.5px;color:#5a6478;margin-top:8px"><b>شماره = ورود به نوبتِ شروعِ تولید</b> (کوچک‌تر اول)؛ ' +
    '<b>دسته به‌تنهایی فقط برچسب است</b> و مجموعه را وارد نوبت نمی‌کند. با ثبت، این مجموعه برای داوریِ ' +
    'خودکار قفل می‌شود، پوشهٔ درایوش زیرِ دسته می‌رود و شماره/دسته برای قسمت‌های قبلی هم عقب‌گرد می‌خورد.</div>' +
    '<div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-start">' +
    '<button onclick="moSave()" style="background:#166534;color:#fff;border:0;padding:8px 16px;' +
    'border-radius:7px;cursor:pointer;font:inherit">ثبت</button>' +
    '<button onclick="moCancel()" style="padding:8px 16px;border:1px solid #cbd5e1;' +
    'border-radius:7px;background:#fff;cursor:pointer;font:inherit">انصراف</button></div>' +
    '</div></div>');

  H.push('<div class="hd"><h1>مجموعه‌های آموزشی — «' + bEsc_(CFG.SPECIAL_SHOW_NAME) + '»</h1>');
  H.push('<div class="s">' +
         (d.enabled ? 'تولید روزانه ساعت ' + faNum_(d.specialHour) + ' صبح'
                    : '⚠️ تولید تخصصی خاموش است') +
         '  ·  اسکن خودکار هر ' + faNum_(d.rescanHours) + ' ساعت' +
         (d.scannedAt ? '  ·  آخرین اسکن: ' + bEsc_(d.scannedAt) : '') +
         (d.version ? '  ·  نسخهٔ کد: ' + bEsc_(d.version) : '') + '</div></div>');

  // ── تقویمِ تولید ──
  // خواستهٔ صاحبِ برنامه: کنترلِ توقف و روزها باید همین‌جا باشد، نه گزینه‌ای
  // جدا در منو. مدلِ داده همان تبِ «تقویمِ تولید» است و calGate_ دست نخورده؛
  // این فقط سطحِ نمایش است. پس اگر این پنل بشکند، تولید نمی‌شکند.
  H.push(calPanelHtml_());
  H.push(catPanelHtml_());
  /* ۱۱.۵: مقصدها و نمای چهارحالته — هر دو فقط می‌خوانند/می‌نویسند همان جایی که تولید می‌خوانَد؛ شکستشان تخته را نمی‌خواباند. */
  try { H.push(destPanelHtml_()); } catch (eDp) {}
  try { H.push(parGuideHtml_()); } catch (ePg) {}
  try { H.push(seriesStatesHtml_(d)); } catch (eSs) {}
  /* ۱۱.۷: «دسته‌بندیِ خودکار غلط بوده» — فهرستِ بازبینی یک دکمه فاصله دارد. */
  H.push('<div class="card"><b>🗂 دستهٔ مجموعه‌ها</b> <span class="sub">دستهٔ دستی فقط برچسب است و شمارهٔ دستی مجموعه را وارد نوبت می‌کند؛ دستهٔ خودکار هیچ تصمیمی نمی‌سازد' +
         (CFG.SERIES_AUTO_CAT_TRUST === false ? '' : ' (اکنون دستهٔ خودکار هم — SERIES_AUTO_CAT_TRUST روشن است)') +
         '؛ بقیه زیرِ «' + bEsc_(SERIES_NOMAN_TITLE) + '» آمده‌اند و پیشنهادِ خودکارشان کنارِ نام است.</span> ' +
         '<button onclick="catReview()">فهرستِ بازبینیِ همهٔ مجموعه‌ها (تب + تلگرام)</button></div>');
  H.push(handoutPanelHtml_(d));
  H.push(recapPanelHtml_(d));

  // ── جست‌وجو — خواستهٔ صریح: این فهرست باید «حتماً» قابلِ جست‌وجو باشد ──
  H.push('<div class="card" style="position:sticky;top:0;z-index:5">' +
         '<input id="q" type="search" placeholder="جست‌وجو در مجموعه‌ها، درس‌ها، دسته‌ها…" ' +
         'style="width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid #cbd5e1;' +
         'border-radius:8px;font:inherit" oninput="doSearch()">' +
         '<div id="qn" class="sub" style="margin-top:4px"></div></div>');

  // ── وضعیت انتخاب ──
  if (d.pin && d.pin.exhausted) {
    H.push('<div class="ok"><b>انتخاب دستی تمام شد:</b> ' +
           (d.pin.kind === 'cat' ? 'دستهٔ «' : 'مجموعهٔ «') + bEsc_(d.pin.name || d.pin.value) +
           '» کارِ ساخته‌نشده‌ای ندارد.' +
           '<br>در اجرای بعد خودش برداشته می‌شود و موتور ' +
           (d.current
              ? 'به مجموعه‌ای که نیمه‌کاره گذاشته بود برمی‌گردد — همان که پایین با نشانِ ' +
                '«الان روی این کار می‌شود» دیده می‌شود.'
              : 'سراغ مجموعهٔ بعدی می‌رود؛ ولی الان هیچ مجموعهٔ ناتمامی در فهرست نیست.') +
           ' &nbsp; <button onclick="clearPin()">همین حالا بردار</button></div>');
  } else if (d.pin) {
    H.push('<div class="warn"><b>انتخاب دستی فعال است:</b> ' +
           (d.pin.kind === 'cat' ? 'دستهٔ «' : 'مجموعهٔ «') + bEsc_(d.pin.name || d.pin.value) + '»' +
           (d.pin.at ? ' <span class="sub">(از ' + bEsc_(d.pin.at) + ')</span>' : '') +
           '<br>تا این کار تمام نشود، موتور سراغ چیز دیگری نمی‌رود. همین که تمام شد، ' +
           'انتخاب دستی خودش برداشته می‌شود و موتور به مجموعه‌ای که نیمه‌کاره گذاشته بود ' +
           'برمی‌گردد. &nbsp; <button onclick="clearPin()">برداشتن انتخاب دستی</button></div>');
  }
  if (d.judge && (d.judge.unjudged || !d.judgedAt)) {
    H.push('<div class="warn"><b>' + (d.judge.unjudged ? faNum_(d.judge.unjudged) +
           ' مجموعه هنوز داوری نشده' : 'داوریِ محتوایی هنوز انجام نشده') + '.</b> ' +
           'تا داوری نشوند، دسته و سطح و اولویتشان قطعی نیست. داوری خودش پیش از هر ' +
           'تولید انجام می‌شود، ولی می‌توانید همین حالا هم بزنیدش:' +
           ' &nbsp; <button onclick="judgeNow()">داوری و مرتب‌سازی همین حالا</button></div>');
  }
  if (d.judge && d.judge.byRule) {
    // شفافیت: کاربر باید بداند کدام تصمیم‌ها از مدل آمده و کدام‌ها از
    // قاعده‌های خودیِ موتور — وگرنه به هر دو یک‌جور اعتماد می‌کند.
    H.push('<div class="warn"><b>' + faNum_(d.judge.byRule) +
           ' مجموعه با قاعده‌های خودیِ موتور دسته‌بندی شده‌اند، نه با مدل.</b> ' +
           'این وقتی پیش می‌آید که مدلِ داوری جواب نمی‌دهد؛ کارش این است که فهرست ' +
           'بی‌نظم و بی‌دسته نماند. دقتش کمتر است و در دورهای بعد خودش با مدل ' +
           'بازبینی می‌شود. در ستونِ دلیل با نشانهٔ «' + bEsc_(JUDGE_LOCAL_MARK) +
           '» مشخص‌اند.</div>');
  }
  if (d.current) {
    H.push('<div class="ok"><b>الان روی این کار می‌شود:</b> ' + bEsc_(d.current.name) +
           ' <span class="sub">(دستهٔ ' + bEsc_(d.current.cat) + ')</span>' +
           '<br><span class="sub">دکمهٔ «ساخت یک قسمت همین حالا» هم همین را ادامه می‌دهد — ' +
           'مگر مجموعهٔ دیگری را دستی انتخاب کنید.</span></div>');
  } else {
    H.push('<div class="warn">هیچ مجموعه‌ای برای تولید در نوبت نیست. اگر تازه شیت تازه‌ای ' +
           'اضافه کرده‌اید، «اسکن مجموعه‌های آموزشی» را بزنید.</div>');
  }

  // ── نمودارها ──
  var t = d.totals;
  H.push('<div class="card"><div class="row">');
  H.push('<div style="text-align:center">' +
         donutSvg_(t.pct, 'از کلِ درس‌ها', faNum_(Math.round(t.doneChunks)) + ' از ' + faNum_(t.chunks) +
                   ' قطعه') + '</div>');
  H.push('<div style="text-align:center">' +
         pieSvg_([{ n: t.done, color: '#5a6478', label: 'تمام‌شده' },
                  { n: t.active, color: '#166534', label: 'در حال تولید' },
                  { n: t.reopened, color: '#b45309', label: 'قسمت تازه' },
                  { n: t.queued, color: '#2e5cb8', label: 'در نوبت' },
                  { n: t.skipped, color: '#9ca3af', label: 'نادیده' }]) +
         '<div class="lg">' +
         '<i style="background:#166534"></i>در حال تولید ' + faNum_(t.active) +
         ' &nbsp;<i style="background:#2e5cb8"></i>در نوبت ' + faNum_(t.queued) +
         ' &nbsp;<i style="background:#b45309"></i>قسمت تازه ' + faNum_(t.reopened) +
         ' &nbsp;<i style="background:#5a6478"></i>تمام‌شده ' + faNum_(t.done) +
         '</div></div>');
  H.push('<div class="tile"><b>' + faNum_(t.series) + '</b><span>مجموعهٔ آموزشی</span></div>');
  H.push('<div class="tile"><b>' + faNum_(d.episodesMade) + '</b><span>قسمتِ ساخته‌شده</span></div>');
  H.push('<div class="tile"><b>' + faNum_(Math.max(0, Math.round(t.chunks - t.doneChunks))) +
         '</b><span>قطعهٔ باقی‌مانده</span></div>');
  if (d.judge) {
    H.push('<div class="tile"><b>' + faNum_(d.judge.notCourse) +
           '</b><span>آموزشی نبود</span></div>');
    if (d.judge.unjudged) {
      H.push('<div class="tile"><b>' + faNum_(d.judge.unjudged) +
             '</b><span>داوری‌نشده</span></div>');
    }
  }
  H.push('</div></div>');

  // ── فهرست، ذیل هر دسته ──
  if (!d.groups.length) {
    H.push('<div class="card">هنوز هیچ مجموعه‌ای شناسایی نشده است.</div>');
  }
  for (var g = 0; g < d.groups.length; g++) {
    var grp = d.groups[g];
    H.push('<div class="grp" data-cat="' + bEsc_(grp.cat) + '">');
    H.push('<h2><span>' + bEsc_(grp.cat) +
           (grp.hasCurrent ? ' &nbsp;<span class="bdg b-act">دستهٔ جاری</span>' : '') +
           (grp.pinned ? ' &nbsp;<span class="bdg b-re">انتخاب دستی</span>' : '') +
           '</span><span class="sub">' + faNum_(grp.pct) + '٪ &nbsp; ' +
           faNum_(grp.series.length) + ' مجموعه &nbsp; ' + faNum_(grp.episodes) + ' قسمت' +
           '</span></h2>');
    H.push('<div class="card"><div style="margin-bottom:8px">' +
           barSvg_(grp.pct, 260, grp.hasCurrent ? '#166534' : '#2e5cb8') +
           ' &nbsp;<button ' + (grp.pinned ? 'class="pin" ' : '') +
           'data-cat="' + bEsc_(grp.cat) + '" ' +
           'data-act="' + (grp.pinned ? 'unpin' : 'pin') + '" ' +
           (grp.cat === SERIES_NOMAN_TITLE ? 'disabled title="دستهٔ خودکار معتبر نیست؛ اول دستهٔ دستی بگذارید" ' :
            grp.pinned || grp.hasWork ? '' :
             'disabled title="مجموعه‌های این دسته تمام شده‌اند یا نادیده گرفته شده‌اند؛ چیزی برای ساختن نمانده" ') +
           'onclick="pinCat(this)">' +
           (grp.pinned ? 'انتخاب‌شده — کلیک برای برداشتن' : 'کار روی این دسته') +
           '</button></div>');
    H.push('<div class="tw"><table><tr><th>اولویت</th><th>مجموعه</th><th>سطح</th><th>قسمت</th>' +
           '<th>پیشرفت</th><th>وضعیت</th><th>قسمت‌های ساخته‌شده</th>' +
           '<th>جزوه</th><th>مرورِ بزرگ</th><th>سبکِ تصویر</th><th>تصویرسازی</th>' +
           '<th>مجموعه‌های مرجع</th>' +
           '<th>فعال (موازی)</th><th>آمادگیِ موازی</th>' +
           '<th></th></tr>');
    for (var i = 0; i < grp.series.length; i++) {
      var x = grp.series[i];
      var clsName = (x.isPinned ? 'pinned ' : (x.isCurrent ? 'now ' : '')) + 'srow';
      // متنِ جست‌وجو: نام، موضوع، شرح، دسته، زیر‌دسته و نامِ همهٔ درس‌ها
      var hay = seriesHay_(x, grp.cat);
      H.push('<tr class="' + clsName + '" data-hay="' + bEsc_(hay) + '">');
      H.push('<td>' +
             (x.morder !== null
                ? faNum_(x.morder) + ' <span class="bdg b-man">دستی</span>'
                : (x.order >= 999 ? '—' : faNum_(x.order))) + '</td>');
      H.push('<td class="nm"><b>' + bEsc_(x.name) + '</b>' +
             (x.isCurrent ? ' ◀ <span class="sub">همین حالا</span>' : '') +
             (x.manual === SMAN.YES ? ' <span class="bdg b-man">نظرِ شما</span>' : '') +
             (x.locked ? ' <span class="bdg b-man">🔒 تنظیمِ دستی — داوریِ خودکار بی‌اثر</span>' : '') +
             (!x.locked && x.isCourse === null ? ' <span class="bdg b-new">داوری نشده</span>' : '') +
             (!x.locked && x.unsure ? ' <span class="bdg b-re">مشکوک</span>' : '') +
             (x.msub ? ' <span class="sub">زیر‌دسته: ' + bEsc_(x.msub) + '</span>' : '') +
             (x.catOrigin !== 'دستی' ? ' <span class="sub">— پیشنهادِ خودکار: ' + bEsc_(x.catAuto || '—') + ' (' + bEsc_(x.catOrigin) + ')</span>' : '') +
             // شرحِ یک‌خطیِ محتوا: برای فایل‌هایی که از نامشان چیزی فهمیده نمی‌شود
             (x.about ? '<div class="abt">' + bEsc_(x.about) + '</div>'
                      : (x.topic ? '<div class="sub">' + bEsc_(x.topic) + '</div>' : '')) +
             orderWarnHtml_(x.orderWarn) +
             '</td>');
      H.push('<td class="lvl">' + bEsc_(x.level || '—') + '</td>');
      H.push('<td>' + faNum_(x.donePartsN) + '/' + faNum_(x.parts) + '</td>');
      H.push('<td>' + barSvg_(x.pct, 84, x.isCurrent ? '#166534' : '#2e5cb8') +
             '<div class="sub">' + faNum_(x.pct) + '٪ — ' + faNum_(Math.round(x.doneChunks)) + ' از ' +
             faNum_(x.chunks) + ' قطعه</div></td>');
      H.push('<td>' + (x.status === SST.ACTIVE && !x.hasWork
                         ? '<span class="bdg b-done">تمام شد — بسته می‌شود</span>'
                         : badgeOf_(x.status)) +
             (x.lastEpAt ? '<div class="sub">' + bEsc_(x.lastEpAt) + '</div>' : '') + '</td>');
      H.push('<td>' + faNum_(x.episodes) + '</td>');
      H.push(handoutCell_(x));
      H.push(recapCell_(x));
      H.push(lvStyleCell_(x));
      H.push(lvLevelCell_(x));
      /* فراخوانِ رو به جلو (۱۵ → ۳۱) در try/catch — قاعدهٔ ۲۱→۲۲ این ریپو.
         بارگذارِ جزئی یا بخشی که بالا نیامده باشد نباید کلِ تخته را بخواباند؛
         یک ستونِ خالی از یک پنجرهٔ سفید بی‌نهایت بهتر است. */
      try { H.push(bridgeCell_(x, d)); }
      catch (eBc) { H.push('<td class="sub">—</td>'); }
      H.push(parCell_(x));
      H.push(parReadyCell_(x));
      H.push('<td class="act"><button ' + (x.isPinned ? 'class="pin" ' : '') +
             'data-key="' + bEsc_(x.key) + '" ' +
             'data-act="' + (x.isPinned ? 'unpin' : 'pin') + '" ' +
             (x.isPinned || x.hasWork ? '' :
               'disabled title="' + (x.status === SST.SKIPPED ?
                 'این مجموعه نادیده گرفته شده (ردیفش در شیت‌های منبع پیدا نمی‌شود)' :
                 'کارِ این مجموعه تمام شده؛ قطعهٔ ساخته‌نشده‌ای ندارد') + '" ') +
             'onclick="pinSeries(this)">' +
             (x.isPinned ? 'انتخاب‌شده — کلیک برای برداشتن' : 'کار روی این') + '</button>' +
             '<br><button style="margin-top:4px" data-key="' + bEsc_(x.key) + '" ' +
             'data-name="' + bEsc_(x.name) + '" ' +
             'data-mo="' + (x.morder === null ? '' : x.morder) + '" ' +
             'data-mc="' + bEsc_(x.mcat) + '" data-msu="' + bEsc_(x.msub) + '" ' +
             'onclick="setManual(this)">شماره و دستهٔ دستی</button>' +
             (x.locked ? '<br><button style="margin-top:4px" data-key="' + bEsc_(x.key) + '" ' +
                         'onclick="clearManual(this)">برداشتنِ تنظیمِ دستی</button>' : '') +
             '</td>');
      H.push('</tr>');

      // قسمت‌های همان مجموعه، به ترتیب، با جای ایستادن
      if (x.partRows.length) {
        H.push('<tr class="' + clsName.replace('srow', 'sdetail') + '"><td></td>' +
               '<td colspan="14"><table style="font-size:11px">');
        for (var p = 0; p < x.partRows.length; p++) {
          var pr = x.partRows[p];
          H.push('<tr><td style="width:34px">' + faNum_(pr.seq || (p + 1)) + '</td>' +
                 '<td>' + bEsc_(pr.name) + '</td>' +
                 '<td style="width:120px">' + barSvg_(pr.pct, 90,
                    pr.pct >= 100 ? '#5a6478' : '#8ab4f8') + '</td>' +
                 '<td style="width:120px" class="sub">قطعهٔ ' + faNum_(Math.round(pr.done)) +
                 ' از ' + faNum_(pr.chunks) + '</td>' +
                 '<td class="sub">' + (pr.episodes ? 'قسمت ' + bEsc_(pr.episodes) : '—') +
                 '</td></tr>');
        }
        H.push('</table></td></tr>');
      }
    }
    H.push('</table></div></div>');
    H.push('</div>');   // .grp — مرزِ جست‌وجو
  }

  // ── بخشِ «آموزشی تشخیص داده نشد» ──
  if (d.excluded && d.excluded.length) {
    H.push('<div id="excBox">');
    H.push('<h2><span>آموزشی تشخیص داده نشد ' +
           '<span class="bdg b-skip">' + faNum_(d.excluded.length) + '</span></span>' +
           '<span class="sub">در «' + bEsc_(CFG.SHOW_NAME) + '» استفاده می‌شوند</span></h2>');
    H.push('<div class="card"><div class="sub" style="margin-bottom:8px">' +
           'این‌ها از فهرستِ «' + bEsc_(CFG.SPECIAL_SHOW_NAME) + '» کنار گذاشته شده‌اند چون ' +
           'داوریِ محتوایی — با خواندنِ متنِ واقعیِ خودشان، نه نامشان — تشخیص داده که ' +
           'آموختنِ منظم در آن‌ها نیست. <b>دور ریخته نشده‌اند:</b> در برنامهٔ «' +
           bEsc_(CFG.SHOW_NAME) + '» عیناً استفاده می‌شوند. اگر با داوری موافق نیستید، ' +
           'دکمهٔ «آموزشی است» را بزنید تا از این پس در فهرستِ درس‌نامه بیاید.' +
           '</div>');
    H.push('<div class="tw"><table><tr><th>مجموعه</th><th>چه چیزی است</th><th>امتیاز</th>' +
           '<th>قسمت</th><th></th></tr>');
    for (var xx = 0; xx < d.excluded.length; xx++) {
      var ex = d.excluded[xx];
      /* ══ چیزی که هست ولی پیدا نمی‌شد (۶٫۴۵) ══
       * صاحبِ برنامه بخشی از نامِ یک کتاب را جست‌وجو کرد و «نمایش ۰ از ۲۱۳»
       * گرفت — دو بار، حتی پس از اصلاحِ تطبیق در ۶٫۴۳. علت جای دیگری بود:
       * رجیستری ۲۶۳ ردیف دارد و تخته ۲۱۳ تا را «زنده» نشان می‌دهد؛ ۵۰ تای
       * دیگر در جدولِ «آموزشی تشخیص داده نشد» پایینِ صفحه‌اند — و آن ردیف‌ها
       * نه کلاسِ `srow` داشتند نه `data-hay`. یعنی `doSearch` اصلاً نمی‌دیدشان.
       *
       * و این بدترین شکل بود: کتاب **در سامانه بود**، فقط داوری آموزشی
       * ندانسته بودش. آدم نتیجه می‌گرفت «سینک نشده» و دنبالِ باگی می‌گشت که
       * وجود نداشت — در حالی که دکمهٔ «آموزشی است» همان‌جا کنارش بود و فقط
       * پیدا نمی‌شد. */
      /* ══ اشتباهی که ۶٫۴۵ خودش ساخت (۶٫۴۹) ══
       * ردیفِ زنده متنِ جست‌وجویش **نامِ همهٔ فایل‌هایش** را هم دارد
       * (`partRows`), ولی ردیفِ کنارگذاشته را با فقط چهار فیلد نوشتم. پس
       * مجموعه‌ای که نامش از نامِ فایل در نیامده — و در این رجیستری کم
       * نیستند: «۸۹۲»، «۱۵۴۳۷»، «help» — با نامِ فایلش پیدا نمی‌شد.
       * یعنی همان کتابی که آدم با عنوانش می‌گردد، دقیقاً در همان جدولی
       * پنهان می‌مانْد که ۶٫۴۵ ادعا کرد قابلِ جست‌وجویش کرده.
       * دو متنِ جست‌وجو با دو قاعده، همان الگویی است که این ریپو مدام به آن
       * می‌خورَد — پس حالا هر دو از یک تابع می‌آیند. */
      var exHay = seriesHay_(ex);
      H.push('<tr class="exc" data-hay="' + bEsc_(exHay) + '">');
      H.push('<td><b>' + bEsc_(ex.name) + '</b>' +
             (ex.manual === SMAN.NO ? ' <span class="bdg b-man">نظرِ شما</span>' : '') +
             (ex.about ? '<div class="abt">' + bEsc_(ex.about) + '</div>' : '') + '</td>');
      H.push('<td class="sub">' + bEsc_(ex.why || '—') + '</td>');
      H.push('<td>' + faNum_(ex.cscore) + '</td>');
      H.push('<td>' + faNum_(ex.parts) + ' / ' + faNum_(ex.chunks) + ' قطعه</td>');
      H.push('<td><button data-key="' + bEsc_(ex.key) + '" data-act="course" ' +
             'onclick="setCourse(this)">آموزشی است</button>' +
             // اگر همین ردیف تنظیمِ دستی دارد (وتوی SMAN.NO بر قفل چربیده)،
             // دکمهٔ دیدن/برداشتنِ آن هم باید همین‌جا باشد، نه گم.
             (ex.locked ? '<br><button style="margin-top:4px" data-key="' + bEsc_(ex.key) + '" ' +
                          'onclick="clearManual(this)">برداشتنِ تنظیمِ دستی</button>' : '') +
             '</td>');
      H.push('</tr>');
    }
    H.push('</table></div></div>');
    H.push('</div>');
  }

  /* ══ سومین جدول: «اصلاً وارد فهرست نشد» (۶٫۵۰) ══
   * دو جدولِ بالا فقط ردیف‌های **رجیستری** را نشان می‌دهند. گروهی که صافیِ
   * ساختاری ردش کرده، هیچ ردیفی در رجیستری ندارد — پس در هیچ‌کدام نیست.
   * این دقیقاً همان چاله‌ای بود که کتابِ «Epistemology A Contemporary …» شش
   * بار در آن گم شد: نه پیدا می‌شد، نه هیچ‌جا نوشته بود چرا نیست. */
  if (d.rejected && d.rejected.total) {
    var rj = d.rejected;
    H.push('<div id="rejBox">');
    H.push('<h2><span>اصلاً وارد فهرست نشد ' +
           '<span class="bdg b-skip">' + faNum_(rj.total) + '</span></span>' +
           '<span class="sub">صافیِ ساختاری، پیش از هر داوری</span></h2>');
    H.push('<div class="card"><div class="sub" style="margin-bottom:8px">' +
           'این‌ها در شیت‌های منبع هستند ولی <b>ردیفی در رجیستری ندارند</b>: نامشان ' +
           'ماشینی به‌نظر رسیده یا آن‌قدر کوتاه‌اند که «دوره» حساب نمی‌شوند. ' +
           'اگر عنوانِ درستی این‌جا می‌بینید، صافی اشتباه کرده — همان را گزارش کنید ' +
           'تا در نسخهٔ بعدی اصلاح شود.' +
           (rj.at ? ' آخرین اسکن: ' + bEsc_(rj.at) + '.' : '') +
           (rj.total > rj.rows.length
              ? ' (' + faNum_(rj.rows.length) + ' تای اول نشان داده شده)' : '') +
           '</div>');
    H.push('<div class="tw"><table><tr><th>نام</th><th>چرا نه</th><th>فایل</th><th>کجا</th></tr>');
    for (var rq = 0; rq < rj.rows.length; rq++) {
      var rr = rj.rows[rq];
      var rHay = [rr.name, rr.file, rr.why, rr.src, rr.tab]
                   .filter(function (t) { return t; }).join(' ');
      H.push('<tr class="rej" data-hay="' + bEsc_(rHay) + '">');
      H.push('<td><b>' + bEsc_(String(rr.name || '—')) + '</b></td>');
      H.push('<td class="sub">' + bEsc_(String(rr.why || '—')) + '</td>');
      H.push('<td class="sub">' + bEsc_(String(rr.file || '—')) + '</td>');
      H.push('<td class="sub">' + bEsc_(String(rr.src || '')) +
             (rr.tab ? ' › ' + bEsc_(String(rr.tab)) : '') + '</td>');
      H.push('</tr>');
    }
    H.push('</table></div></div>');
    H.push('</div>');
  }

  H.push('<div class="card sub">' +
         'ترتیب هر دسته از «برنامهٔ درسی» می‌آید: مقدماتی‌ترین مجموعه اولویت ۱ می‌گیرد و ' +
         'موتور به همان ترتیب جلو می‌رود. تا یک مجموعه تمام نشود سراغ بعدی نمی‌رود. ' +
         'اگر مجموعه‌ای را دستی انتخاب کنید، اولویت‌ها موقتاً کنار می‌روند تا کارِ آن تمام شود.' +
         '</div>');

  // ── ارتباط با سرور ──
  H.push('<script>');
  H.push('function say(t,ok){var m=document.getElementById("msg");' +
         'm.innerHTML=\'<div class="\'+(ok?"ok":"warn")+\'">\'+t+\'</div>\';' +
         'window.scrollTo(0,0);}');
  H.push('function busy(){document.querySelectorAll("button").forEach(function(b){' +
         'b.disabled=true;});}');
  H.push('function done(r){say(r&&r.message?r.message:"انجام شد.",true);' +
         'setTimeout(function(){google.script.run.withSuccessHandler(function(h){' +
         'document.open();document.write(h);document.close();})' +
         '.uiBoardHtml();},700);}');
  H.push('function fail(e){say("خطا: "+(e&&e.message?e.message:e),false);' +
         'document.querySelectorAll("button").forEach(function(b){b.disabled=false;});}');
  // کلیدها با data-attribute می‌آیند، نه داخل رشتهٔ جاوااسکریپت — تا هیچ نویسه‌ای
  // (کوتیشن، بک‌اسلش، خطِ تازه) نتواند دکمه را بشکند یا کدی تزریق کند.
  // «کنش» هم از خودِ دکمه می‌آید (pin / unpin) تا دکمهٔ کهنه، انتخابِ برداشته‌شده را برنگرداند.
  H.push('function pinSeries(b){var k=b.dataset.key,a=b.dataset.act||"pin";' +
         'busy();say("ثبت انتخاب…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiPinSeries(k,a);}');
  H.push('function pinCat(b){var c=b.dataset.cat,a=b.dataset.act||"pin";' +
         'busy();say("ثبت انتخاب…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiPinCategory(c,a);}');
  /* هر دو جعبه یک تابع را صدا می‌زنند و **هر بار هر دو مقدار** می‌روند:
     فرستادنِ فقط آنکه عوض شده یعنی سرور باید حدس بزند آن‌یکی چه بود، و
     حدسِ سرور همان جایی است که انتخابِ او بی‌صدا پاک می‌شود (۷٫۵۹). */
  H.push('function lvStyle(sel){var k=sel.dataset.key;' +
         'var row=sel.closest("td");' +
         'var b=row.querySelector(\'select[data-role="base"]\');' +
         'var m=row.querySelector(\'select[data-role="motif"]\');' +
         'var v=(b?b.value:""),mv=(m?m.value:"");' +
         'busy();say("ثبتِ سبکِ تصویر…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiLvStyleSave(k,v,mv);}');
  H.push('function lvLevel(sel){var k=sel.dataset.key,v=sel.value;' +
         'busy();say("ثبتِ سطحِ تصویرسازی…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiLvLevelSave(k,v);}');
  H.push('function lvText(sel){var k=sel.dataset.key,v=sel.value;' +
         'busy();say("ثبتِ نوشتهٔ رویِ تصویر…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiLvTextSave(k,v);}');
  H.push('function lvMotion(sel){var k=sel.dataset.key,v=sel.value;' +
         'busy();say("ثبتِ جان‌بخشیِ تصویر…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiLvMotionSave(k,v);}');
  H.push('function recapEvery(sel){var k=sel.dataset.key,v=sel.value;' +
         'busy();say("ثبتِ فاصلهٔ مرورِ خودکار…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiRecapEverySave(k,v);}');
  H.push('function clearPin(){busy();say("برداشتن انتخاب…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail).uiClearPin();}');
  /* جزوه: ساختش یک فراخوانِ مدل است و می‌تواند ده‌ها ثانیه طول بکشد، پس
     پیام «چند لحظه صبر کنید» لازم است — دکمه‌ای که بی‌خبر ساکت بماند، از
     دکمه‌ای که کار نکند فرق نمی‌کند. */
  H.push('function handoutSeries(b){var k=b.dataset.key;' +
         'busy();say("ساختِ جزوه… این کار چند ده ثانیه طول می‌کشد",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiHandoutSeries(k);}');
  /* مرورِ بزرگ: تیک‌ها از خودِ جدول جمع می‌شوند، پس هیچ حالتِ دومی نگه داشته
     نمی‌شود که با جدول ناهم‌خوان شود. `rcDefault` همان قاعدهٔ سرور است — و
     عمداً از `data-*`ِ خودِ تیک می‌آید، نه از یک کپیِ جداگانه در جاوااسکریپت. */
  /* `rcSay` و نه `getElementById(...).textContent` مستقیم: جعبهٔ مرور وقتی
     هیچ مجموعه‌ای قسمت نداشته باشد اصلاً رندر نمی‌شود، و آن‌وقت این سطرها
     روی `null` می‌افتادند. استثنا در دیالوگِ Apps Script هیچ‌جا دیده نمی‌شود —
     دکمه فقط بی‌صدا کاری نمی‌کند، همان بدترین شکلِ خرابی در این پنجره. */
  H.push('function rcSay(t){var e=document.getElementById("rcMsg");if(e)e.textContent=t;}');
  H.push('function rcBoxes(){return [].slice.call(' +
         'document.querySelectorAll("input.rcChk"));}');
  H.push('function recapNone(){rcBoxes().forEach(function(b){if(!b.disabled)b.checked=false;});' +
         'rcSay("همهٔ تیک‌ها برداشته شد.");}');
  H.push('function recapDefault(){rcBoxes().forEach(function(b){' +
         'if(!b.disabled)b.checked=(b.dataset.def==="1");});' +
         'rcModes().forEach(function(s){s.value="all";rcModeChange(s);});' +
         '[].slice.call(document.querySelectorAll("input.rcEp")).forEach(function(x){' +
         'x.checked=false;});' +
         'rcSay("تیکِ پیش‌فرض برگشت — دامنهٔ همه هم.");}');
  /* ── دامنه (۶٫۳۹) ──────────────────────────────────────────────────
     جعبهٔ شماره‌ها فقط در حالتِ «انتخابی» دیده می‌شود. جعبه‌ای که همیشه باز
     باشد، در حالتی که کاری نمی‌کند هم پر می‌شود — و آدم بعداً باور می‌کند
     چیزی که نوشته اثر داشته. `data-key` مقایسه می‌شود و در selector نمی‌رود:
     کلیدِ مجموعه می‌تواند هر نویسه‌ای داشته باشد و یک querySelector شکسته
     در این پنجره هیچ خطایی نشان نمی‌دهد، فقط بی‌صدا کار نمی‌کند. */
  /* ══ ارجاعِ میان‌مجموعه‌ای (۶٫۴۳) ══
     تیک‌ها *همان لحظه* ثبت می‌شوند، نه با دکمهٔ سراسری: انتخابِ مرجع تنظیمِ
     ماندگارِ یک مجموعه است، نه یک سفارشِ یک‌بارمصرف — و تنظیمی که با بستنِ
     پنجره از دست برود، همان شکلی است که آدم بعداً باور می‌کند ثبت شده. */
  H.push('function bxSave(b){var k=b.dataset.key,v=[];' +
         '[].slice.call(document.querySelectorAll("input.bxChk")).forEach(function(x){' +
         'if(x.dataset.key===k&&x.checked)v.push(x.value);});' +
         'busy();say("ثبتِ مجموعه‌های مرجع…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiBridgeSave(k,v);}');
  H.push('function rcModes(){return [].slice.call(' +
         'document.querySelectorAll("select.rcMode"));}');
  H.push('function rcModeChange(s){var k=s.dataset.key;' +
         '[].slice.call(document.querySelectorAll("div.rcEpsBox")).forEach(function(x){' +
         'if(x.dataset.key===k)x.style.display=(s.value==="pick")?"":"none";});}');
  /* درس‌ها تیک می‌خورند، تایپ نمی‌شوند (۶٫۴۰): «چرا تایپ کنم؟ مگه نمی‌شه
     درس‌ها رو بتونم تیک بزنم؟». پس اینجا هیچ رشته‌ای تجزیه نمی‌شود — آرایهٔ
     عددها مستقیم می‌رود. و «همه/هیچ» هست چون بیست تیک زدن هم یک تایپِ دیگر
     است. */
  H.push('function rcEpsAll(b,on){var k=b.dataset.key;' +
         '[].slice.call(document.querySelectorAll("input.rcEp")).forEach(function(x){' +
         'if(x.dataset.key===k)x.checked=!!on;});}');
  H.push('function rcEpsPicked(k){var o=[];' +
         '[].slice.call(document.querySelectorAll("input.rcEp")).forEach(function(x){' +
         'if(x.dataset.key===k&&x.checked)o.push(Number(x.value));});return o;}');
  H.push('function rcScopes(){var m={};' +
         'rcModes().forEach(function(s){var k=s.dataset.key;' +
         'm[k]={mode:s.value,eps:rcEpsPicked(k)};});return m;}');
  H.push('function recapRun(b){var k=rcBoxes().filter(function(x){' +
         'return x.checked&&!x.disabled;}).map(function(x){return x.dataset.key;});' +
         'if(!k.length){rcSay("هیچ مجموعه‌ای تیک نخورده.");return;}' +
         'var sc=rcScopes(),bad=[];' +
         'k.forEach(function(x){var o=sc[x];' +
         'if(o&&o.mode==="pick"&&!(o.eps&&o.eps.length))bad.push(x);});' +
         'if(bad.length){rcSay("برای «فقط درس‌هایی که تیک می‌زنم» باید دستِ‌کم یک درس ' +
         'تیک بخورد — هنوز ' + '"+bad.length+"' + ' مجموعه خالی است.");return;}' +
         'busy();say("ساختِ مرور… نوشتنِ متن چند ده ثانیه طول می‌کشد",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiRecapQueue(k,sc);}');
  H.push('function handoutAll(){busy();' +
         'say("واردکردنِ قسمت‌های گذشته و ساختِ جزوه‌ها… چند لحظه صبر کنید",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiHandoutAll();}');
  H.push('function setCourse(b){var k=b.dataset.key,a=b.dataset.act||"course";' +
         'busy();say("ثبت نظر…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiSetCourse(k,a);}');
  H.push('function judgeNow(){busy();say("داوریِ محتوایی… چند لحظه صبر کنید",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail).uiJudgeNow();}');
  // ── تنظیمِ دستی: یک فرمِ واحد (شماره + دسته + زیردسته با هم) ──
  // چرا فرم و نه سه پنجرهٔ prompt: در نسخهٔ قبل سه پنجرهٔ پشتِ‌هم می‌آمد و
  // کاربر فقط اولی (شماره) را می‌دید و فکر می‌کرد دسته اصلاً قابلِ تغییر نیست.
  H.push('function moFill(cur){var s=document.getElementById("moCat");s.innerHTML="";' +
         'var o0=document.createElement("option");o0.value="";' +
         'o0.textContent="— بی‌دسته (دسته را خودکار بگذار) —";s.appendChild(o0);' +
         'MO_CATS.forEach(function(c){var o=document.createElement("option");' +
         'o.value=c;o.textContent=c;s.appendChild(o);});' +
         'var on=document.createElement("option");on.value="__new";' +
         'on.textContent="+ دستهٔ نو…";s.appendChild(on);' +
         'var hit=false,i;for(i=0;i<s.options.length;i++){if(s.options[i].value===cur){' +
         's.selectedIndex=i;hit=true;break;}}' +
         'var nw=document.getElementById("moNew");' +
         'if(cur&&!hit){s.value="__new";nw.style.display="block";nw.value=cur;}' +
         'else{nw.style.display="none";nw.value="";}}');
  H.push('function setManual(b){' +
         'document.getElementById("moOv").dataset.key=b.dataset.key;' +
         'document.getElementById("moTitle").textContent="تنظیمِ دستی: "+(b.dataset.name||"");' +
         'document.getElementById("moNum").value=b.dataset.mo||"";' +
         'document.getElementById("moSub").value=b.dataset.msu||"";' +
         'moFill(b.dataset.mc||"");' +
         'document.getElementById("moOv").style.display="block";}');
  H.push('function moCatChange(){var v=document.getElementById("moCat").value;' +
         'document.getElementById("moNew").style.display=(v==="__new")?"block":"none";}');
  H.push('function moCancel(){document.getElementById("moOv").style.display="none";}');
  H.push('function moSave(){var k=document.getElementById("moOv").dataset.key;' +
         'var num=document.getElementById("moNum").value;' +
         'var cv=document.getElementById("moCat").value;' +
         'var cat=(cv==="__new")?document.getElementById("moNew").value:cv;' +
         'var sub=document.getElementById("moSub").value;' +
         'document.getElementById("moOv").style.display="none";' +
         'busy();say("ثبتِ تنظیمِ دستی و اصلاحِ قسمت‌های قبلی…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiSetManual(k,num,cat,sub);}');
  H.push('function clearManual(b){if(!confirm("تنظیمِ دستی برداشته شود و این مجموعه ' +
         'دوباره به داوری و ترتیبِ خودکار برگردد؟"))return;' +
         'busy();say("برداشتنِ تنظیمِ دستی…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiClearManual(b.dataset.key);}');
  // ── جست‌وجو ──
  /* ══ جست‌وجویی که عنوانِ واقعی را پیدا نمی‌کرد (۶٫۴۳) ══
   * صاحبِ برنامه بخشی از نامِ یک کتاب را جست‌وجو کرد و «نمایش ۰ از ۲۱۳»
   * گرفت — و نتیجه گرفت که اصلاً سینک نشده. ولی تطبیق یک `indexOf`ِ خام بود:
   * «Epistemology A Contemporary» با «Epistemology: A Contemporary
   * Introduction» **هیچ‌وقت** نمی‌خواند، چون یک دونقطه وسطش است. آدم عنوان
   * را از حافظه و بی نقطه‌گذاری می‌نویسد؛ ابزار باید همان را بفهمد.
   *
   * حالا هر دو طرف نقطه‌گذاری‌شان برداشته می‌شود و پرسش به واژه‌ها تکه
   * می‌شود: **همهٔ** واژه‌ها باید باشند، به هر ترتیبی. عبارتِ دقیق هنوز کار
   * می‌کند (یک واژه هم یک واژه است) و ترتیب دیگر شرط نیست. */
  H.push('function nrm(t){return String(t||"").replace(/[\\u200c\\u200f\\u200e]/g," ")' +
         '.replace(/[\\u064b-\\u0652]/g,"").replace(/[يى]/g,"ی").replace(/ك/g,"ک")' +
         '.replace(/[^0-9a-z\\u0600-\\u06ff]+/gi," ").replace(/\\s+/g," ").trim().toLowerCase();}');
  H.push('function hay1(r,qs){var h=nrm(r.dataset.hay||"");' +
         'for(var i=0;i<qs.length;i++){if(h.indexOf(qs[i])===-1)return false;}return true;}');
  /* ══ جست‌وجو باید **هر دو** جدول را ببیند (۶٫۴۵) ══
     جدولِ «آموزشی تشخیص داده نشد» ۵۰ ردیف دارد و تا امروز اصلاً گشته
     نمی‌شد. نتیجه: چیزی که در سامانه بود «پیدا نشد» گزارش می‌شد و آدم
     دنبالِ باگِ سینک می‌گشت. و شمارنده هم فقط ۲۱۳ را می‌شمرد، پس خودش هم
     نمی‌گفت که جای دیگری هم هست. */
  H.push('function doSearch(){var q=nrm(document.getElementById("q").value);' +
         'var qs=q?q.split(" "):[];' +
         'var rows=document.querySelectorAll("tr.srow");var n=0,tot=0;' +
         'rows.forEach(function(r){tot++;var hit=!qs.length||hay1(r,qs);' +
         'r.style.display=hit?"":"none";if(hit)n++;' +
         'var d=r.nextElementSibling;' +
         'if(d&&d.classList.contains("sdetail"))d.style.display=hit?"":"none";});' +
         'document.querySelectorAll(".grp").forEach(function(g){' +
         'var any=false;g.querySelectorAll("tr.srow").forEach(function(r){' +
         'if(r.style.display!=="none")any=true;});' +
         'g.style.display=any?"":"none";});' +
         'var xn=0,xtot=0;' +
         'document.querySelectorAll("tr.exc").forEach(function(r){xtot++;' +
         'var hit=!qs.length||hay1(r,qs);r.style.display=hit?"":"none";if(hit)xn++;});' +
         'var xb=document.getElementById("excBox");' +
         'if(xb)xb.style.display=(!qs.length||xn)?"":"none";' +
         /* جدولِ سوم هم همین‌جا، نه در یک تابعِ دوم: دو مسیرِ جست‌وجو یعنی
            یکی‌شان روزی از قلم می‌افتد — همان اشتباهی که ۶٫۴۵ کرد. */
         'var rn=0,rtot=0;' +
         'document.querySelectorAll("tr.rej").forEach(function(r){rtot++;' +
         'var hit=!qs.length||hay1(r,qs);r.style.display=hit?"":"none";if(hit)rn++;});' +
         'var rb=document.getElementById("rejBox");' +
         'if(rb)rb.style.display=(!qs.length||rn)?"":"none";' +
         'var qn=document.getElementById("qn");' +
         'if(!q){qn.innerHTML="";return;}' +
         'var msg="نمایش "+n+" از "+tot+" مجموعه";' +
         'if(xtot)msg+=" · "+xn+" از "+xtot+" کنارگذاشته";' +
         'if(rtot)msg+=" · "+rn+" از "+rtot+" واردنشده";' +
         /* و اگر هیچ‌جا نبود، به‌جای یک صفرِ خشک بگو کجاها را گشتیم و چه
            چیزی ممکن است علتش باشد — از جمله وقتِ آخرین اسکن، که سؤالِ
            خودِ اوست: «آیا ربطی به اسکنِ ۱۲ ساعته داره؟» */
         'if(!n&&!xn&&!rn){msg+="<div class=\'sub\' style=\'color:#8a6d1f;margin-top:4px\'>' +
         'هر سه فهرست گشته شد و چیزی پیدا نشد. دو علتِ محتمل: (۱) هنوز اسکن ' +
         'نشده — آخرین اسکن: ' + bEsc_(String((d && d.scannedAt) || '—')) + '، و اسکن هر ' +
         faNum_(12) + ' ساعت است؛ دکمهٔ «اسکنِ مجموعه‌ها» همین حالا اجرایش می‌کند. ' +
         '(۲) نامِ ثبت‌شده با آنچه نوشتید فرق دارد — با یک واژهٔ کوتاه‌تر امتحان کنید.' +
         '</div>";}' +
         'qn.innerHTML=msg;}');
  // ── تقویم ──
  H.push('function calSave(b){var box=document.getElementById(b.dataset.box);' +
         'var key=box.dataset.key;' +
         'var on=box.querySelector(".calOn").checked;' +
         'var days=[];box.querySelectorAll(".calDay").forEach(function(c){' +
         'days[Number(c.dataset.d)]=c.checked;});' +
         'var exc=box.querySelector(".calExc").value;' +
         'busy();say("ثبتِ تقویم…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiCalSave(key,on,days,exc);}');
  // ── دسته‌های «از همه جا» (۱۱.۳) ──
  H.push('function catSave(b){var box=document.getElementById("catBox");' +
         'var on=box.querySelector(".catOn").checked;var list=[];' +
         'box.querySelectorAll(".catRow").forEach(function(r){var c=r.querySelector(".catTick");' +
         'if(c&&c.checked)list.push({n:r.dataset.name,o:Number(r.querySelector(".catOrd").value)||99});});' +
         'list.sort(function(a,b){return a.o-b.o;});' +
         'busy();say("ثبتِ دسته‌ها…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiCatLockSave(on,list.map(function(x){return x.n;}));}');
  // ── مقصدها و تولیدِ موازی (۱۱.۵) ──
  H.push('function destSave(b){var box=document.getElementById("destBox");var list=[];' +
         'box.querySelectorAll(".destRow").forEach(function(r){var sh=[];' +
         'r.querySelectorAll(".destShow").forEach(function(c){if(c.checked)sh.push(c.dataset.show);});' +
         'list.push({kind:r.dataset.kind,on:r.querySelector(".destOn").checked,shows:sh,cap:r.querySelector(".destCap").value});});' +
         'busy();say("ثبتِ مقصدها…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiDestSave(list);}');
  H.push('function catReview(){busy();say("ساختِ فهرستِ بازبینی…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail).uiCatReview();}');
  H.push('function parTick(c){var k=c.dataset.key,on=c.checked;' +
         'busy();say("ثبتِ تولیدِ موازی…",true);' +
         'google.script.run.withSuccessHandler(done).withFailureHandler(fail)' +
         '.uiParSave(k,on);}');
  H.push('</script></body></html>');
  return H.join('\n');
}

/**
 * پنلِ تقویم در تخته — یک ردیف برای هر برنامه.
 *
 * بخشِ ۲۵ بالاتر از ۱۵ است، پس فراخوان‌ها در try/catch‌اند: بارگذارِ جزئیِ
 * آزمون‌ها نباید کلِ تخته را زمین بزند (همان قاعدهٔ همیشگیِ این ریپو).
 */
/* ═══════════ جزوه، ذیلِ همان مجموعه‌ای که مالِ اوست (۵٫۸۷) ═══════════

   صاحبِ برنامه: «بهتره که این پیشرفتِ جزوات و برخی کنترل‌هاش خودش رو تو این
   قسمت هم ذیلِ اون مجموعه نشون بده؟» — بله، و همان درسی است که ۵٫۶۱ برای
   تقویم داد: **کنترلی که جای دیگری از کاری که کنترل می‌کند بنشیند، پیدا
   نمی‌شود.** تا امروز حالِ جزوه فقط در `_STATUS.json` و یک تب بود؛ کسی که
   تختهٔ مجموعه‌ها را باز می‌کند تا ببیند این مجموعه کجاست، هیچ نشانی از
   جزوه‌اش نمی‌دید.

   و مثلِ ۵٫۶۱، **هیچ‌چیز در مدلِ داده عوض نمی‌شود**: این ستون فقط می‌خواند
   (از تبِ «کاربردِ جزوه»، یک بار برای کلِ تخته) و دکمه‌اش همان
   `handoutOneSeries_` را صدا می‌زند که از قبل هست و سنجه دارد. اگر این
   پنجره بشکند، ساختِ جزوه نمی‌شکند. */

/** خانهٔ «جزوه» در ردیفِ هر مجموعه. */
function handoutCell_(x) {
  var h = x && x.handout;
  var due = (x && x.handoutDue) || 0;
  if (!h || !h.totCh) {
    // مجموعه‌ای که هنوز قسمتی نساخته، جزوه هم لازم ندارد — و دکمهٔ خاموش
    // بهتر از دکمه‌ای است که زده شود و هیچ نکند.
    if (!x.episodes) return '<td class="sub">—</td>';
    return '<td><span class="bdg b-new">ساخته نشده</span>' +
           (due ? '<div class="sub">' + faNum_(due) + ' درس در صف</div>' : '') +
           '<div><button style="margin-top:4px" data-key="' + bEsc_(x.key) + '" ' +
           'onclick="handoutSeries(this)">ساختِ جزوه</button></div></td>';
  }
  /* مخرج باید حقیقت باشد، نه حدسِ ستون. `h.produced` از پیمایشِ واقعیِ
     پوشه در آخرین به‌روزرسانی می‌آید؛ ستونِ «قسمت‌های پادکست» هم تاریخ
     قاطی‌اش می‌شود و هم قسمت‌های پیش از شروعِ ثبت را ندارد. */
  var made = Number(h.produced) || Number(x.episodes) || 0;
  var behind = Math.max(0, made - (h.lessons || 0));
  return '<td>' +
    (h.url ? '<a href="' + bEsc_(h.url) + '" target="_blank">باز کردنِ جزوه</a>'
           : '<span class="sub">بی لینک</span>') +
    '<div class="sub">' + faNum_(h.totCh) + ' فصل · ' + faNum_(h.totSec) + ' بخش · ' +
    faNum_(h.totRef) + ' ارجاع</div>' +
    '<div class="sub">' + faNum_(h.lessons || 0) + ' از ' + faNum_(made) +
    ' درس' + (h.amend ? ' · ' + faNum_(h.amend) + ' تکمیلِ درسِ قبلی' : '') + '</div>' +
    (behind ? '<div class="sub" style="color:#8a6d1f">' + faNum_(behind) +
              ' درس هنوز وارد نشده</div>' : '') +
    (h.abandoned ? '<div class="sub" style="color:#8a2f2f">' + faNum_(h.abandoned) +
                   ' درس رهاشده — دکمه را بزنید تا از نو امتحان شود</div>' : '') +
    (h.result && h.result !== 'به‌روز شد'
       ? '<div class="sub" style="color:#8a2f2f">آخرین تلاش: ' + bEsc_(h.result) + '</div>'
       : '') +
    (due ? '<div class="sub">' + faNum_(due) + ' در صف</div>' : '') +
    '<div><button style="margin-top:4px" data-key="' + bEsc_(x.key) + '" ' +
    'onclick="handoutSeries(this)">به‌روزرسانیِ جزوه</button></div></td>';
}

/**
 * ══ ستونِ «مرورِ بزرگ» — و تیکی که پیش‌فرضش را خودش می‌داند (۶٫۳۰) ══
 *
 * خواستهٔ صاحبِ برنامه، عیناً: «ببینم برای هر مجموعه مرورش تا کجا تولید شده
 * … و به‌صورت پیش‌فرض هم خودش انتخاب کرده باشه که اون‌هایی که مرور نشدن تیک
 * خورده باشه (البته در صورتی که پادکستش قبلاً تولید شده باشه) ولی خودمم
 * بتونم تیک بقیه رو بزنم.»
 *
 * پس سه حالت، و هر سه باید از هم دیده شوند:
 *   • هیچ درسی ساخته نشده  → تیکِ خاموش و **غیرفعال**. مرورِ چیزی که وجود
 *     ندارد یک قسمتِ خالی است، و تیکی که کار نکند بدتر از تیکِ نبودن است،
 *     پس دلیلش هم روی خودِ خانه نوشته می‌شود.
 *   • ساخته ولی مرور نشده  → **تیک‌خورده، پیش‌فرض**. این همان چیزی است که
 *     صاحبِ برنامه معمولاً می‌خواهد؛ کاری که «معمولاً درست است» نباید هر بار
 *     دستی انتخاب شود.
 *   • مرور شده             → تیکِ خاموش، ولی **قابلِ زدن** — با نوشتنِ اینکه
 *     تا کدام درس پوشش داده و چند درس از آن موقع اضافه شده. ۵٫۹۵: گیتی که
 *     آدم نتواند بازش کند، همان شکلی است که این ریپو مدام به آن می‌خورد.
 */
/**
 * متنِ جست‌وجوی یک مجموعه — **یک تعریف برای هر دو جدول** (۶٫۴۹).
 * نامِ فایل‌ها مهم‌ترین بخشش است: نامِ مجموعه اغلب از فایل در نمی‌آید، و
 * آدم با عنوانِ فایل می‌گردد نه با کلیدِ رجیستری.
 */
function seriesHay_(x, cat) {
  var L = [x.name, x.topic, x.about, cat || x.cat, x.msub, x.level, x.key, x.why];
  var pr = x.partRows || [];
  for (var i = 0; i < pr.length; i++) L.push(pr[i].name, pr[i].file);
  return L.filter(function (t) { return t; }).join(' ');
}

function recapCell_(x) {
  var r = x && x.recap;
  var key = bEsc_(x.key);
  if (!r || !r.made) {
    /* جعبهٔ فاصله این‌جا هم هست: مجموعه‌ای که هنوز شروع نشده هم باید پیش از
       درسِ یکش تنظیم‌شدنی باشد (۸.۳۶). */
    return '<td class="sub rcc"><label style="opacity:.5"><input type="checkbox" ' +
           'class="rcChk" data-key="' + key + '" disabled> مرور</label>' +
           '<div class="sub">قسمتی ساخته نشده</div>' + recapEverySel_(x) + '</td>';
  }
  /* ══ پیش‌فرض: «مرور نشده» **و** به کفِ خودکار رسیده ══
   * خواسته این بود که «اون‌هایی که مرور نشدن تیک خورده باشه، در صورتی که
   * پادکستش قبلاً تولید شده باشه». تحتِ‌اللفظی یعنی هر مجموعه با یک درس هم
   * تیک بخورد — ولی ۲۶۴ مجموعه هست و فشردنِ دکمه آن‌وقت ده‌ها مرورِ
   * تک‌درسی سفارش می‌داد: هرکدام یک فراخوانِ مدل و یک قسمت در پلی‌لیست.
   * پس پیش‌فرض نوبتِ خودکارِ همان مجموعه را هم رعایت می‌کند (از ۸.۳۶ «هر
   * چند درس»ِ خودش، پیش از آن کفِ ثابتِ هشت)، و
   * مجموعهٔ زیرِ کف **همچنان تیک‌زدنی است** — فقط از پیش تیک نخورده، و
   * دلیلش روی همان خانه نوشته شده. تصمیم دستِ آدم می‌ماند؛ چیزی که عوض
   * می‌شود فقط «حدسِ اولیه» است.
   *
   * `data-def` همان پیش‌فرضِ سرور است، روی خودِ تیک. دکمهٔ «بازگرداندنِ تیکِ
   * پیش‌فرض» از همین می‌خواند — نه از یک کپیِ دوم در جاوااسکریپت، که همان
   * الگویی است که در این ریپو همیشه یکی‌اش کهنه می‌شود. */
  var on = !r.done && r.ripe;
  var chk = '<label><input type="checkbox" class="rcChk" data-key="' + key + '"' +
            ' data-def="' + (on ? '1' : '0') + '"' + (on ? ' checked' : '') + '> ' +
            (r.done ? 'دوباره بساز' : 'بساز') + '</label>';
  var body;
  if (!r.done) {
    body = '<div class="sub">ساخته نشده — ' + faNum_(r.made) + ' درس آماده' +
           (r.ripe ? '' : '<br>هنوز نوبتِ مرورِ خودکارش نرسیده؛ از پیش تیک نخورده، ' +
                          'ولی می‌توانید بزنید') + '</div>';
  } else {
    /* «چند فصل گفته شد از چند» — نه «چند فصل در دست بود». تا ۶٫۳۲ اینجا
       عددِ کلِ فصل‌های جزوه می‌نشست و ادعای پوششِ کامل می‌کرد؛ ناظر متنِ
       قسمت ۱۹ را خواند و دید سه فصل هیچ ردی در آن ندارند. */
    /* ══ پرونده‌های کهنه: «نامعلوم» بنویس، نه «تا درسِ ۰» (۶٫۳۹) ══ */
    var upto;
    if (r.unknown) upto = 'تا کجا: نامعلوم (مرورِ پیش از این نسخه)';
    else if (r.mode === 'pick') {
      upto = 'دامنه: درس‌های انتخابی' +
             (((r.done.eps || []).length) ? ' (' +
                bEsc_((r.done.eps || []).slice(0, 8).map(faNum_).join('، ')) + ')' : '');
    } else {
      /* برآورد را «برآورد» بنویس. عددی که از استنتاج آمده و مثلِ عددِ
         ثبت‌شده نمایش داده شود، همان ادعایی است که ۶٫۳۳ از پوششِ فصل‌ها
         برداشت. */
      upto = 'تا درسِ ' + faNum_(r.upto || r.covered) +
             (r.uptoFrom === 'برآورد' ? ' (از شمارهٔ قسمتش حساب شد)' : '');
    }
    body = '<div><span class="bdg b-done">قسمت ' + faNum_(Number(r.done.ep) || 0) + '</span></div>' +
           '<div class="sub">' + upto +
           (r.chAll ? ' · ' + faNum_(r.chOk) + ' مبحث از ' + faNum_(r.chAll) : '') +
           (r.done.at ? '<br>' + bEsc_(String(r.done.at)) : '') + '</div>' +
           (r.chGap ? '<div class="sub" style="color:#8a6d1f">' + faNum_(r.chGap) +
                      ' مبحث ردی در متنِ مرور ندارد' +
                      ((r.done.miss || []).length ? '<br>' +
                        bEsc_((r.done.miss || []).slice(0, 2).join('، ')) : '') +
                      '</div>' : '') +
           (r.behind ? '<div class="sub" style="color:#8a6d1f">' + faNum_(r.behind) +
                       ' درسِ تازه پس از آن</div>' : '');
  }
  /* ══ «خب الان رو چی بزنم؟ خودکار ساخته می‌شه؟» (۶٫۴۱) ══
   * جعبهٔ بالای تخته سازوکارِ صف را توضیح می‌داد، ولی جوابِ سؤالی که آدم
   * جلوی یک ردیفِ مشخص دارد آنجا نبود: **برای همین مجموعه، اگر هیچ نکنم چه
   * می‌شود؟** و جوابش برای دو حالت متضاد است — مجموعه‌ای که هنوز مرور
   * نگرفته خودش شبانه نوبت می‌گیرد، ولی مجموعه‌ای که یک بار مرور گرفته
   * **هرگز** دوباره خودکار نمی‌گیرد (`recapCandidates_` رد می‌کندش). بدونِ
   * این جمله، آدم منتظرِ چیزی می‌ماند که قرار نیست بیاید. */
  /* ۸.۳۶: «اگر هیچ نکنم؟» — **کِی**، از همان حسابِ کارِ شبانه. */
  var idle = '<div class="sub">' + recapIdleText_(r) + '</div>';
  if (r.queued) {
    idle = '<div class="sub" style="color:#166534">در صف (' + faNum_(r.queued) +
           ') — امشب یا شب‌های بعد خودش ساخته می‌شود</div>';
  }
  return '<td class="rcc">' + body + idle + recapEverySel_(x) + recapScopePick_(r, key) +
         '<div style="margin-top:4px">' + chk + '</div></td>';
}

/** «اگر کاری نکنم، این مجموعه کِی مرور می‌گیرد؟» — یک جمله، از همان حسابِ شبانه. */
function recapIdleText_(r) {
  var tail = Math.max(1, Number(CFG.RECAP_TAIL_MIN) || 3);
  var per = 'هر ' + faNum_(r.every) + ' درس' + (r.everySrc === 'پیش‌فرض' ? '، پیش‌فرض' : '');
  if (r.everyOff) return 'مرورِ خودکار برای این مجموعه خاموش است — فقط با تیک و دکمه';
  if (r.unknown) return 'معلوم نیست مرورِ قبلی تا کجا رسید؛ خودکار حدس نمی‌زند — با تیک بسازید';
  if (r.gaveUp) {
    return 'مرورِ خودکار ' + faNum_(Number(r.fail && r.fail.n) || 0) + ' بار نشد (' +
           bEsc_(String((r.fail && r.fail.why) || '')) + ') — با درسِ تازه دوباره امتحان ' +
           'می‌شود؛ یا همین حالا تیک بزنید';
  }
  if (r.due === 'tail') {
    return 'مجموعه تمام شده؛ مرورِ پایانیِ ' + faNum_(r.since) + ' درسِ آخر شبانه خودش ساخته می‌شود';
  }
  if (r.due === 'every') {
    return 'نوبتش رسیده (' + faNum_(r.since) + ' درس' + (r.done ? ' پس از مرورِ قبلی' : '') +
           '، ' + per + ') — شبانه خودش ساخته می‌شود';
  }
  if (r.finished) {
    return r.since
      ? 'مجموعه تمام شده و فقط ' + faNum_(r.since) + ' درس' +
        (r.done ? ' پس از مرورِ قبلی مانده' : ' دارد') + ' — کمتر از ' + faNum_(tail) +
        '، پس خودکار ساخته نمی‌شود؛ با تیک می‌شود'
      : 'مجموعه تمام شده و همهٔ درس‌هایش مرور شده';
  }
  return 'مرورِ خودکارِ بعدی پس از ' + faNum_(r.left) + ' درسِ دیگر (' + per + ')';
}

/**
 * جعبهٔ «مرورِ خودکار: هر چند درس» (۸.۳۶): «این ۱۵ تا هاردکد نباشه بلکه در
 * تنظیماتِ مجموعه به‌صورتِ پیش‌فرض انتخاب بشه». گزینهٔ اول همان خانهٔ خالی
 * است؛ عددِ دستیِ بیرونِ فهرست گزینهٔ خودش را می‌گیرد (۷.۴۱).
 */
function recapEverySel_(x) {
  var key = bEsc_(String((x && x.key) || ''));
  var cell = [];
  cell[SC.RECAP_EVERY - 1] = x ? x.recapEvery : '';
  var ev = recapEveryOf_(cell);
  var def = Math.max(1, Math.round(Number(CFG.RECAP_EVERY) || 15));
  var ch = (CFG.RECAP_EVERY_CHOICES || [5, 8, 10, 12, 15, 20, 25, 30]).slice();
  var hand = (ev.src === 'تخته' && !ev.off);
  if (hand && ch.indexOf(ev.n) === -1) { ch.push(ev.n); ch.sort(function (a, b) { return a - b; }); }
  var opts = ['<option value=""' + (ev.src === 'پیش‌فرض' ? ' selected' : '') +
              '>پیش‌فرض — هر ' + faNum_(def) + ' درس</option>'];
  for (var i = 0; i < ch.length; i++) {
    var n = Number(ch[i]);
    opts.push('<option value="' + n + '"' + (hand && ev.n === n ? ' selected' : '') +
              '>هر ' + faNum_(n) + ' درس</option>');
  }
  opts.push('<option value="خاموش"' + (ev.off ? ' selected' : '') +
            '>خاموش — بی مرورِ خودکار</option>');
  return '<div class="sub" style="margin-top:4px">مرورِ خودکار: ' +
         '<select class="rcEvery" data-key="' + key + '" onchange="recapEvery(this)">' +
         opts.join('') + '</select>' +
         (ev.bad ? '<br><span style="color:#8a6d1f">«' + bEsc_(ev.raw) +
                   '» خوانده نشد؛ پیش‌فرض به کار می‌رود</span>' : '') + '</div>';
}

/**
 * سه انتخابِ دامنه، روی خودِ خانه (۶٫۳۹) — و درس‌ها **تیک می‌خورند**، نه
 * تایپ (۶٫۴۰).
 *
 * ══ گزارشِ صاحبِ برنامه، دو بار ══
 * (۱) «می‌خوام خودم انتخاب کنم رو کدوم درس‌ها باشه؛ یا همهٔ درس‌ها از ابتدا،
 *     یا صرفاً درس‌های انتخاب‌شده، یا صرفاً درس‌های بعد از آخرین مرور. ولی
 *     این نمی‌فهمم چی می‌گه، خیلی گیج‌کننده‌ست.»
 * (۲) «بعد چرا تایپ کنم؟ مگه نمی‌شه جوری باشه درس‌ها رو بتونم تیک بزنم که
 *     مرورش تولید کنه؟»
 *
 * تا ۶٫۳۸ تیک فقط می‌گفت «بساز» و رفتار همیشه یکی بود. ۶٫۳۹ سه دامنه ساخت
 * ولی برای «انتخابی» یک جعبهٔ متن گذاشت — یعنی از آدم می‌خواست شمارهٔ درس‌ها
 * را از حفظ بنویسد. **شمارهٔ درس چیزی نیست که کسی به یاد داشته باشد**، و
 * ابزاری که یادآوریِ آن را به گردنِ آدم بیندازد، کارِ خودش را به او سپرده:
 * فهرستِ درس‌ها همین حالا در دستِ کد است، از همان یک خواندنِ تب.
 *
 * پس فهرستِ درس‌ها با شماره و عنوان تیک‌خور است، با دو دکمهٔ «همه/هیچ» —
 * چون بیست تیک زدن هم خودش یک تایپِ دیگر است.
 *
 * **گزینه‌ها روی خودِ ردیفِ مجموعه‌اند، نه در جعبهٔ بالا** — همان قاعدهٔ ۵٫۶۱
 * و ۵٫۸۷: کنترل، کنارِ کاری که به آن مربوط است.
 *
 * «پس از آخرین مرور» فقط وقتی نشان داده می‌شود که مروری بوده باشد —
 * گزینه‌ای که معنایش خالی است، خودش یک گیجیِ تازه است.
 */
function recapScopePick_(r, key) {
  var L = (r.lessons || []);
  var opts = ['<option value="all">همهٔ درس‌ها از ابتدا</option>'];
  /* «پس از مرورِ قبلی» به یک مرزِ قابلِ‌استفاده نیاز دارد، نه به اینکه آن مرز
     حتماً *ثبت* شده باشد (۶٫۴۱) — برآوردِ قطعی از شمارهٔ قسمت هم کار می‌کند.
     ولی پس از یک مرورِ «انتخابی» این گزینه نمی‌آید: اگر درس‌های ۳ و ۹ مرور
     شده باشند، «پس از ۹» درس‌های ۴ تا ۸ را بی‌صدا می‌اندازد — درس‌هایی که
     هرگز مرور نشده‌اند. */
  if (r.done && r.upto > 0 && r.mode !== 'pick') {
    opts.push('<option value="since">فقط درس‌های پس از مرورِ قبلی ' +
              '(بعد از درسِ ' + faNum_(r.upto) + ')</option>');
  }
  opts.push('<option value="pick">فقط درس‌هایی که تیک می‌زنم</option>');

  /* سقف روی شمارِ تیک‌ها هست چون تخته ۲۶۴ ردیف دارد و این جعبه برای هر
     مجموعه‌ای که درسی ساخته رندر می‌شود. ولی بریدنِ بی‌اعلام یعنی درسی که
     دیده نمی‌شود انگار وجود ندارد — پس بریده‌شدن **نوشته** می‌شود. */
  var cap = Math.max(10, Number(CFG.RECAP_PICK_MAX) || 60);
  var items = [];
  for (var i = 0; i < L.length && i < cap; i++) {
    var t = String(L[i].title || '');
    if (t.length > 46) t = t.slice(0, 46) + '…';
    // مقدارِ تیک عددِ خام است (سرور با آن کار می‌کند)؛ رقمِ فارسی فقط
    // چیزی است که آدم می‌خوانَد.
    items.push('<label class="rcLes"><input type="checkbox" class="rcEp" data-key="' + key +
               '" value="' + Number(L[i].n) + '"> درسِ ' + faNum_(L[i].n) +
               (t ? ' — ' + bEsc_(t) : '') + '</label>');
  }
  var list = items.length
    ? ('<div style="margin-bottom:3px">' +
       '<button type="button" data-key="' + key + '" onclick="rcEpsAll(this,1)">همه</button> ' +
       '<button type="button" data-key="' + key + '" onclick="rcEpsAll(this,0)">هیچ</button>' +
       '</div>' + items.join('') +
       (L.length > cap ? '<div class="sub">و ' + faNum_(L.length - cap) +
                         ' درسِ دیگر که در این فهرست جا نشد</div>' : ''))
    : '<div class="sub">درسی برای انتخاب نیست</div>';

  return '<div class="sub" style="margin-top:4px">' +
         '<select class="rcMode" data-key="' + key + '" ' +
         'onchange="rcModeChange(this)" style="max-width:100%">' +
         opts.join('') + '</select>' +
         '<div class="rcEpsBox" data-key="' + key + '" style="display:none;margin-top:3px">' +
         list + '</div></div>';
}

/**
 * خانهٔ «مجموعه‌های مرجع» — انتخابِ آدم، روی همان ردیف (۶٫۴۳).
 *
 * ══ خواستهٔ صاحبِ برنامه ══
 * «می‌خوام برای هر مجموعه انتخاب کنم که مجموعه‌های قبلی که تولیدات و جزوه
 *  براشون انجام شده رو از لیستی انتخاب کنم … که یه ارتباطِ معناییِ بده با
 *  مجموعهٔ فعلی.»
 *
 * چرا اینجا و نه در یک پنجرهٔ جدا: همان قاعدهٔ ۵٫۶۱ و ۵٫۸۷ و ۶٫۳۹ — کنترل،
 * کنارِ کاری که به آن مربوط است. و چرا تیک و نه تایپِ کلید: همان درسِ ۶٫۴۰،
 * «کلیدِ مجموعه چیزی نیست که آدم از حفظ بداند».
 *
 * فهرست فقط مجموعه‌هایی را می‌آورد که **درسِ ساخته‌شده دارند** — چون ورودیِ
 * ارجاع جزوهٔ آن‌هاست و مجموعهٔ بی‌درس جزوه‌ای ندارد که از آن ارجاع در بیاید.
 * تیکی که هیچ اثری نداشته باشد، بدتر از نبودنِ تیک است.
 */
function bridgeCell_(x, d) {
  var key = bEsc_(x.key);
  var cur = Object.create(null);
  var curList = String(x.xref || '').replace(/[،؛]/g, ',').split(/[,\n]+/);
  for (var c = 0; c < curList.length; c++) {
    var ck = curList[c].trim(); if (ck) cur[ck] = 1;
  }
  var opts = (d && d.bridgeOptions) || [];
  var items = [], nOn = 0;
  for (var i = 0; i < opts.length; i++) {
    if (String(opts[i].key) === String(x.key)) continue;   // خودش مرجعِ خودش نیست
    var on = !!cur[String(opts[i].key)];
    if (on) nOn++;
    items.push('<label class="rcLes"><input type="checkbox" class="bxChk" data-key="' + key +
               '" value="' + bEsc_(String(opts[i].key)) + '"' + (on ? ' checked' : '') +
               '> ' + bEsc_(String(opts[i].name).slice(0, 44)) +
               ' <span class="sub">(' + faNum_(opts[i].made) + ')</span></label>');
  }
  if (!items.length) {
    return '<td class="sub bxc">مرجعی در دسترس نیست</td>';
  }
  /* «۱ مرجع» نمی‌گوید کدام — و پرسش دقیقاً همین بود. نامِ ثبت‌شده‌ها
     همین‌جا نوشته می‌شود، پیش از باز کردنِ جعبهٔ تیک‌ها. */
  var onNames = [];
  for (var i2 = 0; i2 < opts.length; i2++) {
    if (cur[String(opts[i2].key)]) onNames.push(String(opts[i2].name));
  }
  var head = nOn
    ? ('<span class="bdg b-act">' + faNum_(nOn) + ' مرجع</span>' +
       '<div class="sub" style="margin-top:3px">' +
       bEsc_(onNames.join(' · ').slice(0, 120)) + '</div>')
    : '<span class="sub">بدونِ مرجع</span>';
  return '<td class="bxc">' + head +
         '<div class="rcEpsBox" style="margin-top:4px">' + items.join('') + '</div>' +
         '<div style="margin-top:4px">' +
         '<button data-key="' + key + '" onclick="bxSave(this)">ثبتِ مرجع‌ها</button></div>' +
         '</td>';
}

/** جعبهٔ بالای تخته برای مرور: خلاصه + دکمه‌ای که تیک‌ها را می‌فرستد. */
function recapPanelHtml_(d) {
  var rows = [];
  var gs = (d && d.groups) || [];
  for (var g = 0; g < gs.length; g++) rows = rows.concat(gs[g].series || []);
  var ready = 0, made = 0, behind = 0, queued = 0, none = 0, def = 0;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i].recap;
    if (!r || !r.made) continue;
    ready++;
    if (r.queued) queued++;
    if (!r.done && r.ripe) def++;
    if (r.done) { made++; if (r.behind) behind++; } else none++;
  }
  if (!ready) return '';
  /* ══ چرا این متن کوتاه شد (۶٫۳۹) ══
   * متنِ پیشین چهار پاراگراف بود دربارهٔ سازوکارِ صف و کفِ خودکار — یعنی
   * دربارهٔ کارِ *موتور*. صاحبِ برنامه گفت «نمی‌فهمم چی می‌گه، خیلی
   * گیج‌کننده‌ست»، و حق داشت: او دنبالِ پاسخِ «چه‌کار کنم» بود و متن پاسخِ
   * «چطور کار می‌کند» می‌داد. حالا سه جمله: چه‌کار کن، سه گزینه چیستند،
   * و چرا فقط اولی همین حالا ساخته می‌شود. */
  return '<h2><span>مرورِ بزرگ</span>' +
    '<span class="sub">یک قسمتِ جمع‌بندی برای هر مجموعه، با صدای همان یک نفر</span></h2>' +
    '<div class="card"><div class="sub" style="margin-bottom:8px">' +
    '<b>چه‌کار کنید:</b> مجموعه‌ها را تیک بزنید و برای هرکدام جلوی همان ردیف ' +
    'انتخاب کنید مرور روی کدام درس‌ها باشد. سه گزینه هست:' +
    '<div style="margin:4px 0 4px 0">' +
    '• <b>همهٔ درس‌ها از ابتدا</b> — کلِ مجموعه، از درسِ یک.<br>' +
    '• <b>فقط درس‌های پس از مرورِ قبلی</b> — فقط درس‌هایی که بعد از آخرین ' +
    'مرورِ همین مجموعه اضافه شده‌اند (اگر قبلاً مرور نگرفته، این گزینه نمی‌آید).<br>' +
    '• <b>فقط درس‌هایی که تیک می‌زنم</b> — فهرستِ درس‌های همان مجموعه باز ' +
    'می‌شود و هرکدام را خواستید تیک می‌زنید (با دکمهٔ «همه»/«هیچ»).</div>' +
    'بعد دکمهٔ <b>«همین حالا بساز»</b> را بزنید: مجموعهٔ اول همان لحظه نوشته ' +
    'می‌شود و بقیه شب‌به‌شب پشتِ سرش — چون هر بار فقط یک درس‌نامه می‌تواند در ' +
    'حالِ صداگذاری باشد.' +
    /* ══ «آیا می‌افتد رو دورِ خودکار تا تیکش را بردارم؟» (۶٫۴۱) ══
       نه — و این باید *نوشته* شود، نه از رفتار استنباط. تیک‌ها هیچ‌جا ذخیره
       نمی‌شوند (هر بار از نو حساب می‌شوند) و هر مجموعه به‌محضِ ساخته‌شدنِ
       مرورش از صف بیرون می‌رود. ترسِ «یک تیکِ فراموش‌شده که هر شب یک قسمت
       می‌سازد» ترسِ بی‌جایی نیست؛ فقط جوابش جایی نوشته نشده بود. */
    /* ۸.۳۶: «یک بار برای همیشه» دیگر درست نیست — جملهٔ کهنه بدتر از هیچ است. */
    '<div style="margin-top:4px"><b>مرورِ خودکار:</b> هر مجموعه هر ' +
    faNum_(Number(CFG.RECAP_EVERY) || 15) + ' درس یک بار خودش مرور می‌گیرد ' +
    '(پیش‌فرض) — روی درس‌هایی که پس از مرورِ قبلی آمده‌اند. این عدد برای هر ' +
    'مجموعه جداست: جلوی همان ردیف، جعبهٔ «مرورِ خودکار» را عوض کنید، یا خاموشش ' +
    'کنید. مجموعه‌ای که <b>تمام شود</b> و به آن عدد نرسد، اگر دستِ‌کم ' +
    faNum_(Number(CFG.RECAP_TAIL_MIN) || 3) + ' درس پس از مرورِ قبلی‌اش مانده باشد، ' +
    'یک مرورِ پایانی می‌گیرد.</div>' +
    '<div style="margin-top:4px"><b>تیک‌ها تکرار نمی‌شوند:</b> ذخیره نمی‌شوند و ' +
    'هر مجموعه پس از ساخته‌شدنِ مرورش از صف بیرون می‌رود. تیکِ پیش‌فرض روی ' +
    'مجموعه‌هایی است که هرگز مرور نگرفته‌اند و نوبتشان رسیده.</div></div>' +
    '<div><b>' + faNum_(made) + '</b> مجموعه مرور دارد · ' +
    '<b>' + faNum_(none) + '</b> هنوز نه · ' +
    '<b>' + faNum_(def) + '</b> از پیش تیک خورده' +
    (behind ? ' · <span style="color:#8a6d1f">' + faNum_(behind) +
              ' مرورِ عقب‌افتاده (درسِ تازه پس از مرور)</span>' : '') +
    (queued ? ' · <span style="color:#166534">' + faNum_(queued) + ' در صف</span>' : '') +
    '</div>' +
    '<div style="margin-top:8px">' +
    '<button onclick="recapRun(this)">همین حالا بساز (مجموعه‌های تیک‌خورده)</button> ' +
    '<button onclick="recapNone()">برداشتنِ همهٔ تیک‌ها</button> ' +
    '<button onclick="recapDefault()">بازگرداندنِ تیکِ پیش‌فرض</button></div>' +
    '<div class="sub" id="rcMsg" style="margin-top:6px"></div></div>';
}

/**
 * هشدارِ ترتیب، چسبیده به نامِ همان مجموعه.
 *
 * ══ چرا اینجا و نه فقط در ایمیل ══
 * لحظه‌ای که این هشدار به کار می‌آید، لحظه‌ای است که آدم دارد مجموعه‌ای را
 * برای تولید انتخاب می‌کند. همان قاعدهٔ ۵٫۶۱ (تقویم) و ۵٫۸۷ (جزوه): کنترل و
 * خبر، کنارِ کاری که به آن مربوط‌اند.
 */
function orderWarnHtml_(o) {
  if (!o) return '';
  var w = [];
  if (o.flat) w.push('هیچ قسمتی شمارهٔ قسمت ندارد — ترتیب از ردیفِ شیت می‌آید');
  if (o.dup && o.dup.length) w.push('شمارهٔ تکراری: ' + o.dup.map(faNum_).join('، '));
  if (o.gaps && o.gaps.length) w.push('جای خالی: ' + o.gaps.map(faNum_).join('، '));
  if (o.unnamed) w.push(faNum_(o.unnamed) + ' قسمتِ بی‌نام');
  if (o.alien && o.alien.length) {
    w.push(faNum_(o.alien.length) + ' قسمت با نامِ مجموعهٔ دیگر («' +
           bEsc_(String(o.alien[0].stem || '')) + '»)');
  }
  if (!w.length) return '';
  var col = o.severe ? '#8a1f1f' : '#8a6d1f';
  return '<div class="sub" style="color:' + col + ';margin-top:3px">' +
         (o.severe ? '⚠ ترتیب: ' : 'ترتیب: ') + bEsc_(w.join(' · ')) + '</div>';
}

/** جعبهٔ بالای تخته: حالِ کلیِ جزوه‌ها و یک دکمه برای همه. */
function handoutPanelHtml_(d) {
  /* ردیف‌ها زیرِ `groups[].series` هستند، نه در `d.rows`. نوشتنِ `d.rows`
     هیچ خطایی نمی‌داد — فقط آرایهٔ خالی و جعبه‌ای که بی‌صدا رندر نمی‌شد.
     همان «ظاهرِ درست، رفتارِ هیچ» که این ریپو بارها گرفته. */
  var rows = [];
  var gs = (d && d.groups) || [];
  for (var g = 0; g < gs.length; g++) rows = rows.concat(gs[g].series || []);
  var made = 0, lessons = 0, produced = 0, due = 0, behind = 0;
  for (var i = 0; i < rows.length; i++) {
    var x = rows[i];
    var mk = Number(x.handout && x.handout.produced) || Number(x.episodes) || 0;
    if (!mk) continue;
    produced += mk;
    due += (x.handoutDue || 0);
    if (x.handout && x.handout.totCh) {
      made++; lessons += (x.handout.lessons || 0);
      if (mk > (x.handout.lessons || 0)) behind++;
    } else behind++;
  }
  if (!produced) return '';
  return '<h2><span>جزوهٔ مجموعه‌ها</span>' +
    '<span class="sub">هر مجموعه یک جزوه، در پوشهٔ خودش</span></h2>' +
    '<div class="card"><div class="sub" style="margin-bottom:8px">' +
    'جزوه با هر قسمتِ تازه خودکار به‌روز می‌شود؛ مطلبی که تکمیلِ درسِ قبلی ' +
    'باشد در همان‌جا می‌نشیند، نه ته جزوه. تاریخچهٔ کامل در تبِ «' +
    bEsc_(CFG.HANDOUT_TAB || 'کاربردِ جزوه') + '».</div>' +
    '<div><b>' + faNum_(made) + '</b> جزوه ساخته شده · ' +
    '<b>' + faNum_(lessons) + '</b> از <b>' + faNum_(produced) + '</b> درس وارد شده' +
    (behind ? ' · <span style="color:#8a6d1f">' + faNum_(behind) +
              ' مجموعه عقب است</span>' : '') +
    (due ? ' · ' + faNum_(due) + ' درس در صف' : '') + '</div>' +
    '<div style="margin-top:8px"><button onclick="handoutAll(this)">' +
    'واردکردنِ قسمت‌های گذشته و ساختِ جزوه‌ها</button></div>' +
    '<div class="sub" id="hoMsg" style="margin-top:6px"></div></div>';
}

/**
 * پنلِ «دسته‌های از همه جا» (۱۱.۳) — «همان منو باید دسته‌ها را با تیک نشان دهد، تعدادِ انجام‌شده و باقی‌مانده بیاید … هر تیک
 * باید واقعاً روی روند اثر بگذارد و اثرش دیده شود». داده از داشبوردِ هاب (یک خواندن) و تیک‌ها از `catLockList_` — همان دری که
 * `pickCategory_` از آن می‌خوانَد. «آخرین تصمیمِ موتور» را خودِ انتخابِ دسته می‌نویسد (`catLockNote_`)، پس اثرِ تیک دیده می‌شود.
 */
function catPanelHtml_() {
  var idx = null;
  try { idx = readIndex_(getHub_()); } catch (e) { idx = null; }
  if (!idx) return '';
  var lock = catLockList_(), on = catLockOn_(), last = null;
  try { last = JSON.parse(props_().getProperty(PK.CAT_LOCK_LAST) || 'null'); } catch (eL) {}
  var rows = idx.slice().sort(function (a, b) {
    var ia = lock.indexOf(a.name), ib = lock.indexOf(b.name);
    if ((ia === -1) !== (ib === -1)) return ia === -1 ? 1 : -1;
    if (ia !== -1) return ia - ib;
    return b.elig - a.elig;
  });
  var H = ['<div class="card" id="catBox"><div style="font-weight:700;margin-bottom:6px">🗂 دسته‌های «' + bEsc_(CFG.SHOW_NAME) + '»</div>' +
           '<div class="sub" style="margin-bottom:8px">تیک = این دسته مجاز است؛ عددِ «ترتیب» = نوبت. موتور تا وقتی دستهٔ نوبتِ اول ' +
           'محتوای کافی دارد فقط از همان می‌سازد و بعد سراغِ بعدی می‌رود؛ وقتی همهٔ دسته‌های تیک‌خورده تمام شوند، به چرخشِ عادیِ همهٔ ' +
           'دسته‌ها برمی‌گردد و در ایمیلِ روزانه می‌گوید.</div>' +
           '<label style="font-weight:700"><input type="checkbox" class="catOn"' + (on ? ' checked' : '') + '> قفلِ دسته روشن</label>' +
           ' <span class="sub">' + (on ? 'روشن' : 'خاموش — چرخشِ عادی میانِ همه') + '</span>' +
           '<table style="margin-top:8px;border-collapse:collapse;width:100%"><tr class="sub">' +
           '<th>مجاز</th><th>ترتیب</th><th style="text-align:right">دسته</th><th>واجدِ شرایط (باقی)</th><th>استفاده‌شده</th><th>کل</th></tr>'];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], li = lock.indexOf(r.name);
    var cur = last && last.cat === r.name;
    H.push('<tr class="catRow" data-name="' + bEsc_(r.name) + '"' + (cur ? ' style="background:#ecfdf5"' : '') + '>' +
           '<td style="text-align:center"><input type="checkbox" class="catTick"' + (li !== -1 ? ' checked' : '') + '></td>' +
           '<td style="text-align:center"><input type="number" class="catOrd" min="1" style="width:48px" value="' +
           (li !== -1 ? li + 1 : '') + '"></td>' +
           '<td>' + bEsc_(r.name) + (cur ? ' <span class="sub">← آخرین قسمت از این‌جا بود</span>' : '') + '</td>' +
           '<td style="text-align:center">' + faNum_(r.elig) + '</td><td style="text-align:center">' + faNum_(r.used || 0) +
           '</td><td style="text-align:center">' + faNum_((r.used || 0) + (r.left || 0)) + '</td></tr>');
  }
  H.push('</table><div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
         '<button onclick="catSave(this)">ذخیرهٔ دسته‌ها</button>' +
         '<span class="sub">آخرین تصمیمِ موتور: ' + bEsc_(last ? (last.at + ' — ' + (last.cat || 'بیرون از قفل') + (last.why ? ' · ' + last.why : '')) : 'هنوز قسمتی با قفل ساخته نشده') +
         '</span></div></div>');
  return H.join('');
}

function calPanelHtml_() {
  var d = null;
  try { d = calBoardData_(); } catch (e) { return ''; }
  if (!d) return '';

  var H = ['<div class="card"><div style="font-weight:700;margin-bottom:6px">' +
           '📅 تقویمِ تولید</div>' +
           '<div class="sub" style="margin-bottom:10px">' +
           'اینجا تعیین می‌کنید هر برنامه کدام روزها ساخته شود. ' +
           'ستونِ «آخرین تصمیم» را خودِ موتور می‌نویسد — تنها راهِ مطمئن‌شدن از ' +
           'اینکه تنظیم واقعاً اعمال شده.' +
           (d.today ? ' امروز: ' + bEsc_(d.today.fa) + '، ' + bEsc_(d.today.weekday) : '') +
           '</div>'];

  if (!d.enabled) {
    H.push('<div class="warn">تقویم در تنظیماتِ کد خاموش است (CAL_ENABLED)؛ ' +
           'همهٔ برنامه‌ها هر روز ساخته می‌شوند و تنظیمِ زیر اثری ندارد.</div>');
  }
  if (!d.shows.length) {
    H.push('<div class="sub">هنوز برنامه‌ای ثبت نشده.</div></div>');
    return H.join('');
  }

  for (var i = 0; i < d.shows.length; i++) {
    var sx = d.shows[i];
    var id = 'cal' + i;
    H.push('<div id="' + id + '" data-key="' + bEsc_(sx.key) + '" ' +
           'style="border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin-bottom:8px">');
    H.push('<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
           '<label style="font-weight:700"><input type="checkbox" class="calOn"' +
           (sx.on ? ' checked' : '') + '> ' + bEsc_(sx.name) + '</label>' +
           '<span class="sub">' + (sx.on ? 'روشن' : '⏸ متوقف') + '</span></div>');

    H.push('<div style="margin-top:8px">روزهای تولید: ');
    for (var w = 0; w < FA_WEEKDAYS.length; w++) {
      H.push('<label style="margin-left:10px;white-space:nowrap">' +
             '<input type="checkbox" class="calDay" data-d="' + w + '"' +
             (sx.days[w] ? ' checked' : '') + '> ' + bEsc_(FA_WEEKDAYS[w]) + '</label>');
    }
    H.push('</div>');

    H.push('<div style="margin-top:8px">' +
           '<div class="sub">استثناها — هر خط یکی. نمونه (فقط نمونهٔ قالب است، ' +
           'نه تنظیمِ شما):<br>' +
           '<code>۱۴۰۵/۰۶/۱۰ تا ۱۴۰۵/۰۶/۱۵ = تعطیل</code> &nbsp; ' +
           '<code>۱۴۰۵/۰۶/۲۰ = فعال</code></div>' +
           '<textarea class="calExc" rows="2" style="width:100%;box-sizing:border-box;' +
           'margin-top:4px;padding:6px;border:1px solid #cbd5e1;border-radius:6px;' +
           'font:inherit">' + bEsc_(sx.exceptions) + '</textarea></div>');

    H.push('<div style="margin-top:8px;display:flex;align-items:center;gap:10px;' +
           'flex-wrap:wrap">' +
           '<button onclick="calSave(this)" data-box="' + id + '">ذخیرهٔ این برنامه</button>' +
           '<span class="sub">آخرین تصمیمِ موتور: ' +
           bEsc_(sx.last || 'هنوز اجرا نشده') + '</span></div>');
    H.push('</div>');
  }

  H.push('<div class="sub">اجرای دستی از منو هیچ‌وقت مسدود نمی‌شود، و قسمتی که ' +
         'صداگذاری‌اش شروع شده تا آخر تمام می‌شود.</div>');
  H.push('</div>');
  return H.join('');
}

// --------------------------------------------------------- توابع منو و پنجره

/** منو: نمایش تختهٔ مجموعه‌ها. */
function showSeriesBoard() {
  var ui = ui_();
  var html = uiBoardHtml();
  if (!ui) { console.log(html.slice(0, 400)); return html; }
  /* پهنای پنجره: یازده ستون در ۱۰۰۰ پیکسل جا نمی‌شود و ستونِ دکمه‌ها
     می‌بُرید. گوگل خودش تا پهنای مرورگر می‌بُرَدش، پس عددِ بزرگ‌تر بی‌خطر
     است و در نمایشگرِ کوچک همان جعبهٔ لغزان کار را تمام می‌کند. */
  var out = HtmlService.createHtmlOutput(html).setWidth(1280).setHeight(720);
  ui.showModalDialog(out, 'مجموعه‌های آموزشی و پیشرفت تولید');
}

/** همان HTML، برای بازخوانیِ پنجره بعد از هر انتخاب. */
function uiBoardHtml() {
  var hub = getHub_();
  // اگر رجیستری کهنه است، همین‌جا تازه‌اش کن تا فهرست همیشه به‌روز دیده شود
  var scanned = null;
  try { scanned = scanSeries(false); } catch (e) {}
  // مجموعهٔ تازه‌کشف‌شده اولویت ندارد و در فهرست «—» دیده می‌شد. اگر اسکن
  // واقعاً چیزی تازه کرد، همین‌جا ترتیبِ درسی را هم به‌روز می‌کنیم تا آنچه
  // می‌بینید همان چیزی باشد که موتور بر پایه‌اش تصمیم می‌گیرد.
  // فقط وقتی ردیفِ بی‌اولویت داریم — وگرنه هر بار بازکردنِ پنجره یک فراخوانِ
  // مدل می‌شد و پنجره چند ثانیه معلق می‌ماند.
  if (scanned && !scanned.skipped) {
    try {
      var rg0 = readSeriesReg_(hub), needPlan = false;
      for (var z = 0; z < rg0.rows.length; z++) {
        if (String(rg0.rows[z].vals[SC.STATUS - 1] || '') === SST.SKIPPED) continue;
        if (!String(rg0.rows[z].vals[SC.ORDER - 1] || '').toString().trim()) { needPlan = true; break; }
      }
      if (needPlan) rankWithinCategories_(hub, rg0);
    } catch (eP) {}
  }
  return seriesBoardHtml_(seriesBoardData_(hub));
}

/**
 * ذخیرهٔ تقویمِ یک برنامه از تخته.
 *
 * کارِ واقعی در بخشِ ۲۵ است (calBoardSave_) و همان‌جا روی همان تبی می‌نویسد
 * که calGate_ می‌خواند. اینجا فقط پوسته است: پیام برای پنجره، و try/catch
 * چون بخشِ ۲۵ بالاتر از ۱۵ است.
 */
/* ── دکمه‌های جزوه ──
   کارِ واقعی در بخشِ ۲۶ است و همان‌جا سنجه دارد؛ اینجا فقط پوسته است، تا
   اگر پنجره بشکند ساختِ جزوه نشکند (همان مرزی که ۵٫۶۱ برای تقویم گذاشت). */
function uiHandoutSeries(key) {
  try {
    var r = handoutOneSeries_(key, Math.max(1, Number(CFG.HANDOUT_MAX_PER_RUN) || 2));
    var msg = 'جزوه: ' + r.done + ' درس ساخته شد' +
              (r.viz ? '، ' + r.viz + ' فصل نمودار گرفت' : '') +
              (r.reset ? '، ' + r.reset + ' درسِ رهاشده از نو امتحان شد' : '') +
              (r.queued ? '، ' + r.queued + ' درسِ گذشته به صف رفت' : '') +
              (r.left ? '، ' + r.left + ' در صف مانده (کارِ شبانه ادامه می‌دهد)' : '') + '.';
    if (r.notes && r.notes.length) msg += ' — ' + r.notes.slice(0, 3).join(' · ');
    /* رسیدِ ماندگار (قاعدهٔ ۶٫۵۱): پیام ۷۰۰ میلی‌ثانیه بعد با بازخوانی پاک
       می‌شود و این دقیقاً دکمه‌ای است که آدم می‌خواهد بداند اثر کرد یا نه. */
    boardReceipt_(true, 'به‌روزرسانیِ جزوه انجام شد', [msg]);
    // قالبِ پاسخ همانِ بقیهٔ دکمه‌هاست: {message}. رشتهٔ خالی یعنی پنجره
    // «انجام شد.» می‌گوید و همهٔ جزئیات را دور می‌ریزد.
    return { ok: true, message: msg };
  } catch (e) { return { ok: false, message: 'جزوه ساخته نشد: ' + e.message }; }
}

/* ── دکمه‌های مرورِ بزرگ ──
   همان مرزِ همیشگی: کارِ واقعی در بخشِ ۳۰ است و آنجا سنجه دارد؛ اینجا فقط
   پوسته است، تا پنجرهٔ شکسته ساختِ مرور را نشکند. */
/* ── دکمهٔ «ثبتِ مرجع‌ها» ──
   همان مرزِ همیشگی: کارِ واقعی و سنجه‌اش در بخشِ ۳۱ است؛ اینجا فقط پوسته. */
/*
 * ══ «نمی‌دانم ثبت شد یا نه» (۶٫۵۱) ══
 *
 * هر دکمهٔ این تخته پیامِ خودش را برمی‌گرداند، و `done()` هفتصد میلی‌ثانیه
 * بعد کلِ صفحه را از نو می‌نویسد. یعنی جمله‌ای که می‌گوید «ثبت شد» پیش از
 * خوانده‌شدن پاک می‌شود — و تنها راهِ اطمینان، باز کردنِ شیت است، همان کاری
 * که صاحبِ برنامه نمی‌کند (قاعدهٔ ۵٫۹۰). پس نتیجهٔ هر کار در Property
 * می‌نشیند و بالای تختهٔ بازخوانی‌شده، با ساعتش، دیده می‌شود.
 *
 * نکته: **ناکامی هم ثبت می‌شود.** رسیدی که فقط موفقیت را نشان دهد،
 * سکوت را از شکست جدا نمی‌کند.
 */
function boardReceipt_(ok, title, lines) {
  try {
    props_().setProperty(PK.BOARD_LAST, JSON.stringify({
      at: nowStr_(), ok: !!ok, title: String(title || ''),
      lines: (lines || []).slice(0, 12).map(function (t) { return String(t); })
    }));
  } catch (e) {}
}

/** رسیدِ آخرین کار، برای نشان‌دادن بالای تخته. */
function boardReceiptRead_() {
  try {
    var j = JSON.parse(props_().getProperty(PK.BOARD_LAST) || 'null');
    if (j && j.title) return j;
  } catch (e) {}
  return null;
}

/** دکمهٔ «مجموعه‌های مرجع» روی تخته: کلیدهای تیک‌خورده را در ستونِ مرجع‌ها می‌نشاند تا درس‌ها با آن کتاب‌ها پل بزنند. */
function uiBridgeSave(key, keys) {
  try {
    var hubB = getHub_();
    var r = bridgeSave_(hubB, key, keys || []);
    if (!r.ok) {
      boardReceipt_(false, 'ثبتِ مرجع‌ها انجام نشد', [String(r.why || 'نامعلوم')]);
      return { ok: false, message: 'ثبت نشد: ' + (r.why || 'نامعلوم') };
    }
    /* نامِ آنچه ثبت شد، نه فقط شمارش. «۱ مرجع» نمی‌گوید کدام — و پرسشِ
       صاحبِ برنامه دقیقاً همین بود: «مطمئن نیستم درست ثبت شده». */
    var nmB = '', savedB = [];
    try {
      var regB = readSeriesReg_(hubB);
      if (regB.byKey[String(key)]) {
        nmB = String(regB.byKey[String(key)].vals[SC.NAME - 1] || key);
        var savedKeys = bridgeKeys_(regB.byKey[String(key)]);
        for (var iB = 0; iB < savedKeys.length; iB++) {
          savedB.push(regB.byKey[savedKeys[iB]]
            ? String(regB.byKey[savedKeys[iB]].vals[SC.NAME - 1] || savedKeys[iB])
            : savedKeys[iB]);
        }
      }
    } catch (eNm) {}
    boardReceipt_(true, 'مرجع‌های «' + (nmB || key) + '» ثبت شد',
      savedB.length
        ? savedB.map(function (t) { return '✓ ' + t; }).concat(
            ['هر قسمتِ این مجموعه، پیش از نوشته‌شدن، کلِ جزوهٔ هر کدام از این ' +
             'مجموعه‌ها را می‌خواند — نه درسِ هم‌شماره‌اش — و فقط جایی ارجاع ' +
             'می‌دهد که نسبتِ واقعی باشد.'])
        : ['هیچ مرجعی نماند؛ این مجموعه از این پس بی‌ارجاع تولید می‌شود.']);
    return { ok: true, message: r.n
      ? ('ثبت شد: ' + faDigitsOut_(String(r.n)) + ' مجموعهٔ مرجع. از قسمتِ بعدی، ' +
         'هرجا نسبتِ واقعی‌ای باشد به آن‌ها ارجاع داده می‌شود — و اگر نبود، ' +
         'ارجاعِ ساختگی ساخته نمی‌شود.')
      : 'همهٔ مرجع‌ها برداشته شد؛ این مجموعه از این پس بی‌ارجاع تولید می‌شود.' };
  } catch (e) {
    boardReceipt_(false, 'ثبتِ مرجع‌ها نشد', [e.message]);
    return { ok: false, message: 'ثبتِ مرجع‌ها نشد: ' + e.message };
  }
}

/** دکمهٔ «مرورِ بزرگ» روی تخته: مرورِ یک یا چند مجموعه (با بازهٔ درس‌ها) را به صفِ تولید می‌برد. */
function uiRecapQueue(keys, scopes) {
  try {
    /* رشته‌ای که آدم تایپ کرده، همین‌جا به عدد تبدیل می‌شود — و با فهرستِ
       درس‌های موجود سنجیده. تجزیه در بخشِ ۳۰ است چون سنجه‌اش آنجاست؛ اینجا
       فقط شکلِ ورودی درست می‌شود. */
    var sc = {}, raw = scopes || {};
    for (var k in raw) if (Object.prototype.hasOwnProperty.call(raw, k)) {
      var o = raw[k] || {};
      sc[k] = { mode: String(o.mode || 'all'), eps: recapParseEps_(o.eps || '') };
    }
    var q = recapQueueSet_(keys || [], getHub_(), sc);
    if (!q.n) {
      return { ok: false, message: 'هیچ مجموعهٔ معتبری تیک نخورده بود ' +
        '(مجموعه‌ای که هنوز قسمتی از آن ساخته نشده مرور نمی‌گیرد؛ و «فقط ' +
        'درس‌هایی که تیک می‌زنم» بدونِ حتی یک درسِ تیک‌خورده، سفارشِ خالی است).' };
    }
    var r = recapRunNext_();
    var head = 'مرورِ بزرگ: ' + faDigitsOut_(String(q.n)) + ' مجموعه سفارش داده شد';
    if (r && r.ok) {
      return { ok: true, message: head + '. «' + r.series + '» همین حالا نوشته شد ' +
        '(قسمت ' + faDigitsOut_(String(r.episode)) + '، ' +
        faDigitsOut_(String(r.sections)) + ' بخش' +
        (r.scope ? '، دامنه: ' + r.scope : '') +
        ') و صداگذاری‌اش در اجرای بعد شروع می‌شود' +
        (r.queueLeft ? '؛ ' + faDigitsOut_(String(r.queueLeft)) +
                       ' مجموعه در صف ماند و شب‌به‌شب ساخته می‌شوند' : '') + '.' };
    }
    var why = {
      busy: 'درس‌نامهٔ دیگری در حالِ صداگذاری است؛ صف سرِ جایش می‌ماند و کارِ شبانه ادامه می‌دهد.',
      'no-handout': 'متنِ جمع‌شدهٔ درس‌های آن مجموعه هنوز آماده نیست؛ هر شب خودش ' +
                    'ساخته می‌شود، فردا دوباره امتحان کنید.',
      write: 'مدل متنی برنگرداند؛ کارِ شبانه دوباره امتحان می‌کند.',
      'scope-empty': 'درس‌هایی که تیک زدید هیچ متنی برای مرور ندارند.',
      none: 'مجموعهٔ معتبری پیدا نشد.',
      off: 'قابلیت خاموش است (RECAP_ENABLED).'
    }[r && r.reason] || String((r && r.reason) || 'نامعلوم');
    return { ok: true, message: head + '، ولی همین حالا شروع نشد — ' + why };
  } catch (e) { return { ok: false, message: 'سفارشِ مرور ثبت نشد: ' + e.message }; }
}

/** دکمهٔ «ساختِ همهٔ جزوه‌ها»: درس‌های جامانده را به صف می‌آورد و تا جا هست می‌سازد — بی منتظرِ شب ماندن. */
function uiHandoutAll() {
  try {
    var b = handoutBackfill_(Number(CFG.HANDOUT_SCAN_MAX) || 25);
    var r = handoutRunDue_(Math.max(1, Number(CFG.HANDOUT_MANUAL_MAX) || 12),
                           Number(CFG.HANDOUT_MANUAL_MS) || 210000);
    var left = 0;
    try { left = handoutDueList_().length; } catch (e2) {}
    return { ok: true, message:
      'جزوه: ' + b.queued + ' درسِ گذشته از ' + b.series + ' مجموعه به صف رفت، ' +
      r.done + ' همین حالا ساخته شد، ' + left + ' در صف مانده' +
      (left ? (r.ranOut ? ' (وقتِ این اجرا تمام شد — دوباره بزنید یا بگذارید کارِ شبانه ادامه دهد)'
                        : ' (کارِ شبانه ادامه می‌دهد)') : '') +
      (b.wrapped ? ' · کاوشِ همهٔ مجموعه‌ها یک دور کامل شد' : '') + '.' };
  } catch (e) { return { ok: false, message: 'جزوه‌ها ساخته نشدند: ' + e.message }; }
}

/** دسته‌های «از همه جا» روی تخته (۱۱.۳): در همان کلیدی می‌نشیند که `pickCategory_` می‌خوانَد. */
function uiCatLockSave(on, list) {
  try {
    var r = catLockSave_(!!on, list || []);
    return { ok: true, message: 'دسته‌ها ذخیره شد — ' + (r.on ? 'قفل روشن: ' + r.list.join(' ← ') : 'قفل خاموش (چرخشِ عادی)') +
                                (r.note ? ' (' + r.note + ')' : '') + (r.dropped.length ? ' · ناشناخته کنار رفت: ' + r.dropped.join('، ') : '') +
                                '. از قسمتِ بعدی اعمال می‌شود.' };
  } catch (e) { return { ok: false, message: 'ذخیرهٔ دسته‌ها انجام نشد: ' + e.message }; }
}

/** تقویمِ تولید روی تخته: روشن/خاموش، روزهای هفته و استثناهای هر برنامه را در همان تبی می‌نویسد که calGate_ می‌خوانَد. */
function uiCalSave(key, on, days, exc) {
  try {
    var r = calBoardSave_(key, !!on, days || [], exc || '');
    var msg = 'تقویم ذخیره شد — ' + (r.on ? 'روشن' : '⏸ متوقف') + ' · ' + r.days + '.';
    if (r.note) msg += ' (' + r.note + ')';
    return { ok: true, message: msg };
  } catch (e) {
    return { ok: false, message: 'ذخیرهٔ تقویم انجام نشد: ' + e.message };
  }
}

/** انتخاب دستیِ یک مجموعه. `act` از خودِ دکمه می‌آید: 'pin' یا 'unpin'.
    اگر خالی باشد (پنجرهٔ کهنه) همان رفتارِ کلید‌گردانِ قبلی را دارد. */
/**
 * ══ جعبهٔ سبکِ تصویر — کنترلی که جای کارش بنشیند (۸٫۱۳) ══
 *
 * ستونِ «سبکِ تصویر» از ۷٫۹۶ در رجیستری هست و `lvStyleAt_` می‌خوانَدش، ولی
 * هیچ راهی برای عوض‌کردنش جز ویرایشِ دستیِ شیت نبود — و صاحبِ برنامه شیت باز
 * نمی‌کند. نتیجه‌اش این شد که مجموعهٔ معرفت‌شناسی به‌طور خودکار «ساده و رسمی»
 * گرفت، که **همان `LV_STYLES[0]` یعنی پیش‌فرض است**، و او هشت سبکِ تازه را
 * دید که برای مجموعهٔ خودش هیچ تفاوتی نساختند.
 *
 * **پیش‌نمایشِ رنگ عمداً هست.** نامِ سبک («کاغذبری») نمی‌گوید چه شکلی است، و
 * انتخابی که نتیجه‌اش را نشود دید، انتخاب نیست — سه مربعِ رنگ همان پالتِ
 * واقعیِ `LV_STYLES` است، نه رنگِ تزئینی.
 *
 * و «خودکار» یک گزینهٔ **صریح** است، نه خانهٔ خالی: خالی‌بودن یعنی «نگفته»،
 * و «نگفته» با «بسپار به خودش» یکی نیست — همان مرزِ «نمی‌دانیم ≠ نه» که این
 * پرونده بارها نوشته.
 */
function lvStyleCell_(x) {
  var cur = String((x && x.lvStyle) || '');
  var list = [];
  try { list = LV_STYLES || []; } catch (e) { list = []; }

  /* ══ «چی با چی» — دو جعبه، نه یک برچسب (۸٫۱۶) ══
     او «ترکیبی» را زد و گفت «فکر کردم میشه انتخاب کرد ترکیبی یعنی چی با
     چی». پس همان می‌شود: جعبهٔ اول **رنگ و فضا**، جعبهٔ دوم **نقش و قاب**.
     ذخیره‌اش «الف + ب» است و `lvStyleOf_` همان را می‌خوانَد. */
  var base = cur, motif = '';
  var two = null;
  try { two = lvStyleSplit_(cur); } catch (eS) { two = null; }
  if (two) { base = two.a; motif = two.b; }

  var isAuto = (!cur || lvStyleNorm_(cur) === lvStyleNorm_('خودکار'));
  var opts = ['<option value="خودکار"' + (isAuto ? ' selected' : '') +
              '>خودکار — مدل برای هر درس انتخاب کند</option>'];
  var pal = null;
  for (var i = 0; i < list.length; i++) {
    var k = String(list[i].key || '');
    var on = (!isAuto && k === base);
    if (on) pal = list[i].pal;
    opts.push('<option value="' + bEsc_(k) + '"' + (on ? ' selected' : '') + '>' +
              bEsc_(k) + '</option>');
  }
  /* ══ فهرستِ نقش دیگر رونوشتِ فهرستِ بالا نیست (۸٫۱۸) ══
     او پرسید «اون لیستِ نقش چرا محتواش مثلِ لیستِ بالاییشه؟». بود — همان نُه
     کلید با همان برچسب‌ها، که دو تایشان اثرِ یکسانِ دو تای دیگر داشتند، چون
     `lvStyleCompose_` از نقش فقط `frame` را برمی‌دارد. حالا `lvMotifs_()`
     هر `frame` را یک بار می‌آورد و برچسب می‌گوید **چه می‌کشد**. */
  var mlist = [];
  try { mlist = lvMotifs_() || []; } catch (eM) { mlist = []; }
  var mo = ['<option value=""' + (motif ? '' : ' selected') +
            '>— بی نقشِ اضافه (کارتِ ساده)</option>'];
  for (var j = 0; j < mlist.length; j++) {
    var k2 = String(mlist[j].key || '');
    mo.push('<option value="' + bEsc_(k2) + '"' + (k2 === motif ? ' selected' : '') +
            '>' + bEsc_(k2 + ' — ' + String(mlist[j].what || '')) + '</option>');
  }
  if (!pal && list.length) pal = list[0].pal;
  var sw = '';
  if (pal) {
    sw = '<span class="sw" style="background:' + bEsc_(String(pal.bg)) + '"></span>' +
         '<span class="sw" style="background:' + bEsc_(String(pal.fg)) + '"></span>' +
         '<span class="sw" style="background:' + bEsc_(String(pal.ac)) + '"></span>';
  }
  var note = isAuto ? 'خودکار — مدل برای هر درس انتخاب می‌کند'
                    : (motif ? ('رنگ از «' + base + '» · نقش از «' + motif + '»')
                             : base);
  var kk = bEsc_(String(x.key));
  return '<td class="sty">' +
         '<select data-key="' + kk + '" data-role="base" onchange="lvStyle(this)">' +
         opts.join('') + '</select>' +
         '<div class="sub">+ نقش: <select data-key="' + kk +
         '" data-role="motif" onchange="lvStyle(this)">' + mo.join('') +
         '</select></div>' +
         '<div class="sub">' + sw + ' ' + bEsc_(note) + '</div></td>';
}

/**
 * ══ جعبهٔ سطحِ تصویرسازی — درِ دومی که ۸٫۱۳ ندیدش (۸٫۱۵) ══
 *
 * ستونِ «تصویرسازی» از ۸٫۰۱ در رجیستری است و خواستهٔ صریحِ خودِ صاحبِ برنامه
 * بود. ۸٫۱۳ درِ «سبکِ تصویر» را ساخت و این یکی را جا گذاشت — پس پرسشِ «همهٔ
 * تنظیم‌های ویدئو روی تخته هست؟» باز هم جوابش «نه» بود، در همان نسخه‌ای که
 * برای همین عیب نوشته شده بود.
 *
 * **و سطح چیزی را وعده می‌دهد که امروز خاموش است**، پس همان‌جا گفته می‌شود:
 * «کم» و «زیاد» هر دو نقاشیِ ساخته‌شده می‌خواهند و `lvGenOn_()` خاموش است.
 * سطحی که بی‌صدا همان «کارتِ برداری» بدهد، همان برچسبِ بی‌ورودیِ ۷٫۷۹ است.
 */
function lvLevelCell_(x) {
  var cur = String((x && x.lvLevel) || '');
  var list = [];
  try { list = CFG.LV_LEVELS || ['خاموش', 'کم', 'زیاد']; } catch (e) {
    list = ['خاموش', 'کم', 'زیاد'];
  }
  var def = 'کم';
  try { def = String(CFG.LV_LEVEL_DEFAULT || 'کم'); } catch (eD) { def = 'کم'; }
  /* برچسب **نتیجه** را می‌گوید، نه اندازه را: «کم/زیاد» برای کسی که نمی‌داند
     لایهٔ ۳ چیست هیچ معنایی ندارد — خودِ صاحبِ برنامه جلوِ همین منو گفت
     «کلماتِ کلیشه‌ای و گنگی هستن». مقدارِ ذخیره‌شده عوض نشده (همان
     خاموش/کم/زیاد که `lvLevelOf_` می‌خوانَد)؛ فقط متنِ دیده‌شده. */
  var lab = function (k) {
    var w = '';
    try { w = lvLevelWhat_(k); } catch (eW) { w = ''; }
    return k + (w ? ' — ' + w : '');
  };
  /* ══ «خودکار» گزینهٔ صریحِ این جعبه هم شد (۸٫۱۸) ══
     «مگه قرار نشد خودِ سیستم … کم و زیاد رو حسب نیاز و ضرورت انتخاب کنه؟»
     تا امروز خانهٔ خالی مستقیم `LV_LEVEL_DEFAULT` می‌شد و هیچ تشخیصی در کار
     نبود. حالا خالی و «خودکار» هر دو یعنی «مدل تصمیم بگیرد» — و گزینه
     **نوشته** می‌شود، چون «نگفته» با «بسپار به خودش» یکی نیست (۸٫۱۳). */
  var isA = (!cur || lvStyleNorm_(cur) === lvStyleNorm_('خودکار'));
  var opts = ['<option value="خودکار"' + (isA ? ' selected' : '') +
              '>خودکار — مدل برای هر درس انتخاب کند</option>'];
  for (var i = 0; i < list.length; i++) {
    var k = String(list[i] || '');
    opts.push('<option value="' + bEsc_(k) + '"' + (!isA && k === cur ? ' selected' : '') +
              '>' + bEsc_(lab(k)) + '</option>');
  }
  /* حالِ لایهٔ ۳ در همان خانه، نه در یک نامهٔ دیگر: اگر خاموش باشد، «زیاد»
     و «کم» امروز هر دو یعنی کارتِ برداری و بس. */
  var gen = false;
  try { gen = lvGenOn_() === true; } catch (eG) { gen = false; }
  var eff = isA ? def : String(cur);
  var note = '';
  try { note = lvLevelWhat_(eff, gen); } catch (eN) { note = ''; }
  if (isA) note = 'مدل انتخاب می‌کند؛ اگر نگفت: ' + note;
  if (!gen && eff !== 'خاموش') note = '⚠️ ' + note;
  return '<td class="sty">' +
         '<select data-key="' + bEsc_(String(x.key)) + '" onchange="lvLevel(this)">' +
         opts.join('') + '</select>' +
         '<div class="sub">' + bEsc_(note) + '</div>' + lvTextBox_(x) + lvMotionBox_(x) + '</td>';
}

/**
 * «نوشته روی تصویر» (۸.۴۵) — جعبهٔ دوم **در همان خانهٔ سطح**، نه ستونِ تازهٔ جدول:
 * ستونِ تازه `colspan`ِ ردیفِ جزئیات را کهنه می‌کند (۸.۱۳). جدا از سبک و سطح،
 * چون او پرسید «حالتِ برداری اگر میاد نقضِ تنظیماتِ بورد حساب میشه؟» — جواب
 * «نه» است فقط اگر نوشته تنظیمِ خودش را داشته باشد و به آن دو دست نزند.
 */
function lvTextBox_(x) {
  var cur = String((x && x.lvText) || '');
  var list = [];
  try { list = CFG.LV_TEXT_LEVELS || ['خاموش', 'کم', 'زیاد']; } catch (e) { list = ['خاموش', 'کم', 'زیاد']; }
  var what = {
    'خودکار': 'روی بعضی از نقاشی‌ها، هرجا حرفی برای دیدن هست',
    'خاموش': 'هیچ نوشته‌ای روی نقاشی‌ها',
    'کم': 'روی چند نقاشی، فقط مهم‌ترین‌ها',
    'زیاد': 'روی بیشترِ نقاشی‌ها'
  };
  var isA = (!cur || cur === 'خودکار' || list.indexOf(cur) === -1);
  var opts = ['<option value="خودکار"' + (isA ? ' selected' : '') + '>نوشته: خودکار — ' + what['خودکار'] + '</option>'];
  for (var i = 0; i < list.length; i++) {
    var k = String(list[i] || '');
    opts.push('<option value="' + bEsc_(k) + '"' + (!isA && k === cur ? ' selected' : '') +
              '>نوشته: ' + bEsc_(k) + ' — ' + bEsc_(what[k] || '') + '</option>');
  }
  return '<div style="margin-top:6px"><select data-key="' + bEsc_(String(x.key)) +
         '" data-role="text" onchange="lvText(this)">' + opts.join('') + '</select>' +
         '<div class="sub">نوشتهٔ رویِ نقاشی‌ها — سبک و شمارِ تصویر همان است که بالا انتخاب شده.</div></div>';
}

/**
 * «جان‌بخشیِ تصویر» (۸.۵۴) — جعبهٔ سوم در همان خانهٔ سطح، به همان دلیلِ نوشته: ستونِ
 * تازهٔ جدول `colspan` را کهنه می‌کند (۸.۱۳). او پرسید «تنظیماتِ هر درس و تخته و
 * مجموعه‌ها قابلیت‌های لازم برای تغییر و ارتقا و کم کردن دارد؟» — برای کلیپِ آغاز و
 * حرکتِ کانون‌دار جوابِ راست «نه، سراسری است» بود.
 */
function lvMotionBox_(x) {
  var cur = String((x && x.lvMotion) || '');
  var list = [];
  try { list = CFG.LV_MOTION_LEVELS || ['کامل', 'بی‌کلیپ', 'آرام']; } catch (e) { list = ['کامل', 'بی‌کلیپ', 'آرام']; }
  var def = String(CFG.LV_MOTION_DEFAULT || 'کامل');
  var what = {
    'کامل': 'کلیپِ هشت‌ثانیه‌ایِ آغاز (~۰٫۶۴ دلار) + دوربینی که به همان چیزِ گفته‌شده نزدیک می‌شود',
    'بی‌کلیپ': 'بی کلیپِ آغاز؛ فقط دوربینِ کانون‌دار روی نقاشی‌ها',
    'آرام': 'بی کلیپ و بی کانون؛ فقط حرکتِ آرام و یکنواخت'
  };
  var isA = (!cur || cur === 'خودکار' || list.indexOf(cur) === -1);
  var opts = ['<option value="خودکار"' + (isA ? ' selected' : '') + '>جان‌بخشی: خودکار — همان «' +
              bEsc_(def) + '»</option>'];
  for (var i = 0; i < list.length; i++) {
    var k = String(list[i] || '');
    opts.push('<option value="' + bEsc_(k) + '"' + (!isA && k === cur ? ' selected' : '') +
              '>جان‌بخشی: ' + bEsc_(k) + ' — ' + bEsc_(what[k] || '') + '</option>');
  }
  return '<div style="margin-top:6px"><select data-key="' + bEsc_(String(x.key)) +
         '" data-role="motion" onchange="lvMotion(this)">' + opts.join('') + '</select>' +
         '<div class="sub">کلیپ و حرکتِ دوربین روی نقاشی‌ها — سبک، شمار و نوشته همان می‌مانند.</div></div>';
}

/**
 * ذخیرهٔ «جان‌بخشیِ تصویر» (۸.۵۴) — همان مرزهای «نوشته»: ناشناخته رد می‌شود و مجازها
 * گفته می‌شوند، و رسید از همان تعریفی می‌خوانَد که تولید می‌خوانَد (`lvMotionAt_`).
 */
function uiLvMotionSave(key, level) {
  try {
    var k = String(key || '').trim();
    var v = String(level == null ? '' : level).trim();
    if (!k) return { ok: false, message: 'کلیدِ مجموعه نیامد.' };
    var list = (CFG.LV_MOTION_LEVELS || ['کامل', 'بی‌کلیپ', 'آرام']).slice();
    if (v && v !== 'خودکار' && list.indexOf(v) === -1) {
      boardReceipt_(false, 'مقدارِ ناشناخته', ['مجازها: خودکار · ' + list.join(' · ')]);
      return { ok: false, message: '«' + v + '» را نمی‌شناسم. مجازها: خودکار · ' + list.join(' · ') };
    }
    if (!v) v = 'خودکار';
    var hub = getHub_();
    var reg = readSeriesReg_(hub);
    var row = reg.byKey[k];
    if (!row) return { ok: false, message: 'مجموعه پیدا نشد.' };
    reg.sheet.getRange(row.row, SC.LVMOTION).setValue(v);
    var nm = String(row.vals[SC.NAME - 1] || k);
    var eff = null;
    try { eff = lvMotionAt_(hub, { seriesKey: k }, null); } catch (eE) { eff = null; }
    var note = eff
      ? ('کلیپِ آغاز: ' + (eff.clip ? (CFG.LV_CLIP_ON === false ? 'خاموش (کلیدِ سراسری)' : 'روشن') : 'خاموش') +
         ' · دوربینِ کانون‌دار: ' + (eff.focus ? (CFG.LV_MOTION_ON === false ? 'خاموش (کلیدِ سراسری)' : 'روشن') : 'خاموش'))
      : 'ثبت شد.';
    boardReceipt_(true, 'جان‌بخشیِ تصویرِ «' + nm + '»: ' + v,
                  [note, 'سبک، سطح و نوشته دست نخورد. درس‌های بعدی با همین ساخته می‌شوند؛ ' +
                         'درسی که نقشهٔ صحنه‌اش از قبل ساخته شده عوض نمی‌شود.']);
    return { ok: true, message: 'جان‌بخشیِ تصویرِ «' + nm + '»: ' + v + ' — ' + note };
  } catch (e) {
    return { ok: false, message: 'ثبت نشد: ' + e.message };
  }
}

/**
 * ذخیرهٔ «نوشته روی تصویر» (۸.۴۵). مقدارِ ناشناخته **رد** می‌شود و نامِ مجازها
 * برمی‌گردد — خانه‌ای که حرفِ او را بی‌صدا عوض کند، او را به این باور می‌رساند که
 * چیزی را تنظیم کرده (۷.۴۱). و رسید **از همان تعریفی** می‌خوانَد که تولید
 * می‌خوانَد (`lvTextAt_`)، تا روزی منو چیزی نگوید که تولید نقضش کند.
 */
function uiLvTextSave(key, level) {
  try {
    var k = String(key || '').trim();
    var v = String(level == null ? '' : level).trim();
    if (!k) return { ok: false, message: 'کلیدِ مجموعه نیامد.' };
    var list = (CFG.LV_TEXT_LEVELS || ['خاموش', 'کم', 'زیاد']).slice();
    if (v && v !== 'خودکار' && list.indexOf(v) === -1) {
      boardReceipt_(false, 'مقدارِ ناشناخته', ['مجازها: خودکار · ' + list.join(' · ')]);
      return { ok: false, message: '«' + v + '» را نمی‌شناسم. مجازها: خودکار · ' + list.join(' · ') };
    }
    if (!v) v = 'خودکار';
    var hub = getHub_();
    var reg = readSeriesReg_(hub);
    var row = reg.byKey[k];
    if (!row) return { ok: false, message: 'مجموعه پیدا نشد.' };
    reg.sheet.getRange(row.row, SC.LVTEXT).setValue(v);
    var nm = String(row.vals[SC.NAME - 1] || k);
    var eff = null;
    try { eff = lvTextAt_(hub, { seriesKey: k }, null); } catch (eE) { eff = null; }
    var pct = eff ? Math.round(eff.share * 100) : 0;
    var note = eff
      ? (eff.share > 0 ? 'تا حدودِ ' + faDigitsOut_(String(pct)) + '٪ِ صحنه‌های هر درس نوشته می‌گیرند — فقط ' +
                        'جایی که حرفی برای دیدن هست و تصویر جای خالی دارد.'
                      : 'هیچ نوشته‌ای روی نقاشی‌ها نمی‌نشیند.')
      : 'ثبت شد.';
    boardReceipt_(true, 'نوشتهٔ رویِ تصویرِ «' + nm + '»: ' + v,
                  [note, 'سبک و سطحِ تصویر دست نخورد. درس‌های بعدی با همین ساخته می‌شوند؛ ' +
                         'درسی که نقشهٔ صحنه‌اش از قبل ساخته شده عوض نمی‌شود.']);
    return { ok: true, message: 'نوشتهٔ رویِ تصویرِ «' + nm + '»: ' + v + ' — ' + note };
  } catch (e) {
    return { ok: false, message: 'ثبت نشد: ' + e.message };
  }
}

/**
 * ذخیرهٔ سبکِ یک مجموعه. سبکِ ناشناخته **رد** می‌شود و نامِ سبک‌های مجاز
 * برگردانده می‌شود — نه اینکه بی‌صدا پیش‌فرض بنشیند: خانه‌ای که حرفِ کاربر را
 * بی‌صدا عوض کند، او را به این باور می‌رساند که چیزی را تنظیم کرده.
 */
function uiLvStyleSave(key, style, motif) {
  try {
    var k = String(key || '').trim();
    var v = String(style == null ? '' : style).trim();
    /* `undefined` یعنی «تخته این را نفرستاده» و خانه باید دست‌نخورده بمانَد؛
       رشتهٔ خالی یعنی «نقشی نمی‌خواهم» و باید پاکش کند. یکی‌گرفتنشان همان
       باگی است که ۷٫۵۹ نوشت. */
    var mv = (motif === undefined || motif === null) ? null : String(motif).trim();
    if (!k) return { ok: false, message: 'کلیدِ مجموعه نیامد.' };
    var names = [];
    try {
      for (var i = 0; i < LV_STYLES.length; i++) names.push(String(LV_STYLES[i].key));
    } catch (eL) {}
    var isAuto = !v || lvStyleNorm_(v) === lvStyleNorm_('خودکار');
    if (!isAuto && names.indexOf(v) === -1) {
      boardReceipt_(false, 'سبکِ ناشناخته', ['سبک‌های مجاز: ' + names.join(' · ')]);
      return { ok: false, message: 'سبکِ «' + v + '» را نمی‌شناسم. مجازها: ' +
                                   names.join(' · ') };
    }
    /* نقش از فهرستِ **نقش‌ها** سنجیده می‌شود، نه از فهرستِ سبک‌ها: از ۸٫۱۸ آن
       فهرست کوتاه‌تر است (هر `frame` یک بار) و پیامِ خطا باید همان چیزی را
       نام ببرد که در جعبه دیده می‌شود، وگرنه او دنبالِ گزینه‌ای می‌گردد که
       نیست. */
    var mnames = [];
    try {
      var ml = lvMotifs_() || [];
      for (var mN = 0; mN < ml.length; mN++) mnames.push(String(ml[mN].key));
    } catch (eMN) { mnames = names.slice(); }
    if (mv && mnames.indexOf(mv) === -1) {
      boardReceipt_(false, 'نقشِ ناشناخته', ['نقش‌های مجاز: ' + mnames.join(' · ')]);
      return { ok: false, message: 'نقشِ «' + mv + '» را نمی‌شناسم. مجازها: ' +
                                   mnames.join(' · ') };
    }
    /* نقش روی «خودکار» معنا ندارد: پایه هنوز معلوم نیست، پس ترکیبی هم
       نیست. رد می‌شود با اسم، نه اینکه بی‌صدا دور انداخته شود. */
    if (isAuto && mv) {
      boardReceipt_(false, 'نقش روی «خودکار» نمی‌نشیند',
        ['اول یک سبکِ پایه انتخاب کنید، بعد نقش را رویش بگذارید.']);
      return { ok: false, message: 'برای ترکیب، اول سبکِ پایه را انتخاب کنید.' };
    }
    if (isAuto) v = 'خودکار';
    else if (mv) v = v + ' + ' + mv;
    var hub = getHub_();
    var reg = readSeriesReg_(hub);
    var row = reg.byKey[k];
    if (!row) return { ok: false, message: 'مجموعه پیدا نشد.' };
    reg.sheet.getRange(row.row, SC.LVSTYLE).setValue(v);
    var nm = String(row.vals[SC.NAME - 1] || k);
    /* ══ و کارت‌های ساخته‌شده باید از نو ساخته شوند ══
       ۷.۹۹ بندِ ۲ همین را نوشت: تعویضِ سبک بی پاک‌کردنِ کارت‌ها یعنی کارتِ
       دوپاره — نیمی با سبکِ تازه، نیمی با تصویرِ سبکِ قبلی. `lvBuild_` خودش
       با دیدنِ تفاوتِ سبک از نو می‌سازد، پس اینجا فقط گفته می‌شود. */
    /* رسید می‌گوید ترکیب **یعنی چه**، نه فقط اینکه ثبت شد: «الف + ب» برای
       کسی که تازه انتخابش کرده هیچ نمی‌گوید تا وقتی نقشِ هر تکه گفته نشود. */
    var what = isAuto
      ? 'خودکار — مدل برای هر درس، از روی موضوعِ مجموعه و متنِ همان قسمت، ' +
        'انتخاب می‌کند؛ پس ثابت نمی‌مانَد'
      : (mv ? ('رنگ و فضا از «' + style + '» · نقش و قاب از «' + mv + '»')
            : ('سبک: ' + v));
    boardReceipt_(true, 'سبکِ تصویرِ «' + nm + '» ثبت شد',
      [what,
       'کارت‌ها و کاورِ قسمت‌های بعدی با همین سبک ساخته می‌شوند. برای قسمتی ' +
       'که از قبل ساخته شده، از منو «🖼 بازسازیِ تصویرهای یک قسمت» را بزنید.']);
    return { ok: true, message: isAuto
      ? ('سبکِ «' + nm + '» به انتخابِ خودکار برگشت.')
      : ('سبکِ «' + nm + '» شد «' + v + '».') };
  } catch (e) {
    boardReceipt_(false, 'ثبتِ سبک نشد', [e.message]);
    return { ok: false, message: 'ثبتِ سبک نشد: ' + e.message };
  }
}

/**
 * سطحِ تصویرسازیِ یک مجموعه را می‌نویسد (۸٫۱۵).
 *
 * سطحِ ناشناخته **با اسم رد می‌شود** و مجازها را می‌گوید، قرینهٔ `uiLvStyleSave`:
 * خانه‌ای که بی‌صدا نادیده گرفته شود یعنی او چیزی انتخاب کرده که هرگز اثر
 * نمی‌کند و هیچ‌وقت نمی‌فهمد (۷٫۴۱).
 *
 * و رسید **وعدهٔ همین سطح را با واقعیتِ امروز می‌سنجد**: «کم» و «زیاد» هر دو
 * نقاشیِ ساخته‌شده می‌خواهند، و اگر لایهٔ ۳ خاموش باشد همان کارتِ برداری
 * درمی‌آید. گفتنش یک جمله است؛ نگفتنش همان «سطحی که عوض شد و ویدئو عوض
 * نشد» است.
 */
function uiLvLevelSave(key, level) {
  try {
    var k = String(key || '').trim();
    var v = String(level == null ? '' : level).trim();
    if (!k) return { ok: false, message: 'کلیدِ مجموعه نیامد.' };
    var list = [];
    try { list = CFG.LV_LEVELS || ['خاموش', 'کم', 'زیاد']; } catch (eL) {
      list = ['خاموش', 'کم', 'زیاد'];
    }
    var auto = (!v || lvStyleNorm_(v) === lvStyleNorm_('خودکار'));
    if (!auto && list.indexOf(v) === -1) {
      boardReceipt_(false, 'سطحِ ناشناخته',
        ['سطح‌های مجاز: خودکار · ' + list.join(' · ')]);
      return { ok: false, message: 'سطحِ «' + v + '» را نمی‌شناسم. مجازها: خودکار · ' +
                                   list.join(' · ') };
    }
    if (auto) v = 'خودکار';
    var hub = getHub_();
    var reg = readSeriesReg_(hub);
    var row = reg.byKey[k];
    if (!row) return { ok: false, message: 'مجموعه پیدا نشد.' };
    reg.sheet.getRange(row.row, SC.LVLEVEL).setValue(v);
    var nm = String(row.vals[SC.NAME - 1] || k);
    var def = 'کم';
    try { def = String(CFG.LV_LEVEL_DEFAULT || 'کم'); } catch (eD2) { def = 'کم'; }
    var eff = auto ? def : v;
    var gen = false;
    try { gen = lvGenOn_() === true; } catch (eG) { gen = false; }
    /* رسید و جعبه از **یک** تعریف می‌خوانند؛ دو متن برای یک معنا یعنی روزی
       منو چیزی بگوید که رسید نقضش می‌کند. */
    var notes = [(auto
      ? ('خودکار — مدل برای هر درسِ این مجموعه تصمیم می‌گیرد؛ اگر نگفت «' +
         def + '»: ' + lvLevelWhat_(eff, gen))
      : ('سطح: ' + v + ' — ' + lvLevelWhat_(eff, gen)))];
    if (eff !== 'خاموش' && !gen) {
      notes.push('⚠️ نقاشیِ ساخته‌شده الان **خاموش** است، پس امروز فقط کارتِ ' +
                 'متنی درمی‌آید. از منوی «موتور محتوا» گزینهٔ ' +
                 '«🎨 تصویرِ ساخته‌شده: روشن/خاموش» روشنش می‌کند؛ سقفِ ماهانه ' +
                 faDigitsOut_(String(Number(CFG.LV_GEN_USD_MONTH) || 0)) + ' دلار است.');
    }
    notes.push('قسمت‌های بعدی با همین سطح ساخته می‌شوند. برای قسمتی که از ' +
               'قبل ساخته شده، از منو «🖼 بازسازیِ تصویرهای یک قسمت» را بزنید.');
    boardReceipt_(true, 'سطحِ تصویرسازیِ «' + nm + '» ثبت شد', notes);
    return { ok: true, message: 'سطحِ «' + nm + '» شد «' + eff + '».' };
  } catch (e) {
    boardReceipt_(false, 'ثبتِ سطح نشد', [e.message]);
    return { ok: false, message: 'ثبتِ سطح نشد: ' + e.message };
  }
}

/**
 * ثبتِ «مرورِ هر چند درس» از تخته (۸.۳۶). «حتماً تغییرات اعمال بشه»: رسید
 * پس از نوشتن از همان حسابِ شبانه روی رجیستریِ تازه‌خوانده می‌گوید بعدی کِی
 * است. ناخوانا با نام رد می‌شود و خانهٔ قبلی دست نمی‌خورد.
 */
function uiRecapEverySave(key, every) {
  try {
    var k = String(key || '').trim();
    var raw = String(every == null ? '' : every).trim();
    if (!k) return { ok: false, message: 'کلیدِ مجموعه نیامد.' };
    var v;
    if (!raw || raw === 'پیش‌فرض') v = '';
    else if (raw === 'خاموش') v = 'خاموش';
    else {
      var c0 = [];
      c0[SC.RECAP_EVERY - 1] = raw;
      var e0 = recapEveryOf_(c0);
      if (e0.bad) {
        boardReceipt_(false, 'فاصلهٔ مرورِ ناخوانا', ['«' + raw + '» عدد نیست. ' +
          'مجازها: پیش‌فرض · یک عدد میانِ ۱ و ۵۰۰ · خاموش']);
        return { ok: false, message: '«' + raw + '» را نمی‌شناسم؛ یک عدد بدهید یا «خاموش».' };
      }
      v = e0.n;
    }
    var hub = getHub_();
    var reg = readSeriesReg_(hub);
    var row = reg.byKey[k];
    if (!row) return { ok: false, message: 'مجموعه پیدا نشد.' };
    reg.sheet.getRange(row.row, SC.RECAP_EVERY).setValue(v);
    var nm = String(row.vals[SC.NAME - 1] || k);
    var m = null;
    try { m = recapBoardMap_(hub, readSeriesReg_(hub))[k] || null; } catch (eM) { m = null; }
    var def = Math.max(1, Math.round(Number(CFG.RECAP_EVERY) || 15));
    var lines = [];
    if (v === 'خاموش') {
      lines.push('مرورِ خودکار برای «' + nm + '» خاموش شد. با تیک و دکمهٔ «همین حالا بساز» ' +
                 'هنوز می‌شود ساخت.');
    } else {
      lines.push('از این پس هر ' + faNum_(v === '' ? def : v) + ' درس یک مرور' +
                 (v === '' ? ' (پیش‌فرض؛ با عوض‌شدنِ پیش‌فرض این هم عوض می‌شود)' : '') + '.');
      if (m && m.made) lines.push(recapIdleText_(m) + '.');
      else lines.push('هنوز درسی ساخته نشده؛ شمارش از درسِ یک شروع می‌شود.');
    }
    boardReceipt_(true, 'فاصلهٔ مرورِ «' + nm + '» ثبت شد', lines);
    return { ok: true, message: lines.join(' ') };
  } catch (e) {
    boardReceipt_(false, 'ثبتِ فاصلهٔ مرور نشد', [e.message]);
    return { ok: false, message: 'ثبت نشد: ' + e.message };
  }
}

/** سنجاقِ یک مجموعه: درس‌نامهٔ بعدی از همین مجموعه ساخته شود، نه از ترتیبِ خودکار. */
function uiPinSeries(key, act) {
  var hub = getHub_();
  var reg = readSeriesReg_(hub);
  var rec = Object.prototype.hasOwnProperty.call(reg.byKey, String(key))
              ? reg.byKey[String(key)] : null;
  if (!rec) return { ok: false, message: 'مجموعه پیدا نشد. پنجره را ببندید و «اسکن مجموعه‌های آموزشی» را بزنید.' };
  var nm = String(rec.vals[SC.NAME - 1] || key);
  var pin = seriesPin_();
  var isPinned = !!(pin && pin.kind === 'series' && pin.value === String(key));
  var a = String(act || '');
  if (a !== 'pin' && a !== 'unpin') a = isPinned ? 'unpin' : 'pin';   // سازگاری با پنجرهٔ کهنه

  if (a === 'unpin') {
    if (!isPinned) {
      // دکمهٔ کهنه: این مجموعه دیگر انتخابِ دستی نیست. چیزی را برنمی‌داریم.
      return { ok: true, message: 'این مجموعه از قبل انتخابِ دستی نبود؛ چیزی تغییر نکرد.' };
    }
    clearSeriesPin_();
    logLine_('انتخاب دستی برداشته شد (مجموعهٔ «' + nm + '»).');
    return { ok: true, message: 'انتخاب دستی برداشته شد. موتور به ترتیبِ خودکار برمی‌گردد.' };
  }

  // ردیفِ «نادیده گرفته شد» هیچ‌وقت نوبت نمی‌گیرد؛ پس انتخابش را نمی‌پذیریم
  if (String(rec.vals[SC.STATUS - 1] || '') === SST.SKIPPED) {
    return { ok: false, message: 'مجموعهٔ «' + nm + '» در فهرست «نادیده گرفته شد» است ' +
      '(ردیفش دیگر در شیت‌های منبع پیدا نمی‌شود). انتخاب دستی ثبت نشد. ' +
      'اگر فایل‌هایش برگشته‌اند، «اسکن مجموعه‌های آموزشی» را بزنید تا دوباره زنده شود.' };
  }

  // ── نگهبان: مجموعه‌ای که قطعهٔ ساخته‌نشده ندارد، انتخابِ دستی نمی‌شود ──
  // وگرنه سنجاق ثبت می‌شد، هیچ قسمتی ساخته نمی‌شد و همان مجموعه بی‌جهت
  // «تمام‌شده» علامت می‌خورد.
  if (!seriesHasWork_(hub, String(key))) {
    return { ok: false, message: 'مجموعهٔ «' + nm + '» قطعهٔ ساخته‌نشده‌ای ندارد؛ ' +
      'کارش تمام شده است. انتخاب دستی ثبت نشد و موتور به کارِ فعلی‌اش ادامه می‌دهد. ' +
      'اگر قسمتِ تازه‌ای به این مجموعه اضافه کرده‌اید، اول «اسکن مجموعه‌های آموزشی» را بزنید.' };
  }

  setSeriesPin_('series', String(key));
  logLine_('انتخاب دستی: از این پس روی مجموعهٔ «' + nm + '» کار می‌شود.');
  return { ok: true, message: 'انتخاب شد: «' + nm + '». ' +
    'قسمتِ بعدی — چه خودکار و چه با دکمهٔ دستی — از همین مجموعه ساخته می‌شود و به ترتیب ' +
    'جلو می‌رود. همین که تمام شد، موتور خودش به مجموعهٔ قبلی برمی‌گردد.' };
}

/** انتخاب دستیِ یک دسته. `act`: 'pin' یا 'unpin'. */
function uiPinCategory(cat, act) {
  var hub = getHub_();
  var c = String(cat === null || cat === undefined ? '' : cat).trim();
  var pin = seriesPin_();
  var isPinned = !!(pin && pin.kind === 'cat' && String(pin.value).trim() === c);
  var a = String(act || '');
  if (a !== 'pin' && a !== 'unpin') a = isPinned ? 'unpin' : 'pin';

  if (a === 'unpin') {
    if (!isPinned) return { ok: true, message: 'این دسته از قبل انتخابِ دستی نبود؛ چیزی تغییر نکرد.' };
    clearSeriesPin_();
    logLine_('انتخاب دستی برداشته شد (دستهٔ «' + c + '»).');
    return { ok: true, message: 'انتخاب دستی برداشته شد.' };
  }

  // نگهبان: دسته‌ای که هیچ مجموعهٔ ناتمامی ندارد، انتخابِ دستی نمی‌شود
  var reg = readSeriesReg_(hub);
  var parts = readSeriesParts_(hub);
  var found = false, live = 0, skipped = 0;
  for (var i = 0; i < reg.rows.length; i++) {
    var r = reg.rows[i];
    if (seriesCatOf_(r.vals) !== c) continue;
    found = true;
    if (String(r.vals[SC.STATUS - 1] || '') === SST.SKIPPED) { skipped++; continue; }
    // موردی که داوری «آموزشی نیست» تشخیص داده، با سنجاقِ دسته هم ساخته نمی‌شود؛
    // پس نباید در شمارشِ «مجموعهٔ ناتمام» بیاید و وعدهٔ الکی بدهد.
    if (!seriesEligible_(r.vals, r.key, null)) continue;
    if (seriesHasWork_(hub, r.key, parts)) live++;
  }
  if (!found) return { ok: false, message: 'دستهٔ «' + c + '» در فهرست نیست. ' +
    'پنجره را ببندید و دوباره باز کنید.' };
  if (!live) return { ok: false, message: (skipped && live === 0 && skipped >= 1 ?
      'مجموعه‌های دستهٔ «' + c + '» یا تمام شده‌اند یا «نادیده گرفته شد» علامت خورده‌اند' :
      'همهٔ مجموعه‌های دستهٔ «' + c + '» تمام شده‌اند') +
    '؛ قطعهٔ ساخته‌نشده‌ای برای تولید نمانده. انتخاب دستی ثبت نشد و موتور به کارِ فعلی‌اش ادامه می‌دهد.' };

  setSeriesPin_('cat', c);
  logLine_('انتخاب دستی: از این پس روی دستهٔ «' + c + '» کار می‌شود.');
  return { ok: true, message: 'دستهٔ «' + c + '» انتخاب شد (' + faNum_(live) + ' مجموعهٔ ناتمام). ' +
    'موتور مقدماتی‌ترین مجموعهٔ همین دسته را برمی‌دارد و به ترتیب جلو می‌رود.' };
}

/** نظرِ دستیِ شما: «این آموزشی است» یا «آموزشی نیست». */
function uiSetCourse(key, act) {
  var hub = getHub_();
  var a = String(act || 'course');
  var dec = (a === 'notcourse') ? SMAN.NO : (a === 'auto' ? '' : SMAN.YES);
  var r = setSeriesManual_(hub, key, dec);
  if (!r.ok) return r;
  if (dec === SMAN.YES) {
    return { ok: true, message: 'ثبت شد: «' + r.name + '» از این پس آموزشی حساب می‌شود و ' +
      'ذیل دستهٔ خودش در نوبتِ درس‌نامه می‌آید. داوریِ خودکار دیگر رویش دست نمی‌گذارد.' };
  }
  if (dec === SMAN.NO) {
    return { ok: true, message: 'ثبت شد: «' + r.name + '» از فهرستِ درس‌نامه کنار رفت. ' +
      'در برنامهٔ «' + CFG.SHOW_NAME + '» عیناً استفاده می‌شود.' };
  }
  return { ok: true, message: '«' + r.name + '» به داوریِ خودکار برگشت.' };
}

/**
 * ثبتِ شماره و دسته و زیر‌دستهٔ دستیِ یک مجموعه — و اصلاحِ گذشته.
 *
 * سه قاعدهٔ خواسته‌شده:
 *   ۱) این تنظیم بر همهٔ سازوکارهای خودکار مقدم است و آن ردیف را برای داوری
 *      و مرتب‌سازیِ خودکار «قفل» می‌کند (seriesManualLock_).
 *   ۲) قسمت‌های قبلاً ساخته‌شدهٔ همان مجموعه هم به‌روز می‌شوند: نامِ
 *      شماره‌دارِ پوشهٔ مجموعه در درایو، و پروندهٔ وضعیتِ هر قسمت.
 *   ۳) هیچ چیزی در شیت‌های منبع دست نمی‌خورد — همهٔ این‌ها در CONTENT-HUB و
 *      پوشهٔ OUTPUT است.
 */
function uiSetManual(key, numStr, cat, sub) {
  var hub = getHub_();
  var reg = readSeriesReg_(hub);
  var rec = Object.prototype.hasOwnProperty.call(reg.byKey, String(key))
              ? reg.byKey[String(key)] : null;
  if (!rec) return { ok: false, message: 'مجموعه پیدا نشد.' };

  var raw = faDigits_(String(numStr === null || numStr === undefined ? '' : numStr)).trim();
  var num = '';
  if (raw) {
    var n = Number(raw);
    if (!isFinite(n) || n < 1 || n !== Math.floor(n) || n > 9999) {
      return { ok: false, message: 'شماره باید یک عددِ صحیحِ از ۱ به بالا باشد (یا خالی).' };
    }
    num = String(n);
  }
  var c = String(cat === null || cat === undefined ? '' : cat).trim().slice(0, 60);
  var su = String(sub === null || sub === undefined ? '' : sub).trim().slice(0, 60);
  if (su && !c && !String(rec.vals[SC.CAT - 1] || '').trim()) {
    return { ok: false, message: 'زیر‌دسته بدونِ دسته معنا ندارد؛ اول دسته را بدهید.' };
  }

  rec.vals[SC.MORDER - 1] = num;
  rec.vals[SC.MCAT - 1] = c;
  rec.vals[SC.MSUB - 1] = su;
  rec.vals[SC.UPDATED - 1] = nowStr_();
  var lockOn = !!(num || c);
  var revived = false;
  // ردیفی که صافیِ ساختاری «نادیده» کرده بود، با قفلِ دستی زنده می‌شود؛
  // وگرنه پیامِ «ساخته می‌شود» دروغ بود — انتخاب‌کننده ردیفِ نادیده را
  // پیش از هر شرطی کنار می‌گذارد.
  if (lockOn && String(rec.vals[SC.STATUS - 1] || '') === SST.SKIPPED) {
    rec.vals[SC.STATUS - 1] = SST.NEW;
    rec.vals[SC.NOTE - 1] = 'با تنظیمِ دستی به فهرست برگشت (' + nowStr_() + ')';
    revived = true;
  }
  try { reg.sheet.getRange(rec.row, 1, 1, SERIES_HEADERS.length).setValues([rec.vals]); }
  catch (e) { return { ok: false, message: 'نوشتن ناموفق: ' + e.message }; }

  var nm = String(rec.vals[SC.NAME - 1] || key);
  var fixed = [];
  try { fixed = applyManualSeriesPast_(reg, rec); }
  catch (eP) { fixed = ['اصلاحِ گذشته ناقص ماند: ' + eP.message]; }

  /* رسیدِ ماندگار: پیامِ بازگشتی ۷۰۰ میلی‌ثانیه بعد با بازخوانیِ صفحه پاک
     می‌شود، و صاحبِ برنامه دو بار این کار را کرد و مطمئن نشد انجام شده. */
  boardReceipt_(true, 'تنظیمِ دستیِ «' + nm + '» ثبت شد',
    [(num ? 'شمارهٔ ' + num : 'بی‌شماره') +
     (c ? ' · دستهٔ «' + c + '»' : ' · بی‌دسته') + (su ? ' / «' + su + '»' : '')]
    .concat(fixed.length ? fixed : ['در درایو چیزی برای تغییر نبود (پوشهٔ این ' +
                                    'مجموعه هنوز ساخته نشده یا از پیش سرِ جایش بود).']));
  logLine_('تنظیمِ دستیِ مجموعهٔ «' + nm + '»: ' +
           (num ? 'شماره ' + num : 'بی‌شماره') +
           (c ? '، دسته «' + c + '»' : '') + (su ? '، زیر‌دسته «' + su + '»' : '') +
           (revived ? '، و از «نادیده» به فهرست برگشت' : '') +
           (fixed.length ? ' — ' + fixed.join('؛ ') : '') + '.');
  // پیام واردِ innerHTML پنجره می‌شود؛ هر چه از کاربر یا درایو آمده esc می‌شود
  return { ok: true, message: 'ثبت شد: «' + bEsc_(nm) + '»' +
           (num ? ' — شمارهٔ ' + num + ' (در نوبت‌دهی پیش از همهٔ ترتیب‌های خودکار می‌نشیند؛ ' +
                  'فقط مجموعه‌ای که همین حالا نیمه‌کاره در حال تولید است، اول تمام می‌شود)' : '') +
           (c ? ' — دستهٔ «' + bEsc_(c) + '»' + (su ? ' / «' + bEsc_(su) + '»' : '') : '') +
           (revived ? ' — و از «نادیده گرفته شد» به فهرست برگشت' : '') +
           (lockOn ? '. این مجموعه از این پس برای داوری و مرتب‌سازیِ خودکار قفل است.'
                   : '. تنظیمِ دستی برداشته شد.') +
           (fixed.length ? '<br>' + fixed.map(bEsc_).join('<br>') : '') };
}

/** برداشتنِ تنظیمِ دستیِ یک مجموعه — برگشت به داوری و نامِ خودکار. */
function uiClearManual(key) {
  return uiSetManual(key, '', '', '');
}

/**
 * اصلاحِ ردپای گذشتهٔ یک مجموعه پس از تنظیمِ دستی. برمی‌گرداند فهرستِ
 * خواناییِ کارهایی که واقعاً انجام شد.
 *
 * چه چیزهایی شماره/دسته را حمل می‌کنند و باید عوض شوند:
 *   • نامِ پوشهٔ مجموعه در درایو: «NN — نام» — شماره‌اش از ترتیبِ برنامه
 *     می‌آمد؛ حالا از شمارهٔ دستی.
 *   • پروندهٔ «_special.json» هر قسمتِ ساخته‌شده: فیلد seriesCat.
 * نامِ فایل‌های صوتی و اسناد، شماره و دسته ندارند (فقط نامِ مجموعه و شمارهٔ
 * قسمت را دارند که هیچ‌کدام عوض نشده)، پس سالم‌اند و دست نمی‌خورند.
 */
function applyManualSeriesPast_(reg, rec) {
  var out = [];
  var folderId = String(rec.vals[SC.FOLDER - 1] || '');
  if (!folderId) return out;
  var folder = null;
  try { folder = DriveApp.getFolderById(folderId); }
  catch (e) { return out; }

  var cat = seriesCatOf_(rec.vals);

  // ── جای پوشه: زیرِ دستهٔ خودش ──
  // این همان خواستهٔ صریح است که دسته هم مثلِ شماره در درایو اثر بگذارد و
  // برای قسمت‌های قبلی هم عقب‌گرد بخورد.
  try {
    var target = seriesCatFolder_(cat);
    var already = false;
    try {
      var ps = folder.getParents();
      while (ps.hasNext()) { if (ps.next().getId() === target.getId()) { already = true; break; } }
    } catch (ePP) { already = true; }   // نتوانستیم والد را بخوانیم؟ جابه‌جا نکن
    if (!already) {
      folder.moveTo(target);
      out.push('پوشهٔ مجموعه زیرِ دستهٔ «' +
               (cat && cat !== MISC_TITLE ? cat : 'بی‌دسته') + '» منتقل شد');
    }
  } catch (eMv) { out.push('انتقالِ پوشه به دسته نشد: ' + eMv.message); }

  // ── نامِ شماره‌دارِ پوشه ──
  try {
    var mo = seriesMOrder_(rec.vals);
    var order = isFinite(mo) ? mo : (Number(rec.vals[SC.ORDER - 1]) || 0);
    if (order > 0) {
      var want = seriesFolderNo_(order) + ' — ' +
                 String(rec.vals[SC.NAME - 1] || rec.key).slice(0, 70);
      if (folder.getName() !== want) {
        var was = folder.getName();
        folder.setName(want);
        out.push('نامِ پوشه از «' + was + '» به «' + want + '» شد');
      }
    }
  } catch (eN) { out.push('تغییرنامِ پوشه نشد: ' + eN.message); }

  // ── پروندهٔ وضعیتِ قسمت‌های قبلی ──
  try {
    var subs = folder.getFolders(), patched = 0;
    var guard = 0;
    while (subs.hasNext() && guard++ < 400) {
      var epF = subs.next();
      var itJ = epF.getFilesByName('_special.json');
      if (!itJ.hasNext()) continue;
      var fJ = itJ.next();
      try {
        var meta = JSON.parse(fJ.getBlob().getDataAsString());
        if (String(meta.seriesKey || '') && String(meta.seriesKey) !== String(rec.key)) continue;
        if (String(meta.seriesCat || '') === cat) continue;
        meta.seriesCat = cat;
        fJ.setContent(JSON.stringify(meta));
        patched++;
      } catch (eOne) {}
    }
    if (patched) out.push('دستهٔ ' + patched + ' قسمتِ قبلی در پروندهٔ وضعیتشان به‌روز شد');
  } catch (eJ) {}

  /* ══ جزوه هم دسته دارد، و تا امروز کهنه می‌ماند (۶٫۵۱) ══
   * `_HANDOUT.json` دستهٔ مجموعه را نگه می‌دارد و صفحهٔ اولِ جزوه چاپش می‌کند
   * (`handoutHtml_`). `handoutUpdate_` آن را با `||` می‌گذارد، یعنی فقط یک
   * بار و برای همیشه. پس کتابِ یک مجموعه پس از تغییرِ دسته، تا ابد دستهٔ
   * قبلی را روی جلدش داشت. خواستهٔ صریح این بود که تغییر «تا جزئی‌ترین
   * ارکانش» اثر بگذارد. */
  try {
    var itH = folder.getFilesByName('_HANDOUT.json');
    if (itH.hasNext()) {
      var fH = itH.next();
      var bk = JSON.parse(fH.getBlob().getDataAsString());
      if (bk && String(bk.cat || '') !== cat) {
        bk.cat = cat;
        fH.setContent(JSON.stringify(bk));
        /* و همان لحظه HTML هم از نو — وصلهٔ ۶٫۵۱ فقط JSON را عوض می‌کرد و
           جلدی که آدم باز می‌کند تا رندرِ بعدی (که برای مجموعهٔ تمام‌شده
           می‌توانست هرگز نیاید) دستهٔ قبلی را نشان می‌داد. بخشِ ۲۶
           پایین‌تر است، پس داخلِ try — بارگذارِ جزئی نباید تخته را بشکند. */
        var did = 'دستهٔ جزوهٔ این مجموعه هم به‌روز شد';
        try { handoutRender_(folder, bk); did += ' و جلدش از نو ساخته شد'; }
        catch (eRr) { did += '؛ ولی بازسازیِ جلد نشد: ' + eRr.message; }
        out.push(did);
      }
    }
  } catch (eH2) {
    /* شکستِ بی‌صدا همین‌جا دو روز جلدِ کهنه ساخت — رسیدِ دکمه باید بگوید. */
    out.push('به‌روزرسانیِ جزوه نشد: ' + eH2.message);
  }
  return out;
}

/** داوریِ محتوایی از داخلِ پنجره. */
function uiJudgeNow() {
  var r;
  try { r = judgeSeries(false, new Date().getTime() + 180 * 1000); }
  catch (e) { return { ok: false, message: 'داوری ناموفق: ' + e.message }; }
  var msg = 'داوری شد: ' + (r.judged || 0) + ' مجموعه' +
            (r.left ? ' · ' + r.left + ' مجموعه ماند (دوباره بزنید)' : ' — چیزی نمانده') + '.';
  return { ok: true, message: msg };
}

/** برداشتنِ سنجاق — موتور به ترتیبِ خودکارِ مجموعه‌ها برمی‌گردد. */
function uiClearPin() {
  clearSeriesPin_();
  logLine_('انتخاب دستی برداشته شد.');
  return { ok: true, message: 'انتخاب دستی برداشته شد. موتور به ترتیبِ خودکار برمی‌گردد.' };
}

/* ══ کنترل‌های تخته و جایی که بک‌اند می‌خوانَدشان (۱۱.۵) ══
   «تنظیماتِ ظاهریِ شیت با رفتارِ واقعیِ بک‌اند مغایرت نداشته باشد.» هر تابعی که پنجره صدا می‌زند این‌جا یک ردیف دارد:
   `store` = جایی که می‌نشیند (ستونِ رجیستری، کلیدِ Properties یا نامِ تب)، `writer` = تابعی که می‌نویسد، `reader` = تابعی
   که **تولید** با آن می‌خوانَد. `run_owner110_test` §۱۲ برای هر ردیف می‌سنجد که نویسنده و خواننده هر دو همان `store` را
   لمس می‌کنند و خواننده از بیرونِ تخته صدا زده می‌شود — و هر `google.script.run`ِ تازه‌ای که این‌جا ردیف نداشته باشد، می‌افتد.
   `kind:'action'` یعنی دکمه‌ای که کاری را همان لحظه انجام می‌دهد و تنظیمی نمی‌گذارد. */
var BOARD_CONTROLS_ = [
  { ui: 'uiCalSave', kind: 'setting', writer: 'calBoardSave_', store: 'calTab_', reader: 'calGate_' },
  { ui: 'uiCatLockSave', kind: 'setting', writer: 'catLockSave_', store: 'PK.CAT_LOCK_UI', reader: 'catLockUi_' },
  { ui: 'uiDestSave', kind: 'setting', writer: 'destBoardSave_', store: 'destTab_', reader: 'destRead_' },
  { ui: 'uiParSave', kind: 'setting', writer: 'seriesParSave_', store: 'SC.PAR', reader: 'seriesParOn_' },
  { ui: 'uiPinSeries', kind: 'setting', writer: 'setSeriesPin_', store: 'PK.SP_PIN', reader: 'seriesPin_' },
  { ui: 'uiPinCategory', kind: 'setting', writer: 'setSeriesPin_', store: 'PK.SP_PIN', reader: 'seriesPin_' },
  { ui: 'uiClearPin', kind: 'setting', writer: 'clearSeriesPin_', store: 'PK.SP_PIN', reader: 'seriesPin_' },
  { ui: 'uiSetManual', kind: 'setting', writer: 'uiSetManual', store: 'SC.MORDER', reader: 'seriesMOrder_' },
  { ui: 'uiClearManual', kind: 'setting', writer: 'uiSetManual', store: 'SC.MCAT', reader: 'seriesCatOf_' },
  { ui: 'uiSetCourse', kind: 'setting', writer: 'setSeriesManual_', store: 'SC.MANUAL', reader: 'seriesEligible_' },
  { ui: 'uiBridgeSave', kind: 'setting', writer: 'bridgeSave_', store: 'SC.XREF', reader: 'bridgeKeys_' },
  { ui: 'uiLvStyleSave', kind: 'setting', writer: 'uiLvStyleSave', store: 'SC.LVSTYLE', reader: 'lvStyleOf_' },
  { ui: 'uiLvLevelSave', kind: 'setting', writer: 'uiLvLevelSave', store: 'SC.LVLEVEL', reader: 'lvLevelOf_' },
  { ui: 'uiLvTextSave', kind: 'setting', writer: 'uiLvTextSave', store: 'SC.LVTEXT', reader: 'lvTextAt_' },
  { ui: 'uiLvMotionSave', kind: 'setting', writer: 'uiLvMotionSave', store: 'SC.LVMOTION', reader: 'lvMotionAt_' },
  { ui: 'uiRecapEverySave', kind: 'setting', writer: 'uiRecapEverySave', store: 'SC.RECAP_EVERY', reader: 'recapEveryOf_' },
  { ui: 'uiRecapQueue', kind: 'action', runs: 'recapQueueSet_' },
  { ui: 'uiHandoutSeries', kind: 'action', runs: 'handoutOneSeries_' },
  { ui: 'uiHandoutAll', kind: 'action', runs: 'handoutBackfill_' },
  { ui: 'uiJudgeNow', kind: 'action', runs: 'judgeSeries' },
  { ui: 'uiBoardHtml', kind: 'action', runs: 'seriesBoardHtml_' },
  { ui: 'uiCatReview', kind: 'action', runs: 'seriesCatReview_' }
];

/** مقصدها روی تخته — همان تب که `destGate_` می‌خوانَد. */
function uiDestSave(list) {
  try {
    var r = destBoardSave_(list || []);
    boardReceipt_(true, 'مقصدها ذخیره شد', r.done.concat(r.note ? [r.note] : []).concat(['از همین اجرا به بعد اعمال می‌شود؛ «آخرین وضعیت» را خودِ موتور می‌نویسد.']));
    return { ok: true, message: 'مقصدها ذخیره شد — ' + r.done.join(' · ') + (r.note ? ' (' + r.note + ')' : '') };
  } catch (e) { return { ok: false, message: 'ذخیرهٔ مقصدها انجام نشد: ' + e.message }; }
}

/** تیکِ «فعال (تولیدِ موازی)» یک مجموعه. */
function uiParSave(key, on) {
  try {
    var r = seriesParSave_(getHub_(), key, !!on);
    if (!r.ok) return r;
    var msg = '«' + r.name + '»: ' + (r.on ? 'وارد گردشِ تولیدِ موازی شد' : 'از گردشِ موازی بیرون آمد') +
              (r.ticked.length ? ' — تیک‌خورده‌ها: ' + r.ticked.join('، ') : ' — هیچ مجموعه‌ای تیک ندارد؛ رفتار همان پیشین (یک مجموعه تا پایان)') + '.';
    boardReceipt_(true, msg, ['از قسمتِ بعدیِ درس‌نامه اعمال می‌شود. هر روزِ تولید یک قسمت؛ نوبت با آنکه دیرتر از همه قسمت گرفته.']);
    return { ok: true, message: msg };
  } catch (e) { return { ok: false, message: 'ثبت نشد: ' + e.message }; }
}

/** خانهٔ «فعال (موازی)» در هر ردیفِ مجموعه. */
function parCell_(x) {
  var dis = (x.status === SST.SKIPPED) || (!x.hasWork && !x.par);
  return '<td style="text-align:center"><input type="checkbox" class="parTick" data-key="' + bEsc_(x.key) + '"' +
         (x.par ? ' checked' : '') + (dis ? ' disabled title="کاری برای ساختن ندارد"' : '') +
         ' title="تولیدِ موازی: تیک = هر روز نوبتی کنارِ مجموعهٔ جاری. هیچ تیکی = یک مجموعه تا پایان (همان پیشین)."' +
         ' onchange="parTick(this)">' + (x.par ? '<div class="sub">⇄ در گردش</div>' : '') + '</td>';
}

/**
 * ══ آمادگیِ موازی (۱۲.۶) ══ «از تنظیمِ «فعال (تولیدِ موازی)» نفهمید». هر شرط همان است که کد می‌سنجد: دستهٔ دستی و جزوهٔ روشن
 * (`seriesParSave_`، پیش از ثبتِ تیک)، و کنارنگذاشته/اجازهٔ ورود/کارِ مانده (`seriesParPick_`، سرِ هر انتخاب). شمارهٔ دستی برای
 * موازی لازم نیست (فقط برای ورودِ مجموعهٔ تازه به صفِ اصلی). ⇒ [شرطِ ناقص]
 */
function seriesParMissing_(x) {
  var m = [];
  if (x.status === SST.SKIPPED) m.push('نادیده گرفته شده');
  else if (x.status === SST.DONE || !x.hasWork) m.push('قطعهٔ ساخته‌نشده‌ای نمانده');
  if (CFG.SERIES_AUTO_CAT_TRUST === false && !x.mcat) m.push('دستهٔ دستی ندارد');
  if (CFG.HANDOUT_ENABLED === false || CFG.HANDOUT_VIZ_ENABLED === false) m.push('جزوه در تنظیماتِ کد خاموش است');
  if (x.eligible === false) m.push('داوری «آموزشی نیست» گفته — «آموزشی است» را بزنید یا شماره/دستهٔ دستی بگذارید');
  return m;
}
function parReadyCell_(x) {
  var m = seriesParMissing_(x);
  return '<td class="sub">' + (m.length ? '⛔ ' + bEsc_(m.join('؛ ')) : (x.par ? '✓ در گردش' : '✓ آماده — تیک بزنید')) + '</td>';
}
/** راهنمای پنج‌خطیِ تولیدِ موازی، بالای تخته. */
function parGuideHtml_() {
  var mx = Math.max(1, Number(CFG.SERIES_PAR_MAX) || 3);
  return '<div class="card"><b>⇄ تولیدِ موازی چیست و چطور روشن می‌شود</b><ol style="margin:6px 0 0 0;padding-right:18px">' +
    '<li>هنوز روزی <b>یک</b> درس‌نامه ساخته می‌شود؛ موازی یعنی همان یک نوبت، هر روز به مجموعه‌ای می‌رسد که دیرتر قسمت گرفته (یک‌درمیان با مجموعهٔ جاری).</li>' +
    '<li>شرط‌ها: <b>دستهٔ دستی</b> (دکمهٔ «شماره و دستهٔ دستی»)، جزوهٔ روشن، و قطعهٔ ساخته‌نشده. شمارهٔ دستی لازم نیست. ستونِ «آمادگیِ موازی» دقیقاً می‌گوید چه کم است.</li>' +
    '<li>روشن کردن: در ردیفِ همان مجموعه، خانهٔ «فعال (موازی)» را تیک بزنید (حداکثر ' + faNum_(mx) + ' مجموعه کنارِ مجموعهٔ جاری).</li>' +
    '<li>چه می‌شود: از تولیدِ بعدی، نوبت میانِ مجموعهٔ جاری و تیک‌خورده‌ها می‌چرخد؛ هر کدام جزوه و صدا و پلی‌لیستِ خودش را دارد.</li>' +
    '<li>خاموش کردن: همان تیک را بردارید. هیچ تیکی = مثلِ پیش، یک مجموعه تا پایان.</li></ol></div>';
}

/** پنلِ مقصدها. */
function destPanelHtml_() {
  var d = null;
  try { d = destBoardData_(); } catch (e) { return ''; }
  if (!d) return '';
  var H = ['<div class="card" id="destBox"><div style="font-weight:700;margin-bottom:6px">🎯 مقصدها</div>' +
           '<div class="sub" style="margin-bottom:8px">هر ردیف یک جایی که موتور منتشر می‌کند. «فعال» خاموش ⇒ چیزی پاک یا رد نمی‌شود، فقط منتظر می‌ماند و با ' +
           'روشن‌شدن ادامه می‌یابد. «سقفِ روزانه» خالی ⇒ سقفِ کد. ستونِ «آخرین وضعیت» را خودِ موتور می‌نویسد. همین‌ها در تبِ «' +
           bEsc_(CFG.DEST_TAB || 'مقصدها') + '» هم هست و هر دو یک جاست.' +
           (d.src !== 'tab' ? ' <b style="color:#b91c1c">تب خوانده نشد (' + bEsc_(d.why || d.src) + ')</b>' : '') + '</div>' +
           '<table style="border-collapse:collapse;width:100%"><tr class="sub"><th>فعال</th><th style="text-align:right">مقصد</th><th>برنامه‌ها</th>' +
           '<th>سقفِ روزانه</th><th style="text-align:right">آخرین وضعیت</th></tr>'];
  for (var i = 0; i < d.rows.length; i++) {
    var r = d.rows[i], sh = [];
    for (var j = 0; j < d.shows.length; j++) {
      var s = d.shows[j], on = !r.shows || r.shows.indexOf(s.key) !== -1;
      sh.push('<label style="white-space:nowrap"><input type="checkbox" class="destShow" data-show="' + bEsc_(s.key) + '"' + (on ? ' checked' : '') + '> ' + bEsc_(s.name) + '</label>');
    }
    H.push('<tr class="destRow" data-kind="' + bEsc_(r.kind) + '"><td style="text-align:center"><input type="checkbox" class="destOn"' + (r.on ? ' checked' : '') + '></td>' +
           '<td><b>' + bEsc_(r.name) + '</b> <span class="sub">' + bEsc_(r.acct) + '</span></td>' +
           '<td>' + sh.join(' &nbsp; ') + ((r.bad || []).length ? '<div style="color:#8a6d1f">خوانده نشد: ' + bEsc_(r.bad.join('، ')) + '</div>' : '') + '</td>' +
           '<td style="text-align:center"><input type="number" class="destCap" min="0" style="width:56px" value="' + (r.cap || '') + '"></td>' +
           '<td class="sub">' + bEsc_(r.last || '—') + '</td></tr>');
  }
  H.push('</table><div style="margin-top:8px"><button onclick="destSave(this)">ذخیرهٔ مقصدها</button></div></div>');
  return H.join('');
}

/**
 * نمای چهارحالته (۱۱.۵): «او باید ببیند چه کار شده، در حالِ انجام، در انتظار و نرفته است.»
 * از همان ردیف‌هایی ساخته می‌شود که فهرستِ پایین — یک منبع، پس دو تصویرِ متناقض ممکن نیست.
 */
function seriesStates_(d) {
  var S = { done: [], doing: [], wait: [], out: [] };
  var all = [];
  for (var g = 0; g < (d.groups || []).length; g++) all = all.concat(d.groups[g].series || []);
  for (var i = 0; i < all.length; i++) {
    var x = all[i];
    if (x.status === SST.SKIPPED) S.out.push({ x: x, why: 'در شیت‌های منبع پیدا نمی‌شود' });
    else if (x.status === SST.DONE || (x.status === SST.ACTIVE && !x.hasWork)) S.done.push({ x: x });
    else if (x.status === SST.ACTIVE || x.status === SST.REOPENED || x.isCurrent || x.isPinned) S.doing.push({ x: x });
    else S.wait.push({ x: x });
  }
  for (var e = 0; e < (d.excluded || []).length; e++) S.out.push({ x: d.excluded[e], why: 'آموزشی تشخیص داده نشد' });
  var ord = function (a, b) {
    var ma = a.x.morder !== null && a.x.morder !== undefined ? a.x.morder : a.x.order;
    var mb = b.x.morder !== null && b.x.morder !== undefined ? b.x.morder : b.x.order;
    return ma - mb;
  };
  S.wait.sort(ord);
  return S;
}

function seriesStatesHtml_(d) {
  var S;
  try { S = seriesStates_(d); } catch (e) { return ''; }
  var box = function (title, color, list, hint) {
    var L = [];
    for (var i = 0; i < list.length && i < 60; i++) {
      var x = list[i].x;
      L.push('<li>' + bEsc_(x.name) + (x.par ? ' <span class="bdg b-act">⇄ موازی</span>' : '') +
             (x.isCurrent ? ' <span class="bdg b-act">همین حالا</span>' : '') +
             (list[i].why ? ' <span class="sub">— ' + bEsc_(list[i].why) + '</span>' : '') +
             (x.episodes ? ' <span class="sub">(' + faNum_(x.episodes) + ' قسمت)</span>' : '') + '</li>');
    }
    if (list.length > 60) L.push('<li class="sub">و ' + faNum_(list.length - 60) + ' مجموعهٔ دیگر — در فهرستِ پایین</li>');
    return '<details style="flex:1;min-width:200px;border-right:4px solid ' + color + ';padding:4px 8px"' + (list.length && list.length <= 8 ? ' open' : '') + '>' +
           '<summary><b>' + title + '</b> ' + faNum_(list.length) + '</summary><div class="sub">' + hint + '</div><ul style="margin:4px 0;padding-right:18px">' + L.join('') + '</ul></details>';
  };
  return '<div class="card" id="stateBox"><div style="font-weight:700;margin-bottom:6px">🧭 وضعِ مجموعه‌ها</div>' +
         '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
         box('✅ انجام‌شده', '#5a6478', S.done, 'همهٔ درس‌هایش ساخته شده') +
         box('▶ در جریان', '#166534', S.doing, 'روی آن کار می‌شود یا قسمتِ تازه گرفته') +
         box('⏳ در انتظار', '#2e5cb8', S.wait, 'به ترتیبِ نوبت؛ اولی نفرِ بعد است') +
         box('⛔ نرفته', '#9ca3af', S.out, 'تولید نمی‌شود — با دلیلش') +
         '</div></div>';
}

/** ۱۱.۷: فهرستِ بازبینیِ دسته‌ها — تب از نو، و همان فهرست به تلگرام. */
function uiCatReview() {
  try {
    var r = seriesCatReview_(getHub_(), true);
    var qline = '';
    try { qline = seriesQueuePlan_().line; } catch (eQ) {}
    var msg = 'فهرستِ بازبینی ساخته شد: ' + r.n + ' مجموعه (' + r.manual + ' دسته‌دستی، ' + r.auto + ' فقط خودکار) در تبِ «' +
              (CFG.SERIES_CAT_REVIEW_TAB || 'بازبینیِ دستهٔ مجموعه‌ها') + '»' + (r.sent ? ' و در تلگرام' : '') + '.';
    boardReceipt_(true, msg, ['آن تب فقط‌خواندنی است و هر بار از نو ساخته می‌شود؛ اصلاح با دکمهٔ «شماره و دستهٔ دستی» هر ردیف.'].concat(qline ? [qline] : []));
    return { ok: true, message: msg };
  } catch (e) { return { ok: false, message: 'فهرست ساخته نشد: ' + e.message }; }
}
