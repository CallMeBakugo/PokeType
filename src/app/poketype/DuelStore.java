package app.poketype;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** One active battle shared by the app and its battle widgets. The original type widgets are independent. */
final class DuelStore {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("duels", Context.MODE_PRIVATE); }

    static String read(Context c) {
        String stored = prefs(c).getString("active",null);
        if (stored != null) return stored;
        try (InputStream in = c.getAssets().open("battle/initial.json");
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int n;
            while ((n=in.read(buffer))!=-1) out.write(buffer,0,n);
            return out.toString("UTF-8");
        } catch (IOException e) { throw new IllegalStateException("Missing starter battle",e); }
    }

    static JSONObject pair(JSONObject data) throws JSONException {
        JSONObject state=data.getJSONObject("state");
        return state.getJSONObject("games").getJSONObject(state.getString("game"));
    }

    static boolean seen(JSONArray moves,String id) {
        for(int i=0;i<moves.length();i++) if(id.equals(moves.optString(i))) return true;
        return false;
    }

    static JSONArray rows(JSONObject data,String side) throws JSONException {
        JSONArray all=data.getJSONObject("summary").getJSONObject(side).getJSONArray("rows");
        JSONArray known=pair(data).getJSONArray("seen");
        JSONArray result=new JSONArray();
        if (!"foe".equals(side) || known.length()==0) return all;
        for(int i=0;i<all.length();i++) {
            JSONObject row=all.getJSONObject(i);
            if (seen(known,row.getString("id"))) result.put(row);
        }
        if(known.length()<4) for(int i=0;i<all.length();i++) {
            JSONObject row=all.getJSONObject(i);
            if (!seen(known,row.getString("id"))) result.put(row);
        }
        return result;
    }

    static void checkpoint(JSONObject pair) throws JSONException {
        JSONArray undo=pair.optJSONArray("undo");
        if(undo==null) { undo=new JSONArray(); pair.put("undo",undo); }
        JSONObject turn=pair.optJSONObject("turn"), notes=pair.optJSONObject("notes");
        JSONObject record=new JSONObject().put("foe",pair.getString("foe"))
                .put("seen",new JSONArray(pair.getJSONArray("seen").toString()))
                .put("notes",notes==null?new JSONObject():new JSONObject(notes.toString()))
                .put("turn",turn==null?new JSONObject():turn.getJSONObject("foe"));
        if(undo.length()>=12) undo.remove(0);
        undo.put(record);
    }

    static void write(Context c, JSONObject data, boolean resetPages) {
        String game=data.optJSONObject("state").optString("game");
        boolean kanto=game.equals("firered") || game.equals("leafgreen");
        boolean chartChanged=kanto!=prefs(c).getBoolean("kantoChart",false);
        SharedPreferences.Editor edit=prefs(c).edit().putString("active",data.toString()).putBoolean("kantoChart",kanto);
        if (resetPages) for(int id:DuelWidget.ids(c)) {
            edit.remove("you"+id); edit.remove("foe"+id);
        }
        edit.apply();
        DuelWidget.refresh(c);
        if(chartChanged) BattleWidget.refreshAll(c);
    }
    private DuelStore() {}
}
