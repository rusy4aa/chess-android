// Ежедневные задания, опыт и серия дней. Чистая логика, состояние передаётся снаружи
(function (root) {
  // c — счётчик дня, n — цель, xp — награда
  const POOL = [
    [
      { id: 'p5', c: 'puzzles', n: 5, xp: 30, text: 'Решите 5 задач' },
      { id: 'p10', c: 'puzzles', n: 10, xp: 50, text: 'Решите 10 задач' },
      { id: 'row3', c: 'row', n: 3, xp: 40, text: 'Решите 3 задачи подряд без ошибок' },
      { id: 'rush8', c: 'rush', n: 8, xp: 40, text: 'Наберите 8 очков в задачах на время' },
    ],
    [
      { id: 'g1', c: 'games', n: 1, xp: 30, text: 'Доиграйте партию до конца' },
      { id: 'win1', c: 'wins', n: 1, xp: 50, text: 'Выиграйте партию' },
      { id: 'best8', c: 'best', n: 8, xp: 40, text: 'Найдите 8 лучших ходов в партиях' },
      { id: 'acc75', c: 'acc', n: 75, xp: 50, text: 'Сыграйте партию с точностью от 75%' },
      { id: 'clean', c: 'clean', n: 1, xp: 50, text: 'Сыграйте партию без зевков' },
      { id: 'castle', c: 'castle', n: 1, xp: 20, text: 'Сделайте рокировку в партии' },
    ],
    [
      { id: 'lesson', c: 'lessons', n: 1, xp: 40, text: 'Пройдите урок' },
      { id: 'report', c: 'reports', n: 1, xp: 30, text: 'Разберите партию в отчёте: просмотрите 8 ходов' },
      { id: 'drill', c: 'drills', n: 1, xp: 40, text: 'Справьтесь с учебным эндшпилем' },
    ],
  ];
  const DAILY = { id: 'daily', c: 'daily', n: 1, xp: 30, text: 'Решите задачу дня' };
  const RANKS = [[1, 'Пешка', 'P'], [3, 'Конь', 'N'], [6, 'Слон', 'B'], [10, 'Ладья', 'R'], [15, 'Ферзь', 'Q'], [21, 'Король', 'K']];
  const WEEK_BONUS = 150;

  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const shift = (key, n) => { const [y, m, d] = key.split('-').map(Number); return day(new Date(y, m - 1, d + n)); };
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 15)) >>> 0; };

  const quests = key => [DAILY, ...POOL.map((g, i) => g[hash(key + i) % g.length])];

  function today(S, key = day()) {
    if (!S.today || S.today.key !== key) S.today = { key, c: {}, got: [] };
    return S.today;
  }

  // Начислить опыт: день становится активным
  function addXp(S, n, key = day()) {
    S.xp += n;
    S.days[key] = (S.days[key] || 0) + n;
    const mon = monday(key);
    if (weekDays(S, key).every(Boolean) && S.weekBonus !== mon) {
      S.weekBonus = mon;
      S.xp += WEEK_BONUS;
      return { week: WEEK_BONUS };
    }
    return {};
  }

  // Увеличить счётчик (max — запомнить лучшее значение). Возвращает выполненные этим действием задания
  function count(S, c, n = 1, max = false, key = day()) {
    const t = today(S, key);
    t.c[c] = max ? Math.max(t.c[c] || 0, n) : (t.c[c] || 0) + n;
    const done = quests(key).filter(q => q.c === c && t.c[c] >= q.n && !t.got.includes(q.id));
    let week = 0;
    for (const q of done) { t.got.push(q.id); week += addXp(S, q.xp, key).week || 0; }
    return { done, week };
  }

  function streak(S, key = day()) {
    let k = S.days[key] ? key : shift(key, -1), n = 0;
    while (S.days[k]) { n++; k = shift(k, -1); }
    return n;
  }

  const monday = key => { const [y, m, d] = key.split('-').map(Number); return shift(key, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };
  const weekDays = (S, key = day()) => Array.from({ length: 7 }, (_, i) => !!S.days[shift(monday(key), i)]);

  // Уровень n начинается с 50·n·(n−1) опыта
  const start = n => 50 * n * (n - 1);
  function level(xp) {
    let n = 1;
    while (start(n + 1) <= xp) n++;
    const from = start(n), to = start(n + 1), rank = RANKS.filter(r => r[0] <= n).pop();
    return { n, from, to, title: rank[1], piece: rank[2] };
  }

  const api = { day, shift, hash, quests, today, addXp, count, streak, weekDays, start, level, RANKS, WEEK_BONUS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Quests = api;
})(this);
