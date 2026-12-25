package app.poketype;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import org.json.*;

/** Hosts packaged battle data and controls on a private WebView origin. */
public final class DuelActivity extends Activity {
    private WebView web;
    private android.widget.FrameLayout frame;
    private Palette palette;
    private volatile String webColors;
    private static final String ORIGIN="https://poketype.invalid";
    private static final String START=ORIGIN+"/battle/index.html";
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        frame=new android.widget.FrameLayout(this);
        web=new WebView(this);
        applyTheme();
        frame.addView(web, new android.widget.FrameLayout.LayoutParams(-1,-1));
        if(android.os.Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets bars=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom); return i;
            });
        }
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false); settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req) {
                Uri uri=req.getUrl(); String path=uri.getPath();
                if ("https".equals(uri.getScheme()) && "poketype.invalid".equals(uri.getAuthority()) && path!=null
                        && path.startsWith("/battle/") && !path.contains("..") && "GET".equals(req.getMethod())) {
                    try {
                        String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".png")?"image/png":path.endsWith(".html")?"text/html":"text/plain";
                        return new WebResourceResponse(mime,path.endsWith(".png")?null:"UTF-8",getAssets().open(path.substring(1)));
                    } catch(IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        web.addJavascriptInterface(new Local(), "PokeType");
        setContentView(frame); web.loadUrl(START+(getIntent().getBooleanExtra("companion",false)?"#companion":""));
    }
    private void applyTheme() {
        palette=Palette.current(this);
        palette.apply(this);
        int background=Palette.color(this,R.attr.ptBackground);
        frame.setBackgroundColor(background);
        web.setBackgroundColor(background);
        // theme.js reads the initial colors before the first paint. Update in place after that.
        boolean update = webColors != null;
        webColors=Palette.webColors(this);
        if (update) web.evaluateJavascript("window.applyTheme && window.applyTheme()",null);
    }
    public final class Local {
        @JavascriptInterface public String webColors() { return webColors; }
        @JavascriptInterface public String themeLabel() { return getString(R.string.theme); }
        @JavascriptInterface public void chooseTheme() {
            runOnUiThread(()->Palette.choose(DuelActivity.this,DuelActivity.this::applyTheme));
        }
        @JavascriptInterface public String load() { return DuelStore.read(DuelActivity.this); }
        @JavascriptInterface public void save(String json) {
            try {
                JSONObject data=new JSONObject(json);
                data.getJSONObject("state"); data.getJSONObject("summary");
                runOnUiThread(()->DuelStore.write(DuelActivity.this,data,true));
            } catch(JSONException e) {throw new IllegalArgumentException(e);}
        }
        @JavascriptInterface public void types() {runOnUiThread(()->{
            android.content.Intent i=new android.content.Intent(DuelActivity.this, MainActivity.class);
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP); startActivity(i); finish();
        });}
        @JavascriptInterface public void pin() {runOnUiThread(()->{
            AppWidgetManager m=AppWidgetManager.getInstance(DuelActivity.this);
            if(m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(DuelActivity.this,DuelWidget.class),null,null))return;
            new AlertDialog.Builder(DuelActivity.this).setMessage("Open the home screen widget picker and select PokeType Battle.")
                    .setPositiveButton("Done",null).show();
        });}
    }
    @Override protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent); setIntent(intent);
        web.evaluateJavascript("window.showBattleMode && window.showBattleMode("+intent.getBooleanExtra("companion",false)+")",null);
    }
    @Override protected void onResume() {
        super.onResume();
        if(palette!=Palette.current(this)) applyTheme();
        if(web!=null) web.evaluateJavascript("window.refreshBattle && window.refreshBattle()",null);
    }
    @Override public void onBackPressed(){web.evaluateJavascript("window.closeBattleSheet && window.closeBattleSheet()",r->{if(!"true".equals(r))finish();});}
    @Override protected void onDestroy(){web.removeJavascriptInterface("PokeType");web.destroy();super.onDestroy();}
}
