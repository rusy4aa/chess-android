<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <a href="README.md">Русский</a> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <b>English</b>
</p>

<p align="center">
<img src="screenshots/en/cover.webp" width="100%" alt="Chess for Android. No internet needed to play">
</p>

<p align="center">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/en/download.png" width="420" alt="Download APK. Android 8.0 or later, 2 MB"></a>
</p>

<p align="center">
Play the computer or a friend, solve puzzles, review your games.<br>
No ads, no sign-up.
</p>

<p align="center">
<a href="#installation">How to install</a> · <a href="CHANGELOG.md">What's new in 1.2.1</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Report a bug</a> · <a href="ARCHITECTURE.en.md">How the game works</a> · <a href="THIRD_PARTY.md">Licenses</a>
</p>

## The game in 40 seconds

<p align="center">
<img src="screenshots/en/demo.webp" width="400" alt="Screen recording: choosing an opponent, coach advice, a brilliant move, the review, a puzzle and a lesson"><br>
<sub>A recording of the real game</sub>
</p>

## What is in the game

<p align="center">
<img src="screenshots/en/soperniki.webp" width="375" alt="10 opponents, from 300 to 3000">
<img src="screenshots/en/ocenki.webp" width="375" alt="Every move rated: Brilliant, Great, Blunder">
<img src="screenshots/en/otchet.webp" width="375" alt="Game report: accuracy, graph and key moments">
<img src="screenshots/en/trener.webp" width="375" alt="Coach advice: a move and the reason">
<img src="screenshots/en/zadachi.webp" width="375" alt="6354 puzzles in 25 themes">
<img src="screenshots/en/uroki.webp" width="375" alt="37 lessons, 26 opening lines and 10 endgames">
<img src="screenshots/en/itog.webp" width="375" alt="A scene at the end: win, draw, loss">
<img src="screenshots/en/figury.webp" width="375" alt="Piece sets: Silhouette, Samurai, Guard, Gothic">
<img src="screenshots/en/temy.webp" width="375" alt="Themes: Charcoal, Rosewood, Midnight, Sky, Sand, Garden">
<img src="screenshots/en/internet.webp" width="375" alt="No internet needed to play. It is only used to check for updates">
</p>

## Internet

You can play without it. It is only used to check for a new version, and you can turn that off in the settings. The game sends nothing about you.

## Installation

1. [Download the APK](https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk) and open it on your phone.
2. If Android asks, allow the installation.

You need Android 8.0 or later. Install updates over the old version to keep your progress.

## License

The code is open under the [GPL v3](LICENSE). Engine, puzzles, font and sounds: [THIRD_PARTY.md](THIRD_PARTY.md).

<details>
<summary><b>How to build it yourself</b></summary>

The screens are written in HTML, CSS and JavaScript without libraries, inside a small Java shell. You don't need Gradle or Android Studio. The build script runs on Windows, in PowerShell.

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

Never share the key or the password. An APK signed with your key won't install over a version downloaded from here. You would have to remove that one first, along with its progress.

The rules and logic tests run in Node.js: `node --test test/*.test.js`. The other files in `test` check the screens in a browser with Playwright.

</details>
