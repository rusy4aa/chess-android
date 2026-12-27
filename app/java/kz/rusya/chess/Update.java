package kz.rusya.chess;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Проверка новой версии. Это единственный выход игры в интернет: читаем описание последнего выпуска и ничего о себе не сообщаем. */
class Update {
    static final String PAGE = "https://github.com/rusy4aa/chess-android/releases/latest";
    private static final String API = "https://api.github.com/repos/rusy4aa/chess-android/releases/latest", APK = "shahmaty.apk";
    private static final int WAIT = 10000, MAX = 512 << 10, LINES = 3, LONG = 90;

    /** Аргументы для onUpdate: 'new' с описанием, 'same' или 'off', если узнать не удалось. */
    static String check(String mine) {
        try {
            return compare(load(), mine);
        } catch (IOException | JSONException | RuntimeException e) {
            return "'off'";
        }
    }

    private static String load() throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(API).openConnection();
        try {
            c.setConnectTimeout(WAIT);
            c.setReadTimeout(WAIT);
            c.setUseCaches(false);
            c.setRequestProperty("Accept", "application/vnd.github+json");
            // Обычная подпись запроса называет модель телефона и версию Android, поэтому ставим свою
            c.setRequestProperty("User-Agent", "chess-android");
            if (c.getResponseCode() != 200) throw new IOException("code " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream all = new ByteArrayOutputStream();
                byte[] part = new byte[8192];
                for (int n; (n = in.read(part)) > 0; ) {
                    all.write(part, 0, n);
                    if (all.size() > MAX) throw new IOException("too long");
                }
                return all.toString("UTF-8");
            }
        } finally {
            c.disconnect();
        }
    }

    static String compare(String json, String mine) throws JSONException {
        JSONObject last = new JSONObject(json);
        String v = last.getString("tag_name").replaceFirst("^v", "");
        if (!v.matches("\\d{1,4}(\\.\\d{1,4}){0,3}")) return "'off'";
        // Выпуск уже создан, а файл игры ещё не приложен: звать рано
        if (!newer(v, mine) || !hasApk(last.getJSONArray("assets"))) return "'same'";
        String text = last.isNull("body") ? "" : last.getString("body");
        return "'new'," + new JSONObject().put("v", v).put("ru", lines(text, "Новое:")).put("en", lines(text, "New:"));
    }

    private static boolean hasApk(JSONArray files) throws JSONException {
        for (int i = 0; i < files.length(); i++) if (APK.equals(files.getJSONObject(i).getString("name"))) return true;
        return false;
    }

    /** По числам, а не по буквам: 1.10 новее, чем 1.9. */
    static boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < Math.max(x.length, y.length); i++) {
            int p = i < x.length ? Integer.parseInt(x[i]) : 0, q = i < y.length ? Integer.parseInt(y[i]) : 0;
            if (p != q) return p > q;
        }
        return false;
    }

    /** Первые пункты списка под заголовком. Слишком длинные пропускаем: обрезанная строка хуже, чем никакой. */
    static JSONArray lines(String text, String head) {
        JSONArray out = new JSONArray();
        boolean on = false;
        for (String s : text.split("\\r?\\n")) {
            s = s.trim();
            if (s.equals(head)) on = true;
            else if (on && s.matches("[-*] .+")) {
                s = s.substring(2).replaceAll("[`*]", "").trim();
                if (!s.isEmpty() && s.length() <= LONG && out.length() < LINES) out.put(s);
            } else if (on && !s.isEmpty()) break;
        }
        return out;
    }
}
