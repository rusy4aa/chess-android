// Экраны приложения «Шахматы»
const C = Chess, Q = Quests, $ = s => document.querySelector(s);
const view = $('#view'), tabs = $('#tabs'), sheet = $('#sheet');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const of = (a, b) => T('{a} из {b}', { a, b });
const onDay = d => new Date(d).toLocaleDateString(I18N.lang, { day: 'numeric', month: 'long' });
const wait = ms => new Promise(r => setTimeout(r, ms));

const DEV = 'rusy4aa', VERSION = '1.3.1';

// ── Состояние ────────────────────────────────────────────
// Партии лежат отдельно: их много, а остальное сохраняется после каждого хода
const KEY = 'chess.v1', GAMES = KEY + '.games', MAX_GAMES = 500;
const EMPTY = {
  xp: 0, days: {}, today: null, daily: '', rush: 0, lessons: {}, games: [], current: null,
  elo: 800, hist: [800], own: [], lines: {}, medals: {}, stat: { ...Logic.STAT }, moved: false, strict: false, weekBonus: '', rep: {},
  upd: { day: '', seen: '', info: null }, // обновление: когда спрашивали, о какой версии уже сказали, что нашли
  nav: 0, // фигура на кнопке «Играть»
  heard: {}, // что соперники уже говорили
  puzzle: { rating: 800, solved: 0, failed: 0, debt: 0, seen: [], hist: [800], wrong: [] },
  // faces: куда вдвоём смотрят фигуры. 4 каждая сторона к своему игроку, 0 все вниз, к ходящему: 1 фигуры плавно, 2 фигуры сразу, 3 вся доска
  set: { look: 3, theme: Themes.BASE, pieces: 0, hints: true, last: true, chk: true, undo: true, taken: true, faces: 4, icon: true, bot: 'timur', side: 'w', duo: false, clock: 0, sound: true, vibro: true, anim: true, live: true, quips: true, bar: false, coords: true, remind: true, from: 10, to: 21, times: 1, news: true },
};
// Новичку первым предлагаем Лёву Без Щита. В старых записях и копиях без выбранного соперника остаётся прежний
const OLD = { ...EMPTY, set: { ...EMPTY.set, bot: 'lada', coords: false } };
// Хранилище может быть переполнено или недоступно: игра из-за этого останавливаться не должна
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { console.warn(e); return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { console.warn(e); return false; } },
  drop(k) { try { localStorage.removeItem(k); } catch (e) { console.warn(e); } },
};
// Вторая копия записей лежит файлами в памяти приложения, отдельно от хранилища браузера.
// Пишем её с задержкой: на ход уходит несколько сохранений подряд
const spare = {};
let spareTimer = 0;
function flushSpare() {
  clearTimeout(spareTimer);
  spareTimer = 0;
  for (const k in spare) { window.Phone?.keep?.(k, spare[k]); delete spare[k]; }
}
let rescued = false; // запись пропала или испорчена, прогресс поднят из второй копии
let newer = false; // вторая копия оказалась свежее записи
let rev = 0; // номер сохранения, растёт всегда, даже когда прогресс удалён
function kept(key) {
  try { return JSON.parse(window.Phone?.kept?.(key) || null); } catch (e) { console.warn(e); return null; }
}
function read(key, empty) {
  const raw = store.get(key);
  let v = null;
  try { v = JSON.parse(raw); } catch { store.set(key + '.broken', raw); }
  if (key === KEY) {
    // Браузер пишет на диск с задержкой в несколько секунд. Если приложение закрыли раньше, последние ходы есть только во второй копии
    const k = kept(key);
    rev = Math.max(v?.rev || 0, k?.rev || 0);
    newer = !!v && !!k && (k.rev || 0) > (v.rev || 0);
    if (newer) return k;
    if (!v && k) { rescued = true; return k; }
  } else if (newer || !v) {
    const k = kept(key);
    if (k) { rescued = rescued || !newer; return k; }
  }
  return v || empty;
}
// Новичок выбирает язык при первом входе. В прежних записях языка нет: игра была только на русском
EMPTY.set.lang = '';
OLD.set.lang = 'ru';
// Партии уже лежат отдельно. Пока это не удалось, они остаются в общей записи
let apart = true;
function load() {
  const s = { ...read(KEY, {}) }, was = Object.keys(s).length > 0;
  // До версии 1.3 партии лежали вместе со всем остальным. Старая запись уйдёт только после записи новой
  if (Array.isArray(s.games)) apart = store.set(GAMES, JSON.stringify(s.games));
  else s.games = read(GAMES, []);
  s.set = Logic.newLook(s.set);
  const got = Logic.mend(s, was ? OLD : EMPTY);
  got.games = got.games.filter(g => g && Array.isArray(g.moves) && Array.isArray(g.evals) && g.moves.length && g.evals.length > g.moves.length);
  return got;
}
let S = load(), full = false;
function put(key, data) {
  const text = JSON.stringify(data), ok = store.set(key, text);
  if (window.Phone) { spare[key] = text; spareTimer = spareTimer || setTimeout(flushSpare, 1500); }
  if (!ok && !full) toast(T('<b>Прогресс не сохранился</b>В памяти телефона нет места. Сделайте копию в настройках'), 'error');
  full = !ok;
  return ok;
}
const save = () => { award(); put(KEY, { ...S, games: apart ? undefined : S.games, rev: ++rev }); };
// Вызывать, когда меняется список партий
function saveGames() {
  S.games.length = Math.min(S.games.length, MAX_GAMES);
  apart = put(GAMES, S.games);
  save();
}
// Весь прогресс заменяется другим: либо записано всё, либо не изменилось ничего. Возвращает, как отменить, или null, если не записалось
function swapAll(next) {
  flushSpare();
  const old = S, was = [KEY, GAMES].map(store.get), wasApart = apart;
  const back = () => {
    [KEY, GAMES].forEach((k, i) => (was[i] === null ? store.drop(k) : store.set(k, was[i])));
    S = old; apart = wasApart;
  };
  if (!store.set(GAMES, JSON.stringify(next.games)) || !store.set(KEY, JSON.stringify({ ...next, games: undefined, rev: ++rev }))) { back(); return null; }
  S = next; apart = true;
  return back;
}
const buzz = ms => { if (S.set.vibro) navigator.vibrate?.(ms); };

let PUZ = { themes: [], list: [] }, BOOK = { names: [], book: {} }, LESSONS = [];
// Имя позиции в книге дебютов: пустое, если она без имени, и null, если её там нет
const inBook = k => (k in BOOK.book ? BOOK.names[BOOK.book[k]] || '' : null);

// Имена можно менять, id нельзя: по ним хранятся партии
const BOTS = [
  { id: 'knopka', name: T('Гоша'), elo: 300, slip: 0.45, soft: 260, depth: 2, piece: 'p', line: T('«Подожди, пешка назад не ходит?»') },
  { id: 'timur', name: T('Лёва Без Щита'), elo: 600, slip: 0.22, soft: 170, depth: 3, piece: 'p', line: T('«Шах! Ой… а ферзя можно было не отдавать?»') },
  { id: 'lada', name: T('Рыжий Всадник'), elo: 900, slip: 0.1, soft: 95, depth: 5, piece: 'n', line: T('«Конь в центре\u00a0— остальное как-\u2060нибудь само.»') },
  { id: 'savva', name: T('Тихон'), elo: 1150, slip: 0.04, soft: 55, depth: 7, piece: 'n', line: T('«Рокировка, центр, порядок. Ничего лишнего.»') },
  { id: 'vera', name: T('Маркиза'), elo: 1400, piece: 'b', line: T('«Два слона\u00a0— уже почти победа.»') },
  { id: 'grach', name: T('Старый Лис'), elo: 1700, piece: 'b', line: T('«Ты спешишь. Я\u00a0— никогда.»') },
  { id: 'dinara', name: T('Каменная Леди'), elo: 2000, piece: 'r', line: T('«Ты защищаешь не ту вертикаль.»') },
  { id: 'orlan', name: T('Палач'), elo: 2400, piece: 'q', line: T('«Никаких разменов. Я иду за королём.»') },
  { id: 'titan', name: T('Гроссмейстер Ноль'), elo: 3000, max: true, piece: 'k', line: T('«У тебя один правильный ход. Попробуй найти.»') },
];
const SPECIAL = {
  mirror: { id: 'mirror', name: T('Двойник'), piece: 'q', line: T('«Играю так же, как ты. Только без сомнений.»') },
  duo: { id: 'duo', name: T('Вдвоём'), piece: 'k', line: T('Два игрока на одном телефоне') },
  pgn: { id: 'pgn', name: T('Загруженная партия'), piece: 'b', line: '' },
};
const botBy = (id, elo = S.elo) => (id === 'mirror' ? { ...SPECIAL.mirror, ...Logic.strength(elo) } : SPECIAL[id] || BOTS.find(b => b.id === id));
const isReal = g => !g.drill && g.bot !== 'duo' && g.bot !== 'pgn';
// Подписи сторон в отчёте: [нижняя, верхняя]
const names = g => (g.bot === 'duo' ? [T('Белые'), T('Чёрные')] : g.bot === 'pgn' ? (g.side === 'w' ? [g.foreign ? T(g.white) : T('Вы'), T(g.black)] : [T('Вы'), T(g.white)]) : [T('Вы'), botBy(g.bot).name]);
// [минуты, добавка в секундах]
const TIMES = [[0, 0], [3, 0], [3, 2], [5, 0], [5, 3], [10, 0], [10, 5], [15, 0], [15, 10]];
const timeName = ([m, i]) => (!m ? T('Без часов') : i ? `${m} + ${i}` : T('{m} мин', { m }));
// В записи партии часы подписаны на языке, на котором играли
const clockOf = s => { const m = /^(\d+) \D+$/.exec(s); return m ? timeName([+m[1], 0]) : s; };
const timeNote = ([m, i]) => (!m ? T('Без ограничения времени') : T(i ? '{min} на партию и {sec} за каждый ход' : '{min} на партию', { min: `${m} ${plural(m, 'минута', 'минуты', 'минут')}`, sec: `${i} ${plural(i, 'секунда', 'секунды', 'секунд')}` }));
// tip — совет в начале. draw: цель — ничья, а не победа
const EDGE = T('Не спешите: оттесняйте короля к краю доски.');
const DRILLS = [
  { id: 'rr', name: T('Мат двумя ладьями'), fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1', piece: 'r', tip: EDGE },
  { id: 'q', name: T('Мат ферзём'), fen: '4k3/8/8/8/8/8/8/3QK3 w - - 0 1', piece: 'q', tip: EDGE },
  { id: 'r', name: T('Мат ладьёй'), fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', piece: 'r', tip: EDGE },
  { id: 'p', name: T('Провести пешку'), fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', piece: 'p', tip: T('Не спешите: ведите короля впереди пешки, он расчистит ей дорогу.') },
  { id: 'kp', name: T('Удержать короля с пешкой'), fen: '8/8/8/8/3kp3/8/8/4K3 w - - 0 1', piece: 'k', draw: true, tip: T('Цель: ничья. Вставайте напротив короля через одну клетку.') },
  { id: 'qp', name: T('Ферзь против пешки'), fen: '7Q/8/8/4K3/8/8/3pk3/8 w - - 0 1', piece: 'q', tip: T('Шахами загоняйте короля на клетку перед пешкой, тогда подводите своего.') },
  { id: 'rp', name: T('Ладья и пешка: мост'), fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', piece: 'r', tip: T('Выведите короля, а от шахов закройтесь ладьёй на четвёртой горизонтали.') },
  { id: 'rd', name: T('Ладья против ладьи с пешкой'), fen: '8/8/8/8/3kp3/R7/7r/4K3 w - - 0 1', piece: 'r', draw: true, tip: T('Цель: ничья. Ладья на третьей горизонтали не пустит короля вперёд.') },
  { id: 'bb', name: T('Мат двумя слонами'), fen: '4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1', piece: 'b', tip: EDGE },
  { id: 'bn', name: T('Мат слоном и конём'), fen: '4k3/8/8/8/8/8/8/2B1K1N1 w - - 0 1', piece: 'n', tip: T('Загоняйте короля в угол того же цвета, что и поля Вашего слона.') },
];
// Эндшпиль пройден: победа или ничья там, где она и есть цель
const passed = g => g.win === g.side || (!g.win && g.why !== Logic.OPEN && !!DRILLS.find(d => d.id === g.drill)?.draw);
const THEMES = {
  mateIn1: T('Мат в 1 ход'), mateIn2: T('Мат в 2 хода'), mateIn3: T('Мат в 3 хода'), mateIn4: T('Мат в 4 хода'), fork: T('Вилка'), pin: T('Связка'), skewer: T('Сквозной удар'),
  discoveredAttack: T('Открытое нападение'), doubleCheck: T('Двойной шах'), sacrifice: T('Жертва'), hangingPiece: T('Фигура без защиты'), trappedPiece: T('Пойманная фигура'),
  deflection: T('Отвлечение'), attraction: T('Завлечение'), interference: T('Перекрытие'), intermezzo: T('Промежуточный ход'), backRankMate: T('Слабая последняя линия'), smotheredMate: T('Спёртый мат'), promotion: T('Превращение'), enPassant: T('Взятие на проходе'),
  defensiveMove: T('Защита'), quietMove: T('Тихий ход'), zugzwang: T('Цугцванг'), opening: T('Дебют'), endgame: T('Эндшпиль'),
};
// Что значит тема: одна строка над доской в задачах по теме
const THEME_NOTES = {
  mateIn1: T('Объявите мат одним ходом.'), mateIn2: T('Мат вторым ходом при любом ответе.'), mateIn3: T('Мат третьим ходом при любом ответе.'), mateIn4: T('Мат четвёртым ходом при любом ответе.'),
  fork: T('Одна фигура нападает сразу на две или больше.'), pin: T('Фигура не может уйти: за ней стоит более ценная.'), skewer: T('Ценная фигура под ударом уходит и открывает ту, что стоит за ней.'),
  discoveredAttack: T('Фигура отходит и открывает удар другой.'), doubleCheck: T('Шах сразу двумя фигурами: спастись можно только ходом короля.'), sacrifice: T('Отдайте фигуру, чтобы получить больше.'), hangingPiece: T('Найдите фигуру, которую соперник не защитил.'), trappedPiece: T('Фигуре некуда уйти: её можно забрать.'),
  deflection: T('Заставьте защитника уйти с важного места.'), attraction: T('Заманите фигуру соперника на плохую для неё клетку.'), interference: T('Поставьте фигуру так, чтобы разорвать защиту соперника.'), intermezzo: T('Прежде чем ответить как ждут, вставьте более сильный ход.'),
  backRankMate: T('Королю тесно за своими пешками: мат по крайней линии.'), smotheredMate: T('Мат конём королю, запертому своими же фигурами.'), promotion: T('Проведите пешку до последней линии.'), enPassant: T('Побейте пешку, которая прошла мимо Вашей через две клетки.'),
  defensiveMove: T('Найдите ход, который спасает позицию.'), quietMove: T('Сильный ход без шаха и взятия.'), zugzwang: T('Любой ход соперника ухудшает его позицию.'), opening: T('Удары в самом начале партии.'), endgame: T('На доске мало фигур: важен каждый темп.'),
};
const THEME_GROUPS = {
  'Маты': ['mateIn1', 'mateIn2', 'mateIn3', 'mateIn4', 'smotheredMate', 'backRankMate'],
  'Приёмы': ['fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'sacrifice', 'hangingPiece', 'trappedPiece', 'deflection', 'attraction', 'interference', 'intermezzo', 'promotion', 'enPassant'],
  'Стадии и защита': ['opening', 'endgame', 'defensiveMove', 'quietMove', 'zugzwang'],
};

// ── Мелочи интерфейса ────────────────────────────────────
const ICON = {
  play: '<path class="f" d="M8 5.500v13l10.500-6.500z"/>',
  puzzles: '<path class="f" d="M4 8h4.200a2.800 2.800 0 1 1 5.600 0H20v5a2.700 2.700 0 1 0 0 5v2.500H4z"/>', lessons: '<path class="f" d="M11.200 6C9 4.600 6 4 3 4v14.500c3 0 6 .5 8.200 2zM12.800 6C15 4.600 18 4 21 4v14.500c-3 0-6 .5-8.200 2z"/>',
  reports: '<path class="f" d="M4 12.500h4V20H4zM10 4.500h4V20h-4zM16 9h4v11h-4z"/>', gear: '<path class="f" fill-rule="evenodd" d="M10.39 5.29L10.58 2.51L13.42 2.51L13.61 5.29L15.61 6.12L17.71 4.28L19.72 6.29L17.88 8.39L18.71 10.39L21.49 10.58L21.49 13.42L18.71 13.61L17.88 15.61L19.72 17.71L17.71 19.72L15.61 17.88L13.61 18.71L13.42 21.49L10.58 21.49L10.39 18.71L8.39 17.88L6.29 19.72L4.28 17.71L6.12 15.61L5.29 13.61L2.51 13.42L2.51 10.58L5.29 10.39L6.12 8.39L4.28 6.29L6.29 4.28L8.39 6.12zM12 8.600a3.400 3.400 0 1 0 0 6.800 3.400 3.400 0 1 0 0-6.800z"/>',
  out: '<path d="M10.500 5.500H5.500v13h13v-5M14 4.500h5.500V10M19.500 4.500l-8.500 8.500"/>', back: '<path d="M19 12H5.500M11.500 5.500 5 12l6.500 6.500"/>', prev: '<path d="M14.500 6l-6 6 6 6"/>', next: '<path d="M9.500 6l6 6-6 6"/>', bulb: '<path class="f" d="M12 2.500a7 7 0 0 0-4 12.700V17h8v-1.800a7 7 0 0 0-4-12.700zM8.500 18.500h7V20h-7zM10 21h4v1h-4z"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>', scale: '<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>',
  rotate: '<path d="M8 4.500v15M4 15.500l4 4 4-4M16 19.500v-15M12 8.500l4-4 4 4"/>', bin: '<path d="M4 7H20M9 7V4H15V7M6 7L7 20.500H17L18 7M10 11V16.500M14 11V16.500"/>', flag: '<path d="M6 21V3.500"/><path class="f" d="M7 4l13 5-13 5z"/>', check: '<path d="M5 12.500 10 17l9-10"/>', clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.500 2M10 2.500h4"/>',
  off: '<path d="M4 9.500a12 12 0 0 1 16 0M7.500 13.500a7 7 0 0 1 9 0M4.500 4l15 16"/><circle class="f" cx="12" cy="18" r="1.600"/>', close: '<path d="M7 7l10 10M17 7 7 17"/>', undo: '<path d="M8.500 4.500 4 9l4.500 4.500M4.500 9H14a5.500 5.500 0 0 1 0 11h-4"/>', redo: '<path d="M15.500 4.500 20 9l-4.500 4.500M19.500 9H10a5.500 5.500 0 0 0 0 11h4"/>',
  menu: '<path class="f" d="M5 6h14v2.400H5zM5 10.800h14v2.400H5zM5 15.600h14V18H5z"/>', home: '<path class="f" d="M12 4 3.500 11.500H6V20h4.500v-5h3v5H18v-8.500h2.500z"/>',
  pause: '<path class="f" d="M7 5.500h3.500v13H7zM13.500 5.500H17v13h-3.500z"/>', one: '<circle class="f" cx="12" cy="8" r="4.200"/><path class="f" d="M3.500 20c0-4.200 4-6 8.500-6s8.500 1.800 8.500 6z"/>', duo: '<circle class="f" cx="9" cy="9.500" r="3.600"/><path class="f" d="M1.500 20c0-3.800 3.300-5.500 7.500-5.500s7.500 1.700 7.500 5.500zM13.700 6a3.600 3.600 0 1 1 1.200 6.500 5.500 5.500 0 0 0-1.200-6.500zM17.500 14.200c3 .4 5 2 5 4.800h-4.300a6.500 6.500 0 0 0-2.700-4.800z"/>',
  board: '<path class="f" d="M4 4h8v8H4zM12 12h8v8h-8z"/><path d="M4 4h16v16H4z"/>',
  look: '<circle cx="12" cy="12" r="8.500"/><path class="f" d="M12 3.500a8.500 8.500 0 0 1 0 17z"/>',
  bell: '<path class="f" d="M5.500 16.500V11a6.500 6.500 0 0 1 13 0v5.500L20 18.500H4zM10 19.500h4a2 2 0 0 1-4 0z"/>', disk: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4 16v4h16v-4"/>', more: '<circle class="f" cx="5.500" cy="12" r="2"/><circle class="f" cx="12" cy="12" r="2"/><circle class="f" cx="18.500" cy="12" r="2"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
// Значок оценки хода: тот же рисунок, что в анимации из marks.js
const MARKS = {
  brilliant: '<path d="M-.55-.62h1.1L1-.2 0 .95-1-.2z"/><path class="cut" d="M-1-.2H1M-.42-.2 0 .95.42-.2 0-.62z"/>',
  great: '<path d="M.25-1-.65.16h.57L-.28 1 .65-.26H.08z"/>',
  best: '<path d="M0-.94.26-.3.95-.25.43.2.59.87 0 .51-.59.87-.43.2-.95-.25-.26-.3z"/>',
  good: '<path class="ln" d="M-.75.05-.2.6.8-.6"/>',
  book: '<path d="M-.07-.52Q-.5-.85-1-.6V.55Q-.5.3-.07.6zM.07-.52Q.5-.85 1-.6V.55Q.5.3.07.6z"/>',
  forced: '<path class="ln thin" d="M-.38.1v-.4a.38.38 0 0 1 .76 0v.4"/><rect x="-.65" y="-.05" width="1.3" height=".95" rx=".18"/>',
  mistake: '<path class="ln" d="M-.62-.62.62.62M.62-.62-.62.62"/>',
};
const markOf = cls => (MARKS[cls] ? `<svg class="mk" viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true">${MARKS[cls]}</svg>` : Coach.CLASSES[cls].mark);
const chip = cls => `<span class="chip" style="--c:${Coach.CLASSES[cls].color}"><b class="k-${cls}">${markOf(cls)}</b>${Coach.CLASSES[cls].name}</span>`;
// Верхняя панель одной высоты на всех экранах: слева «Назад», справа дополнение экрана
const topbar = (title, extra = '<span></span>') => `<header class="bar"><button class="round" data-do="back" aria-label="${T('Назад')}">${ic('back')}</button><h1>${title}</h1>${extra}</header>`;
// Экран вкладки
const page = title => `<header class="top"><h1>${title}</h1></header>`;
// Строка списка: значок или фигура, заголовок, пояснение
const mini = p => `<span class="mini">${Pieces.svg(p)}</span>`, ava = b => (Faces.has(b.id) ? Faces.html(b.id, S.set.pieces) : mini(b.piece.toUpperCase())), sign = n => `<span class="mini">${ic(n)}</span>`;
const line = (to, pic, t, d = '', end = ic('next')) => `<button data-do="${to}">${pic}<span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span>${end}</button>`;

const toasts = [];
// kind — картинка из notice.js, piece — фигура ранга для нового уровня
function toast(html, kind, sound, piece) {
  toasts.push([html, kind, sound, piece]);
  if (toasts.length === 1) showToast();
}
async function showToast() {
  while (toasts.length) {
    const [html, kind, sound, piece] = toasts[0], t = $('#toast');
    if (sound) Sound.play(sound);
    t.innerHTML = Notice.toast(html, kind, piece);
    t.classList.add('on');
    await wait(kind === 'error' ? 4000 : 2300);
    t.classList.remove('on');
    await wait(220);
    toasts.shift();
  }
}
function reward({ done = [], week = 0 }) {
  for (const q of done) toast(`<b>${T('Задание выполнено')}</b>${T(q.text)}<i>+${q.xp}</i>`, 'quest', 'prize');
  if (week) toast(`<b>${T('Неделя без пропусков')}</b>${T('Пешка стала ферзём')}<i>+${week}</i>`, 'week', 'prize');
}
// Любое начисление идёт через gain: новый уровень виден и тогда, когда его дало задание или неделя
function gain(add) {
  const before = Q.level(S.xp).n;
  reward(add());
  const now = Q.level(S.xp);
  if (now.n > before) toast(`<b>${T('Уровень {n}', { n: now.n })}</b>${T('Ваш ранг: {name}', { name: T(now.title) })}`, 'level', 'prize', now.piece.toLowerCase());
}
const xp = n => gain(() => Q.addXp(S, n)), count = (c, n, max) => gain(() => Q.count(S, c, n, max));

let onSheet = null;
// look: '' — окно снизу, 'result' — итог партии по центру, 'asks' — вопрос со сценкой по центру
function ask(html, onPick, look = '') {
  sheet.className = `veil ${look}`;
  sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  sheet.hidden = false;
  onSheet = onPick;
  // Фокус на самом окне: на кнопке WebView рисует рамку, хотя её никто не выбирал
  sheet.firstChild.focus({ preventScroll: true });
}
const closeSheet = () => { if (!sheet.hidden) melt(sheet); sheet.hidden = true; onSheet = null; $('.ends')?.classList.remove('wait'); };
sheet.onclick = e => {
  const b = e.target.closest('[data-pick]');
  if (b) { const f = onSheet; closeSheet(); f(b.dataset.pick); } else if (e.target === sheet) closeSheet();
};
// kind — сценка из notice.js. Где можно что-то потерять, кнопка красная
// Важное действие отличает значок: красных кнопок в игре нет
const GRAVE = { resign: 'flag', wipe: 'bin' };
const confirmSheet = (title, text, yes, fn, kind) => ask(`${Notice.scene(kind)}<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn ghost" data-pick="">${T('Отмена')}</button><button class="btn" data-pick="1">${GRAVE[kind] ? ic(GRAVE[kind]) : ''}${yes}</button></div>`, v => v && fn(), 'asks');

// ── Навигация ────────────────────────────────────────────
const TABS = { puzzles: T('Задачи'), lessons: T('Уроки'), play: T('Играть'), reports: T('Прогресс'), settings: T('Настройки') };
const SCREENS = {};
const UP = { ranks: 'play', rivals: 'play', drills: 'play', weak: 'reports', medals: 'reports', import: 'reports', openings: 'lessons', line: 'openings', licenses: 'settings', license: 'licenses' };
let started = false, here = 'play', parent = null, leave = null;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const calm = { get matches() { return !S.set.anim || still.matches; } };
// Новый экран встаёт сразу, а снимок прежнего тает поверх него: ждать конца перехода никому не нужно
function melt(el, look = '') {
  if (calm.matches || !el.childElementCount) return;
  const r = el.getBoundingClientRect(), g = el.cloneNode(true), y = el.scrollTop;
  for (const e of [g, ...g.querySelectorAll('[id]')]) e.removeAttribute('id');
  // Рисунок холста вместе с узлом не копируется
  const was = el.querySelectorAll('canvas');
  g.querySelectorAll('canvas').forEach((e, i) => was[i].width && was[i].height && e.getContext('2d').drawImage(was[i], 0, 0));
  g.classList.add('melt');
  g.inert = true;
  g.style.cssText = `${look};left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`;
  document.body.append(g);
  g.scrollTop = y;
  g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).finished.finally(() => g.remove());
}
function showTab(name, tap) {
  const was = tabs.hidden, i = Object.keys(TABS).indexOf(name);
  tabs.hidden = !!parent;
  if (parent) return;
  Dock.to(i, tap, was);
  tabs.querySelectorAll('button').forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
}
// from — куда вернёт «Назад». Вкладка с from открывается поверх другого экрана, без меню
function go(name, arg, from, tap) {
  if (leave) { leave(); leave = null; }
  melt(view);
  here = name;
  parent = from || (TABS[name] ? null : UP[name] || parent || 'play');
  showTab(name, tap);
  view.className = 'view v-' + name;
  SCREENS[name](arg);
  view.scrollTop = 0;
  if (name === 'play') Update.offer();
}
// Вкладки внутри экрана: плашка переезжает под открытую вкладку
const ears = (act, now, list) => `<div class="ears" role="tablist" style="--n:${list.length};--i:${list.findIndex(([k]) => k === now)}"><i></i>${list.map(([k, t, i]) => `<button role="tab" aria-selected="${k === now}" data-do="${act}:${k}">${i ? ic(i) : ''}<span>${t}</span></button>`).join('')}</div>`;
// 46 точек занимают значок, промежуток и поля
const fitEars = () => { const e = view.querySelector('.ears'), v = view.querySelector('.vs:not(.duo2)'); if (e) Dock.fit(e, 46); if (v) { Dock.fit(v, 58, '.vsbtn > span'); Dock.fit(v, 30, '.man b > span', '--name'); level(v); } };
// Имя соперника бывает в две строки, фраза в три, а у игрока всего по одной: место обеим половинам одинаковое, чтобы фигуры, имена и рейтинг стояли вровень
function level(v) {
  const rows = [['--name-h', '.man b'], ['--line-h', '.line']].map(([key, sel]) => [key, [...v.querySelectorAll(sel)]]), eye = new ResizeObserver(() => {
    rows.forEach(([key]) => v.style.removeProperty(key));
    rows.forEach(([key, list]) => v.style.setProperty(key, `${Math.max(...list.map(e => e.getBoundingClientRect().height))}px`));
  });
  [v, ...rows.flatMap(r => r[1])].forEach(e => eye.observe(e));
}
function swap() {
  const was = view.querySelector('.ears')?.style.getPropertyValue('--i');
  repaint();
  const e = view.querySelector('.ears > i');
  if (!was || !e || calm.matches) return;
  e.animate([{ transform: `translateX(${was * 100}%)` }, { transform: getComputedStyle(e).transform }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  view.querySelector('.pane').animate([{ opacity: 0 }, { opacity: 1 }], 200);
}
// Кнопка «Назад» телефона: true, если приложение обработало её само
window.onBack = () => {
  if (Lang.open()) return false;
  if (!sheet.hidden) closeSheet();
  else if ($('.promo')) $('.promo').click(); // только закрывает выбор фигуры
  else if (here === 'game' && !G.end) DO.menu(); // из партии выходят через меню, случайно её не покинуть
  else if (parent) go(parent, undefined, parent === 'settings' ? settingsFrom : undefined);
  else if (here !== 'play') go('play');
  else return false;
  return true;
};
const DO = { back: () => window.onBack(), tab: t => go(t) };
// Нажатие в нижнем меню. Открытая вкладка заново не строится, только возвращается к началу
DO.nav = k => {
  if (k !== here) return go(k, undefined, undefined, true);
  showTab(k, true);
  view.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  const [k, ...a] = b.dataset.do.split(':');
  DO[k](...a);
});

// ── Задача дня и задания ──────────────────────────────────────────────
const dailyIndex = (day = Q.day()) => {
  const pool = PUZ.list.map((p, i) => i).filter(i => PUZ.list[i][2] >= 1000 && PUZ.list[i][2] <= 1700);
  return pool[Q.hash('daily' + day) % pool.length];
};
// Позиция, которую видит решающий: после первого хода соперника
function puzzleStart(i) {
  const [fen, line] = PUZ.list[i], moves = line.split(' '), before = C.parse(fen), first = C.find(before, moves[0]);
  return { before, first, pos: C.play(before, first), moves };
}

// Задания на сегодня: живут на вкладке «Задачи»
const quests = () => {
  const t = Q.today(S);
  return `<section><h2>${T('Задания на сегодня')}<em>${T('опыт')}</em></h2><ul class="list quests">${Q.quests(t.key).map(q => {
    const n = Math.min(t.c[q.c] || 0, q.n), ok = t.got.includes(q.id);
    return `<li><button data-do="quest:${q.c}" class="${ok ? 'ok' : ''}"><span class="tick">${ok ? ic('check') : `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="arc" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${n / q.n * 100} 100"/></svg>`}</span><span>${T(q.text)}${q.n > 1 && !ok ? `<small>${of(n, q.n)}</small>` : ''}</span><em>+${q.xp}</em></button></li>`;
  }).join('')}</ul></section>
  ${window.Phone && S.set.remind && !Phone.notifyOk() ? `<section class="list">${line('allow', sign('bell'), T('Разрешите уведомления'), T('Тогда я смогу позвать Вас размять мозг'))}</section>` : ''}`;
};
DO.quest = c => {
  if (c === 'daily') return DO.daily();
  if (c === 'puzzles' || c === 'row') return DO.solve('rated');
  if (c === 'rush') return DO.solve('rush');
  go({ lessons: 'lessons', reports: 'reports', drills: 'drills' }[c] || 'play');
};
DO.allow = () => Phone.askNotify();
window.onPhone = () => { onReturn(); if (started && Phone.startAt() === 'daily') return DO.daily(); if (here === 'puzzles' || here === 'settings') repaint(); };

// ── Играть ───────────────────────────────────────────────
const SIDES = { w: T('Белые'), r: T('Случайно'), b: T('Чёрные') };
// Имя из нескольких слов в тесных местах идёт в две строки
const twoLines = name => name.replace(' ', '<br>');
const rivals = () => [botBy('mirror'), ...BOTS], power = b => T('Эло {n}', { n: b.elo });
// Запись могла прийти из чужой копии: неизвестного соперника заменяем
const rival = () => rivals().find(b => b.id === S.set.bot) || botBy('lada');
// Неделя: пешка на каждом занятом дне, ферзь — награда за все семь
function weekRow() {
  const week = Q.weekDays(S), wd = (new Date().getDay() + 6) % 7;
  return `<div class="week" role="img" aria-label="${T('Активных дней на этой неделе: {n} из 7', { n: week.filter(Boolean).length })}">${week.map((on, i) => `<span class="${i === wd ? 'now' : ''}">${on ? Pieces.svg('P', 0) : ''}<small>${[T('пн'), T('вт'), T('ср'), T('чт'), T('пт'), T('сб'), T('вс')][i]}</small></span>`).join('')}<span class="${week.every(Boolean) ? 'on' : 'goal'}">${Pieces.svg('Q', 0)}<small>+${Q.WEEK_BONUS}</small></span></div>`;
}
const drilled = id => S.games.some(g => g.drill === id && passed(g));
// Новичку вместо пустой недели: пока нет ни одного урока и сыграно меньше пяти партий
const firstLesson = () => (LESSONS[0] && !LESSONS.some(l => S.lessons[l.id]) && S.games.length < 5 ? `<section class="list hello">${line('lesson:' + LESSONS[0].id, mini(LESSONS[0].piece.toUpperCase()), T('Начните с первого урока'), esc(LESSONS[0].title))}</section>` : '');
// Фигура стоит в двух цветах сразу: смена цвета сдвигает границу между ними, «Случайно» оставляет её посередине
const fighter = (p, id = '') => `<span class="fig">${id && Signs(id)}${Pieces.svg(p.toUpperCase())}${Pieces.svg(p.toLowerCase())}</span>`;
// «Лицом к лицу»: слева Вы, справа соперник. Вдвоём за одним телефоном слева белые, справа чёрные
function versus() {
  const s = S.set, lv = Q.level(S.xp), b = rival();
  if (s.duo) return `<div class="vs duo2" data-side="w"><div class="camp">${fighter('k')}<b>${SIDES.w}</b></div><div class="camp">${fighter('k')}<b>${SIDES.b}</b></div></div>`;
  return `<div class="vs${b.name.includes(' ') ? ' pair' : ''}" data-side="${SIDES[s.side] ? s.side : 'w'}"><div class="camp"><button class="man" data-do="ranks" aria-label="${T('Ранги и уровни')}">${fighter(lv.piece, 'you')}<b><span>${T('Вы')}</span></b><em>${power(S)}</em><span class="line">${T(lv.title)}, ${T('уровень {n}', { n: lv.n })}<i><i style="width:${(S.xp - lv.from) / (lv.to - lv.from) * 100}%"></i></i></span></button><button class="vsbtn" data-do="side">${sideName()}</button></div>
  <div class="camp"><button class="man" data-do="rivals" tabindex="-1" aria-hidden="true">${fighter(b.piece, b.id)}<b><span>${twoLines(b.name)}</span></b><em>${power(b)}</em><span class="line">${b.line}</span></button><button class="vsbtn" data-do="rivals" aria-label="${T('Соперник')}: ${b.name}, ${power(b)}"><span>${T('Соперник')}</span>${ic('next')}</button></div></div>`;
}
const sideName = () => `<i></i><span aria-label="${T('Ваш цвет')}: ${SIDES[S.set.side] || SIDES.w}">${SIDES[S.set.side] || SIDES.w}</span>${ic('rotate')}`;
// Минуты и добавка выбираются отдельно, а хранится по-прежнему номер пары из TIMES
const MINUTES = [...new Set(TIMES.map(t => t[0]))], clockAt = (m, more) => Math.max(0, TIMES.findIndex(t => t[0] === m && !!t[1] === !!(m && more)));
function clocks() {
  const [m, inc] = TIMES[S.set.clock] || TIMES[0], sec = m ? TIMES[clockAt(m, 1)][1] : 0;
  return `<div class="times-h"><h2>${T('Часы')}</h2><small aria-live="polite">${timeNote([m, 0])}</small></div>
  <div class="mins" role="radiogroup" aria-label="${T('Часы')}">${MINUTES.map(v => `<button role="radio" aria-checked="${v === m}" data-do="minutes:${v}" aria-label="${timeName([v, 0])}">${v || '∞'}</button>`).join('')}</div>
  <label class="sw plus" ${m ? '' : 'style="visibility:hidden"'}><span>${T('+{sec} за каждый ход', { sec: `${sec} ${plural(sec, 'секунда', 'секунды', 'секунд')}` })}</span><input type="checkbox" data-plus ${inc ? 'checked' : ''}><i></i></label>`;
}
SCREENS.play = () => {
  const s = S.set, c = S.current;
  view.innerHTML = `${firstLesson()}${ears('mode', s.duo ? 'duo' : 'bot', [['bot', T('С компьютером'), 'one'], ['duo', T('Вдвоём'), 'duo']])}
  <div class="pane">${versus()}<section class="clock">${clocks()}</section>
  ${s.duo ? '' : `<button class="ends-row" data-do="drills">${Pieces.svg('R')}<span>${T('Учебные эндшпили')}</span><small>${T('{a} из {b}', { a: DRILLS.filter(d => drilled(d.id)).length, b: DRILLS.length })}</small>${ic('next')}</button>`}</div>
  <div class="start">${c ? `<button class="btn" data-do="resume"><span>${ic('play')}${T('Продолжить')}</span><small>${T('{name}, ход {n}', { name: botBy(c.bot).name, n: Math.floor(c.moves.length / 2) + 1 })}</small></button><button class="btn ghost" data-do="start">${T('Новая')}</button>` : `<button class="btn" data-do="start"><span>${ic('play')}${T('Начать партию')}</span></button>`}</div>`;
  fitEars();
};
// Цвет и часы меняются на месте, без перестройки экрана: заливка переходит плавно
DO.side = () => {
  const k = Object.keys({ w: 0, b: 0, r: 0 }), next = k[(k.indexOf(S.set.side) + 1) % 3];
  S.set.side = next;
  save();
  $('.vs').dataset.side = next;
  const e = $('[data-do=side] span'); // сам элемент остаётся: за его шириной следит Dock.fit
  e.textContent = SIDES[S.set.side];
  e.setAttribute('aria-label', `${T('Ваш цвет')}: ${SIDES[S.set.side]}`);
};
function setClock(i) {
  S.set.clock = i;
  save();
  const [m] = TIMES[i], old = $('.clock'), next = old.cloneNode(false);
  next.innerHTML = clocks();
  old.querySelectorAll('.mins button').forEach(b => b.setAttribute('aria-checked', b.dataset.do === `minutes:${m}`));
  old.querySelector('small').textContent = next.querySelector('small').textContent;
  old.querySelector('.plus').style.visibility = m ? '' : 'hidden';
  if (m) old.querySelector('.plus span').textContent = next.querySelector('.plus span').textContent;
}
DO.minutes = m => setClock(clockAt(+m, $('[data-plus]').checked));
DO.mode = k => { S.set.duo = k === 'duo'; save(); swap(); };
SCREENS.drills = () => {
  view.innerHTML = `${topbar(T('Учебные эндшпили'))}<p class="note">${T('Соперник играет в полную силу.')}</p><section class="list">${DRILLS.map(d => line('drill:' + d.id, mini(d.piece.toUpperCase()), d.name, d.draw ? T('Цель: ничья') : T('Цель: победа'), ic(drilled(d.id) ? 'check' : 'next'))).join('')}</section>`;
};
DO.drills = () => go('drills');
const repaint = () => { const y = view.scrollTop; SCREENS[here](); view.scrollTop = y; };
const guard = fn => (S.current ? confirmSheet(T('Начать новую партию?'), T('Незаконченная партия будет удалена.'), T('Начать'), fn, 'new') : fn());
const newClock = i => { const [m, inc] = TIMES[i] || TIMES[0]; return m ? { w: m * 60000, b: m * 60000, inc: inc * 1000, i } : null; };
DO.start = () => guard(() => begin({ bot: S.set.duo ? 'duo' : rival().id, side: S.set.duo ? 'w' : S.set.side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : S.set.side, base: C.START, clock: newClock(S.set.clock) }));
DO.drill = id => { const d = DRILLS.find(x => x.id === id); guard(() => begin({ bot: 'titan', side: 'w', base: d.fen, drill: id })); };
DO.resume = () => begin(S.current);
// Возврат из настроек, открытых во время партии
SCREENS.resume = () => (S.current ? DO.resume() : go('play'));

// ── Партия ───────────────────────────────────────────────
let G = null;
function begin({ bot, side, base, drill = null, moves = [], evals = [], clock = null, foe = 0, help = false, quit = null }) {
  const p = C.parse(base);
  const g = { bot, side, base, drill, moves: [], evals: evals.slice(), pos: [p], ply: [], keys: [C.key(p)], cls: [], back: [], end: null, ver: 0, say: '', tag: '', duo: bot === 'duo', clock: clock && { ...clock }, foe: foe || botBy(bot).elo || 0, help };
  moves.forEach(u => push(g, u));
  // Сдались или вышло время, а оценки не успели досчитаться: партия уже закончена
  if (quit) Object.assign(g, { end: quit, quit: true });
  g.flip = side === 'b';
  g.say = quit ? T('Партия закончена: {why}.', { why: T(quit.why) }) : g.duo ? turnText(g) : moves.length ? T('Продолжаем. Ваша позиция сохранена.') : drill ? DRILLS.find(d => d.id === drill)?.tip || EDGE : T(side === 'w' ? '{name}: «Удачи! Ваш ход.»' : '{name}: «Удачи! Я начинаю.»', { name: botBy(bot).name });
  go('game', g, 'play');
}
const cur = g => g.pos[g.pos.length - 1];
// Слова тренера над доской. cls — оценка хода, о котором речь
const tell = (g, text, cls = '') => { g.say = text; g.tag = cls; };
const turnText = g => T(cur(g).t === 'w' ? 'Ход белых.' : 'Ход чёрных.') + (C.inCheck(cur(g)) ? ' ' + T('Шах!') : '');
function push(g, u) {
  const p = cur(g), m = C.find(p, u), next = C.play(p, m);
  g.moves.push(u);
  g.ply.push(m);
  g.pos.push(next);
  g.keys.push(C.key(next));
  g.end = C.result(next, g.keys);
  return m;
}
// Вдвоём: доска или сами фигуры поворачиваются к тому, кто ходит
function faceTo(g) {
  const black = cur(g).t === 'b', { faces } = S.set;
  if (!g.duo) return;
  if (faces === 3 && !g.still) g.flip = black;
  $('.mid').classList.toggle('over', black && (faces === 1 || faces === 2));
}
// Какой звук у хода m, после которого получилась позиция p
const moveSound = (p, m) => (C.inCheck(p) ? 'check' : m.promo ? 'promote' : m.castle ? 'castle' : m.cap ? 'capture' : 'move');
const keep = g => { S.current = { bot: g.bot, side: g.side, base: g.base, drill: g.drill, moves: g.moves, evals: g.evals, clock: g.clock, foe: g.foe, help: g.help, quit: g.quit ? g.end : null }; save(); };

SCREENS.game = g => {
  G = g;
  const icon = (to, i, t, name = '') => `<button data-do="${to}" aria-label="${t}" title="${t}">${ic(i)}${name && `<span>${name}</span>`}</button>`;
  view.innerHTML = `<div class="mid${g.duo ? ['', '', ' now', '', ' split'][S.set.faces] : ''}"><div class="side"><div class="seat" id="seat1"></div><span class="ck" id="ck1" hidden></span></div>
  <div class="ev${S.set.bar && !g.duo ? '' : ' off'}" id="ev" aria-hidden="true"><span><i></i></span><b></b></div>
  <div class="arena${S.set.live && !g.duo ? ` calls${g.clock ? '' : ' low'}` : ''}"><div id="b"></div></div>
  <div class="side"><div class="seat" id="seat2"></div><span class="ck" id="ck2" hidden></span></div></div>
  <div class="talk"><div class="coach" id="coach" aria-live="polite"></div></div>
  <div class="tools icons">${S.set.undo ? icon('undo', 'undo', T('Вернуть ход'), T('Вернуть')) + icon('redo', 'redo', T('Повторить ход'), T('Повторить#ход')) : ''}${g.duo ? icon('draw', 'scale', T('Ничья'), T('Ничья')) : icon('help', 'bulb', T('Спросить тренера'), T('Совет'))}${icon('menu', 'menu', T('Меню партии'), T('Меню'))}</div>`;
  Dock.fit($('.tools'));
  g.board = new Board($('#b'), (m, dragged) => {
    if (G !== g || g.end || (!g.duo && cur(g).t !== g.side)) return;
    play(g, C.uci(m), dragged);
    pump(g);
  });
  if (window.Phone) Phone.keepOn(true);
  g.at = performance.now();
  const timer = g.clock && setInterval(() => tick(g), 100);
  leave = () => { clearInterval(timer); if (!g.over && g.moves.length) keep(g); else if (S.current && !S.current.moves.length) { S.current = null; save(); } G = null; Engine.cancel(); if (window.Phone) Phone.keepOn(false); };
  faceTo(g);
  drawGame(g);
  const eye = new ResizeObserver(list => list.forEach(x => fitSeat(x.target)));
  ['#seat1', '#seat2'].forEach(id => eye.observe($(id)));
  pump(g);
};

// Приложение свёрнуто или экран погас: часы стоят, партия сохранена вместе с временем
let away = false;
window.onAway = () => { away = true; if (G && !G.over && G.moves.length) keep(G); flushSpare(); };
const onReturn = () => { away = false; if (G) G.at = performance.now(); Update.daily(); Update.offer(); };
document.addEventListener('visibilitychange', () => (document.hidden ? onAway() : onReturn()));

// Часы стоят, пока не сделано по ходу. Долгая заминка телефона считается за секунду
function tick(g) {
  const now = performance.now(), dt = away || sheet.matches('.still:not([hidden])') ? 0 : Math.min(1000, now - g.at), t = cur(g).t;
  g.at = now;
  if (G === g && !g.end && g.moves.length > 1) {
    g.clock[t] = Math.max(0, g.clock[t] - dt);
    if (!g.clock[t]) {
      const foe = C.other(t), bare = cur(g).b.filter(x => C.color(x) === foe).length === 1;
      closeSheet();
      stopGame(g, bare ? { win: '', why: 'время вышло, но матовать нечем' } : { win: foe, why: 'время вышло' });
    }
  }
  drawClock(g);
}
function drawClock(g) {
  if (!g.clock) return;
  const low = g.flip ? 'b' : 'w';
  for (const [id, c] of [['#ck1', C.other(low)], ['#ck2', low]]) {
    const el = $(id), ms = g.clock[c], s = Math.ceil(ms / 1000);
    el.hidden = false;
    if (!el.firstChild) el.innerHTML = `${ic('clock')}<b></b>`;
    el.lastChild.textContent = ms < 10000 ? (ms / 1000).toFixed(1).replace('.', ',') : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    el.className = `ck${!g.end && g.moves.length > 1 && cur(g).t === c ? ' on' : ''}${ms < 20000 ? ' low' : ''}`;
  }
}
// Партия закончена не на доске: сдача, время, ничья по согласию
function stopGame(g, end) {
  if (G !== g || g.end) return;
  g.ver++;
  Engine.cancel();
  g.end = end;
  g.quit = true;
  if (g.moves.length) keep(g);
  tell(g, T('Партия закончена: {why}.', { why: T(end.why) }));
  Sound.play(!end.win ? 'draw' : g.duo || end.win === g.side ? 'mate' : 'lose');
  drawGame(g);
  pump(g);
}

// Длинное имя рядом с часами мельче, чтобы осталось место рейтингу. Не хватает и так: рейтинг уступает место слову «думает», а потом и само слово, тогда мигает имя
function fitSeat(e) {
  const row = e.querySelector('.who div'), [b, elo, think] = row.children, room = row.clientWidth - 1, wide = x => (x && !x.hidden ? x.getBoundingClientRect().width + 8 : 0);
  row.style.removeProperty('--name'); elo.hidden = false; if (think) think.style.display = ''; b.classList.remove('muse');
  const name = wide(b) - 8, put = rest => { const k = Math.min(1, (room - rest) / name); if (k >= 0.78 || !rest) row.style.setProperty('--name', k.toFixed(3)); return k >= 0.78; };
  if (room < 1 || name + wide(elo) + wide(think) <= room) return;
  const said = wide(think);
  if (put(wide(elo) + said)) return;
  elo.hidden = true;
  if (put(said)) return;
  if (said) { think.style.display = 'none'; b.classList.add('muse'); }
  put(0);
}
// Кто сидит за этим цветом: имя, рейтинг, взятые фигуры
function seat(g, c) {
  const b = botBy(g.bot), [name, elo] = g.duo ? [c === 'w' ? T('Белые') : T('Чёрные'), ''] : c === g.side ? [T('Вы'), power(S)] : [b.name, g.foe ? power({ elo: g.foe }) : ''];
  const p = cur(g), d = Coach.material(p, c) - Coach.material(p, C.other(c));
  const think = g.duo || c === g.side ? '' : `<span class="think"${g.end || p.t === g.side ? ' hidden' : ''}>${T('думает')}</span>`;
  const face = g.duo ? mini(c === 'w' ? 'K' : 'k') : c === g.side ? mini(Q.level(S.xp).piece) : ava(b);
  const took = g.drill || !S.set.taken ? '' : captured(p, c) + (d > 0 ? ` +${d}` : '');
  return `${face}<div class="who"><div><b>${name}</b><small>${elo}</small>${think}</div><small class="took" style="--n:${took.split('<svg').length - 1}">${took}</small></div>`;
}
function play(g, u, dragged) {
  // Время до хода списываем с того, кто ходил. Оно могло как раз закончиться
  if (g.clock) { tick(g); if (g.end) return; }
  const by = cur(g).t, m = push(g, u), p = cur(g);
  if (g.clock) g.clock[by] += g.clock.inc;
  g.arrows = null;
  g.back = [];
  Feel.land(g.board, m, { sound: !g.end ? moveSound(p, m) : !g.end.win ? 'draw' : g.duo || g.end.win === g.side ? 'mate' : 'lose', dragged, mine: g.duo || by === g.side, hum: g.end ? [40, 60, 90] : C.inCheck(p) ? 30 : 0 });
  if (g.duo) tell(g, turnText(g));
  keep(g);
  drawGame(g, dragged ? null : m);
  // Сначала показываем ход, потом поворачиваемся к следующему игроку
  if (g.duo && !g.end) setTimeout(() => { if (G === g && !g.end) { faceTo(g); drawGame(g); } }, [0, 230, 0, 420, 0][S.set.faces]);
}

function captured(pos, c) {
  const full = { q: 1, r: 2, b: 2, n: 2, p: 8 }, foe = C.other(c);
  return Object.entries(full).map(([x, n]) => {
    const left = pos.b.filter(y => y === (foe === 'w' ? x.toUpperCase() : x)).length;
    return Pieces.svg(foe === 'w' ? x.toUpperCase() : x).repeat(Math.max(0, n - left));
  }).join('');
}

function drawGame(g, anim) {
  const p = cur(g), n = g.moves.length, live = S.set.live && !g.duo, low = g.flip ? 'b' : 'w';
  // Метки стоят на Вашем последнем ходе и на ответе соперника, пока Вы не сходите снова
  const own = n && g.pos[n - 1].t !== g.side && n > 1 ? n - 2 : n - 1;
  const badges = !live ? [] : [own, n - 1].filter((i, k, a) => i >= 0 && g.cls[i] && a.indexOf(i) === k && C.color(p.b[g.ply[i].to]) === g.pos[i].t).map(i => ({ sq: g.ply[i].to, cls: g.cls[i], ply: i }));
  $('.mid').classList.toggle('flipped', g.flip);
  g.board.set({ pos: p, flip: g.flip, last: g.ply[n - 1], side: g.end ? null : g.duo ? p.t : g.side, badges, arrows: g.arrows, anim });
  // Строку игрока меняем, только когда в ней что-то новое: иначе «думает» мигало бы с начала
  for (const [id, c] of [['#seat1', C.other(low)], ['#seat2', low]]) {
    const e = $(id), html = seat(g, c);
    if (e.now === html) continue;
    const name = () => e.querySelector('.who div'), from = name() && getComputedStyle(name()).translate;
    e.innerHTML = e.now = html;
    fitSeat(e);
    // Пока взятых фигур нет, имя стоит по середине портрета, а с первой плавно поднимается, освобождая им место
    if (from && from !== getComputedStyle(name()).translate && !calm.matches) name().animate([{ translate: from }, {}], { duration: 260, easing: 'ease-out' });
  }
  const can = (k, on) => { const b = $(`.tools [data-do=${k}]`); if (b) b.disabled = !on; };
  can('undo', n && !g.clock && !g.over);
  can('redo', g.back.length && !g.clock && !g.over);
  $('#coach').innerHTML = coachText(g.say, g.tag);
  const e = g.evals[n] || g.evals[n - 1];
  if (e) {
    const w = Coach.win(e.v, 'w');
    $('#ev i').style.width = w + '%';
    $('#ev b').textContent = Coach.showScore(e.v);
    $('#ev').classList.toggle('flip', g.side === 'b');
  }
  drawClock(g);
}

// Ходы, которые стоит заметить: они цветные в записи партии
// Обычные ходы: в отчёте их знак без заливки, на графике точки нет
const plainMove = cls => ['good', 'book', 'forced', 'plain'].includes(cls);
const notable = cls => ['brilliant', 'great', 'dubious', 'mistake', 'blunder'].includes(cls);
// Название оценки уже стоит на метке, поэтому из текста его убираем
const coachText = (text, cls, extra = '') => `${cls && cls !== 'plain' ? chip(cls) : ''}${extra}<p>${esc(cls ? [T('Ошибка.'), T('Зевок.'), T('Бриллиант!')].reduce((s, w) => (s.startsWith(w + ' ') ? s.slice(w.length + 1) : s), text) : text)}</p>`;

// С часами анимации важных ходов вдвое быстрее, чтобы не задерживать партию
const pace = (g, cls) => (g.clock && Marks.LOUD[cls] ? 2 : 1);

// Готова оценка позиции после хода i: ставим ходу значок и даём слово тренеру
function judge(g, i) {
  const pos = g.pos[i], move = g.ply[i], a = g.evals[i], b = g.evals[i + 1], mine = pos.t === g.side;
  const line = Coach.opening(g.base === C.START ? g.keys.slice(1, i + 2).map(inBook) : [null]);
  const cls = g.cls[i] = Coach.classify({ pos, move, prev: g.ply[i - 1], a, b, ...line });
  // Соперник отзывается на Ваш ход. В учебных эндшпилях и когда времени мало, молчит
  if (S.set.quips && mine && !g.duo && !g.drill && !g.end && i === g.moves.length - 1 && !(g.clock && Math.min(g.clock.w, g.clock.b) < 20000)) {
    const kind = Quips.topic({ cls, check: C.inCheck(g.pos[i + 1]), took: move.cap && !/p/i.test(move.cap), live: S.set.live }), text = kind && Quips.pick(g, i, kind, S.heard);
    if (text) Quips.later(text, S.set.live && Marks.LOUD[cls] ? Marks.time(cls) / pace(g, cls) : 0, () => G === g && !g.end);
  }
  if (S.set.live && !g.duo && i === g.moves.length - 1) {
    const text = Coach.explain({ pos, move, a, b, cls, mine, secret: !mine, opening: line.name });
    // У соперника анимация только на важных ходах, на остальных просто метка
    if (mine || Marks.LOUD[cls]) {
      Marks.play(g.board, move, cls, { speed: pace(g, cls) });
      Sound.grade(cls, pace(g, cls), calm.matches);
    }
    if (mine) Feel.mark(cls);
    if (mine) tell(g, text, cls);
    else if (Coach.BAD.includes(cls) && Coach.BAD.includes(g.cls[i - 1])) {
      // Ошиблись оба: разбор Вашего хода остаётся, об ошибке соперника только сообщаем
      const own = Coach.explain({ pos: g.pos[i - 1], move: g.ply[i - 1], a: g.evals[i - 1], b: a, cls: g.cls[i - 1], past: true });
      tell(g, `${own} ${T(cls === 'dubious' ? 'Соперник тоже сыграл неточно: {move}.' : 'Соперник тоже ошибся: {move}.', { move: C.ru(C.san(pos, move)) })}`, g.cls[i - 1]);
    } else if (Coach.BAD.includes(cls) || cls === 'brilliant') tell(g, `${botBy(g.bot).name}, ${C.ru(C.san(pos, move))}. ${text}`, cls);
  }
}

// Один цикл на партию: сначала досчитать оценки, потом ход соперника
async function pump(g) {
  if (g.busy || g.over) return;
  g.busy = true;
  try {
    while (G === g) {
      const ver = g.ver, fast = g.clock && !g.duo && g.clock[C.other(g.side)] < 20000;
      let k = 0;
      while (k < g.pos.length && g.evals[k]) k++;
      if (k < g.pos.length) {
        const e = await Engine.analyse(g.pos[k], g.base, g.moves.slice(0, k), fast ? 200 : 450);
        if (G !== g) return;
        if (g.ver !== ver) continue;
        // Повторение и правило 50 ходов видны только по истории партии
        g.evals[k] = g.end && k === g.pos.length - 1 && !g.end.win && !g.quit ? { v: 0, best: null } : e;
        if (k) judge(g, k - 1);
        keep(g);
        drawGame(g);
        continue;
      }
      for (let i = 0; i < g.moves.length; i++) if (!g.cls[i]) judge(g, i);
      if (g.end) { finish(g); return; }
      if (g.duo || cur(g).t === g.side) { drawGame(g); return; }
      const [u] = await Promise.all([Engine.botMove(cur(g), g.base, g.moves, botBy(g.bot, g.foe), fast), wait(fast ? 100 : !S.set.live ? 350 : Marks.LOUD[g.cls[g.moves.length - 1]] ? Marks.time(g.cls[g.moves.length - 1]) / pace(g, g.cls[g.moves.length - 1]) : 700)]);
      if (G !== g) return;
      if (g.ver !== ver || !u) continue;
      play(g, u);
    }
  } catch (e) {
    console.error(e);
    if (G === g) { tell(g, T('Движок остановился. Вернитесь назад и откройте партию снова: она сохранена.')); drawGame(g); $('.think')?.setAttribute('hidden', ''); }
  } finally { g.busy = false; }
}

DO.end = v => G.act(v);

// Партия перешла на другой ход той же записи: оценки дальше него считаем заново
function moved(g, text) {
  g.help = true;
  faceTo(g);
  tell(g, g.duo ? turnText(g) : text);
  g.arrows = null;
  Quips.hide();
  Marks.stop(g.board);
  keep(g);
  drawGame(g);
  pump(g);
}
DO.undo = () => {
  const g = G;
  if (g.over || !g.moves.length || g.clock) return;
  let n = g.moves.length - 1;
  while (!g.duo && n > 0 && g.pos[n].t !== g.side) n--;
  if (!g.duo && g.pos[n].t !== g.side) return;
  g.ver++;
  Engine.cancel();
  g.back = [...g.moves.slice(n), ...g.back];
  g.moves.length = g.ply.length = g.cls.length = n;
  g.pos.length = g.keys.length = n + 1;
  g.evals.length = Math.min(g.evals.length, n + 1);
  g.end = null;
  g.quit = false;
  moved(g, T('Ход возвращён. Попробуйте иначе.'));
};
DO.redo = () => {
  const g = G;
  if (g.over || g.end || !g.back.length || g.clock) return;
  g.ver++;
  Engine.cancel();
  do push(g, g.back.shift()); while (g.back.length && !g.duo && cur(g).t !== g.side);
  moved(g, T('Ход повторён.'));
};
DO.help = () => {
  if (G.end || cur(G).t !== G.side) return;
  const row = (k, i, t, d) => `<button data-pick="${k}">${sign(i)}<span><b>${t}</b><small>${d}</small></span></button>`;
  ask(`<h2>${T('Спросить тренера')}</h2><div class="list">${row('hint', 'bulb', T('Какой ход лучше'), T('Покажу стрелкой'))}${row('threat', 'eye', T('Чем грозит соперник'), T('Покажу его лучший ход'))}${row('assess', 'scale', T('Кто стоит лучше'), T('Оценю позицию словами'))}</div>`, k => DO[k]());
};

// Вопросы тренеру работают только на своём ходу
async function coachAsk(fn) {
  const g = G, n = g.moves.length;
  if (g.end || cur(g).t !== g.side) return;
  g.help = true;
  tell(g, T('Считаю варианты…'));
  pump(g);
  drawGame(g);
  while (G === g && !g.evals[n] && g.moves.length === n && g.busy) await wait(60);
  if (G !== g || g.moves.length !== n || g.end) return;
  let say;
  try { say = g.evals[n] && await fn(g, cur(g), g.evals[n]); } catch (e) { console.error(e); }
  if (G !== g || g.moves.length !== n || g.end) return;
  tell(g, say || T('Движок не ответил. Попробуйте ещё раз.'));
  drawGame(g);
}
DO.hint = () => coachAsk((g, p, e) => { g.arrows = [e.best]; return Coach.hint(p, e); });
DO.assess = () => coachAsk((g, p, e) => Coach.assess(p, e, g.side));
DO.threat = () => coachAsk(async (g, p) => {
  if (C.inCheck(p)) return T('Вам шах: сначала защитите короля.');
  const f = { ...p, t: C.other(p.t), ep: -1 };
  const t = await Engine.analyse(f, C.fen(f), [], 450);
  if (!t) return '';
  if (!t.best) return T('Угроз нет.');
  g.arrows = [t.best];
  return Coach.threat(f, t);
});
// Меню партии: пока оно открыто, часы стоят
DO.menu = () => {
  const g = G, n = g.moves.length;
  const row = (k, i, t, d) => `<button data-pick="${k}">${sign(i)}<span><b>${t}</b><small>${d}</small></span></button>`;
  const lost = !g.duo ? T('Партия закончится поражением') : cur(g).t === 'w' ? T('Белые проиграют') : T('Чёрные проиграют');
  ask(`<h2>${g.end ? T('Партия закончена') : T('Партия на паузе')}</h2><p>${g.end ? T('Готовлю разбор.') : !n ? T('Ходов ещё не было.') : g.clock ? T('Ходы сохранены, часы стоят.') : T('Ходы сохранены.')}</p>
    <div class="list">${row('turn', 'rotate', T('Повернуть доску'), T('Другая сторона окажется снизу'))}${row('settings', 'gear', T('Настройки'), T('Доска, фигуры, звук'))}${row('home', 'home', T('На главную'), n ? T('Партия сохранится') : T('Сохранять пока нечего'))}${g.end ? '' : row('resign', 'flag', T('Сдаться'), lost)}</div>
    <button class="btn wide" data-pick="">${T('Продолжить')}</button>`, k => (k === 'home' ? go('play') : k && DO[k]()), 'asks menu still');
};
DO.resign = () => {
  const g = G;
  if (g.end) return;
  const loser = g.duo ? cur(g).t : g.side;
  confirmSheet(T('Сдаться?'), g.duo ? T(loser === 'w' ? 'Сдаются белые.' : 'Сдаются чёрные.') : T('Партия закончится поражением, но её можно будет разобрать.'), T('Сдаться'), () => stopGame(g, { win: C.other(loser), why: g.duo ? loser === 'w' ? 'белые сдались' : 'чёрные сдались' : 'Вы сдались' }), 'resign');
  sheet.classList.add('still');
};
DO.draw = () => {
  const g = G;
  if (g.end) return;
  confirmSheet(T('Ничья?'), T('Нажмите, если согласны оба игрока.'), T('Согласны'), () => stopGame(g, { win: '', why: 'ничья по согласию' }), 'draw');
  sheet.classList.add('still');
};
// Ручной поворот отключает автоматический
DO.turn = () => { Quips.hide(); G.still = true; G.flip = !G.flip; Marks.stop(G.board); drawGame(G); };

const review = r => Coach.review(C.parse(r.base), r.moves, r.evals, k => (r.base === C.START ? inBook(k) : null));

function finish(g) {
  g.over = true;
  const rec = { id: Date.now(), bot: g.bot, side: g.side, base: g.base, drill: g.drill, moves: g.moves, evals: g.evals, win: g.end.win, why: g.end.why, foe: g.foe, clock: g.clock ? timeName(TIMES[g.clock.i]) : '' };
  const rep = review(rec), r = rep[g.side], own = rep.plies.filter(p => p.side === g.side).length, won = !g.duo && g.end.win === g.side, serious = isReal(rec) && own >= 5;
  let rating = {};
  const had = S.xp;
  rec.acc = g.duo ? null : r.acc;
  S.current = null;
  if (g.moves.length) S.games.unshift(rec);
  if (g.drill) {
    if (!won && passed(rec)) rating.note = T('Цель достигнута: Вы удержали ничью.');
    if (passed(rec)) { xp(20); count('drills'); }
  } else if (serious) {
    rating = learn(rec, rep, g);
    xp(won ? 40 : 20);
    count('games');
    if (won) count('wins');
    if (g.ply.some((m, i) => m.castle && g.pos[i].t === g.side)) count('castle');
    const top = r.count.brilliant + r.count.great + r.count.best;
    if (top) count('best', top);
    if (own >= 10) { count('acc', r.acc, true); if (!r.count.blunder) count('clean'); }
  } else if (isReal(rec)) rating.note = T('Меньше пяти ходов: в рейтинг и задания не идёт.');
  // Победа с рейтингом: на главном экране и на «Тропе» ждёт следующий по силе. Соперника, которого Вы уже сменили сами, не трогаем
  const next = won && rating.elo && S.set.bot === g.bot && BOTS[BOTS.findIndex(b => b.id === g.bot) + 1];
  if (next && g.bot !== 'mirror') { S.set.bot = next.id; rating.note = T('Следующий соперник: {name}, {elo}', { name: next.name, elo: power(next) }); }
  rating.xp = S.xp - had;
  if (S.set.quips && serious && g.end.win) rating.word = Quips.last(g, won, S.heard);
  saveGames();
  drawGame(g);
  // Закрыв окно, партию можно рассмотреть, и те же кнопки появляются внизу экрана
  const again = () => (g.drill ? DO.drill(g.drill) : begin({ bot: g.bot, side: g.side, base: g.base, clock: g.clock && newClock(g.clock.i) }));
  g.act = v => (v === 'rep' ? go('report', rec, 'reports') : v === 'again' ? again() : go('play'));
  const btns = `${g.moves.length ? `<button class="btn big" data-pick="rep">${T('Открыть отчёт')}</button>` : ''}<div class="row"><button class="btn ghost" data-pick="again">${T('Повторить#партию')}</button><button class="btn ghost" data-pick="home">${T('На главную')}</button></div>`;
  $('.talk').hidden = true;
  $('.tools').outerHTML = `<div class="ends wait">${btns.replace(/data-pick="/g, 'data-do="end:')}</div>`;
  const p = cur(g), loser = g.end.win && g.end.why !== 'время вышло' ? C.king(p.b, C.other(g.end.win)) : -1;
  Feel.ending(g.board, loser).then(() => {
    if (G !== g) return;
    ask(resultCard(rec, rating) + btns + `<button class="shut" data-pick="" aria-label="${T('Посмотреть доску')}">${ic('close')}</button>`, v => v && g.act(v), 'result');
    Final.play(sheet, { set: S.set.pieces, theme: S.set.theme });
  });
}

// Итог партии: сценку сверху рисует final.js. «Вдвоём» выигравший показан как свой
function resultCard(rec, { elo, diff, note, xp, word }) {
  const kind = rec.bot === 'duo' ? (rec.win ? 'w' : 'd') : outcome(rec)[1], own = (rec.bot === 'duo' && rec.win) || rec.side;
  const cell = (name, v, more = '') => `<div><dt>${name}</dt><dd>${v}${more}</dd></div>`;
  const cells = rec.acc === null ? '' : cell(T('Точность'), rec.acc + '%') + (elo ? cell(T('Эло'), elo, diff ? `<em class="${diff < 0 ? 'less' : ''}">${diff < 0 ? '−' : '+'}${Math.abs(diff)}</em>` : '') : '') + cell(T('Ходов'), Math.ceil(rec.moves.length / 2));
  return `${Final.html(kind, own, rec.why === 'время вышло')}<h2>${outcome(rec)[0]}</h2><p>${T(rec.why)[0].toUpperCase() + T(rec.why).slice(1)}${xp ? ` <em>${T('+{n} опыта', { n: xp })}</em>` : ''}</p>${word ? `<div class="lastword">${ava(botBy(rec.bot))}<q>${esc(word)}</q></div>` : ''}${cells && `<dl>${cells}</dl>`}${note ? `<p class="note">${note}</p>` : ''}`;
}

// ── Отчёты ───────────────────────────────────────────────
const outcome = r => (r.why === Logic.OPEN ? [T('Без результата'), 'd'] : r.bot === 'duo' || r.foreign ? [!r.win ? T('Ничья') : r.win === 'w' ? T('Победа белых') : T('Победа чёрных'), 'd'] : !r.win ? [T('Ничья'), 'd'] : r.win === r.side ? [T('Победа'), 'w'] : [T('Поражение'), 'l']);
function chart(vals, w = 300, h = 70) {
  const lo = Math.min(...vals) - 20, hi = Math.max(...vals) + 20;
  return `<svg class="line" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${vals.map((v, i) => `${(i / Math.max(1, vals.length - 1) * w).toFixed(1)},${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`).join(' ')}"/></svg>`;
}
// Хранятся последние 200 значений: когда их столько, начало графика уже не первый рейтинг
function trend(vals, forms) {
  const n = vals.length - 1, d = vals[n] - vals[0], gain = `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}`, top = Math.max(...vals), count = `${n} ${plural(n, ...forms)}`;
  return `${chart(vals)}<p class="trend">${(vals.length < 200 ? [T('Первый {n}', { n: vals[0] }), T('Лучший {n}', { n: top }), T('{gain} за {count}', { gain, count })] : [T('Последние {count}', { count }), T('Лучший {n}', { n: top }), gain]).map(t => `<span>${t}</span>`).join('')}</p>`;
}
const shelf = { tab: 'stat', kind: '', n: 30 };
DO.ptab = tab => { shelf.tab = tab; swap(); };
DO.shelf = kind => { Object.assign(shelf, { kind, n: 30 }); repaint(); };
DO.shelfMore = () => { shelf.n += 30; repaint(); };
SCREENS.reports = () => {
  const list = S.games.map((g, i) => [g, i]).filter(([g]) => !shelf.kind || (!g.foreign && g.bot !== 'duo' && outcome(g)[1] === shelf.kind));
  const real = S.games.filter(isReal), won = real.filter(g => g.win === g.side).length, draw = real.filter(g => !g.win).length;
  const accs = real.filter(g => g.acc !== null).slice(0, 20), z = S.puzzle;
  const rate = real.length ? Math.round(won / real.length * 100) : 0, num = (v, t) => `<p><span>${t}</span><b>${v}</b></p>`;
  const stat = () => `<section class="card sum"><div class="ring"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.500"/><circle class="arc" cx="18" cy="18" r="15.500" pathLength="100" stroke-dasharray="${rate} 100"/></svg><div><b>${real.length ? rate + '%' : '–'}</b><small>${T('побед')}</small></div></div>
    <div class="pairs">${num(real.length, T('Партии'))}${num(won, T('Победы'))}${num(draw, T('Ничьи'))}${num(real.length - won - draw, T('Поражения'))}${num(accs.length ? Math.round(accs.reduce((s, g) => s + g.acc, 0) / accs.length) + '%' : '–', T('Точность'))}</div></section>
  <section class="card"><h2>${T('Рейтинг Эло')}<em>${S.elo}</em></h2><p class="note">${T('Примерная сила Вашей игры. Считается по партиям с компьютером без подсказок.')}</p>${S.hist.length > 2 ? trend(S.hist, ['партию', 'партии', 'партий']) : `<p class="note">${T('График появится после нескольких партий без подсказок.')}</p>`}</section>
  <section class="card"><h2>${T('Рейтинг в задачах')}<em>${z.rating}</em></h2>${z.hist.length > 2 ? trend(z.hist, ['задачу', 'задачи', 'задач']) : `<p class="note">${T('График появится после нескольких задач.')}</p>`}<p class="note">${T('Считается отдельно, по сложности задач, и с Эло не совпадает.')}</p><p class="note">${T('Решено {a}, с ошибкой {b}. Рекорд на время: {n}.', { a: z.solved, b: z.failed, n: S.rush })}</p></section>
  <section class="list">${line('weak', mini('B'), T('Слабые места'), T('Где Вы теряете очки и что с этим делать'))}${line('medals', mini('Q'), T('Достижения'), T('Получено {a} из {b}', { a: Object.keys(S.medals).length, b: Logic.MEDALS.length }))}</section>`;
  const past = () => `${S.games.length ? `<div class="seg four" role="radiogroup" aria-label="${T('Какие партии показать')}">${[['', T('Все')], ['w', T('Победы')], ['d', T('Ничьи')], ['l', T('Поражения')]].map(([k, t]) => `<button role="radio" aria-checked="${shelf.kind === k}" data-do="shelf:${k}">${t}</button>`).join('')}</div>
  ${list.length ? `<div class="list">${list.slice(0, shelf.n).map(([g, i]) => {
    const [t, k] = outcome(g), b = botBy(g.bot);
    return line('report:' + i, ava(b), g.drill ? DRILLS.find(d => d.id === g.drill)?.name : g.bot === 'pgn' ? `${T(g.white)} – ${T(g.black)}` : b.name, `${T('{date}, ходов: {n}', { date: onDay(g.id), n: Math.ceil(g.moves.length / 2) })}${g.clock ? `, ${clockOf(g.clock)}` : ''}`, `<em class="res ${k}">${t}<small>${g.acc === null ? '' : g.acc + '%'}</small></em>`);
  }).join('')}</div>` : `<p class="note">${T('Таких партий пока нет.')}</p>`}${list.length > shelf.n ? `<button class="btn ghost wide" data-do="shelfMore">${T('Показать ещё')}</button>` : ''}` : `<div class="card empty"><p>${T('Сыграйте первую партию, и здесь появится её разбор.')}</p><button class="btn" data-do="tab:play">${T('Выбрать соперника')}</button></div>`}
  <section class="list">${line('import', sign('reports'), T('Разобрать чужую партию'), T('Вставьте запись в формате PGN'))}${S.games.length ? line('pgnAll', sign('disk'), T('Сохранить все партии'), T('Один файл PGN')) : ''}</section>`;
  view.innerHTML = `${page(T('Прогресс'))}${ears('ptab', shelf.tab, [['stat', T('Статистика'), 'reports'], ['hist', T('История'), 'clock']])}<div class="pane">${shelf.tab === 'stat' ? stat() : past()}</div>`;
  fitEars();
};
DO.report = i => go('report', S.games[i], 'reports');

let R = null;
SCREENS.report = g => {
  const rep = review(g), n = rep.plies.length, me = g.side, him = C.other(me), [low, top] = names(g);
  R = { g, rep, n, at: n, steps: 0 };
  const row = c => `<tr><td>${rep[me].count[c] || '·'}</td><th>${chip(c)}</th><td>${rep[him].count[c] || '·'}</td></tr>`;
  const pts = [rep.plies[0].a, ...rep.plies.map(p => p.b)].map((e, i) => [i / n * 300, 80 - Coach.win(e.v, 'w') * 0.8]);
  // Отличные ходы ничего не теряют, поэтому отбираем их отдельно: иначе в длинной партии их вытеснят ошибки
  const every = rep.plies.map((p, i) => [p, i]), pick = (...cls) => every.filter(([p]) => cls.includes(p.cls));
  const fine = [...pick('brilliant'), ...pick('great')].slice(0, 4), poor = pick('mistake', 'blunder').sort((x, y) => y[0].loss - x[0].loss).slice(0, 8 - fine.length);
  const key = [...fine, ...poor].sort((x, y) => x[1] - y[1]);
  // «Лучших» много: их точки мельче и лежат под остальными
  const dots = [...pick('best'), ...pick('great', 'dubious', 'mistake', 'blunder'), ...pick('brilliant')];
  const phase = [['open', T('Дебют')], ['mid', T('Середина игры')], ['end', T('Эндшпиль')]].filter(([k]) => rep[me][k] !== null);
  const cell = i => { const p = rep.plies[i]; return p ? `<button data-do="step:${i + 1}" style="--c:${Coach.CLASSES[p.cls].color}">${C.ru(C.san(p.pos, p.move))}<b${plainMove(p.cls) ? ' class="plain"' : ''}>${markOf(p.cls)}</b></button>` : '<span></span>'; };
  // Партия могла начаться с хода чёрных: тогда первая клетка пустая
  const odd = +(rep.plies[0].side === 'b'), rows = Array.from({ length: Math.ceil((n + odd) / 2) }, (_, k) => `<i>${rep.plies[0].pos.n + k}.</i>${k || !odd ? cell(k * 2 - odd) : '<span>…</span>'}${cell(k * 2 + 1 - odd)}`).join('');
  const way = pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join(' L');
  view.innerHTML = `${topbar(T('Анализ'))}
  ${ears('rtab', 'game', [['game', T('Партия'), 'board'], ['sum', T('Выводы'), 'reports']])}
  <div id="r-game"><div class="arena calls"><div id="b"></div></div>
  <div class="moves" id="moves">${rows}</div>
  <div class="coach bare" id="coach" aria-live="polite"></div>
  <button class="graph${n > 80 ? ' long' : ''}" id="graph" aria-label="${T('График оценки: коснитесь, чтобы перейти к ходу')}"><svg viewBox="0 0 300 80" preserveAspectRatio="none"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mark)" stop-opacity=".34"/><stop offset="1" stop-color="var(--mark)" stop-opacity="0"/></linearGradient></defs><path class="area" d="M0 80 L${way} L300 80z"/><path class="way" d="M${way}"/></svg>${dots.map(([p, i]) => `<i class="d-${p.cls}" style="left:${(i + 1) / n * 100}%;top:${pts[i + 1][1] / 80 * 100}%;background:${Coach.CLASSES[p.cls].color}"></i>`).join('')}<u id="dot"></u><b id="tag"></b></button>
  <div class="acts"><button class="btn" data-do="retry">${ic('play')}${T('Играть отсюда')}</button><button class="btn ghost" data-do="vars">${ic('bulb')}${T('Варианты')}</button></div>
  <div id="vars" class="vars" aria-live="polite"></div>
  <button class="btn ghost wide" data-do="pgn">${ic('disk')}${T('Сохранить PGN')}</button>
  <div class="walk"><button data-do="step:prev" aria-label="${T('Предыдущий ход')}">${ic('prev')}</button><button class="go" data-do="auto" aria-label="${T('Показать партию')}">${ic('play')}</button><button data-do="step:next" aria-label="${T('Следующий ход')}">${ic('next')}</button></div></div>
  <div id="r-sum" hidden><section class="card verdict"><div class="acc"><div><b>${rep[me].acc ?? '–'}<small>%</small></b><span>${low}</span></div><div><b>${rep[him].acc ?? '–'}<small>%</small></b><span>${top}</span></div></div><p>${g.bot === 'duo' || g.foreign ? '' : esc(Coach.summary(rep, me)) + ' '}${outcome(g)[0]}: ${esc(T(g.why))}.</p></section>
  ${phase.length ? `<section class="card"><h2>${T('Точность по стадиям')}${low === T('Вы') ? '' : `: ${low}`}</h2>${phase.map(([k, t]) => `<div class="meter"><span>${t}</span><i><u style="width:${rep[me][k]}%"></u></i><b>${rep[me][k]}%</b></div>`).join('')}</section>` : ''}
  ${key.length ? `<section><h2>${T('Ключевые моменты')}</h2><div class="list">${key.map(([p, i]) => `<button data-do="step:${i + 1}"><span class="mv">${p.pos.n}${p.side === 'w' ? '.' : '…'} ${C.ru(C.san(p.pos, p.move))}</span>${chip(p.cls)}</button>`).join('')}</div></section>` : ''}
  <section class="card"><h2>${T('Все ходы')}</h2><table class="cls"><thead><tr><td>${low}</td><th></th><td>${top}</td></tr></thead>${Object.keys(Coach.CLASSES).map(row).join('')}</table></section></div>`;
  fitEars();
  R.pts = pts;
  R.board = new Board($('#b'));
  $('#graph').onclick = e => { const r = $('#graph').getBoundingClientRect(); jump(Math.round((e.clientX - r.left) / r.width * n)); };
  jump(n, true);
};
DO.rtab = k => {
  $('#r-game').hidden = k !== 'game';
  $('#r-sum').hidden = k !== 'sum';
  $('.ears').style.setProperty('--i', +(k === 'sum'));
  if (!calm.matches) $('#r-' + k).animate([{ opacity: 0 }, { opacity: 1 }], 200);
  document.querySelectorAll('.ears button').forEach(b => b.setAttribute('aria-selected', b.dataset.do === 'rtab:' + k));
  view.scrollTop = 0;
};
function jump(to, quiet) {
  const { rep, n, g } = R, i = Math.max(0, Math.min(n, to)), p = rep.plies[i - 1], fwd = i === R.at + 1;
  R.at = i;
  R.show = null;
  $('#vars').innerHTML = '';
  const pos = R.pos = p ? C.play(p.pos, p.move) : rep.plies[0].pos;
  const bad = p && Coach.BAD.includes(p.cls);
  R.board.set({ pos, flip: g.side === 'b', last: p?.move, badges: p ? [{ sq: p.move.to, cls: p.cls }] : [], arrows: bad && p.a.best ? [p.a.best] : [], anim: fwd ? p.move : null });
  $('#coach').innerHTML = p ? coachText(Coach.explain({ pos: p.pos, move: p.move, a: p.a, b: p.b, cls: p.cls, mine: p.side === g.side, opening: p.opening }), p.cls, `<span class="sc">${Coach.showScore(p.b.v)}</span>`) : `<p>${T('Начальная позиция. Листайте ходы стрелками.')}</p>`;
  Marks.play(R.board, p?.move, p?.cls, { stay: true });
  const [x, y] = [i / n * 100, R.pts[i][1] / 80 * 100], tag = $('#tag');
  $('#dot').style.cssText = `left:${x}%;top:${y}%${p && !plainMove(p.cls) ? `;--mark:${Coach.CLASSES[p.cls].color}` : ''}`;
  tag.textContent = Coach.showScore(p ? p.b.v : rep.plies[0].a.v);
  tag.style.cssText = `left:clamp(24px, ${x}%, calc(100% - 24px));top:${y > 45 ? y - 34 : y + 34}%`;
  const box = $('#moves'), at = box.querySelector(`[data-do="step:${i}"]`);
  box.querySelector('.on')?.classList.remove('on');
  at?.classList.add('on');
  // Показанный ход держим посередине строки. Рядом едем плавно, издалека переходим сразу
  const left = at ? at.offsetLeft - (box.clientWidth - at.offsetWidth) / 2 : 0;
  box.scrollTo({ left, behavior: quiet || calm.matches || Math.abs(left - box.scrollLeft) > box.clientWidth ? 'auto' : 'smooth' });
  if (quiet) return;
  if (p) Feel.land(R.board, p.move, { sound: moveSound(pos, p.move), still: !fwd });
  if (++R.steps === Math.min(8, n)) { count('reports'); save(); }
}
// Проигрывает партию ход за ходом, на важных ходах задерживается
DO.auto = async () => {
  const r = R, set = on => { r.auto = on; if (R === r && here === 'report') $('.walk .go').innerHTML = ic(on ? 'pause' : 'play'); };
  if (r.auto) return set(null);
  const run = {};
  set(run);
  if (r.at >= r.n) { jump(0, true); await wait(600); }
  const on = () => R === r && r.auto === run && here === 'report';
  while (on() && r.at < r.n) { jump(r.at + 1); await wait(Marks.time(r.rep.plies[r.at - 1].cls) + (notable(r.rep.plies[r.at - 1].cls) ? 300 : 0)); }
  if (on()) set(null);
};
DO.step = a => { if (R.auto) DO.auto(); jump({ first: 0, prev: R.at - 1, next: R.at + 1, last: R.n }[a] ?? +a); if (!isNaN(a)) { if ($('#r-game').hidden) DO.rtab('game'); else view.scrollTo({ top: 0, behavior: 'smooth' }); } };
// Три лучших продолжения показанной позиции. Касание проигрывает вариант на доске
DO.vars = async () => {
  const r = R, at = r.at, pos = r.pos, box = $('#vars'), same = () => R === r && r.at === at && here === 'report' && box.isConnected;
  jump(at, true);
  if (C.result(pos)) { box.innerHTML = `<p class="note">${T('Партия здесь уже закончена.')}</p>`; return; }
  box.innerHTML = `<p class="note">${T('Считаю варианты…')}</p>`;
  let found;
  try { found = await Engine.search({ base: C.fen(pos), turn: pos.t, multipv: 3, movetime: 1500 }); } catch (e) { console.error(e); if (same()) box.innerHTML = `<p class="note">${T('Движок не ответил. Попробуйте ещё раз.')}</p>`; return; }
  if (!found || !same()) return;
  r.lines = found.lines.map(l => {
    let p = pos;
    const plies = l.pv.slice(0, 8).map(u => { const m = C.find(p, u), x = { pos: p, move: m, text: `${p.t === 'w' ? p.n + '. ' : ''}${C.ru(C.san(p, m))}` }; p = C.play(p, m); return x; });
    return { v: l.v, plies };
  });
  box.innerHTML = r.lines.map((l, i) => `<button data-do="show:${i}"><b>${Coach.showScore(l.v)}</b><span>${pos.t === 'b' ? `${pos.n}… ` : ''}${l.plies.map(x => x.text).join(' ')}</span></button>`).join('');
};
DO.show = async i => {
  const r = R, run = r.show = {}, { plies } = r.lines[i];
  view.scrollTo({ top: 0, behavior: 'smooth' });
  for (const { pos, move } of plies) {
    Marks.stop(r.board);
    const next = C.play(pos, move);
    r.board.set({ pos: next, flip: r.g.side === 'b', last: move, anim: move });
    $('#coach').innerHTML = `<p>${T('Вариант движка. Чтобы вернуться к партии, нажмите любую стрелку.')}</p>`;
    Feel.land(r.board, move, { sound: moveSound(next, move) });
    await wait(800);
    if (R !== r || r.show !== run || here !== 'report') return;
  }
};
DO.retry = () => {
  // Встаём перед показанным ходом, чтобы сыграть его иначе
  const p = R.rep.plies[Math.min(R.at, R.n) - 1] || R.rep.plies[0], g = R.g;
  const at = p.side === g.side ? p.pos : C.play(p.pos, p.move);
  if (C.result(at)) return;
  guard(() => begin({ bot: g.bot === 'pgn' ? 'mirror' : g.bot, side: g.side, base: C.fen(at) }));
};

// ── Задачи ───────────────────────────────────────────────
const due = () => Logic.dueList(S.rep, Q.day());
DO.later = () => toast(T('<b>Повторение</b>Исправленные задачи возвращаются через {days} дней', { days: Logic.GAPS.join(', ').replace(/, (\d+)$/, T(' и ') + '$1') }), 'repeat');
SCREENS.puzzles = () => {
  settle();
  const z = S.puzzle;
  const ready = due().length, own = S.own.length;
  view.innerHTML = `${page(T('Задачи'))}
  <section class="card pz"><div><small>${T('Рейтинг в задачах')}</small><b>${z.rating}</b></div><button class="btn" data-do="solve:rated">${T('Решать')}</button></section>
  <section class="list">${line('solve:rush', sign('clock'), T('На время'), T('3 минуты, 3 ошибки. Рекорд {n}', { n: S.rush }))}
  ${line('daily', mini('K'), T('Задача дня'), S.daily === Q.day() ? T('Решена') : T('Ждёт Вас'), ic(S.daily === Q.day() ? 'check' : 'next'))}
  ${own ? line('solve:own', mini('R'), T('Ошибки из Ваших партий'), T('{count}, где был ход сильнее', { count: `${own} ${plural(own, 'позиция', 'позиции', 'позиций')}` })) : ''}
  ${Object.keys(S.rep).length ? line(ready ? 'solve:repeat' : 'later', mini('Q'), T('Повторение'), ready ? T('Сегодня: {count}', { count: `${ready} ${plural(ready, 'задача', 'задачи', 'задач')}` }) : T('На сегодня всё. Дальше: {date}', { date: onDay(Object.values(S.rep).map(r => r[1]).sort()[0] + 'T12:00') }), ic(ready ? 'next' : 'check')) : ''}
  ${z.wrong.length ? line('solve:wrong', mini('N'), T('Нерешённые задачи'), `${z.wrong.length} ${plural(z.wrong.length, 'задача', 'задачи', 'задач')}`) : ''}</section>
  ${quests()}
  <section><h2>${T('По темам')}</h2>${Object.entries(THEME_GROUPS).map(([name, keys]) => `<h3>${T(name)}</h3><div class="themes">${keys.filter(t => PUZ.themes.includes(t)).map(t => `<button data-do="solve:theme:${t}">${THEMES[t]}</button>`).join('')}</div>`).join('')}</section>`;
};
DO.daily = () => PUZ.list.length && go('puzzle', { mode: 'daily' }, 'puzzles');
DO.solve = (mode, theme) => PUZ.list.length && go('puzzle', { mode, theme }, 'puzzles');

function choose(rating, theme) {
  const t = theme ? PUZ.themes.indexOf(theme) : -1;
  let pool = PUZ.list.map((p, i) => i).filter(i => t < 0 || PUZ.list[i][3].includes(t));
  const fresh = pool.filter(i => !S.puzzle.seen.includes(i));
  if (fresh.length) pool = fresh;
  pool.sort((a, b) => Math.abs(PUZ.list[a][2] - rating) - Math.abs(PUZ.list[b][2] - rating));
  return pool[Math.floor(Math.random() * Math.min(15, pool.length))];
}

let P = null;
SCREENS.puzzle = ({ mode, theme }) => {
  const title = { rated: T('Задачи'), rush: T('На время'), daily: T('Задача дня'), wrong: T('Нерешённые задачи'), repeat: T('Повторение'), own: T('Ошибки из партий'), theme: THEMES[theme] }[mode];
  view.innerHTML = `${topbar(title, '<span class="stat" id="stat"></span>')}<div class="coach" id="coach" aria-live="polite"></div><div class="arena"><div id="b"></div></div><div class="acts" id="acts"></div>`;
  const run = { mode, theme, score: 0, miss: 0, until: mode === 'rush' ? Date.now() + 180000 : 0 };
  const board = new Board($('#b'), (m, d) => solveMove(m, d));
  const timer = mode === 'rush' && setInterval(() => { stat(); if (!run.over && Date.now() >= run.until) { run.over = true; rushEnd(run); } }, 250);
  leave = () => { P = null; clearInterval(timer); settle(); };
  nextPuzzle(run, board);
};
const signed = n => (n < 0 ? '−' : '+') + Math.abs(n);
function stat() {
  if (!P || P.run.over) return;
  const { run } = P;
  if (run.mode === 'rush') {
    const s = Math.max(0, Math.ceil((run.until - Date.now()) / 1000));
    $('#stat').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('.bar h1').innerHTML = `${T('Счёт {n}', { n: run.score })}<small>${T('Ошибок {n} из 3', { n: run.miss })}</small>`;
  } else $('#stat').textContent = run.mode === 'daily' ? '' : run.mode === 'own' ? T('осталось {n}', { n: S.own.length }) : run.mode === 'repeat' ? T('осталось {n}', { n: due().length }) : run.mode === 'wrong' ? T('осталось {n}', { n: S.puzzle.wrong.length }) : T('Рейтинг {n}', { n: S.puzzle.rating });
  // Изменение рейтинга стоит под самим рейтингом до следующей задачи
  if (P.diff) $('#stat').innerHTML += `<small class="${P.diff > 0 ? 'up' : 'down'}">${signed(P.diff)}</small>`;
}
// Ход словами: «пешка g2 → g3». Фигура названа всегда, поля не разрываются переносом
const told = m => `${Coach.NOM[m.piece.toLowerCase()]} ${C.sq(m.from)}\u00a0→\u00a0${C.sq(m.to)}${m.castle ? ` (${T('рокировка')})` : m.promo ? ` (${Coach.NOM[m.promo]})` : ''}`;
// Позиция из своей партии: соперник уже сходил, искать нужно один ход
function nextOwn(run, board) {
  const own = S.own[0], pos = C.parse(own.fen);
  P = { run, board, own, line: [null, own.best], k: 1, pos, last: null, ready: true, side: pos.t, failed: false, done: false };
  stat();
  const date = onDay(own.id);
  drawPuzzle(T('Партия {date}, соперник: {name}. Вы сыграли: {move}. Найдите ход сильнее.', { date, name: names(own)[1], move: told(C.find(pos, own.was)) }));
}
async function nextPuzzle(run, board) {
  Marks.stop(board);
  settle();
  if (run.mode === 'own') return nextOwn(run, board);
  // Каждая третья задача на рейтинг берётся из темы, где Вы чаще ошибаетесь в партиях
  const weak = run.mode === 'rated' && Math.random() < 1 / 3 && weakNow().kinds[0], theme = weak ? Logic.KINDS[weak[0]].theme : run.theme;
  const i = run.mode === 'daily' ? dailyIndex() : run.mode === 'wrong' ? S.puzzle.wrong[0] : run.mode === 'repeat' ? due()[0] : choose(run.mode === 'rush' ? 450 + run.score * 70 : S.puzzle.rating, theme);
  const z = puzzleStart(i);
  // Рейтинг меняют «Задачи» и темы. Знакомая задача его не меняет: ответ уже известен
  const rates = run.mode === 'rated' || run.mode === 'theme', known = rates && S.puzzle.seen.includes(i);
  const p = P = { run, board, i, line: z.moves, k: 1, pos: z.before, last: null, side: z.pos.t, failed: false, done: false, miss: 0, diff: 0 };
  if (rates && !known) Object.assign(p, { open: true, gain: rated(i, 1), fee: -rated(i, 0) });
  stat();
  drawPuzzle(`${run.mode === 'theme' ? THEME_NOTES[run.theme] + '<br>' : ''}${T(p.side === 'w' ? 'Белые начинают.' : 'Чёрные начинают.')}${run.mode === 'theme' ? '' : ' ' + T('Найдите лучший ход.')}${known ? ' ' + T('Эту задачу Вы уже видели, рейтинг не изменится.') : ''}`);
  await wait(run.mode === 'rush' ? 250 : 600);
  if (P !== p) return;
  p.pos = z.pos;
  p.last = z.first;
  p.ready = true;
  Feel.land(p.board, z.first, { sound: moveSound(z.pos, z.first) });
  drawPuzzle(null, z.first);
}
function drawPuzzle(text, anim, extra = {}) {
  const p = P, fee = p.open && p.miss < 2 && p.fee, note = fee ? `<small>${T('−{n} рейтинга', { n: fee })}</small>` : '';
  p.board.set({ pos: p.pos, flip: p.side === 'b', last: p.last, side: p.done || p.lock ? null : p.side, anim, ...extra });
  if (text) $('#coach').innerHTML = `<p>${text}</p>`;
  $('#acts').innerHTML = p.done ? (p.run.mode === 'daily' ? `<button class="btn" data-do="back">${T('Готово')}</button>` : p.run.mode === 'rush' ? '' : `<button class="btn" data-do="pnext">${T('Следующая')}</button>`)
    : p.run.mode === 'rush' ? '' : `<button class="btn ghost" data-do="phint">${ic('bulb')}<span>${T('Подсказка')}${note}</span></button><button class="btn ghost" data-do="pshow">${ic('eye')}<span>${T('Решение')}${note}</span></button>`;
}
// Первая ошибка, подсказка или показ решения: задача уже не решена с первой попытки
function fail(p) {
  if (p.failed) return;
  p.failed = true;
  const z = S.puzzle, { mode } = p.run;
  // Повтор решённой задачи дня ничего не меняет
  if (mode === 'daily' && S.daily === Q.day()) return;
  Q.today(S).c.row = 0;
  if (mode !== 'rush' && !p.own) {
    z.failed++;
    if (!z.seen.includes(p.i)) z.seen.push(p.i);
    if (mode !== 'repeat' && !z.wrong.includes(p.i)) z.wrong.push(p.i);
    if (z.wrong.length > 100) z.wrong.shift();
  }
  save();
}
// На сколько изменит рейтинг эта задача: score 1 — решена, 0 — нет
function rated(i, score) {
  const { rating, solved, failed } = S.puzzle, want = 1 / (1 + 10 ** ((PUZ.list[i][2] - rating) / 400));
  // Первые задачи быстро находят Ваш уровень
  return Math.max(400, Math.round(rating + (solved + failed < 19 ? 60 : 24) * (score - want))) - rating;
}
// Рейтинг меняется один раз за задачу. Решена сразу: плюс. Одна ошибка, а дальше сам: ничего.
// Две ошибки: минус в конце. Подсказка или показ решения: минус сразу, его цена стоит на кнопке
function rate(p, diff) {
  if (!p.open) return;
  p.open = false;
  p.diff = diff;
  S.puzzle.debt = 0;
  shift(diff);
}
function shift(diff) {
  const z = S.puzzle;
  z.rating = Math.max(400, z.rating + diff);
  z.hist.push(z.rating);
  if (z.hist.length > 200) z.hist.shift();
  save();
}
// Задачу бросили после ошибки, даже закрыв приложение: минус тот же, что за подсказку
function settle() {
  const { debt } = S.puzzle;
  if (!debt) return;
  S.puzzle.debt = 0;
  shift(-debt);
  toast(`<b>${T('Рейтинг {n} ({diff})', { n: S.puzzle.rating, diff: signed(-debt) })}</b>${T('Задача с ошибкой осталась нерешённой')}`, 'repeat');
}
async function solveMove(m, dragged) {
  const p = P;
  if (!p || p.done || p.lock) return;
  const next = C.play(p.pos, m);
  let right = C.uci(m) === p.line[p.k] || C.result(next)?.why === 'мат';
  if (!right && p.own && C.uci(m) !== p.own.was) {
    // В своей партии хороших ходов может быть несколько: спрашиваем движок
    p.lock = true;
    drawPuzzle(T('Проверяю ход…'));
    const e = await Engine.analyse(next, C.fen(next), [], 500).catch(e => console.error(e));
    if (P !== p) return;
    p.lock = false;
    if (!e) return drawPuzzle(T('Движок не ответил. Сделайте ход ещё раз.'));
    right = Coach.win(p.own.v, p.side) - Coach.win(e.v, p.side) < 3;
  }
  if (!right) {
    Sound.play('wrong');
    buzz(60);
    const before = { pos: p.pos, last: p.last };
    fail(p);
    p.miss++;
    if (p.open) { S.puzzle.debt = p.fee; save(); }
    p.lock = true;
    p.pos = next;
    p.last = m;
    const rush = p.run.mode === 'rush', out = rush && ++p.run.miss >= 3;
    stat();
    if (out) p.run.over = true;
    drawPuzzle(out ? T('Третья ошибка.') : rush ? T('Неверно. Следующая задача.') : `${T('Не то. Подумайте ещё раз.')}${!p.open || !p.fee ? '' : ' ' + (p.miss < 2 ? T('Решите сами, и рейтинг не изменится. Ещё ошибка, помощь или выход: −{n}.', { n: p.fee }) : T('В конце задачи: −{n} рейтинга.', { n: p.fee }))}`, dragged ? null : m, { badges: [{ sq: m.to, cls: 'mistake' }] });
    Feel.shake(p.board, m.to, Feel.lag(dragged));
    await wait(out ? 900 : 650);
    if (P !== p) return;
    if (out) return rushEnd(p.run);
    if (rush) return nextPuzzle(p.run, p.board);
    p.lock = false;
    Object.assign(p, before);
    drawPuzzle();
    return Feel.back(p.board, m);
  }
  p.pos = next;
  p.last = m;
  p.k++;
  if (p.k >= p.line.length || C.result(next)?.why === 'мат') return solved(p, m, dragged);
  Feel.land(p.board, m, { sound: moveSound(next, m), dragged, mine: true });
  p.lock = true;
  drawPuzzle(T('Верно. Продолжайте.'), dragged ? null : m);
  await wait(420);
  if (P !== p) return;
  reply(p);
}
function reply(p) {
  const r = C.find(p.pos, p.line[p.k++]);
  p.pos = C.play(p.pos, r);
  p.last = r;
  p.lock = false;
  Feel.land(p.board, r, { sound: moveSound(p.pos, r) });
  drawPuzzle(null, r);
}
async function solved(p, m, dragged) {
  const z = S.puzzle, { mode } = p.run;
  p.done = true;
  Feel.land(p.board, m, { sound: 'right', dragged, mine: !p.shown });
  // Звезда за решение с первой попытки. В задачах на время она успевает до следующей
  if (!p.failed) queueMicrotask(() => Marks.play(p.board, m, 'best', { delay: Feel.lag(dragged), speed: mode === 'rush' ? 3 : 1 }));
  if (p.own) {
    S.own.shift();
    // Сам нашёл ход, пусть и не сразу: ошибка исправлена. С помощью позиция уходит в конец очереди
    if (p.helped) S.own.push(p.own);
    else {
      xp(10);
      count('puzzles');
      if (!p.failed) count('row');
    }
    save();
    stat();
    const why = Coach.purpose(C.parse(p.own.fen), m), move = told(m);
    return drawPuzzle(`${p.helped ? `${T(p.shown ? 'Решение показано.' : 'Верный ход найден с подсказкой.')} ${T('Вернёмся к этой позиции позже.')}` : T('Верно! Ошибка исправлена.')} ${move[0].toUpperCase() + move.slice(1)}: ${why || T('сильнее всего')}.`, dragged ? null : m, { badges: [{ sq: m.to, cls: 'best' }] });
  }
  if (!z.seen.includes(p.i)) z.seen.push(p.i);
  if (z.seen.length > 3000) z.seen.shift();
  const again = mode === 'repeat' || (!p.failed && z.wrong.includes(p.i));
  if (again) Logic.repeat(S.rep, p.i, mode === 'repeat' && !p.failed, Q.day());
  // Повтор уже решённой задачи дня ничего не добавляет
  const replay = mode === 'daily' && S.daily === Q.day();
  if (replay) z.wrong = z.wrong.filter(i => p.failed || i !== p.i);
  else if (!p.failed) {
    z.solved++;
    z.wrong = z.wrong.filter(i => i !== p.i);
    xp(5);
    count('puzzles');
    count('row');
  } else if (mode === 'wrong') { z.wrong.push(z.wrong.shift()); }
  if (mode === 'daily' && !p.shown) { S.daily = Q.day(); count('daily'); feedWidget(); }
  if (mode === 'rush') p.run.score++;
  const calm = p.open && p.failed && p.miss < 2;
  rate(p, !p.failed ? p.gain : calm ? 0 : -p.fee);
  save();
  stat();
  const names = PUZ.list[p.i][3].map(t => THEMES[PUZ.themes[t]]).filter(Boolean).slice(0, 3).join(', ');
  drawPuzzle(`${T(p.shown ? 'Решение показано.' : p.helped ? 'Решено с подсказкой.' : p.failed ? 'Решено, но не с первой попытки.' : 'Верно!')} ${T('Тема: {name}.', { name: names.toLowerCase() })}${p.diff ? ' ' + T('Рейтинг {n} ({diff}).', { n: z.rating, diff: signed(p.diff) }) : calm ? ' ' + T('Рейтинг не изменился.') : ''}${replay ? ' ' + T('Повтор задачи дня в задания не идёт.') : p.failed && z.wrong.includes(p.i) && !again ? ' ' + T('Вернёмся к этой задаче позже.') : ''}${!again || mode === 'rush' ? '' : ' ' + (S.rep[p.i] ? T('Вернётся через {days}.', { days: `${Logic.GAPS[S.rep[p.i][0]]} ${plural(Logic.GAPS[S.rep[p.i][0]], 'день', 'дня', 'дней')}` }) : T('Задача выучена!'))}`, dragged ? null : m, { badges: [{ sq: m.to, cls: 'best' }] });
  if (mode === 'rush') { await wait(350); if (P === p) nextPuzzle(p.run, p.board); }
}
DO.pnext = () => {
  if (P.run.mode === 'wrong' && !S.puzzle.wrong.length) { toast(T('<b>Все ошибки исправлены</b>'), 'quest', 'prize'); return go('puzzles'); }
  if (P.run.mode === 'repeat' && !due().length) { toast(T('<b>На сегодня повторили всё</b>'), 'quest', 'prize'); return go('puzzles'); }
  if (P.run.mode === 'own' && !S.own.length) { toast(T('<b>Все ошибки из партий исправлены</b>'), 'quest', 'prize'); return go('puzzles'); }
  nextPuzzle(P.run, P.board);
};
// Помощь: минус сразу, если его ещё не было
function help(p) {
  p.helped = true;
  fail(p);
  rate(p, -p.fee);
}
DO.phint = () => {
  if (P.lock || P.k >= P.line.length || !P.ready) return;
  help(P);
  stat();
  drawPuzzle(T('Присмотритесь к выделенной фигуре.') + (P.diff ? ' ' + T('Рейтинг {n} ({diff}).', { n: S.puzzle.rating, diff: signed(P.diff) }) : ''), null, { marks: [P.line[P.k].slice(0, 2)] });
};
DO.pshow = async () => {
  const p = P;
  if (p.lock || !p.ready) return;
  help(p);
  stat();
  p.shown = p.lock = true;
  while (P === p && !p.done) {
    const m = C.find(p.pos, p.line[p.k++]);
    p.pos = C.play(p.pos, m);
    p.last = m;
    if (p.k >= p.line.length) { solved(p, m); return; }
    Feel.land(p.board, m, { sound: moveSound(p.pos, m) });
    drawPuzzle(T('Смотрите решение.'), m);
    await wait(800);
  }
};
function rushEnd(run) {
  run.record = run.score > S.rush;
  S.rush = Math.max(S.rush, run.score);
  if (run.score) count('rush', run.score, true);
  save();
  go('rushover', run, 'puzzles');
  Sound.play(run.record ? 'prize' : 'draw');
}
SCREENS.rushover = run => {
  const late = run.miss < 3, left = Math.max(0, Math.round((run.until - Date.now()) / 1000));
  view.innerHTML = `<div class="over ${run.record ? 'rec' : ''}"><span class="fin">${Pieces.svg(run.record ? 'Q' : 'p')}</span>
    <h1>${late ? T('Время вышло') : T('Игра окончена')}</h1><p class="big-n">${run.score}</p><p>${plural(run.score, 'задача решена', 'задачи решены', 'задач решено')}</p>
    <p class="note">${run.record ? T('Новый рекорд!') : T('Ваш рекорд: {n}', { n: S.rush })}<br>${T(late ? 'Ошибок: {n} из 3' : 'Ошибок: {n} из 3, оставалось {time}', { n: run.miss, time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` })}</p>
    <button class="btn big" data-do="solve:rush">${T('Повторить')}</button><button class="btn ghost" data-do="tab:puzzles">${T('К задачам')}</button></div>`;
};

// ── Уроки ────────────────────────────────────────────────
SCREENS.lessons = () => {
  const done = LESSONS.filter(l => S.lessons[l.id]).length, next = LESSONS.find(l => !S.lessons[l.id]), sections = [...new Set(LESSONS.map(l => l.section))];
  view.innerHTML = `${page(T('Уроки'))}
  <section class="card"><h2>${T('Пройдено')}<em>${of(done, LESSONS.length)}</em></h2><div class="xp"><i style="width:${done / LESSONS.length * 100}%"></i></div>${next ? `<div class="next">${mini(next.piece.toUpperCase())}<p><b>${esc(next.title)}</b><small>${esc(next.about)}</small></p></div><button class="btn wide" data-do="lesson:${next.id}">${done ? T('Продолжить') : T('Начать')}</button>` : ''}</section>
  <section class="list">${line('openings', mini('B'), T('Тренажёр дебютов'), T('Выучено {a} из {b} линий', { a: learned(), b: COURSE.reduce((n, o) => n + o.lines.length, 0) }))}</section>
  ${sections.map(s => [s, LESSONS.filter(l => l.section === s)]).map(([s, all]) => `<section><h2>${esc(s)}<em class="count">${of(all.filter(l => S.lessons[l.id]).length, all.length)}</em></h2><div class="list">${all.map(l => line('lesson:' + l.id, mini(l.piece.toUpperCase()), esc(l.title), esc(l.about), ic(S.lessons[l.id] ? 'check' : 'next'))).join('')}</div></section>`).join('')}`;
};
DO.lesson = id => go('lesson', LESSONS.find(l => l.id === id), 'lessons');

let L = null;
SCREENS.lesson = lesson => {
  view.innerHTML = `${topbar(esc(lesson.title))}<div class="dots" id="dots"></div><div class="coach" id="coach" aria-live="polite"></div><div class="arena"><div id="b"></div></div><div class="acts" id="acts"></div>`;
  L = { lesson, i: 0, board: new Board($('#b'), (m, d) => lessonMove(m, d)) };
  leave = () => { L = null; };
  lessonStep(0);
};
function lessonStep(i) {
  Marks.stop(L.board);
  const st = L.lesson.steps[i];
  Object.assign(L, { i, st, pos: C.parse(st.fen), k: 0, done: !st.line, last: null, lock: false });
  // Показательный шаг стоит той же стороной, что и ближайшее задание: доска не должна переворачиваться между ними
  const task = L.lesson.steps.slice(i).find(x => x.line);
  L.side = task ? C.parse(task.fen).t : L.pos.t;
  $('#dots').innerHTML = L.lesson.steps.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join('');
  drawLesson(st.text, null, { arrows: st.arrows, marks: st.marks });
}
function drawLesson(text, anim, extra = {}) {
  L.board.set({ pos: L.pos, flip: L.side === 'b', last: L.last, side: L.done || L.lock ? null : L.side, anim, ...extra });
  if (text) $('#coach').innerHTML = `<p>${esc(text)}</p>`;
  const final = L.i === L.lesson.steps.length - 1;
  $('#acts').innerHTML = `${L.i ? `<button class="btn ghost" data-do="lstep:-1">${T('Назад')}</button>` : ''}${L.done ? `<button class="btn" data-do="lstep:1">${final ? T('Завершить урок') : T('Дальше')}</button>` : L.st.hint ? `<button class="btn ghost" data-do="lhint">${ic('bulb')}${T('Подсказка')}</button>` : ''}`;
}
async function lessonMove(m, dragged) {
  const l = L, st = l.st;
  if (l.done || l.lock) return;
  if (!st.line[l.k].includes(C.uci(m))) {
    Sound.play('wrong');
    buzz(60);
    drawLesson(`${T('В задании нужен другой ход.')} ${st.text}`);
    return Feel.refuse(l.board, m, dragged);
  }
  const step = async (mv, still, mine) => {
    l.pos = C.play(l.pos, mv);
    l.last = mv;
    l.k++;
    l.done = l.k >= st.line.length;
    const mate = C.result(l.pos)?.why === 'мат';
    Feel.land(l.board, mv, { sound: l.done ? (mate ? 'mate' : 'right') : moveSound(l.pos, mv), dragged: still, mine });
    drawLesson(l.done ? st.done || T('Верно!') : null, still ? null : mv, l.done ? { badges: [{ sq: mv.to, cls: 'best' }] } : {});
    if (l.done) Marks.play(l.board, mv, 'best', { delay: Feel.lag(still) });
  };
  l.lock = st.line.length > l.k + 1;
  await step(m, dragged, true);
  if (l.done) return;
  await wait(480);
  if (L !== l || l.st !== st) return;
  l.lock = false;
  step(C.find(l.pos, st.line[l.k]));
}
DO.lhint = () => { if (!L.lock) drawLesson(L.st.hint); };
DO.lstep = d => {
  const i = L.i + +d;
  if (i < L.lesson.steps.length) return lessonStep(i);
  const { id, title } = L.lesson;
  if (!S.lessons[id]) { S.lessons[id] = true; xp(25); }
  count('lessons');
  save();
  toast(`<b>${T('Урок пройден')}</b>${esc(title)}`, 'lesson', 'prize');
  go('lessons');
};

// ── Настройки ────────────────────────────────────────────
// Клетка для примеров: фигура, вид клетки и подписи
const cell = (x, cls = '', label = '') => `<i class="cell ${cls}">${x ? Pieces.svg(x) : ''}${label}</i>`;
// Доска-образец: показывает, что включено в настройках под ней
const sample = () => {
  const s = S.set, put = { 2: ['k', s.chk && 'chk'], 6: ['', s.last && 'edge'], 14: ['p', s.last && 'edge'], 10: ['', s.hints && 'dot'], 18: ['R', 'sel'], 19: ['', s.hints && 'dot'], 20: ['', s.hints && 'dot'], 21: ['n', s.hints && 'hit'], 23: ['K'] };
  const name = i => { const c = `c${((i >> 3) + i + 1) % 2} ${put[i]?.[1] === 'sel' ? 's' : put[i]?.[1] === 'edge' ? 'm' : ''}`; return (i % 8 ? '' : `<b class="cr ${c}">${3 - (i >> 3)}</b>`) + (i > 15 ? `<b class="cf ${c}">${'abcdefgh'[i - 16]}</b>` : ''); };
  return `<div class="sample" aria-hidden="true"><div>${Array.from({ length: 24 }, (_, i) => cell(put[i]?.[0], `${((i >> 3) + i) % 2 ? '' : 'on'} ${put[i]?.[1] || ''}`, s.coords ? name(i) : '')).join('')}</div><p class="took">${s.taken ? [...'ppnb'].map(x => Pieces.svg(x)).join('') + '<small>+8</small>' : ''}</p></div>`;
};
let setTab = 'board';
DO.stab = k => { setTab = k; view.scrollTop = 0; swap(); };
SCREENS.settings = () => {
  const s = S.set, demo = (html, cls = '') => `<div class="demo ${cls}" aria-hidden="true">${html}</div>`;
  const sw = (k, t, pic = '') => `<div class="opt"><label class="sw"><span>${t}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>${pic && demo(pic)}</div>`;
  const hours = (k, a, b) => `<select data-set="${k}" aria-label="${k === 'from' ? T('С') : T('До')}">${Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}" ${s[k] === a + i ? 'selected' : ''}>${a + i}:00</option>`).join('')}</select>`;
  const part = (name, html) => `<section class="part-of"><h2>${name}</h2>${html}</section>`;
  const radio = (k, i, html, cls = '', more = '') => `<button class="${cls}" role="radio" aria-checked="${s[k] === i}" data-do="look:${k}:${i}" ${more}>${html}</button>`;
  view.innerHTML = `${parent ? topbar(T('Настройки')) : page(T('Настройки'))}${ears('stab', setTab, [['board', T('Доска'), 'board'], ['themes', T('Темы'), 'look'], ['more', T('Ещё'), 'more']])}<div class="pane">${{
    board: () => sample()
      + part(T('Фигуры'), `<div class="opt"><div class="sets" role="radiogroup" aria-label="${T('Вид фигур')}">${Pieces.SETS.map(([n], i) => radio('pieces', i, `<span class="trio">${['k', 'n', 'K', 'N'].map(x => Pieces.svg(x, i)).join('')}</span>${T(n)}`)).join('')}</div></div>`)
      + part(T('На доске'), sw('hints', T('Куда может пойти фигура')) + sw('last', T('Последний ход')) + sw('chk', T('Шах королю')) + sw('coords', T('Буквы и цифры')) + sw('taken', T('Взятые фигуры')))
      + part(T('Во время партии'), sw('live', T('Оценки ходов и слова тренера')) + sw('quips', T('Реплики соперника')) + sw('bar', T('Шкала перевеса над доской')) + sw('undo', T('Кнопки «вернуть» и «повторить»'))
        + `<div class="opt"><h3>${T('Вдвоём: поворот фигур')}</h3><div class="spin"><div role="radiogroup" aria-label="${T('Вдвоём: поворот фигур')}">${[[4, T('К своему игроку')], [0, T('Без поворота')], [1, T('К тому, кто ходит')], [2, T('К тому, кто ходит, сразу')], [3, T('Вся доска')]].map(([i, t]) => radio('faces', i, t, 'dotted')).join('')}</div>${demo([...'pqn'].map((x, i) => cell(x, i % 2 ? '' : 'on')).join('') + cell() + cell('', 'on') + cell() + [...'PQN'].map((x, i) => cell(x, i % 2 ? '' : 'on')).join(''), 'three spin-' + s.faces)}</div></div>`)
      + part(T('Звук и движение'), sw('sound', T('Звуки')) + sw('vibro', T('Вибрация')) + sw('anim', T('Анимации'))),
    themes: () => `${sw('icon', T('Иконка приложения как тема'), `<span class="tile" style="background:${Themes.icon(s.theme)[0]};--tw:${Themes.icon(s.theme)[1]}">${Pieces.svg('N', 0)}</span>`)}<p class="note">${T('Иконка сменится, когда Вы выйдете из приложения. Если ярлык пропадёт с рабочего стола, добавьте его снова из списка приложений.')}</p><div class="skins" role="radiogroup" aria-label="${T('Темы')}">${Themes.LIST.map(([n], i) => radio('theme', i, `<span class="five">${[...'rnqkRNQK'].map((x, k) => cell(x, ((k >> 2) + k) % 2 ? '' : 'on')).join('')}</span><small>${T(n)}${s.theme === i ? ic('check') : ''}</small>`, 'skin', `aria-label="${T(n)}" style="${Themes.skin(i)}"`)).join('')}</div>`,
    more: () => `${Lang.row()}${sw('remind', T('Звать поиграть каждый день'))}
      <div class="opt sw"><span>${T('Когда')}</span><div>${T('с {a} до {b}', { a: hours('from', 6, 20), b: hours('to', 8, 23) })}</div></div>
      <div class="opt sw"><span>${T('Сколько раз в день')}</span><select data-set="times" aria-label="${T('Сколько раз в день')}">${[1, 2, 3].map(n => `<option ${s.times === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      ${window.Phone ? `<div class="opt">${Phone.notifyOk() ? '' : `<button class="btn wide" data-do="allow">${T('Разрешить уведомления')}</button>`}<button class="btn ghost wide" data-do="testnote">${T('Пример уведомления')}</button></div>` : ''}
      <div class="opt"><h3>${T('Копия прогресса')}</h3><p class="note">${T('Партии, рейтинг, уроки и награды в одном файле. Сохраните его перед сменой телефона.')}</p><button class="btn wide" data-do="backup">${T('Сохранить в файл')}</button><button class="btn ghost wide" data-do="restore">${T('Восстановить')}</button><button class="btn ghost wide warn" data-do="wipe">${T('Удалить весь прогресс')}</button></div>
      ${Update.row()}
      <div class="opt legal"><h3>${T('О приложении')}</h3><p>${T('Соперники и разбор работают на движке Stockfish 19, задачи и названия дебютов взяты из открытых баз Lichess.')}</p><button class="btn ghost wide" data-do="licenses">${T('Лицензии')}</button></div>
      <div class="dev"><small>${T('Разработчик')}</small><button class="btn ghost" data-do="author" aria-label="${T('{name}, профиль на GitHub, откроется в браузере', { name: DEV })}">${DEV}${ic('out')}</button><small>${T('Шахматы, версия {n}', { n: VERSION })}</small></div>`,
  }[setTab]()}</div>`;
  fitEars();
};
document.addEventListener('change', e => {
  if ('plus' in e.target.dataset) return setClock(clockAt(TIMES[S.set.clock][0], e.target.checked));
  const k = e.target.dataset.set, s = S.set;
  if (!k) return;
  s[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value;
  if (s.to <= s.from) { if (k === 'from') s.to = s.from + 1; else s.from = s.to - 1; repaint(); }
  save();
  applySettings();
  if (view.querySelector('.sample')) view.querySelector('.sample').outerHTML = sample();
  if (k === 'sound' && s.sound) Sound.play('move');
  if (k === 'vibro') buzz(40);
  if (k === 'remind' && s.remind && window.Phone && !Phone.notifyOk()) Phone.askNotify();
});
DO.look = (k, i) => { if (k === 'theme') melt(view, Themes.css(S.set.theme)); S.set[k] = +i; save(); applySettings(); repaint(); };
function applySettings() {
  Sound.set(S.set.sound);
  Pieces.use(S.set.pieces);
  S.set.theme = Themes.near(S.set.theme);
  const { remind: on, from, to, times, theme, icon } = S.set, root = document.documentElement.classList;
  Themes.apply(theme);
  root.toggle('coords', S.set.coords);
  root.toggle('calm', calm.matches);
  if (window.Phone) Phone.theme(parseInt(Themes.colors(theme).bg.slice(1), 16), !!Themes.LIST[theme]?.[7]);
  if (window.Phone) Phone.icon(icon ? Themes.door(theme) : 0);
  window.Phone?.lang?.(I18N.lang);
  if (window.Phone) Phone.schedule(JSON.stringify({ on, from, to, times }));
}
// Открывают из меню партии: «Назад» вернёт в неё
// Партию без ходов тоже запоминаем, чтобы вернуться в неё. Выход на главную такую запись убирает
DO.settings = () => { const g = G; go('settings', undefined, 'resume'); if (g && !g.over && !g.moves.length) keep(g); };
DO.testnote = () => Phone.test();
// Адрес профиля для телефона записан в Screen.java: страница не может открыть через мост любую другую ссылку
DO.author = () => ((wanted = `github.com/${DEV}`), window.Phone ? Phone.author() : window.open(`https://github.com/${DEV}`, '_blank', 'noopener'));
// Что открывали последним: профиль или страницу новой версии
let wanted = `github.com/${DEV}`;
window.onNoBrowser = () => toast(T('<b>Не нашёлся браузер</b>Адрес страницы: {link}', { link: wanted }), 'error');
DO.wipe = () => confirmSheet(T('Удалить весь прогресс?'), T('Опыт, партии, рейтинг и уроки пропадут навсегда.'), T('Удалить'), () => { const { lang } = S.set; S = structuredClone(EMPTY); S.set.lang = lang; saveGames(); applySettings(); go('play'); }, 'wipe');
Dock.init(TABS);
