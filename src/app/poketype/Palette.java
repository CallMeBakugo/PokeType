package app.poketype;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.graphics.drawable.ColorDrawable;
import android.util.TypedValue;
import android.view.Window;
import java.util.Locale;

/** One preference for the native screens, packaged WebView, and both widget providers. */
enum Palette {
    HACKERMAN("hackerman", R.style.Hackerman),
    GREEN("green", R.style.Green),
    CATPPUCCIN("catppuccin", R.style.Catppuccin);

    private final String key;
    final int style;

    Palette(String key, int style) {
        this.key = key;
        this.style = style;
    }

    static Palette current(Context c) {
        String saved = DuelStore.prefs(c).getString("theme", HACKERMAN.key);
        for (Palette p : values()) if (p.key.equals(saved)) return p;
        return HACKERMAN;
    }

    static void choose(Activity a, Runnable redraw) {
        Palette selected = current(a);
        new AlertDialog.Builder(a).setTitle(R.string.theme)
                .setSingleChoiceItems(R.array.themes, selected.ordinal(), (dialog, index) -> {
                    dialog.dismiss();
                    Palette next = values()[index];
                    if (next == selected) return;
                    DuelStore.prefs(a).edit().putString("theme", next.key).apply();
                    redraw.run();
                    BattleWidget.refreshAll(a);
                    DuelWidget.refresh(a);
                }).setNegativeButton(android.R.string.cancel, null).show();
    }

    static int color(Context c, int attr) {
        TypedValue value = new TypedValue();
        if (!c.getTheme().resolveAttribute(attr, value, true)) throw new IllegalArgumentException("Missing palette color " + attr);
        return value.data;
    }

    void apply(Activity a) {
        a.getTheme().applyStyle(style, true);
        int background = color(a, R.attr.ptBackground);
        Window window = a.getWindow();
        window.setBackgroundDrawable(new ColorDrawable(background));
        if (android.os.Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(background);
            window.setNavigationBarColor(background);
        }
    }

    static String webColors(Context c) {
        StringBuilder css = new StringBuilder();
        for (int attr : R.styleable.WebPalette) {
            // Android stores alpha first, CSS expects it last.
            int rgba = Integer.rotateLeft(color(c, attr), 8);
            css.append("--").append(c.getResources().getResourceEntryName(attr))
                    .append(String.format(Locale.ROOT, ":#%08x;", rgba));
        }
        return css.toString();
    }

    // RemoteViews inflate in the launcher. A themed include supplies the palette
    // there and a distinct layout ID makes the host reinflate on theme changes.
    int layout(int hackerman, int green, int catppuccin) {
        return this == GREEN ? green : this == CATPPUCCIN ? catppuccin : hackerman;
    }
}
