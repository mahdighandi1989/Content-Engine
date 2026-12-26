//+------------------------------------------------------------------+
//| MakeSymbol.mq5 - builds the test symbol of the back-test         |
//| Put the files written by data.py into MQL5\Files\gold, copy this |
//| script to MQL5\Scripts and drag it on any chart. Nothing is      |
//| traded. The result is printed in the Experts tab.                |
//+------------------------------------------------------------------+
#property copyright "Portfolio sample"
#property version   "1.00"
#property script_show_inputs

input string InpSymbol="XAUUSD.hd";                        // Name of the symbol
input string InpFiles="2015,2016,2017,2018,2019,2020";     // Files to load, in order
input bool   InpReset=true;                                // Delete the symbol first
input double InpSwap=1.0;                                  // Swap times this (2 for the double-cost symbol)
input string InpTicks="";                                  // A month of real ticks to put over the minutes (file name)

struct Minute { int time,open,high,low,close,spread; };    // prices and spread in cents
struct Moment { long time; int bid,ask; };

int g_failed=0;
void Need(const bool ok,const string what)
  {
   if(ok)
      return;
   g_failed++;
   Print("failed: ",what,", error ",GetLastError());
   ResetLastError();
  }
void Whole(const ENUM_SYMBOL_INFO_INTEGER what,const long value)   { Need(CustomSymbolSetInteger(InpSymbol,what,value),EnumToString(what)); }
void Real(const ENUM_SYMBOL_INFO_DOUBLE what,const double value)   { Need(CustomSymbolSetDouble(InpSymbol,what,value),EnumToString(what)); }
void Text(const ENUM_SYMBOL_INFO_STRING what,const string value)   { Need(CustomSymbolSetString(InpSymbol,what,value),EnumToString(what)); }

void Properties()                                          // a gold contract as most brokers offer it
  {
   Text(SYMBOL_DESCRIPTION,"Gold vs US Dollar, HistData.com M1, New York + 7 h");
   Text(SYMBOL_CURRENCY_BASE,"USD");
   Text(SYMBOL_CURRENCY_PROFIT,"USD");
   Text(SYMBOL_CURRENCY_MARGIN,"USD");
   Whole(SYMBOL_DIGITS,2);
   Real(SYMBOL_POINT,0.01);
   Real(SYMBOL_TRADE_CONTRACT_SIZE,100);                   // one lot is 100 ounces
   Real(SYMBOL_TRADE_TICK_SIZE,0.01);
   Real(SYMBOL_TRADE_TICK_VALUE,1);
   Real(SYMBOL_MARGIN_HEDGED,100);
   Whole(SYMBOL_TRADE_CALC_MODE,SYMBOL_CALC_MODE_CFDLEVERAGE);
   Whole(SYMBOL_TRADE_MODE,SYMBOL_TRADE_MODE_FULL);
   Whole(SYMBOL_TRADE_EXEMODE,SYMBOL_TRADE_EXECUTION_MARKET);
   Whole(SYMBOL_FILLING_MODE,SYMBOL_FILLING_FOK|SYMBOL_FILLING_IOC);
   Whole(SYMBOL_SPREAD_FLOAT,true);
   Whole(SYMBOL_TRADE_STOPS_LEVEL,5);                      // a stop may not be closer to the price than 5 cents
   Real(SYMBOL_VOLUME_STEP,0.01);                          // MetaTrader accepts the minimum only after step and maximum
   Real(SYMBOL_VOLUME_MAX,100);
   Real(SYMBOL_VOLUME_MIN,0.01);
   Whole(SYMBOL_SWAP_MODE,SYMBOL_SWAP_MODE_INTEREST_CURRENT);
   Real(SYMBOL_SWAP_LONG,-6.5*InpSwap);                    // per cent a year
   Real(SYMBOL_SWAP_SHORT,-2.5*InpSwap);
   Whole(SYMBOL_SWAP_ROLLOVER3DAYS,WEDNESDAY);
   for(int d=1; d<=5; d++)
     {
      Need(CustomSymbolSetSessionQuote(InpSymbol,(ENUM_DAY_OF_WEEK)d,0,D'1970.01.01 01:00',D'1970.01.01 23:59:59'),"quote session");
      Need(CustomSymbolSetSessionTrade(InpSymbol,(ENUM_DAY_OF_WEEK)d,0,D'1970.01.01 01:01',D'1970.01.01 23:59'),"trade session");
     }
  }

void Minutes(const string name)
  {
   Minute r[];
   MqlRates q[];
   const int f=FileOpen("gold\\"+name+".bin",FILE_READ|FILE_BIN);
   Need(f!=INVALID_HANDLE,name+".bin");
   if(f==INVALID_HANDLE)
      return;
   const int n=(int)FileReadArray(f,r);
   FileClose(f);
   ArrayResize(q,n);
   for(int i=0; i<n; i++)
     {
      ZeroMemory(q[i]);
      q[i].time=(datetime)r[i].time;
      q[i].open=r[i].open/100.0;
      q[i].high=r[i].high/100.0;
      q[i].low=r[i].low/100.0;
      q[i].close=r[i].close/100.0;
      q[i].spread=r[i].spread;
      q[i].tick_volume=60;
     }
   const int written=CustomRatesUpdate(InpSymbol,q);
   Need(written==n,"writing "+name);
   Print(name,": ",written," of ",n," minutes written");
  }

void Ticks(const string name)
  {
   Moment r[];
   MqlTick q[];
   const int f=FileOpen("gold\\"+name+".bin",FILE_READ|FILE_BIN);
   Need(f!=INVALID_HANDLE,name+".bin");
   if(f==INVALID_HANDLE)
      return;
   const int n=(int)FileReadArray(f,r);
   FileClose(f);
   ArrayResize(q,n);
   for(int i=0; i<n; i++)
     {
      ZeroMemory(q[i]);
      q[i].time_msc=r[i].time;
      q[i].time=(datetime)(r[i].time/1000);
      q[i].bid=r[i].bid/100.0;
      q[i].ask=r[i].ask/100.0;
      q[i].flags=TICK_FLAG_BID|TICK_FLAG_ASK;
     }
   const int written=CustomTicksReplace(InpSymbol,r[0].time,r[n-1].time,q);
   Need(written==n,"writing "+name);
   Print(name,": ",written," of ",n," ticks written");
  }

void OnStart()
  {
   if(InpReset)
     {
      SymbolSelect(InpSymbol,false);
      CustomSymbolDelete(InpSymbol);
      ResetLastError();
      Need(CustomSymbolCreate(InpSymbol,"Gold"),"creating "+InpSymbol);
      Properties();
     }
   string names[];
   const int n=StringSplit(InpFiles,',',names);
   for(int i=0; i<n; i++)
      Minutes(names[i]);
   if(InpTicks!="")
      Ticks(InpTicks);
   Need(SymbolSelect(InpSymbol,true),"selecting "+InpSymbol);
   MqlRates bars[];
   const int k=CopyRates(InpSymbol,PERIOD_H1,D'2000.01.01',D'2035.01.01',bars);
   Print(InpSymbol,": ",k," hours",k>0 ? " from "+TimeToString(bars[0].time)+" to "+TimeToString(bars[k-1].time) : "",", ",g_failed," failures. MakeSymbol done");
  }
//+------------------------------------------------------------------+
