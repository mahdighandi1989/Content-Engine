/* ══ آزمونِ ۲۲.۹ — بازکردنِ embed برای ۳۱۱ ویدئوی عمومیِ پیشین، و «۱۳۰ همین‌طور بماند» ══
 * تصمیمِ صاحبِ برنامه (۲۵ دسامبر): «embed برای هر ۳۱۱ ویدیوی عمومیِ قبلی … باز شود — عملیات دسته‌ای از راه خود موتور»، و خطِ قرمزش:
 * ویدئوی خصوصی دست نخورد. بدلِ یوتیوب همان قاعدهٔ مستندِ `videos.update` را دارد (خانه‌ای که نیاید برمی‌گردد؛ `privacyStatus` اگر
 * نیاید می‌ماند)، پس آزمون وضعِ نهاییِ هر ویدئو را می‌سنجد. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const { Spread } = require('./lib/mock.js');
const quiet = fn => { const o = console.log; console.log = () => {}; try { return fn(); } finally { console.log = o; } };

/* ── بدلِ یوتیوب ── */
let V = {}, UP = [], calls = { list: 0, update: 0, items: 0 }, onUpdate = null, onList = null;
const put = (id, privacy, embed, extra) => { V[id] = { status: Object.assign({ uploadStatus: 'processed', privacyStatus: privacy, embeddable: embed, publicStatsViewable: false, license: 'youtube', madeForKids: false, selfDeclaredMadeForKids: false }, extra || {}) }; };
const YTM = {
  Videos: {
    list: (part, q) => { calls.list++; const ids = String(q.id).split(','); if (ids.length > 50) throw new Error('بیش از ۵۰ شناسه'); if (onList) onList(ids);
      return { items: ids.filter(x => V[x]).map(x => ({ id: x, status: Object.assign({}, V[x].status) })) }; },
    update: (b, part) => { calls.update++; UP.push(JSON.parse(JSON.stringify({ b, part }))); if (onUpdate) onUpdate(b);
      const v = V[b.id]; if (!v) throw new Error('videoNotFound'); const s = b.status || {}, o = v.status;
      v.status = Object.assign({}, o, { privacyStatus: s.privacyStatus || o.privacyStatus, embeddable: s.embeddable === true, publicStatsViewable: s.publicStatsViewable === true, license: s.license || 'youtube' });
      return { id: b.id, status: Object.assign({}, v.status) }; } },
  Channels: { list: () => ({ items: [{ id: 'UC', contentDetails: { relatedPlaylists: { uploads: 'UU' } } }] }) },
  PlaylistItems: { list: (part, q) => { calls.items++; const all = Object.keys(V), at = Number(q.pageToken || 0);
    return { items: all.slice(at, at + 50).map(x => ({ contentDetails: { videoId: x } })), nextPageToken: at + 50 < all.length ? String(at + 50) : '' }; } },
  Playlists: { list: () => ({ items: [] }) }, Thumbnails: { set: () => ({}) } };
global.YouTube = YTM; global.ytSvc_ = () => YTM; global.ytOn_ = () => true;

const hub = new Spread('هاب-۲۲۹'); global.__SS = { [CFG.HUB_ID || 'HUB']: hub }; global.getHub_ = () => hub; global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS); ensureTab_(hub, CFG.YT_TAB, YT_HEADERS);
const FILE = JSON.parse(fs.readFileSync('docs/yt-embed.json', 'utf8')); let RAW = FILE, HTTP = 200;
const fetch0 = UrlFetchApp.fetch;
UrlFetchApp.fetch = (u, o) => /yt-embed\.json/.test(u) ? { getResponseCode: () => HTTP, getContentText: () => JSON.stringify(RAW) } : fetch0.call(UrlFetchApp, u, o);
let LOG = []; global.logLine_ = s => { LOG.push(String(s)); };
const day = () => String(ytQuota_().day);
const reset = (raw, quota) => { V = {}; UP = []; calls = { list: 0, update: 0, items: 0 }; onUpdate = onList = null; RAW = raw || FILE; HTTP = 200; YT_EMBED_IDS_ = null; YT_PRIV_SEEN_ = {}; LOG = [];
  delete global.__PROPS[PK.YT_EMBED]; delete global.__PROPS[PK.YT_OWNER_PRIVATE]; delete global.__PROPS[PK.MAIL_QUEUE];
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify(Object.assign({ day: day(), units: 0, uploads: 0, blocked: '' }, quota || {})); };
const fresh = () => { UP = []; calls = { list: 0, update: 0, items: 0 }; YT_PRIV_SEEN_ = {}; YT_EMBED_IDS_ = null; LOG = []; };
const nextDay = () => { global.__PROPS[PK.YT_QUOTA] = JSON.stringify({ day: '2000-01-01', units: 8999, uploads: 1, embed: 8000, embedOff: 'x' }); const s = ytEmbedState_(); if (s.chan) { s.chan.day = 'دیروز'; ytEmbedSave_(s); } fresh(); };
const tick = ms => quiet(() => ytEmbedTick_(ms || 200000));
const idOf = i => ('vid' + String(i).padStart(8, '0'));
const isOpen = id => V[id].status.embeddable === true;

console.log('=== ۰) فهرستِ گیت‌هاب ===');
const ALL = FILE.episodes.concat(FILE.shorts);
ok('۰.۱ ۳۱۱ شناسهٔ یکتا و درست (۱۶۸ قسمت، ۱۴۳ شورتز)', ALL.length === 311 && new Set(ALL).size === 311 && FILE.episodes.length === 168 && FILE.shorts.length === 143 && ALL.every(x => /^[\w-]{11}$/.test(x)));
ok('۰.۲ ویدئوی معیوبِ ۱۲۹ که صاحبِ برنامه خصوصی کرده در آن نیست', ALL.indexOf('7xHfw8hlglM') === -1 && (CFG.YT_OWNER_PRIVATE || []).every(v => ALL.indexOf(v) === -1));
ok('۰.۳ تصمیمِ او و روزِ شمارش در خودِ فایل هست', /۳۱۱/.test(FILE.decision) && /۲۰۲۶-۱۲-۲۵/.test(FILE.decision) && /۵۳۴/.test(FILE.counted));

console.log('=== ۱) همهٔ ۳۱۱، با سهمیهٔ امروز و فردا ===');
reset(FILE, { units: 3561, uploads: 2 });
ALL.forEach(v => put(v, 'public', false));
for (let i = 0; i < 223; i++) put(idOf(i), 'public', true, { publicStatsViewable: true });      // ویدئوهای خودِ صاحبِ کانال
put('NEWCLOSED01', 'public', false); put('HISPRIVATE1', 'private', false); put('7xHfw8hlglM', 'private', false);
const before = JSON.parse(JSON.stringify(V));
const r1 = tick(); let st = ytEmbedStatus_(); let q = ytQuota_();
ok('۱.۱ روزِ اول ۱۵۰ تا ۱۶۵ ویدئو باز شد و کار با علتِ سهمیه ایستاد', r1.opened >= 150 && r1.opened <= 165 && ALL.filter(isOpen).length === r1.opened && /سهمِ امروز/.test(r1.why) && r1.more === false, JSON.stringify(r1));
ok('۱.۲ خرجِ واقعیِ روز (بی آپلود) از سقفِ این کار نگذشت', q.units - 2 * 1600 + q.embed <= CFG.YT_EMBED_UNITS, JSON.stringify(q));
ok('۱.۳ انتشارِ همان روز بسته نشد: شمارندهٔ اصلی جز یک خواندنِ کانال دست نخورد', q.units === 3562 && !q.blocked && ytQuotaTake_(1600, true) === true, JSON.stringify(q));
ok('۱.۴ نخستین ویدئو (قدیمی‌ترین شورتز) تنها رفت و پیش و پس از آن در سیاهه ثبت شد', LOG.some(x => x.indexOf('نمونهٔ اول ' + ALL[310]) !== -1 && /پیش: .*"embeddable":false.*پس: .*"embeddable":true/.test(x)), LOG.filter(x => /نمونه/.test(x)).join('|').slice(0, 300));
ok('۱.۵ وضعیت: باز و مانده و شمارشِ کلِ کانال', st.n === 311 && st.open === r1.opened && st.closed === 311 - r1.opened && !st.doneAt && st.channel.pub === 535 && st.channel.open === 223 + r1.opened && st.channel.closed === 312 - r1.opened, JSON.stringify(st).slice(0, 400));
fresh(); const idle = tick();
ok('۱.۶ دورِ بعدیِ همان روز هیچ درخواستی به یوتیوب نمی‌فرستد و سطرِ تکراری نمی‌نویسد', calls.list + calls.update + calls.items === 0 && !LOG.length && idle.opened === 0 && !idle.more, JSON.stringify([calls, LOG]));
nextDay(); const r2 = tick(); st = ytEmbedStatus_();
ok('۱.۷ روزِ دوم بقیه باز شد و «تمام شد» ثبت شد', r2.opened === 311 - r1.opened && ALL.every(isOpen) && !!st.doneAt && st.open === 311 && st.closed === 0 && !st.failed.length, JSON.stringify(r2) + st.line);
ok('۱.۸ شمارشِ پایانیِ کانال: ۵۳۵ عمومی، ۵۳۴ باز، و همان یکی که در فهرست نیست به نام', st.channel.open === 534 && st.channel.closed === 1 && st.channel.ids[0] === 'NEWCLOSED01' && /۳۱۱ از ۳۱۱/.test(st.line) && /۵۳۴ باز/.test(st.line), st.line);
ok('۱.۹ خبرِ پایان یک بار به ایمیلِ روزانه رفت', mailQueueRead_().filter(m => m.kind === 'yt-embed').length === 1);
const same = id => { const a = Object.assign({}, before[id].status), b = Object.assign({}, V[id].status); if (ALL.indexOf(id) !== -1) { delete a.embeddable; delete b.embeddable; } return JSON.stringify(a) === JSON.stringify(b); };
ok('۱.۱۰ جز embedِ همان ۳۱۱ ویدئو، هیچ خانهٔ هیچ ویدئویی عوض نشد', Object.keys(V).every(same), Object.keys(V).filter(x => !same(x)).slice(0, 5).join(' '));
nextDay(); V[ALL[5]].status.embeddable = false; const r3 = tick(); st = ytEmbedStatus_();
ok('۱.۱۱ پس از پایان فقط شمارش: ویدئویی که صاحبِ کانال بعداً ببندد باز نمی‌شود، ولی دیده می‌شود', calls.update === 0 && !isOpen(ALL[5]) && st.channel.closed === 2 && st.channel.ids.indexOf(ALL[5]) !== -1 && r3.opened === 0, st.line);
fresh(); tick();
ok('۱.۱۲ و شمارش روزی یک بار است', calls.list + calls.items === 0);

console.log('=== ۲) آنچه نباید دست بخورد ===');
const small = n => ({ episodes: Array.from({ length: n }, (_, i) => idOf(i)), shorts: [] });
reset(small(8)); for (let i = 0; i < 8; i++) put(idOf(i), 'public', false);
put(idOf(1), 'private', false); put(idOf(2), 'unlisted', false); put(idOf(3), 'public', true, { publicStatsViewable: true }); put(idOf(4), 'public', false, { license: 'creativeCommon', publicStatsViewable: true }); delete V[idOf(5)];
const own0 = CFG.YT_OWNER_PRIVATE; CFG.YT_OWNER_PRIVATE = own0.concat([idOf(6)]);
let seen = 0; onList = ids => { if (ids.length < 8 && ids.indexOf(idOf(7)) !== -1 && !seen++) V[idOf(7)].status.privacyStatus = 'private'; };       // میانِ دو خواندن خصوصی شد
tick(); st = ytEmbedStatus_();
const touched = UP.map(x => x.b.id);
ok('۲.۱ خصوصی، فهرست‌نشده، ازپیش‌باز، پاک‌شده، و فهرستِ خصوصیِ مالک: هیچ درخواستی نرفت', [1, 2, 3, 5, 6].every(i => touched.indexOf(idOf(i)) === -1), touched.join(' '));
ok('۲.۲ ویدئویی که میانِ دو خواندن خصوصی شد هم دست نخورد', touched.indexOf(idOf(7)) === -1 && V[idOf(7)].status.privacyStatus === 'private');
ok('۲.۳ فقط دو ویدئوی عمومی و بسته باز شدند', touched.slice().sort().join() === [idOf(0), idOf(4)].join() && isOpen(idOf(0)) && isOpen(idOf(4)), touched.join(' '));
ok('۲.۴ هیچ درخواستی وضعِ عمومی/خصوصی یا «برای کودکان» را نمی‌فرستد', UP.every(x => x.part === 'status' && !('privacyStatus' in x.b.status) && !('selfDeclaredMadeForKids' in x.b.status) && Object.keys(x.b).sort().join() === 'id,status'), JSON.stringify(UP[0]));
ok('۲.۵ مجوز و آمارِ هر ویدئو همان ماند', V[idOf(4)].status.license === 'creativeCommon' && V[idOf(4)].status.publicStatsViewable === true && V[idOf(0)].status.publicStatsViewable === false);
ok('۲.۶ «دیگر عمومی نیست» و «یوتیوب برنگرداند» جدا در خط‌اند، و ردیفِ فهرستِ مالک با علت', st.notPublic === 3 && /۳ دیگر عمومی نیست/.test(st.line) && st.gone === 1 && st.line.indexOf('۱ را یوتیوب برنگرداند (پاک‌شده؟): ' + idOf(5)) !== -1 && st.failed.length === 1 && st.failed[0].id === idOf(6) && /خصوصیِ صاحبِ کانال/.test(st.failed[0].why), JSON.stringify(st).slice(0, 500));
CFG.YT_OWNER_PRIVATE = own0;

console.log('=== ۳) نمونهٔ اول چیزِ دیگری را عوض کند ⇒ همه‌چیز می‌ایستد ===');
reset(small(30)); for (let i = 0; i < 30; i++) put(idOf(i), 'public', false);
const up0 = YTM.Videos.update; YTM.Videos.update = (b, p) => { const r = up0(b, p); V[b.id].status.privacyStatus = 'unlisted'; r.status.privacyStatus = 'unlisted'; return r; };
tick(); st = ytEmbedStatus_();
ok('۳.۱ فقط همان یکی رفت', calls.update === 1 && !st.canary && /privacyStatus/.test(st.stop), st.stop);
const rep = hub.getSheetByName(CFG.REPORT_TAB)._d.map(r => r.join('|')).filter(x => /بازکردنِ embed ایستاد/.test(x));
ok('۳.۲ یافتهٔ «جدی» با نشانیِ همان ویدئو ثبت شد', rep.length === 1 && /جدی/.test(rep[0]) && rep[0].indexOf('watch?v=' + idOf(29)) !== -1, rep.join('').slice(0, 300));
fresh(); nextDay(); tick(); st = ytEmbedStatus_();
ok('۳.۳ روزِ بعد هم خودش راه نمی‌افتد و خط و ایراد می‌گویند چرا', calls.update === 0 && /ایستاد/.test(st.line) && /ایستاد/.test(st.problem), st.problem);
YTM.Videos.update = up0;

console.log('=== ۴) خطاهای یوتیوب ===');
reset(small(40)); for (let i = 0; i < 40; i++) put(idOf(i), 'public', false);
onUpdate = () => { if (calls.update === 15) throw new Error('GoogleJsonResponseException: API call to youtube.videos.update failed with error: The request cannot be completed because you have exceeded your <a href="/youtube/v3/getting-started#quota">quota</a>.'); };
let r = tick(), s0 = null; st = ytEmbedStatus_();
ok('۴.۱ سهمیهٔ واقعی پر شد: همان‌جا ایستاد، ۱۴ تا ثبت شد', r.opened === 14 && calls.update === 15 && !r.more && /۴۰۳/.test(st.why) && st.open === 14 && !st.stop, JSON.stringify(r));
onUpdate = null; fresh(); tick();
ok('۴.۲ تا ریست هیچ درخواستِ دیگری نمی‌رود، ولی انتشار آزاد است', calls.list + calls.update + calls.items === 0 && ytQuotaTake_(50) === true);
nextDay(); r = tick(); ok('۴.۳ پس از ریست تمام شد', r.opened === 26 && !!ytEmbedStatus_().doneAt, JSON.stringify(r));

reset(small(40)); for (let i = 0; i < 40; i++) put(idOf(i), 'public', false);
onUpdate = () => { if (calls.update === 8) throw new Error("Quota exceeded for quota metric 'Queries' and limit 'Queries per minute' of service 'youtube.googleapis.com'"); };
r = tick(); ok('۴.۴ «آهسته‌تر» روز را نمی‌بندد؛ چند دقیقهٔ دیگر ادامه', r.more === true && !ytQuota_().embedOff && r.opened === 7, JSON.stringify(r));
onUpdate = null; fresh(); r = tick(); ok('۴.۵ و دورِ بعد تمام شد', r.opened === 33 && !!ytEmbedStatus_().doneAt);

reset(small(12)); for (let i = 0; i < 12; i++) put(idOf(i), 'public', false);
onUpdate = b => { if (b.id === idOf(3)) throw new Error('forbidden: دسترسی ندارد'); };
tick(); fresh(); tick(); fresh(); tick(); st = ytEmbedStatus_();
ok('۴.۶ ویدئویی که سه بار نشد کنار می‌رود، بقیه تمام می‌شوند و نامش با علت می‌آید', st.doneAt && st.open === 11 && st.failed.length === 1 && st.failed[0].id === idOf(3) && /دسترسی/.test(st.problem), st.line + ' / ' + st.problem);

reset(small(12)); for (let i = 0; i < 12; i++) put(idOf(i), 'public', false);
onUpdate = () => { throw new Error('backendError'); };
tick(); ok('۴.۷ سه خطای پیاپی دور را می‌بندد', calls.update === 3 && /سه خطای پیاپی/.test(ytEmbedStatus_().why), JSON.stringify(calls));

reset(small(160)); for (let i = 0; i < 160; i++) put(idOf(i), 'public', false);
onUpdate = b => { if (Number(b.id.slice(3)) % 2) throw new Error('forbidden: ' + 'علتِ بلند '.repeat(20)); };
tick(); ok('۴.۷-ب هشتاد ناموفقِ پراکنده هم دفتر را از جا نمی‌اندازد', ytEmbedState_().open === 80 && Buffer.byteLength(global.__PROPS[PK.YT_EMBED]) < 9000 && ytEmbedState_().fail[idOf(151)].n === 1, String(Buffer.byteLength(global.__PROPS[PK.YT_EMBED])));

reset(small(12)); HTTP = 404; for (let i = 0; i < 12; i++) put(idOf(i), 'public', false);
tick(); st = ytEmbedStatus_(); ok('۴.۸ فهرست نیامد ⇒ هیچ ویدئویی دست نمی‌خورد و علتش گفته می‌شود', calls.update === 0 && /فهرست از گیت‌هاب نیامد \(404\)/.test(st.line), st.line);

console.log('=== ۴-ب) جوابِ ناقصِ یوتیوب «تمام شد» نیست ===');
reset(small(60)); for (let i = 0; i < 60; i++) put(idOf(i), 'public', false);
const list0 = YTM.Videos.list; YTM.Videos.list = (p, q) => { calls.list++; return { items: [] }; };
tick(); st = ytEmbedStatus_();
ok('۴ب.۱ فهرستِ خالی: نه تمام، نه شمارشِ صفرِ کانال، و علت گفته می‌شود', calls.update === 0 && !st.doneAt && !st.channel && /۶۰|60/.test(st.why) && /برنگرداند/.test(st.why), JSON.stringify(st).slice(0, 300));
YTM.Videos.list = list0; fresh(); r = tick(); ok('۴ب.۲ و دورِ بعد کار از نو انجام شد', r.opened === 60 && !!ytEmbedStatus_().doneAt, JSON.stringify(r));
reset(small(21)); for (let i = 0; i < 21; i++) put(idOf(i), 'public', i < 20, {});
s0 = ytEmbedState_(); s0.canary = { id: 'x', at: 'y' }; ytEmbedSave_(s0); let once = 0;
YTM.Videos.list = (p, q) => { const n = String(q.id).split(',').length; if (n === 1 && !once++) { calls.list++; return { items: [] }; } return list0(p, q); };
r = tick(); YTM.Videos.list = list0; st = ytEmbedStatus_();
ok('۴ب.۳ ویدئویی که جوابِ خواندنش نیامد، «تمام» شمرده نمی‌شود', !st.doneAt && st.closed === 1 && r.more === true, JSON.stringify([r, st.why]));
fresh(); tick(); ok('۴ب.۴ و دورِ بعد باز شد', !!ytEmbedStatus_().doneAt && isOpen(idOf(20)));

console.log('=== ۵) وقتِ دور ===');
reset(small(25)); for (let i = 0; i < 25; i++) put(idOf(i), 'public', false);
const now0 = Date.now; let clock = now0(); const D0 = Date; class DT extends D0 { constructor(...a) { if (a.length) super(...a); else super(clock); } static now() { return clock; } }
global.Date = DT; onUpdate = () => { clock += 4000; };
r = tick(60000); global.Date = D0;
ok('۵.۱ وقت که کم شد می‌ایستد، «ادامه دارد» می‌گوید و شمارش ثبت است', r.more === true && r.opened > 0 && r.opened < 25 && ytEmbedStatus_().open === r.opened && !ytEmbedStatus_().channel, JSON.stringify(r));
onUpdate = null; fresh(); r = tick(); ok('۵.۲ دورِ بعد از همان‌جا', ALL.length && !!ytEmbedStatus_().doneAt && ytEmbedStatus_().open === 25);

console.log('=== ۶) سیم‌ها ===');
const src = fs.readFileSync('src/27_YouTube.gs', 'utf8'), body = n => { const a = src.indexOf('function ' + n + '('); return src.slice(a, src.indexOf('\nfunction ', a + 10)); };
ok('۶.۱ دورِ انتشار صدایش می‌زند، پس از انتشار، و دورِ بعد را می‌گذارد', /if \(ytEmbedTick_\(left\(\) - 25000\)\.more\) out\.soon = true;/.test(body('ytTick_')) && body('ytTick_').indexOf('ytEmbedTick_') > body('ytTick_').indexOf('ytRunDue_('));
const ys = quiet(() => ytStatus_()); ok('۶.۲ در `_STATUS.youtube.embedOpen`', ys.embedOpen && ys.embedOpen.open === 25 && /embed/.test(ys.embedOpen.line), JSON.stringify(ys.embedOpen).slice(0, 200));
let P = [], N = []; quiet(() => ytHealth_(P, N)); ok('۶.۳ خطش در ایمیلِ روزانه می‌آید', N.some(x => /پخش در سایت‌های دیگر/.test(String(x))), N.filter(x => /embed/.test(x)).join('|').slice(0, 200));
s0 = ytEmbedState_(); s0.doneAt = Utilities.formatDate(new Date(new Date().getTime() - 8 * 86400000), 'Asia/Dubai', 'yyyy-MM-dd HH:mm:ss'); ytEmbedSave_(s0); P = []; N = []; quiet(() => ytHealth_(P, N)); ok('۶.۴ و یک هفته پس از پایان ساکت می‌شود', !N.some(x => /پخش در سایت‌های دیگر/.test(String(x))));
CFG.YT_EMBED_OPEN = false; fresh(); tick(); ok('۶.۵ کلیدِ خاموش هیچ کاری نمی‌کند', calls.list + calls.update === 0 && ytEmbedStatus_() === null); CFG.YT_EMBED_OPEN = true;
ok('۶.۶ بدنهٔ عمومی‌کردنِ عادی عوض نشده', JSON.stringify(ytStatusBody_('public')) === '{"privacyStatus":"public","selfDeclaredMadeForKids":false,"embeddable":true,"publicStatsViewable":true}');

console.log('=== ۷) «قسمتِ ۱۳۰ همین‌طور می‌ماند» ===');
const auto0 = ytSceneRepairList_; global.ytSceneRepairList_ = () => ({ 'special:130': { tag: 'auto', auto: true, why: 'کارت' }, 'special:131': { tag: 'auto', auto: true, why: 'کارت' } });
UrlFetchApp.fetch = (u, o) => /yt-replace\.json/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ replace: { 'special:130': { tag: 'x1', why: 'دستی' }, 'special:96': { tag: 'x2', why: 'دستی' } }, 'special:130': 'x1', 'special:96': 'x2', items: { 'special:130': 'x1', 'special:96': 'x2' } }) } : fetch0.call(UrlFetchApp, u, o);
YT_REPLACE_ = null; let rl = quiet(() => ytReplaceList_());
ok('۷.۱ نه ترمیمِ خودکار و نه فهرستِ دستی ۱۳۰ را به جایگزینی نمی‌برد؛ بقیه سرِ جایشان', !rl['special:130'] && !!rl['special:131'], Object.keys(rl).join(' '));
const keep0 = CFG.YT_KEEP; CFG.YT_KEEP = {}; YT_REPLACE_ = null; rl = quiet(() => ytReplaceList_());
ok('۷.۲ (بی این تصمیم، همان فهرست ۱۳۰ را می‌بُرد — پس سد واقعی است)', !!rl['special:130']); CFG.YT_KEEP = keep0; YT_REPLACE_ = null;
ok('۷.۳ تصمیم با تاریخ در `_STATUS.youtube.keep`', (quiet(() => ytStatus_()).keep || []).some(x => x.key === 'special:130' && /۲۵ دسامبر ۲۰۲۶/.test(x.why)));
global.ytSceneRepairList_ = auto0;

summary('۲۲.۹');
