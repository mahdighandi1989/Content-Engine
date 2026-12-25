/* ══ آزمونِ ۲۲.۸ — عمومی‌کردن پخش در سایت‌های دیگر را نمی‌بندد، و بازنویسیِ عنوان زبانِ صدا را عوض نمی‌کند ══
 * ۲۵ دسامبر، از صفحهٔ عمومیِ کانال: از ۵۳۴ ویدئو، هر ۳۱۱ ویدئوی موتور برای «جاسازی» (embed) بسته بود و هر ۲۲۳ ویدئوی خودِ
 * صاحبِ کانال باز. مستندِ `videos.update`: بخشی که فرستاده شود و خانه‌ای از آن نیاید، برمی‌گردد — `embeddable` و
 * `publicStatsViewable` به false، `defaultAudioLanguage` به en-US، توضیح و برچسب به خالی. بدلِ زیر همین قاعده را دارد، پس آزمون
 * وضعِ نهاییِ ویدئو را می‌سنجد، نه بدنهٔ درخواست را. روی ۲۲.۷ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const { Spread } = require('./lib/mock.js');
const quiet = fn => { const o = console.log; console.log = () => {}; try { return fn(); } finally { console.log = o; } };

const V = {}; let n = 0;
const YTM = {
  Videos: {
    insert: (b) => { const id = 'new' + (++n);
      V[id] = { snippet: Object.assign({}, b.snippet), status: Object.assign({ embeddable: true, publicStatsViewable: true, license: 'youtube' }, b.status) }; return { id }; },
    list: (part, q) => ({ items: String(q.id).split(',').filter(x => V[x]).map(x => ({ id: x, snippet: Object.assign({}, V[x].snippet), status: Object.assign({}, V[x].status) })) }),
    update: (b, part) => {
      const v = V[b.id]; if (!v) throw new Error('videoNotFound');
      if (/status/.test(part)) { const s = b.status || {}, o = v.status;
        v.status = { privacyStatus: s.privacyStatus || o.privacyStatus, selfDeclaredMadeForKids: s.selfDeclaredMadeForKids == null ? o.selfDeclaredMadeForKids : s.selfDeclaredMadeForKids,
                     embeddable: s.embeddable === true, publicStatsViewable: s.publicStatsViewable === true, license: s.license || 'youtube' }; }
      if (/snippet/.test(part)) { const s = b.snippet || {}; if (!s.title || !s.categoryId) throw new Error('invalidTitle');
        v.snippet = { title: s.title, categoryId: s.categoryId, description: s.description || '', tags: s.tags || [], defaultLanguage: s.defaultLanguage || v.snippet.defaultLanguage,
                      defaultAudioLanguage: s.defaultAudioLanguage || 'en-US' }; }
      return b; } },
  Playlists: { list: () => ({ items: [{ id: 'PLV', snippet: { title: CFG.SHOW_NAME, description: 'x' } }] }), update: (b) => b, insert: () => ({ id: 'PLN' }) },
  PlaylistItems: { list: () => ({ items: [] }), insert: () => ({}), update: () => ({}) },
  Thumbnails: { set: () => ({}) }, Channels: { list: () => ({ items: [] }) } };
global.YouTube = YTM; global.ytSvc_ = () => YTM; global.ytOn_ = () => true;
const open = id => V[id] && V[id].status.privacyStatus === 'public' && V[id].status.embeddable === true && V[id].status.publicStatsViewable === true;

console.log('=== ۰) بدل همان قاعدهٔ مستند را دارد (وگرنه این آزمون چیزی نمی‌گوید) ===');
V.t = { snippet: { title: 'الف', categoryId: '27', description: 'د', tags: ['ب'], defaultLanguage: 'fa', defaultAudioLanguage: 'fa' }, status: { privacyStatus: 'unlisted', embeddable: true, publicStatsViewable: true } };
YTM.Videos.update({ id: 't', status: { privacyStatus: 'public', selfDeclaredMadeForKids: false } }, 'status');
ok('۰.۱ بدنهٔ ۲۲.۷ (فقط privacyStatus) جاسازی را می‌بندد', V.t.status.privacyStatus === 'public' && V.t.status.embeddable === false);
YTM.Videos.update({ id: 't', snippet: { title: 'الف', categoryId: '27', defaultLanguage: 'fa' } }, 'snippet');
ok('۰.۲ عنوانِ بی زبانِ صدا آن را en-US می‌کند', V.t.snippet.defaultAudioLanguage === 'en-US' && V.t.snippet.description === '');

const hub = new Spread('هاب-۲۲۸'); global.__SS = { [CFG.HUB_ID || 'HUB']: hub }; global.getHub_ = () => hub; global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS); ensureTab_(hub, CFG.YT_TAB, YT_HEADERS);
const epDir = (id, show, ep) => {
  const f = DriveApp.__register(id, 'قسمت ' + ep);
  f.createFile(Utilities.newBlob(JSON.stringify({ lesson: 3, seriesName: show === 'special' ? 'مجموعه' : '', seriesKey: show === 'special' ? 'k' : '', cat: 'علمی', ep: { title: 'ق ' + ep, hook: 'ه', summary: 'خ', sections: [{ heading: 'یک', narration: 'الف '.repeat(100) }] } }), 'application/json', show === 'special' ? '_special.json' : '_episode.json'));
  f.createFile(Utilities.newBlob('RIFF' + 'x'.repeat(20000) + 'WAVE', 'audio/wav', 'کامل.wav'));
  f.createFile(Utilities.newBlob([0, 0, 0, 24, 102, 116, 121, 112], 'video/mp4', 'قسمت ' + ep + ' — ویدئو.mp4'));
  ytPlanWrite_(f, { at: 'x', show, ep: String(ep), title: 'عنوانِ ' + ep, description: 'متنِ ' + ep, tags: ['ا', 'ب'], coverTitle: 'ک', coverKicker: '', chapters: 3, visuals: [], look: { level: 'زیاد' } });
  return f;
};
const F = { 141: epDir('F141-228', 'special', 141), 142: epDir('F142-228', 'variety', 142) };
global.ytFolderOf_ = (show, ep) => F[String(ep)] || null;
global.ytPublicGate_ = () => ({ ok: true, why: '' }); global.ytPlainVideo_ = () => false; global.ytEpInProd_ = () => false; global.vgHoldSweep_ = () => {}; global.ytVarSci_ = () => ({ ok: true });
global.ytRenderMapCached_ = () => ({ 'special:141': { mode: 'scenes', qa: { ok: true } }, 'variety:142': { mode: 'media', qa: { ok: true } } });
global.ytThumbFor_ = () => null; global.ytCoverCard_ = () => null;
CFG.YT_HOLD = {}; CFG.YT_SHOWS_OFF = [];
delete global.__PROPS[PK.YT_QUOTA]; delete global.__PROPS[PK.YT_RUN_LEASE];

console.log('=== ۱) انتشارِ عادی: آپلود، سپس عمومی ===');
global.__PROPS[PK.YT_DUE] = JSON.stringify([
  { key: 'special:141', show: 'special', ep: '141', folderId: 'F141-228', seriesKey: 'k', series: 'مجموعه', seriesName: 'مجموعه', at: '2026-12-25 08:00' },
  { key: 'variety:142', show: 'variety', ep: '142', folderId: 'F142-228', seriesKey: '', series: '', seriesName: '', at: '2026-12-25 08:00' }]);
const r = quiet(() => ytRunDue_(2, 200000));
const ids = Object.keys(V).filter(x => x !== 't');
ok('۱.۰ هر دو بالا رفتند', r.done === 2 && ids.length === 2, JSON.stringify(r).slice(0, 200));
ok('۱.۱ هر دو عمومی، و پخش در سایت‌های دیگر و آمار باز', ids.length === 2 && ids.every(open), JSON.stringify(ids.map(x => V[x].status)));
ok('۱.۲ زبانِ صدا فارسی', ids.every(x => V[x].snippet.defaultAudioLanguage === 'fa'));

console.log('=== ۲) عمومی‌کردنِ جامانده (صفِ سهمیه) ===');
V.flip = { snippet: { title: 'ج', categoryId: '27', description: 'د', tags: [], defaultLanguage: 'fa', defaultAudioLanguage: 'fa' }, status: { privacyStatus: 'unlisted', embeddable: true, publicStatsViewable: true } };
const fr = quiet(() => ytFlipDirect_(hub, 'special', '143', { videoId: 'flip', privacy: 'unlisted', url: 'u', title: 'ج' }));
ok('۲.۱ عمومی شد و باز ماند', open('flip'), JSON.stringify([fr, V.flip.status]));

console.log('=== ۳) بازنویسیِ عنوان و توضیحِ ویدئوی منتشرشده ===');
const v141 = ids.filter(x => V[x].snippet.categoryId === (CFG.YT_CATEGORY_SPECIAL || '27'))[0] || '';
ytPlanWrite_(F[141], { at: 'x', show: 'special', ep: '141', title: 'عنوانِ تازهٔ ۱۴۱', description: 'متنِ تازه', tags: ['ا', 'ب'], coverTitle: 'ک', coverKicker: '', chapters: 3, visuals: [], look: { level: 'زیاد' } });
const rr = quiet(() => ytRedoOne_('special', '141', { thumb: false, manual: true }));
ok('۳.۰ بازنویسی نشست', v141 && (rr.changed || []).indexOf('عنوان و کپشن') !== -1, JSON.stringify(rr).slice(0, 220));
ok('۳.۱ زبانِ صدا فارسی مانْد و برچسب‌ها سرِ جایشان', v141 && V[v141].snippet.defaultAudioLanguage === 'fa' && V[v141].snippet.tags.length > 0, v141 && JSON.stringify(V[v141].snippet).slice(0, 200));
ok('۳.۲ و هنوز عمومی و باز', v141 && open(v141));

console.log('=== ۴) هیچ درِ دیگری بدنهٔ ناقص نمی‌فرستد ===');
const calls = [];
fs.readdirSync('src').filter(f => /\.gs$/.test(f)).forEach(f => {
  const s = fs.readFileSync('src/' + f, 'utf8'); let i = -1;
  while ((i = s.indexOf('Videos.update(', i + 1)) !== -1) {
    let d = 0, j = i + 'Videos.update'.length; do { if (s[j] === '(') d++; else if (s[j] === ')') d--; j++; } while (d > 0 && j < s.length);
    calls.push({ f, at: f + ':' + s.slice(0, i).split('\n').length, body: s.slice(i, j), before: s.slice(Math.max(0, i - 400), i) });
  }
});
const badS = calls.filter(c => /status\s*:/.test(c.body) && !/status:\s*ytStatusBody_\(/.test(c.body)).map(c => c.at);
const badL = calls.filter(c => /snippet\s*:/.test(c.body) && !/defaultAudioLanguage/.test(c.body + c.before)).map(c => c.at);
ok('۴.۰ درها پیدا شدند', calls.length >= 12, String(calls.length));
ok('۴.۱ هر به‌روزرسانیِ وضعیت از `ytStatusBody_` می‌گذرد', badS.length === 0, badS.join(' '));
ok('۴.۲ هر به‌روزرسانیِ عنوان زبانِ صدا را هم می‌فرستد', badL.length === 0, badL.join(' '));
const b = ytStatusBody_('private');
ok('۴.۳ همان وضعیتی را می‌فرستد که خواسته شده، و «برای کودکان نیست»', b.privacyStatus === 'private' && b.selfDeclaredMadeForKids === false && b.embeddable === true && b.publicStatsViewable === true);

summary('۲۲.۸');
