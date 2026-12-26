//+------------------------------------------------------------------+
//| GoldChannel / Lang_en.mqh - settings window and texts in English|
//+------------------------------------------------------------------+
enum ENUM_SIDE
  {
   SIDE_BOTH, // Buy and sell
   SIDE_BUY, // Buy only
   SIDE_SELL  // Sell only
  };

input group "Signal"
input ENUM_TIMEFRAMES InpTF          = PERIOD_H1 ; // Signal timeframe
input int             InpChannel     = 60        ; // Entry channel length (bars)
input int             InpTrendDays   = 50        ; // Daily average for the trend (days, 0 = off)
input ENUM_SIDE       InpSide        = SIDE_BOTH ; // Allowed direction
input group "Exit"
input int             InpAtrPeriod   = 14        ; // ATR period
input double          InpStopAtr     = 3.0       ; // Stop distance (times ATR)
input int             InpExitChannel = 20        ; // Exit channel length (bars)
input double          InpBreakEven   = 0.0       ; // Break-even after a gain of how many times the risk (0 = off)
input double          InpTakeProfit  = 0.0       ; // Take profit, times the risk (0 = none)
input group "Position size"
input double          InpRisk        = 1.0       ; // Risk per trade (% of equity)
input double          InpFixedLot    = 0.0       ; // Fixed volume (0 = from the risk)
input double          InpMaxLot      = 10.0      ; // Largest volume
input group "Time and spread"
input int             InpHourFrom    = 8         ; // Entries from hour (server time)
input int             InpHourTo      = 21        ; // Entries until hour (server time)
input double          InpMaxSpread   = 10.0      ; // Largest spread (% of the stop distance, 0 = off)
input int             InpEntryWindow = 10        ; // Signal lifetime (minutes)
input bool            InpFridayClose = false     ; // Close before the weekend
input int             InpFridayHour  = 22        ; // Closing hour on Friday (server time)
input group "Loss limits"
input double          InpDayLoss     = 3.0       ; // Daily loss limit (%, 0 = off)
input double          InpTotalLoss   = 0.0       ; // Total loss limit (%, 0 = off)
input group "Panel and messages"
input bool            InpPanel       = true      ; // Panel on the chart
input bool            InpAlert       = false     ; // Pop-up message
input bool            InpPush        = false     ; // Push message to the phone
input group "Technical"
input int             InpSlippage    = 50        ; // Largest price slippage (points)
input long            InpMagic       = 20261226  ; // Magic number

#define TXT_RTL false
#define TXT_SAMPLE       "sample"
#define TXT_ROW_STATE    "State"
#define TXT_ROW_TREND    "Daily trend"
#define TXT_ROW_BUY      "Buy above"
#define TXT_ROW_SELL     "Sell below"
#define TXT_ROW_SPREAD   "Spread"
#define TXT_ROW_LOTS     "Volume"
#define TXT_ROW_OPEN     "Open profit"
#define TXT_ROW_TODAY    "Today"
#define TXT_STATE_WAIT   "waiting for a breakout"
#define TXT_STATE_BUY    "buy position open"
#define TXT_STATE_SELL   "sell position open"
#define TXT_STATE_HOURS  "outside entry hours"
#define TXT_STATE_DAY    "stopped until tomorrow: daily loss"
#define TXT_STATE_TOTAL  "stopped: total loss"
#define TXT_STATE_PAUSED "paused by hand"
#define TXT_STATE_OFF    "algo trading is off"
#define TXT_STATE_DATA   "waiting for data"
#define TXT_UP           "up"
#define TXT_DOWN         "down"
#define TXT_OFF          "off"
#define TXT_BTN_PAUSE    "Pause entries"
#define TXT_BTN_RESUME   "Resume"
#define TXT_BTN_RESTART  "Start again"
#define TXT_BTN_CLOSE    "Close position"
#define TXT_BUY          "buy"
#define TXT_SELL         "sell"
#define TXT_MSG_CLOSED   "position closed:"
#define TXT_MSG_DAY      "daily loss limit reached, no trading until tomorrow"
#define TXT_MSG_TOTAL    "total loss limit reached, the robot has stopped"
#define TXT_BTN_SURE     "Press again"
#define TXT_MSG_REFUSED  "the broker did not close the position:"
