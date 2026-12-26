//+------------------------------------------------------------------+
//| GoldChannel / Main.mqh                                           |
//| Channel breakout with a daily trend filter.                      |
//| Decisions are made once per bar, on finished bars only.          |
//| The stop is always on the broker's server, so an open position   |
//| stays protected when the terminal is closed.                     |
//+------------------------------------------------------------------+
#include <Trade\Trade.mqh>
#include "Core.mqh"
#include "Panel.mqh"

CTrade   trade;
MqlTick  g_tick;
Levels   g_levels;
string   g_key;                 // prefix of the terminal variables that survive a restart
datetime g_bar=0;               // bar already processed
datetime g_until=0;             // the signal is valid until this moment
int      g_signal=0;
double   g_trend=0;
bool     g_ready=false;         // levels are known
int      g_day=0;               // server day, days since 1970
double   g_dayEquity=0;         // equity at the start of the day
double   g_base=0;              // balance the total loss limit is measured from
long     g_counted=0;           // deposits and withdrawals up to this moment (ms) are already in both limits
bool     g_dayBlocked=false,g_stopped=false,g_paused=false;
bool     g_early=false;         // pause was pressed before the account was there; kept until it can be saved
ulong    g_position=0;          // identifier of the open position, 0 when flat
ulong    g_closed=0;            // position that has just gone and is not reported yet
ulong    g_known=0;             // position whose first stop is in g_first
double   g_first=0;
bool     g_even=false;          // that position has earned its break-even stop
string   g_lastNote="";
datetime g_nextTry=0;           // no new request to the broker before this moment
int      g_refused=0;           // refusals of the current signal
bool     g_trail=false;         // the stop still has to be moved for this bar
int      g_trailRefused=0;
ulong    g_ask=0;               // the close button waits for its second click until this moment (ms)

#define RETRY_SECONDS 15        // pause between two requests after a refusal
#define RETRY_LIMIT   5         // refusals after which a signal is given up

//+------------------------------------------------------------------+
//| Messages                                                         |
//+------------------------------------------------------------------+
void Note(const string text)                       // the same line is not repeated on every tick
  {
   if(text==g_lastNote)
      return;
   g_lastNote=text;
   Print(text);
  }
void Tell(const string text)                       // things the owner of the account wants to know at once
  {
   if(MQLInfoInteger(MQL_TESTER))
      return;
   if(InpAlert)
      Alert(_Symbol," ",text);
   if(InpPush && !SendNotification(_Symbol+" "+text))
      Print("push message not sent, error ",GetLastError());
  }

//+------------------------------------------------------------------+
//| State that must survive a restart                                |
//+------------------------------------------------------------------+
void Save(const string name,const double value)
  {
   if(GlobalVariableSet(g_key+name,value)==0)
      Print("state ",name," could not be saved, error ",GetLastError());
   GlobalVariablesFlush();                                        // on disk at once, a power cut must not reopen a limit
  }
double Load(const string name,const double otherwise)
  {
   double v;
   return(GlobalVariableGet(g_key+name,v) ? v : otherwise);
  }

//--- For a moment after the terminal starts the account can still be empty: no money and no number. A loss limit judged then
//--- would close the position and stop the robot, and a name built then would not find what was saved. Until the account is
//--- there, nothing is done. Balance and equity are both zero only then: a real loss leaves the balance until the position is closed.
bool AccountReady()
  {
   if(AccountInfoDouble(ACCOUNT_BALANCE)==0 && AccountInfoDouble(ACCOUNT_EQUITY)==0)
      return(false);
   if(g_key!="")
      return(true);
   g_key=StringFormat("GC_%I64d_%s_%I64d_",AccountInfoInteger(ACCOUNT_LOGIN),_Symbol,InpMagic);
   g_day=(int)Load("day",0);
   g_dayEquity=Load("dayEquity",0);
   g_dayBlocked=Load("dayBlocked",0)>0;
   g_stopped=Load("stopped",0)>0;
   g_paused=g_early || Load("paused",0)>0;
   if(g_early)
      Save("paused",1);
   g_early=false;
   g_base=Load("base",0);
   g_counted=(long)Load("counted",0);
   return(true);
  }

//+------------------------------------------------------------------+
//| Start and stop                                                   |
//+------------------------------------------------------------------+
int OnInit()
  {
   string wrong="";
   if(InpChannel<2 || InpExitChannel<2 || InpAtrPeriod<2)         wrong="channel, exit channel and ATR period must be 2 or more";
   else if(InpExitChannel>InpChannel)                             wrong="exit channel must not be longer than the entry channel";
   else if(InpTrendDays<0 || InpTrendDays==1)                     wrong="trend days: 0 for off, otherwise 2 or more";
   else if(InpStopAtr<=0)                                         wrong="stop distance must be above zero";
   else if(InpFixedLot<0 || (InpFixedLot==0 && (InpRisk<=0 || InpRisk>10))) wrong="risk per trade must be between 0 and 10 percent";
   else if(InpHourFrom<0 || InpHourFrom>23 || InpHourTo<0 || InpHourTo>24)  wrong="hours must be between 0 and 24";
   else if(InpFridayHour<0 || InpFridayHour>23)                   wrong="Friday hour must be between 0 and 23";
   else if(InpDayLoss<0 || InpTotalLoss<0 || InpBreakEven<0 || InpTakeProfit<0 || InpMaxSpread<0 || InpSlippage<0) wrong="limits must not be negative";
   else if(InpEntryWindow<1)                                      wrong="entry window must be 1 minute or more";
   else if(InpMaxLot<=0)                                          wrong="largest volume must be above zero";
   if(wrong!="")
     {
      Print("wrong setting: ",wrong);
      return(INIT_PARAMETERS_INCORRECT);
     }

   trade.SetExpertMagicNumber(InpMagic);
   trade.SetDeviationInPoints(InpSlippage);
   trade.SetTypeFillingBySymbol(_Symbol);
   trade.LogLevel(LOG_LEVEL_ERRORS);

   g_key="";
   g_day=0; g_dayEquity=0; g_base=0; g_counted=0;                 // nothing of another account stays in memory
   g_dayBlocked=false; g_stopped=false; g_paused=g_early;
   AccountReady();
   g_signal=0;                                                    // nothing is carried over when the settings are changed
   g_nextTry=0;
   g_trail=false;
   g_known=0;
   g_closed=0;
   g_lastNote="";
   g_position=FindPosition();
   g_bar=iTime(_Symbol,InpTF,0);                                  // the bar that is already running is not traded
   g_ready=ReadMarket();

   if(ShowPanel())
     {
      PanelCreate();
      EventSetTimer(1);
      Refresh();
     }
   PrintFormat("%s started on %s %s, server time %s",MQLInfoString(MQL_PROGRAM_NAME),_Symbol,EnumToString(InpTF),TimeToString(TimeCurrent()));
   return(INIT_SUCCEEDED);
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   PanelRemove();
  }

bool ShowPanel() { return(InpPanel && (!MQLInfoInteger(MQL_TESTER) || MQLInfoInteger(MQL_VISUAL_MODE))); }

//+------------------------------------------------------------------+
//| Position of this robot on this symbol                            |
//+------------------------------------------------------------------+
ulong FindPosition()                                              // selects it and returns its identifier
  {
   for(int i=PositionsTotal()-1; i>=0; i--)
      if(PositionGetTicket(i)>0 && PositionGetString(POSITION_SYMBOL)==_Symbol && PositionGetInteger(POSITION_MAGIC)==InpMagic)
         return((ulong)PositionGetInteger(POSITION_IDENTIFIER));
   return(0);
  }

bool SymbolTaken()                                                // netting accounts keep one position per symbol, whoever opened it
  {
   if((ENUM_ACCOUNT_MARGIN_MODE)AccountInfoInteger(ACCOUNT_MARGIN_MODE)==ACCOUNT_MARGIN_MODE_RETAIL_HEDGING)
      return(false);
   return(PositionSelect(_Symbol));
  }

double FirstStop(const ulong id)                                  // stop the position was opened with; still in the order history after trailing
  {
   if(!HistorySelectByPosition(id))
      return(0);
   for(int i=0; i<HistoryOrdersTotal(); i++)
     {
      const ulong t=HistoryOrderGetTicket(i);
      if(HistoryOrderGetDouble(t,ORDER_SL)>0)
         return(HistoryOrderGetDouble(t,ORDER_SL));
     }
   return(0);
  }

void ReportClosed()                                               // the position is gone: say how it ended
  {
   double money=0,price=0;
   string how="";
   if(HistorySelectByPosition(g_closed))
      for(int i=0; i<HistoryDealsTotal(); i++)
        {
         const ulong t=HistoryDealGetTicket(i);
         money+=HistoryDealGetDouble(t,DEAL_PROFIT)+HistoryDealGetDouble(t,DEAL_SWAP)+HistoryDealGetDouble(t,DEAL_COMMISSION)+HistoryDealGetDouble(t,DEAL_FEE);
         if(HistoryDealGetInteger(t,DEAL_ENTRY)!=DEAL_ENTRY_IN)
           {
            price=HistoryDealGetDouble(t,DEAL_PRICE);
            const long why=HistoryDealGetInteger(t,DEAL_REASON);
            how=(why==DEAL_REASON_SL) ? "stop" : (why==DEAL_REASON_TP) ? "target" : (why==DEAL_REASON_SO) ? "margin stop-out" : "closed";
           }
        }
   if(how=="")
      return;                                                     // the closing deal is not in the history yet: asked again on the next tick
   PrintFormat("position closed (%s) at %s, result %.2f",how,DoubleToString(price,_Digits),money);
   Tell(StringFormat("%s %.2f",TXT_MSG_CLOSED,money));
   g_closed=0;
  }

bool Refused(const string what)                                   // after a refusal the broker is left alone for a while
  {
   PrintFormat("%s refused (%u, %s)",what,trade.ResultRetcode(),trade.ResultRetcodeDescription());
   g_nextTry=TimeCurrent()+RETRY_SECONDS;
   return(false);
  }

bool ClosePosition(const string why)                              // true when the broker accepted it
  {
   if(TimeCurrent()<g_nextTry || FindPosition()==0)
      return(false);
   Note("closing the position: "+why);
   return(trade.PositionClose((ulong)PositionGetInteger(POSITION_TICKET)) || Refused("closing"));
  }

//+------------------------------------------------------------------+
//| Market data                                                      |
//+------------------------------------------------------------------+
bool Synchronized(const ENUM_TIMEFRAMES tf)                       // after an outage there can be enough bars while the latest ones are still missing
  {
   return(SeriesInfoInteger(_Symbol,tf,SERIES_SYNCHRONIZED)!=0);
  }
bool ReadMarket()
  {
   MqlRates bars[];
   double closes[];
   const int need=MathMax(MathMax(InpChannel+1,InpExitChannel),InpAtrPeriod+1);
   const bool enough=CopyRates(_Symbol,InpTF,1,need,bars)>=need && (InpTrendDays==0 || CopyClose(_Symbol,PERIOD_D1,1,InpTrendDays,closes)>=InpTrendDays);
   if(!enough || !Synchronized(InpTF) || (InpTrendDays>0 && !Synchronized(PERIOD_D1)) || !ReadLevels(bars,InpChannel,InpExitChannel,InpAtrPeriod,g_levels))
      return(false);
   g_trend=0;
   for(int i=0; i<InpTrendDays; i++)
      g_trend+=closes[i];
   if(InpTrendDays>0)
      g_trend/=InpTrendDays;
   return(true);
  }

double Distance() { return(NormalizeDouble(InpStopAtr*g_levels.atr,_Digits)); }
double Spread()   { return(NormalizeDouble(g_tick.ask-g_tick.bid,_Digits)); }
double MinGap()   { return(MathMax(SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL),SymbolInfoInteger(_Symbol,SYMBOL_TRADE_FREEZE_LEVEL))*_Point); }

double NextLots(const int side,const double price,const double stop)
  {
   const double step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP),minLot=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MIN);
   const double maxLot=MathMin(InpMaxLot,SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_MAX));
   if(InpFixedLot>0)
      return(LotsFor(InpFixedLot,1,step,minLot,maxLot));
   double loss=0;                                                 // money one lot loses at the stop, in account currency
   if(!OrderCalcProfit(side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,_Symbol,1.0,price,stop,loss))
      return(0);
   return(LotsFor(AccountInfoDouble(ACCOUNT_EQUITY)*InpRisk/100.0,MathAbs(loss),step,minLot,maxLot));
  }

string LotText(const double lots)                                 // some brokers count in thousandths of a lot
  {
   const double step=SymbolInfoDouble(_Symbol,SYMBOL_VOLUME_STEP);
   return(DoubleToString(lots,step>0 && step<0.00999 ? (int)MathCeil(-MathLog10(step)-1e-9) : 2));
  }

//+------------------------------------------------------------------+
//| Every tick                                                       |
//+------------------------------------------------------------------+
void OnTick()
  {
   if(!SymbolInfoTick(_Symbol,g_tick))
      return;
   if(!AccountReady())
     {
      Note("waiting for the account");
      return;
     }
   MqlDateTime now;
   TimeToStruct(TimeCurrent(),now);

   NewDay();
   const ulong id=FindPosition();
   if(id==0 && g_position!=0)
      g_closed=g_position;
   g_position=id;
   if(g_closed!=0)
      ReportClosed();

   Protect(now);

   const datetime bar=iTime(_Symbol,InpTF,0);
   if(g_bar==0)                                                   // the price history was not there yet when the robot started
     {
      if(bar>0 && ReadMarket())
        {
         g_bar=bar;                                               // the bar that is already running is not traded
         g_ready=true;
        }
      else
         Note("waiting for price history");
     }
   else if(bar>0 && bar!=g_bar)
     {
      if(ReadMarket())
        {
         g_bar=bar;
         g_ready=true;
         g_trail=true;
         g_trailRefused=0;
         Trail();
         g_signal=SignalOf(g_levels,g_trend);
         if((InpSide==SIDE_BUY && g_signal<0) || (InpSide==SIDE_SELL && g_signal>0))
            g_signal=0;
         g_until=bar+InpEntryWindow*60;
         g_lastNote="";
         g_refused=0;
        }
      else
         Note("waiting for price history");
     }

   if(g_trail)
      Trail();                                                    // the broker refused it at the start of the bar
   if(InpBreakEven>0)
      BreakEven();
   if(g_signal!=0)
      Enter(now);
   static ulong drawn=0;                                          // the panel is redrawn at most five times a second
   if(ShowPanel() && GetTickCount64()-drawn>=200)
     {
      drawn=GetTickCount64();
      Refresh();
     }
  }

void NewDay()
  {
   if(g_base<=0)                                                  // first start
     {
      g_base=AccountInfoDouble(ACCOUNT_BALANCE);
      g_counted=g_tick.time_msc;
      Save("base",g_base);
      Save("counted",(double)g_counted);
     }
   const int day=(int)(TimeCurrent()/86400);
   if(day==g_day)
      return;
   CountMoney();
   g_day=day;
   g_dayEquity=AccountInfoDouble(ACCOUNT_EQUITY);
   if(g_dayBlocked)
      Print("new day, trading is allowed again");
   g_dayBlocked=false;
   Save("day",g_day);
   Save("dayEquity",g_dayEquity);
   Save("dayBlocked",0);
   Save("base",g_base);                                           // written again every day: MetaTrader deletes a variable nobody touches for four weeks
   Save("counted",(double)g_counted);
   Save("stopped",g_stopped);
   Save("paused",g_paused);
  }

//--- Money paid in or taken out is neither profit nor loss: both limits move with it. It is read from
//--- the account history, so an operation made while the terminal was closed is counted as well.
void CountMoney()
  {
   if(g_key=="" || g_base<=0 || !HistorySelect((datetime)(g_counted/1000),TimeCurrent()+86400))
      return;
   double money=0;
   long last=g_counted;
   for(int i=0; i<HistoryDealsTotal(); i++)
     {
      const ulong t=HistoryDealGetTicket(i);
      const long when=HistoryDealGetInteger(t,DEAL_TIME_MSC),type=HistoryDealGetInteger(t,DEAL_TYPE);
      if(when<=g_counted || (type!=DEAL_TYPE_BALANCE && type!=DEAL_TYPE_CREDIT && type!=DEAL_TYPE_BONUS))
         continue;
      money+=HistoryDealGetDouble(t,DEAL_PROFIT);
      last=MathMax(last,when);
     }
   if(last==g_counted)
      return;
   g_counted=last;
   g_base+=money;
   g_dayEquity+=money;
   Save("counted",(double)g_counted);
   Save("base",g_base);
   Save("dayEquity",g_dayEquity);
   PrintFormat("account money changed by %.2f, both loss limits moved with it",money);
  }
void OnTradeTransaction(const MqlTradeTransaction &t,const MqlTradeRequest &request,const MqlTradeResult &result)
  {
   if(t.type==TRADE_TRANSACTION_DEAL_ADD && t.deal_type!=DEAL_TYPE_BUY && t.deal_type!=DEAL_TYPE_SELL)
      CountMoney();
  }

bool WeekendClose(const MqlDateTime &now) { return(InpFridayClose && now.day_of_week==5 && now.hour>=InpFridayHour); }

void Protect(const MqlDateTime &now)
  {
   const double equity=AccountInfoDouble(ACCOUNT_EQUITY);
   if((!g_dayBlocked && LossReached(g_dayEquity,equity,InpDayLoss)) || (!g_stopped && LossReached(g_base,equity,InpTotalLoss)))
      CountMoney();                                               // a withdrawal looks like a loss until it is counted
   if(!g_dayBlocked && LossReached(g_dayEquity,equity,InpDayLoss))
     {
      g_dayBlocked=true;
      g_signal=0;
      Save("dayBlocked",1);
      PrintFormat("daily loss limit: equity %.2f, day started with %.2f, no trading until tomorrow",equity,g_dayEquity);
      Tell(TXT_MSG_DAY);
     }
   if(!g_stopped && LossReached(g_base,equity,InpTotalLoss))
     {
      g_stopped=true;
      g_signal=0;
      Save("stopped",1);
      PrintFormat("total loss limit: equity %.2f, measured from %.2f, trading stopped",equity,g_base);
      Tell(TXT_MSG_TOTAL);
     }
   if(g_position!=0)
     {
      if(g_dayBlocked)
         ClosePosition("daily loss limit");
      else if(g_stopped)
         ClosePosition("total loss limit");
      else if(WeekendClose(now))
         ClosePosition("weekend");
     }
  }

//+------------------------------------------------------------------+
//| Open position: exit channel once per bar, break-even on ticks    |
//+------------------------------------------------------------------+
void Trail()
  {
   if(TimeCurrent()<g_nextTry)
      return;
   g_trail=false;
   if(FindPosition()==0)
      return;
   const double stop=PositionGetDouble(POSITION_SL);
   const bool buy=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY;
   const double level=ToTick(buy ? g_levels.exitLow : g_levels.exitHigh+Spread(),SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE));   // a sell closes at the ask
   if(g_trailRefused>0 && (buy ? PassedLong(stop,level,g_tick.bid) : PassedShort(stop,level,g_tick.ask)))
     {
      g_trail=!ClosePosition("the price passed the new stop while the broker refused it");
      return;
     }
   const double next=buy ? TrailLong(stop,level,g_tick.bid,MinGap()) : TrailShort(stop,level,g_tick.ask,MinGap());
   if(next==stop && (buy ? level>stop : stop<=0 || level<stop))   // too close to the price to be placed now, or already passed
     {
      Note(StringFormat("the stop stays at %s: the price is too close to %s or beyond it",DoubleToString(stop,_Digits),DoubleToString(level,_Digits)));
      g_trail=g_trailRefused>0;                                   // after a refusal it is watched until it can be placed or is passed; otherwise the next bar decides
     }
   else if(!MoveStop(next,stop) && ++g_trailRefused<RETRY_LIMIT)
      g_trail=true;
  }

void BreakEven()
  {
   if(TimeCurrent()<g_nextTry || FindPosition()==0)
      return;
   const double open=PositionGetDouble(POSITION_PRICE_OPEN),stop=PositionGetDouble(POSITION_SL);
   const bool buy=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY;
   if((buy && stop>=open) || (!buy && stop>0 && stop<=open))
      return;                                                     // already there
   if(g_known!=g_position)                                        // the history is read once per position
     {
      g_known=g_position;
      g_first=FirstStop(g_position);
      g_even=false;
     }
   if(g_first<=0)
      return;
   const double r=MathAbs(open-g_first)*InpBreakEven;
   if(buy ? g_tick.bid>=open+r : g_tick.ask<=open-r)
      g_even=true;                                                // remembered, because the broker may refuse the first request
   if(!g_even)
      return;
   if(buy ? PassedLong(stop,open,g_tick.bid) : PassedShort(stop,open,g_tick.ask))
      ClosePosition("the price passed the break-even stop while the broker refused it");
   else
      MoveStop(buy ? TrailLong(stop,open,g_tick.bid,MinGap()) : TrailShort(stop,open,g_tick.ask,MinGap()),stop);
  }

bool MoveStop(const double next,const double stop)
  {
   if(MathAbs(next-stop)<_Point/2)
      return(true);
   if(trade.PositionModify((ulong)PositionGetInteger(POSITION_TICKET),next,PositionGetDouble(POSITION_TP)))
      return(true);
   return(Refused("stop "+DoubleToString(next,_Digits)));
  }

//+------------------------------------------------------------------+
//| Entry                                                            |
//+------------------------------------------------------------------+
void Skip(const string why)
  {
   PrintFormat("%s signal skipped: %s",g_signal>0 ? "buy" : "sell",why);
   g_signal=0;
  }

void Enter(const MqlDateTime &now)
  {
   if(g_position!=0)                    { g_signal=0; return; }   // one position at a time; no message, this is the normal case
   if(!TradingOn())                     { Skip("algo trading is switched off"); return; }
   if(TimeCurrent()>=g_until)           { Skip("it expired; "+(g_lastNote=="" ? "no price arrived in time" : g_lastNote)); return; }
   if(g_paused)                         { Skip("paused by hand"); return; }
   if(g_stopped)                        { Skip("total loss limit"); return; }
   if(g_dayBlocked)                     { Skip("daily loss limit"); return; }
   if(!InHours(now.hour,InpHourFrom,InpHourTo)) { Skip("outside trading hours"); return; }
   if(WeekendClose(now))                { Skip("weekend"); return; }
   if(SymbolTaken())                    { Skip("another position is open on this symbol"); return; }

   if(TimeCurrent()<g_nextTry)
      return;

   const double distance=Distance(),spread=Spread();
   if(InpMaxSpread>0 && spread>distance*InpMaxSpread/100.0)
     {
      Note(StringFormat("waiting: spread %s is above %.1f%% of the stop distance %s",DoubleToString(spread,_Digits),InpMaxSpread,DoubleToString(distance,_Digits)));
      return;                                                     // tried again on the next tick, until the signal expires
     }

   const double tick=SymbolInfoDouble(_Symbol,SYMBOL_TRADE_TICK_SIZE);
   const double price=g_signal>0 ? g_tick.ask : g_tick.bid;
   const double stop=ToTick(price-g_signal*distance,tick);
   const double target=InpTakeProfit>0 ? ToTick(price+g_signal*distance*InpTakeProfit,tick) : 0;
   if(distance<=MinGap())               { Skip("the broker does not accept a stop this close"); return; }
   const double lots=NextLots(g_signal,price,stop);
   if(lots<=0)                          { Skip("the risk allowed is smaller than the minimum volume"); return; }
   double margin=0;
   if(!OrderCalcMargin(g_signal>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,_Symbol,lots,price,margin) || margin>AccountInfoDouble(ACCOUNT_MARGIN_FREE))
     { Skip("not enough free margin"); return; }

   const bool sent=trade.PositionOpen(_Symbol,g_signal>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,lots,price,stop,target,"GoldChannel");
   const uint code=trade.ResultRetcode();
   if(sent && (code==TRADE_RETCODE_DONE || code==TRADE_RETCODE_DONE_PARTIAL || code==TRADE_RETCODE_PLACED))
     {
      const string filled=DoubleToString(trade.ResultPrice(),_Digits);
      PrintFormat("%s %s at %s, stop %s, distance %s, spread %s, channel %s - %s, daily average %s",
                  g_signal>0 ? "buy" : "sell",LotText(lots),filled,
                  DoubleToString(stop,_Digits),DoubleToString(distance,_Digits),DoubleToString(spread,_Digits),
                  DoubleToString(g_levels.lower,_Digits),DoubleToString(g_levels.upper,_Digits),DoubleToString(g_trend,_Digits));
      Tell(StringFormat("%s %s @ %s",g_signal>0 ? TXT_BUY : TXT_SELL,LotText(lots),filled));
      g_signal=0;
      g_position=FindPosition();
      return;
     }
   Refused("order");
   if(FindPosition()!=0)                                          // the answer was lost but the order was filled
     {
      Print("the answer was lost, but the position is open");
      g_signal=0;
      g_position=FindPosition();
      return;
     }
   g_lastNote="the broker refused the order";
   if(++g_refused>=RETRY_LIMIT)
      Skip("the broker refused it "+(string)g_refused+" times");
  }

//+------------------------------------------------------------------+
//| Panel                                                            |
//+------------------------------------------------------------------+
bool TradingOn()
  {
   return(TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) && MQLInfoInteger(MQL_TRADE_ALLOWED)
          && AccountInfoInteger(ACCOUNT_TRADE_ALLOWED) && AccountInfoInteger(ACCOUNT_TRADE_EXPERT));
  }

string StateText()
  {
   MqlDateTime now;
   TimeToStruct(TimeCurrent(),now);
   if(!TradingOn())                             return(TXT_STATE_OFF);
   if(g_stopped)                                return(TXT_STATE_TOTAL);
   if(g_dayBlocked)                             return(TXT_STATE_DAY);
   if(g_position!=0 && FindPosition()!=0)       return(PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? TXT_STATE_BUY : TXT_STATE_SELL);
   if(g_paused)                                 return(TXT_STATE_PAUSED);
   if(!g_ready || g_key=="")                    return(TXT_STATE_DATA);
   if(!InHours(now.hour,InpHourFrom,InpHourTo)) return(TXT_STATE_HOURS);
   return(TXT_STATE_WAIT);
  }

void Refresh()
  {
   const bool open=g_position!=0 && FindPosition()!=0,price=g_tick.ask>0;
   const double equity=AccountInfoDouble(ACCOUNT_EQUITY);
   PanelRow(0,TXT_ROW_STATE,StateText(),!TradingOn() ? CLR_WARN : g_stopped || g_dayBlocked ? CLR_BAD : g_paused ? CLR_WARN : CLR_VALUE);
   PanelRow(1,TXT_ROW_TREND,InpTrendDays==0 ? TXT_OFF : !g_ready ? "-" : g_levels.close>g_trend ? TXT_UP : TXT_DOWN,CLR_VALUE);
   PanelRow(2,TXT_ROW_BUY,InpSide==SIDE_SELL ? TXT_OFF : g_ready ? DoubleToString(BuyAbove(g_levels,g_trend),_Digits) : "-",CLR_GOOD);
   PanelRow(3,TXT_ROW_SELL,InpSide==SIDE_BUY ? TXT_OFF : g_ready ? DoubleToString(SellBelow(g_levels,g_trend),_Digits) : "-",CLR_BAD);
   PanelRow(4,TXT_ROW_SPREAD,price ? DoubleToString(Spread(),_Digits) : "-",InpMaxSpread>0 && g_ready && Spread()>Distance()*InpMaxSpread/100.0 ? CLR_WARN : CLR_VALUE);
   PanelRow(5,TXT_ROW_LOTS,open ? LotText(PositionGetDouble(POSITION_VOLUME)) : g_ready && price ? LotText(NextLots(1,g_tick.ask,g_tick.ask-Distance())) : "-",CLR_VALUE);
   PanelRow(6,TXT_ROW_OPEN,open ? StringFormat("%+.2f",PositionGetDouble(POSITION_PROFIT)+PositionGetDouble(POSITION_SWAP)) : "-",open && PositionGetDouble(POSITION_PROFIT)<0 ? CLR_BAD : CLR_GOOD);
   PanelRow(7,TXT_ROW_TODAY,g_dayEquity>0 ? StringFormat("%+.2f%%",(equity/g_dayEquity-1)*100) : "-",equity<g_dayEquity ? CLR_BAD : CLR_GOOD);
   const bool sure=open && GetTickCount64()<g_ask;
   PanelButtons(g_stopped ? TXT_BTN_RESTART : g_paused ? TXT_BTN_RESUME : TXT_BTN_PAUSE,sure ? TXT_BTN_SURE : TXT_BTN_CLOSE,g_paused || g_stopped,open,sure);
   if(g_ready)
      PanelLines(InpSide==SIDE_SELL ? 0 : BuyAbove(g_levels,g_trend),InpSide==SIDE_BUY ? 0 : SellBelow(g_levels,g_trend));
   ChartRedraw();
  }

void OnTimer()
  {
   if(!SymbolInfoTick(_Symbol,g_tick))
      ZeroMemory(g_tick);
   if(!g_ready)
      g_ready=ReadMarket();
   AccountReady();                                                // on a weekend no tick comes, and the panel must still show a pause or a limit
   Refresh();
  }

void Click(const string button)
  {
   ObjectSetInteger(0,button,OBJPROP_STATE,false);
   const bool account=AccountReady();
   if(button==PANEL_PAUSE)
     {
      if(g_stopped && !account)
         Print("start again: waiting for the account");
      else if(g_stopped)                                          // start again: the total limit is measured from today's balance
        {
         CountMoney();
         g_stopped=false;
         g_base=AccountInfoDouble(ACCOUNT_BALANCE);
         Save("stopped",0);
         Save("base",g_base);
         Print("restarted by hand, total loss limit is measured from ",DoubleToString(g_base,2));
        }
      else
        {
         g_paused=!g_paused;
         if(g_key!="")
            Save("paused",g_paused);
         else
            g_early=g_paused;
         Print(g_paused ? "paused by hand: no new entries, an open position keeps its stop" : "resumed by hand");
        }
     }
   if(button==PANEL_CLOSE)
     {
      if(!account)
         Print("close button: waiting for the account");
      else if(FindPosition()==0)
         Print("close button: there is no open position");
      else if(GetTickCount64()>=g_ask)
         g_ask=GetTickCount64()+5000;                             // no message box: the loss limits must keep working while the question is open
      else
        {
         g_ask=0;
         g_nextTry=0;                                             // a person is waiting for the answer
         g_lastNote="";
         if(!ClosePosition("by hand") && !MQLInfoInteger(MQL_TESTER))
            Alert(_Symbol," ",TXT_MSG_REFUSED," ",trade.ResultRetcodeDescription());
        }
     }
   Refresh();
  }

void OnChartEvent(const int id,const long &lparam,const double &dparam,const string &sparam)
  {
   if(id==CHARTEVENT_OBJECT_CLICK && (sparam==PANEL_PAUSE || sparam==PANEL_CLOSE))
      Click(sparam);
  }
//+------------------------------------------------------------------+
