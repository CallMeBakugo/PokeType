package app.poketype;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.List;

public class MainActivity extends Activity {
    private static final int BG = 0xff151a22, PANEL = 0xff242c37, CHIP = 0xff303a47,
            TEXT = 0xfff5f1e7, MUTED = 0xffb6bec6, LIME = 0xffcaf395, INK = 0xff18241a,
            AVOID = 0xff372b29, PEACH = 0xffffd1bb, LINE = 0xff584440;
    private static final int FILL = -1, WRAP = -2;
    private int widget = Target.APP, openSlot;
    private boolean neutral;
    private Target target;
    private LinearLayout body;
    private ScrollView scroll;
    private AlertDialog picker;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (getClass()==MainActivity.class && Intent.ACTION_MAIN.equals(getIntent().getAction()) && getIntent().hasCategory(Intent.CATEGORY_LAUNCHER)) {
            startActivity(new Intent(this,DuelActivity.class).putExtra("companion",true));
            finish(); return;
        }
        if (this instanceof WidgetDetailActivity) {
            widget = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, Target.APP);
            if (!BattleWidget.owns(this, widget)) { finish(); return; }
        }
        target = new Target(this, widget);
        neutral = state != null && state.getBoolean("neutral");
        draw();
        if (state != null) {
            int pos = state.getInt("scroll");
            scroll.post(() -> scroll.scrollTo(0, pos));
            int slot = state.getInt("slot");
            if (slot != 0) choose(slot);
        }
    }

    @Override protected void onResume() {
        super.onResume();
        if(target!=null && target.kanto!=DuelStore.prefs(this).getBoolean("kantoChart",false)){
            target=new Target(this,widget);draw();
        }
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putBoolean("neutral", neutral);
        b.putInt("scroll", scroll==null?0:scroll.getScrollY());
        b.putInt("slot", openSlot);
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private LinearLayout col() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout row() { LinearLayout l = new LinearLayout(this); l.setGravity(Gravity.CENTER_VERTICAL); return l; }
    private void pad(View v, int x, int y) { v.setPadding(dp(x), dp(y), dp(x), dp(y)); }
    private LinearLayout.LayoutParams lp(int w, int h) { return new LinearLayout.LayoutParams(w < 0 ? w : dp(w), h < 0 ? h : dp(h)); }
    private void gap(LinearLayout p, int n) { p.addView(new View(this), lp(n, n)); }
    private void stretch(LinearLayout p, View v) { p.addView(v, new LinearLayout.LayoutParams(0, WRAP, 1)); }
    private GradientDrawable bg(int fill, int r) {
        GradientDrawable d = new GradientDrawable(); d.setColor(fill); d.setCornerRadius(dp(r)); return d;
    }
    private void button(View v, int fill, int r, Runnable click) {
        v.setBackground(new RippleDrawable(ColorStateList.valueOf(0x357e8995), bg(fill,r), null));
        v.setFocusable(true); v.setOnClickListener(w -> click.run());
    }
    private TextView text(String s, int size, int color, String family) {
        TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color);
        t.setTypeface(Typeface.create(family, Typeface.NORMAL)); t.setIncludeFontPadding(false); return t;
    }
    private TextView caption(String s, int color) {
        TextView t = text(s, 11, color, "sans-serif-medium"); t.setLetterSpacing(.12f); return t;
    }
    private void icon(TextView v, Type type, int color, int size) {
        if (type == null) return;
        Drawable drawable = getDrawable(type.icon).mutate();
        drawable.setTint(color); drawable.setBounds(0,0,dp(size),dp(size));
        v.setCompoundDrawablesRelative(drawable,null,null,null); v.setCompoundDrawablePadding(dp(5));
    }

    private void draw() {
        scroll = new ScrollView(this); scroll.setFillViewport(true); scroll.setBackgroundColor(BG);
        scroll.setClipToPadding(false);
        scroll.setOnApplyWindowInsetsListener((v,i) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return i;
        });
        if (android.os.Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        body = col(); pad(body,18,16); scroll.addView(body);
        setContentView(scroll);
        LinearLayout head = row(); body.addView(head);
        ImageView mark = new ImageView(this); mark.setImageResource(R.drawable.mark); head.addView(mark,lp(25,25)); gap(head,8);
        stretch(head,text("PokeType",21,TEXT,"sans-serif-medium"));
        boolean detail = widget != Target.APP;
        TextView pin = text(detail ? "Back to widget" : "+  Add widget",14,LIME,"sans-serif-medium");
        pad(pin,14,0); pin.setGravity(Gravity.CENTER); pin.setMinHeight(dp(44));
        button(pin,PANEL,24,() -> { if (detail) finish(); else pin(); }); head.addView(pin);
        if (!detail) {
            gap(body,14);
            LinearLayout modes = row(); modes.setBackground(bg(PANEL,13)); pad(modes,4,4); body.addView(modes);
            TextView pocket=text("Companion",14,TEXT,"sans-serif-medium"); pocket.setGravity(Gravity.CENTER); pocket.setMinHeight(dp(36));
            button(pocket,PANEL,10,()->startActivity(new Intent(this,DuelActivity.class).putExtra("companion",true))); stretch(modes,pocket);
            TextView types = text("Types",14,INK,"sans-serif-medium"); types.setGravity(Gravity.CENTER); types.setMinHeight(dp(36));
            types.setBackground(bg(LIME,10)); stretch(modes,types);
            TextView battle = text("Battle",14,TEXT,"sans-serif-medium"); battle.setGravity(Gravity.CENTER); battle.setMinHeight(dp(36));
            button(battle,PANEL,10,() -> startActivity(new Intent(this,DuelActivity.class))); stretch(modes,battle);
        }
        gap(body,20);
        body.addView(text(target.kanto?"Kanto target Pokémon":"Target Pokémon",29,TEXT,"sans-serif-medium"));
        gap(body,12);
        LinearLayout slots = row(); body.addView(slots); slot(slots,Target.FIRST,target.first); gap(slots,8); slot(slots,Target.SECOND,target.second);
        gap(body,20);
        result(true); gap(body,10); result(false); gap(body,10);
        List<Type> ordinary = Matchups.moves(target.first,target.second,Matchups.NEUTRAL,target.kanto);
        LinearLayout other = col(); other.setBackground(bg(PANEL,17)); body.addView(other);
        TextView toggle = text("Neutral moves  ·  " + ordinary.size() + (neutral ? "    ▴" : "    ▾"),15,TEXT,"sans-serif-medium");
        pad(toggle,16,14); toggle.setMinHeight(dp(48)); toggle.setGravity(Gravity.CENTER_VERTICAL);
        button(toggle,PANEL,17,() -> { int pos = scroll.getScrollY(); neutral = !neutral; draw(); scroll.post(() -> scroll.scrollTo(0,pos)); });
        other.addView(toggle);
        if (neutral) {
            Flow f = new Flow(this,dp(5));
            for (Type type : ordinary) chip(f,type,CHIP,TEXT);
            LinearLayout.LayoutParams area = lp(FILL,WRAP); area.setMargins(dp(14),0,dp(14),dp(14)); other.addView(f,area);
        }
        TextView rules = text("Battle rules  ⓘ",14,MUTED,"sans-serif");
        pad(rules,5,12); rules.setMinHeight(dp(48)); rules.setGravity(Gravity.CENTER);
        button(rules,BG,10,this::rules); body.addView(rules);
    }

    private void slot(LinearLayout slots, int which, Type type) {
        LinearLayout cell = col(); pad(cell,12,12);
        button(cell,PANEL,15,() -> choose(which));
        cell.addView(caption(which == Target.FIRST ? "PRIMARY TYPE" : "SECOND TYPE", MUTED));
        gap(cell,7);
        int color = type == null ? MUTED : type.color;
        LinearLayout val = row(); cell.addView(val);
        TextView name = text(type == null ? "Add type" : type.label,18,color,"sans-serif-medium");
        icon(name,type,color,17); stretch(val,name); val.addView(text("▾",13,MUTED,"sans-serif"));
        cell.setContentDescription((which == Target.FIRST ? "Primary" : "Second") + " target type, " + name.getText() + ". Change type.");
        stretch(slots,cell);
    }

    private void result(boolean good) {
        int fg = good ? INK : PEACH;
        LinearLayout box = col(); pad(box,16,15); box.setBackground(bg(good ? LIME : AVOID,18)); body.addView(box);
        box.addView(caption(good ? "BEST MOVES" : "MOVES TO AVOID",fg));
        int count = 0;
        for (int factor : good ? Matchups.STRONG : Matchups.WEAK) {
            List<Type> moves = Matchups.moves(target.first,target.second,factor,target.kanto);
            if (moves.isEmpty()) continue;
            gap(box,10);
            if (count++ > 0) {
                View rule = new View(this); rule.setBackgroundColor(good ? 0xffa0c376 : LINE);
                box.addView(rule, new LinearLayout.LayoutParams(FILL,dp(1))); gap(box,10);
            }
            LinearLayout line = row(); box.addView(line);
            line.addView(text(Matchups.multiplier(factor),27,fg,"sans-serif-medium"),lp(57,WRAP));
            Flow movesView = new Flow(this,dp(5)); stretch(line,movesView);
            for (Type type : moves) chip(movesView,type,good ? 0xffb4dd82 : 0xff4c3934,fg);
        }
        if (count == 0) { gap(box,8); box.addView(text(good ? "No type weakness" : "No type resistance",16,fg,"sans-serif")); }
    }
    private void chip(Flow flow, Type type, int fill, int fg) {
        TextView label = text(type.label,14,fg,"sans-serif-medium");
        label.setGravity(Gravity.CENTER_VERTICAL); icon(label,type,fg,15); pad(label,8,5); label.setBackground(bg(fill,8)); flow.addView(label);
    }

    private void choose(int which) {
        openSlot = which;
        LinearLayout list = col(); pad(list,12,8);
        LinearLayout line = null;
        int column=0;
        for (Type type : Matchups.available(target.kanto)) {
            if (column++ % 3 == 0) { line = row(); list.addView(line); }
            TextView item = text(type.label,14,type.color,"sans-serif-medium");
            item.setGravity(Gravity.CENTER); item.setMinHeight(dp(46)); icon(item,type,type.color,14); pad(item,4,3);
            boolean selected = type == (which == Target.FIRST ? target.first : target.second);
            button(item, selected ? 0xff414e5c : PANEL,10,() -> apply(which,type));
            boolean used = type == (which == Target.FIRST ? target.second : target.first);
            item.setEnabled(!used); item.setAlpha(used ? .42f : 1f);
            item.setContentDescription(type.label + (selected ? ", selected" : used ? ", already used" : ""));
            LinearLayout.LayoutParams opt = new LinearLayout.LayoutParams(0,WRAP,1); opt.setMargins(dp(2),dp(2),dp(2),dp(2));
            line.addView(item,opt);
        }
        ScrollView viewport = new ScrollView(this); viewport.addView(list);
        AlertDialog.Builder dialog = new AlertDialog.Builder(this)
                .setTitle(which == Target.FIRST ? "Primary target type" : "Second target type")
                .setView(viewport).setNegativeButton("Cancel",null);
        if (which == Target.SECOND && target.second != null) dialog.setNeutralButton("Remove type",(d,w) -> apply(which,null));
        picker = dialog.create(); picker.setOnDismissListener(d -> openSlot = 0); picker.show();
    }
    private void apply(int slot, Type type) {
        picker.dismiss();
        target.choose(slot,type);
        if (widget != Target.APP && BattleWidget.owns(this,widget)) BattleWidget.render(this,widget);
        neutral = false; draw();
    }

    private void pin() {
        AppWidgetManager manager = AppWidgetManager.getInstance(this);
        if (manager.isRequestPinAppWidgetSupported()
                && manager.requestPinAppWidget(new ComponentName(this,BattleWidget.class),null,null)) return;
        new AlertDialog.Builder(this).setTitle("Add PokeType to your home screen")
                .setMessage("Touch and hold an empty spot on your home screen, open Widgets, and drag PokeType into place.")
                .setPositiveButton("Done",null).show();
    }
    private void rules() {
        if(target.kanto){
            new AlertDialog.Builder(this).setTitle("FireRed / LeafGreen rules")
                .setMessage("This 17-type chart uses Generation III matchups. Steel resists Ghost and Dark. Both defensive types count.")
                .setPositiveButton("Done",null).show();
            return;
        }
        new AlertDialog.Builder(this).setTitle("Battle rules")
                .setMessage("PokeType uses the standard modern 18-type chart. Multipliers describe type effectiveness for ordinary damaging moves. Both target types count.\n\nFor a Tera Pokémon, select its current defensive type. Stellar Tera keeps the original defenses. Stellar attacks, abilities, items, special moves and game-specific rules such as Legends: Arceus are outside this lookup.")
                .setNeutralButton("Official chart ↗",(d,w) -> {
                    Intent link = new Intent(Intent.ACTION_VIEW, Uri.parse("https://sg.portal-pokemon.com/game/type-chart/"));
                    try { startActivity(link); } catch (android.content.ActivityNotFoundException ignored) {
                        new AlertDialog.Builder(this).setMessage(link.getDataString()).setPositiveButton("Done",null).show();
                    }
                }).setPositiveButton("Done",null).show();
    }
}
