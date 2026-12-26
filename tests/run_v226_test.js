/* ══ آزمونِ ۲۲.۶ — کارت‌های نوشتهٔ «از همه جا»، از خودِ ویدئوی قسمتِ ۱۲۲ ══
 * ۲۵ دسامبر، قابِ ۳:۲۶: تیترِ «خطای دید و الگوی موآره» روی جملهٔ آزمایشِ تستوسترون؛ «پ‌ژو‌ه‌شگران» با حروفِ ازهم‌گسیخته؛ و کارتی که
 * به «… به یک عا» ختم می‌شد. جمله‌ها، زمان‌ها و موسیقیِ زیر از `_media.json`ِ همان قسمت‌اند. روی ۲۲.۵ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const quiet = () => { const o = console.log; console.log = () => {}; return () => { console.log = o; }; };
const Z = '\u200c';
/* «شکسته» یعنی نیم‌فاصله پس از حرفی که خودش به بعدی می‌چسبد، درونِ واژه‌ای که املای خواندنی‌اش آن را ندارد. */
const SPOKEN = 'حالا پَ' + Z + 'ژو' + Z + 'هِ' + Z + 'شگران می‌آیَند و بِه مِیمونِ سِوّم تِستوستِرون تَزریق می‌کُنَند؛ آن‌قَدر زیاد کِه بِه تَعبیرِ گویَندهٔ ویدیو، اَنگار تَمامِ نورون‌هایِ بَخشِ آمیگدالِ مَغز از کار اُفتاده‌اند وُ دیگر هیچ واکُنشی نِشان نِمی‌دَهَند.';
const PLAIN = 'حالا پژوهشگران می‌آیند و به میمونِ سوم تستوسترون تزریق می‌کنند؛ آن‌قدر زیاد که به تعبیرِ گویندهٔ ویدیو، انگار تمامِ نورون‌هایِ بخشِ آمیگدالِ مغز از کار افتاده‌اند و دیگر هیچ واکنشی نشان نمی‌دهند.';
const ep = { title: 'از معمایِ آگاهی', hook: 'سلام.', sections: [
  { heading: 'معمایِ آگاهی و فریبِ چشم', narration: 'نورِ مستقیم خطا را شدیدتر می‌کند و ریزترین جزئیاتِ خط‌کش را در برابرِ حسگرِ دوربین برجسته می‌سازد.' },
  { heading: 'هورمون‌ها و سلسله‌مراتبِ سلطه', narration: PLAIN }], outro: 'خداحافظ.' };

console.log('=== ۱) املای خواندنی برای چشم ===');
ok('۱.۰ خودِ تابع هست', typeof vmReadable_ === 'function');
const rd = vmReadable_(ep);
const full = rd(SPOKEN);
ok('۱.۱ نیم‌فاصلهٔ تلفظ درونِ واژه رفت و اعراب نماند', full.indexOf('حالا پژوهشگران می‌آیند') === 0 && !/[\u064B-\u0652]/.test(full), full.slice(0, 60));
ok('۱.۲ نیم‌فاصلهٔ درستِ املا ماند', ['می‌آیند', 'می‌کنند', 'آن‌قدر', 'نورون‌های', 'نمی‌دهند'].every(w => full.indexOf(w) !== -1), full);
ok('۱.۳ همزهٔ «هٔ» اعراب نیست: «گویندهٔ ویدیو»', full.indexOf('گویندهٔ ویدیو') !== -1);
ok('۱.۴ واژه‌ای که در متنِ خواندنی نیست حدس زده نمی‌شود', rd('شگفت' + Z + 'انگیز') === 'شگفت' + Z + 'انگیز');
ok('۱.۵ نشانه، رقم و لاتین دست نمی‌خورد', rd('«Moiré» در سالِ ۱۹۹۹؛ ۲۰٪!') === '«Moiré» در سال ۱۹۹۹؛ ۲۰٪!', rd('«Moiré» در سالِ ۱۹۹۹؛ ۲۰٪!'));
const cut = rd(SPOKEN, 160);
ok('۱.۶ جملهٔ بلند سرِ واژه بریده می‌شود، با «…»', cut.length <= 161 && /…$/.test(cut) && full.split(' ').indexOf(cut.replace(/…$/, '').split(' ').pop()) !== -1, cut.slice(-40));
ok('۱.۷ جملهٔ کوتاه «…» نمی‌گیرد', rd('حالا پژوهشگران می‌آیند.', 160) === 'حالا پژوهشگران می‌آیند.');
ok('۱.۸ بدنهٔ تهی خطا نمی‌دهد', vmReadable_(null)('مَتن', 160) === 'متن' && vmReadable_({})('') === '');
{ const two = vmReadable_({ sections: [{ narration: 'میکند می‌کند می‌کند' }] });
  ok('۱.۹ دو املا برای یک واژه ⇒ پرتکرارتر', two('میکند') === 'می‌کند'); }

console.log('=== ۲) تیترِ کارت مالِ بخشِ خودش است ===');
/* صحنهٔ ۹۹ تا ۲۴۷ِ قسمتِ ۱۲۲؛ بخشِ دو از ۱۴۲ آغاز می‌شود. */
const mk = (withSec) => { const s = []; for (let t = 99; t < 262; t += 6.4) { const r = Math.round(t * 10) / 10; const w = 'مغز در ثانیهٔ ' + Math.round(t) + ' خطِ تازه‌ای می‌بیند.'; s.push(withSec ? [r, w, t < 142 ? 1 : 2] : [r, w]); } return s; };
const scenes = () => [{ n: 1, t0: 99, fileId: 'A', media: { kind: 'photo' }, ov: { kind: 'headline', title: 'خطای دید و الگوی موآره', lines: [] } },
                      { n: 2, t0: 247, fileId: 'B', media: { kind: 'photo' } }];
const cardsOf = (sents) => vmCards_(scenes(), sents, [], 262, 'COVER').scenes.filter(x => x.media.card);
const cs = cardsOf(mk(true));
const inOne = cs.filter(c => c.t0 < 142), inTwo = cs.filter(c => c.t0 >= 142);
ok('۲.۱ هر دو سوی مرزِ بخش کارت دارد (وگرنه این سنجه چیزی نمی‌گوید)', inOne.length >= 1 && inTwo.length >= 1, JSON.stringify(cs.map(c => c.t0)));
ok('۲.۲ کارتِ بخشِ دو تیترِ بخشِ یک را نمی‌گیرد', inTwo.every(c => c.ov.title === ''), JSON.stringify(inTwo.map(c => [c.t0, c.ov.title])));
ok('۲.۳ کارتِ همان بخش تیترش را نگه می‌دارد', inOne.every(c => c.ov.title === 'خطای دید و الگوی موآره'));
{ const old = cardsOf(mk(false));
  ok('۲.۴ نقشهٔ پیش از ۲۲.۶ (بی شمارهٔ بخش) همان رفتارِ قبلی را دارد — و همین ایراد را بازتولید می‌کند', old.length === cs.length && old.some(c => c.t0 >= 142 && c.ov.title === 'خطای دید و الگوی موآره'), JSON.stringify(old.map(c => [c.t0, c.ov.title]))); }

console.log('=== ۳) سرتاسری: از `__speakSegs` تا کارتِ صفِ رندر ===');
{
  CFG.YT_SHOWS_OFF = []; global.__PROPS['GEMINI_API_KEY'] = 'TEST';
  const e3 = JSON.parse(JSON.stringify(ep)); e3.__speakSegs = [];
  episodeSegments_(e3, '').forEach((s, i) => { const p = speakSanitize_(String(s.text || '')); if (p.indexOf('پژوهشگران') !== -1) e3.__speakSegs[i] = { h: speakHash_(p), t: p.replace('پژوهشگران', 'پَ' + Z + 'ژو' + Z + 'هِ' + Z + 'شگران') }; });
  const tc = varietyTextChunks_(e3, '');
  ok('۳.۰ متنِ گفتار واقعاً واژهٔ شکسته دارد (وگرنه این سنجه چیزی نمی‌گوید)', tc.some(c => c.text.indexOf('پ' + Z + 'ژو') !== -1), tc.map(c => c.text.slice(0, 30)).join(' | '));
  const folder = DriveApp.__register('EP226', 'قسمت ۱۲۲'), srcF = DriveApp.__register('SRC226', 'منبع');
  const items = ['V1', 'P1', 'P2', 'P3'].map(id => ({ id, kind: id[0] === 'V' ? 'video' : 'photo', fileId: 'S226' + id + 'aaaaaaaaaaaaaaaaaaaa', body: 'سخن', summary: 'خلاصه' }));
  items.forEach(it => { global.__FILES_BY_ID[it.fileId] = srcF.createFile(Utilities.newBlob('bytes', it.kind === 'video' ? 'video/mp4' : 'image/jpeg', it.id)); });
  e3.sections[0].sourceIds = ['V1', 'P1']; e3.sections[1].sourceIds = ['P2', 'P3'];
  const times = []; let t = 0;
  tc.forEach((c, k) => { times.push({ i: k, at: t, k: 't' }); t += 60; });
  epTimesSave_(folder, times, t);
  global.__STUB = (url, body) => ({ code: 200, json: { candidates: [{ content: { parts: [{ text: /تدوین‌گرِ ویدئوی/.test(JSON.stringify(body || {})) ? JSON.stringify({
    placements: [{ item: 'V1', from: '1' }, { item: 'P1', from: '2', ov: 'headline', ovTitle: 'خطای دید' }, { item: 'P2', from: '3' }, { item: 'P3', from: '4' }],
    rights: items.map(x => ({ item: x.id, broadcast: 'نه' })), cover: 'A quiet harbor' }) : '{}' }] } }] } });
  CFG.VM_COVER_GEN = false;
  const meta = { ep: e3, items, cat: '' }, ctx = { show: 'variety', epRaw: '122', showName: 'از همه جا' };
  const un = quiet(); let r; try { r = vmBuild_(folder, meta, {}, ctx); for (let k = 0; k < 4 && r.active && !r.done && !r.fallback; k++) r = vmBuild_(folder, meta, {}, ctx); } finally { un(); }
  const d = vmRead_(folder) || {};
  const hit = (d.sents || []).filter(z => /گران می/.test(z[1]))[0] || [];
  ok('۳.۱ نقشه جمله را خواندنی نگه می‌دارد', String(hit[1]).indexOf('حالا پژوهشگران می‌آیند') !== -1, JSON.stringify(hit).slice(0, 120));
  ok('۳.۲ و شمارهٔ بخشِ هر جمله را', (d.sents || []).length > 2 && d.sents.every(z => z.length === 3) && new Set(d.sents.map(z => z[2])).size >= 2, JSON.stringify((d.sents || []).map(z => z[2])));
  ok('۳.۳ متنِ خودِ گوینده در صحنه (say — مرجعِ هم‌گامی) دست نخورد', (d.scenes || []).some(x => String(x.say || '').indexOf('پ' + Z + 'ژو') !== -1), JSON.stringify((d.scenes || []).map(x => String(x.say || '').slice(0, 24))));
  d.cover = { fileId: 'COVER226', why: '' }; vmWrite_(folder, d);              // کارت روی کاورِ محو می‌نشیند
  { const un2 = quiet(); try { r = vmBuild_(folder, meta, {}, ctx); } finally { un2(); } }
  const cards3 = (r.items || []).filter(x => x.media.card && x.ov);
  ok('۳.۴ و کارتِ صفِ رندر همان املای خواندنی را دارد', r.done === true && cards3.some(x => x.ov.lines.join(' ').indexOf('پژوهشگران') !== -1) && !cards3.some(x => x.ov.lines.join(' ').indexOf('پ' + Z + 'ژو') !== -1), r.why || JSON.stringify(cards3.map(x => [x.t0, x.ov.title, x.ov.lines[0]])));
}

console.log('=== ۴) داورِ علمی سرتیترِ بخش‌ها را می‌بیند ===');
{ const p = ytSciPrompt_({ title: 'x', summary: 's', sections: [{ heading: 'هورمون‌ها و سلسله‌مراتبِ سلطه', narration: 'متن' }, { title: 'نامِ قدیمی', narration: 'متن' }] });
  ok('۴.۱ بخش‌ها `heading` دارند، نه `title` — تا ۲۲.۵ «بخشِ ۱:  — …» بی سرتیتر می‌رفت', p.indexOf('بخشِ 1: هورمون‌ها و سلسله‌مراتبِ سلطه — متن') !== -1, p.split('\n').filter(l => /^بخشِ/.test(l)).join(' ## '));
  ok('۴.۲ شکلِ قدیمی هم خوانده می‌شود', p.indexOf('بخشِ 2: نامِ قدیمی — متن') !== -1); }
console.log('=== ۵) شکافِ توصیف: یک نقاشی ۸۸ ثانیه نمی‌مانَد (special:130) ===');
{
  /* همان نقشه: ۶۹ صحنه با زمان‌های واقعی؛ ۴۳ تا ۴۷ بی‌توصیف ماندند و نقاشیِ ۴۲ از ۷۳۱٫۲ تا ۸۱۹٫۴ ماند. */
  const T0 = { 40: 692.6, 41: 710.9, 42: 731.2, 43: 748, 44: 764, 45: 779, 46: 793, 47: 806, 48: 819.4, 49: 834.3 };
  const mk = () => Object.keys(T0).map(Number).map((n, i, a) => ({ n: n, t0: T0[n], t1: T0[a[i + 1]] || 850.2, sec: 4, text: 'متنِ ' + n, scene: '', caption: '', ov: null }));
  const fill = (sc, miss) => { sc.forEach(x => { if (miss.indexOf(x.n) === -1) x.scene = 'a described scene ' + x.n; }); return sc; };
  let g = lvSceneGaps_(fill(mk(), [43, 44, 45, 46, 47]), 45);
  ok('۵.۱ همان شکافِ واقعی: نقاشیِ ۴۲، ۸۸ ثانیه، پنج صحنهٔ بی‌توصیف', g.length === 1 && g[0].n === 42 && g[0].sec === 88 && g[0].miss.join() === '43,44,45,46,47', JSON.stringify(g));
  ok('۵.۲ یک صحنهٔ تکیِ جاافتاده شکاف نیست — قاعدهٔ قبلی می‌پوشاندش', lvSceneGaps_(fill(mk(), [44]), 45).length === 0);
  g = lvSceneGaps_(fill(mk(), [40, 41, 42]), 45);
  ok('۵.۳ آغازِ بی‌توصیف هم دیده می‌شود (نخستین نقاشی از صفر می‌آید)', g.length === 1 && g[0].n === 43 && g[0].miss.join() === '40,41,42', JSON.stringify(g));
  g = lvSceneGaps_(fill(mk(), [46, 47, 48, 49]), 45);
  ok('۵.۴ پایانِ بی‌توصیف هم', g.length === 1 && g[0].n === 45 && g[0].miss.join() === '46,47,48,49', JSON.stringify(g));
  ok('۵.۵ نقشهٔ کامل، و نقشهٔ بی هیچ توصیف، نمی‌شکند', lvSceneGaps_(fill(mk(), []), 45).length === 0 && Array.isArray(lvSceneGaps_(mk(), 45)) && lvSceneGaps_([], 45).length === 0);

  /* دورها از خودِ `lvScenePlanAsk_`: دورِ دوم همان «۱ از ۶» را می‌دهد، دورِ سوم (سه‌تا‌سه‌تا) جواب می‌گیرد. */
  const ASK = global.lvSceneAsk_, asked = [];
  const plan = (answer, left) => {
    asked.length = 0;
    global.lvSceneAsk_ = (groups, ctx, art, cast, only) => {
      const want = only || groups.map(x => x.n); asked.push(want.slice());
      const r = { scenes: {}, cover: 'c', cast: 'k', why: '', nature: 'درس' };
      answer(want, asked.length).forEach(n => { r.scenes[String(n)] = { scene: 'a described scene ' + n, caption: '', beat: '', ov: null, focus: '', move: '' }; });
      return r;
    };
    const d = { scenes: mk(), art: 'x', cast: '', askAt: 0, asking: true };
    const res = lvScenePlanAsk_(d, {}, left || (() => 1e9), true);
    return { d: d, res: res, asks: asked.map(a => a.join('+')) };
  };
  const hole = [43, 44, 45, 46, 47];
  let p = plan((w, k) => k <= 2 ? w.filter(n => hole.indexOf(n) === -1 || (k === 2 && n === 43)) : w);
  ok('۵.۶ دورِ سوم فقط همان شکاف را می‌خواهد، سه‌تا‌سه‌تا، و دیگر هیچ نقاشی‌ای بیش از ۴۵ ثانیه نمی‌مانَد',
     p.asks.slice(1).join(' | ') === '43+44+45+46+47 | 44+45+46' && lvSceneGaps_(p.d.scenes, 45).length === 0 &&
     p.d.scenes.filter(x => !x.scene).map(x => x.n).join() === '47', p.asks.join(' | ') + ' · تنها جاافتاده (۲۶ ثانیه با قبلی): ' + p.d.scenes.filter(x => !x.scene).map(x => x.n));
  p = plan((w, k) => k === 1 ? w.filter(n => hole.indexOf(n) === -1) : k === 2 ? [43] : []);
  ok('۵.۷ مدلی که باز جواب نداد: هر صحنه فقط یک بارِ دیگر، نه حلقه', p.asks.length === 4 && p.asks.slice(2).join(' | ') === '44+45+46 | 47' && !p.res.more, p.asks.join(' | '));
  p = plan((w, k) => k === 1 ? w.filter(n => hole.indexOf(n) === -1) : []);
  ok('۵.۸ دورِ دومی که هیچ نداد ⇒ دورِ سوم هم پرسیده نمی‌شود (قاعدهٔ ۷۱.۲۸-ث)', p.asks.length === 2, p.asks.join(' | '));
  p = plan((w, k) => k === 1 ? w.filter(n => n !== 44) : []);
  ok('۵.۹ صحنهٔ تکی: همان دو پرسشِ همیشگی، بی خرجِ تازه', p.asks.length === 2, p.asks.join(' | '));
  { let k = 0; p = plan((w, q) => q <= 2 ? w.filter(n => hole.indexOf(n) === -1 || (q === 2 && n === 43)) : w, () => (++k > 2 ? 1000 : 1e9)); }
  ok('۵.۱۰ وقت که کم آمد، ادامه برای اجرای بعد می‌مانَد و هیچ‌چیز گم نمی‌شود', p.res.more === true && !!p.d.retried && p.d.scenes.filter(x => !x.scene).length === 4, JSON.stringify({ more: p.res.more, asks: p.asks }));
  global.lvSceneAsk_ = ASK;
}

console.log('=== ۶) گذرِ دوربین در کلِ صحنه، نه فقط وسطش (tools/scenekit.js) ===');
{
  const SK6 = require('../tools/scenekit.js');
  const ev = (x, on) => typeof x === 'number' ? x : Function('W', 'H', 'on', 'min', 'max', 'return ' + x)(1920, 1080, on, Math.min, Math.max);
  const still = (mv, sec) => {                       // بلندترین تکه‌ای که کندتر از ۱ پیکسل بر ثانیه است
    const N = sec * 30, m = SK6.motion(1, N, mv); let run = 0, best = 0, a = null;
    for (let on = 0; on <= N; on += 3) {
      const q = [ev(m.x0, on), ev(m.y0, on), ev(m.x3, on), ev(m.y3, on)];
      if (a) { const v = Math.max(Math.hypot(q[0] - a[0], q[1] - a[1]), Math.hypot(q[2] - a[2], q[3] - a[3])) / 0.1; run = v < 1 ? run + 0.1 : 0; best = Math.max(best, run); }
      a = q;
    }
    return Math.round(best * 10) / 10;
  };
  const real = [[65, 0.772, 0.507, 30.6], [60, 0.812, 0.488, 22.1], [37, 0.834, 0.198, 20.6], [53, 0.236, 0.643, 15.9], [14, 0.736, 0.324, 15.6]];
  const r6 = real.map(x => [x[0], still({ k: 'travel', x: x[1], y: x[2], z: 0.14 }, x[3])]);
  ok('۶.۱ پنج صحنهٔ واقعیِ ۱۳۰: ایستادن در هر سر کمتر از ۲ ثانیه (بود: تا ۱۲٫۶)', r6.every(x => x[1] < 2), JSON.stringify(r6));
  const at = (mv, on) => { const m = SK6.motion(1, 300, mv); return [ev(m.x0, on), ev(m.y0, on), ev(m.x3, on), ev(m.y3, on)].map(v => Math.round(v)); };
  const mvA = { k: 'travel', x: 0.772, y: 0.507, z: 0.14 };
  ok('۶.۲ آغاز و پایانِ قاب همان است که بود — فقط راه پخش شده', at(mvA, 0).join() === '0,76,1651,1004' && at(mvA, 300).join() === '269,83,1920,1012', at(mvA, 0).join() + ' → ' + at(mvA, 300).join());
  const c = at({ k: 'travel', x: 0.498, y: 0.295, z: 0.14 }, 300);
  ok('۶.۳ کانونِ نزدیکِ وسط که راهی ندارد (صحنهٔ ۴۲) ⇒ نزدیک‌شدن به همان کانون', c[2] - c[0] < 1920 * 0.87 && at({ k: 'travel', x: 0.498, y: 0.295, z: 0.14 }, 0).join() === '0,0,1920,1080', c.join());
  let inside = true;
  for (let x = 0; x <= 1; x += 0.1) for (let y = 0; y <= 1; y += 0.1) for (const amp of [undefined, 0.04]) for (const on of [0, 90, 150, 300]) {
    const m = SK6.motion(1, 300, { k: 'travel', x: x, y: y, z: 0.14 }, amp);
    if (ev(m.x0, on) < -0.01 || ev(m.y0, on) < -0.01 || ev(m.x3, on) > 1920.01 || ev(m.y3, on) > 1080.01) inside = false;
  }
  ok('۶.۴ برای هر کانونی، با و بی نوشته، قاب هرگز از تصویر بیرون نمی‌زند', inside);
}

console.log('=== ۷) ۱۳۰ و ۱۲۲ در یک دور، در پلی‌لیستِ مشترک — همان ترتیبِ ۲۵ دسامبر ۱۱:۵۳ ===');
{
  /* شکلِ پلی‌لیستِ واقعی: هر قسمت یک ویدئو، جز ۹۰ و ۹۸ که نسخهٔ پیشینشان هم مانده، و یک شورتزِ ناشناخته در ته. */
  const { Spread } = require('./lib/mock.js');
  const NAME = CFG.SHOW_NAME, SP = CFG.SPECIAL_SHOW_NAME, SER = 'How to fix your entire life in 1 day', K = 'how to fix your entire life in 1 day';
  const SENT = 'این قسمت بخشی از مجموعهٔ «' + SER + '» است؛ ترتیبِ درست را در پلی‌لیستِ همین مجموعه دنبال کنید.';
  const world = () => {
    const hub = new Spread('هاب-۲۲۶'); global.__SS = { [CFG.HUB_ID || 'HUB']: hub }; global.getHub_ = () => hub; global.__PROPS[PK.HUB_ID] = CFG.HUB_ID || 'HUB';
    ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS); ensureTab_(hub, CFG.YT_TAB, YT_HEADERS);
    const list = [], row = (ep, vid) => ytLog_(hub, { show: NAME, ep: String(ep), title: 'ق ' + ep, videoId: vid, url: 'u', privacy: 'public', playlist: NAME, position: 'افزوده شد', result: 'منتشر شد' });
    for (let e = 85; e <= 121; e++) { if (e === 90 || e === 98) { row(e, 'old' + e); list.push('old' + e); } row(e, 'v' + e); list.push('v' + e); }
    list.push('short');
    const W = { hub, list, titles: [], sent: {}, vids: {}, n: 0 };
    global.YouTube = {
      Playlists: { list: () => ({ items: [{ id: 'PLV', snippet: { title: NAME, description: 'x' } }] }), update: (b) => { W.titles.push(b.snippet.title); return b; }, insert: () => { throw new Error('پلی‌لیستِ تازه ساخته شد'); } },
      PlaylistItems: { list: () => ({ items: W.list.map((v, k) => ({ id: 'i-' + v, snippet: { position: k, resourceId: { videoId: v } } })) }),
        insert: (b) => { const p = b.snippet.position; W.list.splice(p == null ? W.list.length : p, 0, b.snippet.resourceId.videoId); return {}; },
        update: (b) => { const v = b.snippet.resourceId.videoId; W.list.splice(W.list.indexOf(v), 1); W.list.splice(b.snippet.position, 0, v); return {}; } },
      Videos: { insert: (b) => { const id = 'new' + (++W.n); W.vids[id] = { d: b.snippet.description, p: b.status.privacyStatus }; W.sent[id] = b.snippet; return { id }; },
        list: (part, q) => ({ items: String(q.id).split(',').filter(x => W.vids[x]).map(x => ({ id: x, snippet: { title: W.vids[x].t || 't', description: W.vids[x].d, tags: W.vids[x].g, categoryId: '27', defaultLanguage: 'fa' }, status: { privacyStatus: W.vids[x].p } })) }),
        update: (b, part) => { W.upd = (W.upd || 0) + 1; if (b.snippet) { W.last = b.snippet; W.vids[b.id].d = b.snippet.description; } if (b.status) W.vids[b.id].p = b.status.privacyStatus; return b; } },
      Thumbnails: { set: () => ({}) } };
    global.ytSvc_ = () => global.YouTube; global.ytOn_ = () => true;
    ytPlMapSave_({ ['show:' + ENRICH_SHOW_VARIETY]: { id: 'PLV', title: NAME, cover: 'x', podcast: 'x' } });
    delete global.__PROPS[PK.YT_QUOTA]; delete global.__PROPS[PK.YT_RUN_LEASE]; delete global.__PROPS[PK.YT_RETIRE]; delete global.__PROPS[PK.YT_DESC_MINE];
    global.__PROPS[PK.SP_ONESHOT] = JSON.stringify({ key: K, ep: 130, vpos: 121.5, state: 'تحویل شد' });
    return W;
  };
  const epDir = (id, show, ep, desc) => {
    const f = DriveApp.__register(id, 'قسمت ' + ep);
    f.createFile(Utilities.newBlob(JSON.stringify({ lesson: 1, seriesName: show === 'special' ? SER : '', seriesKey: show === 'special' ? K : '', cat: 'علمی', ep: { title: 'ق ' + ep, hook: 'ه', summary: 'خ', sections: [{ heading: 'یک', narration: 'الف '.repeat(100) }] } }), 'application/json', '_special.json'));
    f.createFile(Utilities.newBlob('RIFF' + 'x'.repeat(20000) + 'WAVE', 'audio/wav', 'کامل.wav'));
    f.createFile(Utilities.newBlob([0, 0, 0, 24, 102, 116, 121, 112], 'video/mp4', 'قسمت ' + ep + ' — ویدئو.mp4'));
    ytPlanWrite_(f, { at: 'x', show, ep: String(ep), title: 'عنوانِ ' + ep, description: desc, tags: ['ا'], coverTitle: 'ک', coverKicker: '', chapters: 3, visuals: [], look: { level: 'زیاد' } });
    return f;
  };
  const KEEP = {}; for (const f of ['getHub_', 'ytSvc_', 'ytOn_', 'ytPublicGate_', 'ytPlainVideo_', 'ytEpInProd_', 'ytVideoIn_', 'ytFolderOf_', 'ytRenderMapCached_', 'ytThumbFor_', 'ytCoverCard_', 'vgHoldSweep_', 'ytVarSci_']) KEEP[f] = global[f];
  global.ytPublicGate_ = () => ({ ok: true, why: '' }); global.ytPlainVideo_ = () => false; global.ytEpInProd_ = () => false; global.vgHoldSweep_ = () => {}; global.ytVarSci_ = () => ({ ok: true });
  global.ytRenderMapCached_ = () => ({ 'special:130': { mode: 'scenes', qa: { ok: true } }, 'variety:122': { mode: 'media', qa: { ok: true } } });
  global.ytThumbFor_ = () => null; global.ytCoverCard_ = () => null;
  const f130 = epDir('F130-226', 'special', 130, 'متنِ ۱۳۰\n\nدربارهٔ «' + SP + '»\n' + SENT), f122 = epDir('F122-226', 'variety', 122, 'متنِ ۱۲۲');
  global.ytFolderOf_ = (show, ep) => (String(ep) === '130' ? f130 : f122);
  const HOLD = CFG.YT_HOLD, OFF = CFG.YT_SHOWS_OFF; CFG.YT_HOLD = {}; CFG.YT_SHOWS_OFF = [];
  const queue = (only) => { global.__PROPS[PK.YT_DUE] = JSON.stringify([{ key: 'special:130', show: 'special', ep: '130', folderId: f130.getId(), seriesKey: K, series: SER, seriesName: SER, at: '2026-12-23 10:54' },
    { key: 'variety:122', show: 'variety', ep: '122', folderId: f122.getId(), seriesKey: '', series: '', seriesName: '', at: '2026-12-23 11:26' }].filter(x => !only || x.ep === only)); };
  const run = () => { const un = quiet(); let r; try { r = ytRunDue_(2, 200000); } catch (e) { r = { err: e.message + (e.stack || '').split('\n')[1] }; } finally { un(); } return r; };

  /* نخست ترتیبِ وارونه، در دو دور (صف خودش مرتب می‌شود): ۱۲۲ زودتر رسیده، پس ۱۳۰ باید **پیش از** آن بنشیند، نه در ته با شمارهٔ درس‌نامه. */
  const Wr = world(); queue('122'); run(); queue('130'); run();
  const tailR = Wr.list.slice(-6).map(v => (Wr.sent[v] ? (Wr.sent[v].categoryId === (CFG.YT_CATEGORY_SPECIAL || '27') ? '130' : '122') : v.replace(/^v/, ''))).join(' ');
  [f130, f122].forEach((f, k) => { if (!ytVideoIn_(f)) f.createFile(Utilities.newBlob([0, 0, 0, 24, 102, 116, 121, 112], 'video/mp4', 'قسمت ' + (k ? 122 : 130) + ' — ویدئو.mp4')); });
  const W = world(); queue(); const r = run();
  /* عنوان را راهِ انتشار بازمی‌نویسد؛ دستهٔ یوتیوب می‌گوید کدام درس‌نامه است. */
  const whose = v => (W.sent[v].categoryId === (CFG.YT_CATEGORY_SPECIAL || '27') ? '130' : '122');
  const tail = W.list.slice(-6).map(v => (W.sent[v] ? whose(v) : v.replace(/^v/, ''))).join(' ');
  ok('۷.۰ هر دو در یک دور بالا رفتند (وگرنه این سنجه چیزی نمی‌گوید)', r.done === 2 && W.n === 2, JSON.stringify(r).slice(0, 260));
  ok('۷.۱ ۱۳۰ درست پس از ۱۲۱ و ۱۲۲ پس از ۱۳۰ — با دو نسخهٔ ۹۰ و ۹۸ در پلی‌لیست، و با دفتری که وسطِ دور کهنه است', tail === '119 120 121 130 122 short', tail);
  ok('۷.۱-ب و اگر ۱۲۲ زودتر برسد، همان ترتیب', Wr.n === 2 && tailR === '119 120 121 130 122 short', tailR);
  ok('۷.۲ نامِ پلی‌لیستِ عمومی حتی یک لحظه عوض نمی‌شود', W.titles.length === 0, JSON.stringify(W.titles));
  const shY = W.hub.getSheetByName(CFG.YT_TAB), pls = shY.getRange(2, 1, shY.getLastRow() - 1, YT_HEADERS.length).getValues().filter(v => /^(130|122)$/.test(String(v[YU.EP - 1]))).map(v => v[YU.EP - 1] + '=' + v[YU.PL - 1]);
  ok('۷.۳ ردیفِ انتشارِ ۱۳۰ پلی‌لیستِ واقعی‌اش را می‌نویسد، نه «درس‌نامه»', pls.length === 2 && pls.every(x => x.endsWith('=' + NAME)), JSON.stringify(pls));
  const plan = ytPlOrderPlan_(ytPlItems_('PLV'), v => (ytVidEps_(W.hub)[v] || {}).ep || 0);
  ok('۷.۴ وارسیِ ترتیبِ دورِ بعد هیچ جابه‌جایی نمی‌خواهد (دو تعریف یک جواب)', plan.wrong === 0, JSON.stringify(plan.moves));

  console.log('=== ۷-ب) خودِ «جا» ===');
  const E = { a: { ep: 1 }, b: { ep: 2 }, c: { ep: 4 }, me: { ep: 3 } }, it = (s) => s.split('').map(x => ({ videoId: x === 'm' ? 'me' : x }));
  ok('۷.۵ میانِ دو قسمت، پیش از ناشناخته‌ها', ytPlSlot_(it('abcz'), E, 3, 'me') === 2 && ytPlSlot_(it('abcz'), E, 5, 'x') === 3);
  ok('۷.۶ ناشناختهٔ بالای فهرست جا را عوض نمی‌کند', ytPlSlot_(it('zabc'), E, 3, 'me') === 3);
  ok('۷.۷ خودِ ویدئو اگر از قبل نشسته، شمرده نمی‌شود', ytPlSlot_(it('mabc'), E, 3, 'me') === 2);
  ok('۷.۷-ب ویدئوی تازهٔ همان قسمت (جایگزینی) درست پس از قبلی می‌نشیند', ytPlSlot_(it('abc'), E, 2, 'new') === 2);
  ok('۷.۸ پلی‌لیستِ تهی یا همه ناشناخته یا بی شماره ⇒ null (شمارِ دفتر)', ytPlSlot_([], E, 3, 'me') === null && ytPlSlot_(it('zy'), E, 3, 'me') === null && ytPlSlot_(it('ab'), E, NaN, 'x') === null);

  console.log('=== ۸) توضیحِ قسمتی که پلی‌لیستِ خودش را ندارد ===');
  const v130 = Object.keys(W.sent).filter(v => whose(v) === '130')[0] || '';
  ok('۸.۱ آپلود: جملهٔ «پلی‌لیستِ همین مجموعه» رفت و پلی‌لیستِ واقعی آمد', !/همین مجموعه/.test(W.sent[v130].description) && W.sent[v130].description.indexOf('در پلی‌لیستِ «' + NAME + '»') !== -1, W.sent[v130].description.slice(-140));
  ok('۸.۲ درسِ معمولی دست نمی‌خورد', ytDescFinal_('special:129', SENT) === SENT);
  /* ویدئویی که پیش از ۲۲.۶ بالا رفت: متنِ زنده هنوز جملهٔ غلط را دارد و اثرِ انگشتش مالِ موتور است. */
  const live = (d, mine) => { global.YT_PRIV_SEEN_ = {}; /* اجرای تازه: وضعیتِ زنده از نو پرسیده می‌شود */ W.vids[v130].d = d; if (mine) ytDescMineSet_(v130, d); const o = JSON.parse(global.__PROPS[PK.SP_ONESHOT]); delete o.textAt; global.__PROPS[PK.SP_ONESHOT] = JSON.stringify(o); W.upd = 0; const un = quiet(); let x; try { x = ytOneShotLive_(); } finally { un(); } return x; };
  /* متنِ زنده همان است که روی ۱۳۰ نشست: جملهٔ غلط در میان، و ذکرِ نامِ CC BY در ته. */
  const CR = '\n\n🎵 موسیقی:\n• «ackzz Run (2024)» — https://archive.org/x.wav (CC BY)', oldD = 'متنِ ۱۳۰\n\nدربارهٔ «' + SP + '»\n' + SENT + CR;
  const FIX = oldD.replace(SENT, 'این درس‌نامه یک قسمتِ مستقل بر پایهٔ «' + SER + '» است و در پلی‌لیستِ «' + NAME + '» جا دارد.');
  Object.assign(W.vids[v130], { t: 'عنوانِ زنده', g: ['الف', 'ب'] });
  const l1 = live(oldD, true), after = W.vids[v130].d, b1 = W.last || {};
  ok('۸.۳ ویدئوی زندهٔ پیش از ۲۲.۶ یک بار درست می‌شود: فقط همان جمله، ذکرِ نامِ موسیقی سرِ جایش', l1 === true && W.upd === 1 && after === FIX && after.indexOf('(CC BY)') !== -1, after.slice(-160));
  ok('۸.۳-ب عنوان، برچسب، دسته و زبانِ زنده همان‌ها که بودند (هرچه نفرستیم یوتیوب پاک می‌کند)', JSON.stringify([b1.title, b1.tags, b1.categoryId, b1.defaultLanguage]) === JSON.stringify(['عنوانِ زنده', ['الف', 'ب'], '27', 'fa']), JSON.stringify(b1).slice(0, 200));
  { const un = quiet(); let again; try { again = ytOneShotLive_(); } finally { un(); }
    ok('۸.۴ و دیگر نه', again === false && W.upd === 1); }
  ok('۸.۴-ب متنی که موتور گذاشت همچنان مالِ موتور شناخته می‌شود', ytDescHuman_(global.YouTube, v130).keep === false);
  live(oldD + '\nسطرِ خودِ من', false);
  ok('۸.۵ توضیحی که شما در Studio عوض کرده‌اید دست نمی‌خورد', W.vids[v130].d === oldD + '\nسطرِ خودِ من' && W.upd === 0, W.vids[v130].d.slice(-60));
  W.vids[v130].p = 'private'; live(oldD, true);
  ok('۸.۶ ویدئویی که شما خصوصی کرده‌اید دست نمی‌خورد', W.vids[v130].d === oldD && W.upd === 0, String(W.upd));
  W.vids[v130].p = 'public';
  const stamped = () => !!JSON.parse(global.__PROPS[PK.SP_ONESHOT]).textAt;
  { const q = global.ytQuotaTake_; global.ytQuotaTake_ = (c) => c !== YT_COST.videosUpdate; const r1 = live(oldD, true), s1 = stamped(); global.ytQuotaTake_ = q;
    const vl = global.YouTube.Videos.list; global.YouTube.Videos.list = (p, x) => (p === 'snippet' ? { items: [] } : vl(p, x)); const r2 = live(oldD, true), s2 = stamped(); global.YouTube.Videos.list = vl;
    ok('۸.۷ سهمیه نبود یا متن خوانده نشد ⇒ دورِ بعد، نه «انجام شد»', r1 === false && !s1 && r2 === false && !s2 && live(oldD, true) === true && W.vids[v130].d === FIX, JSON.stringify([r1, s1, r2, s2])); }
  { const o = JSON.parse(global.__PROPS[PK.SP_ONESHOT]); o.ep = 131; delete o.textAt; global.__PROPS[PK.SP_ONESHOT] = JSON.stringify(o); W.upd = 0; const un = quiet(); let x; try { x = ytOneShotLive_(); } finally { un(); }
    ok('۸.۷-ب استثنای هنوز منتشرنشده: صبر، بی ثبتِ «انجام شد»', x === false && W.upd === 0 && !stamped()); }
  { const src = fs.readFileSync('src/27_YouTube.gs', 'utf8'), a = src.indexOf('try { ytOneShotLive_(); }');
    ok('۸.۸ دورِ دوره‌ای صدایش می‌زند، پس از انتشار و ترتیب', a > src.indexOf('try { ytPlOrderFix_(Math.min(60000, left() - 20000)); }') && src.indexOf('try { ytPlOrderFix_(Math.min(60000, left() - 20000)); }') > 0); }
  delete global.__PROPS[PK.SP_ONESHOT]; delete global.__PROPS[PK.YT_DUE]; CFG.YT_HOLD = HOLD; CFG.YT_SHOWS_OFF = OFF;
  for (const f in KEEP) global[f] = KEEP[f];
}

summary('۲۲.۶');
