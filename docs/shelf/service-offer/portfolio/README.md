# سه نمونه‌کار کامل برای نشان دادن به مشتری

همه «نمونه»اند: مشتری و سفارش فرضی است، کار واقعی است. هیچ‌کدام منتشر نشده. شرط‌های تمام‌شدن در [CONTRACT.md](./CONTRACT.md)، وضعیت هر شرط با شاهدش در [features.json](./features.json) و خودآزمایی در [SELFCHECK.md](./SELFCHECK.md) است. فهرست همهٔ فایل‌ها، تک‌تک با مسیر و کاربرد: [FILES.md](./FILES.md).

| خدمت | نمونه | عکس اول برای صفحهٔ نمونه‌کار |
|---|---|---|
| اکسپرت متاتریدر ۵ (MQL5) | [۱. ربات طلا](#۱-ربات-معامله‌گر-طلا-برای-متاتریدر-۵-mql5) | [فارسی](./1-gold-robot/screenshots/cover-fa.jpg) · [عربی](./1-gold-robot/screenshots/cover-ar.jpg) |
| محتوای فروشگاه | [۲. فروشگاه ابزار قهوه](#۲-محتوای-کامل-یک-فروشگاه-ابزار-قهوه) | [فارسی](./2-coffee-shop/screenshots/cover-fa.jpg) · [عربی](./2-coffee-shop/screenshots/cover-ar.jpg) |
| ریلز هوش مصنوعی | [۳. ریلز V60](#۳-یک-ریلز-کامل-برای-همان-فروشگاه) | [فارسی](./3-coffee-reel/screenshots/cover-fa.jpg) · [عربی](./3-coffee-reel/screenshots/cover-ar.jpg) |

**برچسب «نمونه».** روی هر پیام، PDF، اکسل، CSV ووکامرس، زیرنویس و کپشن، حتی درون بسته‌ها، و روی هر ویدئو و پنل نوشته شده است. فقط فایل‌های خام درون بستهٔ ربات برچسب ندارند: گزارش متاتریدر، کد، تنظیم و جدول معامله‌ها. آن‌ها دست‌نخورده مانده‌اند تا شاهد باشند؛ `START.txt` همان بسته در سطر اول می‌گوید نمونه است.

## ۱. ربات معامله‌گر طلا برای متاتریدر ۵ (MQL5)

یک اکسپرت واقعی با کد منبع، بک‌تست دو دوره، آزمون محافظ‌ها و گزارش مشتری. **نتیجهٔ راست آن:** ربات دقیق کار می‌کند، ولی ایده در سال‌های دیده‌نشدهٔ ۲۰۲۱ تا ۲۰۲۶ زیان داد (۷٪ زیان، ۴۱٪ افت از اوج). گزارش همین را در صفحهٔ اول می‌گوید. این نمونه «روش کار و گزارش راستگو» را نشان می‌دهد، نه یک ربات سودده؛ به‌عنوان ربات سودده معرفی‌اش نکنید.

**به مشتری همین‌ها را بدهید:**

| فایل | برای چه |
|---|---|
| [client/GoldChannel-fa.zip](./1-gold-robot/client/GoldChannel-fa.zip) · [client/GoldChannel-ar.zip](./1-gold-robot/client/GoldChannel-ar.zip) | بستهٔ کامل تحویل، فارسی و عربی: ربات، تنظیم، کد منبع، گزارش‌ها، راهنما |
| [client/message-fa.txt](./1-gold-robot/client/message-fa.txt) · [client/message-ar.txt](./1-gold-robot/client/message-ar.txt) | پیام تحویل کنار بسته |
| [client/report-fa.pdf](./1-gold-robot/client/report-fa.pdf) · [client/report-ar.pdf](./1-gold-robot/client/report-ar.pdf) | گزارش بک‌تست، ۶ صفحه؛ برای صفحهٔ نمونه‌کار همین یکی کافی است |
| [client/guide-fa.pdf](./1-gold-robot/client/guide-fa.pdf) · [client/guide-ar.pdf](./1-gold-robot/client/guide-ar.pdf) | راهنمای نصب و استفاده |
| [client/order-sheet-fa.pdf](./1-gold-robot/client/order-sheet-fa.pdf) · [client/order-sheet-ar.pdf](./1-gold-robot/client/order-sheet-ar.pdf) | برگهٔ سفارش؛ الگوی خوبی برای گرفتن سفارش واقعی |
| [client/design-fa.pdf](./1-gold-robot/client/design-fa.pdf) · [client/design-ar.pdf](./1-gold-robot/client/design-ar.pdf) | دفتر ۶۴ حالت سنجیده‌شده |
| [screenshots/cover-fa.jpg](./1-gold-robot/screenshots/cover-fa.jpg) · [cover-ar.jpg](./1-gold-robot/screenshots/cover-ar.jpg) | **عکس اول نمونه‌کار:** سفارش کنار پنل، گزارش و نتیجهٔ هر دو دوره |
| [screenshots/panel-fa.png](./1-gold-robot/screenshots/panel-fa.png) · [panel-ar.png](./1-gold-robot/screenshots/panel-ar.png) · [panel-en.png](./1-gold-robot/screenshots/panel-en.png) | پنل ربات در آزمون تصویری متاتریدر، با معاملهٔ باز |
| [screenshots/buttons-fa.png](./1-gold-robot/screenshots/buttons-fa.png) · [buttons-ar.png](./1-gold-robot/screenshots/buttons-ar.png) · [buttons-en.png](./1-gold-robot/screenshots/buttons-en.png) | دکمه پیش و پس از کلیک واقعی |
| [screenshots/tester-window-fa.png](./1-gold-robot/screenshots/tester-window-fa.png) | پنجرهٔ کامل آزمون تصویری |

**پشت صحنه:**

| مسیر | چیست |
|---|---|
| [`1-gold-robot/source/`](./1-gold-robot/source/) | کد منبع. `GoldChannel_fa/ar/en.mq5` سه زبان همان ربات؛ `GoldChannel/*.mqh` منطق، پنل و متن‌ها؛ `GoldChannel_Tests.mq5` آزمون واحد؛ `GoldChannel_Checks.mq5` ربات با مزاحمت ساختگی برای آزمون محافظ‌ها |
| [`1-gold-robot/robot/`](./1-gold-robot/robot/) | سه فایل `.ex5` آمادهٔ نصب و اثر انگشت هر کدام |
| [`1-gold-robot/settings/`](./1-gold-robot/settings/) | تنظیم اصلی، ۲۲ تنظیم آزمون محافظ‌ها، ۶ تنظیم همسایه |
| [`1-gold-robot/tester-reports/`](./1-gold-robot/tester-reports/) | گزارش دست‌نخوردهٔ متاتریدر برای هر دو دوره؛ `protections.zip` (محافظ‌ها)، `stress.zip` (فشار) و `languages.zip` (نسخهٔ فارسی و عربی ربات) گزارش‌های دیگر |
| [`1-gold-robot/results/`](./1-gold-robot/results/) | مقایسهٔ تک‌تک معامله‌ها با محاسبهٔ جدای پایتون، نتیجهٔ محافظ‌ها، آزمون واحد، زمان قفل شدن کد، و مقایسهٔ نسخهٔ ۱٫۰۱ با نسخهٔ قفل‌شده |
| [`1-gold-robot/design/`](./1-gold-robot/design/) | ۶۴ حالت، به‌صورت متن و CSV |
| [`1-gold-robot/docs/`](./1-gold-robot/docs/) | متن ویرایش‌پذیر راهنما و برگهٔ سفارش |
| [`1-gold-robot/verify/`](./1-gold-robot/verify/) | برنامه‌هایی که همه را از نو می‌سازند و می‌سنجند؛ روش کار در [README](./1-gold-robot/verify/README.md) |

**مرزهای راستش:** ربات به هیچ حساب واقعی یا آزمایشی وصل نشده؛ نماد آزمون از دادهٔ رایگان HistData ساخته شده؛ متاتریدر روی لینوکس اجرا شده. برای خدمت MQL5 هنوز متن آگهی و قیمتی در این پک نیست.

## ۲. محتوای کامل یک فروشگاه ابزار قهوه

یک سفارش کامل، از پیام مشتری تا بسته‌ای که در ووکامرس وارد می‌شود. فروشگاه فرضی است؛ محصول‌ها واقعی‌اند و هر عددشان از کاتالوگ ۲۰۲۶ یا سایت رسمی سازنده آمده. نسخهٔ فارسی اندازهٔ بستهٔ «استاندارد» کارلنسر است: ۲۰ محصول، یک متن دسته، ۱۰ کپشن. نسخهٔ عربی خدمت پایهٔ خمسات با ترقیهٔ منشورات است: ۵ محصول و ۱۰ منشور.

**به مشتری همین‌ها را بدهید:**

| فایل | برای چه |
|---|---|
| [client/CoffeeShop-fa.zip](./2-coffee-shop/client/CoffeeShop-fa.zip) · [client/CoffeeShop-ar.zip](./2-coffee-shop/client/CoffeeShop-ar.zip) | بستهٔ کامل تحویل: دو CSV ووکامرس، اکسل، دو PDF و راهنمای وارد کردن |
| [client/message-fa.txt](./2-coffee-shop/client/message-fa.txt) · [client/message-ar.txt](./2-coffee-shop/client/message-ar.txt) | پیام تحویل کنار بسته |
| [client/products-fa.pdf](./2-coffee-shop/client/products-fa.pdf) · [client/products-ar.pdf](./2-coffee-shop/client/products-ar.pdf) | همهٔ محصول‌ها برای خواندن، ۲۲ و ۷ صفحه؛ برای صفحهٔ نمونه‌کار همین یکی کافی است |
| [client/products-fa.xlsx](./2-coffee-shop/client/products-fa.xlsx) · [client/products-ar.xlsx](./2-coffee-shop/client/products-ar.xlsx) | همان متن‌ها در اکسل |
| [client/shop-content-fa.pdf](./2-coffee-shop/client/shop-content-fa.pdf) · [client/shop-content-ar.pdf](./2-coffee-shop/client/shop-content-ar.pdf) | متن دسته و کپشن‌ها؛ عربی فقط منشورات |
| [client/order-fa.pdf](./2-coffee-shop/client/order-fa.pdf) · [client/order-ar.pdf](./2-coffee-shop/client/order-ar.pdf) | سفارش: پیام مشتری (فرضی) و مشخصات خام هر محصول. این مشخصات را خودمان از کاتالوگ سازنده برداشته‌ایم؛ در کار واقعی مشتری می‌فرستد |
| [screenshots/cover-fa.jpg](./2-coffee-shop/screenshots/cover-fa.jpg) · [cover-ar.jpg](./2-coffee-shop/screenshots/cover-ar.jpg) | **عکس اول نمونه‌کار:** مشخصات خام کنار صفحهٔ آماده |
| [screenshots/shop-fa.jpg](./2-coffee-shop/screenshots/shop-fa.jpg) · [shop-ar.jpg](./2-coffee-shop/screenshots/shop-ar.jpg) | صفحهٔ فروشگاه، پس از وارد کردن همان فایل‌ها |
| [screenshots/product-fa.jpg](./2-coffee-shop/screenshots/product-fa.jpg) · [product-ar.jpg](./2-coffee-shop/screenshots/product-ar.jpg) | یک صفحهٔ محصول، کامل |
| [screenshots/phone-fa.jpg](./2-coffee-shop/screenshots/phone-fa.jpg) · [phone-ar.jpg](./2-coffee-shop/screenshots/phone-ar.jpg) | همان متن روی گوشی |
| [screenshots/category-fa.jpg](./2-coffee-shop/screenshots/category-fa.jpg) | صفحهٔ دسته با متنش |
| [screenshots/posts-fa.jpg](./2-coffee-shop/screenshots/posts-fa.jpg) · [posts-ar.jpg](./2-coffee-shop/screenshots/posts-ar.jpg) | سه پست با کپشن بسته و عکس آزاد |
| [screenshots/import-fa.jpg](./2-coffee-shop/screenshots/import-fa.jpg) · [import-ar.jpg](./2-coffee-shop/screenshots/import-ar.jpg) | پیشخوان ووکامرس، درست پس از وارد کردن |

**پشت صحنه:**

| مسیر | چیست |
|---|---|
| `2-coffee-shop/fa/` · `ar/`: [order.json](./2-coffee-shop/fa/order.json) · [ar](./2-coffee-shop/ar/order.json) | متن اصلی همهٔ محصول‌ها؛ هر ویرایش این‌جا انجام می‌شود. کنارش `client.txt` (پیام مشتری)، `job.json` (بستهٔ خریداری‌شده) و پوشهٔ `img` |
| [build.py](./2-coffee-shop/build.py) | بسته و PDFها را از نو می‌سازد |
| [drawings.py](./2-coffee-shop/drawings.py) · [ar-skus.json](./2-coffee-shop/ar-skus.json) | شکل محصول‌ها از روی اندازه‌های کاتالوگ |
| [photos/CREDITS.md](./2-coffee-shop/photos/CREDITS.md) | سه عکس آزاد، با پروانه و لینک؛ و آنچه نیاوردیم |
| [verify/README.md](./2-coffee-shop/verify/README.md) | گزارش آزمون‌ها، جدول سرچشمهٔ هر عدد، و راه تکرار |

**مرزهای راستش:** نماینده یا همکار سازنده نیستیم. وارد کردن روی وردپرس آزمایشی خودمان سنجیده شده، نه سایت یک مشتری. توصیه‌های دم‌آوری که سازنده نگفته با همین عنوان در جدول سرچشمه جدا شده‌اند. متن عربی را هنوز یک عرب‌زبان نخوانده. متن‌ها با کمک هوش مصنوعی نوشته شده‌اند؛ دربارهٔ قانون خمسات در این باره، [توضیح پک](../README.md) را ببینید.

## ۳. یک ریلز کامل برای همان فروشگاه

ریلز «نسبت آب V60، فقط دو عدد»، از پیام مشتری تا بستهٔ تحویل. نسخهٔ فارسی بستهٔ «پایه»ی کارلنسر با نسخهٔ افقی است: ۵۰ ثانیه، شش نما. نسخهٔ عربی خدمت پایهٔ خمسات با ترقیهٔ نسخهٔ افقی است: ۲۵ ثانیه، سه نما. دستور از سایت هاریو، سازندهٔ V60، آمده است.

**به مشتری همین‌ها را بدهید:**

| فایل | برای چه |
|---|---|
| [client/CoffeeReel-fa.zip](./3-coffee-reel/client/CoffeeReel-fa.zip) · [client/CoffeeReel-ar.zip](./3-coffee-reel/client/CoffeeReel-ar.zip) | بستهٔ کامل تحویل: ویدئوی عمودی و افقی، کاور، زیرنویس، کپشن، متن و نقشهٔ نماها |
| [client/message-fa.txt](./3-coffee-reel/client/message-fa.txt) · [client/message-ar.txt](./3-coffee-reel/client/message-ar.txt) | پیام تحویل کنار بسته |
| [client/reel-fa.mp4](./3-coffee-reel/client/reel-fa.mp4) · [client/reel-ar.mp4](./3-coffee-reel/client/reel-ar.mp4) | ویدئوی عمودی، ۱۰۸۰×۱۹۲۰؛ **برای صفحهٔ نمونه‌کار همین یکی کافی است** |
| [client/reel-wide-fa.mp4](./3-coffee-reel/client/reel-wide-fa.mp4) · [client/reel-wide-ar.mp4](./3-coffee-reel/client/reel-wide-ar.mp4) | نسخهٔ افقی، ۱۹۲۰×۱۰۸۰: همان ویدئو در وسط با کناره‌های مات؛ خمسات ویدئوی نمونه را افقی می‌خواهد |
| [client/cover-fa.jpg](./3-coffee-reel/client/cover-fa.jpg) · [client/cover-ar.jpg](./3-coffee-reel/client/cover-ar.jpg) | کاور |
| [client/subtitles-fa.srt](./3-coffee-reel/client/subtitles-fa.srt) · [client/subtitles-ar.srt](./3-coffee-reel/client/subtitles-ar.srt) | زیرنویس جدا |
| [client/caption-fa.txt](./3-coffee-reel/client/caption-fa.txt) · [client/caption-ar.txt](./3-coffee-reel/client/caption-ar.txt) | کپشن و برچسب‌ها |
| [client/shot-plan-fa.pdf](./3-coffee-reel/client/shot-plan-fa.pdf) · [client/shot-plan-ar.pdf](./3-coffee-reel/client/shot-plan-ar.pdf) | متن و نقشهٔ نماها، با ثانیه و قاب واقعی |
| [client/order-fa.pdf](./3-coffee-reel/client/order-fa.pdf) · [client/order-ar.pdf](./3-coffee-reel/client/order-ar.pdf) | سفارش: پیام مشتری (فرضی)، عکس‌ها و تصویرهایی که ما ساختیم |
| [screenshots/cover-fa.jpg](./3-coffee-reel/screenshots/cover-fa.jpg) · [cover-ar.jpg](./3-coffee-reel/screenshots/cover-ar.jpg) | **عکس اول نمونه‌کار:** پیام مشتری کنار همهٔ چیزهایی که تحویل شد |
| [screenshots/storyboard-fa.jpg](./3-coffee-reel/screenshots/storyboard-fa.jpg) · [storyboard-ar.jpg](./3-coffee-reel/screenshots/storyboard-ar.jpg) | نماها در یک ردیف |

**پشت صحنه:**

| مسیر | چیست |
|---|---|
| [JUDGE.md](./3-coffee-reel/JUDGE.md) | داوری شش ریلز قبلی: هر کدام چه کم داشت، و چه چیزی در ابزار درست شد |
| `3-coffee-reel/fa/` · `ar/`: [reel.json](./3-coffee-reel/fa/v60/reel.json) · [ar](./3-coffee-reel/ar/v60/reel.json) | متن اصلی ریلز؛ هر ویرایش این‌جا انجام می‌شود. کنارش صدا و تصویرها، و یک پوشه بالاتر `client.txt` (پیام مشتری) و `job.json` (بستهٔ خریداری‌شده) |
| [build.py](./3-coffee-reel/build.py) | همه را از نو می‌سازد، بی درخواست پولی |
| [cards.js](./3-coffee-reel/cards.js) · [pictures.js](./3-coffee-reel/pictures.js) | کارت‌های دستور، و عکس اول نمونه‌کار |
| [CREDITS.md](./3-coffee-reel/CREDITS.md) | عکس‌های آزاد، صحنهٔ هوش مصنوعی، صدا، و سرچشمهٔ هر عدد دستور |
| [verify/README.md](./3-coffee-reel/verify/README.md) | برنامهٔ وارسی، متن شنیده‌شده از صدا، اندازه‌ها، و راه تکرار |

**مرزهای راستش:** دو عکس آزاد به‌جای عکس مشتری نشسته است. متن، صدا و صحنهٔ اول ساختهٔ هوش مصنوعی است و روی نقشهٔ نماها هم نوشته شده. متن عربی را هنوز یک عرب‌زبان نخوانده. چهار درخواست پولی خرج شد: یک تصویر و سه صدا.
