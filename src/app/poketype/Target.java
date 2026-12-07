package app.poketype;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.SharedPreferences;

final class Target {
    static final int APP = AppWidgetManager.INVALID_APPWIDGET_ID;
    static final int CLOSED = 0, FIRST = 1, SECOND = 2;
    Type first, second;
    final boolean kanto;
    int activeSlot = FIRST;
    int slot, keyPage, goodPage, badPage;
    private final SharedPreferences prefs;

    Target(Context context, int id) {
        kanto = DuelStore.prefs(context).getBoolean("kantoChart",false);
        prefs = context.getSharedPreferences(file(id)+(kanto?"_kanto":""), Context.MODE_PRIVATE);
        if (id != APP && !prefs.contains("first")) {
            Target initial = new Target(context, APP);
            first = initial.first;
            second = initial.second;
            save();
        } else {
            first = Type.valueOf(prefs.getString("first", "WATER"));
            String other = prefs.getString("second", "GROUND");
            second = other.isEmpty() ? null : Type.valueOf(other);
            activeSlot = prefs.getInt("active", FIRST);
            slot = prefs.getInt("slot", CLOSED);
            keyPage = prefs.getInt("keys", 0);
            goodPage = prefs.getInt("good", 0);
            badPage = prefs.getInt("bad", 0);
        }
    }

    static String file(int id) { return "target_" + id; }

    void choose(int which, Type type) {
        if(kanto && type==Type.FAIRY) return;
        if (which == FIRST && type != null && type != second) first = type;
        if (which == SECOND && type != first) second = type;
        goodPage = 0;
        badPage = 0;
        slot = CLOSED;
        keyPage = 0;
        save();
    }

    void save() {
        prefs.edit().putString("first", first.name())
                .putString("second", second == null ? "" : second.name())
                .putInt("active", activeSlot).putInt("slot", slot).putInt("keys", keyPage)
                .putInt("good", goodPage).putInt("bad", badPage).apply();
    }
}
