<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <b>Русский</b> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <a href="README.en.md">English</a><br>
<sub>Offline chess for Android, in English and Russian</sub>
</p>

<p align="center">
<img src="screenshots/cover.webp" width="100%" alt="Шахматы для Android. Без интернета и рекламы">
</p>

<p align="center">
<a href="https://github.com/rusy4aa/chess-android/releases/download/v1.0/shahmaty-1.0.apk"><img src="screenshots/download.png" width="420" alt="Скачать APK. Android 8.0 и новее, 2 МБ"></a>
</p>

<p align="center">
Партии с компьютером, задачи, уроки и разбор каждой партии.<br>
На русском и английском. Без рекламы, регистрации и сбора данных.
</p>

<p align="center">
<a href="#установка">Как установить</a> · <a href="ARCHITECTURE.md">Как устроена игра</a> · <a href="CHANGELOG.md">История версий</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Сообщить об ошибке</a> · <a href="THIRD_PARTY.md">Чужие материалы и лицензии</a>
</p>

<p align="center">
<img src="screenshots/3-razbor.webp" width="99%" alt="Разбор партии: блестящий ход, точность и ключевые моменты">
</p>

<p align="center">
<img src="screenshots/1-igrat.webp" width="49%" alt="Экран «Играть»: десять соперников">
<img src="screenshots/2-sovet.webp" width="49%" alt="Партия: тренер советует ход стрелкой и объясняет его">
<img src="screenshots/4-zadachi.webp" width="49%" alt="Задача: найдите лучший ход">
<img src="screenshots/5-uroki.webp" width="49%" alt="Список уроков, пройдено 14 из 37">
</p>

<p align="center">
<img src="screenshots/6-dvizhenie.gif" width="99%" alt="Запись: заставка при запуске и мат на доске">
</p>

## Четыре набора фигур

<img src="screenshots/figury.webp" width="100%" alt="Наборы фигур: «Силуэт», «Самурай», «Стража», «Готика»">

## Шесть тем

<img src="screenshots/temy.webp" width="100%" alt="Темы: «Палисандр», «Уголь», «Небо», «Песок», «Сад», «Полночь»">

## Возможности

- **Соперники.** Девять, от 300 до 3000, и ещё один, который подстраивается под Ваш рейтинг. Можно играть вдвоём на одном телефоне, с часами и без.
- **Разбор партии.** Оценка каждого хода с объяснением, точность, график, ключевые моменты, слабые места. Свою партию можно загрузить в формате PGN.
- **Задачи.** 6354 задачи на 25 тем, задача дня, режим на время и повторение ошибок.
- **Обучение.** 37 уроков, 26 вариантов в 12 дебютах, 10 учебных эндшпилей.
- **Оформление.** Шесть тем и четыре набора фигур: «Силуэт», «Самурай», «Стража», «Готика».
- **Ещё.** Виджет с задачей дня, напоминания, копия прогресса в файл.

Язык приложения: русский или английский. Его можно выбрать при первом запуске и сменить в настройках.

## Установка

Нужен Android 8.0 или новее.

1. Скачайте файл `.apk` со страницы [последнего выпуска](../../releases/latest).
2. Откройте его на телефоне. Если Android спросит, разрешите установку из этого источника.
3. Нажмите «Установить».

Новую версию ставьте поверх старой, не удаляя её: тогда прогресс сохранится. На всякий случай сделайте копию: «Настройки», «Ещё», «Копия прогресса».

Приложение не запрашивает доступ в интернет. Ему нужны только вибрация, уведомления и запуск после перезагрузки, чтобы восстановить напоминания.

## Лицензия

Код приложения распространяется по [GNU GPL v3](LICENSE). Движок Stockfish.js тоже под GPL v3, у остальных материалов свои условия: [THIRD_PARTY.md](THIRD_PARTY.md).

<details>
<summary><b>Сборка из исходников</b></summary>

Интерфейс написан на HTML, CSS и JavaScript без библиотек и показывается в WebView, вокруг него небольшая оболочка на Java. Gradle и Android Studio не нужны, скрипт рассчитан на Windows и PowerShell.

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

Ключ и пароль никому не передавайте. APK с Вашим ключом не встанет поверх версии из выпусков: прежнюю придётся удалить вместе с прогрессом.

Тесты логики, нужен Node.js: `node --test test/*.test.js`. Остальные файлы в `test` — сценарии для браузера на Playwright.

</details>
