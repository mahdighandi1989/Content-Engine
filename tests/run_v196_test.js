/* ══ آزمونِ ۱۹.۶ — محدودیتِ شناخته‌شدهٔ اسلایدز «سطرِ خطا» نمی‌کارد ══
 * پیامِ `ytPresCreate_` می‌گفت «نه خطای این اجرا» — و همان واژهٔ «خطا» `isErrorLine_` را روشن می‌کرد،
 * پس هر کاورِ ساخته‌شده از ۲۸ نوامبر یک ایرادِ مزمن در سلامت بود. سنجه پیامِ **واقعی** را می‌سازد. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const keep = {}; const stub = (n, f) => { if (!(n in keep)) keep[n] = global[n]; global[n] = f; };
// پاسخِ واقعیِ گوگل: اندازهٔ درخواستی دور ریخته و ۹۶۰×۵۴۰ ساخته شده
stub('ytHttp_', () => ({ code: 200, json: { presentationId: 'P1',
  pageSize: { width: { magnitude: 9144000 }, height: { magnitude: 5143500 } } } }));
const mk = ytPresCreate_('کاور', 12192000, 6858000);
ok('۱.۱ اندازهٔ نادیده‌گرفته هنوز تشخیص داده می‌شود (exact=false با دلیل)', mk.id === 'P1' && mk.exact === false && /نادیده گرفت/.test(mk.why), JSON.stringify(mk));
const line = 'کاورِ یوتیوب با اندازهٔ پیش‌فرض ساخته شد — ' + mk.why;
ok('۱.۲ سطرِ لاگِ همان کاور «خطا» شمرده نمی‌شود', isErrorLine_(line) === false, line);
const line2 = 'کارت‌های تصویر با اندازهٔ پیش‌فرض ساخته شدند — ' + mk.why;
ok('۱.۳ سطرِ کارت‌های تصویر هم «خطا» نیست', isErrorLine_(line2) === false);
// شکستِ واقعی هنوز باید ایراد باشد
stub('ytHttp_', () => ({ code: 403, text: 'forbidden', json: {} }));
const bad = ytPresCreate_('کاور', 12192000, 6858000);
ok('۲.۱ شکستِ واقعیِ API (۴۰۳) هنوز «خطا» شمرده می‌شود', bad.exact === false &&
   isErrorLine_('کاورِ یوتیوب با اندازهٔ پیش‌فرض ساخته شد — ' + bad.why) === true, bad.why);
ok('۲.۲ ساخته‌نشدنِ کاور هنوز «خطا» است', isErrorLine_('کاورِ یوتیوب ساخته نشد: ' + bad.why) === true);
for (const k of Object.keys(keep)) global[k] = keep[k];
summary('۱۹.۶');
