/* ══ آزمونِ ۲۲.۷ — برداشتِ ویدئو صوتی را که پلِ صدا هنوز لازم دارد نمی‌بندد ══
 * ۲۵ دسامبر: ۱۱:۲۴ پل ۱۳۰ و ۱۲۲ را در صف گذاشت؛ رانر ۲۹ دقیقه سرِ ۱۳۰ بود؛ ۱۱:۴۶:۵۹ `ytRenderCollect_` ویدئوی ۱۲۲ را برداشت و
 * WAVِ همان قسمت را خصوصی کرد؛ ۱۱:۵۷ رانر سراغِ ۱۲۲ رفت: «چیزی که رسید فایل نبود (946657 بایت)». ۱۸.۰ جاروبِ شبانه و بستنِ پل را
 * درست کرده بود، این در را نه؛ و درمانِ `vbrShareHeal_` فقط ۰۲:۳۰ می‌دوید. روی ۲۲.۶ سرخ است. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const quiet = fn => { const o = console.log; console.log = () => {}; try { return fn(); } finally { console.log = o; } };
const root = global.__ROOT_FOLDER, OPEN = 'ANYONE_WITH_LINK';
const mp4 = n => { const a = new Array(n).fill(0); 'ftyp'.split('').forEach((c, i) => { a[4 + i] = c.charCodeAt(0); }); return a; };
const mk = (name, mime) => root.createFile(Utilities.newBlob('RIFF....WAVE', mime || 'audio/wav', name));
const vrow = k => vbrRead_().items.filter(x => x.key === k)[0] || {};
const yrow = k => ytRenderRead_().items.filter(x => x.key === k)[0] || {};
const was = global.__STUB, kicks = [];
let renders = {};
global.__STUB = function (url) {
  if (url.indexOf('docs/renders.json') !== -1) return { code: 200, text: JSON.stringify({ items: renders }) };
  if (url.indexOf('docs/voice-renders.json') !== -1) return { code: 200, text: JSON.stringify({ items: {} }) };
  if (/ep122\.mp4/.test(url)) return { code: 200, bytes: mp4(6000), mime: 'video/mp4' };
  const m = url.match(/actions\/workflows\/([^/]+)\/dispatches/);
  if (m) { kicks.push(decodeURIComponent(m[1])); return { code: 204, text: '' }; }
  return was ? was(url) : { code: 404, text: '' };
};

console.log('=== ۱) همان ترتیبِ ۲۵ دسامبر ===');
const ep = DriveApp.__register('EP227', 'قسمت ۱۲۲'), w = mk('قسمت 0122 — کامل.wav'), cv = mk('کاور.png', 'image/png');
const sh = f => f.getSharingAccess() === OPEN;
quiet(() => ytRenderAsk_({ show: 'variety', ep: '122', title: 'ت', folderId: 'EP227', audio: [{ id: w.getId(), name: w.getName() }],
  audioKind: 'کامل', coverFileId: cv.getId(), outName: 'قسمت ۱۲۲ — ویدئو.mp4' }));
const vq = vbrRead_();
vq.items.push({ key: 'variety:122', show: 'variety', ep: '122', status: 'در انتظار', speaker: 'goldooz', at: nowStr_(), tries: 0, audio: [{ id: w.getId() }] });
quiet(() => vbrSave_(vq));
ok('۱.۰ پیش از برداشت صوت و کاور بازند و هر دو صف منتظر', sh(w) && sh(cv) && yrow('variety:122').status === 'در انتظار' && vrow('variety:122').status === 'در انتظار');
renders = { 'variety:122': { url: 'https://github.test/releases/ep122.mp4' } };
const got = quiet(() => ytRenderCollect_(60000));
ok('۱.۱ ویدئو برداشته شد و ردیفش بسته', got.got === 1 && yrow('variety:122').status === 'رسید', JSON.stringify(got));
ok('۱.۲ صوتی که پل هنوز لازم دارد باز مانْد', sh(w), String(w.getSharingAccess()));
ok('۱.۳ کاور که کسی لازم ندارد بسته شد', !sh(cv), String(cv.getSharingAccess()));
quiet(() => ytShareSweep_());
ok('۱.۴ جاروبِ شبانه هم آن را نبست', sh(w));
quiet(() => vbrUnshare_(vrow('variety:122')));
ok('۱.۵ پل که کارش تمام شد، خودش می‌بندد — هیچ صوتی باز نمی‌ماند', !sh(w), String(w.getSharingAccess()));

console.log('=== ۲) بی ردیفِ پل، همان بستنِ همیشگی ===');
{
  const d = vbrRead_(); d.items = []; quiet(() => vbrSave_(d));
  DriveApp.__register('EP228', 'قسمت ۱۲۳'); const w2 = mk('قسمت 0123 — کامل.wav');
  quiet(() => ytRenderAsk_({ show: 'variety', ep: '123', title: 'ت', folderId: 'EP228', audio: [{ id: w2.getId(), name: w2.getName() }], coverFileId: '', outName: 'ق۱۲۳.mp4' }));
  renders = { 'variety:123': { url: 'https://github.test/releases/ep122.mp4' } };
  const g2 = quiet(() => ytRenderCollect_(60000));
  ok('۲.۱ برداشته شد و صوت خصوصی شد', g2.got === 1 && !sh(w2), JSON.stringify(g2) + ' ' + w2.getSharingAccess());
}

console.log('=== ۳) صوتی که بسته شده، همان ساعت باز می‌شود و رانر راه می‌افتد ===');
{
  const d = vbrRead_();
  d.items = [{ key: 'variety:122', show: 'variety', ep: '122', status: 'در انتظار', speaker: 'goldooz', at: nowStr_(), tries: 0, audio: [{ id: w.getId() }] },
             { key: 'special:128', show: 'special', ep: '128', status: 'رسید', at: nowStr_(), audio: [{ id: cv.getId() }] }];
  quiet(() => vbrSave_(d));
  global.__PROPS[PK.GH_TOKEN || 'GH_TOKEN'] = global.__PROPS[PK.GH_TOKEN || 'GH_TOKEN'] || 'ghp_test';
  const keepTok = global.ghToken_; global.ghToken_ = () => 'ghp_test';
  const st0 = ghKickState_()[String(CFG.GH_VBR_WF || 'voice-bridge.yml')];
  ok('۳.۰ پیش از ساعتی: بسته، و رانر تازه صدا زده نشده', !sh(w) && !st0, JSON.stringify(st0 || null));
  kicks.length = 0;
  try {
    quiet(() => vbrCollectHourly());
    ok('۳.۱ ساعتی همان صوت را باز کرد', sh(w), String(w.getSharingAccess()));
    ok('۳.۲ فایلِ ردیفِ بسته‌شده باز نشد', !sh(cv));
    const n1 = kicks.filter(k => k === String(CFG.GH_VBR_WF || 'voice-bridge.yml')).length;
    ok('۳.۳ رانرِ پل یک بار راه افتاد', n1 === 1, JSON.stringify(kicks));
    kicks.length = 0;
    quiet(() => vbrCollectHourly());
    ok('۳.۴ ساعتِ بعد، وقتی باز است، نه کاری و نه رانری', sh(w) && kicks.filter(k => k === String(CFG.GH_VBR_WF || 'voice-bridge.yml')).length === 0, JSON.stringify(kicks));
    /* خطای خودِ برداشت نباید درمان را هم با خود ببرد. */
    driveShareOff_(w.getId()); const kI = global.vbrIngest_; global.vbrIngest_ = () => { throw new Error('درایو پاسخ نداد'); };
    try { quiet(() => vbrCollectHourly()); } finally { global.vbrIngest_ = kI; }
    ok('۳.۵ برداشتی که خطا داد جلوی بازکردن را نمی‌گیرد', sh(w), String(w.getSharingAccess()));
  } finally { global.ghToken_ = keepTok; }
}
global.__STUB = was;
summary('۲۲.۷');
