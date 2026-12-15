package ar.com.timbo.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.LinearInterpolator;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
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

    private TimboJugglingSplashView nativeSplashOverlay;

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

            nativeSplashOverlay = new TimboJugglingSplashView(this);
            nativeSplashOverlay.setThemeColors(COLOR_DARK, TEXT_DARK);
            ((ViewGroup) content).addView(
                nativeSplashOverlay,
                new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            );

            new Handler(Looper.getMainLooper()).postDelayed(this::hideNativeSplash, 6500);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView webView = getBridge().getWebView();
            webView.addJavascriptInterface(new ThemeBridge(), "TimboNative");
        }
    }

    private void hideNativeSplash() {
        if (nativeSplashOverlay == null || nativeSplashOverlay.getVisibility() != View.VISIBLE) {
            return;
        }
        nativeSplashOverlay.animate()
            .alpha(0f)
            .setDuration(300)
            .withEndAction(() -> {
                if (nativeSplashOverlay != null) {
                    nativeSplashOverlay.stopAnimation();
                    nativeSplashOverlay.setVisibility(View.GONE);
                }
            })
            .start();
    }

    private void applySystemBarsTheme(boolean isLight) {
        int bg = isLight ? COLOR_LIGHT : COLOR_DARK;
        int fg = isLight ? TEXT_LIGHT : TEXT_DARK;
        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(bg);
        }
        if (nativeSplashOverlay != null) {
            nativeSplashOverlay.setThemeColors(bg, fg);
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

    private static class TimboJugglingSplashView extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final ValueAnimator animator;
        private int bgColor = COLOR_DARK;
        private int fgColor = TEXT_DARK;
        private float progress = 0f;

        TimboJugglingSplashView(Context context) {
            super(context);
            paint.setStyle(Paint.Style.FILL);
            animator = ValueAnimator.ofFloat(0f, 1f);
            animator.setDuration(2350);
            animator.setRepeatCount(ValueAnimator.INFINITE);
            animator.setRepeatMode(ValueAnimator.RESTART);
            animator.setInterpolator(new LinearInterpolator());
            animator.addUpdateListener(anim -> {
                progress = (float) anim.getAnimatedValue();
                invalidate();
            });
            animator.start();
        }

        void setThemeColors(int bg, int fg) {
            this.bgColor = bg;
            this.fgColor = fg;
            invalidate();
        }

        void stopAnimation() {
            animator.cancel();
        }

        private static float lerp(float a, float b, float t) {
            float c = Math.max(0f, Math.min(1f, t));
            return a + (b - a) * c;
        }

        private static float easeOut(float t) {
            float c = Math.max(0f, Math.min(1f, t));
            return (float) (1.0 - Math.pow(1.0 - c, 2.4));
        }

        private static float easeIn(float t) {
            float c = Math.max(0f, Math.min(1f, t));
            return c * c;
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            canvas.drawColor(bgColor);

            float density = getResources().getDisplayMetrics().density;
            float tWidth = 75f * density;
            float tHeight = 80f * density;
            float barHeight = tHeight * 0.218f;
            float stemWidth = tWidth * 0.260f;
            float gap = -10f * density;
            float ballRadius = 10f * density;

            float totalWidth = tWidth + gap + ballRadius * 2f;
            float startX = (getWidth() - totalWidth) / 2f;
            float baselineY = (getHeight() + tHeight) / 2f;

            float bx = 0f, by = 0f, ty = 0f, trot = 0f;
            float p = progress;

            if (p >= 0.08f && p < 0.14f) {
                float u = easeOut((p - 0.08f) / 0.06f);
                bx = lerp(0f, 6f, u);
                ty = lerp(0f, 3f, u);
                trot = lerp(0f, 9f, u);
            } else if (p >= 0.14f && p < 0.22f) {
                float u = easeOut((p - 0.14f) / 0.08f);
                bx = lerp(6f, -38f, u);
                by = lerp(0f, -118f, u);
                ty = lerp(3f, 0f, u);
                trot = lerp(9f, -3f, u);
            } else if (p >= 0.22f && p < 0.29f) {
                float u = easeIn((p - 0.22f) / 0.07f);
                bx = lerp(-38f, -42f, u);
                by = lerp(-118f, -95f, u);
                ty = lerp(0f, -9f, u);
                trot = -3f;
            } else if (p >= 0.29f && p < 0.37f) {
                float u = easeOut((p - 0.29f) / 0.08f);
                bx = -42f;
                by = lerp(-95f, -152f, u);
                ty = lerp(-9f, 0f, u);
                trot = lerp(-3f, 0f, u);
            } else if (p >= 0.37f && p < 0.44f) {
                float u = easeIn((p - 0.37f) / 0.07f);
                bx = lerp(-42f, -40f, u);
                by = lerp(-152f, -96f, u);
                ty = lerp(0f, -10f, u);
                trot = lerp(0f, 3f, u);
            } else if (p >= 0.44f && p < 0.52f) {
                float u = easeOut((p - 0.44f) / 0.08f);
                bx = -40f;
                by = lerp(-96f, -162f, u);
                ty = lerp(-10f, 0f, u);
                trot = lerp(3f, 0f, u);
            } else if (p >= 0.52f && p < 0.60f) {
                float u = easeIn((p - 0.52f) / 0.08f);
                bx = lerp(-40f, -42f, u);
                by = lerp(-162f, -95f, u);
                ty = lerp(0f, -9f, u);
                trot = lerp(0f, -2f, u);
            } else if (p >= 0.60f && p < 0.68f) {
                float u = easeOut((p - 0.60f) / 0.08f);
                bx = lerp(-42f, -20f, u);
                by = lerp(-95f, -140f, u);
                ty = lerp(-9f, 0f, u);
                trot = lerp(-2f, 0f, u);
            } else if (p >= 0.68f && p < 0.80f) {
                float u = easeIn((p - 0.68f) / 0.12f);
                bx = lerp(-20f, 0f, u);
                by = lerp(-140f, 0f, u);
                ty = lerp(0f, 2f, u);
                trot = lerp(0f, 4f, u);
            } else if (p >= 0.80f && p < 0.85f) {
                float u = easeOut((p - 0.80f) / 0.05f);
                by = lerp(0f, -9f, u);
                ty = lerp(2f, 0f, u);
                trot = lerp(4f, 0f, u);
            } else if (p >= 0.85f && p < 0.90f) {
                float u = easeIn((p - 0.85f) / 0.05f);
                by = lerp(-9f, 0f, u);
            }

            paint.setColor(fgColor);

            canvas.save();
            float tTop = baselineY - tHeight + ty * density;
            float pivotX = startX + tWidth / 2f;
            float pivotY = baselineY + ty * density;
            canvas.rotate(trot, pivotX, pivotY);
            canvas.drawRect(startX, tTop, startX + tWidth, tTop + barHeight, paint);
            float stemX = startX + (tWidth - stemWidth) / 2f;
            canvas.drawRect(stemX, tTop + barHeight, stemX + stemWidth, tTop + tHeight, paint);
            canvas.restore();

            float ballCx = startX + tWidth + gap + ballRadius + bx * density;
            float ballCy = baselineY - ballRadius + by * density;
            canvas.drawCircle(ballCx, ballCy, ballRadius, paint);
        }
    }
}
