package kz.rusya.chess;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.Locale;

/** Язык, выбранный в игре. Напоминания и виджет живут без открытой страницы, поэтому он хранится и здесь. */
final class Words {
    private Words() { }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("words", Context.MODE_PRIVATE);
    }

    /** Пока игру не открывали, берём язык телефона: русский или английский. */
    static boolean english(Context c) {
        return "en".equals(prefs(c).getString("lang", "ru".equals(Locale.getDefault().getLanguage()) ? "ru" : "en"));
    }

    static String pick(Context c, String ru, String en) {
        return english(c) ? en : ru;
    }

    /** Страница сообщает язык при каждом запуске. Напоминания и виджет меняем, только если он другой. */
    static void set(Context c, String lang) {
        if (!"ru".equals(lang) && !"en".equals(lang) || lang.equals(prefs(c).getString("lang", ""))) return;
        prefs(c).edit().putString("lang", lang).commit();
        Invite.channel(c);
        DailyWidget.draw(c);
    }
}
