<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <b>Русский</b> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <a href="README.en.md">English</a><br>
<sub>Chess for Android, in English and Russian</sub>
</p>

<p align="center">
<img src="screenshots/01-oblozhka.webp" width="100%" align="top" alt="Шахматы, бесплатная игра для Android. На доске загорается ход «Бриллиант»">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/02-skachat.webp" width="100%" align="top" alt="Скачать APK, 2 МБ"></a>
<img src="screenshots/03-glavnoe.webp" width="100%" align="top" alt="Бесплатно, без рекламы и покупок. Играть можно без интернета. Весь код лежит на GitHub. Без регистрации">
<img src="screenshots/04-trener.webp" width="100%" align="top" alt="Тренер показывает сильный ход и объясняет его, соперник отвечает репликой">
<img src="screenshots/05-hody.webp" width="100%" align="top" alt="Анимации ходов: Бриллиант, Сильный, Лучший, Хороший, По теории, Единственный, Сомнительный, Ошибка, Зевок и шах">
<img src="screenshots/06-soperniki.webp" width="100%" align="top" alt="Десять соперников: от Гоши (300) до Гроссмейстера Ноль (3000) и Двойник, равный Вам">
<img src="screenshots/07-uchyoba.webp" width="100%" align="top" alt="37 уроков, 6354 задачи, 26 вариантов дебютов и 10 эндшпилей">
<img src="screenshots/08-razbor.webp" width="100%" align="top" alt="Разбор партии: точность, график и главные моменты">
<img src="screenshots/09-temy.webp" width="100%" align="top" alt="Девять тем: Обсидиан, Киото, Шалфей, Уголь, Вереск, Карта, Полночь, Графит, Предгорье. Четыре набора фигур">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/10-final.webp" width="100%" align="top" alt="Скачать APK. Android 8.0 и новее"></a>
</p>

<p align="center">
<a href="#установка">Как установить</a> · <a href="CHANGELOG.md">Что нового в 1.3.1</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Сообщить об ошибке</a> · <a href="ARCHITECTURE.md">Как устроена игра</a> · <a href="THIRD_PARTY.md">Лицензии</a>
</p>

## Интернет

Играть можно без него. Он нужен только для проверки новой версии, её можно выключить в настройках. О Вас игра ничего не отправляет.

## Установка

1. [Скачайте APK](https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk) и откройте его на телефоне.
2. Если Android спросит, разрешите установку.

Нужен Android 8.0 или новее. Обновление ставьте поверх старой версии, тогда прогресс сохранится.

## Лицензия

Код открыт под [GPL v3](LICENSE). Движок, задачи, шрифт и звуки: [THIRD_PARTY.md](THIRD_PARTY.md).

<details>
<summary><b>Как собрать игру самому</b></summary>

Экраны написаны на HTML, CSS и JavaScript без библиотек, вокруг них небольшая оболочка на Java. Gradle и Android Studio не понадобятся. Скрипт сборки работает в Windows, через PowerShell.

1. Создайте рядом с `build.ps1` папку `sdk`:

   | Путь | Что положить |
   |---|---|
   | `sdk\jdk` | JDK |
   | `sdk\build-tools` | Android SDK Build-Tools |
   | `sdk\android.jar` | `android.jar` из Android SDK Platform 34 |

2. Создайте свой ключ. Команда спросит пароль, этот же пароль запишите одной строкой в `keystore\pass.txt`:

   ```powershell
   mkdir keystore
   sdk\jdk\bin\keytool.exe -genkeypair -keystore keystore\chess.keystore -alias chess -keyalg RSA -keysize 2048 -validity 10000
   ```

3. В `build.ps1` замените значение `$print` отпечатком SHA-256 своего ключа, строчными буквами и без двоеточий. Отпечаток покажет `keytool -list -v -keystore keystore\chess.keystore`.
4. Запустите `powershell -ExecutionPolicy Bypass -File build.ps1`.

Ключ и пароль никому не показывайте. APK с Вашим ключом не встанет поверх версии, скачанной отсюда: её придётся удалить вместе с прогрессом.

Тесты правил и логики запускаются в Node.js: `node --test test/*.test.js`. Остальные файлы в `test` проверяют экраны в браузере через Playwright.

</details>
