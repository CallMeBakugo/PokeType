package app.poketype;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import org.json.*;

public final class DuelWidget extends AppWidgetProvider {
    private static final String TAP="app.poketype.DUEL_TAP";
    static int[] ids(Context c) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c,DuelWidget.class)); }
    static void refresh(Context c) { for(int id:ids(c)) render(c,id); }

    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids) {
        for(int id:ids) render(c,id);
    }
    @Override public void onDeleted(Context c,int[] ids) {
        for(int id:ids) DuelStore.prefs(c).edit().remove("you"+id).remove("foe"+id).apply();
    }

    private static PendingIntent tap(Context c,int id,String action,String move) {
        Uri uri=new Uri.Builder().scheme("poketype").authority("duel").appendPath(Integer.toString(id))
                .appendPath(action).appendPath(move).build();
        return PendingIntent.getBroadcast(c,0,new Intent(c,DuelWidget.class).setAction(TAP).setData(uri),PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent open(Context c,int id) {
        Intent intent=new Intent(c,DuelActivity.class).setData(Uri.parse("poketype://battle/"+id))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c,id,intent,PendingIntent.FLAG_IMMUTABLE);
    }

    @Override public void onReceive(Context c,Intent intent) {
        if(!TAP.equals(intent.getAction())) { super.onReceive(c,intent); return; }
        Uri uri=intent.getData();
        if(uri==null || uri.getPathSegments().size()!=3) return;
        int id=Integer.parseInt(uri.getPathSegments().get(0));
        boolean valid=false; for(int widget:ids(c)) if(widget==id) valid=true;
        if(!valid) return;
        String action=uri.getPathSegments().get(1),expected=uri.getPathSegments().get(2);
        String side=("you".equals(action)||"pickYou".equals(action))?"you":"foe";
        try {
            JSONObject data=new JSONObject(DuelStore.read(c));
            JSONArray rows=DuelStore.rows(data,side);
            if(rows.length()==0) return;
            int page=DuelStore.prefs(c).getInt(side+id,0)%rows.length();
            if ("pickYou".equals(action) || "pickFoe".equals(action)) {
                for(int i=0;i<rows.length();i++) if(expected.equals(rows.getJSONObject(i).getString("id"))) {
                    DuelStore.prefs(c).edit().putInt(side+id,i).apply(); break;
                }
                render(c,id); return;
            }
            if(!expected.equals(rows.getJSONObject(page).getString("id"))) {render(c,id);return;}
            if("seen".equals(action)) {
                JSONArray known=DuelStore.pair(data).getJSONArray("seen");
                if(!DuelStore.seen(known,expected) && known.length()>=4) return;
                DuelStore.checkpoint(DuelStore.pair(data));
                if(DuelStore.seen(known,expected)) {
                    for(int i=0;i<known.length();i++) if(expected.equals(known.getString(i))) {known.remove(i);break;}
                } else if(known.length()<4) known.put(expected);
                data.getJSONObject("summary").remove("speciesPick");
                DuelStore.write(c,data,true);
            } else {
                DuelStore.prefs(c).edit().putInt(side+id,(page+1)%rows.length()).apply();
                render(c,id);
            }
        } catch(JSONException e) {throw new IllegalStateException(e);}
    }

    private static final android.util.LruCache<Integer,android.graphics.Bitmap> icons=new android.util.LruCache<>(16);
    private static final int[][] ALTERNATES={
        {R.id.you_also1,R.id.you_also2,R.id.you_also3},{R.id.foe_also1,R.id.foe_also2,R.id.foe_also3}
    };

    private static android.graphics.Bitmap icon(Context c,int index) {
        android.graphics.Bitmap cached=icons.get(index);
        if(cached!=null) return cached;
        try(java.io.InputStream in=c.getAssets().open("battle/pokemonicons-sheet.png")) {
            android.graphics.BitmapRegionDecoder decoder=android.graphics.BitmapRegionDecoder.newInstance(in,false);
            if(decoder==null) return null;
            try {
                int x=index%12*40,y=index/12*30;
                if(index<0 || y+30>decoder.getHeight()) return null;
                android.graphics.Bitmap icon=decoder.decodeRegion(new android.graphics.Rect(x,y,x+40,y+30),null);
                if(icon!=null) icons.put(index,icon);
                return icon;
            } finally { decoder.recycle(); }
        } catch(java.io.IOException ignored) { return null; }
    }

    private static void render(Context c,int id) {
        try {
            JSONObject data=new JSONObject(DuelStore.read(c));
            RemoteViews result=layout(c,id,data,0);
            if(android.os.Build.VERSION.SDK_INT>=31) {
                java.util.Map<android.util.SizeF, RemoteViews> sizes=new java.util.LinkedHashMap<>();
                sizes.put(new android.util.SizeF(160,120),result);
                sizes.put(new android.util.SizeF(220,340),layout(c,id,data,2));
                sizes.put(new android.util.SizeF(220,405),layout(c,id,data,3));
                result=new RemoteViews(sizes);
            }
            AppWidgetManager.getInstance(c).updateAppWidget(id,result);
        } catch(JSONException e) {throw new IllegalStateException(e);}
    }

    private static RemoteViews layout(Context c,int id,JSONObject data,int alternates) throws JSONException {
        Palette palette = Palette.current(c);
        RemoteViews v=new RemoteViews(c.getPackageName(),alternates==0
                ? palette.layout(R.layout.duel_widget, R.layout.green_duel_widget, R.layout.catppuccin_duel_widget)
                : palette.layout(R.layout.duel_widget_large, R.layout.green_duel_widget_large, R.layout.catppuccin_duel_widget_large));
        JSONObject summary=data.getJSONObject("summary");
        String game=data.getJSONObject("state").getString("game");
        // Older saved summaries predate the display title.
        String legacyTitle="ch".equals(game)?"Champions":"sv".equals(game)?"Scarlet":Character.toUpperCase(game.charAt(0))+game.substring(1);
        String gameTitle=summary.optString("gameTitle",legacyTitle);
        v.setTextViewText(R.id.duel_brand,"PokeType · "+gameTitle);
        if(alternates>0) {
            // Pre-1.5 saves can contain nicknames in partyPick. Wait for a fresh calculation.
            String pick=summary.optString("speciesPick");
            v.setTextViewText(R.id.duel_party,"Rotom · "+pick);
            v.setViewVisibility(R.id.duel_party,pick.isEmpty()?android.view.View.GONE:android.view.View.VISIBLE);
            Intent intent=new Intent(c,DuelActivity.class).setData(Uri.parse("poketype://party/"+id)).putExtra("companion",true)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            v.setOnClickPendingIntent(R.id.duel_party,PendingIntent.getActivity(c,id,intent,PendingIntent.FLAG_IMMUTABLE));
        }
        if(alternates==0) {
            String match=summary.getJSONObject("you").getString("name")+"  vs  "+summary.getJSONObject("foe").getString("name");
            v.setTextViewText(R.id.duel_match,match);
            v.setOnClickPendingIntent(R.id.duel_match,open(c,id));
        }
        v.setOnClickPendingIntent(R.id.duel_edit,open(c,id));
        for(String side:new String[]{"you","foe"}) {
            boolean mine="you".equals(side);
            if(alternates>0) {
                JSONObject mon=summary.getJSONObject(side);
                v.setTextViewText(mine?R.id.you_mon:R.id.foe_mon,mon.getString("name"));
                v.setImageViewBitmap(mine?R.id.you_sprite:R.id.foe_sprite,icon(c,mon.optInt("icon")));
                v.setOnClickPendingIntent(mine?R.id.you_fighter:R.id.foe_fighter,open(c,id));
            }
            JSONArray rows=DuelStore.rows(data,side);
            if(rows.length()==0) continue;
            int page=DuelStore.prefs(c).getInt(side+id,0)%rows.length();
            JSONObject row=rows.getJSONObject(page);
            String move=row.getString("id"),name=row.getString("name"),range=row.getString("range");
            JSONObject target=summary.getJSONObject(mine?"foe":"you");
            if(target.optInt("hp")<target.optInt("max") && row.has("low")) {
                int lo=row.getInt("low"), hi=row.getInt("high");
                range=(lo==hi?Integer.toString(lo):lo+"–"+hi)+" HP";
            }
            boolean seen=DuelStore.seen(DuelStore.pair(data).getJSONArray("seen"),move);
            String title=mine?(row.optDouble("finish",0)>0?"FINISHING MOVE":"YOUR MOVE"):seen?"CONFIRMED MOVE":"POSSIBLE THREAT";
            v.setTextViewText(mine?R.id.you_title:R.id.foe_title,title+"   "+(page+1)+"/"+rows.length()+"  ›");
            v.setTextViewText(mine?R.id.you_name:R.id.foe_name,name);
            v.setTextViewText(mine?R.id.you_pct:R.id.foe_pct,range);
            String note=row.optString("koText",row.optString("note"));
            v.setTextViewText(mine?R.id.you_note:R.id.foe_note,note);
            v.setViewVisibility(mine?R.id.you_note:R.id.foe_note,note.isEmpty()?android.view.View.GONE:android.view.View.VISIBLE);
            int view=mine?R.id.you_card:R.id.foe_card;
            v.setContentDescription(view,title+", "+name+", "+range+". "+note+". Tap for next move.");
            v.setOnClickPendingIntent(view,tap(c,id,side,move));
            if(alternates>0) for(int k=0;k<3;k++) {
                int label=ALTERNATES[mine?0:1][k];
                boolean show=k<alternates && k+1<rows.length();
                v.setViewVisibility(label,show?android.view.View.VISIBLE:android.view.View.GONE);
                if(show) {
                    JSONObject next=rows.getJSONObject((page+k+1)%rows.length());
                    v.setTextViewText(label,next.getString("name")+"   "+next.getString("range"));
                    v.setOnClickPendingIntent(label,tap(c,id,mine?"pickYou":"pickFoe",next.getString("id")));
                }
            }
            if(!mine) {
                v.setTextViewText(R.id.duel_seen,seen?"✓  Seen · undo":"+  Mark seen");
                v.setContentDescription(R.id.duel_seen,(seen?"Unmark ":"Mark as seen ")+name);
                v.setOnClickPendingIntent(R.id.duel_seen,tap(c,id,"seen",move));
            }
        }
        JSONObject you=summary.getJSONObject("you"),foe=summary.getJSONObject("foe");
        if(you.has("speed") && foe.has("speed")) {
            JSONArray yr=DuelStore.rows(data,"you"),fr=DuelStore.rows(data,"foe");
            if(yr.length()>0 && fr.length()>0) {
                JSONObject ym=yr.getJSONObject(DuelStore.prefs(c).getInt("you"+id,0)%yr.length());
                JSONObject fm=fr.getJSONObject(DuelStore.prefs(c).getInt("foe"+id,0)%fr.length());
                int first=Integer.compare(ym.optInt("priority"),fm.optInt("priority"));
                if(first==0) {
                    first=Integer.compare(you.getInt("speed"),foe.getInt("speed"));
                    JSONObject field=DuelStore.pair(data).optJSONObject("field");
                    if(field!=null && field.optBoolean("trickRoom")) first=-first;
                }
                String order=first==0?"Speed tie":(first>0?you:foe).getString("name")+" first";
                v.setTextViewText(R.id.duel_order,order);
                v.setContentDescription(R.id.duel_order,order+" for "+ym.optString("name")+" versus "+fm.optString("name"));
                v.setOnClickPendingIntent(R.id.duel_order,open(c,id));
            }
        }
        return v;
    }
}
