# تکرار آزمون، قدم به قدم

همهٔ عددهای گزارش را با این پوشه می‌شود از نو ساخت. لازم است: متاتریدر ۵، پایتون ۳ با `numpy` و `pandas`، و برای PDF ابزارهای `../../../tools`.

## داده

دادهٔ خام در مخزن نیست. از [HistData.com](https://www.histdata.com/download-free-forex-historical-data/?/ascii/1-minute-bar-quotes/xauusd) فایل‌های «Generic ASCII, M1» نماد XAUUSD را بگیرید (سال‌های ۲۰۱۵ تا ۲۰۲۵ و ماه‌های ۲۰۲۶)، و برای تیک واقعی چهار ماه ژوئن ۲۰۱۶، اکتبر ۲۰۱۹، آوریل ۲۰۲۳ و مارس ۲۰۲۶ را. نام فایل‌ها همانی باشد که بالای `data.py` نوشته شده است.

```bash
python3 data.py minutes <پوشهٔ zipها> <پوشهٔ npz> 2015 2016 2017 2018 2019 2020 2021 2022 2023 2024 2025 2026
python3 data.py spread  <zip یک ماه تیک> <سال>
python3 data.py symbol  <پوشهٔ npz> <MQL5\Files\gold> 2015 2016 2017 2018 2019 2020 2021 2022 2023 2024 2025 2026
python3 data.py ticks   <zip یک ماه تیک> <سال> <MQL5\Files\gold>
```

`MakeSymbol.mq5` را در متاتریدر کامپایل و روی یک نمودار اجرا کنید؛ نماد `XAUUSD.hd` ساخته می‌شود. برای هزینهٔ دو برابر، دستور سوم را با `x2` در آخرش تکرار و نماد دوم را با نام `XAUUSD.x2` بسازید.

## آزمون‌ها

| کار | فایل | نتیجه‌اش |
|---|---|---|
| آزمون واحد تابع‌ها | `../source/GoldChannel_Tests.mq5` | `../results/unit-tests.txt` |
| ۶۴ حالت و انتخاب | `design.py` | `../design/` |
| فایل‌های تنظیم از روی کد | `settings.py` | `../settings/` |
| اجرای اصلی | `tester.ini` | `../tester-reports/GoldChannel-*.htm` |
| داوری محافظ‌ها | `judge.py` روی محتوای `../tester-reports/protections.zip` | `../results/protections.json` |
| حساب دوبارهٔ همهٔ معامله‌ها | `compare.py` | `../results/compare-*.json` و `.csv` |
| گزارش مشتری | `client_report.py` | `../client/report-fa.pdf` و `report-ar.pdf` |

محافظ‌ها هر کدام یک اجرا از ۱ آوریل ۲۰۱۵ تا ۱ آوریل ۲۰۱۷ دارند، با تنظیم هم‌نام در `../settings/protections`. اجرای `restart`، `money`، `foreign`، `netting`، `refuse`، `lost` و `buttons` با `GoldChannel_Checks.mq5` است: همان ربات، به‌اضافهٔ مزاحمت‌هایی مثل رد سفارش و خاموش شدن. اجرای `tiny` با ۱۰۰ دلار شروع می‌شود و بقیه با ۱۰٬۰۰۰.

## فشار، پیش از دیدن دورهٔ دوم نوشته شد

۱. هزینهٔ دو برابر (اسپرد، کارمزد و سواپ)، هر دو دوره.
۲. تأخیر تصادفی و تأخیر یک‌ثانیه‌ای اجرا، هر دو دوره.
۳. شش تنظیم همسایه در `../settings/stress`، دورهٔ دوم. دورهٔ اولِ آن‌ها در دفتر طراحی است.
۴. مارس ۲۰۲۶ با تیک واقعی، کنار همان ماه با تیک ساخته‌شده.
