//+------------------------------------------------------------------+
//| GoldChannel_Tests.mq5 - unit tests of GoldChannel\Core.mqh       |
//| Copy next to the GoldChannel folder inside MQL5\Scripts and drag |
//| it on any chart. Nothing is traded. The result is printed in the |
//| Experts tab and saved as MQL5\Files\GoldChannel_Tests.txt        |
//+------------------------------------------------------------------+
#property copyright "Portfolio sample"
#property version   "1.00"

#include "GoldChannel\Core.mqh"

int g_ok=0,g_bad=0,g_file=INVALID_HANDLE;

void Line(const string text)
  {
   Print(text);
   if(g_file!=INVALID_HANDLE)
      FileWrite(g_file,text);
  }
void Check(const string name,const bool ok,const string got="")
  {
   if(ok)
      g_ok++;
   else
      g_bad++;
   Line((ok ? "ok    " : "WRONG ")+name+(ok || got=="" ? "" : "   got "+got));
  }
void Same(const string name,const double got,const double want) { Check(name,MathAbs(got-want)<1e-9,DoubleToString(got,8)); }

MqlRates Bar(const double open,const double high,const double low,const double close)
  {
   MqlRates b;
   ZeroMemory(b);
   b.open=open; b.high=high; b.low=low; b.close=close;
   return(b);
  }

void OnStart()
  {
   g_file=FileOpen("GoldChannel_Tests.txt",FILE_WRITE|FILE_TXT|FILE_ANSI);

//--- channel, exit channel, ATR ------------------------------------
   MqlRates b[6];
   b[0]=Bar(100,130,90,101);      // the oldest bar: outside a channel of 4
   b[1]=Bar(101,105,99,104);
   b[2]=Bar(104,108,103,107);
   b[3]=Bar(107,109,102,103);
   b[4]=Bar(103,106,100,105);
   b[5]=Bar(105,112,104,111);     // the last finished bar
   Levels v;
   Check("levels are read from six bars",ReadLevels(b,4,2,3,v));
   Same("close is the last finished bar",v.close,111);
   Same("channel top leaves out the last bar and older bars",v.upper,109);
   Same("channel bottom leaves out the last bar and older bars",v.lower,99);
   Same("channel of the running bar includes the last bar: top",v.nextUpper,112);
   Same("channel of the running bar includes the last bar: bottom",v.nextLower,100);
   Same("exit channel includes the last bar: low",v.exitLow,100);
   Same("exit channel includes the last bar: high",v.exitHigh,112);
   Same("ATR(3) is the mean of 7, 6 and 8",v.atr,7);
   b[4].close=95;                                  // a gap: the range starts from the previous close
   ReadLevels(b,4,2,3,v);
   Same("ATR counts the gap from the previous close",v.atr,(7.0+6.0+17.0)/3.0);
   b[4].close=105;
   Check("one bar short for the channel is refused",!ReadLevels(b,6,2,3,v));
   Check("one bar short for the ATR is refused",!ReadLevels(b,4,2,6,v));
   Check("exactly enough bars are accepted",ReadLevels(b,5,6,5,v));
   Same("channel of 5 now sees the oldest bar",v.upper,130);
   Check("a channel of zero is refused",!ReadLevels(b,0,2,3,v));

//--- signal --------------------------------------------------------
   v.close=111; v.upper=109; v.lower=99;
   Check("close above the channel is a buy",SignalOf(v,0)==1);
   Check("buy is allowed above the daily average",SignalOf(v,110)==1);
   Check("buy is blocked below the daily average",SignalOf(v,112)==0);
   Check("close exactly on the average is no trade",SignalOf(v,111)==0);
   v.close=109;
   Check("close exactly on the channel top is no signal",SignalOf(v,0)==0);
   v.close=99;
   Check("close exactly on the channel bottom is no signal",SignalOf(v,0)==0);
   v.close=98.99;
   Check("close below the channel is a sell",SignalOf(v,0)==-1);
   Check("sell is allowed below the daily average",SignalOf(v,105)==-1);
   Check("sell is blocked above the daily average",SignalOf(v,98)==0);

//--- the prices on the panel ----------------------------------------
   v.nextUpper=112; v.nextLower=100;
   Same("no filter: buy above the channel",BuyAbove(v,0),112);
   Same("no filter: sell below the channel",SellBelow(v,0),100);
   Same("average above the channel: the buy needs the average",BuyAbove(v,115),115);
   Same("average above the channel: the sell needs the channel",SellBelow(v,115),100);
   Same("average below the channel: the sell needs the average",SellBelow(v,90),90);
   int differs=0;                                  // 5000 random markets: the price shown while a bar runs decides when it closes
   MathSrand(7);
   for(int k=0; k<5000; k++)
     {
      MqlRates r[],first[];
      ArrayResize(r,12);
      for(int i=0; i<12; i++)
        {
         const double open=100+(MathRand()%2000)/100.0,close=100+(MathRand()%2000)/100.0;
         r[i]=Bar(open,MathMax(open,close)+(MathRand()%200)/100.0,MathMin(open,close)-(MathRand()%200)/100.0,close);
        }
      ArrayCopy(first,r,0,0,11);
      Levels shown,used;
      const double trend=(k%3==0) ? 0 : 100+(MathRand()%2000)/100.0;
      ReadLevels(first,8,4,3,shown);
      ReadLevels(r,8,4,3,used);
      const int promised=(r[11].close>BuyAbove(shown,trend)) ? 1 : (r[11].close<SellBelow(shown,trend)) ? -1 : 0;
      if(promised!=SignalOf(used,trend))
         differs++;
     }
   Check("5000 random markets: the panel and the decision agree",differs==0,(string)differs);

//--- hours ---------------------------------------------------------
   Check("8 to 21: 8 is inside",InHours(8,8,21));
   Check("8 to 21: 20 is inside",InHours(20,8,21));
   Check("8 to 21: 21 is outside",!InHours(21,8,21));
   Check("8 to 21: 7 is outside",!InHours(7,8,21));
   Check("22 to 6: 23 is inside",InHours(23,22,6));
   Check("22 to 6: 0 is inside",InHours(0,22,6));
   Check("22 to 6: 6 is outside",!InHours(6,22,6));
   Check("22 to 6: 12 is outside",!InHours(12,22,6));
   Check("equal hours mean the whole day",InHours(3,0,0));
   Check("0 to 24: 23 is inside",InHours(23,0,24));

//--- volume --------------------------------------------------------
   Same("100 at risk, 250 per lot: 0.40",LotsFor(100,250,0.01,0.01,10),0.40);
   Same("rounded down, never up: 0.33",LotsFor(100,300,0.01,0.01,10),0.33);
   Same("0.07 is not lost to binary rounding",LotsFor(7,100,0.01,0.01,10),0.07);
   Same("0.29 is not lost to binary rounding",LotsFor(29,100,0.01,0.01,10),0.29);
   Same("below the minimum: no trade",LotsFor(5,1000,0.01,0.01,10),0);
   Same("exactly the minimum: allowed",LotsFor(10,1000,0.01,0.01,10),0.01);
   Same("the ceiling holds",LotsFor(10000,100,0.01,0.01,2.5),2.5);
   Same("step 0.1: 0.37 becomes 0.3",LotsFor(37,100,0.1,0.1,10),0.3);
   Same("step 0.1 with minimum 0.5: 0.4 is no trade",LotsFor(40,100,0.1,0.5,10),0);
   Same("zero distance: no trade",LotsFor(100,0,0.01,0.01,10),0);
   Same("no money: no trade",LotsFor(-1,100,0.01,0.01,10),0);
   bool above=false;
   for(int i=1; i<=5000 && !above; i++)            // the promise behind the function, on 5000 cases
     {
      const double money=i*1.37,loss=211.0+i%97;
      above=LotsFor(money,loss,0.01,0.01,1000)*loss>money+1e-6;
     }
   Check("5000 cases: the loss at the stop never exceeds the money at risk",!above);

//--- loss limits ---------------------------------------------------
   Check("3%: 9700 of 10000 reaches the limit",LossReached(10000,9700,3));
   Check("3%: 9700.01 does not",!LossReached(10000,9700.01,3));
   Check("a gain never reaches it",!LossReached(10000,10500,3));
   Check("0% means switched off",!LossReached(10000,1,0));
   Check("unknown base: switched off",!LossReached(0,1,3));

//--- trailing ------------------------------------------------------
   Same("long: the stop rises",TrailLong(1200,1210,1220,0),1210);
   Same("long: the stop never falls",TrailLong(1210,1200,1220,0),1210);
   Same("long: a level above the price is not used",TrailLong(1200,1225,1220,0),1200);
   Same("long: a level too close for the broker is not used",TrailLong(1200,1219,1220,2),1200);
   Same("short: the stop falls",TrailShort(1230,1225,1210,0),1225);
   Same("short: the stop never rises",TrailShort(1225,1230,1210,0),1225);
   Same("short: a missing stop is placed",TrailShort(0,1230,1210,0),1230);
   Same("short: a level too close for the broker is not used",TrailShort(1230,1211,1210,2),1230);

   Check("long: the price is below the wanted stop",PassedLong(1200,1210,1209));
   Check("long: the price is above the wanted stop",!PassedLong(1200,1210,1211));
   Check("long: a level under the old stop is not wanted",!PassedLong(1210,1200,1195));
   Check("short: the price is above the wanted stop",PassedShort(1230,1220,1221));
   Check("short: the price is below the wanted stop",!PassedShort(1230,1220,1219));
   Check("short: a level over the old stop is not wanted",!PassedShort(1220,1230,1240));

//--- price step ----------------------------------------------------
   Same("rounded to 0.01",ToTick(1234.5678,0.01),1234.57);
   Same("rounded to 0.25",ToTick(1234.60,0.25),1234.50);
   Same("unknown step leaves the price alone",ToTick(1234.5678,0),1234.5678);

   Line(StringFormat("%d checks, %d wrong - terminal build %d",g_ok+g_bad,g_bad,TerminalInfoInteger(TERMINAL_BUILD)));
   if(g_file!=INVALID_HANDLE)
      FileClose(g_file);
  }
