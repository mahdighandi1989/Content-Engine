//+------------------------------------------------------------------+
//| GoldChannel / Lang_fa.mqh - settings window and texts in Persian|
//+------------------------------------------------------------------+
enum ENUM_SIDE
  {
   SIDE_BOTH, // خرید و فروش
   SIDE_BUY, // فقط خرید
   SIDE_SELL  // فقط فروش
  };

input group "سیگنال"
input ENUM_TIMEFRAMES InpTF          = PERIOD_H1 ; // تایم‌فریم سیگنال
input int             InpChannel     = 60        ; // طول کانال ورود (کندل)
input int             InpTrendDays   = 50        ; // میانگین روزانه برای جهت روند (روز، 0 = خاموش)
input ENUM_SIDE       InpSide        = SIDE_BOTH ; // جهت مجاز
input group "خروج"
input int             InpAtrPeriod   = 14        ; // دورهٔ ATR
input double          InpStopAtr     = 3.0       ; // فاصلهٔ حد ضرر (چند برابر ATR)
input int             InpExitChannel = 20        ; // طول کانال خروج (کندل)
input double          InpBreakEven   = 0.0       ; // سربه‌سر پس از سودی چند برابر ریسک (0 = خاموش)
input double          InpTakeProfit  = 0.0       ; // حد سود، چند برابر ریسک (0 = بدون حد سود)
input group "حجم معامله"
input double          InpRisk        = 1.0       ; // ریسک هر معامله (٪ از اکوئیتی)
input double          InpFixedLot    = 0.0       ; // حجم ثابت (0 = از روی ریسک حساب شود)
input double          InpMaxLot      = 10.0      ; // بیشترین حجم
input group "زمان و اسپرد"
input int             InpHourFrom    = 8         ; // شروع ساعت ورود (ساعت سرور)
input int             InpHourTo      = 21        ; // پایان ساعت ورود (ساعت سرور)
input double          InpMaxSpread   = 10.0      ; // بیشترین اسپرد (٪ از فاصلهٔ حد ضرر، 0 = خاموش)
input int             InpEntryWindow = 10        ; // عمر سیگنال (دقیقه)
input bool            InpFridayClose = false     ; // بستن معامله پیش از تعطیلی آخر هفته
input int             InpFridayHour  = 22        ; // ساعت بستن در جمعه (ساعت سرور)
input group "سقف ضرر"
input double          InpDayLoss     = 3.0       ; // سقف ضرر روزانه (٪، 0 = خاموش)
input double          InpTotalLoss   = 0.0       ; // سقف ضرر کل (٪، 0 = خاموش)
input group "نمایش و پیام"
input bool            InpPanel       = true      ; // پنل روی نمودار
input bool            InpAlert       = false     ; // پیام روی صفحه
input bool            InpPush        = false     ; // پیام به گوشی
input group "فنی"
input int             InpSlippage    = 50        ; // بیشترین لغزش قیمت (پوینت)
input long            InpMagic       = 20261226  ; // شمارهٔ شناسایی ربات

#define TXT_RTL true
#define TXT_SAMPLE       "نمونه‌کار"
#define TXT_ROW_STATE    "وضعیت"
#define TXT_ROW_TREND    "روند روزانه"
#define TXT_ROW_BUY      "خرید بالای"
#define TXT_ROW_SELL     "فروش زیر"
#define TXT_ROW_SPREAD   "اسپرد"
#define TXT_ROW_LOTS     "حجم"
#define TXT_ROW_OPEN     "سود و زیان معاملهٔ باز"
#define TXT_ROW_TODAY    "امروز"
#define TXT_STATE_WAIT   "منتظر شکست کانال"
#define TXT_STATE_BUY    "معاملهٔ خرید باز است"
#define TXT_STATE_SELL   "معاملهٔ فروش باز است"
#define TXT_STATE_HOURS  "بیرون از ساعت ورود"
#define TXT_STATE_DAY    "توقف تا فردا: ضرر روزانه"
#define TXT_STATE_TOTAL  "توقف: ضرر کل"
#define TXT_STATE_PAUSED "توقف دستی"
#define TXT_STATE_OFF    "معاملهٔ خودکار خاموش است"
#define TXT_STATE_DATA   "در انتظار داده"
#define TXT_UP           "صعودی"
#define TXT_DOWN         "نزولی"
#define TXT_OFF          "خاموش"
#define TXT_BTN_PAUSE    "توقف ورود"
#define TXT_BTN_RESUME   "ادامه"
#define TXT_BTN_RESTART  "شروع دوباره"
#define TXT_BTN_CLOSE    "بستن معامله"
#define TXT_BUY          "خرید"
#define TXT_SELL         "فروش"
#define TXT_MSG_CLOSED   "معامله بسته شد:"
#define TXT_MSG_DAY      "سقف ضرر روزانه پر شد؛ تا فردا معامله نمی‌شود"
#define TXT_MSG_TOTAL    "سقف ضرر کل پر شد؛ ربات ایستاد"
#define TXT_BTN_SURE     "دوباره بزنید"
#define TXT_MSG_REFUSED  "بروکر بستن معامله را نپذیرفت:"
