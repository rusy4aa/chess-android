<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <b>Русский</b> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <a href="README.en.md">English</a><br>
<sub>Offline chess for Android, in English and Russian</sub>
</p>

<p align="center">
<img src="screenshots/cover.webp" width="100%" alt="Шахматы для Android. Играйте без сети и рекламы">
</p>

<p align="center">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/download.png" width="420" alt="Скачать APK. Android 8.0 и новее, 2 МБ"></a>
</p>

<p align="center">
Играйте с компьютером или вдвоём, решайте задачи, разбирайте свои партии.<br>
Без рекламы и регистрации.
</p>

<p align="center">
<a href="#установка">Как установить</a> · <a href="CHANGELOG.md">Что нового в 1.2.1</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Сообщить об ошибке</a> · <a href="ARCHITECTURE.md">Как устроена игра</a> · <a href="THIRD_PARTY.md">Лицензии</a>
</p>

## Игра за 40 секунд

<p align="center">
<img src="screenshots/demo.webp" width="400" alt="Запись экрана: выбор соперника, совет тренера, блестящий ход, отчёт, задача и урок"><br>
<sub>Запись настоящей игры</sub>
</p>

## Что есть в игре

<p align="center">
<img src="screenshots/soperniki.webp" width="375" alt="10 соперников, от 300 до 3000">
<img src="screenshots/ocenki.webp" width="375" alt="Оценка каждого хода: «Бриллиант», «Сильный», «Зевок»">
<img src="screenshots/otchet.webp" width="375" alt="Отчёт о партии: точность, график и ключевые моменты">
<img src="screenshots/trener.webp" width="375" alt="Совет тренера: ход и объяснение">
<img src="screenshots/zadachi.webp" width="375" alt="6354 задачи по 25 темам">
<img src="screenshots/uroki.webp" width="375" alt="37 уроков, 26 вариантов дебютов и 10 эндшпилей">
<img src="screenshots/itog.webp" width="375" alt="Сценка в конце партии: победа, ничья, поражение">
<img src="screenshots/figury.webp" width="375" alt="Наборы фигур: «Силуэт», «Самурай», «Стража», «Готика»">
<img src="screenshots/temy.webp" width="375" alt="Темы: «Уголь», «Палисандр», «Полночь», «Небо», «Песок», «Сад»">
<img src="screenshots/internet.webp" width="375" alt="Игра работает без сети. Интернет нужен только для проверки обновлений">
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
