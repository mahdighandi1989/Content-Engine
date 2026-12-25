/* ══ آزمونِ ۲۳.۱ — شمارِ «کلِ کانال» با شمارِ خودِ یوتیوب سنجیده می‌شود ══
 * ۲۵ دسامبر: `_STATUS.youtube.embedOpen.channel` نوشت «۵۰۱ ویدئوی عمومی، ۱۳۵ بسته» و کانال از بیرون ۵۳۴ و ۱۵۰ بود. صاحبِ برنامه گفته بود
 * «شمار ویدیوهای embed-باز را راستی‌آزمایی و در _STATUS … ثبت کن». بدلِ یوتیوب این‌جا همان می‌کند که یوتیوب کرد: صفحه‌های «آپلودها» با
 * تکرار و جاافتادگی. روی ۲۳.۰ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const { Spread } = require('./lib/mock.js');
const quiet = fn => { const o = console.log; console.log = () => {}; try { return fn(); } finally { console.log = o; } };

let V = {}, ORDER = [], calls = { list: 0, items: 0, update: 0 }, leak = () => [], stats = null;
const put = (id, privacy, embed) => { V[id] = { privacyStatus: privacy, embeddable: embed, publicStatsViewable: true, license: 'youtube' }; ORDER.push(id); };
const YTM = {
  Videos: { list: (p, q) => { calls.list++; const ids = String(q.id).split(','); if (ids.length > 50) throw new Error('بیش از ۵۰ شناسه');
              return { items: ids.filter(x => V[x]).map(x => ({ id: x, status: Object.assign({}, V[x]) })) }; },
            update: () => { calls.update++; throw new Error('شمارش نباید چیزی بنویسد'); } },
  Channels: { list: () => ({ items: [Object.assign({ id: 'UC', contentDetails: { relatedPlaylists: { uploads: 'UU' } } }, stats === null ? {} : { statistics: { videoCount: String(stats) } })] }) },
  /* جاافتاده‌ها در فهرست نیستند و جایشان تکرارِ ویدئوی قبلی می‌آید — شمارِ صفحه‌ها همان می‌ماند. */
  PlaylistItems: { list: (p, q) => { calls.items++; const gone = {}; leak(Number(q.maxResults)).forEach(v => { gone[v] = 1; });
    const at = Number(q.pageToken || 0), n = Number(q.maxResults), all = ORDER.map((v, i) => gone[v] ? ORDER[Math.max(0, i - 1)] : v).map((v, i, a) => gone[v] ? ORDER.find(x => !gone[x]) : v);
    return { items: all.slice(at, at + n).map(x => ({ contentDetails: { videoId: x } })), nextPageToken: at + n < all.length ? String(at + n) : '' }; } },
  Playlists: { list: () => ({ items: [] }) }, Thumbnails: { set: () => ({}) } };
global.YouTube = YTM; global.ytSvc_ = () => YTM; global.ytOn_ = () => true;
const hub = new Spread('هاب-۲۳۱'); global.__SS = { [CFG.HUB_ID || 'HUB']: hub }; global.getHub_ = () => hub; global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS); ensureTab_(hub, CFG.YT_TAB, YT_HEADERS);
const FILE = JSON.parse(fs.readFileSync('docs/yt-embed.json', 'utf8')), ALL = FILE.episodes.concat(FILE.shorts);
const fetch0 = UrlFetchApp.fetch;
UrlFetchApp.fetch = (u, o) => /yt-embed\.json/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(FILE) } : fetch0.call(UrlFetchApp, u, o);
let LOG = []; global.logLine_ = s => { LOG.push(String(s)); };
const idOf = i => 'vid' + String(i).padStart(8, '0');
/* کانالِ واقعیِ ۲۵ دسامبر: ۳۱۱ ویدئوی فهرست (۱۶۱ باز)، ۲۲۳ ویدئوی خودِ صاحبِ کانال، و خصوصی‌ها در میانشان. */
const build = () => { V = {}; ORDER = []; ALL.forEach((v, i) => { put(v, 'public', i >= 150); if (i % 2) put(idOf(i), i < 300 ? 'private' : 'public', true); }); for (let i = 400; i < 400 + 223 - 5; i++) put(idOf(i), 'public', true); };
const count = (quota) => { calls = { list: 0, items: 0, update: 0 }; LOG = []; YT_EMBED_IDS_ = null; YT_PRIV_SEEN_ = {};
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify(Object.assign({ day: String(ytQuota_().day), units: 0, uploads: 0, blocked: '' }, quota || {}));
  global.__PROPS[PK.YT_EMBED] = JSON.stringify({ n: 311, open: 161, closed: 150, from: nowStr_(), doneAt: '', at: nowStr_(), canary: { id: 'x', at: 'y' }, stop: 'آزمون: فقط شمارش' });
  quiet(() => ytEmbedTick_(200000)); return ytEmbedStatus_(); };
build();
const pubN = Object.keys(V).filter(k => V[k].privacyStatus === 'public').length, pages = n => Math.ceil(ORDER.length / n);
ok('۰ کانالِ ساختگی همان شمارِ واقعی را دارد: ۵۳۴ عمومی، ۳۸۴ باز، ۱۵۰ بسته', pubN === 534 && Object.keys(V).filter(k => V[k].privacyStatus === 'public' && V[k].embeddable).length === 384, String(pubN));

/* دفترِ واقعیِ ۲۵ دسامبر ۱۶:۵۹، با شمارشِ ناقصِ ۲۲.۹ — تا دورِ بعدی (فردا ظهر) ایمیلِ ۱۰ صبح از همین ساخته می‌شود. */
global.__PROPS[PK.YT_EMBED] = JSON.stringify({ n: 311, open: 161, closed: 150, other: 0, gone: 0, fail: {}, from: nowStr_(), at: nowStr_(), why: 'سهمِ امروز از سهمیهٔ یوتیوب پر شد؛ پس از ریستِ ۱۲:۰۰ِ دبی ادامه می‌یابد',
  canary: { id: 'DGuIOiyI8IA', at: '2026-12-25 16:57' }, chan: { at: '2026-12-25 16:59', pub: 501, open: 366, closed: 135, ids: ['YaW2S77Vhzo'], day: '2026-12-25' } });
const s22 = ytEmbedStatus_();
ok('۰.۱ عددِ ناقصِ ۲۲.۹ دیگر نه در خط می‌آید نه در `_STATUS`، ولی پیشرفتِ کار می‌ماند', s22.channel === null && !/۵۰۱|کلِ کانال/.test(s22.line) && /۱۶۱ از ۳۱۱ ویدئوی پیشین باز است، ۱۵۰ مانده/.test(s22.line), s22.line);
const ours = ALL.slice(60, 75), his = []; for (let i = 420; i < 438; i++) his.push(idOf(i));
stats = 534; leak = () => []; let st = count();
ok('۱.۱ فهرستِ سالم: یک دور بس است و عددها درست‌اند', st.channel.pub === 534 && st.channel.open === 384 && st.channel.closed === 150 && calls.items === pages(50), JSON.stringify([st.channel, calls]));
leak = size => size === 50 ? ours.concat(his) : []; st = count();
ok('۱.۲ همان جاافتادگیِ ۲۵ دسامبر (۱۵ از فهرستِ ما، ۱۸ از ویدئوهای او): شمارِ کامل با دورِ دوم', st.channel.pub === 534 && st.channel.open === 384 && st.channel.closed === 150 && calls.items === pages(50) + pages(43), JSON.stringify([st.channel, calls]));
ok('۱.۳ هر دو عدد در سطرِ وضعیت‌اند', /۵۳۴ ویدئوی عمومی \(شمارِ خودِ یوتیوب ۵۳۴\)، ۳۸۴ باز و ۱۵۰ بسته/.test(st.line), st.line);
leak = () => ours.concat(his); st = count();
ok('۱.۴ جاافتاده در هر دو دور: بسته‌های فهرستِ خودمان باز هم کامل شمرده می‌شوند و کسری پنهان نیست', st.channel.closed === 150 && st.channel.pub === 516 && /۵۱۶ ویدئوی عمومی \(شمارِ خودِ یوتیوب ۵۳۴\)/.test(st.line), st.line);
ok('۱.۵ خصوصی شمرده نمی‌شود و هیچ چیزی نوشته نمی‌شود', calls.update === 0 && !st.channel.ids.some(v => V[v].privacyStatus !== 'public'));

for (let i = 1000; i < 1300; i++) put(idOf(i), 'private', true);        // اندازهٔ واقعیِ فهرست: خودِ شمارش ۳۹ واحد شد
leak = size => size === 50 ? his : []; st = count({ embed: CFG.YT_EMBED_UNITS - 50 });
ok('۲.۱ سهمیه وسطِ دورِ دوم تمام شد ⇒ شمارِ دورِ اول می‌ماند، نه هیچ', !!st.channel && st.channel.pub === 516 && st.channel.total === 534 && calls.items > pages(50) && calls.items < pages(50) + pages(43), JSON.stringify([st.channel, calls]));
st = count({ embed: CFG.YT_EMBED_UNITS - (1 + pages(50) + Math.ceil((ORDER.length - his.length) / 50) + pages(43)) });      // ۱ = خواندنِ کانال
ok('۲.۱-ب و اگر سرِ خواندنِ وضعِ تازه‌پیداشده‌ها تمام شد هم همان', !!st.channel && st.channel.pub === 516 && calls.items === pages(50) + pages(43), JSON.stringify([st.channel, calls]));
st = count({ embed: CFG.YT_EMBED_UNITS - 30 });
ok('۲.۲ سهمِ کم ⇒ شمارشِ نیمه‌کاره شروع نمی‌شود', !st.channel && calls.items === 0, JSON.stringify(calls));
stats = null; leak = size => size === 50 ? his : []; st = count();
ok('۲.۳ یوتیوب شمارِ خودش را نگفت ⇒ یک دور، بی ادعای دوم', st.channel.pub === 516 && calls.items === pages(50) && !/شمارِ خودِ یوتیوب/.test(st.line), st.line);
stats = 530; leak = () => []; st = count();
ok('۲.۴ شمارِ یوتیوب عقب‌تر از ما ⇒ دورِ بیهوده نمی‌رود', st.channel.pub === 534 && calls.items === pages(50));

/* ── جوابِ «وضع» ناقص آمد ── */
const list0 = YTM.Videos.list;
const drop = (set, times) => { const n = {}; YTM.Videos.list = (p, q) => { const r = list0(p, q); r.items = r.items.filter(x => set.indexOf(x.id) === -1 || (n[x.id] = (n[x.id] || 0) + 1) > times); return r; }; };
stats = null; drop(ours.concat(his), 1); st = count(); YTM.Videos.list = list0;
ok('۳.۱ ۳۳ ویدئو در جوابِ اول نبود ⇒ همان دم دوباره پرسیده و شمرده شد', st.channel.pub === 534 && st.channel.closed === 150 && st.channel.read === st.channel.seen, JSON.stringify([st.channel, calls]));
stats = 534; drop(his, 99); st = count(); YTM.Videos.list = list0;
ok('۳.۲ هرگز نیامد ⇒ کسری در خودِ عددها هست (فهرست ۱۸ تا بیش از جواب)', st.channel.pub === 516 && st.channel.total === 534 && st.channel.seen - st.channel.read === 18, JSON.stringify(st.channel));
ALL.forEach(v => { V[v].embeddable = true; });
const batch = () => { calls = { list: 0, items: 0, update: 0 }; YT_EMBED_IDS_ = null; delete global.__PROPS[PK.YT_EMBED];
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify({ day: String(ytQuota_().day), units: 0, uploads: 0, blocked: '' }); quiet(() => ytEmbedTick_(200000)); YTM.Videos.list = list0; return ytEmbedStatus_(); };
drop(ALL.slice(0, 5), 1); st = batch();
ok('۳.۳ پایانِ کارِ دسته‌ای: پنج ویدئو در جوابِ اول نبود ⇒ دوباره پرسیده شد؛ ۳۱۱ از ۳۱۱', !!st.doneAt && st.open === 311 && st.gone === 0 && /۳۱۱ از ۳۱۱/.test(st.line), st.line);
drop(ALL.slice(0, 2), 99); st = batch();
ok('۳.۴ دو ویدئو هرگز نیامد ⇒ باز شمرده نمی‌شوند، به نام گفته می‌شوند، و «خصوصی شد» گفته نمی‌شود', st.open === 309 && st.gone === 2 && st.line.indexOf('۲ را یوتیوب برنگرداند (پاک‌شده؟): ' + ALL[0]) !== -1 && !/دیگر عمومی نیست/.test(st.line), st.line);
drop(ALL.slice(0, 40), 99); st = batch();
ok('۳.۵ چهل ویدئو نیامد ⇒ «تمام شد» نوشته نمی‌شود', !st.doneAt && /۴۰|40/.test(st.why), st.line);
summary('۲۳.۱');
