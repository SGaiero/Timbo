package ar.com.timbo.app;

import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int COLOR_DARK = Color.parseColor("#10141d");
    private static final int COLOR_LIGHT = Color.parseColor("#f8fafc");
    private static final int TEXT_DARK = Color.parseColor("#f1f5f9");
    private static final int TEXT_LIGHT = Color.parseColor("#0f172a");

    private FrameLayout nativeSplashOverlay;
    private TextView nativeSplashLabel;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(Color.TRANSPARENT),
            SystemBarStyle.dark(Color.TRANSPARENT)
        );

        applySystemBarsTheme(false);

        View content = findViewById(android.R.id.content);
        if (content instanceof ViewGroup) {
            ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });

            nativeSplashOverlay = new FrameLayout(this);
            nativeSplashOverlay.setBackgroundColor(COLOR_DARK);
            nativeSplashOverlay.setClickable(false);

            nativeSplashLabel = new TextView(this);
            nativeSplashLabel.setText("T.");
            nativeSplashLabel.setTextColor(TEXT_DARK);
            nativeSplashLabel.setTypeface(Typeface.DEFAULT_BOLD);
            nativeSplashLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 96);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            );
            nativeSplashOverlay.addView(nativeSplashLabel, lp);

            ((ViewGroup) content).addView(
                nativeSplashOverlay,
                new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            );

            new Handler(Looper.getMainLooper()).postDelayed(this::hideNativeSplash, 6000);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ThemeBridge(), "TimboNative");
        }
    }

    private void hideNativeSplash() {
        if (nativeSplashOverlay != null && nativeSplashOverlay.getVisibility() == View.VISIBLE) {
            nativeSplashOverlay.setVisibility(View.GONE);
        }
    }

    private void applySystemBarsTheme(boolean isLight) {
        int bg = isLight ? COLOR_LIGHT : COLOR_DARK;
        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(bg);
        }
        if (nativeSplashOverlay != null) {
            nativeSplashOverlay.setBackgroundColor(bg);
        }
        if (nativeSplashLabel != null) {
            nativeSplashLabel.setTextColor(isLight ? TEXT_LIGHT : TEXT_DARK);
        }

        View decorView = getWindow().getDecorView();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), decorView);
        controller.setAppearanceLightStatusBars(isLight);
        controller.setAppearanceLightNavigationBars(isLight);
    }

    private class ThemeBridge {
        @JavascriptInterface
        public void setTheme(boolean isLight) {
            runOnUiThread(() -> applySystemBarsTheme(isLight));
        }

        @JavascriptInterface
        public void hideSplash() {
            runOnUiThread(MainActivity.this::hideNativeSplash);
        }
    }
}
