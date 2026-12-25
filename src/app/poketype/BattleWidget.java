package app.poketype;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.view.ContextThemeWrapper;
import android.util.SizeF;
import android.os.Build;
import java.util.LinkedHashMap;
import java.util.Map;
import android.widget.RemoteViews;

import java.util.ArrayList;
import java.util.List;

public final class BattleWidget extends AppWidgetProvider {
    private static final String ACTION = "app.poketype.WIDGET_TAP";
    private static final int[] KEYS = {R.id.key0, R.id.key1, R.id.key2, R.id.key3, R.id.key4,
            R.id.key5, R.id.key6, R.id.key7, R.id.key8, R.id.key9, R.id.key10, R.id.key11,
            R.id.key12, R.id.key13, R.id.key14, R.id.key15, R.id.key16, R.id.key17};

    static void refreshAll(Context c) {
        for(int id:AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c,BattleWidget.class))) render(c,id);
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(context, id);
    }

    @Override public void onDeleted(Context context, int[] ids) {
        for (int id : ids) {context.deleteSharedPreferences(Target.file(id));context.deleteSharedPreferences(Target.file(id)+"_kanto");}
    }

    static boolean owns(Context context, int id) {
        android.appwidget.AppWidgetProviderInfo info = AppWidgetManager.getInstance(context).getAppWidgetInfo(id);
        return info != null && new ComponentName(context, BattleWidget.class).equals(info.provider);
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (!ACTION.equals(intent.getAction())) {
            super.onReceive(context, intent);
            return;
        }
        Uri uri = intent.getData();
        if (uri == null || uri.getPathSegments().size() != 3) return;
        List<String> path = uri.getPathSegments();
        int id = Integer.parseInt(path.get(0));
        if (!owns(context, id)) return;
        Target target = new Target(context, id);
        String op = path.get(1);
        int value = Integer.parseInt(path.get(2));
        switch (op) {
            case "slot": target.slot = value; target.keyPage = 0; break;
            case "active": target.activeSlot = value; target.keyPage = 0; break;
            case "keys": target.keyPage = value; break;
            case "good": target.goodPage = value; break;
            case "bad": target.badPage = value; break;
            case "choose1": target.choose(Target.FIRST, Type.values()[value]); break;
            case "choose2": target.choose(Target.SECOND, value < 0 ? null : Type.values()[value]); break;
            default: return;
        }
        target.save();
        render(context, id);
    }

    private static void action(Context context, RemoteViews views, int view, int id, String op, int value) {
        Uri uri = Uri.parse("poketype://widget/" + id + "/" + op + "/" + value);
        Intent intent = new Intent(context, BattleWidget.class).setAction(ACTION).setData(uri);
        views.setOnClickPendingIntent(view, PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE));
    }

    static void render(Context context, int id) {
        Palette palette = Palette.current(context);
        context = new ContextThemeWrapper(context, palette.style);
        Target t = new Target(context, id);
        RemoteViews compact = new RemoteViews(context.getPackageName(), t.slot == Target.CLOSED
                ? palette.layout(R.layout.widget, R.layout.green_widget, R.layout.catppuccin_widget)
                : palette.layout(R.layout.picker, R.layout.green_picker, R.layout.catppuccin_picker));
        if (t.slot != Target.CLOSED) {
            compact.setTextViewText(R.id.brand, t.slot == Target.FIRST ? "Primary type" : "Second type");
            action(context, compact, R.id.top_action, id, "slot", Target.CLOSED);
            picker(context, compact, id, t, t.slot, 9, false);
        } else overview(context, compact, id, t, false);
        RemoteViews result = compact;
        if (Build.VERSION.SDK_INT >= 31) {
            Map<SizeF, RemoteViews> sizes = new LinkedHashMap<>();
            sizes.put(new SizeF(150, 110), compact);
            sizes.put(new SizeF(220, 298), withKeys(context, id, t, palette, 9));
            sizes.put(new SizeF(220, 395), withKeys(context, id, t, palette, 18));
            result = new RemoteViews(sizes);
        }
        AppWidgetManager.getInstance(context).updateAppWidget(id, result);
    }

    private static RemoteViews withKeys(Context c, int id, Target t, Palette palette, int keys) {
        RemoteViews v = new RemoteViews(c.getPackageName(), keys == 9
                ? palette.layout(R.layout.widget_keys_9, R.layout.green_widget_keys_9, R.layout.catppuccin_widget_keys_9)
                : palette.layout(R.layout.widget_keys_18, R.layout.green_widget_keys_18, R.layout.catppuccin_widget_keys_18));
        overview(c, v, id, t, true);
        v.setTextViewText(R.id.edit_label, t.activeSlot == Target.FIRST ? "PICK PRIMARY TYPE" : "PICK SECOND TYPE");
        picker(c, v, id, t, t.activeSlot, keys, true);
        return v;
    }

    private static void overview(Context c, RemoteViews v, int id, Target t, boolean inline) {
        v.setTextViewText(R.id.brand,t.kanto?"PokeType · Kanto":"PokeType");
        setSlot(c, v, id, R.id.first, Target.FIRST, t.first, inline);
        setSlot(c, v, id, R.id.second, Target.SECOND, t.second, inline);
        panel(c, v, id, t, true);
        panel(c, v, id, t, false);
        Intent detail = new Intent(c, WidgetDetailActivity.class)
                .setData(Uri.parse("poketype://detail/" + id))
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        v.setOnClickPendingIntent(R.id.top_action, PendingIntent.getActivity(c, id, detail,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }

    private static void setSlot(Context c, RemoteViews v, int id, int view, int slot, Type type, boolean inline) {
        String name = type == null ? "Add type" : type.label;
        v.setTextViewText(view, type == null ? "+ Add type" : name + " ▾");
        v.setTextColor(view, Palette.color(c, type == null ? R.attr.ptEmpty : type.colorAttr));
        v.setContentDescription(view, (slot == Target.FIRST ? "Primary" : "Second") + " target type, " + name + ". Tap to change.");
        action(c, v, view, id, inline ? "active" : "slot", slot);
    }

    private static void picker(Context c, RemoteViews v, int id, Target t, int slot, int count, boolean inline) {
        boolean first = slot == Target.FIRST;
        boolean canClear = !first && t.second != null;
        v.setViewVisibility(R.id.clear, canClear ? View.VISIBLE : inline ? View.GONE : View.INVISIBLE);
        if (canClear) action(c, v, R.id.clear, id, "choose2", -1);
        boolean paged = count == 9;
        v.setViewVisibility(R.id.more, paged ? View.VISIBLE : View.GONE);
        if (paged) {
            String page = t.keyPage == 0 ? "1/2  ›" : "2/2  ›";
            v.setTextViewText(R.id.more, inline ? "More   " + page : "More types   " + page);
            action(c, v, R.id.more, id, "keys", 1 - t.keyPage);
        }
        for (int i = 0; i < count; i++) {
            int index=(paged ? 9*t.keyPage : 0)+i;
            Type[] types=Matchups.available(t.kanto);
            v.setViewVisibility(KEYS[i],index<types.length?View.VISIBLE:View.INVISIBLE);
            if(index>=types.length) continue;
            Type type=types[index];
            boolean allowed = type != (first ? t.second : t.first);
            boolean selected = type == (first ? t.first : t.second);
            v.setTextViewText(KEYS[i], type.label + (selected ? " ✓" : ""));
            v.setTextColor(KEYS[i], Palette.color(c, allowed ? type.colorAttr : R.attr.ptDisabled));
            v.setBoolean(KEYS[i], "setEnabled", allowed);
            v.setContentDescription(KEYS[i], type.label + (selected ? ", selected" : allowed ? "" : ", already used"));
            if (allowed) action(c, v, KEYS[i], id, first ? "choose1" : "choose2", type.ordinal());
        }
    }

    private static final class Page {
        final String names, value;
        Page(String names, String value) { this.names = names; this.value = value; }
    }

    private static void panel(Context c, RemoteViews v, int id, Target t, boolean good) {
        List<Page> pages = new ArrayList<>();
        for (int factor : good ? Matchups.STRONG : Matchups.WEAK) {
            List<Type> moves = Matchups.moves(t.first, t.second, factor,t.kanto);
            for (int i = 0; i < moves.size(); i += 2) {
                String names = moves.get(i).label;
                if (i + 1 < moves.size()) names += " · " + moves.get(i + 1).label;
                pages.add(new Page(names, Matchups.multiplier(factor)));
            }
        }
        if (pages.isEmpty()) pages.add(new Page(good ? "No weakness" : "No resistance", "—"));
        int p = (good ? t.goodPage : t.badPage) % pages.size();
        Page page = pages.get(p);
        int row = good ? R.id.good : R.id.bad;
        v.setTextViewText(good ? R.id.good_names : R.id.bad_names, page.names);
        v.setTextViewText(good ? R.id.good_multi : R.id.bad_multi, page.value);
        v.setTextViewText(good ? R.id.good_page : R.id.bad_page, pages.size() > 1 ? (p + 1) + "/" + pages.size() + " ›" : "");
        String description = (good ? "Use " : "Avoid ") + page.names + ", " + page.value;
        if (pages.size() > 1) {
            description += ". Page " + (p + 1) + " of " + pages.size() + ". Tap for more.";
            action(c, v, row, id, good ? "good" : "bad", (p + 1) % pages.size());
        } else v.setOnClickPendingIntent(row, null);
        v.setContentDescription(row, description);
    }
}
