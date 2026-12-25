/* ══ آزمونِ ۲۲.۵ — «due=2، stuckWhy تهی»: صفِ یوتیوب که علتِ خودش را نمی‌گفت ══
 * ۲۵ دسامبر ۰۹:۳۶: `_STATUS.youtube` برای variety:122 و special:130 فقط due=2 داشت. همان دو ردیف، همان ساعت‌ها، همان
 * دور (هر دو `waiting` با نگه‌داشتنِ ۲۲.۱) این‌جا از خودِ `ytRunDue_` می‌گذرد، نه از رکوردِ دستی. روی ۲۲.۴ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const { Spread } = require('./lib/mock.js');
const quiet = () => { const o = console.log; console.log = () => {}; return () => { console.log = o; }; };

const hub = new Spread('هاب-۲۲۵');
global.__SS = { [CFG.HUB_ID || 'HUB']: hub };
global.getHub_ = () => hub;
global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
ensureTab_(hub, CFG.YT_TAB, YT_HEADERS);
delete global.__PROPS[PK.YT_DUE]; delete global.__PROPS[PK.YT_LASTRUN];

let NOW = new Date('2026-12-25T09:36:00+04:00').getTime();
const RealDate = Date;
global.Date = class extends RealDate {
  constructor(...a) { if (a.length === 0) super(NOW); else super(...a); }
  static now() { return NOW; }
};
const at = (s) => new RealDate(s + ':00+04:00').toISOString();
global.__PROPS[PK.YT_DUE] = JSON.stringify([
  { key: 'variety:122', show: 'variety', ep: '122', folderId: 'F122', seriesKey: '', seriesName: '', at: '2026-12-23 11:26' },
  { key: 'special:130', show: 'special', ep: '130', folderId: 'F130', seriesKey: 'k', seriesName: 'n', at: '2026-12-23 10:54' }]);
global.__PROPS[PK.YT_LASTPUB] = at('2026-12-23T18:58');
global.ytOn_ = () => true; global.ytSvc_ = () => ({}); global.ytEpInProd_ = () => false;
const DRIVE0 = global.DriveApp;
global.DriveApp = Object.assign({}, global.DriveApp, { getFolderById: (id) => ({ getId: () => id }) });

const round = () => { const un = quiet(); let r; try { r = ytRunDue_(3, 60000); } finally { un(); } return r; };
const status = () => { const un = quiet(); let s; try { s = ytStatus_(); } finally { un(); } return s; };
const health = () => { const p = [], n = []; const un = quiet(); try { ytHealth_(p, n); } catch (e) {} un(); return { p, n }; };
const by = (s, k) => (s.dueWhy || []).filter(x => x.key === k)[0] || {};

console.log('=== ۱) همان سه روز: نگه‌داشتنِ دستوری ===');
CFG.YT_HOLD = { 'special:130': 'همه', 'variety:122': 'همه' };
let r = round();
ok('۱.۱ همان دورِ واقعی: ۲ منتظر، ۰ منتشر، ۲ در صف', r.waiting === 2 && r.done === 0 && r.left === 2, JSON.stringify(r).slice(0, 160));
let s = status();
ok('۱.۲ هر دو ردیفِ صف علت دارند، و علت همان نگه‌داشتن است', by(s, 'special:130').why === String(CFG.YT_HOLD_WHY).slice(0, 160) && by(s, 'variety:122').hold === 'همه', JSON.stringify(s.dueWhy));
ok('۱.۳ و از کِی: هر دو ۱ روزِ کامل', by(s, 'special:130').days === 1 && by(s, 'variety:122').days === 1, JSON.stringify(s.dueWhy));
ok('۱.۴ خطِ روزانه هم می‌گوید، نه فقط «در صف ۲»', /در صف ۲ \(/.test(s.line) && /special:130/.test(s.line), s.line);
ok('۱.۵ hold جدا هم در وضعیت است (۲۲.۴)', (s.hold || []).length === 2 && /نگه‌داشته/.test(s.holdLine || ''));

console.log('=== ۲) سلامت: قسمت به قسمت، نه «چند روز از آخرین انتشارِ کانال» ===');
const old = JSON.parse(global.__PROPS[PK.YT_DUE]); old.forEach(x => { x.at = at('2026-12-22T09:00'); });
global.__PROPS[PK.YT_DUE] = JSON.stringify(old);
let h = health();
ok('۲.۱ نگه‌داشته پس از ۲ روز: یادداشتِ هرروزه با شمارِ روز، نه ایراد', h.n.filter(x => /⏸ یوتیوب: special:130 ۳ روز/.test(x)).length === 1 && !h.p.some(x => /special:130/.test(x)), h.n.join(' | ').slice(0, 300));
CFG.YT_HOLD = {};
global.__PROPS[PK.YT_LASTRUN] = JSON.stringify({ at: new RealDate(NOW).toISOString(), waits: { 'special:130': 'ویدئو هنوز نرسیده' }, notes: [], waiting: 1, left: 2 });
h = health();
ok('۲.۲ منتظرِ بی دستور پس از ۲ روز: ایراد با علتش، حتی وقتی کانال همان روز انتشار داشته', h.p.some(x => /special:130 ۳ روز/.test(x) && /ویدئو هنوز نرسیده/.test(x)), h.p.join(' | ').slice(0, 300));
ok('۲.۳ ردیفی که نوبتش نرسیده ایراد نمی‌سازد، ولی در وضعیت علت دارد', !h.p.some(x => /variety:122/.test(x)) && by(status(), 'variety:122').why === 'آخرین دورِ صف به آن نرسید', by(status(), 'variety:122').why);

console.log('=== ۳) حالتِ سالم ساکت است ===');
const fresh = JSON.parse(global.__PROPS[PK.YT_DUE]); fresh.forEach(x => { x.at = at('2026-12-25T09:00'); });
global.__PROPS[PK.YT_DUE] = JSON.stringify(fresh);
global.__PROPS[PK.YT_LASTRUN] = JSON.stringify({ at: at('2026-12-25T08:57'), waits: {}, notes: [] });
s = status(); h = health();
ok('۳.۱ قسمتِ همین صبح: «تازه به صف آمده»، بی پرانتز در خطِ روزانه', by(s, 'variety:122').why === 'تازه به صف آمده؛ دورِ بعد' && /در صف ۲( ·|$|\.| )/.test(s.line) && !/در صف ۲ \(/.test(s.line), s.line);
ok('۳.۲ و نه ایراد، نه یادداشت', !h.p.concat(h.n).some(x => /در صف مانده/.test(x)));
delete global.__PROPS[PK.YT_DUE];
ok('۳.۳ صفِ خالی ⇒ فهرستِ خالی', JSON.stringify(status().dueWhy) === '[]');

console.log('=== ۳-ب) ویدئویی که رسید ولی همان دور بالا نرفت ===');
const keepTick = global.ytTick_;
const armed = (r) => { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'ytSceneMore').forEach(t => ScriptApp.deleteTrigger(t));
  delete global.__PROPS[PK.LV_SCENE_MORE]; delete global.__PROPS[PK.YT_SOON];
  global.ytTick_ = () => Object.assign({ collected: 0, published: 0, queued: 0, waiting: 0, why: '' }, r);
  const un = quiet(); try { ytPublishTick(); } finally { un(); }
  return ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'ytSceneMore').length; };
ok('۳.۴ دورِ ۱۷:۰۰ِ ۲۳ دسامبر (۱ برداشته، ۰ منتشر) ⇒ ادامه در سه دقیقه', armed({ collected: 1 }) === 1);
ok('۳.۵ برداشته و منتشر ⇒ هیچ', armed({ collected: 1, published: 1 }) === 0);
ok('۳.۶ دورِ بی‌کار ⇒ هیچ (تریگرِ بی‌جا نمی‌سازد)', armed({}) === 0);
ok('۳.۷ سهمیهٔ پر ⇒ هیچ؛ ytQuotaResetTick همان کار را پس از ریست می‌کند', armed({ collected: 1, why: 'سهمیهٔ امروزِ یوتیوب پر است' }) === 0);
global.ytTick_ = keepTick;

console.log('=== ۵) گامِ بعدی چند دقیقهٔ دیگر، نه دو ساعت — از خودِ دورِ دوره‌ای ===');
CFG.YT_HOLD = {};
const it122 = { key: 'variety:122', show: 'variety', ep: '122', folderId: 'F122', seriesKey: '', seriesName: '', at: '2026-12-23 11:26' };
const it130 = { key: 'special:130', show: 'special', ep: '130', folderId: 'F130', seriesKey: 'k', seriesName: 'n', at: '2026-12-23 10:54' };
const delays = [];
const realNT = ScriptApp.newTrigger;
ScriptApp.newTrigger = (fn) => { const t = realNT(fn); t.after = function (ms) { if (fn === 'ytSceneMore') delays.push(ms / 60000); return this; }; return t; };
const more = () => ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'ytSceneMore');
const clean = () => { more().forEach(t => ScriptApp.deleteTrigger(t)); delays.length = 0; [PK.YT_SOON, PK.YT_SOON_AT, PK.LV_SCENE_MORE, PK.YT_RUN_LEASE].forEach(k => delete global.__PROPS[k]); };
const keepUp = global.ytUploadOne_;
const tick = (up, items) => { clean(); global.__PROPS[PK.YT_DUE] = JSON.stringify(items || [it122, it130]); global.ytUploadOne_ = up;
  const un = quiet(); try { ytPublishTick(); } finally { un(); global.ytUploadOne_ = keepUp; } return delays.join(','); };
ok('۵.۰ هر دو قسمت «زنده»اند (نه نگه‌داشته، نه بیرون از انتشار)', (global.__PROPS[PK.YT_DUE] = JSON.stringify([it122, it130])) && ytLive_().length === 2);
let d = tick(() => ({ waiting: true, soon: true, why: 'رونوشتِ رسانه‌ها ادامه دارد (۱ از ۶)' }));
ok('۵.۱ رسانه‌های ۱۲۲ نیمه‌کاره ⇒ ادامه سه دقیقهٔ دیگر، فقط یکی', d === '3' && more().length === 1, d);
ok('۵.۱-ب و علتِ همان دورِ واقعی، بی هیچ رکوردِ دستی، به _STATUS می‌رسد', by(status(), 'variety:122').why === 'رونوشتِ رسانه‌ها ادامه دارد (۱ از ۶)' && by(status(), 'special:130').hold === '', JSON.stringify(status().dueWhy));
d = tick(() => ({ waiting: true, rendering: true, why: 'منتظرِ رندر' }));
ok('۵.۲ رندر در راه ⇒ پانزده دقیقه', d === '15', d);
CFG.YT_HOLD = { 'special:130': 'همه', 'variety:122': 'همه' };
d = tick(keepUp);
ok('۵.۳ نگه‌داشته به دستور ⇒ هیچ ادامه‌ای (همان راهِ واقعیِ ytUploadOne_)', d === '' && ytLive_().length === 0, d);
CFG.YT_HOLD = {};
d = tick(() => ({ quota: true, why: 'سهمیهٔ آپلودِ امروز تمام شد' }));
ok('۵.۴ سهمیهٔ پر ⇒ هیچ', d === '', d);
d = tick(() => { lvSceneMoreArm_(); return { waiting: true, soon: true, why: 'x' }; });
ok('۵.۵ ادامه‌ای که صحنه‌ها گذاشته‌اند دوباره گذاشته نمی‌شود', more().length === 1, String(more().length));
let seen = [];
d = tick((it) => { seen.push(it.key); NOW += 200000; return { waiting: true, why: 'صحنه‌ها: ۵۲ از ۶۴ آماده' }; });
ok('۵.۶ یک قسمت همهٔ بودجه را خورد و نوبت به دومی نرسید ⇒ دورِ زود', seen.length === 1 && d === '3', seen.join(',') + ' / ' + d);
seen = [];
d = tick((it) => { seen.push(it.key); NOW += 200000; return { waiting: true, why: 'x' }; }, [120, 121, 122, 123, 124].map(n => Object.assign({}, it122, { key: 'variety:' + n, ep: String(n) })));
ok('۵.۷ صفِ بلند همان ریتمِ دوساعته را دارد', seen.length === 1 && d === '', d);
clean(); global.__PROPS[PK.YT_SOON] = String(nowStr_()).slice(0, 10) + '|24';
ok('۵.۸ سقفِ روزانه', ytSoonArm_(3) === false && more().length === 0);
global.__PROPS[PK.YT_SOON] = '2026-12-24|24';
ok('۵.۹ و فردا از نو', ytSoonArm_(3) === true && ytSoonN_() === 1);
ok('۵.۱۰ در وضعیت دیده می‌شود', JSON.stringify(status().soon) === JSON.stringify({ armed: true, today: 1, max: 24 }), JSON.stringify(status().soon));

console.log('=== ۶) زنجیره‌ای که با اجرای کشته‌شده پاره شد (۲۳ دسامبر ۱۱:۳۰) ===');
const last = (min) => { global.__PROPS[PK.YT_LASTRUN] = JSON.stringify({ at: new RealDate(NOW - min * 60000).toISOString(), waits: {}, notes: [] }); };
global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]);
clean(); last(62);
ok('۶.۱ آخرین کارنامه یک ساعت پیش، هیچ ادامه‌ای نیست ⇒ درِ ساعتی می‌گذارد', ytSoonCheck_() === true && more().length === 1);
NOW += 25 * 60000; last(62);
ok('۶.۱-ب همان تریگر ۲۵ دقیقه بعد هنوز در فهرست است (شلیک‌شده و مانده) ⇒ درِ جبران بسته نمی‌ماند، و باز فقط یکی', !ytSoonArmed_() && ytSoonCheck_() === true && more().length === 1 && ytSoonArmed_(), String(more().length));
clean(); { const un = quiet(); lvSceneMoreArm_(); un(); } last(62);
ok('۶.۱-پ ادامه‌ای که صحنه‌ها همین حالا گذاشته‌اند «گذاشته‌شده» شمرده می‌شود', ytSoonArmed_() === true && ytSoonCheck_() === false);
clean(); last(5);
ok('۶.۲ دورِ پنج دقیقه پیش ⇒ کاری نیست', ytSoonCheck_() === false && more().length === 0);
CFG.YT_HOLD = { 'special:130': 'همه' }; last(62);
ok('۶.۳ صفی که همه‌اش نگه داشته شده ⇒ هیچ', ytSoonCheck_() === false && more().length === 0);
CFG.YT_HOLD = {}; clean(); global.__PROPS[PK.YT_DUE] = JSON.stringify([120, 121, 122, 123, 124].map(n => Object.assign({}, it122, { key: 'variety:' + n, ep: String(n) })));
ok('۶.۳-ب صفِ بلند: نبودنِ ادامه پارگی نیست ⇒ هیچ؛ ولی وقتی خودِ دورِ دوساعته هم جا مانده ⇒ می‌گذارد', ytSoonCheck_() === false && (last(170), ytSoonCheck_() === true));
clean(); last(62); global.__PROPS[PK.YT_DUE] = '[]';
ok('۶.۴ صفِ خالی ⇒ هیچ', ytSoonCheck_() === false);
global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]); last(5); clean();
global.__PROPS[PK.SELFUP_PENDING] = String(CFG.CODE_VERSION);
{ const un = quiet(); let r6; try { r6 = afterCodeSwap(); } finally { un(); } ok('۶.۵ نصبِ نسخهٔ تازه ⇒ دورِ یوتیوب سه دقیقهٔ دیگر، بی انتظارِ دوساعته', r6 && r6.ok === true && more().length === 1 && delays.join() === '3', JSON.stringify(r6)); }
{ clean(); global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]); global.__PROPS[PK.HEALTH_TAIL] = JSON.stringify({ parts: ['دورِ ۱۰ صبحِ یوتیوب'] });
  const kt = global.ytTick_; global.ytTick_ = () => ({ collected: 1, published: 0, queued: 0, waiting: 0, why: '' });
  const un = quiet(); try { healthTail(); } finally { un(); global.ytTick_ = kt; }
  ok('۶.۵-ب دورِ پی‌آمدِ سلامت که ویدئو برداشت (۲۳ دسامبر ۱۰:۱۳) هم ادامه می‌گذارد', more().length === 1 && delays.join() === '3', delays.join()); }
ok('۶.۶ درِ ساعتی پیش از سدِ پل صدایش می‌زند', (() => { const s36 = fs.readFileSync('src/36_VoiceBridge.gs', 'utf8'); const i = s36.indexOf('ytSoonCheck_()'); return i > 0 && i < s36.indexOf('if (CFG.VBR_ON === false) return null;', i - 6000); })());

console.log('=== ۷) یک دورِ انتشار در هر لحظه ===');
clean(); global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]);
let ups = 0, inner = null;
let held = 0;
global.ytUploadOne_ = () => { ups++; if (ups === 1) { held = (Number(String(global.__PROPS[PK.YT_RUN_LEASE]).split('|')[0]) - NOW) / 60000; inner = ytRunDue_(1, 60000); } return { ok: true, videoId: 'VID' }; };
r = round();
ok('۷.۱ دورِ دوم وسطِ آپلودِ اولی: «مشغول»، و همان ویدئو دو بار بالا نرفت', ups === 1 && inner && inner.busy === true && r.done === 1, JSON.stringify({ ups, inner }));
ok('۷.۲ پس از پایان، قفل باز است', !global.__PROPS[PK.YT_RUN_LEASE]);
ok('۷.۲-ب عمرِ قفل: بلندتر از سقفِ شش‌دقیقه‌ایِ یک اجرا، نه خیلی بلندتر', held > 6 && held <= 8, String(held));
global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]);
global.ytUploadOne_ = () => { global.__PROPS[PK.YT_RUN_LEASE] = (NOW + 5 * 60000) + '|other'; return { waiting: true, why: 'x' }; };
round();
ok('۷.۲-پ دورِ کُندی که قفلش را دیگری گرفته، قفلِ او را باز نمی‌کند', /\|other$/.test(global.__PROPS[PK.YT_RUN_LEASE] || ''), String(global.__PROPS[PK.YT_RUN_LEASE]));
delete global.__PROPS[PK.YT_RUN_LEASE];
global.__PROPS[PK.YT_DUE] = JSON.stringify([it130]); ups = 5;
global.__PROPS[PK.YT_RUN_LEASE] = (NOW + 4 * 60000) + '|other';
global.ytUploadOne_ = () => { ups++; return { waiting: true, why: 'x' }; };
r = round();
ok('۷.۳ قفلِ اجرای دیگر دست نمی‌خورد', r.busy === true && ups === 5 && /\|other$/.test(global.__PROPS[PK.YT_RUN_LEASE]));
more().forEach(t => ScriptApp.deleteTrigger(t)); delays.length = 0; delete global.__PROPS[PK.YT_SOON];
{ const un = quiet(); try { ytPublishTick(); } finally { un(); } }
ok('۷.۴ دورِ مشغول ⇒ سه دقیقهٔ دیگر دوباره، نه دو ساعت', delays.join() === '3', delays.join());
NOW += 8 * 60000;
r = round();
ok('۷.۵ اجرای کشته‌شده قفل را بیش از هفت دقیقه نگه نمی‌دارد', !r.busy && ups === 6, JSON.stringify(r).slice(0, 120));
global.ytUploadOne_ = keepUp;
{ const kH = global.ytPublished_; global.ytPublished_ = () => { throw new Error('هاب'); }; let thrown = false; try { round(); } catch (e) { thrown = true; } global.ytPublished_ = kH;
  ok('۷.۶ خطا وسطِ دور قفل را جا نمی‌گذارد', thrown && !global.__PROPS[PK.YT_RUN_LEASE]); }

console.log('=== ۸) سه «دورِ بعد»ِ رسانه‌های منبع، از خودِ vmBuild_ ===');
const vf = DriveApp.__register('VM225', 'قسمت ۱۲۲');
const vctx = { show: 'variety', epRaw: '122', showName: 'از همه جا' };
const vmeta = { ep: { title: 'x', sections: [{ heading: 'یک', narration: 'یک جمله. دو جمله. سه جمله.', sourceIds: ['V1'] }], outro: '' },
  items: ['V1', 'V2', 'P1', 'P2'].map((id) => ({ id, kind: id[0] === 'V' ? 'video' : 'photo', fileId: 'S' + id + 'aaaaaaaaaaaaaaaaaaaaaaaa', body: '', summary: '' })), cat: '' };
const vd = (o) => Object.assign({ v: 1, key: 'variety:122', at: nowStr_(), copies: {}, skipped: [], moments: [], cover: { fileId: '', why: '' },
  scenes: vmeta.items.map((x, k) => ({ n: k + 1, t0: k * 10, id: x.id, kind: x.kind, fileId: x.fileId })) }, o);
const vrun = (secs) => { global._ytRunDeadline = NOW + secs * 1000; const un = quiet(); let v; try { v = vmBuild_(vf, vmeta, {}, vctx); } finally { un(); global._ytRunDeadline = 0; } return v; };
let v = vrun(60);
ok('۸.۱ وقتِ کم برای نقشه ⇒ soon', v.active && !v.done && !v.fallback && v.soon === true && /نقشهٔ رسانه/.test(v.why), JSON.stringify(v).slice(0, 200));
vmWrite_(vf, vd({ phase: 'copy' }));
v = vrun(10);
ok('۸.۲ رونوشتِ نیمه‌کاره ⇒ soon', !v.done && v.soon === true && /رونوشت/.test(v.why), JSON.stringify(v).slice(0, 200));
vmWrite_(vf, vd({ phase: 'cover' }));
v = vrun(30);
ok('۸.۳ وقتِ کم برای کاور ⇒ soon', !v.done && v.soon === true && /کاور/.test(v.why), JSON.stringify(v).slice(0, 200));
{ const up = String(keepUp);
  ok('۸.۴ ytUploadOne_ همان را می‌رساند، و هر سه درخواستِ رندر «در راه»اند', /res\.soon = !!vmr\.soon/.test(up) && (up.match(/res\.rendering = true/g) || []).length === 3 && /cu\.waiting\) \{ res\.waiting = true; res\.soon = true;/.test(up)); }

console.log('=== ۹) هر «منتظر» یک نوبتِ بعدی دارد ===');
{ const src27 = String(ytUploadOne_), bits = src27.split('res.waiting = true').slice(1);
  /* یا خودِ موتور زود ادامه می‌دهد (soon)، یا رندر در راه است (rendering)، یا علتش این‌جا به نام آمده که چرا ادامه نمی‌خواهد. */
  const known = ['قسمت هنوز در ساخت است', "CFG.YT_HOLD_WHY", 'scn.why ||', 'صحنهٔ مصور نشد — ویدئوی ساده منتشر نمی‌شود', 'تصویرهای این قسمت کامل نشده'];
  const bad = bits.filter(b => { const h = b.slice(0, 330); return !/^;( res\.held = true;)? res\.(soon|rendering) = /.test(h) && !known.some(k => h.indexOf(k) !== -1); });
  ok('۹.۱ هیچ انتظاری در ytUploadOne_ بی نوبتِ بعدی نیست (' + bits.length + ' انتظار)', bits.length >= 14 && bad.length === 0, bad.map(b => b.slice(0, 120)).join(' ## ')); }
{ global.DriveApp = DRIVE0; const fv = DriveApp.__register('F122S', 'قسمت ۱۲۲');
  fv.createFile('_episode.json', JSON.stringify({ ep: { title: 'x', sections: [{ heading: 'یک', narration: 'متن.' }], outro: '' }, items: [{ id: 'A', kind: 'text', cat: 'علمی و آموزشی' }] }), 'application/json');
  const kW = global.ytSciSrcWhy_, kG = global.geminiText_; global.ytSciSrcWhy_ = () => ''; global.geminiText_ = () => null;
  const un = quiet(); let q; try { q = ytUploadOne_(Object.assign({}, it122, { folderId: 'F122S' }), hub, {}); } catch (e) { q = { err: e.message }; } finally { un(); global.ytSciSrcWhy_ = kW; global.geminiText_ = kG; }
  ok('۹.۲ داورِ علمی‌بودن جواب نداد (نخستین درِ ۱۲۲) ⇒ منتظر با ادامهٔ زود، نه دو ساعت و نه کنارگذاشتن', q.waiting === true && q.soon === true && /علمی/.test(q.why) && ytDueList_ !== null, JSON.stringify(q).slice(0, 200)); }
{ const srcB = String(lvScenesBuild_); ok('۹.۳ قفلِ جامانده از اجرای کشته‌شدهٔ صحنه‌ها ⇒ ادامه گذاشته می‌شود', /صحنه‌ها را می‌سازد'; lvSceneMoreArm_\(\); return out;/.test(srcB)); }

console.log('=== ۴) سیم ===');
const s21 = fs.readFileSync('src/21_SelfUpdate.gs', 'utf8');
ok('۴.۱ سیاههٔ شبانه دیگر هر انتظاری را «منتظرِ ویدئو» نمی‌نامد و علت را می‌نویسد', !/' منتظرِ ویدئو، '/.test(s21) && /yr\.notes\.slice\(0, 3\)/.test(s21));
global.Date = RealDate;
summary();
