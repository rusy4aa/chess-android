package kz.rusya.chess;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.AtomicFile;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Единственный экран. На рабочем столе он виден через входы из манифеста: у каждой темы своя иконка. */
public class Screen extends Activity {
    // Свой https-адрес вместо file://: иначе браузер не даст загрузить движок и данные
    private static final String HOST = "chess.app.local";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final String AUTHOR = "https://github.com/rusy4aa";
    private static final int SAVE = 2, OPEN = 3, MAX_FILE = 8 << 20, ICONS = 23;
    /** Вторая копия прогресса пишется по очереди и не задерживает игру. */
    private static final ExecutorService DISK = Executors.newSingleThreadExecutor();
    private WebView web;
    private boolean shown, gone, awake, checking;
    /** intro: запуск со значка, страница покажет заставку. held: системная заставка ждёт первый кадр нашей, covered: цвета панелей меняем позже. */
    private volatile boolean intro, held, covered;
    private volatile String startAt = "", toSave;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Invite.channel(this);
        if (state == null) readStart(getIntent());
        // У напоминания и виджета действия MAIN нет, у восстановленного экрана есть state
        intro = held = covered = state == null && Intent.ACTION_MAIN.equals(getIntent().getAction());
        open();
        if (intro) holdSplash();
        web.loadUrl(HOME);
    }

    private void open() {
        web = new WebView(this);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        // Разрешение на интернет нужно только классу Update, сама страница в сеть не ходит, как и раньше
        s.setBlockNetworkLoads(true);
        zoomText();
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bridge(), "Phone");
        setContentView(web);
        paint(getPreferences(MODE_PRIVATE).getInt("bg", 0xFF101214), getPreferences(MODE_PRIVATE).getBoolean("light", false));
    }

    /** Пока страница не нарисовала первый кадр, на экране остаётся системная заставка со значком: без этого значок мигнул бы. */
    private void holdSplash() {
        View all = getWindow().getDecorView();
        web.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (held) return false;
                web.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
        // Страница не ответила: показываем экран как есть
        all.postDelayed(this::release, 1500);
        all.postDelayed(this::uncover, 5000);
    }

    private void release() {
        if (!held) return;
        held = false;
        web.invalidate();
    }

    private void uncover() {
        release();
        if (!covered) return;
        covered = false;
        paint(getPreferences(MODE_PRIVATE).getInt("bg", 0xFF101214), getPreferences(MODE_PRIVATE).getBoolean("light", false));
    }

    /**
     * Система остановила браузер внутри приложения, обычно из-за нехватки памяти. Без этого закрылось бы всё приложение.
     * Ставим новый, а страницу открываем, только когда приложение на экране: иначе память кончится снова.
     */
    private void reopen(WebView dead) {
        if (dead != web) return;
        intro = held = covered = false;
        Log.w("chess", "web process gone");
        if (awake) startAt = "game";
        awake = false;
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ((ViewGroup) dead.getParent()).removeView(dead);
        dead.destroy();
        open();
        if (shown) web.loadUrl(HOME);
        else gone = true;
    }

    /** Размер шрифта из настроек телефона. Больше 130% кнопки партии уже не вмещают. */
    private void zoomText() {
        web.getSettings().setTextZoom(Math.max(90, Math.min(130, Math.round(getResources().getConfiguration().fontScale * 100))));
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        zoomText();
    }

    /** Виджет просит открыть задачу дня. Возврат из списка недавних приложений эту просьбу не повторяет. */
    private void readStart(Intent i) {
        if ((i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0 && i.hasExtra("at")) startAt = i.getStringExtra("at");
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        readStart(i);
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        new Thread(() -> {
            String js = code == SAVE ? "onSaved(" + write(uri) + ")" : "onFile(" + read(uri) + ")";
            runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); });
        }).start();
    }

    private boolean write(Uri uri) {
        if (toSave == null) return false;
        try (OutputStream o = getContentResolver().openOutputStream(uri, "wt")) {
            o.write(toSave.getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | RuntimeException e) {
            Log.e("chess", "save", e);
            return false;
        }
    }

    /** Текст файла строкой JavaScript или null, если файл не читается или слишком велик. */
    private String read(Uri uri) {
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            byte[] part = new byte[65536];
            for (int n; (n = in.read(part)) > 0; ) {
                all.write(part, 0, n);
                if (all.size() > MAX_FILE) return "null";
            }
            return JSONObject.quote(all.toString("UTF-8"));
        } catch (IOException | RuntimeException e) {
            Log.e("chess", "open", e);
            return "null";
        }
    }

    private void pick(Intent i, int code, String fail) {
        runOnUiThread(() -> {
            try {
                startActivityForResult(i.addCategory(Intent.CATEGORY_OPENABLE), code);
            } catch (ActivityNotFoundException e) {
                web.evaluateJavascript(fail, null);
            }
        });
    }

    private void browse(String url) {
        runOnUiThread(() -> {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (ActivityNotFoundException e) {
                web.evaluateJavascript("onNoBrowser()", null);
            }
        });
    }

    private String version() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    private class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!HOST.equals(r.getUrl().getHost())) return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", null, null);
            String path = r.getUrl().getPath().substring(1);
            String type = path.endsWith(".html") ? "text/html" : path.endsWith(".css") ? "text/css" : path.endsWith(".js") ? "text/javascript"
                    : path.endsWith(".json") ? "application/json" : path.endsWith(".wasm") ? "application/wasm" : "application/octet-stream";
            try {
                return new WebResourceResponse(type, type.endsWith("wasm") ? null : "utf-8", getAssets().open(path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            reopen(v);
            return true;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        shown = true;
        web.onResume();
        if (gone) {
            gone = false;
            web.loadUrl(HOME);
            return;
        }
        web.evaluateJavascript("window.onPhone && onPhone()", null);
    }

    @Override
    protected void onPause() {
        shown = false;
        web.evaluateJavascript("window.onAway && onAway()", null);
        web.onPause();
        super.onPause();
    }

    /** Иконку меняем, когда приложение уже не на экране: лаунчер в этот миг перестраивает рабочий стол. */
    @Override
    protected void onStop() {
        super.onStop();
        int want = getPreferences(MODE_PRIVATE).getInt("icon", 0);
        // Сначала включаем новый вход, потом гасим старый: совсем без входа приложение пропало бы из списка
        enter(want, true);
        for (int i = 0; i < ICONS; i++) if (i != want) enter(i, false);
    }

    private void enter(int i, boolean on) {
        ComponentName c = new ComponentName(this, "kz.rusya.chess." + (i == 0 ? "MainActivity" : "Icon" + i));
        int now = getPackageManager().getComponentEnabledSetting(c);
        if (on == (now == PackageManager.COMPONENT_ENABLED_STATE_ENABLED || now == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && i == 0)) return;
        getPackageManager().setComponentEnabledSetting(c, on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack ? onBack() : false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        // Второй отказ система запоминает и больше не спрашивает: остаются только её настройки
        if (Build.VERSION.SDK_INT >= 33 && results.length > 0 && results[0] != PackageManager.PERMISSION_GRANTED
                && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) openSettings();
        web.evaluateJavascript("onPhone()", null);
    }

    private void openSettings() {
        startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
    }

    /** Фон и системные панели телефона в цвет темы. На светлой значки панелей тёмные. */
    private void paint(int bg, boolean light) {
        if (covered) {
            web.setBackgroundColor(0xFF101214);
            return;
        }
        web.setBackgroundColor(bg);
        getWindow().setNavigationBarColor(bg);
        getWindow().setStatusBarColor(bg);
        getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
    }

    private boolean allowed() {
        return getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    private class Bridge {
        @JavascriptInterface
        public String startAt() {
            String at = startAt;
            startAt = "";
            return at;
        }

        /** Показывать ли заставку. Отвечает «да» один раз за запуск. */
        @JavascriptInterface
        public boolean fresh() {
            boolean yes = intro;
            intro = false;
            return yes;
        }

        /** Середина всего экрана от верха страницы: там системная заставка держит значок. */
        @JavascriptInterface
        public double middle() {
            int[] at = new int[2];
            web.getLocationInWindow(at);
            return (getWindow().getDecorView().getHeight() / 2f - at[1]) / getResources().getDisplayMetrics().density;
        }

        @JavascriptInterface
        public void introShown() {
            runOnUiThread(() -> {
                // Кадр на холсте готов, но на экран попадёт чуть позже. Не дождались ответа — открываем так
                web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                    @Override
                    public void onComplete(long id) {
                        release();
                    }
                });
                web.postDelayed(Screen.this::release, 300);
            });
        }

        @JavascriptInterface
        public void introOver() {
            runOnUiThread(Screen.this::uncover);
        }

        @JavascriptInterface
        public void save(String name, String text) {
            toSave = text;
            pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(name.endsWith(".pgn") ? "application/x-chess-pgn" : "application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE, "onSaved(false)");
        }

        /** Вторая копия записи. AtomicFile оставляет прежний файл, если запись оборвалась. */
        @JavascriptInterface
        public void keep(String key, String text) {
            DISK.execute(() -> {
                AtomicFile f = copy(key);
                FileOutputStream o = null;
                try {
                    o = f.startWrite();
                    o.write(text.getBytes(StandardCharsets.UTF_8));
                    f.finishWrite(o);
                } catch (IOException e) {
                    Log.e("chess", "keep", e);
                    if (o != null) f.failWrite(o);
                }
            });
        }

        @JavascriptInterface
        public String kept(String key) {
            try {
                return DISK.submit(() -> hasCopy(key) ? new String(copy(key).readFully(), StandardCharsets.UTF_8) : null).get();
            } catch (Exception e) {
                Log.e("chess", "kept", e);
                return null;
            }
        }

        @JavascriptInterface
        public boolean hasCopy(String key) {
            return copy(key).getBaseFile().exists();
        }

        private AtomicFile copy(String key) {
            return new AtomicFile(new File(getFilesDir(), key.endsWith(".games") ? "games.json" : "progress.json"));
        }

        @JavascriptInterface
        public void open() {
            pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), OPEN, "onFile(null)");
        }

        @JavascriptInterface
        public void widget(String json) {
            DailyWidget.feed(Screen.this, json);
        }

        /** Язык игры для напоминаний и виджета. */
        @JavascriptInterface
        public void lang(String lang) {
            Words.set(Screen.this, lang);
        }

        @JavascriptInterface
        public void schedule(String json) {
            Invite.configure(Screen.this, json);
        }

        @JavascriptInterface
        public void theme(int rgb, boolean light) {
            int bg = 0xFF000000 | rgb;
            getPreferences(MODE_PRIVATE).edit().putInt("bg", bg).putBoolean("light", light).apply();
            runOnUiThread(() -> paint(bg, light));
        }

        @JavascriptInterface
        public void icon(int theme) {
            getPreferences(MODE_PRIVATE).edit().putInt("icon", theme >= 0 && theme < ICONS ? theme : 0).apply();
        }

        @JavascriptInterface
        public boolean notifyOk() {
            return allowed();
        }

        @JavascriptInterface
        public void askNotify() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && !allowed()) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
                else openSettings();
            });
        }

        /** Профиль разработчика в браузере телефона. Адрес постоянный. */
        @JavascriptInterface
        public void author() {
            browse(AUTHOR);
        }

        /** Есть ли новая версия. Ответ придёт в onUpdate(state, info), второй запрос поверх первого не отправляем. */
        @JavascriptInterface
        public void checkUpdate() {
            runOnUiThread(() -> {
                if (checking) return;
                checking = true;
                String mine = version();
                new Thread(() -> {
                    String js = "window.onUpdate&&onUpdate(" + Update.check(mine) + ")";
                    runOnUiThread(() -> {
                        checking = false;
                        if (!isDestroyed()) web.evaluateJavascript(js, null);
                    });
                }).start();
            });
        }

        /** Страница последнего выпуска. Адрес постоянный, из ответа сети его не берём. */
        @JavascriptInterface
        public void openUpdate() {
            browse(Update.PAGE);
        }

        @JavascriptInterface
        public void test() {
            if (allowed()) Invite.show(Screen.this);
            else askNotify();
        }

        @JavascriptInterface
        public void keepOn(boolean on) {
            runOnUiThread(() -> {
                awake = on;
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
}
