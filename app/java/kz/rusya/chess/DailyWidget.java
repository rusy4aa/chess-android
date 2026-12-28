package kz.rusya.chess;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Виджет «Задача дня». Приложение заранее передаёт задачи на месяц, поэтому виджет меняется и без запуска. */
public class DailyWidget extends AppWidgetProvider {
    private static final String MIDNIGHT = "midnight";
    private static final int CELL = 50;

    static void feed(Context c, String json) {
        prefs(c).edit().putString("data", json).apply();
        draw(c);
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        draw(c);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (MIDNIGHT.equals(i.getAction())) draw(c);
        else super.onReceive(c, i);
    }

    static void draw(Context c) {
        AppWidgetManager m = c.getSystemService(AppWidgetManager.class);
        ComponentName me = new ComponentName(c, DailyWidget.class);
        if (m == null || m.getAppWidgetIds(me).length == 0) return;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.daily);
        boolean en = Words.english(c);
        v.setTextViewText(R.id.title, en ? "Daily puzzle" : "Задача дня");
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        try {
            JSONObject all = new JSONObject(prefs(c).getString("data", "{}")), d = all.getJSONObject("days").getJSONObject(today);
            boolean white = "w".equals(d.getString("t")), solved = today.equals(all.optString("solved"));
            v.setImageViewBitmap(R.id.board, board(c, d.getString("b"), !white));
            v.setViewVisibility(R.id.board, View.VISIBLE);
            v.setTextViewText(R.id.text, (en ? (white ? "White" : "Black") + " to move\nRating " : (white ? "Белые" : "Чёрные") + " начинают\nСложность ") + d.getInt("r"));
            v.setTextViewText(R.id.state, solved ? en ? "Solved" : "Решена" : en ? "Solve" : "Решить");
        } catch (JSONException e) {
            // Приложение не открывали больше месяца или ещё ни разу
            v.setViewVisibility(R.id.board, View.GONE);
            v.setTextViewText(R.id.text, en ? "Open the app to get new puzzles" : "Откройте приложение, чтобы получить новые задачи");
            v.setTextViewText(R.id.state, en ? "Open" : "Открыть");
        }
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, 1,
                new Intent(c, Screen.class).setAction("daily").putExtra("at", "daily").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags));
        m.updateAppWidget(me, v);

        Calendar next = Calendar.getInstance();
        next.add(Calendar.DATE, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 5);
        c.getSystemService(AlarmManager.class).set(AlarmManager.RTC, next.getTimeInMillis(),
                PendingIntent.getBroadcast(c, 0, new Intent(c, DailyWidget.class).setAction(MIDNIGHT), flags));
    }

    private static Bitmap board(Context c, String cells, boolean flip) {
        Bitmap b = Bitmap.createBitmap(CELL * 8, CELL * 8, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint cell = new Paint(Paint.ANTI_ALIAS_FLAG);
        int in = CELL / 10;
        for (int i = 0; i < 64; i++) {
            int at = flip ? 63 - i : i, x = at % 8 * CELL, y = at / 8 * CELL;
            cell.setColor((at % 8 + at / 8) % 2 == 0 ? 0xFFB9BEC3 : 0xFF69737D);
            k.drawRect(x, y, x + CELL, y + CELL, cell);
            char p = cells.charAt(i);
            if (p == '.') continue;
            String name = (Character.isUpperCase(p) ? "pc_w" : "pc_b") + Character.toLowerCase(p);
            Drawable d = c.getDrawable(c.getResources().getIdentifier(name, "drawable", c.getPackageName()));
            d.setBounds(x + in, y + in, x + CELL - in, y + CELL - in);
            d.draw(k);
        }
        return b;
    }
}
