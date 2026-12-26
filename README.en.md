<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <a href="README.md">Русский</a> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <b>English</b>
</p>

<p align="center">
<img src="screenshots/en/cover.webp" width="100%" alt="Chess for Android. Offline, no ads">
</p>

<p align="center">
<a href="https://github.com/rusy4aa/chess-android/releases/download/v1.0/shahmaty-1.0.apk"><img src="screenshots/en/download.png" width="420" alt="Download APK. Android 8.0 or later, 2 MB"></a>
</p>

<p align="center">
Games against the computer, puzzles, lessons and a review of every game.<br>
In English and Russian. No ads, no sign-up, no data collection.
</p>

<p align="center">
<a href="#installation">How to install</a> · <a href="ARCHITECTURE.en.md">How the game works</a> · <a href="CHANGELOG.md">Changelog</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Report a bug</a> · <a href="THIRD_PARTY.md">Third-party materials and licenses</a>
</p>

<p align="center">
<img src="screenshots/en/3-razbor.webp" width="99%" alt="Game review: a brilliant move, accuracy and key moments">
</p>

<p align="center">
<img src="screenshots/en/1-igrat.webp" width="49%" alt="Play screen with ten opponents">
<img src="screenshots/en/2-sovet.webp" width="49%" alt="A game: the coach suggests a move with an arrow and explains it">
<img src="screenshots/en/4-zadachi.webp" width="49%" alt="A puzzle: find the best move">
<img src="screenshots/en/5-uroki.webp" width="49%" alt="List of lessons, 14 of 37 completed">
</p>

<p align="center">
<img src="screenshots/en/6-dvizhenie.gif" width="99%" alt="Recording: the launch intro and a checkmate on the board">
</p>

## Four piece sets

<img src="screenshots/en/figury.webp" width="100%" alt="Piece sets: Silhouette, Samurai, Guard, Gothic">

## Six themes

<img src="screenshots/en/temy.webp" width="100%" alt="Themes: Rosewood, Charcoal, Sky, Sand, Garden, Midnight">

## Features

- **Opponents.** Nine, rated 300 to 3000, and one more that adapts to your rating. Two people can also play on one phone. Games can be timed or untimed.
- **Game review.** Every move is rated and explained, with accuracy, a graph, key moments and weak spots. You can import your own game as PGN.
- **Puzzles.** 6354 puzzles in 25 themes, a daily puzzle, a timed mode and practice on your mistakes.
- **Learning.** 37 lessons, 26 lines in 12 openings and 10 endgame drills.
- **Looks.** Six themes and four piece sets: Silhouette, Samurai, Guard and Gothic.
- **More.** A home screen widget with the daily puzzle, reminders, and a backup of your progress to a file.

App language: English or Russian. Choose it on first launch and change it later in the settings.

## Installation

You need Android 8.0 or later.

1. Download the `.apk` file from the [latest release](../../releases/latest).
2. Open it on your phone. If Android asks, allow installation from this source.
3. Tap Install.

Install a new version over the old one without deleting it, and your progress will be kept. To be safe, make a backup first: Settings, More, Progress backup.

The app does not request internet access. It only needs vibration, notifications, and starting after a reboot to restore reminders.

## License

The app's code is released under the [GNU GPL v3](LICENSE). The Stockfish.js engine is also under GPL v3. Other materials have their own terms, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

<details>
<summary><b>Building from source</b></summary>

The interface is written in HTML, CSS and JavaScript without libraries and runs in a WebView inside a small Java shell. Gradle and Android Studio are not needed. The script is made for Windows and PowerShell.

1. Create an `sdk` folder next to `build.ps1`:

   | Path | What to put there |
   |---|---|
   | `sdk\jdk` | JDK |
   | `sdk\build-tools` | Android SDK Build-Tools |
   | `sdk\android.jar` | `android.jar` from Android SDK Platform 34 |

2. Create your own key. The command asks for a password. Save the same password as a single line in `keystore\pass.txt`:

   ```powershell
   mkdir keystore
   sdk\jdk\bin\keytool.exe -genkeypair -keystore keystore\chess.keystore -alias chess -keyalg RSA -keysize 2048 -validity 10000
   ```

3. In `build.ps1`, replace the value of `$print` with the SHA-256 fingerprint of your key, in lowercase and without colons. To see the fingerprint, run `keytool -list -v -keystore keystore\chess.keystore`.
4. Run `powershell -ExecutionPolicy Bypass -File build.ps1`.

Do not share the key or the password. An APK signed with your key will not install over a released version: the old one has to be removed first, together with its progress.

Logic tests need Node.js: `node --test test/*.test.js`. The other files in `test` are browser scenarios for Playwright.

</details>
