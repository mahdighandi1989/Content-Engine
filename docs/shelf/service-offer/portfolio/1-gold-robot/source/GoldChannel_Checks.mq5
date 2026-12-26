//+------------------------------------------------------------------+
//| GoldChannel_Checks.mq5 - the same robot with a disturbance added |
//| For the Strategy Tester only. It includes the real Main.mqh and  |
//| does to it what happens on a live account: the terminal is       |
//| restarted, money is taken out, somebody else opens a position,   |
//| the broker refuses orders or its answer is lost, the buttons of  |
//| the panel are pressed.                                           |
//+------------------------------------------------------------------+
#property copyright "Portfolio sample"
#property version   "1.00"

#include "GoldChannel\Lang_en.mqh"
#include <Trade\Trade.mqh>

enum ENUM_CHECK { CHECK_RESTART,CHECK_MONEY,CHECK_FOREIGN,CHECK_NETTING,CHECK_REFUSE,CHECK_LOST,CHECK_BUTTONS };
input group "Check"
input ENUM_CHECK InpCheck=CHECK_RESTART;
input long       InpFrom=0;      // money, foreign and button checks: when it starts
input long       InpUntil=0;     // money, foreign and button checks: when it ends

int g_asked=0;

//--- a broker that refuses: entries 0,1,2..6 times in turn, changes of a stop 0,1,2,3 times in turn, every closing twice
class CBroker : public CTrade
  {
   int               m_entry,m_other,m_moves;
public:
                     CBroker(void) : m_entry(0),m_other(0),m_moves(0) {}
   virtual bool      OrderSend(const MqlTradeRequest &request,MqlTradeResult &result)
     {
      const bool entry=request.action==TRADE_ACTION_DEAL && request.position==0;
      bool no=false;
      if(InpCheck==CHECK_REFUSE)
        {
         if(entry)
            no=(m_entry<g_asked%7);
         else
            no=(m_other<(request.action==TRADE_ACTION_DEAL ? 2 : m_moves%4));
        }
      if(no)
        {
         if(entry)
            m_entry++;
         else
            m_other++;
         ZeroMemory(result);
         result.retcode=TRADE_RETCODE_REQUOTE;
         PrintFormat("CHECK refused on purpose: %s",entry ? "entry" : request.action==TRADE_ACTION_DEAL ? "closing" : "stop");
         return(false);
        }
      const bool sent=CTrade::OrderSend(request,result);
      if(entry)
        {
         m_entry=0;
         g_asked++;
         if(InpCheck==CHECK_LOST && sent)                         // filled, but the answer never arrives
           {
            result.retcode=TRADE_RETCODE_TIMEOUT;
            return(false);
           }
        }
      else
        {
         m_other=0;
         m_moves++;
        }
      return(sent);
     }
   void              NextSignal(void) { if(m_entry>0) { m_entry=0; g_asked++; } }
  };

//--- the tester has no netting account; the robot is told it is on one
long AccountAs(const ENUM_ACCOUNT_INFO_INTEGER what)
  {
   return(InpCheck==CHECK_NETTING && what==ACCOUNT_MARGIN_MODE ? ACCOUNT_MARGIN_MODE_RETAIL_NETTING : AccountInfoInteger(what));
  }

#define CTrade              CBroker
#define AccountInfoInteger  AccountAs
#define OnInit    RobotInit
#define OnDeinit  RobotDeinit
#define OnTick    RobotTick
#include "GoldChannel\Main.mqh"
#undef OnInit
#undef OnDeinit
#undef OnTick
#undef CTrade
#undef AccountInfoInteger

CTrade other;
int    g_hour=-1,g_restarts=0,g_step=0,g_bars=0,g_differs=0;

int OnInit()
  {
   if(!MQLInfoInteger(MQL_TESTER))
      return(INIT_FAILED);
   PrintFormat("CHECK account margin mode: %s, stops level %d points",EnumToString((ENUM_ACCOUNT_MARGIN_MODE)AccountInfoInteger(ACCOUNT_MARGIN_MODE)),SymbolInfoInteger(_Symbol,SYMBOL_TRADE_STOPS_LEVEL));
   other.SetExpertMagicNumber(1);
   return(RobotInit());
  }
void OnDeinit(const int reason)
  {
   PrintFormat("CHECK levels on the panel against the next decision: %d bars, %d differ",g_bars,g_differs);
   PrintFormat("CHECK finished, %d restarts",g_restarts);
   RobotDeinit(reason);
  }

void Restart()                                    // everything in memory is lost, only the terminal variables remain
  {
   RobotDeinit(REASON_CLOSE);
   g_bar=0; g_until=0; g_signal=0; g_trend=0; g_ready=false; g_day=0; g_dayEquity=0; g_base=0;
   g_dayBlocked=false; g_stopped=false; g_paused=false; g_position=0; g_known=0; g_first=0;
   g_even=false; g_lastNote=""; g_nextTry=0; g_refused=0; g_counted=0; g_trail=false; g_trailRefused=0;
   g_closed=0; g_ask=0;
   ZeroMemory(g_levels); ZeroMemory(g_tick);
   RobotInit();
   g_restarts++;
  }

void Buttons(const MqlDateTime &t)                // pause, resume, close by hand, start again after the total loss limit
  {
   if(g_step==0 && TimeCurrent()>=InpFrom)
     { g_step=1; Print("CHECK pause pressed"); Click(PANEL_PAUSE); }
   if(g_step==1 && TimeCurrent()>=InpUntil)
     { g_step=2; Print("CHECK resume pressed"); Click(PANEL_PAUSE); }
   if(g_step==2 && g_position!=0 && t.hour==20)
     { g_step=3; Print("CHECK close pressed twice"); Click(PANEL_CLOSE); Click(PANEL_CLOSE); }
   if(g_step==1 && g_hour<0 && g_position!=0 && t.hour==20)
     { g_hour=0; Print("CHECK close pressed once"); Click(PANEL_CLOSE); }       // one click alone must never close anything
   if(g_step==3 && g_stopped && t.day==1)
     { g_step=4; Print("CHECK start again pressed"); Click(PANEL_PAUSE); }
  }

void OnTick()
  {
   MqlDateTime t;
   TimeToStruct(TimeCurrent(),t);
   if(InpCheck==CHECK_RESTART && t.min>=30 && t.hour!=g_hour)       // every hour, away from the entry window
     {
      g_hour=t.hour;
      Restart();
     }
   if(InpCheck==CHECK_MONEY && g_step==0 && TimeCurrent()>=InpFrom)
     {
      g_step=1;
      Print("CHECK withdrawal of 2000: ",TesterWithdrawal(2000));
     }
   if(InpCheck==CHECK_MONEY && g_step==1 && TimeCurrent()>=InpUntil)
     {
      g_step=2;
      Print("CHECK deposit of 5000: ",TesterDeposit(5000));
     }
   if((InpCheck==CHECK_FOREIGN || InpCheck==CHECK_NETTING) && g_step==0 && TimeCurrent()>=InpFrom && t.hour==12)
     {
      g_step=1;
      other.Buy(0.03,_Symbol,0,0,0,"somebody else");
     }
   if((InpCheck==CHECK_FOREIGN || InpCheck==CHECK_NETTING) && g_step==1 && TimeCurrent()>=InpUntil && t.hour==12)
     {
      g_step=2;
      for(int i=PositionsTotal()-1; i>=0; i--)
         if(PositionGetTicket(i)>0 && PositionGetInteger(POSITION_MAGIC)==1)
           {
            PrintFormat("CHECK the other position: volume %.2f, stop %.2f",PositionGetDouble(POSITION_VOLUME),PositionGetDouble(POSITION_SL));
            other.PositionClose((ulong)PositionGetInteger(POSITION_TICKET));
           }
     }
   if(InpCheck==CHECK_BUTTONS)
      Buttons(t);
   const bool waiting=g_signal!=0,ready=g_ready;
   const datetime bar=g_bar;
   const double buy=BuyAbove(g_levels,g_trend),sell=SellBelow(g_levels,g_trend),trend=g_trend;
   RobotTick();
   if(ready && g_bar!=bar && g_trend==trend)                      // the panel promised these prices for the bar that has just finished
     {
      g_bars++;
      if(SignalOf(g_levels,g_trend)!=(g_levels.close>buy ? 1 : g_levels.close<sell ? -1 : 0))
         g_differs++;
     }
   if(waiting && g_signal==0)
      trade.NextSignal();                                         // the signal was given up
  }
