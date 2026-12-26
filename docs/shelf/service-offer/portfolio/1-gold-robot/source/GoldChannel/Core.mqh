//+------------------------------------------------------------------+
//| GoldChannel / Core.mqh                                           |
//| Pure calculations: no orders, no terminal state. Every function  |
//| here is covered by GoldChannel_Tests.mq5.                        |
//+------------------------------------------------------------------+
#ifndef GOLDCHANNEL_CORE
#define GOLDCHANNEL_CORE

struct Levels
  {
   double            close;      // close of the last finished bar
   double            upper;      // highest high of the channel before that bar
   double            lower;      // lowest low of the channel before that bar
   double            nextUpper;  // the same channel for the bar now running: the last finished bar is in it
   double            nextLower;
   double            exitLow;    // lowest low of the exit channel, last finished bar included
   double            exitHigh;   // highest high of the exit channel, last finished bar included
   double            atr;        // average true range of the last finished bars
  };

//--- bars in chronological order; the last element is the last FINISHED bar
bool ReadLevels(const MqlRates &bars[],const int channel,const int exitChannel,const int atrPeriod,Levels &out)
  {
   const int n=ArraySize(bars);
   if(channel<1 || exitChannel<1 || atrPeriod<1)
      return(false);
   if(n<MathMax(MathMax(channel+1,exitChannel),atrPeriod+1))
      return(false);

   out.close=bars[n-1].close;
   out.upper=out.nextUpper=out.exitHigh=-DBL_MAX;
   out.lower=out.nextLower=out.exitLow=DBL_MAX;
   for(int i=n-1-channel; i<n-1; i++)
     {
      out.upper=MathMax(out.upper,bars[i].high);
      out.lower=MathMin(out.lower,bars[i].low);
      out.nextUpper=MathMax(out.nextUpper,bars[i+1].high);
      out.nextLower=MathMin(out.nextLower,bars[i+1].low);
     }
   for(int i=n-exitChannel; i<n; i++)
     {
      out.exitHigh=MathMax(out.exitHigh,bars[i].high);
      out.exitLow=MathMin(out.exitLow,bars[i].low);
     }
   double sum=0;
   for(int i=n-atrPeriod; i<n; i++)
      sum+=MathMax(bars[i].high,bars[i-1].close)-MathMin(bars[i].low,bars[i-1].close);
   out.atr=sum/atrPeriod;
   return(out.atr>0);
  }

//--- +1 buy, -1 sell, 0 nothing. trend is the daily average; 0 switches the filter off
int SignalOf(const Levels &v,const double trend)
  {
   int side=(v.close>v.upper) ? 1 : (v.close<v.lower) ? -1 : 0;
   if(side!=0 && trend>0 && (v.close-trend)*side<=0)
      side=0;
   return(side);
  }

//--- the prices the running bar has to close beyond; the daily average counts as well, because a close on its wrong side is no signal
double BuyAbove(const Levels &v,const double trend)  { return(MathMax(v.nextUpper,trend)); }
double SellBelow(const Levels &v,const double trend) { return(trend>0 ? MathMin(v.nextLower,trend) : v.nextLower); }

//--- from <= hour < to. The window may cross midnight; equal values mean the whole day
bool InHours(const int hour,const int from,const int to)
  {
   if(from==to)
      return(true);
   if(from<to)
      return(hour>=from && hour<to);
   return(hour>=from || hour<to);
  }

//--- largest volume whose loss at the stop does not exceed the money at risk; 0 when even the minimum is too big
double LotsFor(const double money,const double lossPerLot,const double step,const double minLot,const double maxLot)
  {
   if(money<=0 || lossPerLot<=0 || step<=0)
      return(0);
   double lots=MathFloor(MathMin(money/lossPerLot,maxLot)/step+1e-9)*step;
   lots=NormalizeDouble(lots,8);
   return(lots<minLot-1e-9 ? 0 : lots);
  }

//--- a limit of 0 percent is switched off
bool LossReached(const double base,const double equity,const double percent)
  {
   return(percent>0 && base>0 && equity<=base*(1.0-percent/100.0));
  }

//--- the stop only ever moves in favour of the position, and never closer to the price than the broker allows
double TrailLong(const double stop,const double level,const double bid,const double minGap)
  {
   return(level>stop && level<bid-minGap ? level : stop);
  }
double TrailShort(const double stop,const double level,const double ask,const double minGap)
  {
   return((stop<=0 || level<stop) && level>ask+minGap ? level : stop);
  }

//--- the level is wanted, but the price is already beyond it, so the broker cannot place a stop there any more
bool PassedLong(const double stop,const double level,const double bid)  { return(level>stop && bid<=level); }
bool PassedShort(const double stop,const double level,const double ask) { return((stop<=0 || level<stop) && ask>=level); }

double ToTick(const double price,const double tick)
  {
   return(tick>0 ? NormalizeDouble(MathRound(price/tick)*tick,8) : price);
  }
#endif
