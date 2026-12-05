package app.poketype;

import android.content.Context;
import android.view.View;
import android.view.ViewGroup;

/** Wraps type names without breaking a name or hiding tied move types. */
final class Flow extends ViewGroup {
    private final int gap;

    Flow(Context context, int gap) {
        super(context);
        this.gap = gap;
    }

    @Override protected void onMeasure(int widthSpec, int heightSpec) {
        int width = MeasureSpec.getSize(widthSpec);
        for (int i = 0; i < getChildCount(); i++) {
            getChildAt(i).measure(MeasureSpec.makeMeasureSpec(width, MeasureSpec.AT_MOST),
                    MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED));
        }
        setMeasuredDimension(width, resolveSize(rows(width, false), heightSpec));
    }

    @Override protected void onLayout(boolean changed, int l, int t, int r, int b) {
        rows(r - l, true);
    }

    private int rows(int width, boolean layout) {
        int x = 0, y = 0, line = 0;
        for (int i = 0; i < getChildCount(); i++) {
            View child = getChildAt(i);
            int w = child.getMeasuredWidth(), h = child.getMeasuredHeight();
            if (x > 0 && x + w > width) {
                x = 0;
                y += line + gap;
                line = 0;
            }
            if (layout) child.layout(x, y, x + w, y + h);
            x += w + gap;
            line = Math.max(line, h);
        }
        return y + line;
    }
}
