# سه نمونه‌کار کامل برای نشان دادن به مشتری

همه «نمونه»اند: مشتری و سفارش فرضی است، کار واقعی است. هیچ‌کدام منتشر نشده. شرط‌های تمام‌شدن در [CONTRACT.md](./CONTRACT.md) و وضعیت هر شرط با شاهدش در [features.json](./features.json) است.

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
| [screenshots/panel-fa.png](./1-gold-robot/screenshots/panel-fa.png) · [panel-ar.png](./1-gold-robot/screenshots/panel-ar.png) · [panel-en.png](./1-gold-robot/screenshots/panel-en.png) | پنل ربات در آزمون تصویری متاتریدر، با معاملهٔ باز |
| [screenshots/buttons-fa.png](./1-gold-robot/screenshots/buttons-fa.png) · [buttons-ar.png](./1-gold-robot/screenshots/buttons-ar.png) · [buttons-en.png](./1-gold-robot/screenshots/buttons-en.png) | دکمه پیش و پس از کلیک واقعی |
| [screenshots/tester-window-fa.png](./1-gold-robot/screenshots/tester-window-fa.png) | پنجرهٔ کامل آزمون تصویری |

**پشت صحنه:**

| مسیر | چیست |
|---|---|
| [`1-gold-robot/source/`](./1-gold-robot/source/) | کد منبع. `GoldChannel_fa/ar/en.mq5` سه زبان همان ربات؛ `GoldChannel/*.mqh` منطق، پنل و متن‌ها؛ `GoldChannel_Tests.mq5` آزمون واحد؛ `GoldChannel_Checks.mq5` ربات با مزاحمت ساختگی برای آزمون محافظ‌ها |
| [`1-gold-robot/robot/`](./1-gold-robot/robot/) | سه فایل `.ex5` آمادهٔ نصب و اثر انگشت هر کدام |
| [`1-gold-robot/settings/`](./1-gold-robot/settings/) | تنظیم اصلی، ۲۱ تنظیم آزمون محافظ‌ها، ۶ تنظیم همسایه |
| [`1-gold-robot/tester-reports/`](./1-gold-robot/tester-reports/) | گزارش دست‌نخوردهٔ متاتریدر برای هر دو دوره؛ `protections.zip` و `stress.zip` گزارش‌های دیگر |
| [`1-gold-robot/results/`](./1-gold-robot/results/) | مقایسهٔ تک‌تک معامله‌ها با محاسبهٔ جدای پایتون، نتیجهٔ محافظ‌ها، آزمون واحد، زمان قفل شدن کد |
| [`1-gold-robot/design/`](./1-gold-robot/design/) | ۶۴ حالت، به‌صورت متن و CSV |
| [`1-gold-robot/docs/`](./1-gold-robot/docs/) | متن ویرایش‌پذیر راهنما و برگهٔ سفارش |
| [`1-gold-robot/verify/`](./1-gold-robot/verify/) | برنامه‌هایی که همه را از نو می‌سازند و می‌سنجند؛ روش کار در [README](./1-gold-robot/verify/README.md) |

**مرزهای راستش:** ربات به هیچ حساب واقعی یا آزمایشی وصل نشده؛ نماد آزمون از دادهٔ رایگان HistData ساخته شده؛ متاتریدر روی لینوکس اجرا شده. برای خدمت MQL5 هنوز متن آگهی و قیمتی در این پک نیست.
