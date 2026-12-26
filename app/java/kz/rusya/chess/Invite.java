package kz.rusya.chess;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Random;

/** Приглашения сыграть в случайное время. Окно «с — до» делится на равные части, в каждой одно приглашение. */
public class Invite extends BroadcastReceiver {
    private static final String RING = "ring", CHANNEL = "invite";
    private static final int MAX = 3;
    private static final Random RND = new Random();
    private static final String[][] TEXTS = {
        {"Давай разомнём мозг!", "Одна партия, и голова снова свежая."},
        {"Пешки скучают", "Они готовы идти только вперёд. А Вы?"},
        {"Ваш ход!", "Соперники расставили фигуры и ждут."},
        {"Пять минут на шахматы?", "Задача дня решается быстрее, чем остывает чай."},
        {"Конь застоялся", "Выведите его на f3, он будет рад."},
        {"Найдёте мат?", "Новая задача дня уже на доске."},
        {"Разминка для ума", "Решите пару задач и продлите серию дней."},
        {"Король зовёт на совет", "Без Вас рокировку никто не сделает."},
        {"Сыграем?", "Может, сегодня получится блестящий ход."},
    };
    /** Те же приглашения по-английски, в том же порядке. */
    private static final String[][] TEXTS_EN = {
        {"Time to wake up your brain", "One game and your head feels fresh again."},
        {"The pawns are bored", "They only know how to go forward. How about you?"},
        {"Your move", "Your opponents have set up the pieces and are waiting."},
        {"Five minutes for chess?", "The daily puzzle is quicker than a cup of tea cooling down."},
        {"Your knight is restless", "Take it to f3, it will be glad."},
        {"Can you find the mate?", "A new daily puzzle is on the board."},
        {"A warm-up for the mind", "Solve a couple of puzzles and keep your streak going."},
        {"The king is calling a council", "Nobody can castle without you."},
        {"Shall we play?", "Today might bring a brilliant move."},
    };

    static void channel(Context c) {
        c.getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel(CHANNEL, Words.pick(c, "Приглашения сыграть", "Invitations to play"), NotificationManager.IMPORTANCE_DEFAULT));
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("invite", Context.MODE_PRIVATE);
    }

    /** Пересчитываем время, только если настройки изменились: иначе каждый запуск сдвигал бы приглашение. */
    static void configure(Context c, String json) {
        if (json.equals(prefs(c).getString("set", ""))) return;
        prefs(c).edit().putString("set", json).commit();
        for (int k = 0; k < MAX; k++) plan(c, k, false);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        channel(c);
        if (RING.equals(i.getAction())) {
            show(c);
            plan(c, i.getIntExtra("slot", 0), true);
        } else {
            for (int k = 0; k < MAX; k++) plan(c, k, false);
        }
    }

    /** Ближайшее случайное время части slot; tomorrow — сегодняшнее приглашение уже показано. */
    private static void plan(Context c, int slot, boolean tomorrow) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, slot, new Intent(c, Invite.class).setAction(RING).putExtra("slot", slot), flags());
        am.cancel(p);
        try {
            JSONObject s = new JSONObject(prefs(c).getString("set", "{}"));
            int times = Math.min(MAX, s.optInt("times", 1));
            if (!s.optBoolean("on") || slot >= times) return;
            int from = s.getInt("from") * 60, part = (s.getInt("to") * 60 - from) / times;
            int start = from + part * slot, end = start + part;
            Calendar now = Calendar.getInstance();
            int minute = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE) + 1;
            if (minute >= end) tomorrow = true;
            if (!tomorrow) start = Math.max(start, minute);
            int at = start + RND.nextInt(Math.max(1, end - start));
            Calendar t = Calendar.getInstance();
            if (tomorrow) t.add(Calendar.DAY_OF_YEAR, 1);
            t.set(Calendar.HOUR_OF_DAY, at / 60);
            t.set(Calendar.MINUTE, at % 60);
            t.set(Calendar.SECOND, 0);
            // Точность до минуты не нужна, поэтому обходимся без права на точные будильники
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), p);
        } catch (JSONException e) {
            Log.w("Chess", "plan", e);
        }
    }

    static void show(Context c) {
        int last = prefs(c).getInt("last", -1), k = RND.nextInt(TEXTS.length);
        if (k == last) k = (k + 1) % TEXTS.length;
        prefs(c).edit().putInt("last", k).apply();
        String[] text = (Words.english(c) ? TEXTS_EN : TEXTS)[k];
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, Screen.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags());
        c.getSystemService(NotificationManager.class).notify(1, new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_note).setColor(0xFFCABB6E).setContentTitle(text[0]).setContentText(text[1])
                .setContentIntent(open).setAutoCancel(true).build());
    }

    private static int flags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    }
}
