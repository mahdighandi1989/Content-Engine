/* ══ آزمونِ ۲۴.۲ — تهِ هر گذرِ کتاب که هرگز به درس نرسید، گذری که دو درس شد، نمایه‌ای که درس شد، و گفتارِ پاکی که «موسیقی» خوانده شد
 * ۲۷ دسامبر، از دادهٔ واقعی: متنِ هر تکهٔ کتاب سرِ ۱۲٬۰۰۰ نویسه بریده می‌شد (آئودی ۶۳ تکه از ۸۶، هاسپرس ۹۶ از ۱۱۰) و دُمش در تکهٔ
 * بعد هم نبود؛ مرزِ درس وسطِ تکه می‌افتاد و درسِ ۸۹ متنِ انگلیسیِ یک گذر را گرفت و درسِ ۹۰ ترجمهٔ همان را؛ درس‌های ۹۶ تا ۹۸ از
 * کتاب‌نامه و نمایه ساخته شد. و ۲۱ لحظه از ۲۴ لحظهٔ کنارگذاشتهٔ کلیپ، موسیقیِ شنیدنی نداشت. همهٔ متن‌ها و صداهای این‌جا ساختگی‌اند. */
require('./lib/root.js');
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary, quiet } = L;
const J = JSON.stringify, P = () => global.__PROPS;
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };

/* ── کتابِ ساختگی: هر جمله شمارهٔ یکتا دارد، پس «گم شد؟» و «دو بار گفته شد؟» شمردنی است ── */
const DOC = ['Timestamp', 'File_ID', 'File_Name', 'New_Name', 'File_Link', 'Is_Chunk', 'Chunk_Number', 'Total_Chunks', 'Chunk_Page_Range', 'Document_Info',
  'Full_Text_Extraction', 'Farsi_Translation', 'Content_Analysis', 'Key_Points', 'Executive_Summary', 'Status', 'Audience_Takeaway'];
const sents = (tag, no, len) => { const o = []; let n = 0; while (n < len) { const s = tag === 'E' ? 'Sentence E' + no + '-' + (o.length + 1) + '# explains one more step of this argument in plain words.'
  : 'جملهٔ F' + no + '-' + (o.length + 1) + '# همان گامِ استدلال را به فارسیِ ساده بازمی‌گوید.'; o.push(s); n += s.length + 1; } return o.join(' '); };
const row = (fid, name, no, tot, en, fa, pts) => { const r = new Array(DOC.length).fill(''); r[0] = L.when(no); r[1] = fid; r[2] = name; r[4] = 'https://drive.google.com/file/d/' + fid + '/view';
  r[5] = 'بله'; r[6] = no; r[7] = tot; r[8] = 'صفحهٔ ' + no; r[10] = en; r[11] = fa; r[13] = pts || ''; r[14] = 'خلاصه'; r[15] = 'SUCCESS'; return r; };
const GEN = L.SRC.general;
const lay = (rows) => { L.mkSheet(GEN.id, [{ name: 'Document Analysis', hdr: DOC, rows: rows }]); _ssCache = null; __hdrCache = null; };
const partOf = (rows, tot) => { const v = new Array(SPART_HEADERS.length).fill(''); v[SP.FILE - 1] = 'B'; v[SP.NAME - 1] = 'کتابِ نمونه'; v[SP.SRC - 1] = GEN.title; v[SP.TAB - 1] = 'Document Analysis';
  v[SP.CHUNKS - 1] = tot || rows; v[SP.ROWS - 1] = '2-' + (rows + 1); return { vals: v, row: 2 }; };
const IDS = (t) => (String(t).match(/[EF]\d+-\d+(?=#)/g) || []);
const read = (part, no, slice, budget, refuse) => readPartChunks_(part, no, budget || CFG.SPECIAL_SOURCE_CHARS, slice || 1, 0, refuse);
/** همان راهی که تولید می‌رود: مکان‌نما کدگذاری می‌شود، ذخیره می‌شود، و درسِ بعد از همان‌جا. */
const lessons = (part, max) => { const out = []; let cur = { no: 1, slice: 1 }; for (let i = 0; i < (max || 60); i++) { const s = read(part, cur.no, cur.slice); if (s.error) throw new Error(s.error); if (!s.chunks.length) { out.tail = s; break; }
  out.push(s); cur = spCursor_(spCursorOf_(s.toNo, s.toSlice, s.toSlices)); if (!s.more) break; } return out; };

console.log('=== الف) متنِ کاملِ هر گذر، در یک درس ===');
{
  const SZ = [[9000, 8000], [17000, 16000], [12500, 13500], [15146, 14200], [4000, 3800], [22000, 21000], [16000, 9000], [13900, 0], [12800, 12900], [300, 280], [18000, 17500], [14000, 13000]];
  lay(SZ.map((z, i) => row('B', 'کتابِ نمونه', i + 1, SZ.length, sents('E', i + 1, z[0]), z[1] ? sents('F', i + 1, z[1]) : '', 'نکتهٔ ' + (i + 1))));
  const part = partOf(SZ.length), all = lessons(part), told = [].concat.apply([], all.map((s) => [].concat.apply([], s.chunks.map((c) => IDS(c.text)))));
  const want = [].concat.apply([], SZ.map((z, i) => IDS(sents('E', i + 1, z[0])).concat(z[1] ? IDS(sents('F', i + 1, z[1])) : [])));
  const miss = want.filter((x) => told.indexOf(x) < 0), twice = told.filter((x, i) => told.indexOf(x) !== i);
  ok('الف.۱ هیچ جمله‌ای گم نمی‌شود — تهِ گذرِ بلندتر از ۱۲٬۰۰۰ نویسه هم می‌رسد', miss.length === 0, miss.length + ' از ' + want.length + ' گم؛ نمونه: ' + miss.slice(0, 3));
  ok('الف.۲ و هیچ جمله‌ای دو بار گفته نمی‌شود', twice.length === 0 && told.length === want.length, twice.slice(0, 3) + ' · ' + told.length + '/' + want.length);
  ok('الف.۳ ترتیبِ کتاب به هم نمی‌خورد', J(told) === J(want));
  ok('الف.۴ مرزِ هیچ درسی وسطِ یک تکه نیست', all.every((s) => s.toSlice === s.toSlices), J(all.map((s) => s.toNo + ':' + s.toSlice + '/' + s.toSlices)));
  const where = (tag, no) => all.findIndex((s) => s.chunks.some((c) => c.text.indexOf(tag + no + '-1#') >= 0));
  ok('الف.۵ متن و ترجمهٔ هر گذر در همان یک درس است', SZ.every((z, i) => !z[1] || where('E', i + 1) === where('F', i + 1)), J(SZ.map((z, i) => [where('E', i + 1), where('F', i + 1)])));
  const top = Math.max.apply(null, all.map((s) => s.chars)), lim = CFG.SPECIAL_SOURCE_CHARS * Math.max(CFG.SPECIAL_BUDGET_SLACK, CFG.SPECIAL_POOR_SLACK);
  ok('الف.۶ و درس بی‌سقف نمی‌شود؛ داورِ «فراتر از خام» همان متن را کامل می‌بیند', top <= lim && lim <= CFG.AUDIT_LESSON_PROMPT_MAX, top + ' ≤ ' + lim + ' ≤ ' + CFG.AUDIT_LESSON_PROMPT_MAX);
  ok('الف.۷ برش‌ها به بودجهٔ فراخوان بسته نیست (مکان‌نما شمارهٔ برش را نگه می‌دارد)', [3000, 9000, 27000, 42000].every((b) => { const s = read(part, 6, 1, b).chunks[0] || {}; return s.no === 6 && s.slices === (read(part, 6, 1).chunks[0] || {}).slices; }));
}
{
  /* گذرِ بزرگ‌تر از یک درس: دو سهم، و هر سهم همان جای متن و همان جای ترجمه */
  lay([row('B', 'کتابِ نمونه', 1, 2, sents('E', 1, 41000), sents('F', 1, 37000), 'نکتهٔ پایانی'), row('B', 'کتابِ نمونه', 2, 2, sents('E', 2, 9000), sents('F', 2, 9000))]);
  const all = lessons(partOf(2)), of = (s, t) => IDS(s.chunks.map((c) => c.text).join(' ')).filter((x) => x.indexOf(t + '1-') === 0).map((x) => Number(x.split('-')[1]));
  const e = all.map((s) => of(s, 'E')), f = all.map((s) => of(s, 'F')), nE = IDS(sents('E', 1, 41000)).length, nF = IDS(sents('F', 1, 37000)).length;
  const share = (a, n) => a.length ? [a[0] / n, a[a.length - 1] / n] : [];
  ok('الف.۸ گذرِ ۷۸هزارنویسه‌ای دو درس می‌شود، بی گم‌شده و بی تکرار', all.length === 3 && [].concat.apply([], e).length === nE && [].concat.apply([], f).length === nF, J(all.map((s) => s.chunks.map((c) => c.no + '.' + c.slice))) );
  ok('الف.۹ و هر درس همان جای متن و همان جای ترجمه را دارد — نه متن امروز و ترجمه‌اش فردا', all.length === 3 && [0, 1].every((i) => { const a = share(e[i], nE), b = share(f[i], nF); return a.length && b.length && Math.abs(a[0] - b[0]) < 0.06 && Math.abs(a[1] - b[1]) < 0.06; }), J([e, f].map((x) => x.map((y) => [y[0], y[y.length - 1]]))));
  ok('الف.۱۰ نکته‌های آن گذر با سهمِ آخرش می‌آید، یک بار', all.length === 3 && !/نکتهٔ پایانی/.test(J(all[0].chunks)) && (J(all[1].chunks).match(/نکتهٔ پایانی/g) || []).length === 1);
  const odd = evenCut_('الف'.repeat(9000), 3), dot = evenCut_('آ'.repeat(5000) + '. ' + 'ب'.repeat(5000), 2), three = evenCut_(sents('F', 1, 9000), 3);
  ok('الف.۱۱ برشِ سهم‌ها روی پایانِ جمله است و هیچ نویسه‌ای را گم یا دوباره نمی‌کند، حتی متنی بی فاصله', odd.join('') === 'الف'.repeat(9000) && odd.length === 3 && dot[0].slice(-1) === '.' && dot.join('').length === 10002 &&
    three.length === 3 && three.join('') === sents('F', 1, 9000) && three.every((x) => /بازمی‌گوید\.$/.test(x)), J([odd.map((x) => x.length), three.map((x) => x.slice(-14))]));
}
{
  /* ته‌ماندهٔ کوچک تنها درس نمی‌شود، ولی سقفی هم هست؛ و سقفِ شمارِ قطعه سخت می‌ماند */
  const two = (a, b) => { lay([row('B', 'ک', 1, 2, sents('E', 1, a), ''), row('B', 'ک', 2, 2, sents('E', 2, b), '')]); return read(partOf(2), 1).chunks.map((c) => c.no); };
  ok('الف.۱۲ تکهٔ کوچکِ سرِ راه با گذرِ بزرگِ بعدی یک درس می‌شود؛ جایی که از سقف می‌گذرد نه', two(3000, 47500).indexOf(2) > 0 && two(6000, 47500).indexOf(2) < 0 && two(20000, 30000).indexOf(2) < 0);
  lay(Array.from({ length: 60 }, (_, i) => row('B', 'ک', i + 1, 60, sents('E', i + 1, 90), '')));
  const many = read(partOf(60), 1);
  ok('الف.۱۳ شصت تکهٔ ریز: بیش از سقفِ شمارِ قطعه در یک درس نمی‌آید', many.chunks.length === CFG.SPECIAL_MAX_CHUNKS && many.more === true, many.chunks.length + ' قطعه، ' + many.chars + ' نویسه');
  lay([row('B', 'ک', 1, 1, sents('E', 1, 20000), sents('F', 1, 19000))]);
  const no = read(partOf(1), 1, 1, 9000, true), yes = read(partOf(1), 1, 1, 9000);
  ok('الف.۱۴ برای قسمتِ دومِ همان پادکست: گذری که جا نمی‌شود نصفه نمی‌آید، و گفته می‌شود چرا', no.full === true && no.chunks.length === 0 && no.more === true && yes.full === false && yes.chunks.length === yes.toSlices, J([no.full, no.chunks.length, yes.chunks.length]));
}

console.log('=== ب) نمایه، فهرستِ مطالب و کتاب‌نامه درس نیست ===');
const WORDS = 'abstraction belief causation definition evidence freedom generality hypothesis inference judgment knowledge language meaning necessity observation perception quality reason sense truth'.split(' ');
const INDEX = '[Page 401]\n' + WORDS.map((w, i) => w + ', ' + (12 + i * 7) + '–' + (15 + i * 7) + ', ' + (140 + i) + '\n  problem of, ' + (30 + i) + (i % 4 ? '' : '\n  see also ' + WORDS[(i + 3) % 20])).join('\n');
const CONTENTS = 'Contents\n' + WORDS.map((w, i) => (i + 1) + '. The Shape of ' + w + ' and Its Limits ' + (3 + i * 11)).join('\n') + '\nنمایه ۲۴۱\nپیش‌گفتار ۷';
const BIB = 'Further Reading\n' + WORDS.map((w, i) => 'Harrowgate, ' + 'ABCDEFG'[i % 7] + '. The ' + w + ' of Ordinary Things. Northport: Hill Press, ' + (1951 + i * 3) + '. A clear survey of the topic for beginners.').join('\n');
const BIBFA = 'کتاب‌نامه\n' + WORDS.map((w, i) => 'رستگارِ نمونه، هوشنگ. منطقِ روزمره، جلدِ ' + (i + 1) + '. تهران: نشرِ نمونه، ' + ['۱۳۸۷', '۱۳۹۱', '۱۳۷۵'][i % 3] + '.').join('\n');
{
  const NAME = 'نمایه یا فهرستِ مطالب';
  ok('ب.۱ نمایه و فهرستِ مطالب از شکلِ سطرها شناخته می‌شود', backMatter_(INDEX) === NAME && backMatter_(CONTENTS) === NAME, [backMatter_(INDEX), backMatter_(CONTENTS)].join(' | '));
  ok('ب.۲ کتاب‌نامه هم — انگلیسی و فارسی، با نامِ خودش', backMatter_(BIB) === 'کتاب‌نامه' && backMatter_(BIBFA) === 'کتاب‌نامه', [backMatter_(BIB), backMatter_(BIBFA)].join(' | '));
  const LES = sents('E', 1, 9000).replace(/\. /g, '.\n'), EXR = Array.from({ length: 30 }, (_, i) => (i + 1) + '. Solve ' + (i + 2) + 'x + 3 = ' + (i * 4 + 15)).join('\n');
  const HIST = Array.from({ length: 30 }, (_, i) => 'In ' + (1801 + i) + ' the school of ' + WORDS[i % 20] + ' changed its view, and by the end of the decade most of its members had given up the older reading.').join('\n');
  ok('ب.۳ متنِ درس، تمرینِ ریاضی و تاریخِ پر از سال، درس می‌مانند', [LES, EXR, HIST, sents('F', 1, 9000).replace(/\. /g, '.\n'), ''].every((t) => backMatter_(t) === ''), J([LES, EXR, HIST].map(backMatter_)));
  ok('ب.۴ فهرستِ «برای مطالعهٔ بیشتر» در تهِ یک گذر، خودِ گذر را نمی‌اندازد', backMatter_(LES + '\n' + BIB) === '' && backMatter_(LES + '\n' + INDEX) === '');
  ok('ب.۵ رونوشتِ ویدئو و صوت هرگز به این سنجه نمی‌رسد', chunkTextCols_(L.TVH).raw.length === 0 && chunkTextCols_(['شماره قطعه', 'متن کامل پیاده‌سازی شده', 'ترجمه فارسی']).raw.length === 0 && chunkTextCols_(DOC).raw.length === 1);
  const mk = [CONTENTS, sents('E', 2, 15000), sents('E', 3, 16000), INDEX, sents('E', 5, 15000), BIB, INDEX];
  lay(mk.map((t, i) => row('B', 'کتابِ نمونه', i + 1, 7, t, /^Sentence/.test(t) ? sents('F', i + 1, 15000) : 'ترجمهٔ همان فهرست')));
  const all = lessons(partOf(7)), at = (i) => all[i] || { back: [] }, used = [].concat.apply([], all.map((s) => s.chunks.map((c) => c.no)));
  ok('ب.۶ درس‌ها فقط از تکه‌های درس‌اند و ردشده‌ها با نام گفته می‌شوند', J(used.filter((x, i) => used.indexOf(x) === i)) === '[2,3,5]' && J(at(0).back) === J([{ no: 1, kind: NAME }]), J(used) + ' · ' + J(all.map((s) => s.back)));
  ok('ب.۷ «قطعهٔ ۲–۲» نوشته می‌شود، نه «۱–۲»', at(0).fromNo === 2 && at(0).toNo === 2);
  ok('ب.۸ وقتی پس از آخرین درس فقط کتاب‌نامه و نمایه مانده، قسمت همین‌جا تمام است', all.length === 3 && all[2].more === false && all[1].more === true, J(all.map((s) => s.more)));
  ok('ب.۹ و علت خواندنی است', backNote_(at(2).back) === 'درس نشد: قطعهٔ 4، 7 (' + NAME + ') — قطعهٔ 6 (کتاب‌نامه)' && backNote_([]) === '', backNote_(at(2).back));
  lay([sents('E', 1, 15000), ''].map((t, i) => row('B', 'ک', i + 1, 2, t, t ? sents('F', 1, 15000) : '')));
  ok('ب.۱۰ تکه‌ای که هنوز پیاده نشده «نمایه» نیست: قسمت باز می‌ماند', read(partOf(2), 1).more === true && read(partOf(2), 1).back.length === 0);
}

console.log('=== پ) از درِ خودِ تولید ===');
CFG.SERIES_AUTO_CAT_TRUST = true;
L.setJudge((es) => ({ verdicts: es.map((e, i) => ({ key: e.key, isCourse: 'بله', score: '85', kindOfContent: 'کتابِ آموزشی', about: 'آموزش.', topic: 'منطق', category: 'علمی و آموزشی', level: 'میانی', related: '', orderHint: String(i + 1), why: 'درس است.' })) }));
L.installStub();
const asked = [], base = global.__STUB;
global.__STUB = (url, body) => { const t = body && body.contents ? String(body.contents[0].parts[0].text || '') : ''; if (t.indexOf('قاعده‌های سختِ این برنامه') !== -1) asked.push(t); return base(url, body); };
const born = (rows) => { global.__SS = {}; global.__FILES.length = 0; Object.keys(P()).forEach((k) => { if (!/TOKEN|CHAT|KEY/.test(k)) delete P()[k]; }); L.buildSources([]); lay(rows); asked.length = 0;
  hush(() => { L.syncAll(40); judgeSeries(false, Date.now() + 60000); }); };
const make = () => { delete P()[PK.SP_PENDING]; delete P()[PK.SP_WRITING]; asked.length = 0; const r = hush(() => produceSpecialEpisode({ manual: true })); return { r: r, ids: IDS(asked[0] || ''), text: asked[0] || '' }; };
const files_ = () => global.__FILES.filter((x) => !x._trashed && x.getName() === '_special.json').map((x) => x.getBlob().getDataAsString());
const logs = () => { const sh = getHub_().getSheetByName(CFG.LOG_TAB || '_گزارش'); return sh.getRange(1, 1, sh.getLastRow(), 2).getValues().map((r) => String(r[1])); };
{
  born([CONTENTS, sents('E', 2, 17000), sents('E', 3, 16000), BIB, INDEX, INDEX, INDEX, INDEX].map((t, i) => row('BK', 'کتابِ منطقِ نمونه.pdf', i + 1, 8, t, /^Sentence/.test(t) ? sents('F', i + 1, 15500) : 'ترجمهٔ همان فهرست')));
  const a = make(), b = make(), c = make();
  const last = (t, no, n) => t + no + '-' + IDS(sents(t, no, n)).length;
  ok('پ.۱ آخرین جملهٔ گذرِ ۱۷هزارنویسه‌ای و آخرین جملهٔ ترجمه‌اش به نویسنده می‌رسد', a.r.ok === true && a.ids.indexOf(last('E', 2, 17000)) > 0 && a.ids.indexOf(last('F', 2, 15500)) > 0, J([a.r.ok, a.ids.length]));
  ok('پ.۲ درسِ بعد از گذرِ بعد است، کامل، بی یک جمله از گذرِ قبل', b.r.ok === true && b.ids.length > 0 && b.ids.every((x) => /^[EF]3-/.test(x)) && b.ids.indexOf(last('F', 3, 15500)) > 0, J([b.r.ok, b.ids.slice(0, 2)]));
  ok('پ.۳ از کتاب‌نامه و نمایه درسی ساخته نمی‌شود؛ مجموعه بسته می‌شود', c.r.ok === false && asked.length === 0, J(c.r).slice(0, 160));
  const lg = logs().filter((x) => /درس نشد: /.test(x));
  ok('پ.۴ و در سیاهه گفته می‌شود کدام قطعه‌ها درس نبودند و چرا', lg.some((x) => /قطعهٔ 1 \(نمایه یا فهرستِ مطالب\)/.test(x)) && lg.some((x) => /قطعهٔ 4 \(کتاب‌نامه\) — قطعهٔ 5، 6، 7، 8 \(نمایه یا فهرستِ مطالب\)/.test(x)), J(lg).slice(0, 400));
  ok('پ.۸ و کتابی که فقط نمایه‌اش مانده، با همان علت «تمام‌شده» می‌خورد', logs().some((x) => /تمام‌شده علامت خورد\. درس نشد: قطعهٔ 4 \(کتاب‌نامه\) — قطعهٔ 5، 6، 7، 8 \(/.test(x)), J(logs().filter((x) => /تمام‌شده/.test(x))).slice(0, 300));
  const doc = files_();
  ok('پ.۵ و در پوششِ همان درس هم', doc.length === 2 && doc.some((x) => /درس نشد: قطعهٔ 1/.test(x)), doc.length + ' پرونده');
  const open = doc.map((x) => JSON.parse(x)).sort((x, y) => x.fromNo - y.fromNo).map((x) => [x.fromNo, x.more]);
  ok('پ.۷ «ادامه دارد» فقط وقتی درسی مانده: پس از آخرین درس، نمایه و کتاب‌نامه «ادامه» نیست', J(open) === '[[2,true],[3,false]]', J(open));
}
{
  /* هشت تکه در رجیستری، ولی امروز ردیفِ آخرش در شیت پیدا نمی‌شود: درس از هفت تکه ساخته می‌شود و «ادامه دارد» راست است */
  const eight = Array.from({ length: 8 }, (_, i) => row('BK', 'کتابِ منطقِ نمونه.pdf', i + 1, 8, sents('E', i + 1, 2600), sents('F', i + 1, 2300)));
  const cut = [7, 8].map((n) => { born(eight); lay(eight.slice(0, n)); const m = make(), d = files_().map((x) => JSON.parse(x)); return [m.r.ok, d.length].concat(d[0] ? [d[0].toNo, d[0].totalChunks, d[0].more] : []); });
  ok('پ.۹ تکه‌ای که هست ولی امروز خوانده نشد «ادامه» است؛ همان کتاب وقتی همه‌اش آمد، تمام', J(cut) === '[[true,1,7,8,true],[true,1,8,8,false]]', J(cut));
}
{
  /* سه قسمتِ یک دوره: نخستین گذرِ قسمتِ دوم در جای ماندهٔ درسِ یک جا نمی‌شود ⇒ نصفه نمی‌آید، و قسمتِ سوم هم جلوتر از آن نمی‌افتد */
  const LEN = { V1: 15000, V2: 160000, V3: 6000 }, rows = [].concat.apply([], Object.keys(LEN).map((k, i) => [1, 2, 3, 4].map((c) => L.tRow(k, '0' + (i + 1) + '_دورهٔ نمونه.mp4', c, 4, L.when(i * 4 + c), () => sents('F', (i + 1) * 10 + c, LEN[k] / 4)))));
  global.__SS = {}; global.__FILES.length = 0; Object.keys(P()).forEach((k) => { if (!/TOKEN|CHAT|KEY/.test(k)) delete P()[k]; }); L.buildSources([]); _ssCache = null; __hdrCache = null;
  L.mkSheet(L.SRC.trading.id, [{ name: 'Video Analysis', hdr: L.TVH, rows: rows }]);
  hush(() => { L.syncAll(40); judgeSeries(false, Date.now() + 60000); });
  const got = [1, 2, 3, 4, 5, 6, 7].map(() => make().ids.map((y) => y.split('-')[0]).filter((y, i, a) => a.indexOf(y) === i)).filter((x) => x.length);
  ok('پ.۶ گذری که در درسِ امروز جا نمی‌شود، درسِ فرداست — و قسمتِ سوم از قسمتِ دوم جلو نمی‌افتد', J(got[0]) === J(['F11', 'F12', 'F13', 'F14']) &&
    J([].concat.apply([], got)) === J(['F11', 'F12', 'F13', 'F14', 'F21', 'F22', 'F23', 'F24', 'F31', 'F32', 'F33', 'F34']), J(got));
}

console.log('=== ت) گفتارِ پاکِ کلیپ «موسیقی» نیست ===');
let np = false; try { cp.execFileSync('python3', ['-c', 'import numpy'], { stdio: 'ignore' }); np = true; } catch (e) {}
const R = require('../tools/render.js'), MKIT = require('../tools/mediakit.js');
let FF = null; try { FF = R.ffmpegExe(); } catch (e) {}
if (!np || !FF) ok('ت.۰ numpy یا ffmpeg نیست؛ این بخش در رانر است', true);
else {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v242-')), f = (n) => path.join(d, n);
  /* گفتارِ ساختگی با واکه‌های کشیده و زیروبمِ آرام‌لغزان — همان چیزی که سنجهٔ اول نُت می‌خواند. آکورد، آواز و سکوت کنارش. */
  cp.execFileSync('python3', ['-c', `
import sys,wave,numpy as np
d=sys.argv[1]; sr=44100; rng=np.random.default_rng(7); T=24; t=np.arange(sr*T)/sr
def w(n,x):
    x=np.clip(x,-.98,.98); y=(np.repeat(x[:,None],2,1)*32767).astype('<i2')
    with wave.open(d+'/'+n+'.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes(y.tobytes())
def rms(x): return np.sqrt((x**2).mean())
def voice(gap):
    f0=np.zeros(len(t)); env=np.zeros(len(t)); a=0
    while a<len(t):
        n=int(sr*rng.uniform(.30,.42)); b=min(len(t),a+n); u=np.linspace(0,1,b-a); p=rng.uniform(105,150)
        f0[a:b]=p*(1+rng.choice([-1,1])*.055*u); env[a:b]=np.minimum(1,np.minimum(u,1-u)*9)
        a=b+int(sr*(rng.uniform(.05,.3) if gap else 0))
    ph=2*np.pi*np.cumsum(f0)/sr
    return .16*env*sum(np.sin(k*ph)/k**.8 for k in range(1,16))/2 if gap else .16*(.55+.45*env)*sum(np.sin(k*ph)/k**.8 for k in range(1,16))/2
def chords(parts=(1,.6,.35)):
    x=np.zeros(len(t))
    for i,ch in enumerate([[220,277,330],[196,247,294],[175,220,262],[165,208,247]]*3):
        a=int(i*2*sr); b=min(len(t),a+2*sr)
        for q in ch:
            for h,g in enumerate(parts): x[a:b]+=g*np.sin(2*np.pi*q*(h+1)*t[a:b])
    return x
sp=voice(True); fast=voice(False); mu=chords(); mu*=rms(sp)/rms(mu)
no=.0002*rng.standard_normal(len(t))
w('speech',sp+no); w('mix',sp+mu*.5); w('bed',mu*.5)
perc=rng.standard_normal(len(t))*np.where(t%.25<.2,1,.8); perc*=rms(sp)/rms(perc)
w('leakLow',sp+mu*10**(-48/20)+no); w('leakHigh',sp+perc*10**(-11/20)+no)
sing=np.zeros(len(t))
for i in range(int(T/.6)):
    a=int(i*.6*sr); b=min(len(t),a+int(.52*sr)); q=[196,220,247,262,294][i%5]; u=np.linspace(0,1,b-a)
    sing[a:b]=.16*np.minimum(1,np.minimum(u,1-u)*12)*sum(np.sin(2*np.pi*q*k*t[a:b])/k**.8 for k in range(1,12))
w('sing',sing+no); w('none',no*.5); w('loudbed',mu*10**(9/20)); w('fast',fast+no); w('quietbed',mu*10**(-24/20)); w('quiet',(sp+no)*10**(-9/20)); w('restQuiet',mu*.5*10**(-9/20))
`, d]);
  const gate = (v, r) => JSON.parse(cp.execFileSync('python3', ['tools/musicgate.py'].concat(r ? ['--voice', f(v + '.wav'), f(r + '.wav')] : [f(v + '.wav')]), { encoding: 'utf8' }));
  const one = gate('speech'), two = gate('speech', 'bed');
  ok('ت.۱ همان ایراد بازتولید می‌شود: سنجهٔ اول گفتارِ پاک را موسیقی می‌خوانَد', one.music === true && one.tonal > 0.12, J(one));
  ok('ت.۲ و داورِ دوم همان گفتار را گفتار می‌شنود', two.music === false && two.sung <= 0.02 && two.left < -28, J(two));
  const lo = gate('leakLow', 'bed'), hi = gate('leakHigh', 'bed');
  ok('ت.۳ ته‌ماندهٔ ناشنیدنی می‌گذرد، ته‌ماندهٔ شنیدنی نه — با عدد', lo.music === false && hi.music === true && /موسیقی در گفتار مانده \(1\d دسی‌بل/.test(hi.why), J([lo, hi]));
  const sg = gate('sing', 'bed'), no = gate('none', 'bed'), lb = gate('speech', 'loudbed');
  ok('ت.۴ آوازِ جداشده گفتار نیست', sg.music === true && /آواز است/.test(sg.why), J(sg));
  ok('ت.۵ کلیپی که گفتار ندارد با سکوت جایگزین نمی‌شود', no.music === true && /گفتاری در صدای کلیپ نبود/.test(no.why), J(no));
  ok('ت.۶ ترانه (موسیقیِ بلندتر از صدا) کنار می‌رود', lb.music === true && /از گفتار بلندتر/.test(lb.why), J(lb));
  const fq = gate('fast', 'quietbed'), fl = gate('fast', 'bed');
  ok('ت.۷ گفتارِ بی‌مکث: موسیقیِ خیلی آرام می‌گذرد، موسیقیِ بلند نه — چون کفی برای سنجیدن نیست', fq.music === false && fl.music === true && /مانده/.test(fl.why), J([fq, fl]));

  /* راهِ رانر: جداسازِ بدل، داورِ واقعی، ffmpegِ واقعی */
  const real = cp.execFileSync('python3', ['-c', 'import sys;print(sys.executable)'], { encoding: 'utf8' }).trim(), bin = f('bin'), keep = process.env.PATH; fs.mkdirSync(bin);
  const sep = (v, r) => fs.writeFileSync(path.join(bin, 'python3'), '#!/bin/sh\ncase "$1" in\n*vocalsep.py) cp "' + f(v + '.wav') + '" "$3"; ' + (r ? 'cp "' + f(r + '.wav') + '" "$4"; ' : '') +
    'echo \'{"ok": true, "why": "", "sec": 3.2}\' ;;\n*) exec "' + real + '" "$@" ;;\nesac\n', { mode: 0o755 });
  const on = (g) => { process.env.PATH = bin + ':' + keep; try { return g(); } finally { process.env.PATH = keep; } };
  fs.copyFileSync(f('mix.wav'), f('m1.wav')); sep('quiet', 'restQuiet');
  const v1 = on(() => R.voiceOnly(f('m1.wav'), d)), lv = (n) => R.meanDbAt(f(n), 0, 24);
  ok('ت.۸ گفتارِ جداشده جای صدای کلیپ می‌نشیند و به بلندیِ گوینده می‌رسد', v1.ok === true && v1.sec === 3.2 && lv('m1.wav') - lv('quiet.wav') > 5 && gate('m1', 'bed').music === false, J([v1, lv('quiet.wav'), lv('m1.wav')]));
  fs.copyFileSync(f('mix.wav'), f('m2.wav')); sep('leakHigh', 'bed');
  const v2 = on(() => R.voiceOnly(f('m2.wav'), d));
  ok('ت.۹ جداسازیِ ناموفق صدای کلیپ را عوض نمی‌کند و علت می‌گوید', v2.ok === false && /پس از جداسازی هم: موسیقی در گفتار مانده/.test(v2.why) && fs.readFileSync(f('m2.wav')).equals(fs.readFileSync(f('mix.wav'))), J(v2));
  fs.rmSync(path.join(d, 'vr-m1.wav'), { force: true }); sep('quiet', '');
  const v3 = on(() => { try { return R.voiceOnly(f('m1.wav'), d); } catch (e) { return { threw: String(e.message).slice(0, 120) }; } });
  ok('ت.۱۰ باقی‌مانده نرسید ⇒ سنجیده نشد ⇒ نه (شک یعنی نه)', v3.ok === false && /سنجهٔ موسیقی نشد/.test(v3.why), J(v3));

  /* و خودِ لای‌گذاری: لحظه با گفتارِ جداشده می‌نشیند، و لحظه‌ای که موسیقی در آن مانده کنار می‌رود */
  const ff = (a) => cp.execFileSync(FF, ['-hide_banner', '-loglevel', 'error', '-y'].concat(a), { stdio: 'pipe' });
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=24', '-i', f('mix.wav'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', f('clip.mp4')]);
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=24:d=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', f('sil.mp4')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=300:d=40', '-ac', '1', '-c:a', 'pcm_s16le', f('narr.wav')]);
  const mp = { got: { C: { file: f('clip.mp4'), info: MKIT.probe(FF, f('clip.mp4')) } }, moCut: [{ ok: true, m: { at: 20 }, url: 'C', from: 1, len: 20 }] };
  const put = () => { const was = MKIT.splice, notes = [], work = fs.mkdtempSync(path.join(d, 'w')); let got = [];
    MKIT.splice = (x, s, w, parts, out) => { got = parts.map((q) => ({ at: q.at, music: gate2(q.a) })); fs.copyFileSync(s, out); return { inserts: [] }; };
    fs.copyFileSync(f('sil.mp4'), f('dest.mp4')); try { const r = on(() => R.spliceMoments({ moments: [{}] }, [{}], mp, f('sil.mp4'), f('narr.wav'), f('dest.mp4'), work, notes)); return { got: got, st: r.stat, notes: notes.join(' | ') }; } finally { MKIT.splice = was; } };
  const gate2 = (p) => JSON.parse(cp.execFileSync('python3', ['tools/musicgate.py', '--voice', p, f('bed.wav')], { encoding: 'utf8' })).music;
  sep('speech', 'bed'); const p1 = put(); sep('leakHigh', 'bed'); const p2 = put();
  ok('ت.۱۱ لحظهٔ آهنگ‌دار با گفتارِ خالصِ خودش در ویدئو می‌نشیند', p1.got.length === 1 && p1.got[0].music === false && p1.st.made === 1 && p1.st.separated === 1 && /موسیقی جدا شد \(3\.2ث\)/.test(p1.notes), J(p1));
  ok('ت.۱۲ و لحظه‌ای که موسیقی در آن مانده کنار می‌رود، با علت', p2.got.length === 0 && p2.st.music === 1 && /لحظه کنار رفت/.test(p2.notes) && /پس از جداسازی هم/.test(p2.notes), J(p2));
  fs.rmSync(d, { recursive: true, force: true });
}

summary('۲۴.۲');
