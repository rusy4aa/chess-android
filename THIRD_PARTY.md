# Чужие материалы / Third-party materials

Игра собрана не с нуля: движок, задачи, шрифт и звуки сделали другие люди. Здесь записано, кто и на каких условиях. Тот же список есть в самой игре: «Настройки», «Ещё», «Лицензии».

The engine, puzzles, font and sounds were made by other people. This page lists who made them and on what terms. The same list is in the game: Settings, More, Licenses.

## Движок / Engine

**Stockfish.js 19**, © 2026 Chess.com, LLC. Лицензия GNU GPL v3, полный текст: [LICENSE](LICENSE) и `app/assets/licenses/GPL-3.0.txt`.

Сделан на основе [Stockfish](https://github.com/official-stockfish/Stockfish), © T. Romstad, M. Costalba, J. Kiiski, G. Linscott и другие авторы. Нейросеть: Chris Bao (sscg13).

| | |
|---|---|
| Файлы | `app/assets/stockfish-19-lite-single.js`, `app/assets/stockfish-19-lite-single.wasm` |
| Сборка | Пакет npm [`stockfish` 19.0.2](https://www.npmjs.com/package/stockfish/v/19.0.2), файлы взяты без изменений |
| Исходный код этой сборки | [nmrugg/stockfish.js, метка `v19.0.2`, коммит `6ab3d63`](https://github.com/nmrugg/stockfish.js/tree/6ab3d63f7fe06d609b113f1caff2eac039542843) («Publish 19.0.2») |
| Нейросеть | [`nn-61e7af4bb97d.nnue`](https://tests.stockfishchess.org/api/nn/nn-61e7af4bb97d.nnue) |
| Как собрать | Emscripten 6.0.9, `npm run build-single-lite`, подробности в README по ссылке выше |
| SHA-256 `.js` | `2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c` |
| SHA-256 `.wasm` | `ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de` |

Архив исходного кода движка лежит на странице выпуска рядом с APK.

## Данные / Data

| Что | Автор | Лицензия | Источник |
|---|---|---|---|
| Задачи, `puzzles.json` | Lichess | CC0 1.0 | [database.lichess.org](https://database.lichess.org) |
| Названия дебютов, `openings.json` (переведены на русский) и `openings-en.json` | Lichess | CC0 1.0 | [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) |

## Шрифт / Font

**Manrope**, © 2018 The Manrope Project Authors, [googlefonts/manrope](https://github.com/googlefonts/manrope). SIL Open Font License 1.1, текст: `app/assets/fonts/OFL-Manrope.txt`.

## Звуки / Sounds

Все по CC0 1.0, с сайта Freesound.

| Звук | Автор | Источник |
|---|---|---|
| Ход и превращение | Sheyvan | [475272](https://freesound.org/s/475272) |
| Взятие и шах | worthahep88 | [319213](https://freesound.org/s/319213) |
| Оценки ходов: маримба | sgossner | [373586](https://freesound.org/s/373586) |
| Оценки ходов: калимба | dvdfu | [536550](https://freesound.org/s/536550) |
| Оценки ходов: шкатулка | moodyfingers | [732943](https://freesound.org/s/732943) |
| Оценки ходов: стекло | Bricklover | [560768](https://freesound.org/s/560768) |

Фигуры, значки, уроки и тексты сделаны специально для этой игры.
