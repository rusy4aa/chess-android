[Русский](ARCHITECTURE.md) · **English**

# How the game works

The screens are written in HTML, CSS and JavaScript with no libraries and run in a WebView. A small Java shell around them serves the files, keeps a second copy of the progress, and shows reminders and the widget. Moves are calculated by Stockfish compiled to WebAssembly.

Everything you need to play is inside the APK. The game goes online only to look up the latest version number on GitHub.

```mermaid
flowchart TB
  subgraph java["Android, Java"]
    Screen["Screen<br>the only activity"]
    Invite["Invite<br>reminders"]
    Widget["DailyWidget<br>daily puzzle widget"]
    Update["Update<br>new version check"]
    Files[("App files<br>second copy of progress")]
  end
  subgraph web["WebView, JavaScript"]
    UI["app.js, more.js<br>screens and the game"]
    Logic["chess.js, coach.js, logic.js<br>rules, move review, rating"]
    Store[("localStorage<br>progress and games")]
    Engine["engine.js<br>request queue"]
  end
  Worker["Web Worker<br>Stockfish.js, WebAssembly"]
  GitHub(["GitHub<br>latest version number"])
  Screen -- "page from assets" --> UI
  UI -- "Phone object" --> Screen
  Screen --> Files
  Screen --> Invite
  Screen --> Widget
  Screen --> Update
  Update -- "at most once a day" --> GitHub
  UI --> Logic
  UI --> Store
  UI --> Engine
  Engine -- "UCI commands" --> Worker
```

## Java shell

The code is in `app/java/kz/rusya/chess`.

| File | What it does |
|---|---|
| `Screen.java` | The only activity: WebView, file serving, the `Phone` bridge, system bar colours, an icon to match the theme |
| `Invite.java` | Invitations to play at a random time within the window the player chose, up to three a day |
| `DailyWidget.java` | The daily puzzle widget. The game hands it puzzles for 30 days ahead, so it changes even if the app is not opened |
| `Update.java` | The new version check. The only place where the game goes online |
| `Words.java` | Language for reminders and the widget |

**The page.** The address `https://chess.app.local/` exists only inside the app. `Screen` intercepts requests to it and serves files from `assets`. With a `file://` address the WebView would not load the engine and the data. The page itself never goes online: network loading is off in the WebView, and navigation to any other address is blocked.

**The bridge.** The page calls methods of the `Phone` object: save or open a file, write the second copy of the progress, set up reminders, update the widget, check for a new version, keep the screen on during a game. In return the shell calls functions of the page, such as `onBack`, `onAway`, `onFile` and `onUpdate`. In a regular browser there is no `Phone` object and the game runs without these features, which is how the tests run it.

**Low memory.** If the system kills the WebView process, `Screen` creates a new one and takes the player back to the game.

**New version check.** `Update` asks GitHub for the latest release and compares version numbers. The request names neither the player nor the phone model. From the answer the game reads the version number and up to three lines about what's new. The Update button opens the release page in a browser. Its address is written in the code and never taken from the answer. With no connection the game works as usual.

**Permissions.** Internet for the new version check, vibration, notifications, and start after reboot to restore reminders.

## JavaScript page

The code is in `app/assets`. There is no bundler: `index.html` loads the files in order.

| Files | What they do |
|---|---|
| `chess.js` | The rules. A position never changes: every move returns a new one |
| `coach.js` | Move review and the coach's explanations |
| `logic.js`, `quests.js` | Rating, PGN, weak spots, achievements, daily quests, backup validation |
| `engine.js` | Talking to the engine |
| `app.js`, `more.js` | Screens, the game itself, saving progress |
| `board.js`, `marks.js`, `feel.js` | The board, review animations, move feedback |
| `rivals.js`, `faces.js`, `signs.js` | The trail for choosing an opponent, portraits and signs of the opponents |
| `quips.js`, `quips-en.js` | What opponents say about your moves |
| `final.js` | The scene with the kings in the game result window |
| `themes.js`, `scenes.js`, `pieces.js` | Themes, backgrounds and pieces drawn in code |
| `i18n.js`, `lang.js`, `en-*.js` | Language. The Russian string is the key, English strings are in dictionaries |
| `start.js` | Startup: loads puzzles, openings and lessons, then the engine |
| `*.json` | Puzzles, openings and lessons |

`chess.js`, `coach.js`, `logic.js` and `quests.js` never touch the screen, so their tests run in Node.js.

## Engine

`engine.js` runs Stockfish.js in a separate thread (Web Worker) and talks to it with UCI commands.

- Requests wait in one queue, and only one search runs at a time.
- Leaving a game cancels the search, and its answer is discarded.
- If the engine is silent for 20 seconds or crashes, it is shut down and the request is retried once with a new one.
- Every move of a game is judged from the two best lines, usually 450 ms per position.

Opponents rated 1320 and above use Stockfish's own strength limit (`UCI_Elo`), and the strongest one plays without a limit. Below 1320 the game picks the move itself: it takes up to 12 lines at a low depth and chooses among them at random, favouring the better ones. The lower the rating, the more often it goes wrong.

## Where progress is stored

Games and progress stay on the phone. The game has no server of its own.

1. The main record is in `localStorage`: `chess.v1` with progress and settings, `chess.v1.games` with up to 500 recent games.
2. A second copy goes to the app files `progress.json` and `games.json` through `AtomicFile`: if a write is interrupted, the previous file survives.
3. Every save has a number. On startup the game takes the newer record, and if the main one is missing or damaged, it restores the second copy.

**Backup file.** Settings, More, Progress backup saves a JSON file to a folder the player chooses. On restore the file is checked: data types, no markup, games that follow the rules. Progress is replaced as a whole, and if that fails, it stays as it was.

`allowBackup` is on in the manifest: Android may include the app's data in the phone's own backup if its owner has turned that on.

## Build and tests

`build.ps1` builds the APK without Gradle: `aapt2`, `javac`, `d8`, `zipalign`, `apksigner`. The steps are in the [README](README.en.md), under “How to build it yourself”.

```
node --test test/*.test.js
```

These cover the rules, the coach, the logic, lessons, quests and notifications. The other files in `test` check the screens with Playwright.

## Limitations

- Android 8.0 or later, portrait only.
- Needs a working Android System WebView with WebAssembly support.
- No online play: only against the computer or two players on one phone.
- The build script is made for Windows and PowerShell.
