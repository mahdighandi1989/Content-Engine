//+------------------------------------------------------------------+
//| GoldChannel / Lang_ar.mqh - settings window and texts in Arabic|
//+------------------------------------------------------------------+
enum ENUM_SIDE
  {
   SIDE_BOTH, // شراء وبيع
   SIDE_BUY, // شراء فقط
   SIDE_SELL  // بيع فقط
  };

input group "الإشارة"
input ENUM_TIMEFRAMES InpTF          = PERIOD_H1 ; // الإطار الزمني للإشارة
input int             InpChannel     = 60        ; // طول قناة الدخول (شموع)
input int             InpTrendDays   = 50        ; // المتوسط اليومي لاتجاه السوق (أيام، 0 = إيقاف)
input ENUM_SIDE       InpSide        = SIDE_BOTH ; // الاتجاه المسموح
input group "الخروج"
input int             InpAtrPeriod   = 14        ; // فترة ATR
input double          InpStopAtr     = 3.0       ; // مسافة وقف الخسارة (مضاعف ATR)
input int             InpExitChannel = 20        ; // طول قناة الخروج (شموع)
input double          InpBreakEven   = 0.0       ; // نقل الوقف إلى سعر الدخول بعد ربح كم ضعفًا من المخاطرة (0 = إيقاف)
input double          InpTakeProfit  = 0.0       ; // جني الربح، كم ضعفًا من المخاطرة (0 = بدون)
input group "حجم الصفقة"
input double          InpRisk        = 1.0       ; // المخاطرة في كل صفقة (% من Equity)
input double          InpFixedLot    = 0.0       ; // حجم ثابت (0 = يُحسب من المخاطرة)
input double          InpMaxLot      = 10.0      ; // أكبر حجم
input group "الوقت والسبريد"
input int             InpHourFrom    = 8         ; // بداية ساعات الدخول (توقيت الخادم)
input int             InpHourTo      = 21        ; // نهاية ساعات الدخول (توقيت الخادم)
input double          InpMaxSpread   = 10.0      ; // أقصى سبريد (% من مسافة الوقف، 0 = إيقاف)
input int             InpEntryWindow = 10        ; // مدة صلاحية الإشارة (دقائق)
input bool            InpFridayClose = false     ; // إغلاق الصفقة قبل عطلة نهاية الأسبوع
input int             InpFridayHour  = 22        ; // ساعة الإغلاق يوم الجمعة (توقيت الخادم)
input group "حدود الخسارة"
input double          InpDayLoss     = 3.0       ; // حد الخسارة اليومي (%، 0 = إيقاف)
input double          InpTotalLoss   = 0.0       ; // حد الخسارة الكلي (%، 0 = إيقاف)
input group "العرض والتنبيهات"
input bool            InpPanel       = true      ; // لوحة على الرسم البياني
input bool            InpAlert       = false     ; // تنبيه على الشاشة
input bool            InpPush        = false     ; // إشعار إلى الهاتف
input group "إعدادات تقنية"
input int             InpSlippage    = 50        ; // أقصى انزلاق سعري (نقاط)
input long            InpMagic       = 20261226  ; // الرقم التعريفي للروبوت

#define TXT_RTL true
#define TXT_SAMPLE       "نموذج"
#define TXT_ROW_STATE    "الحالة"
#define TXT_ROW_TREND    "الاتجاه اليومي"
#define TXT_ROW_BUY      "شراء فوق"
#define TXT_ROW_SELL     "بيع تحت"
#define TXT_ROW_SPREAD   "السبريد"
#define TXT_ROW_LOTS     "الحجم"
#define TXT_ROW_OPEN     "ربح أو خسارة الصفقة"
#define TXT_ROW_TODAY    "اليوم"
#define TXT_STATE_WAIT   "بانتظار كسر القناة"
#define TXT_STATE_BUY    "صفقة شراء مفتوحة"
#define TXT_STATE_SELL   "صفقة بيع مفتوحة"
#define TXT_STATE_HOURS  "خارج ساعات الدخول"
#define TXT_STATE_DAY    "متوقف حتى الغد: خسارة يومية"
#define TXT_STATE_TOTAL  "متوقف: الخسارة الكلية"
#define TXT_STATE_PAUSED "إيقاف يدوي"
#define TXT_STATE_OFF    "التداول الآلي متوقف"
#define TXT_STATE_DATA   "بانتظار البيانات"
#define TXT_UP           "صاعد"
#define TXT_DOWN         "هابط"
#define TXT_OFF          "متوقف"
#define TXT_BTN_PAUSE    "إيقاف الدخول"
#define TXT_BTN_RESUME   "متابعة"
#define TXT_BTN_RESTART  "بدء من جديد"
#define TXT_BTN_CLOSE    "إغلاق الصفقة"
#define TXT_BUY          "شراء"
#define TXT_SELL         "بيع"
#define TXT_MSG_CLOSED   "أُغلقت الصفقة:"
#define TXT_MSG_DAY      "بلغت الخسارة اليومية حدها؛ لا تداول حتى الغد"
#define TXT_MSG_TOTAL    "بلغت الخسارة الكلية حدها؛ توقف الروبوت"
#define TXT_BTN_SURE     "اضغط مرة أخرى"
#define TXT_MSG_REFUSED  "رفض الوسيط إغلاق الصفقة:"
