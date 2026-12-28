<p align="center">
<img src="screenshots/flag-ru.png" height="18" alt=""> <a href="README.md">Русский</a> &nbsp;·&nbsp; <img src="screenshots/flag-us.png" height="18" alt=""> <b>English</b>
</p>

<p align="center">
<img src="screenshots/en/01-oblozhka.webp" width="100%" align="top" alt="Chess, a free game for Android. A Brilliant move lights up on the board">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/en/02-skachat.webp" width="100%" align="top" alt="Download APK, 2 MB"></a>
<img src="screenshots/en/03-glavnoe.webp" width="100%" align="top" alt="Free, no ads or purchases. Play without internet. All the code is on GitHub. No sign-up">
<img src="screenshots/en/04-trener.webp" width="100%" align="top" alt="The coach shows a strong move and explains it, the opponent replies">
<img src="screenshots/en/05-hody.webp" width="100%" align="top" alt="Move animations: Brilliant, Great, Best, Good, Book, Forced, Dubious, Mistake, Blunder and check">
<img src="screenshots/en/06-soperniki.webp" width="100%" align="top" alt="Ten opponents: from Gosha (300) to Grandmaster Zero (3000), and the Double, who matches your level">
<img src="screenshots/en/07-uchyoba.webp" width="100%" align="top" alt="37 lessons, 6354 puzzles, 26 opening lines and 10 endgames">
<img src="screenshots/en/08-razbor.webp" width="100%" align="top" alt="Game review: accuracy, a graph and the key moments">
<img src="screenshots/en/09-temy.webp" width="100%" align="top" alt="Nine themes: Obsidian, Kyoto, Sage, Charcoal, Heather, Map, Midnight, Graphite, Foothills. Four piece sets">
<a href="https://github.com/rusy4aa/chess-android/releases/latest/download/shahmaty.apk"><img src="screenshots/en/10-final.webp" width="100%" align="top" alt="Download APK. Android 8.0 or later"></a>
</p>

<p align="center">
<a href="#installation">How to install</a> · <a href="CHANGELOG.md">What's new in 1.3.1</a><br>
<a href="https://github.com/rusy4aa/chess-android/issues">Report a bug</a> · <a href="ARCHITECTURE.en.md">How the game works</a> · <a href="THIRD_PARTY.md">Licenses</a>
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
