/* ریلزِ اینستاگرامِ درس‌نامه (بخشِ ۳۸، ۹.۲۱).
 *
 * سنجه‌ها خودِ توابع را می‌دوانند. مرزهایی که مهم‌اند:
 *   ۱) فقط درسی که ویدئوی **عمومیِ** یوتیوب دارد، به ترتیب از اولین — ریلزی که پیوندش نیست وعدهٔ دروغ است.
 *   ۲) تاریخ، «امروز»، «پادکست» در متنِ ریلز نمی‌ماند؛ دعوت به یوتیوب از **کد** می‌آید، نه از مدل.
 *   ۳) همه‌چیزِ ریلز در زیرپوشهٔ «اینستاگرام»ِ همان قسمت — نه خودِ پوشهٔ قسمت (ytVideoIn_/ytAudioParts_).
 *   ۴) سه‌تای اول بی تأیید منتشر نمی‌شوند؛ کلید فقط در سرآیند؛ سهمِ روزانه.
 *   ۵) خطِ وضعیت همیشه هست و هایلایت را «کارِ شما» می‌گوید؛ گیرکردن مسئلهٔ روز است، «منتظرِ تأیید» نه.
 */
require('./lib/root.js');
const fs = require('fs');
const { Spread } = require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';
CFG.IG_QUOTE_ON = false;   // ۱۲.۳: ترتیبِ صف بی ریلزِ افزودهٔ «جملهٔ کوتاه» سنجیده می‌شود؛ آن قالب در run_owner115 §۱۵

let pass = 0;
const ok = (n, c, info) => {
CFG.IG_LESSON_IMAGES = true;   // ۱۰.۶: سدِ نقاشی‌های درس هنوز سنجیده می‌شود؛ پیش‌فرض خاموش است
  if (!c) { console.log('  ❌ ' + n + (info ? ' — ' + info : '')); throw new Error('FAILED: ' + n); }
  pass++; console.log('  ✅ ' + n + (info ? ' — ' + String(info).slice(0, 220) : ''));
};
const hub = new Spread('HUB');
global.getHub_ = () => hub;
const sent = [], queued = [];
global.tgSend_ = m => { sent.push(m); return true; };
global.mailQueue_ = (k, t, b) => { queued.push(t); return true; };

console.log('=== ۱) کدام درس بعدی است — مجموعه به مجموعه، درس به درس، بی جاافتادن (۹.۳۰) ===');
{
  /* «از ابتدا مصباح … بدون هیچ جاافتادنی کامل … بعد آئودی … تا برسی به چیزی که الان در جریانه و به موازاتش».
     مصباح = قسمت‌های ۱، ۲، ۳ و مرورِ بزرگِ ۱۰؛ آئودی = ۴، ۵، ۶ (شماره‌های سراسری یک‌درمیان، همان شکلِ واقعی). */
  const P = (id, priv) => ({ videoId: id, url: 'https://youtu.be/' + id, privacy: priv || 'public', series: '' });
  const order = [{ name: 'مصباح', eps: [{ ep: 1, lesson: 1 }, { ep: 2, lesson: 2 }, { ep: 3, lesson: 3 }, { ep: 10, recap: 1, lesson: 0 }] },
                 { name: 'آئودی', eps: [{ ep: 4, lesson: 1 }, { ep: 5, lesson: 2 }, { ep: 6, lesson: 3 }] }];
  const pub = { 'special:1': P('a1'), 'special:2': P('a2'), 'special:3': P('a3'), 'special:10': P('a10'),
                'special:4': P('b1'), 'special:5': P('b2'), 'special:6': P('b3'), 'variety:1': P('x1') };
  const nx = (st, pb) => igNextEp_(pb || pub, st, order);
  ok('۱.۱ اول مصباح از درسِ ۱ — نه کوچک‌ترین شمارهٔ سراسری از هر مجموعه', nx({}).ep === 1 && nx({}).series === 'مصباح' && nx({}).lesson === 1);
  ok('۱.۲ درس به درس، و مرورِ بزرگ سرِ جای خودش؛ بعد از تمام شدنِ مصباح، آئودی از درسِ ۱',
     nx({ done: '1' }).ep === 2 && nx({ done: '1,2,3' }).ep === 10 && nx({ done: '1,2,3' }).recap === true && nx({ done: '1,2,3,10' }).ep === 4);
  ok('۱.۳ درسی که در حالِ ساخت است، درسِ بعدیِ همان مجموعه را نمی‌بندد (ساخت هم‌زمان، انتشار به ترتیب)',
     nx({ inflight: [{ ep: 1 }] }).ep === 2);
  const gapPub = Object.assign({}, pub, { 'special:2': P('a2', 'unlisted') });
  const sg = { done: '1' };
  const g1 = nx(sg, gapPub);
  ok('۱.۴ جاافتاده (درسِ ۲ عمومی نیست ولی ۳ هست) ⇒ مصباح همان‌جا می‌ایستد، درسِ ۳ **رد نمی‌شود**، آئودی هم شروع نمی‌شود (۹.۵۱)',
     g1 === null && sg.gaps.length === 1 && /مصباح.*درسِ 2/.test(sg.gaps[0]) && nx({}, gapPub).ep === 1, JSON.stringify([g1, sg.gaps]));
  const capPub = Object.assign({}, pub); delete capPub['special:10'];
  const sc = {};
  ok('۱.۵ به آخرِ منتشرشده رسید (مرورِ ۱۰ هنوز منتشر نشده) ⇒ «همراهِ تولید»، نه جاافتاده — و آئودی منتظرِ تمام شدنِ مصباح (۹.۵۱)',
     nx(Object.assign(sc, { done: '1,2,3' }), capPub) === null && !sc.gaps.length && sc.caught.indexOf('مصباح') !== -1);
  const fNow = { fails: { '2': CFG.IG_TRY_MAX }, failAt: { '2': Date.now() }, done: '1' };
  const fOld = { fails: { '2': CFG.IG_TRY_MAX }, failAt: { '2': Date.now() - 30 * 3600000 }, done: '1' };
  ok('۱.۶ سقفِ تلاش ⇒ مجموعه سرِ همان درس می‌ایستد (نه رد)، و پس از IG_RETRY_H همان درس دوباره',
     nx(fNow) === null && /سه بار نشد/.test(fNow.gaps[0]) && nx(fOld).ep === 2 && fOld.fails['2'] === 0, JSON.stringify(fNow.gaps));
  const allD = '1,2,3,10,4,4.2,5,5.2,6,6.2';
  ok('۱.۷ «از همه جا» هرگز', !JSON.stringify(nx({ done: allD })).includes('x1') && nx({ done: allD }) === null);
  /* ۹.۶۹: «وقتی وارد مجموعهٔ بعدی می‌شه … برای هر درس دوتا ریلز». */
  const n1 = nx({ done: '1,2,3,10' }), n2 = nx({ done: '1,2,3,10,4' }), n3 = nx({ done: '1,2,3,10', inflight: [{ ep: 4, part: 1 }] });
  ok('۱.۷-الف (۹.۶۹) مصباح یک بخش، آئودی دو بخش: ۴ (۱ از ۲) ⇐ ۴.۲ ⇐ ۵؛ بخشِ ۲ هم‌زمان با ۱ ساخته می‌شود',
     nx({}).parts === 1 && n1.ep === 4 && n1.part === 1 && n1.parts === 2 && n2.ep === 4 && n2.part === 2 &&
     nx({ done: '1,2,3,10,4,4.2' }).ep === 5 && n3.ep === 4 && n3.part === 2, JSON.stringify([n1, n2, n3]));
  ok('۱.۷-ب uid: بخشِ ۱ همان شناسهٔ قدیمی (مصباح و هرچه ساخته شده دست نمی‌خورد)',
     igUid_({ ep: 14 }) === '14' && igUid_({ ep: 14, part: 1 }) === '14' && igUid_({ ep: 14, part: 2 }) === '14.2' &&
     igPartsFor_(0, false) === 1 && igPartsFor_(1, false) === 2 && igPartsFor_(1, true) === 1);
  const stE = { done: '1,2,3,10,4', order: { s: [{ n: 'مصباح', e: '1:1,2:2,3:3,10r' }, { n: 'آئودی', e: '4:1,5:2,6:3' }] } };
  ok('۱.۷-پ انتشار به ترتیبِ بخش: ۵ پیش از ۴.۲ منتشر نمی‌شود؛ ۴.۲ پس از ۴ آزاد است',
     /درسِ 1 \(۲ از ۲\)/.test(igEarlierPending_(stE, 5, 1)) && igEarlierPending_(stE, 4, 2) === '' &&
     /درسِ 1 \(۱ از ۲\)/.test(igEarlierPending_({ done: '1,2,3,10', order: stE.order }, 4, 2)), igEarlierPending_(stE, 5, 1));
  const fakeEp = { title: 'ت', sections: [{ heading: 'الف', narration: 'x'.repeat(400) }, { heading: 'ب', narration: 'x'.repeat(300) },
                                          { heading: 'پ', narration: 'x'.repeat(350) }, { heading: 'ت', narration: 'x'.repeat(380) }] };
  const s1 = igPartSecs_(fakeEp, 1, 2), s2 = igPartSecs_(fakeEp, 2, 2);
  ok('۱.۷-ت دو بخش کلِ سرفصل‌ها را بی هم‌پوشانی می‌پوشانند؛ مرز سرِ سرفصل',
     s1.concat(s2).join() === '0,1,2,3' && s1.length >= 1 && s2.length >= 1 && igPartSecs_({ sections: [{ narration: 'a' }] }, 2, 2).length >= 0,
     JSON.stringify([s1, s2]));
  const pr = igPrompt_(fakeEp, 'آئودی', 1, { part: 2, parts: 2, otherIdea: 'ایدهٔ بخشِ نخست',
                                            seen: [{ series: 'مصباح', idea: 'باورِ صادقِ موجه کافی نیست', names: ['گتیه'] }] });
  ok('۱.۷-ث پرامپتِ بخشِ ۲: فقط متنِ بخشِ خودش، سرفصل‌های بخشِ دیگر، ایدهٔ بخشِ نخست، و آنچه صفحه در مصباح گفته (با نام‌ها)',
     /ریلزِ ۲ از ۲/.test(pr) && pr.indexOf('## پ') !== -1 && pr.indexOf('## الف') === -1 && /«الف»/.test(pr) &&
     /ایدهٔ بخشِ نخست/.test(pr) && /باورِ صادقِ موجه کافی نیست/.test(pr) && /گتیه/.test(pr) && /زاویهٔ دیگر/.test(pr));
  const pr1 = igPrompt_(fakeEp, 'مصباح', 1, {});
  ok('۱.۷-ج پرامپتِ یک‌بخشی همان قبلی است (کلِ درس، بی بلوکِ بخش و حافظه)',
     pr1.indexOf('## الف') !== -1 && pr1.indexOf('## ت') !== -1 && !/ریلزِ ۱ از/.test(pr1) && !/پیش‌تر، در مجموعهٔ دیگری/.test(pr1));
  ok('۱.۷-چ برچسبِ درس و پوشهٔ بخشِ ۲ جداست',
     igLessonLabel_({ lesson: 5, part: 2, parts: 2 }) === 'درسِ ۵، بخشِ ۲ از ۲' && igLessonLabel_({ lesson: 5 }) === 'درسِ ۵');
  /* ترتیبِ مجموعه‌ها از نخستین قسمتشان؛ فهرست فشرده در حالت (سقفِ ۹ کیلوبایتِ Properties). */
  const st2 = {};
  const pub2 = { 'special:4': Object.assign(P('b1'), { series: 'آئودی' }), 'special:1': Object.assign(P('a1'), { series: 'مصباح' }),
                 'special:2': Object.assign(P('a2'), { series: 'مصباح' }) };
  const o2 = igOrder_(pub2, st2, true);
  ok('۱.۸ بی رجیستری، فهرست از جدولِ یوتیوب؛ مجموعهٔ زودتر اول؛ ذخیرهٔ فشرده و بازخوانیِ یکسان',
     o2[0].name === 'مصباح' && o2[1].name === 'آئودی' && /^1:1,2:2$/.test(st2.order.s[0].e) &&
     JSON.stringify(igOrderDec_(st2.order.s)) === JSON.stringify(o2.map(S => ({ name: S.name, eps: S.eps.map(x => ({ ep: x.ep, recap: x.recap ? 1 : 0, lesson: x.lesson })) }))),
     JSON.stringify(st2.order));
  /* ۹.۵۱: «مگه ریلزها برای مصباح تموم شده؟ … برای ائودی داره ریلز میذاره». */
  ok('۱.۱۰ مجموعهٔ بعدی فقط پس از تمام شدنِ کاملِ قبلی — نه با گیر، نه با جاافتادن، نه با رسیدن به آخرِ منتشرشده',
     nx({ done: '1,2,3,10' }).ep === 4 && nx({ done: '1,2,3' }, capPub) === null && nx(fNow) === null);
  const sA = { done: '1', fails: { '2': 3 }, failAt: { '2': Date.now() }, lastWhy: 'ig:special:2: ظرفِ ریلز ساخته نشد: API access blocked.' };
  const sB = { done: '1', fails: { '2': 3 }, failAt: { '2': Date.now() }, failWhy: { '2': 'داورِ پیوستگی نپذیرفت' } };
  ok('۱.۱۱ شکستِ حساب («API access blocked») شکستِ درس نیست: پاک می‌شود و همان درس فوراً؛ شکستِ واقعی می‌ماند',
     igAcctUnfail_(sA) === 1 && nx(sA).ep === 2 && igAcctUnfail_(sB) === 0 && nx(sB) === null);
  ok('۱.۱۲ خطای حساب در انتشار ⇒ صبر، نه شکست؛ شکستِ انتشار ویدئو را از نو نمی‌سازد؛ قسمتِ ۲۲ یک بار از «انجام‌شده» بیرون',
     igAcctErr_('API access blocked.') && igAcctErr_('Invalid OAuth access token') && !igAcctErr_('The video file is too long') &&
     /igAcctErr_\(ce\) \? \{ wait/.test(String(igStepPub_)) && /if \(it\.phase !== 'pub'\) it\.phase = 'plan'/.test(String(igTick)) &&
     /redo951/.test(String(igTick)) && /redo954/.test(String(igTick)));
  { /* ۹.۵۲: شورتزِ ریلزِ پس‌گرفته از صف بیرون — خودِ igTick، با حالتِ ذخیره‌شده. */
    const kOn = global.igOn_; global.igOn_ = () => false;
    igStateSave_({ done: '1,2', redo951: 1, redo961: 1, shortQ: [{ key: 'ig:special:2', ep: 2 }, { key: 'ig:special:22', ep: 22 }] });
    global.igOn_ = () => true;
    const kNx = global.igNextEp_, kPub = global.ytPublished_; global.igNextEp_ = () => null; global.ytPublished_ = () => ({});
    const kRun = global.igShortQueueRun_, kTh = global.igShortThumbRetro_, kIn = global.igInsights_;
    global.igShortQueueRun_ = () => 0; global.igShortThumbRetro_ = () => 0; global.igInsights_ = () => 0;
    try { igTick(); } finally { global.igOn_ = kOn; global.igNextEp_ = kNx; global.ytPublished_ = kPub;
                                global.igShortQueueRun_ = kRun; global.igShortThumbRetro_ = kTh; global.igInsights_ = kIn; }
    const sq = igState_().shortQ;
    ok('۱.۱۳ شورتزی که ریلزش دیگر «انجام‌شده» نیست از صف بیرون می‌رود؛ بقیه می‌مانند (۹.۵۲)', sq.length === 1 && sq[0].ep === 2, JSON.stringify(sq));
  }
  { /* ۹.۵۸: بن‌بستِ واقعیِ ۱۹ اکتبر — ۱۴ و ۱۵ِ آماده هر دو جا را گرفته و منتظرِ ۱۳، و ۱۳ بیرون. خودِ igTick. */
    const kOn = global.igOn_; global.igOn_ = () => false;
    const O = { s: [{ n: 'مصباح', e: '12:12,13:13,14:14,15:15' }] };
    igStateSave_({ done: '12', redo951: 1, redo954: 1, redo956: 1, redo957: 1, redo961: 1, order: O,
                   inflight: [{ key: 'ig:special:14', ep: 14, phase: 'pub', folderId: 'x' }, { key: 'ig:special:15', ep: 15, phase: 'pub', folderId: 'y' }] });
    global.igOn_ = () => true;
    let asked = 0;
    const kNx = global.igNextEp_, kPub = global.ytPublished_, kFo = global.ytFolderOf_, kSt = global.igStep_, kRp = global.igResumePhase_;
    global.igNextEp_ = () => { asked++; return { ep: 13, series: 'مصباح', url: 'u', lesson: 13 }; };
    global.ytPublished_ = () => ({}); global.ytFolderOf_ = () => ({ getId: () => 'f13' }); global.igResumePhase_ = () => 'plan';
    global.igStep_ = (it, st) => (it.phase === 'pub' && igEarlierPending_(st, it.ep) ? { wait: 'منتظرِ انتشارِ ' + igEarlierPending_(st, it.ep) + ' همین مجموعه' } : { wait: 'کار' });
    const kRun = global.igShortQueueRun_, kTh = global.igShortThumbRetro_, kIn = global.igInsights_;
    global.igShortQueueRun_ = () => 0; global.igShortThumbRetro_ = () => 0; global.igInsights_ = () => 0;
    try { igTick(); } finally { global.igOn_ = kOn; global.igNextEp_ = kNx; global.ytPublished_ = kPub; global.ytFolderOf_ = kFo;
                                global.igStep_ = kSt; global.igResumePhase_ = kRp;
                                global.igShortQueueRun_ = kRun; global.igShortThumbRetro_ = kTh; global.igInsights_ = kIn; }
    const fl = igState_().inflight.map(x => x.ep);
    ok('۱.۱۴ بن‌بست (۹.۵۸): ریلزهای منتظرِ درسِ پیشین جا نمی‌گیرند، پس درسِ ۱۳ وارد می‌شود', asked === 1 && fl.indexOf(13) !== -1 && fl.length === 3, JSON.stringify(fl));
    ok('۱.۱۵ و در سلامت دیده می‌شود اگر باز رخ دهد', /بن‌بست/.test(String(igHealth_)) && /igWaitsEarlier_\(st, x\)/.test(String(igTick)));
  }
  { /* ۹.۶۱: ۱۴ و ۱۵ِ منتشرشده با قاب‌های متنی — از «انجام‌شده»، صفِ شورتز و در جریان بیرون؛ شورتزِ بالارفته خصوصی. */
    const fo15 = global.__ROOT_FOLDER.createFolder('قسمت ۱۵'), ig15 = igFolder_(fo15);
    igPlanWrite_(ig15, { v: 4, phase: 'yts', reelId: 'R15', permalink: 'P15', shortId: 'S15', plan: { hook: 'h', lines: [] } });
    const st = { done: '12,13,14,15', shortQ: [{ key: 'ig:special:14', ep: 14, folderId: 'nope' }, { key: 'ig:special:9', ep: 9 }],
                 inflight: [{ key: 'ig:special:15', ep: 15, phase: 'yts', folderId: fo15.getId() }, { key: 'ig:special:16', ep: 16, phase: 'pub' }],
                 fails: { '15': 2 } };
    const upd = [], kYt = global.ytSvc_, kQ = global.ytQuotaTake_;
    global.ytSvc_ = () => ({ Videos: { update: (o) => upd.push(o) } }); global.ytQuotaTake_ = () => true;
    try { igRedo961_(st); } finally { global.ytSvc_ = kYt; global.ytQuotaTake_ = kQ; }
    const p15 = igPlanRead_(ig15);
    ok('۱.۱۶ ۹.۶۱: ۱۴ و ۱۵ دوباره ساخته می‌شوند — بیرون از انجام‌شده/صفِ شورتز/در جریان، بی «تصویرها»ی درس؛ ۱۶ و ۹ دست نمی‌خورند',
       st.done === '12,13' && st.shortQ.length === 1 && st.shortQ[0].ep === 9 && st.inflight.length === 1 && st.inflight[0].ep === 16 &&
       st.noLessonImg['14'] && st.noLessonImg['15'] && !st.fails['15'], JSON.stringify(st));
    ok('۱.۱۷ شورتزی که بالا رفته بود خصوصی می‌شود (نه پاک)، و پیوندِ ریلزِ پیشین می‌ماند', upd.length === 1 && upd[0].id === 'S15' &&
       upd[0].status.privacyStatus === 'private' && p15.shortHidden === 'S15' && p15.archivedReel === 'P15', JSON.stringify(upd));
    ok('۱.۱۸ یک بار، از خودِ igTick', /if \(!st\.redo961\)/.test(String(igTick)) && /igRedo961_\(st\)/.test(String(igTick)));
  }
  const stP = { done: '', order: { s: [{ n: 'مصباح', e: '1:1,2:2,3:3' }] } };
  ok('۱.۹ انتشار به ترتیب: درسِ ۲ تا وقتی درسِ ۱ منتشر نشده منتظر می‌ماند', igEarlierPending_(stP, 2) === 'درسِ 1' &&
     igEarlierPending_(Object.assign({}, stP, { done: '1' }), 2) === '' && igEarlierPending_(stP, 1) === '');
}

console.log('=== ۲) متنِ ریلز: یک متنِ پیوسته، مرزها در کد (۹.۲۵) ===');
/* متنِ پیوسته با یک خط: قلاب ⇐ چرایی ⇐ ایده ⇐ مثال ⇐ جواب. */
const SCRIPT = 'آیا می‌دانستید پرسشِ «از کجا می‌دانم؟» ستونِ همهٔ شناخت‌های ماست؟ ' +
  'چون هر باوری که داریم، روزی باید جلوِ همین پرسش بایستد. ' +
  'فیلسوفان گفتند دانستن یعنی باوری صادق که دلیلی پشتش باشد. ' +
  'اما مثال‌هایی پیدا شد که هر سه شرط بود و باز کسی نمی‌گفت آن آدم واقعاً می‌دانست. ' +
  'مثلاً ساعتی که خوابیده و تصادفاً ساعتِ درست را نشان می‌دهد؛ باورِ شما درست است، ولی از روی شانس. ' +
  'پس دانستن چیزی بیش از باورِ درستِ دلیل‌دار است، و معرفت‌شناسی دقیقاً به دنبالِ همان چیزِ کم است.';
const RAW = { idea: 'دانستن بیش از باورِ صادقِ موجه است', script: SCRIPT, scenes: ['s1', 's2', 's3', 's4', 's5'],
              coverTitle: 'از کجا می‌دانم؟', caption: 'کپشن', story: 'استوری', tags: ['#معرفت شناسی', 'فلسفه', ''] };
{
  const p = igPlanTrim_(RAW);
  ok('۲.۱ متنِ پیوسته به جمله‌ها شکسته می‌شود؛ قلاب = جملهٔ اول؛ تصویر به ترتیبِ خط', p.lines && p.lines.length === 6 &&
     p.hook === p.lines[0].text && /ستونِ همهٔ شناخت/.test(p.hook) && p.lines[0].scene === 's1' && p.lines[5].scene === 's5' && p.idea,
     JSON.stringify(p.lines && p.lines.map(x => [x.text.slice(0, 14), x.scene])));
  ok('۲.۲ برچسب بی # و بی فاصله', p.tags.join('|') === 'معرفت_شناسی|فلسفه', p.tags.join('|'));
  ok('۲.۳ کمتر از چهار جمله پذیرفته نمی‌شود', !igPlanTrim_(Object.assign({}, RAW, { script: 'آیا می‌دانستید؟ این یک جملهٔ کوتاه است. و این دومی.' })).lines);
  const bad1 = igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' در این قسمت از پادکست دیدیم.' }));
  const bad2 = igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT.replace('روزی', 'در سالِ ۱۴۰۵') }));
  ok('۲.۴ «پادکست/این قسمت» یا تاریخ ⇒ کلِ متن رد (متنِ پیوسته را نمی‌شود سوراخ کرد)', !bad1.lines && !bad2.lines, bad1.why + ' | ' + bad2.why);
  ok('۲.۴-پ (۹.۶۴) «خیلی‌ها امروز می‌گویند» و «امروزه» یعنی این روزها — پذیرفته؛ «درسِ امروز» و «امروز می‌خواهیم» نه',
     !!igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' این پرسش مهم است، چون خیلی‌ها امروز می‌گویند حقیقتی وجود ندارد.' })).lines &&
     !!igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' امروزه همه این را می‌دانند و کسی شک ندارد.' })).lines &&
     !igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' در درسِ امروز این را با هم می‌بینیم و جلو می‌رویم.' })).lines &&
     !igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' امروز می‌خواهیم دربارهٔ حقیقت حرف بزنیم و ببینیم.' })).lines);
  ok('۲.۴-ب «تا امروز» محتواست، نه تاریخ', !!igPlanTrim_(Object.assign({}, RAW, { script: SCRIPT + ' این پرسش تا امروز هم باز مانده است.' })).lines);
  ok('۲.۶ برچسبِ سبز (۹.۵۱): نامِ فارسیِ کوتاه همان؛ نامِ انگلیسیِ کتاب ⇒ پیشنهادِ فارسیِ مدل؛ لاتین یا بلند ⇒ هیچ',
     igKicker_('معرفت شناسی مجتبی مصباح', 'x') === 'معرفت شناسی مجتبی مصباح' &&
     igKicker_('Audi (2011) Epistemology A Contemporary Introduction to the Theory of Knowledge', 'معرفت‌شناسیِ آئودی') === 'معرفت‌شناسیِ آئودی' &&
     igKicker_('Audi (2011) Epistemology', 'Audi Epistemology') === '' && igKicker_('Audi (2011) Epistemology', '') === '' &&
     /kicker: (plan\.recap [^?]*\? plan\.plan\.kicker : )?igKicker_\(plan\.series, plan\.plan\.kicker\)/.test(String(igStepAsk_)) && IG_REEL_SCHEMA.required.indexOf('kicker') !== -1);
  const cap = igCaption_(p, 'https://youtu.be/v5', 'معرفت‌شناسی', 4);
  /* ۱۱.۰: نشانیِ خام در کپشنِ اینستاگرام کلیک‌پذیر نیست ⇒ «لینک در بیو»؛ نشانی نباید بیاید. */
  ok('۲.۵ کپشن: «لینک در بیو» (نه نشانیِ خام)، نامِ مجموعه و درس، برچسبِ پایه و درس بی تکرار', cap.indexOf('https://youtu.be/v5') === -1 && /لینک در بیو/.test(cap) &&
     cap.indexOf('«معرفت‌شناسی» — درسِ ۴') !== -1 && /#درسنامه/.test(cap) && /#فلسفه/.test(cap) &&
     cap.split('#فلسفه').length === 2 && cap.length <= 2200 && (cap.match(/#/g) || []).length <= 12 && /کانالِ «/.test(cap), cap.replace(/\n/g, ' ¶ '));
}

/* یک قسمتِ درس‌نامه با _special.json و دو نقاشی در «تصویرها». */
const series = global.__ROOT_FOLDER.createFolder('مجموعه');
const epFo = series.createFolder('قسمت 005');
epFo.createFile(Utilities.newBlob(JSON.stringify({ seriesName: 'معرفت‌شناسی', lesson: 4,
  ep: { title: 'دانستن چیست', __cast: { lead: 'Charon' },
        sections: [{ heading: 'باور', narration: 'متنِ بخشِ یک.' }, { heading: 'صدق', narration: 'متنِ بخشِ دو.' }] } }),
  'application/json', '_special.json'));
const pics = epFo.createFolder(CFG.LV_FOLDER || 'تصویرها');
pics.createFile(Utilities.newBlob('a', 'image/png', 'صحنه 02.png'));
pics.createFile(Utilities.newBlob('b', 'image/png', 'صحنه 01.png'));
pics.createFile(Utilities.newBlob('c', 'image/png', 'کاور.png'));
const it = { key: 'ig:special:5', ep: 5, series: 'معرفت‌شناسی', folderId: epFo.getId(), yt: 'https://youtu.be/v5', phase: 'plan' };

console.log('=== ۳) از مدل تا صف ===');
let fo, plan;
{
  /* نویسنده متنِ پیوسته (با دعوتِ خودش به یوتیوب — باید رد شود و دوباره نوشته شود) می‌دهد؛ داور جدا داوری می‌کند. */
  const J_OK = { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' };
  global.__judge = [J_OK]; global.__writer = [Object.assign({}, RAW, { caption: 'دانستن یعنی چه؟' })]; global.__asks = [];
  global.__STUB = (url, body) => {
    if (/generateContent/.test(url) && !/tts/.test(url)) {
      const txt = JSON.stringify(body);
      const isJ = txt.indexOf('داورِ سخت‌گیر') !== -1;
      global.__asks.push(isJ ? 'J' : 'W');
      if (!isJ) global.__wtxt = txt;
      const out = isJ ? global.__judge.shift() : global.__writer.shift();
      return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify(out || {}) }] } }] } };
    }
    return { code: 404, json: {} };
  };
  fo = igFolder_(epFo);
  const r = igStepPlan_(it, fo);
  plan = r.plan;
  ok('۳.۱ برنامه ساخته شد، داور دید، و جملهٔ پایانیِ یوتیوب را **کد** افزود', r.ok && global.__asks.join('') === 'WJ' && plan.v === CFG.IG_PLAN_V &&
     plan.plan.judge === 'پیوسته' && plan.plan.lines[plan.plan.lines.length - 1].text === IG_CTA_LINE &&
     plan.plan.lines[plan.plan.lines.length - 1].cta === true &&
     plan.plan.lines.filter(x => /یوتیوب/.test(x.text)).length === 1, JSON.stringify(plan && plan.plan.lines.map(x => x.text.slice(0, 10))));
  ok('۳.۲ صدای ثابتِ ریلز (IG_VOICE، ۹.۷۴)، و کپشن با «لینک در بیو» (۱۱.۰)', plan.voice === CFG.IG_VOICE && CFG.IG_VOICE === 'Alnilam' && plan.caption.indexOf('https://youtu.be/v5') === -1 && /لینک در بیو/.test(plan.caption));
  ok('۳.۳ `_ig.json` و متن در زیرپوشهٔ «اینستاگرام» — نه خودِ پوشهٔ قسمت',
     fo.getName() === 'اینستاگرام' && fo.getFilesByName('_ig.json').hasNext() && fo.getFilesByName('ریلز — متن و کپشن.txt').hasNext() &&
     !epFo.getFilesByName('_ig.json').hasNext() && igFolder_(epFo) === fo);

  /* صدا (۹.۲۶): بدنه یک‌جا، با اعراب و دستورِ لحن؛ جملهٔ دعوت جدا. */
  const sr = CFG.SAMPLE_RATE || 24000;
  const calls = [];
  const keepTts = global.ttsChunk_, keepVow = global.vowelizeText_;
  global.vowelizeText_ = (t) => 'اعراب‌دار:' + t;
  global.ttsChunk_ = (t, st, v, cue) => { calls.push({ t, st, cue }); return Utilities.base64Encode(new Array(sr * 2 * (calls.length === 1 ? 6 : 1)).fill(0)); };
  /* ۹.۸۷: اعراب گامِ جداست و در برنامه می‌ماند — بارِ اول هیچ گفتارسازی، بارِ دوم صدا با همان اعراب، بی اعرابِ دوباره. */
  let vowN = 0; global.vowelizeText_ = (t) => { vowN++; return 'اعراب‌دار:' + t; };
  try {
    const v1 = igStepVoice_(it, fo, plan, Date.now() + 600000);
    ok('۳.۴-الف بارِ اول فقط اعراب، ذخیره در برنامه، گام هنوز «voice»', v1.ok && calls.length === 0 && plan.phase === 'voice' && /^اعراب‌دار:/.test(plan.vowText) && vowN === 1);
    ok('۳.۴ صدا ساخته شد (با همان اعراب، بی فراخوانِ دوباره)', igStepVoice_(it, fo, plan, Date.now() + 600000).ok && vowN === 1);
  } finally { global.ttsChunk_ = keepTts; global.vowelizeText_ = keepVow; }
  const nb = plan.plan.lines.length - 1;
  ok('۳.۵ دو فراخوان: کلِ بدنه یک‌جا (با اعراب و لحنِ قصه‌گو) و جملهٔ دعوت جدا — نه هر جمله جدا', calls.length === 2 &&
     /^اعراب‌دار:/.test(calls[0].t) && calls[0].st === CFG.IG_VOICE_STYLE && calls[0].cue === true && calls[1].t.indexOf('یوتیوب') !== -1 &&
     plan.vowelized === true, JSON.stringify(calls.map(c => c.t.slice(0, 20))));
  ok('۳.۵-ب زمانِ جمله‌ها پشتِ‌هم درونِ ۶ ثانیهٔ بدنه؛ دعوت پس از مکث', plan.times.length === nb + 1 &&
     Math.abs(plan.times[0].t0 - 0.15) < 0.02 && Math.abs(plan.times[nb - 1].t1 - 6.15) < 0.03 && plan.times[nb].t0 > 6.5 &&
     plan.times.every((x, i) => !i || x.t0 >= plan.times[i - 1].t1 - 0.01), JSON.stringify(plan.times));
  ok('۳.۶ «ریلز — صدا.wav» در پوشهٔ اینستاگرام', fo.getFilesByName('ریلز — صدا.wav').hasNext() && plan.phase === 'img');

  /* ۹.۵۴: سدِ تصویر — داورِ بدل: «درسِ ۱۳» نوشته داشت. */
  const kJ = global.lvSceneJudge_, judged = [];
  let judgeTxt = true;
  global.lvSceneJudge_ = batch => { judged.push(batch.length); const o = {}; batch.forEach(b => { o[String(b.n)] = { s: 7, txt: judgeTxt, face: false, why: 'نمودار با برچسب' }; }); return o; };
  const kGO = global.lvGenOn_; global.lvGenOn_ = () => false;
  const planT = JSON.parse(JSON.stringify(plan));
  igStepImages_(it, fo, planT, Date.now() + 600000);
  global.lvSceneJudge_ = () => { throw new Error('quota'); };
  const planQ = JSON.parse(JSON.stringify(plan));
  igStepImages_(it, fo, planQ, Date.now() + 600000);
  ok('۳.۷-الف تصویرِ درس با نوشته ⇒ هیچ‌کدام برداشته نمی‌شود (و علت ثبت)؛ داورِ غایب هم «نه» است — نشنیدن تأیید نیست',
     planT.imgs.length === 0 && /نوشته داشت/.test(planT.imgGate) && /نوشته داشت/.test(planT.imgHow + planT.imgGate) &&
     planQ.imgs.length === 0 && /داورِ تصویر/.test(planQ.imgGate) && judged[0] === 2, JSON.stringify([planT.imgHow, planT.imgGate, planQ.imgGate]));
  global.lvGenOn_ = kGO;
  judgeTxt = false;
  global.lvSceneJudge_ = batch => { const o = {}; batch.forEach(b => { o[String(b.n)] = { s: 7, txt: false, face: false }; }); return o; };
  ok('۳.۷ تصویرها: نقاشی‌های خودِ درس، به ترتیبِ نام، بی کاور، رونوشت در پوشهٔ اینستاگرام',
     igStepImages_(it, fo, plan, Date.now() + 600000).ok && plan.imgs.length === 2 && plan.imgHow === 'نقاشی‌های درس' &&
     global.__FILES_BY_ID[plan.imgs[0].src].getName() === 'صحنه 01.png' && fo.getFilesByName('ریلز — تصویر 1').hasNext(),
     JSON.stringify(plan.imgs));
  /* ۹.۶۱: ۱۴ و ۱۵ِ مصباح با قاب‌های متنیِ درس منتشر شدند — تصویرشان پیش از سدِ ۹.۵۴ برداشته شده بود و هرگز از سد نگذشت. */
  ok('۳.۷-ب گذر از سد مُهر می‌خورد (`imgOk`)؛ ردشده بی‌تصویر جلو نمی‌رود — منتظر، نه ریلزِ خالی',
     plan.imgOk === IG_IMG_GATE_V && planT.imgOk === 0 && planT.phase === 'img' && planQ.phase === 'img', JSON.stringify([plan.imgOk, planT.phase]));
  const planN = JSON.parse(JSON.stringify(plan)); planN.phase = 'img';
  const rN = igStepImages_(Object.assign({}, it, { noLesson: 1 }), fo, planN, Date.now() + 600000);
  ok('۳.۷-پ درسی که تصویرش یک بار رد شد (`noLesson`) دیگر سراغِ «تصویرها»ی درس نمی‌رود', !!rN.wait && planN.imgs.length === 0 &&
     planN.phase === 'img', JSON.stringify(rN));
  const old = { phase: 'pub', imgs: [{ id: 'a', src: 'b' }], video: 'v', cover: 'c', short: 's', sig: 'x' };
  ok('۳.۷-ت سرِ در: ریلزِ منتشرنشده با تصویرِ درس و بی مُهر ⇒ به گامِ تصویر (ویدئو و کاور و شورتز کنار)؛ تصویرِ تازه یا منتشرشده دست نمی‌خورد',
     igImgUnchecked_(old) && igImgReset_(old).phase === 'img' && !old.video && !old.cover && !old.short && !old.imgs.length &&
     !igImgUnchecked_({ phase: 'pub', imgs: [{ id: 'a', gen: true }], imgOk: IG_IMG_GATE_V }) &&
     !igImgUnchecked_({ phase: 'pub', imgs: [{ id: 'a', src: 'b' }], imgOk: IG_IMG_GATE_V }) &&
     !igImgUnchecked_({ phase: 'yts', reelId: 'r', imgs: [{ id: 'a', src: 'b' }] }), JSON.stringify(old));

  /* ۹.۶۶: ریلزِ ۱۸ِ مصباح — پیکری که پیامبر خوانده می‌شد. */
  ok('۳.۷-ث مُهرِ سدِ پیش از ۹.۶۶ (بی پرسشِ «پیکرِ مقدس») کافی نیست — درسی یا ساخته‌شده، ریلزِ منتشرنشده دوباره به سد',
     IG_IMG_GATE_V >= 2 && igImgUnchecked_({ phase: 'ok', imgs: [{ id: 'a', src: 'b' }], imgOk: 1 }) &&
     igImgUnchecked_({ phase: 'ok', imgs: [{ id: 'a', gen: true }], imgOk: 1 }) &&
     !igImgUnchecked_({ phase: 'yts', reelId: 'r', imgs: [{ id: 'a' }], imgOk: 1 }));
  {
    const kJ2 = global.lvSceneJudge_;
    global.lvSceneJudge_ = batch => { const o = {}; batch.forEach(b => { o[String(b.n)] = { s: 8, txt: false, face: b.n === 2, holy: b.n === 2, why: 'پیرمردِ عمامه‌دار در صحنهٔ پیامبر' }; }); return o; };
    const g = igImgGate_([{ blob: Utilities.newBlob('x', 'image/png', 'a') }, { blob: Utilities.newBlob('y', 'image/png', 'b') }]);
    global.lvSceneJudge_ = kJ2;
    ok('۳.۷-ج پیکرِ پیامبر یا امام ⇒ رد، با علتِ خودش', !g.ok && /پیامبر/.test(g.why), g.why);
  }
  const ysrc66 = fs.readFileSync('src/27_YouTube.gs', 'utf8'), isrc66 = fs.readFileSync('src/38_Instagram.gs', 'utf8');
  ok('۳.۷-چ قیدِ «پیکرِ مقدس» در دستورِ صحنه، دستورِ تصویر، تصویرِ ریلز، و پرسشِ داور',
     /L\.push\('• ' \+ LV_HOLY_FA\)/.test(ysrc66) && /No real or identifiable person, no real document\. ' \+ LV_HOLY_EN/.test(ysrc66) &&
     /captions, signs or logos\. ' \+ LV_HOLY_EN/.test(isrc66) && /holy: \{ type: 'STRING' \}/.test(ysrc66) &&
     /face: [^\n]*realFace[^\n]*\|\| [^\n]*holy/.test(ysrc66) && /^var LV_HOLY_EN = 'Never depict any prophet, imam/m.test(ysrc66));

  /* صف: ردیفی در `reels`، نه `items`؛ اشتراکِ موقت. */
  let saved = null; const shared = [];
  const kR = global.ytRenderRead_, kS = global.ytRenderSave_, kOn = global.ytShareOn_, kG = global.ghRenderDue_;
  global.ytRenderRead_ = () => ({ items: [{ key: 'special:9', status: 'در انتظار' }], reels: [{ key: 'ig:special:5', sig: 'old' }] });
  global.ytRenderSave_ = d => { saved = d; return true; };
  global.ytShareOn_ = id => { shared.push(id); return true; };
  global.ghRenderDue_ = () => true;
  try { ok('۳.۸ درخواست نوشته شد', igStepAsk_(it, fo, plan).ok && plan.phase === 'got'); }
  finally { global.ytRenderRead_ = kR; global.ytRenderSave_ = kS; global.ytShareOn_ = kOn; global.ghRenderDue_ = kG; }
  const row = saved.reels.find(x => x.key === 'ig:special:5');
  ok('۳.۹ یک ردیف در `reels` (قدیمیِ همان کلید جایگزین)، `items` دست‌نخورده', saved.reels.length === 1 && row.sig === plan.sig &&
     saved.items.length === 1 && saved.items[0].key === 'special:9', JSON.stringify(saved.reels.map(x => x.sig)));
  ok('۳.۱۰ جمله‌ها با زمان و تصویر؛ جملهٔ پایانی روی تصویرِ آخر', row.lines.length === plan.plan.lines.length &&
     row.lines[0].img === 0 && row.lines[row.lines.length - 1].img === 1 && row.lines[0].t0 === plan.times[0].t0 &&
     row.audio.url && row.imgs.length === 2, JSON.stringify(row.lines.map(x => x.img)));
  ok('۳.۱۰-ب ردیف: واژه‌های کلیدی، درخواستِ شورتز، نشانِ جملهٔ دعوت؛ کارتِ پایانی بی «لینک در کپشن»', Array.isArray(row.emph) &&
     row.short === true && row.lines[row.lines.length - 1].cta === true && !row.lines[0].cta && !row.end.l3 && !/لینک در کپشن/.test(JSON.stringify(row)));
  ok('۳.۱۱ صدا و تصویرها موقت به اشتراک رفتند', shared.indexOf(plan.audioId) !== -1 && plan.imgs.every(x => shared.indexOf(x.id) !== -1));
}

console.log('=== ۳-ب) داورِ پیوستگی: بازنویسی یا رد (۹.۲۵) ===');
{
  /* «ارتباطِ معنایی محتوا اصلاً خوب نبود»: هفت شعارِ جدا. داور «خیر» ⇒ یک بازنویسی و داوریِ دوباره؛ باز «خیر» ⇒ رد. */
  const J_BAD = { oneIdea: 'خیر', flows: 'خیر', answersHook: 'خیر', faithful: 'بله', weak: 'جملهٔ دوم موضوعِ دیگری است',
                  fix: SCRIPT.replace('آیا می‌دانستید', 'می‌دانستید') };
  const J_OK = { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' };
  const fo2 = igFolder_(epFo);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_BAD, J_OK];
  const r1 = igStepPlan_(it, fo2);
  ok('۳-ب.۱ داور «خیر» ⇒ متنِ بازنویسی‌شده جایگزین و دوباره داوری شد', r1.ok && global.__asks.join('') === 'WJJ' &&
     /^می‌دانستید/.test(r1.plan.plan.lines[0].text) && /بازنویسی شد/.test(r1.plan.plan.judge), r1.plan && r1.plan.plan.judge);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_BAD, J_BAD];
  const r2 = igStepPlan_(it, fo2);
  ok('۳-ب.۲ باز «خیر» ⇒ رد، با علتِ داور — ضعیف منتشر نمی‌شود', r2.fail && /داورِ پیوستگی نپذیرفت/.test(r2.fail) && /یک ایده نیست/.test(r2.fail), r2.fail);
  global.__asks = []; global.__writer = [RAW];
  global.__judge = [Object.assign({}, J_OK, { flows: 'خیر', weak: 'جملهٔ سوم از دوم نمی‌آید' }), Object.assign({}, J_OK, { flows: 'خیر' })];
  const rF = igStepPlan_(it, fo2);
  ok('۳-ب.۲-ب فقط «پیوسته نیست» هم بس است برای رد', rF.fail && /پیوسته نیستند/.test(rF.fail), rF.fail);
  global.__asks = []; global.__writer = [RAW];
  global.__judge = [Object.assign({}, J_OK, { popular: 'خیر', weak: 'اصطلاحِ «موجه» برای مخاطبِ عام سنگین است' }), Object.assign({}, J_OK, { popular: 'خیر' })];
  const rP = igStepPlan_(it, fo2);
  ok('۳-ب.۲-ج «برای مخاطبِ عام سنگین» به‌تنهایی رد می‌کند (۹.۲۶)', rP.fail && /مخاطبِ عام/.test(rP.fail), rP.fail);
  /* ۹.۵۶: درسِ ۱۳ِ مصباح سه بار «سنگین» رد شد و ۱۴ و ۱۵ِ آماده پشتش ماندند. علتِ ردِ قبلی به نویسنده؛ و در تلاشِ آخر ایرادِ
     فقط-نرم (عامه‌پسند/کنجکاوی) مانع نیست — ایرادِ سخت (پیوستگی، درستی) هنوز هست. */
  const J_SOFT = Object.assign({}, J_OK, { popular: 'خیر', weak: 'سنگین' });
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_SOFT, J_SOFT];
  const itL = Object.assign({}, it, { tryN: 2, prevWhy: 'داورِ پیوستگی نپذیرفت: برای مخاطبِ عام سنگین است — جملهٔ فلسفی' });
  const rL = igStepPlan_(itL, fo2);
  ok('۳-ب.۲-د تلاشِ آخر + فقط ایرادِ نرم ⇒ پذیرفته، با علتش در داوری', rL.ok && /تلاشِ آخر/.test(rL.plan.plan.judge), rL.fail || rL.plan.plan.judge);
  ok('۳-ب.۲-ه علتِ ردِ قبلی در پرسشِ نویسنده آمد', /نسخهٔ پیشینِ همین ریلز را داور رد کرد/.test(global.__wtxt) && /جملهٔ فلسفی/.test(global.__wtxt));
  global.__asks = []; global.__writer = [RAW];
  global.__judge = [Object.assign({}, J_SOFT, { flows: 'خیر' }), Object.assign({}, J_SOFT, { flows: 'خیر' })];
  const rH = igStepPlan_(itL, fo2);
  ok('۳-ب.۲-و تلاشِ آخر با ایرادِ سخت ⇒ هنوز رد', rH.fail && /پیوسته نیستند/.test(rH.fail), rH.fail);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_SOFT, J_SOFT];
  const rE = igStepPlan_(Object.assign({}, it, { tryN: 0 }), fo2);
  ok('۳-ب.۲-ز تلاشِ اول با ایرادِ نرم ⇒ هنوز رد (سخت‌گیری سرِ جایش)', !!rE.fail, rE.fail);
  /* ۹.۵۷: سخت‌گیری با سنِ درس نرم می‌شود — «هی نگران باشم که چرا دیر شد یا گیر کرد». */
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_SOFT, J_SOFT];
  const rLen = igStepPlan_(Object.assign({}, it, { tryN: 0, ageH: 13 }), fo2);
  ok('۳-ب.۲-ح پس از ۱۲ ساعت، ایرادِ نرم در تلاشِ اول هم مانع نیست', rLen.ok && /پس از 13 ساعت/.test(rLen.plan.plan.judge), rLen.fail || rLen.plan.plan.judge);
  const J_HARD = Object.assign({}, J_OK, { flows: 'خیر', oneIdea: 'خیر', weak: 'گسسته' });
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_HARD, J_HARD];
  const rLen2 = igStepPlan_(Object.assign({}, it, { tryN: 0, ageH: 13 }), fo2);
  ok('۳-ب.۲-ط ولی ایرادِ سخت پیش از ۲۴ ساعت هنوز رد', !!rLen2.fail, rLen2.fail);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [J_HARD, J_HARD];
  const rF2 = igStepPlan_(Object.assign({}, it, { tryN: 0, ageH: 25 }), fo2);
  ok('۳-ب.۲-ی پس از ۲۴ ساعت، داور مشاور: ایرادِ سخت هم منتشر می‌شود', rF2.ok && /داور مشاور شد/.test(rF2.plan.plan.judge), rF2.fail || rF2.plan.plan.judge);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [Object.assign({}, J_HARD, { faithful: 'خیر' }), Object.assign({}, J_HARD, { faithful: 'خیر' })];
  const rF3 = igStepPlan_(Object.assign({}, it, { tryN: 0, ageH: 99 }), fo2);
  ok('۳-ب.۲-ک ولی «ادعای بیرون از درس» هرگز — حتی پس از ۹۹ ساعت', rF3.fail && /بیرون از درس/.test(rF3.fail), rF3.fail);
  global.__asks = []; global.__writer = [RAW]; global.__judge = [null];
  const rF4 = igStepPlan_(Object.assign({}, it, { tryN: 0, ageH: 99 }), fo2);
  ok('۳-ب.۲-ل و داورِ بی‌جواب هم تأییدِ خاموش نیست', !!rF4.fail, rF4.fail);
  /* ۲۳.۹: درسِ ۱۳۱ یک روز پشتِ پرسشی ماند که خودِ دستورِ نویسنده خواسته بود. داورِ این‌جا مثلِ داورِ واقعی متنی را که با پرسش تمام
     شود «جوابِ قلاب نمی‌آید» می‌خوانَد؛ ریلز باید همان بارِ اول پذیرفته شود **و** پرسشش را نگه دارد. */
  {
    const kG = global.geminiText_, Q = 'اما آن چیزِ کم واقعاً چیست؟'; let seen = [];
    global.geminiText_ = (pr) => { if (pr.indexOf('داورِ سخت‌گیر') === -1) return Object.assign({}, RAW, { script: SCRIPT + ' ' + Q });
      const b = pr.split('متنِ ریلز:\n')[1].split('\n')[0]; seen.push(b); return /[؟?]\s*$/.test(b) ? Object.assign({}, J_OK, { flows: 'خیر', answersHook: 'خیر', weak: 'جملهٔ پایانی پرسشِ باز است' }) : J_OK; };
    let rQ; try { rQ = igStepPlan_(Object.assign({}, it, { tryN: 0 }), fo2); } finally { global.geminiText_ = kG; }
    const T = rQ.ok ? rQ.plan.plan.lines.filter((x) => !x.cta).map((x) => x.text) : [];
    ok('۳-ب.۲-ل-ب پرسشِ کنجکاویِ پایان ریلز را گیر نمی‌اندازد و در خودِ ریلز می‌مانَد', rQ.ok && seen.length === 1 && T[T.length - 1] === Q && rQ.plan.plan.judge === 'پیوسته', rQ.fail || T[T.length - 1]);
  }
  {
    const stH = { fails: { '13': 3, '20': 9, '14': 1 }, failWhy: { '13': 'داورِ پیوستگی نپذیرفت: سنگین' }, firstAt: { '13': Date.now() - 30 * 3600000 } };
    const hl = igHeld_(stH);
    ok('۳-ب.۲-م درسِ کنارگذاشته دیده می‌شود (نه ۹ِ «پوشه نیست»، نه زیرِ سقف)', hl.length === 1 && hl[0].ep === 13 && hl[0].ageH === 30 && /سنگین/.test(hl[0].why), JSON.stringify(hl));
  }
  global.__asks = []; global.__writer = [RAW]; global.__judge = [null];
  const r3 = igStepPlan_(it, fo2);
  ok('۳-ب.۳ داور جواب نداد ⇒ رد، نه تأییدِ خاموش', !!r3.fail, r3.fail);
  /* برنامهٔ کهنه (v1) منتظرِ تأیید ⇒ از نو؛ منتشرشده ⇒ دست نمی‌خورد. */
  const keepStep = { pl: global.igStepPlan_ };
  let replanned = 0;
  global.igStepPlan_ = () => { replanned++; return { wait: 'آزمون' }; };
  igPlanWrite_(fo2, { v: 1, key: it.key, phase: 'ok', plan: { lines: [] } });
  const itA = Object.assign({}, it, { phase: 'ok' });
  igStep_(itA, {}, Date.now() + 600000);
  igPlanWrite_(fo2, { v: 1, key: it.key, phase: 'done', reelId: 'M9', plan: { lines: [] } });
  const itB = Object.assign({}, it, { phase: 'done' });
  const rB = igStep_(itB, {}, Date.now() + 600000);
  global.igStepPlan_ = keepStep.pl;
  ok('۳-ب.۴ برنامهٔ کهنهٔ منتشرنشده از نو ساخته می‌شود؛ منتشرشده دست نمی‌خورد', replanned === 1 && rB.done === true, 'replanned=' + replanned);
  igPlanWrite_(fo2, plan);
}

console.log('=== ۴) تأیید و انتشار ===');
{
  const st = { stats: { published: 0 } };
  const kA = global.igApproved_;
  global.igApproved_ = () => ({});
  plan.video = 'https://example/r.mp4'; plan.cover = 'https://example/c.jpg';
  try {
    const w1 = igStepOk_(it, plan, st), w2 = igStepOk_(it, plan, st);
    ok('۴.۱ ریلزِ اول بی تأیید منتظر می‌ماند و صاحبِ برنامه **یک بار** خبردار می‌شود', w1.wait && w2.wait && plan.phase !== 'pub' &&
       sent.length === 1 && queued.length === 1 && /تأیید/.test(sent[0]), w1.wait);
    global.igApproved_ = () => ({ 'ig:special:5': 1 });
    ok('۴.۲ با کلید در `docs/ig-approve.json` جلو می‌رود', igStepOk_(it, plan, st).ok && plan.phase === 'pub');
    plan.phase = 'ok'; global.igApproved_ = () => ({});
    ok('۴.۳ پس از IG_APPROVE انتشار، دیگر تأیید لازم نیست', igStepOk_(it, plan, { stats: { published: CFG.IG_APPROVE } }).ok);
  } finally { global.igApproved_ = kA; }

  global.__PROPS[PK.IG_TOKEN] = 'EAAtesttoken123';
  global.__PROPS[PK.IG_ACCT] = JSON.stringify({ ig: '1784', user: 'truth_trace1' });
  const calls = [];
  let n = 0;
  global.__STUB = (url, body, opt) => {
    calls.push({ url, body, auth: (opt.headers || {}).Authorization || '' });
    if (/\/1784\/media$/.test(url)) return { code: 200, json: { id: body.media_type === 'REELS' ? 'C1' : 'C2' } };
    if (/\/C[12]\?/.test(url)) return { code: 200, json: { status_code: 'FINISHED' } };
    if (/media_publish/.test(url)) return { code: 200, json: { id: body.creation_id === 'C1' ? 'M1' : 'M2' } };
    if (/\/M1\?/.test(url)) return { code: 200, json: { permalink: 'https://instagram.com/reel/xyz' } };
    return { code: 404, json: { error: { message: 'نه' } } };
  };
  const kLog = global.igLog_; let logged = 0; global.igLog_ = () => { logged++; };
  plan.phase = 'pub';
  const st2 = { stats: { published: 3 } };
  let r;
  try { r = igStepPub_(it, plan, st2, Date.now() + 600000); } finally { global.igLog_ = kLog; }
  const reel = calls.find(c => /\/media$/.test(c.url) && c.body.media_type === 'REELS');
  ok('۴.۴ ریلز با ویدئو، کاور، کپشن و اشتراک در فید ساخته و منتشر شد', r.ok && plan.reelId === 'M1' && plan.phase === 'yts' &&
     reel.body.video_url === plan.video && reel.body.cover_url === plan.cover && reel.body.caption === plan.caption &&
     reel.body.share_to_feed === 'true' && plan.permalink === 'https://instagram.com/reel/xyz', JSON.stringify(calls.map(c => c.url.split('/').slice(-2).join('/'))));
  ok('۴.۵ استوریِ همان کاور', plan.storyId === 'M2' &&
     calls.some(c => c.body.media_type === 'STORIES' && c.body.image_url === plan.cover));
  ok('۴.۶-ب کپشنِ فرستاده بی ایموجی، حتی اگر برنامهٔ قدیمی داشت (۹.۲۴)', !/[\uD800-\uDFFF]/.test(reel.body.caption) &&
     igCapClean_('🎧 نسخهٔ کامل\n📚 مجموعه') === 'نسخهٔ کامل\nمجموعه' && !/[\uD800-\uDFFF]/.test(igCaption_({ caption: 'x', tags: [] }, 'u', 's', 1)),
     JSON.stringify(igCapClean_('🎧 نسخهٔ کامل\n📚 مجموعه')));
  ok('۴.۶ کلید فقط در سرآیند — هرگز در نشانی', calls.every(c => c.auth === 'Bearer EAAtesttoken123' && c.url.indexOf('EAAtest') === -1));
  ok('۴.۷ شمارِ امروز و کل؛ ردیفِ تب پس از شورتز نوشته می‌شود', st2.stats.published === 4 && st2.stats.dayN === 1 && logged === 0);
  calls.length = 0;
  const full = { stats: { published: 9, day: Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'), dayN: CFG.IG_PER_DAY } };
  const p2 = JSON.parse(JSON.stringify(plan)); p2.reelCid = ''; p2.reelId = ''; p2.phase = 'pub';
  const r2 = igStepPub_(it, p2, full, Date.now() + 600000);
  ok('۴.۸ سهمِ روز پر ⇒ صبر، بی هیچ فراخوانِ Graph', r2.wait && calls.length === 0, r2.wait);
  /* استوری شکست بخورد: ریلز «نشد» نمی‌شود. */
  global.__STUB = (url, body) => {
    if (/\/1784\/media$/.test(url)) return body.media_type === 'REELS' ? { code: 200, json: { id: 'C1' } } : { code: 400, json: { error: { message: 'story bad' } } };
    if (/\/C1\?/.test(url)) return { code: 200, json: { status_code: 'FINISHED' } };
    if (/media_publish/.test(url)) return { code: 200, json: { id: 'M1' } };
    return { code: 200, json: {} };
  };
  const p3 = JSON.parse(JSON.stringify(plan)); p3.reelCid = ''; p3.reelId = ''; p3.storyId = ''; p3.phase = 'pub';
  global.igLog_ = () => {};
  try { r = igStepPub_(it, p3, { stats: { published: 5 } }, Date.now() + 600000); } finally { global.igLog_ = kLog; }
  ok('۴.۹ شکستِ استوری ریلزِ منتشرشده را «نشد» نمی‌کند — علتش ثبت می‌شود', r.ok && p3.phase === 'yts' && p3.storyWhy === 'story bad', p3.storyWhy);
  global.__STUB = (url, body) => (/\/1784\/media$/.test(url) ? { code: 400, json: { error: { message: 'bad video' } } } : { code: 200, json: {} });
  const p4 = JSON.parse(JSON.stringify(plan)); p4.reelCid = ''; p4.reelId = ''; p4.phase = 'pub';
  const r4 = igStepPub_(it, p4, { stats: { published: 5 } }, Date.now() + 600000);
  ok('۴.۱۰ ظرفِ ریلز ساخته نشد ⇒ «نشد» با پیامِ خودِ Graph', r4.fail && /bad video/.test(r4.fail), r4.fail);
}

console.log('=== ۴-ب) شورتزِ یوتیوب: بی پلی‌لیست، دو پیوند، اول unlisted (۹.۲۶) ===');
{
  const keep = { yt: global.YouTube, q: global.ytQuotaTake_, pl: global.ytPlFor_, stub: global.__STUB, leaks: global.ytLeaks_ };
  const shDayWas = CFG.IG_SHORTS_PER_DAY; CFG.IG_SHORTS_PER_DAY = 0;   // سقفِ روزانه جدا در ۴-ب.۱۳ سنجیده می‌شود
  const ins = [], upd = [], plAdds = [];
  global.YouTube = { Videos: { insert: (res, part, blob) => { ins.push({ res, blob }); return { id: 'SH1' }; },
                               update: (res, part) => { upd.push(res); return res; } },
                     PlaylistItems: { insert: (x) => { plAdds.push(x); return {}; } } };
  global.ytQuotaTake_ = () => true;
  global.ytPlFor_ = (item, name) => ({ id: 'PLX', title: name });
  global.__STUB = (url) => (/short\.mp4/.test(url) ? { code: 200, bytes: [0, 0, 0, 24, 102, 116, 121, 112], mime: 'video/mp4' } : { code: 404, json: {} });
  const sp = JSON.parse(JSON.stringify(plan));
  Object.assign(sp, { short: 'https://example/reel-short.mp4', yt: 'https://youtu.be/v5', series: 'معرفت‌شناسی', seriesKey: 'K1', phase: 'yts' });
  sp.plan.caption = '🎧 دانستن یعنی چه؟'; sp.plan.coverTitle = 'از کجا می‌دانم؟'; sp.plan.tags = ['فلسفه', 'معرفت_شناسی'];
  const r = igShortPub_(it, sp);
  const d = ins[0] && ins[0].res.snippet.description;
  ok('۴-ب.۱ آپلود با عنوانِ #Shorts و توضیحِ دو پیوند (درسِ کامل + پلی‌لیستِ مجموعه)، بی ایموجی', r.ok && ins.length === 1 &&
     /#Shorts$/.test(ins[0].res.snippet.title) && d.indexOf('https://youtu.be/v5') !== -1 && d.indexOf('list=PLX') !== -1 &&
     /«معرفت‌شناسی»/.test(d) && !/[\uD800-\uDFFF]/.test(d), d && d.replace(/\n/g, ' ¶ '));
  ok('۴-ب.۲ اول unlisted، و پس از وارسیِ نشتی عمومی', ins[0].res.status.privacyStatus === 'unlisted' && upd.length === 1 &&
     upd[0].status.privacyStatus === 'public' && sp.shortPublic === true && sp.shortUrl === 'https://www.youtube.com/shorts/SH1');
  ok('۴-ب.۲-ب (۲۲.۸) عمومی‌کردنِ شورتز پخش در سایت‌های دیگر را نمی‌بندد', upd[0].status.embeddable === true && upd[0].status.publicStatsViewable === true, JSON.stringify(upd[0].status));
  ok('۴-ب.۳ به هیچ پلی‌لیستی افزوده نمی‌شود', plAdds.length === 0 && !/PlaylistItems|ytPlPlace_/.test(String(igShortPub_)));
  /* نشتی ⇒ unlisted می‌مانَد */
  ins.length = 0; upd.length = 0;
  global.ytLeaks_ = () => ['drive.google.com/x'];
  const sp2 = Object.assign(JSON.parse(JSON.stringify(sp)), { shortId: '', shortUrl: '', shortPublic: false });
  /* ۱۱.۰: همان درس امروز یک شورتز گرفت ⇒ این یکی «صبر» می‌گرفت؛ برای سنجیدنِ نشتی، دفترِ امروز خالی می‌شود. */
  ok('۴-ب.۳-پ (۱۱.۰) شورتزِ دومِ همان درس در همان روز صبر می‌کند', igShortPub_(it, sp2).sameLesson === true && ins.length === 0);
  CFG.IG_SHORT_ONE_PER_LESSON = false;   // باقیِ این بخش یک درس را چند بار می‌سنجد
  igShortPub_(it, sp2);
  ok('۴-ب.۴ نشتیِ خصوصی ⇒ unlisted می‌ماند و علت ثبت می‌شود', ins.length === 1 && upd.length === 0 && /نشتی/.test(sp2.shortWhy), sp2.shortWhy);
  global.ytLeaks_ = keep.leaks;
  /* سهمیه ⇒ صبر؛ بی نسخهٔ شورتز ⇒ رد نمی‌شود، علت ثبت */
  global.ytQuotaTake_ = () => false;
  const sp3 = Object.assign(JSON.parse(JSON.stringify(sp)), { shortId: '' });
  ok('۴-ب.۵ سهمیهٔ امروز تمام ⇒ صبر، نه شکست', !!igShortPub_(it, sp3).wait);
  const sp4 = Object.assign(JSON.parse(JSON.stringify(sp)), { short: '', shortId: '' });
  ok('۴-ب.۶ رانر نسخهٔ شورتز نداد ⇒ ریلز تمام می‌شود و علت می‌ماند', igShortPub_(it, sp4).ok && /نداد/.test(sp4.shortWhy));
  /* کاورِ شورتز (۹.۳۱): همان کاورِ رانر با thumbnails.set، روی همان شناسه. */
  global.ytQuotaTake_ = () => true;
  const th = [];
  global.YouTube.Thumbnails = { set: (id, blob) => { th.push({ id, n: blob.getBytes().length }); return {}; } };
  global.__STUB = (url) => (/short\.mp4/.test(url) ? { code: 200, bytes: [0, 0, 0, 24, 102, 116, 121, 112], mime: 'video/mp4' }
                           : /cover\.jpg/.test(url) ? { code: 200, bytes: [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3], mime: 'image/jpeg' } : { code: 404, json: {} });
  const sp5 = Object.assign(JSON.parse(JSON.stringify(sp)), { shortId: '', shortUrl: '', shortPublic: false, shortThumb: false, shortThumbWhy: '',
                                                             cover: 'https://example/reel-cover.jpg' });
  igShortPub_(it, sp5);
  ok('۴-ب.۷ شورتزِ تازه کاورِ خودِ ریلز را می‌گیرد (thumbnails.set روی همان شناسه)', th.length === 1 && th[0].id === 'SH1' && sp5.shortThumb === true,
     JSON.stringify(th) + ' ' + sp5.shortThumbWhy);
  th.length = 0;
  igShortPub_(it, sp5);
  ok('۴-ب.۸ دورِ بعد دوباره نمی‌فرستد', th.length === 0);
  const sp6 = { shortId: 'SH9', cover: 'https://example/big-cover.jpg' };
  global.__STUB = () => ({ code: 200, bytes: new Array(2 * 1024 * 1024 + 10).fill(1), mime: 'image/jpeg' });
  ok('۴-ب.۹ کاورِ بیش از ۲ مگ فرستاده نمی‌شود و علت با عدد می‌ماند', !igShortThumb_(sp6) && th.length === 0 && /سقفِ یوتیوب/.test(sp6.shortThumbWhy), sp6.shortThumbWhy);
  /* جبران: شورتزِ پیش از ۹.۳۱ (بی shortThumb) از روی _ig.json، یک‌بار؛ سپس خاموش. */
  global.__STUB = (url) => (/cover\.jpg/.test(url) ? { code: 200, bytes: [0xFF, 0xD8, 1], mime: 'image/jpeg' } : { code: 404, json: {} });
  const files = [{ shortId: 'OLD1', cover: 'https://example/old-cover.jpg', phase: 'done' }, { shortId: '' }, { shortId: 'OK2', shortThumb: true }]
    .map(p => { const f = { body: JSON.stringify(p), getBlob: () => ({ getDataAsString: () => f.body }), setContent: (b) => { f.body = b; } }; return f; });
  const kSearch = DriveApp.searchFiles;
  let q = '';
  DriveApp.searchFiles = (qq) => { q = qq; let i = 0; return { hasNext: () => i < files.length, next: () => files[i++] }; };
  const st9 = {};
  let did;
  try { did = igShortThumbRetro_(st9, Date.now() + 600000); } finally { DriveApp.searchFiles = kSearch; }
  const f0 = JSON.parse(files[0].body);
  ok('۴-ب.۱۰ جبران: شورتزِ قدیمیِ بی کاور کاور می‌گیرد و در _ig.json ثبت می‌شود؛ بقیه دست نمی‌خورند',
     did === 1 && f0.shortThumb === true && th.some(x => x.id === 'OLD1') && !th.some(x => x.id === 'OK2') && /_ig\.json/.test(q), JSON.stringify(th));
  ok('۴-ب.۱۱ پس از یک دورِ کامل خودش خاموش می‌شود', !!st9.thumbRetro && igShortThumbRetro_(st9, Date.now() + 600000) === 0);
  ok('۴-ب.۱۲ igTick جبران را صدا می‌زند', /igShortThumbRetro_\(st, deadline\)/.test(String(igTick)));
  /* ۹.۶۹: «یوتیوب هم دوتا». */
  CFG.IG_SHORTS_PER_DAY = 2;
  const qd = ytQuota_(); qd.shorts = 2; ytQuotaSave_(qd);
  const sp9 = JSON.parse(JSON.stringify(sp)); delete sp9.shortId;
  const r9 = igShortPub_(it, sp9);
  ok('۴-ب.۱۳ (۹.۶۹) دو شورتزِ امروز رفته ⇒ سومی صبر می‌کند (به صف)، نه شکست', !!r9.wait && /شورتزِ امروز/.test(r9.wait), JSON.stringify(r9));
  const qd2 = ytQuota_(); qd2.shorts = 0; ytQuotaSave_(qd2);
  CFG.IG_SHORTS_PER_DAY = shDayWas;
  delete global.YouTube.Thumbnails;
  Object.assign(global, { YouTube: keep.yt, ytQuotaTake_: keep.q, ytPlFor_: keep.pl, __STUB: keep.stub });
}

{
  CFG.IG_SHORT_ONE_PER_LESSON = true;
  /* igStep_: «yts» ⇒ شورتز ⇒ «done» و ردیفِ تب. */
  const keep = { sp: global.igShortPub_, lg: global.igLog_ };
  let called = 0, logged = 0;
  global.igShortPub_ = (x, pl) => { called++; pl.shortUrl = 'https://www.youtube.com/shorts/Z'; return { ok: true }; };
  global.igLog_ = () => { logged++; };
  const fo3 = igFolder_(epFo);
  igPlanWrite_(fo3, Object.assign(JSON.parse(JSON.stringify(plan)), { v: 3, phase: 'yts', reelId: 'M1' }));
  const rr = igStep_(Object.assign({}, it, { phase: 'yts' }), {}, Date.now() + 600000);
  Object.assign(global, { igShortPub_: keep.sp, igLog_: keep.lg });
  ok('۴-ب.۷ گامِ «yts» شورتز را می‌سازد، بعد «انجام» و ردیفِ تب', rr.done === true && called === 1 && logged === 1 &&
     igPlanRead_(fo3).phase === 'done' && /shorts\/Z/.test(igPlanRead_(fo3).shortUrl));
  igPlanWrite_(fo3, plan);
}

console.log('=== ۵) دورِ جدا: از صف تا انجام ===');
{
  /* igTick: یک درسِ تازه برمی‌دارد و گامی جلو می‌برد؛ وضعیت می‌ماند. */
  const kP = global.ytPublished_, kF = global.ytFolderOf_, kStep = global.igStep_;
  global.ytPublished_ = () => ({ 'special:5': { videoId: 'v5', url: 'https://youtu.be/v5', privacy: 'public', series: 'معرفت‌شناسی' } });
  global.ytFolderOf_ = () => epFo;
  let steps = 0;
  global.igStep_ = (x) => { steps++; return steps === 1 ? { wait: 'رانر هنوز نساخته' } : { done: true }; };
  global.__PROPS[PK.IG_STATE] = '{}';
  try {
    igTick();
    let s = igState_();
    ok('۵.۱ درسِ ۵ در جریان، با علتِ صبر و زمانِ آغازِ گام', s.inflight.length === 1 && s.inflight[0].key === 'ig:special:5' &&
       s.inflight[0].why === 'رانر هنوز نساخته' && s.inflight[0].since > 0 && s.ranMs > 0, JSON.stringify(s.inflight));
    igTick();
    s = igState_();
    ok('۵.۲ انجام شد ⇒ از «در جریان» به «انجام‌شده»؛ دوباره برداشته نمی‌شود', s.inflight.length === 0 && s.done === '5' && steps === 2);
    igTick();
    ok('۵.۳ چیزی نمانده ⇒ هیچ گامی', steps === 2 && igState_().inflight.length === 0);
    global.__PROPS[PK.IG_STATE] = '{}';
    global.igStep_ = () => ({ fail: 'متنِ ریلز پذیرفته نشد' });
    for (let k = 0; k < CFG.IG_TRY_MAX + 1; k++) igTick();
    s = igState_();
    ok('۵.۴ پس از IG_TRY_MAX شکست کنار می‌رود و علت می‌ماند', s.inflight.length === 0 && Number(s.fails['5']) === CFG.IG_TRY_MAX &&
       /پذیرفته نشد/.test(s.lastWhy) && /^20\d\d-/.test(s.lastWhyAt || ''), JSON.stringify(s));
  } finally { global.ytPublished_ = kP; global.ytFolderOf_ = kF; global.igStep_ = kStep; }
  ok('۵.۵ کلید نباشد ⇒ igArm_ هیچ تریگری نمی‌سازد', (() => {
    const t = global.__PROPS[PK.IG_TOKEN]; delete global.__PROPS[PK.IG_TOKEN];
    const n0 = global.__TRIGGERS.length; const r = igArm_(); const n1 = global.__TRIGGERS.length;
    global.__PROPS[PK.IG_TOKEN] = t; return r === false && n0 === n1;
  })());
}

console.log('=== ۶) خطِ وضعیت و سلامت ===');
{
  global.__PROPS[PK.IG_STATE] = JSON.stringify({ ranMs: Date.now(), stats: { published: 2 },
    inflight: [{ key: 'ig:special:8', phase: 'ok', why: 'منتظرِ تأیید', sincePhase: 'ok', since: Date.now() - 90 * 3600000 }] });
  const pr = [], nt = [];
  igHealth_(pr, nt);
  ok('۶.۱ خطِ روزانه همیشه هست و هایلایت را «کارِ شما» می‌گوید', nt.length === 2 && /^امروز . از . ریلز و . از . شورتز/.test(nt[1]) && /@truth_trace1/.test(nt[0]) && /هایلایت/.test(nt[0]) && /⟨شما⟩/.test(nt[0]), nt[0]);
  ok('۶.۲ «منتظرِ تأیید» حتی ۹۰ ساعت مسئلهٔ روز نیست — تصمیمِ اوست', pr.length === 0, pr.join(' | '));
  global.__PROPS[PK.IG_STATE] = JSON.stringify({ ranMs: Date.now() - 9 * 3600000,
    inflight: [{ key: 'ig:special:8', phase: 'got', why: 'رانر هنوز نساخته', sincePhase: 'got', since: Date.now() - 40 * 3600000 }] });
  const pr2 = [], nt2 = [];
  igHealth_(pr2, nt2);
  ok('۶.۳ گامِ گیرکرده و اجرای نَدویده ⇒ مسئلهٔ روز با گام و علت', pr2.length === 1 && /got/.test(pr2[0]) && /ندویده/.test(pr2[0]) && /40 ساعت/.test(pr2[0]), pr2[0]);
  delete global.__PROPS[PK.IG_ACCT];
  const nt3 = [], pr3 = [];
  igHealth_(pr3, nt3);
  ok('۶.۴ بی کلید: خط می‌گوید کجا ثبت شود، و مسئله‌ای نمی‌سازد', /کلید ثبت نشده/.test(nt3[0]) && pr3.length === 0, nt3[0]);
}

console.log('=== ۸) آمار، نظرها و پیام‌ها در شیت (۹.۲۲) ===');
{
  global.__PROPS[PK.IG_TOKEN] = 'EAAtesttoken123';
  global.__PROPS[PK.IG_ACCT] = JSON.stringify({ ig: '1784', user: 'truth.traces', page: 'PG1' });
  const calls = [];
  let comments = [{ id: 'c1', text: 'عالی بود', username: 'ali', timestamp: '2026-10-16T10:00:00+0000', like_count: 2,
                    replies: { data: [{ id: 'c2', text: 'ممنون', username: 'truth.traces', timestamp: '2026-10-16T10:05:00+0000' }] } }];
  let msgOk = true;
  global.__STUB = (url, body, opt) => {
    calls.push({ url, auth: (opt.headers || {}).Authorization || '' });
    if (/\/1784\?fields=followers_count/.test(url)) return { code: 200, json: { followers_count: 120, media_count: 2 } };
    if (/\/1784\/media\?/.test(url)) return { code: 200, json: { data: [
      { id: 'M1', caption: 'ایده\n🎧 https://youtu.be/v5', media_product_type: 'REELS', permalink: 'https://instagram.com/reel/a', timestamp: '2026-10-16T09:00:00+0000', comments_count: 2 },
      { id: 'M2', caption: 'دستی', media_product_type: 'FEED', permalink: 'https://instagram.com/p/b', timestamp: '2026-10-15T09:00:00+0000', comments_count: 0, like_count: 3 }] } };
    if (/\/M1\/insights\?/.test(url)) return { code: 200, json: { data: [{ name: 'views', values: [{ value: 900 }] }, { name: 'reach', values: [{ value: 700 }] },
      { name: 'likes', values: [{ value: 40 }] }, { name: 'comments', values: [{ value: 2 }] }, { name: 'ig_reels_avg_watch_time', values: [{ value: 12400 }] }] } };
    if (/\/M2\/insights\?metric=views/.test(url)) return { code: 400, json: { error: { message: 'metric views not supported' } } };
    if (/\/M2\/insights\?/.test(url)) return { code: 200, json: { data: [{ name: 'reach', values: [{ value: 50 }] }] } };
    if (/\/M1\/comments\?/.test(url)) return { code: 200, json: { data: comments } };
    if (/\/PG1\?fields=access_token/.test(url)) return { code: 200, json: { access_token: 'PAGETOKEN' } };
    if (/\/PG1\/conversations\?platform=instagram/.test(url)) return msgOk
      ? { code: 200, json: { data: [{ id: 'cv1', messages: { data: [{ id: 'm1', message: 'سلام، درسِ بعدی کِی؟', from: { username: 'sara' }, created_time: '2026-10-16T11:00:00+0000' }] } }] } }
      : { code: 403, json: { error: { message: '(#200) Requires instagram_manage_messages permission' } } };
    return { code: 404, json: {} };
  };
  sent.length = 0;
  const st = { media: { M1: 'ig:special:5' } };
  const ins = igInsights_(st, Date.now() + 600000);
  const book = igBook_();
  const tab = n => book.getSheetByName(n);
  const S = tab(CFG.IG_STATS_TAB), C = tab(CFG.IG_COMMENTS_TAB), P = tab(CFG.IG_MSGS_TAB);
  /* ۹.۳۰: هابِ ۲۹ مگابایتی هر بار «Service Spreadsheets timed out» می‌داد و هیچ عددی ثبت نشد. */
  ok('۸.۰ آمار در دفترِ جدای اینستاگرام (زیرِ OUTPUT/«اینستاگرام»)، نه در هاب؛ همان دفتر دوباره باز می‌شود، دوباره ساخته نمی‌شود',
     !!S && !hub.getSheetByName(CFG.IG_STATS_TAB) && igBook_().getId() === book.getId() &&
     outFolder_().getFoldersByName(CFG.IG_BOOK_FOLDER).hasNext() && /docs\.google\.com\/spreadsheets/.test(igBookUrl_()),
     String(S) + ' ' + igBookUrl_());
  const sv = S.getRange(1, 1, S.getLastRow(), 16).getValues();
  const r1 = sv.find(r => r[0] === 'M1'), r2 = sv.find(r => r[0] === 'M2');
  ok('۸.۱ تبِ آمار: یک ردیف برای هر پست — بازدید، دسترسی، لایک، نظر، میانگینِ تماشا، و قسمت از نقشهٔ انتشار',
     sv.length === 3 && r1[3] === 'ig:special:5' && r1[6] === 900 && r1[7] === 700 && r1[8] === 40 && r1[9] === 2 && r1[13] === 12.4,
     JSON.stringify(r1));
  ok('۸.۲ پستِ دستی هم هست؛ سنجهٔ ناشناخته ⇒ فهرستِ کوتاه‌تر، نه هیچ', r2 && r2[7] === 50 && r2[8] === 3 && r2[15] === '', JSON.stringify(r2));
  const cv = C.getRange(1, 1, C.getLastRow(), 9).getValues();
  ok('۸.۳ تبِ نظرها: نظر و پاسخش، با کاربر و متن و پستِ خودش', cv.length === 3 && cv[1][4] === 'ali' && cv[1][5] === 'عالی بود' &&
     cv[2][7] === 'c1' && cv[1][2] === 'https://instagram.com/reel/a', JSON.stringify(cv.slice(1)));
  const pv = P.getRange(1, 1, P.getLastRow(), 6).getValues();
  ok('۸.۴ تبِ پیام‌ها: پیامِ دایرکت با فرستنده', pv.length === 2 && pv[1][3] === 'sara' && /درسِ بعدی/.test(pv[1][4]), JSON.stringify(pv));
  ok('۸.۵ کلیدِ صفحه فقط برای پیام‌ها، در سرآیند؛ هیچ کلیدی در نشانی', calls.filter(c => /conversations/.test(c.url)).every(c => c.auth === 'Bearer PAGETOKEN') &&
     calls.every(c => !/EAAtest|PAGETOKEN/.test(c.url)));
  ok('۸.۶ تازه‌ها به تلگرام، و خطِ روزانه عددها را می‌گوید', sent.length === 1 && /2 نظرِ تازه/.test(sent[0]) && /@sara/.test(sent[0]) &&
     ins.followers === 120 && /120 دنبال‌کننده/.test(igInsLine_(ins)) && /1 پیامِ تازه/.test(igInsLine_(ins)), sent[0]);
  ok('۸.۶-ب هر نظر در تلگرام با پیوندِ همان پست، نامِ قسمت و صفحهٔ نویسنده؛ پیام با صفحهٔ فرستنده (۹.۳۳)',
     /@ali \(instagram\.com\/ali\): «عالی بود»\n   ↳ زیرِ درس‌نامه، قسمتِ ۵: https:\/\/instagram\.com\/reel\/a/.test(sent[0]) &&
     /✉️ @sara \(instagram\.com\/sara\)/.test(sent[0]) && CFG.IG_INS_HOURS === 3, sent[0]);
  /* دورِ دوم: چیزی دوباره افزوده نمی‌شود؛ آمار جایش به‌روز می‌شود. */
  st.ins.ms = 0; sent.length = 0; msgOk = false;
  const ins2 = igInsights_(st, Date.now() + 600000);
  ok('۸.۷ دورِ دوم: ردیفِ آمار به‌روز نه افزوده، نظر و پیام دوباره ثبت نمی‌شوند، تلگرامِ خالی نمی‌رود',
     S.getLastRow() === 3 && C.getLastRow() === 3 && P.getLastRow() === 2 && sent.length === 0 && ins2.newComments === 0);
  ok('۸.۸ دسترسیِ پیام نیست ⇒ آمار و نظرها سرِ جا، و خط می‌گوید چرا', ins2.posts === 2 && /پیام‌ها: نشد — .*instagram_manage_messages/.test(igInsLine_(ins2)),
     igInsLine_(ins2));
  ok('۸.۹ پیش از IG_INS_HOURS دوباره خوانده نمی‌شود', igInsights_(st, Date.now() + 600000) === null);
  /* ۹.۲۴: خواندنی که افتاد (هاب «timed out») ساعتِ بعد دوباره، نه شش ساعتِ دیگر. */
  const keepPosts = global.igInsightsPosts_;
  global.igInsightsPosts_ = () => ({ posts: 0, comments: 0, newComments: [], why: 'Service Spreadsheets timed out' });
  st.ins.ms = 0;
  const insF = igInsights_(st, Date.now() + 600000);
  global.igInsightsPosts_ = keepPosts;
  const waitH = (Number(CFG.IG_INS_HOURS) * 3600000 - (Date.now() - insF.ms)) / 3600000;
  ok('۸.۹-ب شکستِ خواندنِ آمار ⇒ تلاشِ دوباره پس از یک ساعت، نه IG_INS_HOURS', waitH > 0.9 && waitH < 1.1, waitH.toFixed(2));

  comments = comments.concat([{ id: 'c3', text: 'سؤال دارم', username: 'reza', timestamp: '2026-10-16T12:00:00+0000' }]);
  st.ins.ms = 0;
  igInsights_(st, Date.now() + 600000);
  ok('۸.۱۰ فقط نظرِ تازه افزوده می‌شود', C.getLastRow() === 4 && C.getRange(4, 5, 1, 1).getValues()[0][0] === 'reza');
  const src = fs.readFileSync('src/38_Instagram.gs', 'utf8');
  ok('۸.۱۱ igTick پس از گام‌های انتشار، با وقتِ مانده، آمار را می‌خوانَد؛ انتشار نقشهٔ پست ⇒ قسمت را می‌نویسد',
     /if \(deadline - Date\.now\(\) > 60000\) \{ try \{ igInsights_\(st, deadline\); \}/.test(src) && /st\.media\[plan\.reelId\] = it\.key;/.test(src));
}

console.log('=== ۷) سیم‌کشی ===');
{
  const vb = fs.readFileSync('src/36_VoiceBridge.gs', 'utf8');
  const hb = vb.slice(vb.indexOf('function vbrCollectHourly'), vb.indexOf('if (CFG.VBR_ON === false) return null;', vb.indexOf('function vbrCollectHourly')));
  ok('۷.۱ igArm_ در درِ ساعتی، پیش از سدِ پل', /try \{ igArm_\(\); \} catch/.test(hb));
  const h = fs.readFileSync('src/08_Health.gs', 'utf8');
  ok('۷.۲ `_STATUS.json` → instagram و سلامتِ روزانه', /instagram: \(function \(\) \{ try \{ return igStatus_\(\);/.test(h) && /try \{ igHealth_\(problems, notes\); \}/.test(h));
  ok('۷.۳ کلیدِ `instagram` در وارسی‌های اجباریِ ناظر', CFG.MONITOR_CHECKS.some(x => x.key === 'instagram'));
  const dir = 'docs/prompts';
  const last = fs.readdirSync(dir).filter(f => /^_PROMPT-monitor-v\d+\.md$/.test(f)).sort((a, b) => Number(a.match(/\d+/)[0]) - Number(b.match(/\d+/)[0])).pop();
  const mon = fs.readFileSync(dir + '/' + last, 'utf8');
  ok('۷.۴ دستورِ ناظر کلید و کارِ هر روزش را دارد', /\| `instagram` \|/.test(mon) && /کلیدِ `instagram` در `checks`/.test(mon) && /docs\/ig-approve\.json/.test(mon), last);
  ok('۷.۵ فایلِ تأیید هست و فهرستی خالی دارد', Array.isArray(JSON.parse(fs.readFileSync('docs/ig-approve.json', 'utf8')).approved));
  ok('۷.۶ نقشهٔ OUTPUT زیرپوشهٔ «اینستاگرام» را می‌شناسد', /زیرپوشهٔ «اینستاگرام»/.test(fs.readFileSync('docs/drive_layout.md', 'utf8')));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۷.۷ رانر همان کلید و همان امضا را می‌نویسد که موتور می‌خوانَد', /map\.reels\[/.test(rj) && /sig: /.test(rj));
}

console.log('=== ۹) مرورِ بزرگ، سقفِ سه دقیقه، کپشنِ دو سکو، ترتیبِ انتشار، توضیحِ پلی‌لیست (۹.۳۰) ===');
{
  const ser = global.__ROOT_FOLDER.createFolder('مجموعهٔ مرور');
  for (let e = 1; e <= 3; e++) ser.createFolder('قسمت ' + String(e).padStart(4, '0') + ' — درس');
  const rf = ser.createFolder('قسمت 0004 — مرورِ بزرگ');
  rf.createFile(Utilities.newBlob(JSON.stringify({ seriesName: 'مصباح', recap: true, recapLessonFrom: 1, recapLessonTo: 3,
    ep: { title: 'مرورِ بزرگ', sections: [{ heading: 'درسِ ۱', narration: 'الف.' }, { heading: 'درسِ ۲', narration: 'ب.' }, { heading: 'درسِ ۳', narration: 'ج.' }] } }),
    'application/json', '_special.json'));
  const itR = { key: 'ig:special:4', ep: 4, series: 'مصباح', folderId: rf.getId(), yt: 'https://youtu.be/r4', phase: 'plan', recap: 1 };
  const long = Array.from({ length: 18 }, (_, i) => 'گامِ ' + (i + 1) + ' از همین مسیر ما را به گامِ بعدی می‌رساند و یک نکتهٔ تازه می‌دهد.').join(' ');
  const RAWR = { idea: 'مسیرِ سه درس', script: 'چطور از پرسشِ ساده به یک نظریه رسیدیم؟ ' + long, scenes: Array.from({ length: 9 }, (_, i) => 'r' + i),
                 coverTitle: 'سه درس در یک مسیر', caption: 'سطرِ اول', story: 's', tags: ['مرور'], emph: [], ytDesc: 'این مرور سه درس را به ترتیب می‌پیماید.' };
  const asks = [];
  const keepStub = global.__STUB;
  global.__STUB = (url, body) => {
    if (/generateContent/.test(url) && !/tts/.test(url)) {
      const txt = JSON.stringify(body), isJ = txt.indexOf('داورِ سخت‌گیر') !== -1;
      asks.push(isJ ? 'J:' + (/مسیرِ پیوسته/.test(txt) ? 'R' : 'L') : 'W:' + (/مرورِ بزرگ/.test(txt) && /خلاصهٔ خلاصه نیست/.test(txt) ? 'R' : 'L'));
      const out = isJ ? { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' } : RAWR;
      return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] } };
    }
    return keepStub ? keepStub(url, body) : { code: 404, json: {} };
  };
  const foR = igFolder_(rf);
  const rr = igStepPlan_(itR, foR);
  global.__STUB = keepStub;
  ok('۹.۱ مرورِ بزرگ: پرامپت و داورِ «مسیر»، متنِ بلند (تا ۴۰۰ واژه) پذیرفته، بازهٔ درس‌ها از پرونده، ۹ تصویر',
     rr.ok && asks.join(',') === 'W:R,J:R' && rr.plan.recap === true && /درس‌های ۱ تا ۳/.test(rr.plan.range) && rr.plan.plan.words > 210 &&
     Math.min(CFG.IG_RECAP_IMG_N, rr.plan.plan.lines.length - 1) === 9, JSON.stringify([asks, rr.fail || rr.plan.range, rr.plan && rr.plan.plan.words]));
  ok('۹.۲ برچسبِ درس از پوشه: «مرورِ بزرگِ درس‌های ۱ تا ۳» در کپشن', /مرورِ بزرگِ درس‌های ۱ تا ۳/.test(rr.plan.caption), rr.plan.caption.slice(0, 200));
  /* سقفِ سه دقیقه: صدای ۲۰۰ ثانیه ⇒ از نو با واژهٔ کمتر. */
  const sr = CFG.SAMPLE_RATE || 24000, keepT = global.ttsChunk_, keepV = global.vowelizeText_;
  global.vowelizeText_ = (x) => x;
  let nCall = 0;
  global.ttsChunk_ = () => Utilities.base64Encode(new Array(sr * 2 * (++nCall === 1 ? 200 : 2)).fill(0));
  const rv = (igStepVoice_(itR, foR, rr.plan, Date.now() + 600000), igStepVoice_(itR, foR, rr.plan, Date.now() + 600000));
  global.ttsChunk_ = keepT; global.vowelizeText_ = keepV;
  ok('۹.۳ صدا بیش از ' + CFG.IG_MAX_SEC + ' ثانیه ⇒ شکست با «از نو»، و سقفِ واژهٔ تازه به همان نسبت', !!rv.fail && itR.maxWords > 0 &&
     itR.maxWords < rr.plan.plan.words && igWords_({ recap: true, maxWords: itR.maxWords }).max === itR.maxWords, rv.fail + ' / ' + itR.maxWords);
  /* ۹.۶۱: کفِ مرور — صدای ۹۰ ثانیه ⇒ از نو با واژهٔ بیشتر؛ تلاشِ سوم پذیرفته می‌شود. */
  {
    nCall = 0;
    global.vowelizeText_ = (x) => x;
    global.ttsChunk_ = () => Utilities.base64Encode(new Array(sr * 2 * (++nCall === 1 ? 90 : 1)).fill(0));
    const itF = Object.assign({}, itR, { tryN: 0, maxWords: 0 }), pF = JSON.parse(JSON.stringify(rr.plan)); pF.phase = 'voice';
    const rF = (igStepVoice_(itF, foR, pF, Date.now() + 600000), igStepVoice_(itF, foR, pF, Date.now() + 600000));
    nCall = 0;
    const itG = Object.assign({}, itR, { tryN: 2, maxWords: 0 }), pG = JSON.parse(JSON.stringify(rr.plan)); pG.phase = 'voice';
    const rG = (igStepVoice_(itG, foR, pG, Date.now() + 600000), igStepVoice_(itG, foR, pG, Date.now() + 600000));
    global.ttsChunk_ = keepT; global.vowelizeText_ = keepV;
    const wF = igWords_({ recap: true, minWords: itF.minWords });
    ok('۹.۳-ب مرورِ کوتاه‌تر از ' + CFG.IG_RECAP_MIN_SEC + ' ثانیه ⇒ از نو با دست‌کم واژهٔ بیشتر؛ پس از دو تلاش پذیرفته (مرور گیر نمی‌کند)',
       !!rF.fail && itF.minWords > rr.plan.plan.words && wF.lo === itF.minWords && wF.hi >= wF.lo && rG.ok && pG.phase === 'img',
       JSON.stringify([rF.fail, itF.minWords, wF, rG]));
  }
  /* کپشنِ شورتز: عنوان ≤۱۰۰ با مجموعه و درس، توضیحِ ویژهٔ یوتیوب و سه پیوند. */
  const sm = igShortMeta_({ plan: { coverTitle: 'عقلِ ما درست می‌فهمد؟', ytDesc: 'متنِ ویژهٔ یوتیوب.', caption: 'کپشنِ اینستا', tags: ['معرفت_شناسی', 'فلسفه'] },
                           series: 'معرفت شناسی مجتبی مصباح', lesson: 1, yt: 'https://youtu.be/v1' }, 'https://www.youtube.com/playlist?list=PL1');
  ok('۹.۴ شورتز: عنوانِ ≤۱۰۰ با مجموعه و «درسِ ۱» و #Shorts؛ توضیحِ ویژهٔ یوتیوب (نه کپشنِ اینستا) + درسِ کامل + پلی‌لیست؛ ≤۱۵ برچسب',
     sm.title.length <= 100 && /معرفت شناسی مجتبی مصباح، درسِ ۱ #Shorts$/.test(sm.title) && /^عقلِ ما درست می‌فهمد؟\nمتنِ ویژهٔ یوتیوب/.test(sm.desc) /* ۱۱.۰: سطرِ اول قلابِ پرسشی */ &&
     sm.desc.indexOf('https://youtu.be/v1') !== -1 && sm.desc.indexOf('list=PL1') !== -1 && sm.desc.indexOf('کپشنِ اینستا') === -1 &&
     (sm.desc.match(/#/g) || []).length <= 15, sm.title + ' ¶ ' + sm.desc.replace(/\n/g, ' ¶ '));
  /* انتشار به ترتیب: گامِ «pub» درسِ ۲ تا درسِ ۱ منتشر نشده صبر می‌کند. */
  const fP = igFolder_(ser.createFolder('قسمت 0002 — موقت'));
  igPlanWrite_(fP, { v: CFG.IG_PLAN_V, key: 'ig:special:2', phase: 'pub', plan: { lines: [] } });
  const itP = { key: 'ig:special:2', ep: 2, folderId: fP.getParents().next().getId(), phase: 'pub' };
  const keepPub = global.igStepPub_; let pubCalls = 0;
  global.igStepPub_ = () => { pubCalls++; return { wait: 'آزمون' }; };
  const stP = { done: '', order: { s: [{ n: 'مصباح', e: '1:1,2:2,3:3' }] } };
  const rp = igStep_(itP, stP, Date.now() + 600000);
  stP.done = '1';
  igStep_(itP, stP, Date.now() + 600000);
  global.igStepPub_ = keepPub;
  ok('۹.۵ گامِ انتشارِ درسِ ۲ پیش از درسِ ۱ ⇒ صبر با نامِ درسِ قبلی؛ پس از آن ⇒ انتشار', /منتظرِ انتشارِ درسِ 1/.test(rp.wait || '') && pubCalls === 1, JSON.stringify(rp));
  /* برنامهٔ نسخهٔ ۳ (تأییدشده) با IG_PLAN_V=۴ از نو ساخته نمی‌شود. */
  const keepPl = global.igStepPlan_; let rep = 0;
  global.igStepPlan_ = () => { rep++; return { wait: 'x' }; };
  igPlanWrite_(fP, { v: 3, key: 'ig:special:2', phase: 'ok', plan: { lines: [] } });
  igStep_(Object.assign({}, itP, { phase: 'ok' }), { stats: { published: 5 } }, Date.now() + 600000);
  global.igStepPlan_ = keepPl;
  ok('۹.۶ ریلزِ تأییدشده با نسخهٔ ۳ دوباره ساخته نمی‌شود (IG_PLAN_MIN)', rep === 0 && CFG.IG_PLAN_V > CFG.IG_PLAN_MIN);
  /* توضیحِ زندهٔ پلی‌لیست. */
  const lessons = [{ ep: 1, lesson: 1 }, { ep: 3, lesson: 2 }, { ep: 5, recap: true, lesson: 0 }, { ep: 7, lesson: 3 }];
  const pubL = { 'special:1': { videoId: 'a', privacy: 'public', title: 'قسمت ۱ — معرفت چیست؟ | مصباح - درس ۱' },
                 'special:3': { videoId: 'b', privacy: 'public', title: 'قسمت ۳ — ابزارِ شناخت | مصباح - درس ۲' },
                 'special:5': { videoId: 'c', privacy: 'public', title: 'قسمت ۵ — مرورِ بزرگِ درس‌های ۱ تا ۲' },
                 'special:7': { videoId: '', privacy: '', title: '' } };
  const dt = ytPlDescText_('مصباح', lessons, pubL, '۱۴۰۵/۰۷/۲۵');
  ok('۹.۷ توضیحِ پلی‌لیست: شمار، تازه‌ترین، و فهرستِ به‌ترتیب با عنوانِ تمیز؛ منتشرنشده بیرون', dt.n === 2 && dt.recaps === 1 &&
     /تا امروز: ۲ درس و ۱ مرورِ بزرگ · به‌روزشده: ۱۴۰۵\/۰۷\/۲۵/.test(dt.text) && /درسِ ۱ — معرفت چیست؟\nدرسِ ۲ — ابزارِ شناخت\nمرورِ بزرگ — مرورِ بزرگِ درس‌های ۱ تا ۲/.test(dt.text) &&
     !/درسِ ۳/.test(dt.text) && !/\|/.test(dt.text), dt.text.replace(/\n/g, ' ¶ '));
  const many = Array.from({ length: 200 }, (_, i) => ({ ep: i + 1, lesson: i + 1 })), pubM = {};
  many.forEach(x => { pubM['special:' + x.ep] = { videoId: 'v' + x.ep, privacy: 'public', title: 'عنوانی نسبتاً بلند برای درسِ شمارهٔ ' + x.ep + ' که فهرست را پر می‌کند' }; });
  const dm = ytPlDescText_('بلند', many, pubM, '');
  ok('۹.۸ فهرستِ بلند ≤ ۴۵۰۰ نویسه: سرش و تهش می‌ماند، وسطش «…»', dm.text.length <= 4500 && /درسِ ۱ —/.test(dm.text) && /درسِ ۲۰۰ —/.test(dm.text) && /\n…\n/.test(dm.text),
     String(dm.text.length));
  props_().setProperty(PK.YT_SUMMARY, JSON.stringify({ series: [{ name: 'مصباح', n: 12, recaps: 0 }, { name: 'آئودی', n: 48, recaps: 3 }], variety: { n: 74 } }));
  const cd = ytChannelDesc_();
  /* ۱۲.۲: «از همه جا» از ۱۱.۰ در یوتیوب نیست، پس شمارش هم در «دربارهٔ کانال» نمی‌آید. */
  ok('۹.۹ توضیحِ کانال آنچه هست را می‌گوید (≤۹۹۰)', cd.length <= 990 && /مصباح: ۱۲ درس/.test(cd) && /آئودی: ۴۸ درس و ۳ مرور/.test(cd) && !/۷۴ قسمت/.test(cd), cd.replace(/\n/g, ' ¶ '));
}

console.log('=== ۱۰) «۶ تا بذار و جداش کن» — صفِ جدای شورتز و سهمیهٔ قسمت‌های کامل (۹.۳۲) ===');
{
  ok('۱۰.۰ روزی ۶ ریلز', CFG.IG_PER_DAY === 6);
  const kq = props_().getProperty(PK.YT_QUOTA);
  const setQ = (u, up, sh) => props_().setProperty(PK.YT_QUOTA, JSON.stringify({ day: Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'), units: u, uploads: up, shorts: sh, blocked: '' }));
  setQ(3564, 1, 0); const a1 = igShortQuotaOk_();
  setQ(6000, 1, 0); const a2 = igShortQuotaOk_();
  setQ(7200, 2, 0); const a3 = igShortQuotaOk_();
  setQ(7200, 2, 1); const a4 = igShortQuotaOk_();
  ok('۱۰.۱ شورتز جای قسمتِ کاملِ امروز را نمی‌گیرد: ۱ کامل رفته و ۶۰۰۰ مصرف ⇒ نه؛ هر دو کامل رفته ⇒ بله؛ شورتز کامل شمرده نمی‌شود',
     a1 && !a2 && a3 && !a4, JSON.stringify([a1, a2, a3, a4]));
  /* ۹.۵۴: ۱۸ اکتبر — دو آپلودِ کامل رفته بود (یکی قسمتِ دیروز) و درسِ امروز تازه در صف آمد. */
  const kDue = global.ytDueList_;
  global.ytDueList_ = () => [{ key: 'special:75' }];
  setQ(6000, 2, 0); const a5 = igShortQuotaOk_();
  /* ۹.۹۷: ذخیره برای دو قسمت (`IG_SHORT_KEEP_MAX`)، پس مرز ۳۹۰۰ واحد است، نه ۲۲۰۰. */
  setQ(4000, 1, 0); global.ytDueList_ = () => [{ key: 'special:75' }, { key: 'variety:76' }, { key: 'special:76' }]; const a6 = igShortQuotaOk_();
  global.ytDueList_ = () => []; setQ(6000, 2, 0); const a7 = igShortQuotaOk_();
  global.ytDueList_ = kDue;
  ok('۱۰.۱-ب قسمتِ کاملِ در صف جای خودش را دارد، حتی وقتی «دو کاملِ امروز» رفته (۹.۵۴)؛ صفِ خالی ⇒ همان قاعدهٔ پیشین',
     !a5 && !a6 && a7, JSON.stringify([a5, a6, a7]));
  /* yts منتظرِ سهمیه ⇒ ریلز «انجام»، شورتز به صف؛ درسِ بعد پشتِ صف و بی تلاشِ آپلود. */
  const ser = global.__ROOT_FOLDER.createFolder('مجموعهٔ صف');
  const mk = (n) => { const ef = ser.createFolder('قسمت ' + n); const f = igFolder_(ef);
    igPlanWrite_(f, Object.assign(JSON.parse(JSON.stringify(plan)), { v: 4, phase: 'yts', reelId: 'R' + n, shortId: '', short: 'https://x/s' + n + '.mp4' }));
    return { f, it: { key: 'ig:special:' + n, ep: n, folderId: ef.getId(), phase: 'yts' } }; };
  const A = mk(11), B = mk(12);
  const keep = { sp: global.igShortPub_, lg: global.igLog_ };
  let tries = [], quotaOk = false;
  global.igShortPub_ = (x, pl) => { tries.push(x.ep); if (!quotaOk) return { wait: 'سهمیه' }; pl.shortId = 'S' + x.ep; return { ok: true }; };
  global.igLog_ = () => {};
  const st = { shortQ: [] };
  const rA = igStep_(A.it, st, Date.now() + 600000);
  const rB = igStep_(B.it, st, Date.now() + 600000);
  ok('۱۰.۲ شورتزِ منتظرِ سهمیه ریلز را نگه نمی‌دارد: هر دو «انجام»، صف ۱۱ سپس ۱۲، و درسِ ۱۲ بی تلاشِ آپلود پشتِ صف',
     rA.done && rB.done && st.shortQ.map(x => x.ep).join(',') === '11,12' && tries.join(',') === '11' &&
     igPlanRead_(A.f).phase === 'done' && !!igPlanRead_(B.f).shortQueued, JSON.stringify({ q: st.shortQ, tries }));
  tries = [];
  igShortQueueRun_(st, Date.now() + 600000);
  ok('۱۰.۳ صف با سهمیهٔ بسته فقط سرش را می‌پرسد و می‌ایستد', tries.join(',') === '11' && st.shortQ.length === 2 && /سهمیه/.test(st.shortWhy));
  quotaOk = true; tries = [];
  const n = igShortQueueRun_(st, Date.now() + 600000);
  ok('۱۰.۴ سهمیه که باز شد، به ترتیب: ۱۱ بعد ۱۲؛ شناسه در _ig.json هر درس، صف خالی', n === 2 && tries.join(',') === '11,12' &&
     st.shortQ.length === 0 && igPlanRead_(A.f).shortId === 'S11' && igPlanRead_(B.f).shortId === 'S12' && !st.shortWhy);
  Object.assign(global, { igShortPub_: keep.sp, igLog_: keep.lg });
  /* صف در کلیدِ جدا: IG_STATE سقفِ ۹ کیلوبایت دارد. */
  const big = { done: '1', shortQ: Array.from({ length: 60 }, (_, i) => ({ key: 'ig:special:' + i, ep: i, folderId: 'F'.repeat(33) })) };
  igStateSave_(big);
  const raw = JSON.parse(global.__PROPS[PK.IG_STATE]);
  ok('۱۰.۵ صفِ شورتز در کلیدِ جدای خودش، نه در IG_STATE؛ و برمی‌گردد', !('shortQ' in raw) && igState_().shortQ.length === 60 && igState_().done === '1');
  igStateSave_({});
  setQ(100, 0, 0);
  ok('۱۰.۶ igTick صف را می‌دواند و خطِ روزانه آن را می‌گوید', /igShortQueueRun_\(st, deadline\)/.test(String(igTick)) && /شورتزِ در صف/.test(String(igStatus_)));
  if (kq == null) props_().deleteProperty(PK.YT_QUOTA); else props_().setProperty(PK.YT_QUOTA, kq);
}

console.log('=== ۱۱) تب‌های کهنهٔ اینستاگرام در هاب کنار می‌روند — با دقت (۹.۳۸) ===');
{
  /* «اگر این دوتا تب در شیتِ اصلی دیگه کار نمی‌کنن … حذفش کن، ولی با دقتِ بسیار بدون آسیب به جای دیگه». */
  const hubX = getHub_();
  const mk = (n) => { const o = hubX.getSheetByName(n); if (o) hubX.deleteSheet(o); return hubX.insertSheet(n); };
  const tS = mk(CFG.IG_STATS_TAB); tS.appendRow(['شناسهٔ پست', 'زمانِ انتشار']); tS.getRange(2, 1).setValue('⬅ از نسخهٔ ۹.۳۰ این تب پر نمی‌شود. … https://x');
  const tC = mk(CFG.IG_COMMENTS_TAB); tC.appendRow(['شناسهٔ نظر', 'زمان']);
  const tP = mk(CFG.IG_TAB); tP.appendRow(['زمان', 'قسمت']); tP.appendRow(['2026-10-10 10:00', 7]);   // داده دارد
  const other = hubX.getSheetByName('یوتیوب — آزمون') || hubX.insertSheet('یوتیوب — آزمون'); other.appendRow(['نباید دست بخورد']);
  const nBefore = hubX.getSheets().length;
  const st = {};
  const r = igHubRetire_(st);
  ok('۱۱.۱ تبِ خالی (فقط سرستون یا سرستون + نشانیِ ۹.۳۴) حذف شد', !hubX.getSheetByName(CFG.IG_STATS_TAB) && !hubX.getSheetByName(CFG.IG_COMMENTS_TAB) &&
     r.deleted.length === 2, JSON.stringify(r));
  ok('۱۱.۲ تبی که داده داشت حذف نشد — فقط «بایگانی — …» شد، داده‌اش سرِ جا', !hubX.getSheetByName(CFG.IG_TAB) &&
     !!hubX.getSheetByName('بایگانی — ' + CFG.IG_TAB) && hubX.getSheetByName('بایگانی — ' + CFG.IG_TAB).getLastRow() === 2, JSON.stringify(r.renamed));
  ok('۱۱.۳ هیچ تبِ دیگری دست نخورد، و یک بار است', !!hubX.getSheetByName('یوتیوب — آزمون') && hubX.getSheets().length === nBefore - 2 &&
     !!st.hubRetired && igHubRetire_(st) === null);
  ok('۱۱.۴ دفترِ جدا (نه هاب) همان چهار تب را دارد و `igSheet_` هرگز هاب را باز نمی‌کند', !!igBook_().getSheetByName(CFG.IG_STATS_TAB) &&
     !/getHub_\(\)/.test(String(igSheet_)));
  const st2 = {}; const kG = global.getHub_;
  global.getHub_ = () => { throw new Error('Service Spreadsheets timed out'); };
  let thrown = false; try { igHubRetire_(st2); } catch (e) { thrown = true; } finally { global.getHub_ = kG; }
  ok('۱۱.۵ هاب خطا داد ⇒ پرچم نمی‌خورد تا دورِ بعد دوباره', thrown && !st2.hubRetired);
  ok('۱۱.۶ igTick صدایش می‌زند', /igHubRetire_\(st\)/.test(String(igTick)));
  { const src = String(igTick), iR = src.indexOf('igHubRetire_(st)'), iS = src.indexOf('igStep_(');
    ok('۱۱.۷ پیش از گام‌ها و بی شرطِ وقتِ مانده (۹.۳۹)', iR > 0 && iS > 0 && iR < iS && !/deadline[^;\n]*igHubRetire_/.test(src)); }
}

console.log('=== ۱۵) گیر ⇒ همان لحظه تلگرام، یک بار؛ و حافظهٔ ایده‌ها (۹.۶۹) ===');
{
  const n0 = sent.length;
  const stS = { inflight: [{ key: 'ig:special:4.2', ep: 4, part: 2, phase: 'got', since: Date.now() - 40 * 3600000, sincePhase: 'got', why: 'رانر' }] };
  const a1 = igStuckTell_(stS), a2 = igStuckTell_(stS);
  ok('۱۵.۱ گامی بیش از IG_STUCK_H ساعت ⇒ پیامِ تلگرام با کلید و گام؛ بارِ دوم تکرار نمی‌شود', a1 === true && a2 === false &&
     sent.length === n0 + 1 && /4\.2/.test(sent[n0]) && /got/.test(sent[n0]), sent[n0]);
  stS.inflight = [];
  igStuckTell_(stS);
  stS.inflight = [{ key: 'ig:special:5', ep: 5, phase: 'img', since: Date.now() - 40 * 3600000, sincePhase: 'img' }];
  ok('۱۵.۲ وضع که پاک شد و گیرِ تازه آمد ⇒ دوباره خبر', igStuckTell_(stS) === true && sent.length === n0 + 2);
  const stH = { fails: { '6.2': CFG.IG_TRY_MAX }, failWhy: { '6.2': 'داور' }, firstAt: {} };
  ok('۱۵.۳ بخشی که پس از سقفِ تلاش کنار رفت هم خبر می‌شود', igStuckTell_(stH) === true && /6\.2|درسِ 6/.test(sent[sent.length - 1]));
  ok('۱۵.۴ igTick صدایش می‌زند', /igStuckTell_\(st\)/.test(String(igTick)));
  const rootF = global.__ROOT_FOLDER;
  const pl1 = { series: 'مصباح', plan: { idea: 'باورِ صادقِ موجه کافی نیست', coverTitle: 'ک', names: ['گتیه'] } };
  igSeenAdd_(pl1, '14'); igSeenAdd_(pl1, '14');
  igSeenAdd_({ series: 'آئودی', plan: { idea: 'ایدهٔ آئودی', names: [] } }, '22');
  const forA = igSeenFor_('آئودی');
  ok('۱۵.۵ حافظه: همان uid جایگزین می‌شود نه افزوده؛ برای آئودی فقط ایده‌های مجموعه‌های دیگر',
     igSeenRead_().filter(x => x.uid === '14').length === 1 && !forA.some(x => x.series === 'آئودی') &&
     forA.some(x => x.series === 'مصباح' && x.names[0] === 'گتیه'),
     JSON.stringify(igSeenRead_()));
  ok('۱۵.۶ هر ریلزِ انجام‌شده ثبت می‌شود (همان‌جا که «done» می‌شود)، و یک‌بار مصباحِ پیشین', /igSeenAdd_\(plan, igUid_\(it\)\)/.test(String(igStep_)) &&
     /igSeenSeed_\(st,/.test(String(igTick)));
}

console.log('=== ۱۶) مرورِ ۱۹: «مرور» روی کاور و در آغاز، صدای ثابت، و ساختِ دوباره به ترتیب (۹.۷۳) ===');
{
  const LS = [{ ep: 1, lesson: 1 }, { ep: 2, lesson: 2 }, { ep: 3, lesson: 3 }, { ep: 4, recap: 1, lesson: 0 }, { ep: 5, lesson: 4 }, { ep: 6, lesson: 5 }, { ep: 7, recap: 1, lesson: 0 }];
  ok('۱۶.۱ بازهٔ مرور از خودِ پوشه: درس‌های پیش از آن تا مرورِ قبلی', igRecapRange_(LS, 4) === 'درس‌های ۱ تا ۳' && igRecapRange_(LS, 7) === 'درس‌های ۴ تا ۵' &&
     igRecapRange_(LS, 1) === '' && igRecapRange_(LS, 99) === '', [igRecapRange_(LS, 4), igRecapRange_(LS, 7)].join(' / '));

  /* پرونده بازه ندارد (همان حالتِ مرورِ ۱۹ِ مصباح) و مدل «مرور» را در جملهٔ اول نگفت. */
  const ser = global.__ROOT_FOLDER.createFolder('مجموعهٔ مرورِ ۱۶');
  const rf = ser.createFolder('قسمت 0004 — مرورِ بزرگ');
  rf.createFile(Utilities.newBlob(JSON.stringify({ seriesName: 'مصباح', recap: true, recapMode: 'pick',
    ep: { title: 'مرورِ بزرگ', sections: [{ heading: 'درسِ ۱', narration: 'الف.' }, { heading: 'درسِ ۲', narration: 'ب.' }] } }), 'application/json', '_special.json'));
  const long = Array.from({ length: 18 }, (_, i) => 'گامِ ' + (i + 1) + ' از همین مسیر ما را به گامِ بعدی می‌رساند و یک نکتهٔ تازه می‌دهد.').join(' ');
  const RAW = { idea: 'مسیر', script: 'چطور مطمئن شویم عقل و حواس ما واقعیت را درست نشان می‌دهند؟ ' + long, scenes: Array.from({ length: 9 }, (_, i) => 's' + i),
                coverTitle: 'ترازوی عقل و حواس سالم است؟', caption: 'سطر', story: 's', tags: ['مرور'], emph: [], ytDesc: 'مرور.' };
  const kStub = global.__STUB, kLs = global.ytSeriesLessons_;
  let wPrompt = '';
  global.ytSeriesLessons_ = () => LS;
  global.__STUB = (url, body) => {
    if (/generateContent/.test(url) && !/tts/.test(url)) {
      const txt = JSON.stringify(body), isJ = txt.indexOf('داورِ سخت‌گیر') !== -1;
      if (!isJ) wPrompt = txt;
      const out = isJ ? { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' } : RAW;
      return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] } };
    }
    return kStub ? kStub(url, body) : { code: 404, json: {} };
  };
  let r;
  try { r = igStepPlan_({ key: 'ig:special:4', ep: 4, series: 'مصباح', folderId: rf.getId(), yt: 'https://youtu.be/r', phase: 'plan', recap: 1 }, igFolder_(rf)); }
  finally { global.__STUB = kStub; global.ytSeriesLessons_ = kLs; }
  const pl = r && r.plan;
  ok('۱۶.۲ جملهٔ اول «مروری بر درس‌های ۱ تا ۳» (از کد، چون مدل نگفت) و همان قلابِ بالای قاب است', pl && /^مروری بر درس‌های ۱ تا ۳/.test(pl.plan.lines[0].text) &&
     pl.plan.hook === pl.plan.lines[0].text && /چطور مطمئن شویم/.test(pl.plan.lines[1].text) && pl.plan.recapIntro === 1, JSON.stringify(pl && pl.plan.lines.slice(0, 2)));
  ok('۱۶.۳ کاور: برچسبِ «مرورِ درس‌های ۱ تا ۳»؛ عنوانِ کاور کوتاه و دست‌نخورده', pl && pl.plan.kicker === 'مرورِ درس‌های ۱ تا ۳' &&
     pl.plan.coverTitle === RAW.coverTitle && /مرورِ بزرگِ درس‌های ۱ تا ۳/.test(pl.caption), pl && pl.plan.kicker);
  ok('۱۶.۴ و از نویسنده هم خواسته شد جملهٔ اول بگوید مرور است', /جملهٔ اول بگوید این مرورِ درس‌های گذشته است/.test(wPrompt));
  ok('۱۶.۵ صفِ رانر برچسبِ مرور را می‌برد، نه نامِ مجموعه', /plan\.recap && \/\^مرور\/\.test\(String\(plan\.plan\.kicker/.test(String(igStepAsk_)));
  ok('۱۶.۶ صدای ریلز ثابت (IG_VOICE)، نه گویندهٔ اصلیِ درس', pl && pl.voice === ttsVoiceFree_(CFG.IG_VOICE) && pl.voice !== 'Gacrux' &&
     (() => { const k = CFG.IG_VOICE; CFG.IG_VOICE = ''; const v = igVoice_({ __cast: { lead: 'Gacrux' } }); CFG.IG_VOICE = k; return v === 'Gacrux'; })(), pl && pl.voice);

  /* ساختِ دوباره: ۱۹ِ منتشرشده و ۲۰ِ آماده. */
  const f19 = global.__ROOT_FOLDER.createFolder('قسمت ۱۹ (۱۶)'), f20 = global.__ROOT_FOLDER.createFolder('قسمت ۲۰ (۱۶)');
  igPlanWrite_(igFolder_(f19), { v: 4, phase: 'done', reelId: 'R19', permalink: 'P19', plan: { hook: 'h', lines: [] } });
  igPlanWrite_(igFolder_(f20), { v: 4, phase: 'ok', plan: { hook: 'h', lines: [] } });
  const st = { done: '17,18,19', shortQ: [{ key: 'ig:special:18', ep: 18 }, { key: 'ig:special:19', ep: 19, folderId: f19.getId() }],
               inflight: [{ key: 'ig:special:20', ep: 20, phase: 'ok', folderId: f20.getId() }, { key: 'ig:special:21', ep: 21, phase: 'pub' }], fails: { '20': 1 } };
  const n = igRedoEps_(st, ['19', '20'], { '19': 'https://www.instagram.com/reel/X/' });
  const p19 = igPlanRead_(igFolder_(f19)), p20 = igPlanRead_(igFolder_(f20));
  ok('۱۶.۷ ۱۹ و ۲۰ از «انجام‌شده»، صفِ شورتز و در جریان بیرون؛ ۱۸ و ۲۱ دست نمی‌خورند', n === 2 && st.done === '17,18' && st.shortQ.length === 1 &&
     st.shortQ[0].ep === 18 && st.inflight.length === 1 && st.inflight[0].ep === 21 && !st.fails['20'], JSON.stringify(st));
  ok('۱۶.۸ هر دو از گامِ «plan» از نو — ۲۰ِ آماده هم (وگرنه همان صدا و زمان می‌رفت)', p19.phase === 'plan' && p20.phase === 'plan' && p20.redoFrom === 'ok' &&
     igResumePhase_(f19, 1) === 'plan' && igResumePhase_(f20, 1) === 'plan' && p19.archivedReel === 'P19', JSON.stringify([p19.phase, p20.phase]));
  st.order = { s: [{ n: 'مصباح', e: '17:17,18:18,19r,20:19,21:20' }] };
  ok('۱۶.۹ تا ۱۹ منتشر نشود، ۲۰ و ۲۱ منتظر می‌مانند (ترتیب)', /مرورِ بزرگ \(19\)/.test(igEarlierPending_(st, 21, 1)) && /19/.test(igEarlierPending_(st, 20, 1)),
     igEarlierPending_(st, 21, 1));
  ok('۱۶.۱۰ یک بار، از خودِ igTick', /if \(!st\.redo973\)/.test(String(igTick)) && /igRedoEps_\(st, \['19', '20'\]/.test(String(igTick)));
}

console.log('=== ۱۷) «ریلزِ اینستاگرام گیر کرده: درسِ ۱۹ پس از ۳ تلاش … جمله‌ها پیوسته نیستند، ادعای بیرون از درس» (۹.۸۰) ===');
{
  let asked = '';
  const kG = global.geminiText_;
  global.geminiText_ = (prompt) => { asked = prompt; return { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' }; };
  const p = { idea: 'مسیر', lines: [{ text: 'مروری بر درس‌های ۱ تا ۱۸.' }, { text: 'چطور بفهمیم چیزی را واقعاً می‌دانیم؟' }, { text: 'اول دیدیم حس خطا می‌کند.' },
                                   { text: 'بعد عقل آمد.' }, { text: 'و این ما را به یقین رساند.' }] };
  try { igJudge_(p, 'متنِ مرورِ مجموعه', { recap: true, range: 'مرورِ بزرگِ درس‌های ۱ تا ۱۸' }); } finally { global.geminiText_ = kG; }
  const body = asked.split('متنِ ریلز:')[1] || '';
  ok('۱۷.۱ جملهٔ اعلامِ «مروری بر …» در متنِ داوری نیست — داور جملهٔ اول را قلاب می‌خوانَد', !/مروری بر/.test(body.split('متنِ مرور:')[0]) && /^\s*چطور بفهمیم/.test(body), body.slice(0, 80));
  ok('۱۷.۲ و بازهٔ مرور به داور گفته می‌شود — «درس‌های ۱ تا ۱۸» دیگر «ادعای بیرون از درس» نیست', /این ریلزِ مرورِ درس‌های ۱ تا ۱۸ است/.test(asked) && /جزوِ داوری نیست/.test(asked));
  global.geminiText_ = (prompt) => { asked = prompt; return { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' }; };
  try { igJudge_({ idea: 'x', lines: [{ text: 'مروری بر حس.' }, { text: 'جملهٔ دوم.' }] }, 'درس', {}); } finally { global.geminiText_ = kG; }
  ok('۱۷.۳ ریلزِ درسِ عادی دست نمی‌خورد', /مروری بر حس/.test(asked.split('متنِ ریلز:')[1] || ''));
  ok('۱۷.۴ ۱۹ِ گیرکرده یک بار از شمارِ شکست آزاد می‌شود', /if \(st\.redo973 && !st\.unfail980\)/.test(String(igTick)) && /\['fails', 'failAt', 'firstAt', 'failWhy'\]/.test(String(igTick)));
}

console.log('=== ۱۸) «ریلز ۱۹ … بازم جایی گیر کرده» — اجرای کشته‌شده شاهد دارد، و صدا وقتِ تازه می‌گیرد (۹.۸۷) ===');
{
  const kP = global.ytPublished_, kF = global.ytFolderOf_, kStep = global.igStep_;
  global.ytPublished_ = () => ({ 'special:5': { videoId: 'v5', url: 'https://youtu.be/v5', privacy: 'public', series: 'معرفت‌شناسی' } });
  global.ytFolderOf_ = () => epFo;
  try {
    /* اجرای کشته‌شده: گام پرتاب نمی‌کند و برنمی‌گردد — `finally` هم نمی‌دود. شبیه‌سازیِ همان: وضعِ ذخیره‌شده پیش از گام. */
    global.__PROPS[PK.IG_STATE] = '{}';
    let saved = null;
    global.igStep_ = (x) => { saved = global.__PROPS[PK.IG_STATE]; return { wait: 'x' }; };
    igTick();
    const mid = JSON.parse(saved || '{}');
    ok('۱۸.۱ پیش از هر گام «کجا هستم» ذخیره می‌شود (شاهدی که با کشته شدن نمی‌میرد)', mid.stepAt && mid.stepAt.u === '5' && mid.stepAt.phase);
    ok('۱۸.۲ و پس از گامِ عادی پاک می‌شود', !igState_().stepAt);
    /* هر بار: تنها چیزی که از اجرای کشته‌شده می‌ماند همان عکسِ لحظهٔ گام است. */
    for (let k = 1; k <= 3; k++) { global.__PROPS[PK.IG_STATE] = saved; igTick(); }
    const s = JSON.parse(saved);
    ok('۱۸.۳ کشته‌شدنِ پیاپی شمرده و گفته می‌شود، و سومی شکست با علتِ «سقفِ شش دقیقه» است',
       Number((s.fails || {})['5']) >= 1 && /کشته شد/.test((s.failWhy || {})['5'] || '') && /سقفِ شش/.test(s.failWhy['5']), JSON.stringify([s.fails, s.failWhy, s.lastWhy]));
    /* صدا با وقتِ کم آغاز نمی‌شود و اجرای تازه تا یک دقیقه */
    global.igStep_ = kStep;
    global.__PROPS[PK.IG_STATE] = '{}';
    const foV = igFolder_(epFo);
    igPlanWrite_(foV, Object.assign(JSON.parse(JSON.stringify(plan)), { v: CFG.IG_PLAN_V, phase: 'voice', imgOk: 0, imgs: [] }));
    let vCalled = 0; const kV = global.igStepVoice_; global.igStepVoice_ = () => { vCalled++; return { ok: true }; };
    const r1 = igStep_(Object.assign({}, it, { phase: 'voice' }), {}, Date.now() + 60000);
    ok('۱۸.۴ کمتر از IG_VOICE_NEED_SEC وقت ⇒ گامِ صدا آغاز نمی‌شود و «دوباره» می‌خواهد', vCalled === 0 && r1.again === true && /وقت/.test(r1.wait), JSON.stringify(r1));
    global.igStepVoice_ = kV;
    global.igStep_ = () => ({ wait: 'وقت کم', again: true });
    global.__TRIGGERS.length = 0;
    igTick();
    const trig = global.__TRIGGERS.filter(t => t.getHandlerFunction() === 'igTick');
    ok('۱۸.۵ پس از «دوباره» اجرای تازهٔ igTick یک دقیقه بعد (نه ساعتِ بعد)', trig.length === 1 && igState_().quickN === 1, trig.length);
    for (let k = 0; k < 10; k++) igTick();
    ok('۱۸.۶ و سقف در ساعت دارد', igState_().quickN === CFG.IG_QUICK_PER_H);
  } finally { global.ytPublished_ = kP; global.ytFolderOf_ = kF; global.igStep_ = kStep; }
}

console.log('=== ۱۹) «شورتز و سایر چیزام نیومده» — ذخیرهٔ سهمیه و متنِ مرور (۹.۸۸) ===');
{
  /* ۲۱ اکتبر: ۶ قسمت در صف، ۱۹۵۸ واحد خرج شده ⇒ هیچ شورتزی نمی‌رفت (۶ × ۱۷۰۰ > ۹۰۰۰). */
  const qWas = global.__PROPS[PK.YT_QUOTA], dWas = global.__PROPS[PK.YT_DUE];
  const today = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd');
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify({ day: today, units: 1958, uploads: 1, blocked: '' });
  global.__PROPS[PK.YT_DUE] = JSON.stringify(['special:76', 'variety:71', 'special:77', 'variety:78', 'special:78', 'variety:79'].map(k => ({ key: k })));
  ok('۱۹.۱ صفِ شش‌تایی دیگر همهٔ شورتزها را نمی‌بندد (ذخیره برای حداکثر سه قسمت)', igShortQuotaOk_() === true);
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify({ day: today, units: 4000, uploads: 2, blocked: '' });
  ok('۱۹.۲ ولی وقتی سه قسمتِ کامل دیگر جا نمی‌شود، شورتز نمی‌رود (قسمتِ امروز اول)', igShortQuotaOk_() === false);
  /* ۹.۹۷: «شورت تا الان فقط یه دونه اومده» — ۲۱ اکتبر ۱۳:۲۶: ۳۸۱۵ واحد، ۲ آپلود، ۱ شورتز، ۷ در صف؛ ذخیرهٔ سه‌تایی (۳۸۱۵ + ۱۷۰۰ +
     ۵۱۰۰) از ۹۰۰۰ می‌گذشت و شورتزِ دوم نمی‌رفت. ذخیره همان دو قسمتِ امروز است. */
  global.__PROPS[PK.YT_DUE] = JSON.stringify(['special:76', 'variety:71', 'special:77', 'variety:78', 'special:78', 'variety:79', 'special:79'].map(k => ({ key: k })));
  global.__PROPS[PK.YT_QUOTA] = JSON.stringify({ day: today, units: 3815, uploads: 2, shorts: 1, blocked: '' });
  ok('۱۹.۲-ب وضعِ واقعیِ ۱۳:۲۶: شورتزِ دوم می‌رود و جای دو قسمتِ امروز می‌ماند', igShortQuotaOk_() === true && CFG.IG_SHORT_KEEP_MAX === 2);
  global.__PROPS[PK.YT_QUOTA] = qWas; global.__PROPS[PK.YT_DUE] = dWas;
  /* مرورِ ۹ بخشیِ بلند: هر بخش در متن، و داور همان را می‌بیند. */
  const secs = []; for (let i = 0; i < 9; i++) secs.push({ heading: 'بخشِ ' + (i + 1), narration: ('واژه' + i + ' ').repeat(900) + 'پایانِ‌بخش' + i });
  const ep = { title: 'مرورِ بزرگ', sections: secs };
  const rt = igRecapText_(ep, 14000);
  ok('۱۹.۳ متنِ مرور از هر ۹ بخش سهم دارد (نه فقط بخش‌های اول) و از سقف نمی‌گذرد', rt.length <= 14000 && secs.every((x, i) => rt.indexOf('## بخشِ ' + (i + 1)) !== -1) && rt.indexOf('واژه8') !== -1, rt.length);
  let asked = ''; const kG = global.geminiText_;
  global.geminiText_ = (pr) => { asked = pr; return { oneIdea: 'بله', flows: 'بله', answersHook: 'بله', faithful: 'بله', popular: 'بله', thirst: 'بله', weak: '', fix: '' }; };
  try { igJudge_({ idea: 'x', lines: [{ text: 'مروری بر درس‌ها.' }, { text: 'جمله.' }, { text: 'جملهٔ دیگر.' }] }, rt, { recap: true, range: 'مرورِ بزرگِ درس‌های ۱ تا ۵۰' }); } finally { global.geminiText_ = kG; }
  ok('۱۹.۴ داور همهٔ متنی را می‌بیند که نویسنده دید (تا بخشِ آخر)', asked.indexOf('واژه8') !== -1 && asked.indexOf('## بخشِ 9') !== -1);
  ok('۱۹.۵ نویسنده و داورِ مرور هر دو از igRecapText_', /igRecapText_\(ep/.test(String(igPromptRecap_)) && /recap \? igRecapText_\(ep/.test(String(igStepPlan_)));
}

console.log('=== ۲۰) «متن بلند است» ⇒ کوتاه‌کردن، نه از نو (۹.۹۹) ===');
{
  const sent = (n) => 'این جملهٔ شمارهٔ ' + n + ' است که یک گام از مسیرِ مرور را می‌گوید و ادامه می‌دهد.';
  const longS = Array.from({ length: 30 }, (_, i) => sent(i)).join(' ');   // ~۴۵۰ واژه
  const shortS = Array.from({ length: 22 }, (_, i) => sent(i)).join(' ');  // ~۳۳۰ واژه
  const opt = { recap: true, maxWords: 366 };
  const raw = Object.assign({}, RAW, { script: longS });
  const p0 = igPlanTrim_(raw, opt);
  ok('۲۰.۱ همان شکلِ ۲۱ِ مصباح: سقفِ صدا ۳۶۶ و متنِ بلندتر رد است', !p0.lines && /متن بلند است/.test(p0.why), p0.why);
  let asked = ''; const kG = global.geminiText_;
  global.geminiText_ = (pr) => { asked = pr; return { script: shortS }; };
  let p1; try { p1 = igShorten_(raw, opt, p0); } finally { global.geminiText_ = kG; }
  ok('۲۰.۲ کوتاه‌شده از همان سد گذشت و عددِ سقف به مدل گفته شد', !!(p1 && p1.lines) && p1.shortened === 1 && p1.words <= 366 && asked.indexOf(longS) !== -1 && /حداکثر \d+ واژه/.test(asked), p1 && p1.why);
  global.geminiText_ = () => ({ script: longS });
  let p2; try { p2 = igShorten_(raw, opt, p0); } finally { global.geminiText_ = kG; }
  ok('۲۰.۳ کوتاه‌نشده هنوز رد است — سقف شل نشد', !p2.lines && /پس از کوتاه‌کردن/.test(p2.why));
  ok('۲۰.۴ گامِ نوشتن واقعاً به کوتاه‌کردن وصل است', /متن بلند است\/\.test\(String\(p\.why \|\| ''\)\)\) p = igShorten_\(r, opt, p\)/.test(String(igStepPlan_)));
}

console.log('=== ۲۱) گفتارساز متنِ بلند را رد کرد ⇒ دونیم، نه تکرارِ همان شکست (۹.۹۹) ===');
{
  const sent = (n) => 'این جملهٔ شمارهٔ ' + n + ' است که یک گام از مسیرِ مرور را می‌گوید و ادامه می‌دهد.';
  const longT = Array.from({ length: 16 }, (_, i) => sent(i)).join(' ');
  const kTts = global.ttsChunk_;
  const calls = [];
  global.ttsChunk_ = (t) => { calls.push(t); if (t.length > 1000) throw new Error('Gemini HTTP 400'); return Utilities.base64Encode(new Array(8).fill(0)); };
  let parts; try { parts = igTtsPcm_(longT, { voice: 'v' }); } finally { global.ttsChunk_ = kTts; }
  ok('۲۱.۱ متنِ بلند از اول دو فراخوانِ جدا می‌گیرد، با متنِ کامل روی هم', calls.length === 2 && calls[0].length + calls[1].length >= longT.length - 2 && parts.length === 2, calls.length);
  global.ttsChunk_ = () => { throw new Error('Gemini HTTP 400'); };
  let threw = false; try { igTtsPcm_('متنِ کوتاه.', { voice: 'v' }); } catch (e) { threw = true; } finally { global.ttsChunk_ = kTts; }
  ok('۲۱.۲ متنِ کوتاه پس از شکست همان خطا را می‌دهد (دوباره‌کاری نمی‌کند)', threw);
  global.ttsChunk_ = (t) => Utilities.base64Encode(new Array(8).fill(0));
  let one; try { one = igTtsPcm_(longT, { voice: 'v' }); } finally { global.ttsChunk_ = kTts; }
  ok('۲۱.۳ گفتارساز موفق: هر نیم یک تکهٔ PCM، ترتیب حفظ‌شده', one.length === 2);
  global.ttsChunk_ = () => Utilities.base64Encode(new Array(8).fill(0));
  let late = ''; try { igTtsPcm_(longT, { voice: 'v' }, Date.now() - 1); } catch (e) { late = e.message; } finally { global.ttsChunk_ = kTts; }
  ok('۲۱.۴ بی‌وقت برای ادامهٔ صدا: خطای صریح، نه بیش از بودجهٔ اجرا', /ادامهٔ صدا/.test(late), late);
  global.ttsChunk_ = () => Utilities.base64Encode(new Array(8).fill(0));
  let shortOk; try { shortOk = igTtsPcm_('متنِ کوتاه و ساده.', { voice: 'v' }, Date.now() - 1); } finally { global.ttsChunk_ = kTts; }
  ok('۲۱.۵ متنِ کوتاه یک فراخوانی است، حتی اگر وقت گذشته باشد', shortOk.length === 1);
}

console.log('=== ۲۲) فهرستِ «اول… دوم… سوم…» پیش از داور رد می‌شود (۹.۹۹) ===');
{
  const sent = (n) => 'این جملهٔ شمارهٔ ' + n + ' است که یک گام از مسیرِ درس را می‌گوید و ادامه می‌دهد.';
  const body = Array.from({ length: 6 }, (_, i) => sent(i)).join(' ');
  const listy = 'آیا می‌دانستید این شکل است؟ ' + 'اول این است که ' + body + ' دوم آن است که ' + body + ' سوم ' + body;
  const r1 = igPlanTrim_(Object.assign({}, RAW, { script: listy }), {});
  ok('۲۲.۱ دو جملهٔ «اول/دوم» در ریلز رد می‌شود، با دلیلِ فهرست', !r1.lines && /فهرستِ شمارهدار/.test(r1.why), r1.why);
  const one = 'آیا می‌دانستید این است؟ اول این است که ' + body + ' ' + body;
  ok('۲۲.۲ یک «اول» طبیعی در ریلز رد نمی‌شود', !!igPlanTrim_(Object.assign({}, RAW, { script: one }), {}).lines);
  ok('۲۲.۳ مرور از این سد معاف است (مسیرِ مرور ترتیب دارد)', !!igPlanTrim_(Object.assign({}, RAW, { script: listy }), { recap: true, range: 'مرورِ بزرگِ درس‌های ۱ تا ۵' }).lines);
}

console.log('=== ۲۳) صدای ساخته‌شده در پلان می‌ماند؛ اجرای بعد از همان‌جا (۱۰.۳) ===');
{
  const longT = Array.from({ length: 16 }, (_, i) => 'این جملهٔ شمارهٔ ' + i + ' است که یک گام از مسیرِ مرور را می‌گوید و ادامه می‌دهد.').join(' ');
  const kTts = global.ttsChunk_;
  const plan = { voice: 'v' };
  let n = 0; global.ttsChunk_ = () => { n++; return Utilities.base64Encode(new Array(8).fill(0)); };
  try { igTtsPcm_(longT, plan, Date.now() + 600000, null); const first = n; igTtsPcm_(longT, plan, Date.now() + 600000, null); ok('۲۳.۱ اجرای دوم همان دو تکه را از پلان می‌خواند، بی فراخوانِ تازه', first === 2 && n === 2, n); }
  finally { global.ttsChunk_ = kTts; }
  const plan2 = { voice: 'v' };
  global.ttsChunk_ = () => Utilities.base64Encode(new Array(8).fill(0));
  let cut = ''; try { igTtsCached_(plan2, null, 'cta:5', 'پایان.', Date.now() - 1); igTtsCached_(plan2, null, 'cta:9', 'پایانِ دوم.', Date.now() - 1); } catch (e) { cut = e.message; } finally { global.ttsChunk_ = kTts; }
  ok('۲۳.۲ بودجهٔ تمام‌شده: تکهٔ نخست ساخته می‌شود، تکهٔ بعد نه؛ تکهٔ ساخته‌شده در پلان می‌ماند', /ادامهٔ صدا/.test(cut) && !!plan2.tts['cta:5'], cut);
}

console.log('=== ۲۴) داور و نویسنده، برای بخشِ ۲ از ۲، متنِ همان بخش را می‌بینند (۱۰.۵) ===');
{
  const secs = [0, 1, 2, 3].map(i => ({ heading: 'بخشِ' + i, narration: ('واژهٔ' + i + ' ').repeat(900) + 'پایانِ' + i }));
  const ep = { title: 'درس', sections: secs };
  const jt = igJudgeText_(ep, { part: 2, parts: 2 });
  const wt = igLessonText_(ep, Number(CFG.IG_SRC_CHARS) || 9000, igPartSecs_(ep, 2, 2));
  ok('۲۴.۱ متنِ داور همان متنِ نویسنده است (بخشِ ۲)', jt === wt && jt.indexOf('## بخشِ2') !== -1 && jt.indexOf('## بخشِ0') === -1, jt.slice(0, 60));
  ok('۲۴.۲ ریلزِ تک‌بخشی: متنِ کلِ درس (بدون تغییر)', igJudgeText_(ep, {}) === igLessonText_(ep, Number(CFG.IG_SRC_CHARS) || 9000, null));
}

console.log('=== ۲۵) ریلز: تصویرِ پوشهٔ درس خاموش؛ تصویرِ هر نقطه با جملهٔ همان نقطه؛ بخشِ دومِ درس متنِ بخشِ اول را نمی‌بیند؟ (۱۰.۶) ===');
{
  ok('۲۵.۱ پیش‌فرض (فایل تنظیم): نقاشی‌های پوشهٔ درس به ریلز وصل نیستند', /IG_LESSON_IMAGES:\s*false/.test(require('fs').readFileSync('src/00_Config.gs', 'utf8')));
  const src = String(igStepImages_);
  ok('۲۵.۲ تصویرِ تازه از جملهٔ همان نقطه (نه صحنهٔ جدا از متن)', /۱۰\.۶[\s\S]*ln = lines\[/.test(src) && !/var scs = plan\.plan\.scenes/.test(src));
  const pb = igPartBlock_({ sections: [{ heading: 'الف', narration: 'x' }, { heading: 'ب', narration: 'y' }] }, { parts: 2, part: 2, otherText: 'متنِ بخشِ اول' });
  ok('۲۵.۳ بخشِ دوم متنِ بخشِ اول را دارد و باید تکرار نکند', /متنِ ریلزِ دیگرِ همین درس[\s\S]*متنِ بخشِ اول/.test(pb) && /تکرار نکن/.test(pb));
}

console.log('=== ۲۶) «تعدادِ دقیقِ پست‌ها ۴۴ تاست» — خط ۴۷ می‌گفت (۱۰.۸) ===');
{
  global.__PROPS[PK.IG_ACCT] = JSON.stringify({ ig: '1784', user: 'truth.traces', page: 'PG1' });
  igStateSave_({ stats: { published: 47 }, ins: { mediaCount: 44, at: '2026-10-25 12:30' } });
  const st = igStatus_();
  ok('۲۶.۱ عددِ صفحه از متا می‌آید و شمارندهٔ انتشار کنارش با نامِ خودش — نه «۴۷ ریلز منتشر شده»',
     /44 پست در صفحه/.test(st.line) && /47 بار انتشار/.test(st.line) && /3 تا پس‌گرفته/.test(st.line) && !/47 ریلز منتشر شده/.test(st.line) && st.live === 44, st.line.slice(0, 160));
  igStateSave_({ stats: { published: 5 } });
  ok('۲۶.۲ پیش از نخستین خواندنِ آمار، همان شمارنده — با نامِ درست', /5 بار انتشار/.test(igStatus_().line));
  igStateSave_({});
  delete global.__PROPS[PK.IG_ACCT];
}

console.log('\n✅ همهٔ ' + pass + ' سنجهٔ اینستاگرام گذشت.');
