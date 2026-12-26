//+------------------------------------------------------------------+
//| GoldChannel / Panel.mqh                                          |
//| Panel in the upper right corner. Labels and values are separate  |
//| objects, so right-to-left text never mixes with numbers.         |
//+------------------------------------------------------------------+
#define PANEL        "GoldChannel_"
#define PANEL_PAUSE  "GoldChannel_pause"
#define PANEL_CLOSE  "GoldChannel_close"
#define PANEL_ROWS   8
#define PANEL_FONT   "Tahoma"

#define CLR_BACK     C'22,27,34'
#define CLR_EDGE     C'56,66,80'
#define CLR_LABEL    C'150,162,178'
#define CLR_VALUE    C'236,240,245'
#define CLR_GOOD     C'86,196,140'
#define CLR_BAD      C'240,110,100'
#define CLR_WARN     C'240,190,80'

double PanelScale() { return(MathMax(1.0,TerminalInfoInteger(TERMINAL_SCREEN_DPI)/96.0)); }
int    Px(const int v) { return((int)MathRound(v*PanelScale())); }

void PanelRect(const string name,const int x,const int y,const int w,const int h,const color back,const color edge)
  {
   ObjectCreate(0,name,OBJ_RECTANGLE_LABEL,0,0,0);
   ObjectSetInteger(0,name,OBJPROP_CORNER,CORNER_RIGHT_UPPER);
   ObjectSetInteger(0,name,OBJPROP_XDISTANCE,Px(x+w));
   ObjectSetInteger(0,name,OBJPROP_YDISTANCE,Px(y));
   ObjectSetInteger(0,name,OBJPROP_XSIZE,Px(w));
   ObjectSetInteger(0,name,OBJPROP_YSIZE,Px(h));
   ObjectSetInteger(0,name,OBJPROP_BGCOLOR,back);
   ObjectSetInteger(0,name,OBJPROP_BORDER_TYPE,BORDER_FLAT);
   ObjectSetInteger(0,name,OBJPROP_COLOR,edge);
   ObjectSetInteger(0,name,OBJPROP_SELECTABLE,false);
   ObjectSetInteger(0,name,OBJPROP_HIDDEN,true);
  }

//--- x is the distance of the anchor point from the right edge of the chart
void PanelText(const string name,const int x,const int y,const bool right,const string text,const color clr,const int size)
  {
   if(ObjectFind(0,name)<0)
     {
      ObjectCreate(0,name,OBJ_LABEL,0,0,0);
      ObjectSetInteger(0,name,OBJPROP_CORNER,CORNER_RIGHT_UPPER);
      ObjectSetInteger(0,name,OBJPROP_ANCHOR,right ? ANCHOR_RIGHT_UPPER : ANCHOR_LEFT_UPPER);
      ObjectSetInteger(0,name,OBJPROP_XDISTANCE,Px(x));
      ObjectSetInteger(0,name,OBJPROP_YDISTANCE,Px(y));
      ObjectSetString(0,name,OBJPROP_FONT,PANEL_FONT);
      ObjectSetInteger(0,name,OBJPROP_FONTSIZE,size);
      ObjectSetInteger(0,name,OBJPROP_SELECTABLE,false);
      ObjectSetInteger(0,name,OBJPROP_HIDDEN,true);
     }
   ObjectSetString(0,name,OBJPROP_TEXT,text);
   ObjectSetInteger(0,name,OBJPROP_COLOR,clr);
  }

void PanelButton(const string name,const int x,const int y,const int w,const string text)
  {
   ObjectCreate(0,name,OBJ_BUTTON,0,0,0);
   ObjectSetInteger(0,name,OBJPROP_CORNER,CORNER_RIGHT_UPPER);
   ObjectSetInteger(0,name,OBJPROP_XDISTANCE,Px(x+w));
   ObjectSetInteger(0,name,OBJPROP_YDISTANCE,Px(y));
   ObjectSetInteger(0,name,OBJPROP_XSIZE,Px(w));
   ObjectSetInteger(0,name,OBJPROP_YSIZE,Px(26));
   ObjectSetString(0,name,OBJPROP_FONT,PANEL_FONT);
   ObjectSetInteger(0,name,OBJPROP_FONTSIZE,9);
   ObjectSetInteger(0,name,OBJPROP_BORDER_COLOR,CLR_EDGE);
   ObjectSetInteger(0,name,OBJPROP_SELECTABLE,false);
   ObjectSetInteger(0,name,OBJPROP_HIDDEN,true);
   ObjectSetString(0,name,OBJPROP_TEXT,text);
  }

void PanelCreate()
  {
   PanelRemove();
   PanelRect(PANEL+"back",12,24,290,36+PANEL_ROWS*22+44,CLR_BACK,CLR_EDGE);
   PanelText(PANEL+"title",TXT_RTL ? 24 : 290,32,TXT_RTL,"GoldChannel",CLR_VALUE,11);
   PanelText(PANEL+"sample",TXT_RTL ? 290 : 24,34,!TXT_RTL,TXT_SAMPLE,CLR_WARN,9);
   PanelButton(PANEL_PAUSE,TXT_RTL ? 160 : 24,36+24+PANEL_ROWS*22+8,130,"");
   PanelButton(PANEL_CLOSE,TXT_RTL ? 24 : 160,36+24+PANEL_ROWS*22+8,130,"");
  }

void PanelRow(const int i,const string label,const string value,const color clr)
  {
   const int y=36+24+i*22;
   PanelText(PANEL+"label"+(string)i,TXT_RTL ? 24 : 290,y,TXT_RTL,label,CLR_LABEL,9);
   PanelText(PANEL+"value"+(string)i,TXT_RTL ? 290 : 24,y,!TXT_RTL,value,clr,9);
  }

void PanelButtons(const string pause,const string close,const bool waiting,const bool open,const bool sure)
  {
   ObjectSetString(0,PANEL_PAUSE,OBJPROP_TEXT,pause);
   ObjectSetInteger(0,PANEL_PAUSE,OBJPROP_BGCOLOR,waiting ? CLR_GOOD : C'52,62,76');
   ObjectSetInteger(0,PANEL_PAUSE,OBJPROP_COLOR,waiting ? CLR_BACK : CLR_VALUE);
   ObjectSetString(0,PANEL_CLOSE,OBJPROP_TEXT,close);
   ObjectSetInteger(0,PANEL_CLOSE,OBJPROP_BGCOLOR,sure ? CLR_WARN : open ? CLR_BAD : C'36,43,53');
   ObjectSetInteger(0,PANEL_CLOSE,OBJPROP_COLOR,open ? CLR_BACK : CLR_LABEL);
  }

void PanelLine(const string name,const double price,const color clr,const string hint)
  {
   if(price<=0)
      return;                                                     // this side is switched off
   if(ObjectFind(0,name)<0)
     {
      ObjectCreate(0,name,OBJ_HLINE,0,0,price);
      ObjectSetInteger(0,name,OBJPROP_STYLE,STYLE_DOT);
      ObjectSetInteger(0,name,OBJPROP_COLOR,clr);
      ObjectSetInteger(0,name,OBJPROP_BACK,true);
      ObjectSetInteger(0,name,OBJPROP_SELECTABLE,false);
      ObjectSetInteger(0,name,OBJPROP_HIDDEN,true);
      ObjectSetString(0,name,OBJPROP_TOOLTIP,hint);
     }
   ObjectSetDouble(0,name,OBJPROP_PRICE,price);
  }
void PanelLines(const double upper,const double lower)
  {
   PanelLine(PANEL+"upper",upper,CLR_GOOD,TXT_ROW_BUY);
   PanelLine(PANEL+"lower",lower,CLR_BAD,TXT_ROW_SELL);
  }

void PanelRemove() { ObjectsDeleteAll(0,PANEL); }
