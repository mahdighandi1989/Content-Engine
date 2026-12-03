/* ══ آزمونِ ۲۰.۳ — variety:98، ۱۶ روز Unlisted (صفِ کد: chronic-d738029d) ══
 * دو علت، هر دو از قاب‌های خودِ ویدئو (ریلیزِ renders، ساختِ ۲۹ نوامبر، qa-19.5) — نه از زمان‌بندی:
 *  (۱) «۱ قابِ خالی (صحنهٔ ۱۰)»: لحظهٔ سنجشِ صریحِ کلیپ روی ۱۵۱٫۰ث افتاد، جایی که **خودِ کلیپِ منبع** سیاه است
 *      (گوشیِ «Recommended for You» از سیاهی وارد می‌شود). هر ساختِ دوباره همان را می‌دید ⇒ هرگز عمومی نمی‌شد.
 *      fixture: ۳٫۵ ثانیه از خودِ همان ویدئو (۱۴۹٫۵–۱۵۳ث)، ثانیهٔ ۱٫۵ = ۱۵۱٫۰.
 *  (۲) ۴۱۵–۴۶۱ث: صحنه‌های کارت (کارت روی محوِ کلیپِ پیشین) — کارت ۶ ثانیه آمد و رفت و بقیه «فقط پس‌زمینهٔ تار» ماند،
 *      همان که ناظر ۲۹ نوامبر دید. سنجه آن را نمی‌دید (محو انحرافِ معیارِ کافی دارد).
 */
require('./lib/root.js');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;

const R = require('../tools/render.js');
const S = require('../tools/scenekit.js');
const O = require('../tools/overlay.js');

/* ۱) پنجرهٔ کارت — بی ffmpeg */
const wN = O.windowOf(45, 0.9, 2, false), wW = O.windowOf(45, 0.9, 2, true);
ok('۱.۱ صحنهٔ عادی (نقاشی): پنجرهٔ خواندن، نه کلِ صحنه — رفتارِ ۸.۵۶ دست نخورده', wN.end < 15 && wN.end > wN.st, JSON.stringify(wN));
ok('۱.۲ صحنهٔ کارتِ حالتِ رسانه: کارت تا پایانِ صحنه (۴۵ − ۰٫۷)', wW.end === 44.3 && wW.st === wN.st, JSON.stringify(wW));
ok('۱.۳ آهنگِ مرحله‌ها همان پنجرهٔ خواندن است، نه پخش در ۴۵ ثانیه', JSON.stringify(wW.at) === JSON.stringify(wN.at), JSON.stringify(wW.at));
const wS = O.windowOf(5, 0.9, 1, true);
ok('۱.۴ صحنهٔ کوتاه: همان سقفِ d − ۰٫۷', wS.end === 4.3, JSON.stringify(wS));

/* ۲) سیم‌کشی: render ⇒ scenekit ⇒ overlay (خوانده می‌شود؛ اجرای کاملش در ۴) */
const rj = fs.readFileSync('tools/render.js', 'utf8'), sk = fs.readFileSync('tools/scenekit.js', 'utf8');
ok('۲.۱ prepMedia صحنه‌های کارت را برمی‌گرداند و به SKIT.build می‌دهد',
   /cardSc\[String\(s\.n\)\] = true/.test(rj) && /cards: cardSc/.test(rj) && /cards: mp \? mp\.cards : null/.test(rj));
ok('۲.۲ scenekit پنجرهٔ کارت را با ctx.cards می‌خواهد',
   /OVL\.windowOf\(x\.d, OVL\.OV\.fadeIn \+ sh, \(o\.stages \|\| \[\]\)\.length, !!\(ctx\.cards && ctx\.cards\[String\(s\.n\)\]\)\)/.test(sk));

let ff = null; try { ff = R.ffmpegExe(); execFileSync(ff, ['-version']); } catch (e) { ff = null; }
if (ff) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v203-'));
  const fx = 'tests/fixtures/v98_dark151.mp4';
  const still = path.join(tmp, 'still.jpg');
  execFileSync(ff, ['-v', 'error', '-y', '-ss', '2.5', '-i', fx, '-frames:v', '1', still]);
  /* ۳) سنجه */
  const sd15 = S.sd(S.gray(ff, fx, 1.5));
  ok('۳.۰ fixture همان قابِ تیرهٔ واقعی است (کدِ پیشین این‌جا «خالی» می‌گفت)', sd15 < S.SK.qaBlankSd, sd15.toFixed(1));
  const tl = [{ n: 10, t0: 0, d: 3.5, img: still, ref: fx, refT: 1.5, qt: 1.5 }];
  const q1 = S.qa(ff, fx, tl, 3.5);
  ok('۳.۱ تیرگیِ خودِ منبع در لحظهٔ سنجش «قابِ خالی» نیست — سنجه آن‌سوتر را می‌بیند و صحنه سرِ جایش است',
     q1.blank.length === 0 && q1.matched === 1 && (q1.darkSrc || []).indexOf(10) !== -1, JSON.stringify(q1));
  const black = path.join(tmp, 'black.mp4');
  execFileSync(ff, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=640x360:d=3.5:r=25', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', black]);
  const q2 = S.qa(ff, black, tl, 3.5);
  ok('۳.۲ خروجیِ سیاه با همان مرجعِ تیره هنوز «خالی» است — آن‌سوتر هم سیاه است', q2.blank.indexOf(10) !== -1 && q2.ok === false, JSON.stringify(q2.blank));
  const q3 = S.qa(ff, black, [{ n: 10, t0: 0, d: 3.5, img: still, ref: fx, refT: 2.5, qt: 2.5 }], 3.5);
  ok('۳.۳ خروجیِ سیاه با مرجعِ روشن «خالی» است و جابه‌جا نمی‌شود (۱۲.۵-ب)', q3.blank.indexOf(10) !== -1 && !q3.darkSrc, JSON.stringify(q3));

} else ok('۳.۹ ffmpeg نیست — سنجیده نشد', true);

/* ۵) جایگزینیِ دوم روی جایگزینی‌ای که در «swap» ماند — موتور (بخشِ ۲۷) */
console.log('\n=== ۵) variety:98: tagِ تازه، عمومیِ واقعی به ارث می‌رسد ===');
{
  const keep = {};
  const names = ['ytOn_', 'ytReplaceList_', 'ytPublished_', 'ytDueList_', 'ytDueSave_', 'getHub_', 'ytItemOff_', 'ytRenderRead_',
    'ytReplaceAside_', 'ytReplaceScenes_', 'readSeriesReg_', 'ytDueDrop_', 'ytDueOrder_', 'ytSvc_', 'ytQuotaTake_', 'ytPlMap_',
    'ytPlItems_', 'ytPlOrderDirty_', 'mailQueue_', 'tgEnabled_'];
  names.forEach(k => { keep[k] = global[k]; });
  const keepDrive = global.DriveApp;
  let due = [], pubVid = 'NEW1', updated = [], removed = [], priv = {};
  global.ytOn_ = () => true;
  global.ytReplaceList_ = () => ({ 'variety:98': { tag: 'r2-20.3', why: 'w' } });
  global.ytPublished_ = () => ({ 'variety:98': { videoId: pubVid, url: 'https://youtu.be/' + pubVid, series: '' } });
  global.ytDueList_ = () => due.slice(); global.ytDueSave_ = l => { due = l; return l.length; };
  global.ytDueDrop_ = k => { due = due.filter(x => x.key !== k); }; global.ytDueOrder_ = l => l;
  global.getHub_ = () => ({}); global.ytItemOff_ = () => false;
  global.ytRenderRead_ = () => ({ items: [{ key: 'variety:98', folderId: 'F98' }] });
  global.DriveApp = Object.assign({}, keepDrive || {}, { getFolderById: () => ({ getId: () => 'F98' }) });
  global.ytReplaceAside_ = () => 1; global.ytReplaceScenes_ = () => ''; global.readSeriesReg_ = () => ({ rows: [] });
  global.ytQuotaTake_ = () => true; global.ytPlOrderDirty_ = () => {}; global.mailQueue_ = () => true; global.tgEnabled_ = () => false;
  global.ytPlMap_ = () => ({ s: { id: 'PL' } });
  global.ytPlItems_ = () => [{ id: 'i-old', videoId: 'OLD98' }, { id: 'i-stale', videoId: 'NEW1' }, { id: 'i-x', videoId: 'X' }];
  global.ytSvc_ = () => ({ Videos: { list: (p, o) => ({ items: [{ status: { privacyStatus: priv[o.id] || 'unlisted' } }] }),
                                     update: (r) => { updated.push(r.id); } },
                           PlaylistItems: { remove: id => removed.push(id) } });
  props_().setProperty(PK.YT_REPL, JSON.stringify({ 'variety:98': { tag: 'r1-19.5', phase: 'swap', oldVid: 'OLD98', oldUrl: 'u-old',
    newVid: 'NEW1', newUrl: 'u-new1', folderId: 'F98', why: 'نسخهٔ تازه هنوز unlisted است' } }));
  ytReplaceTick_(60000, {});
  const s1 = ytReplState_()['variety:98'] || {};
  ok('۵.۱ آغازِ دوم: oldVid همان عمومیِ واقعی (OLD98)، تازهٔ ردشده staleVid، و در صفِ رندر با tagِ تازه',
     s1.phase === 'build' && s1.oldVid === 'OLD98' && s1.staleVid === 'NEW1' && s1.oldUrl === 'u-old' &&
     due.length === 1 && due[0].replace === 'r2-20.3', JSON.stringify({ s1, due }));
  ytReplaceTick_(60000, {});
  ok('۵.۲ تا آپلودِ تازه نیامده، همان NEW1ِ دفتر «تازه» شمرده نمی‌شود (در build می‌ماند)',
     (ytReplState_()['variety:98'] || {}).phase === 'build', JSON.stringify(ytReplState_()['variety:98']));
  pubVid = 'NEW2';
  ytReplaceTick_(60000, {});
  const s3 = ytReplState_()['variety:98'] || {};
  ok('۵.۳ آپلودِ تازه ⇒ swap با NEW2', s3.phase === 'swap' && s3.newVid === 'NEW2', JSON.stringify(s3));
  priv.NEW2 = 'public';
  ytReplaceTick_(60000, {});
  const s4 = ytReplState_()['variety:98'] || {};
  ok('۵.۴ پایان: OLD98 و NEW1 هر دو خصوصی و از پلی‌لیست بیرون؛ X دست نخورد؛ هیچ پاک‌کردنی',
     s4.phase === 'done' && updated.indexOf('OLD98') !== -1 && updated.indexOf('NEW1') !== -1 && updated.indexOf('NEW2') === -1 &&
     removed.sort().join() === 'i-old,i-stale' && s4.staleDone === true, JSON.stringify({ s4, updated, removed }));
  /* و رفتارِ قبلی: جایگزینیِ تازه روی ویدئویی که در swap نیست، oldVid را از دفتر می‌خواند (staleVid خالی) */
  due = []; updated = []; removed = []; pubVid = 'P5';
  props_().setProperty(PK.YT_REPL, JSON.stringify({}));
  ytReplaceTick_(60000, {});
  const s5 = ytReplState_()['variety:98'] || {};
  ok('۵.۵ بی جایگزینیِ نیمه‌کاره: همان رفتارِ پیشین (oldVid از دفتر، staleVid خالی)', s5.phase === 'build' && s5.oldVid === 'P5' && !s5.staleVid, JSON.stringify(s5));
  names.forEach(k => { global[k] = keep[k]; });
  global.DriveApp = keepDrive;
  props_().deleteProperty(PK.YT_REPL);
}

/* ۶) بدهیِ منوی امروز (§۴٫۱۷): runBackupNow — خودِ تابعِ منو اجرا می‌شود، هر پنج شاخه، با پیامی که واقعاً به ui می‌رسد */
console.log('\n=== ۶) منو: runBackupNow ===');
{
  const keepStep = global.runBackupStep, keepUi = global.ui_;
  let shown = [], asked = [];
  global.ui_ = () => ({ alert: (t, m) => shown.push(t + '|' + m), ButtonSet: { OK: 'OK' } });
  const cases = [
    [{ ok: true, pending: true, done: 3, total: 9 }, /آغاز شد: 3 از 9/],
    [{ ok: true, done: 9, failed: 1, pruned: 2, folder: 'FX' }, /کامل شد[\s\S]*ناموفق: 1[\s\S]*پاک‌شده: 2[\s\S]*پوشه: FX/],
    [{ ok: false, reason: 'busy' }, /اسکریپت دیگری در حال اجراست/],
    [{ ok: false, reason: 'disabled' }, /BACKUP_ENABLED/],
    ['throw', /انجام نشد: دیسک پر/],
  ];
  cases.forEach(([r, re], i) => {
    shown = [];
    global.runBackupStep = (manual) => { asked.push(manual); if (r === 'throw') throw new Error('دیسک پر'); return r; };
    const back = runBackupNow();
    ok('۶.' + (i + 1) + ' شاخهٔ ' + (r === 'throw' ? 'خطا' : (r.reason || (r.pending ? 'نیمه' : 'کامل'))) + ' ⇒ پیامِ درست به صاحبِ برنامه',
       shown.length === 1 && /^پشتیبانِ شیت‌ها\|/.test(shown[0]) && re.test(shown[0]) && back && (r === 'throw' ? back.reason === 'error' : back === r),
       shown[0]);
  });
  ok('۶.۶ همیشه به‌عنوانِ «دستی» صدا می‌زند (runBackupStep(true))', asked.length === 5 && asked.every(x => x === true), JSON.stringify(asked));
  global.runBackupStep = keepStep; global.ui_ = keepUi;
}

summary('۲۰.۳');
