// Логика версии 1.2: рейтинг, PGN, ошибки из партий, слабые места, достижения, копия прогресса. Без экрана и движка
(function (root) {
  const node = typeof module !== 'undefined', { T } = node ? require('./i18n.js') : I18N;
  const C = node ? require('./chess.js') : root.Chess, Coach = node ? require('./coach.js') : root.Coach, Q = node ? require('./quests.js') : root.Quests;

  // ── Рейтинг Эло ──
  const elo = (mine, foe, score, played) => Math.max(100, Math.round(mine + (played < 10 ? 60 : 24) * (score - 1 / (1 + 10 ** ((foe - mine) / 400)))));

  // Сила слабых соперников: между опорными точками берём среднее
  const STEPS = [[300, 0.45, 260, 2], [600, 0.22, 170, 3], [900, 0.1, 95, 5], [1150, 0.04, 55, 7], [1320, 0.02, 40, 8]];
  function strength(r) {
    r = Math.max(300, Math.min(2800, r));
    if (r >= 1320) return { elo: r };
    const k = STEPS.findIndex(s => s[0] > r), a = STEPS[k - 1], b = STEPS[k], t = (r - a[0]) / (b[0] - a[0]), mix = i => a[i] + (b[i] - a[i]) * t;
    return { elo: r, slip: mix(1), soft: mix(2), depth: Math.round(mix(3)) };
  }

  // ── PGN ──
  const OPEN = 'запись без результата';
  // Прямой апостроф запрещён в копии прогресса, поэтому O'Brien хранится с типографским
  const plain = s => s.replace(/['`]/g, '’').replace(/[<>&"]/g, '').trim().slice(0, 40);
  const norm = s => s.replace(/[+#!?]/g, '').replace(/0/g, 'O').replace('=', '');
  function sanMoves(text, base = C.START) {
    let p = C.parse(base);
    const out = [];
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const m = C.moves(p).find(m => norm(C.san(p, m)) === norm(w));
      if (!m) throw new Error(T('Не понимаю ход {n}: {move}', { n: Math.floor(out.length / 2) + 1, move: plain(w) }));
      out.push(C.uci(m));
      p = C.play(p, m);
    }
    return { moves: out, pos: p };
  }
  // Начальная позиция чужой партии. Невозможную не берём: на ней ошибаются и правила, и движок
  function startFen(text) {
    const rows = text.trim().split(/\s+/)[0].split('/'), bad = why => { throw new Error(T('Начальная позиция не подходит: {why}', { why: T(why) })); };
    if (rows.length !== 8 || !rows.every(r => /^[1-8pnbrqk]+$/i.test(r) && [...r].reduce((n, x) => n + (+x || 1), 0) === 8)) bad('запись с ошибкой');
    const p = C.parse(text), count = x => p.b.filter(y => y === x).length;
    if (count('K') !== 1 || count('k') !== 1) bad('нужен один белый король и один чёрный');
    if (/p/i.test(rows[0] + rows[7])) bad('пешка на крайней линии');
    if (!/^[wb]$/.test(p.t)) bad('не указано, чей ход');
    if (C.inCheck(p, C.other(p.t))) bad('король под шахом, а ход соперника');
    // Взятие на проходе есть, только если пешка и правда стоит за этой клеткой
    const w = p.t === 'w';
    if (p.ep >= 0 && !(p.ep >> 3 === (w ? 2 : 5) && !p.b[p.ep] && p.b[p.ep + (w ? 8 : -8)] === (w ? 'p' : 'P'))) p.ep = -1;
    p.c = [...'KQkq'].filter(x => p.c.includes(x)).join('');
    return C.fen(p);
  }
  function parsePgn(text) {
    const tags = {};
    text = text.replace(/\r/g, '').trim();
    // Берём первую партию файла: заголовки, затем ходы до следующего блока заголовков
    const head = /^(\s*\[[^\n]*\]\s*\n?)*/.exec(text)[0];
    for (const m of head.matchAll(/\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]/g)) tags[m[1]] = m[2].replace(/\\(.)/g, '$1');
    let body = text.slice(head.length).split(/\n\s*\[\w+\s+"/)[0].replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
    for (let was = ''; was !== body;) { was = body; body = body.replace(/\([^()]*\)/g, ' '); }
    const end = /(1-0|0-1|1\/2-1\/2|\*)\s*$/.exec(body.trim()), res = end ? end[1] : tags.Result;
    body = body.replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, ' ').replace(/\$\d+/g, ' ').replace(/\b\d+\s*\.+/g, ' ').replace(/…/g, ' ').replace(/\be\.p\./g, ' ');
    let base = C.START;
    if (tags.FEN) base = startFen(tags.FEN);
    const { moves, pos } = sanMoves(body, base);
    if (!moves.length) throw new Error(T('В тексте нет ходов партии'));
    // Мат и пат видны на доске. Остальные ничьи не спорят с записанной победой: игроки могли её не потребовать
    let fin = C.result(pos);
    if (fin && !fin.win && fin.why !== 'пат' && /^(1-0|0-1)$/.test(res)) fin = null;
    const win = fin ? fin.win : res === '1-0' ? 'w' : res === '0-1' ? 'b' : '';
    return { base, moves, win, why: fin ? fin.why : res === '1-0' ? 'победа белых' : res === '0-1' ? 'победа чёрных' : res === '1/2-1/2' ? 'ничья' : OPEN, white: plain(tags.White || '') || 'Белые', black: plain(tags.Black || '') || 'Чёрные' };
  }

  // Партия текстом PGN. white и black — имена сторон
  function toPgn(g, white, black) {
    const d = new Date(g.id), two = n => String(n).padStart(2, '0'), name = s => s.replace(/["\\\n]/g, ' ');
    const res = g.why === OPEN ? '*' : g.win === 'w' ? '1-0' : g.win === 'b' ? '0-1' : '1/2-1/2';
    const tags = [['Event', T('Шахматы')], ['Date', `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`], ['White', name(white)], ['Black', name(black)], ['Result', res]];
    if (g.base !== C.START) tags.push(['SetUp', '1'], ['FEN', g.base]);
    let p = C.parse(g.base);
    const words = g.moves.map((u, i) => {
      const m = C.find(p, u), t = `${p.t === 'w' ? p.n + '. ' : i ? '' : p.n + '... '}${C.san(p, m)}`;
      p = C.play(p, m);
      return t;
    });
    const lines = [''];
    for (const w of [...words, res]) { const k = lines.length - 1; if (lines[k].length + w.length > 78) lines.push(w); else lines[k] += (lines[k] && ' ') + w; }
    return `${tags.map(([k, v]) => `[${k} "${v}"]`).join('\n')}\n\n${lines.join('\n')}\n`;
  }

  // ── Повторение: решённая после ошибки задача возвращается через эти дни ──
  const GAPS = [1, 3, 7, 16, 35];
  // rep: {номер задачи: [шаг, день возврата]}. good — решена с первой попытки
  function repeat(rep, i, good, day) {
    const step = good && rep[i] ? rep[i][0] + 1 : 0;
    if (step >= GAPS.length) delete rep[i];
    else rep[i] = [step, Q.shift(day, GAPS[step])];
  }
  const dueList = (rep, day) => Object.keys(rep).filter(i => rep[i][1] <= day).sort((a, b) => (rep[a][1] < rep[b][1] ? -1 : 1)).map(Number);

  // ── Ошибки ──
  const KINDS = {
    hang: { name: T('Отданные фигуры'), text: T('оставляете фигуры под ударом'), lesson: 'values', theme: 'hangingPiece' },
    double: { name: T('Двойные удары соперника'), text: T('пропускаете вилки'), lesson: 'fork', theme: 'fork' },
    mated: { name: T('Пропущенные маты'), text: T('не замечаете матовых угроз'), lesson: 'back-rank', theme: 'defensiveMove' },
    mate: { name: T('Незамеченный свой мат'), text: T('проходите мимо мата'), lesson: 'mate-in-two', theme: 'mateIn2' },
    missed: { name: T('Упущенные взятия'), text: T('не забираете то, что соперник отдаёт'), lesson: 'trapped', theme: 'trappedPiece' },
    plan: { name: T('Неудачные планы'), text: T('теряете позицию без прямого удара'), lesson: 'weak-squares', theme: 'quietMove' },
  };
  function kind(p) {
    const { pos, move, a, b, side } = p, ma = Coach.mateIn(a.v), mb = Coach.mateIn(b.v);
    if (mb !== null && Coach.forSide(b.v, side) < 0) return 'mated';
    if (ma !== null && Coach.forSide(a.v, side) > 0) return 'mate';
    const next = C.play(pos, move), reply = b.best && C.find(next, b.best), best = a.best && C.find(pos, a.best);
    if (reply) {
      if (reply.cap && C.see(next, reply) >= 2) return 'hang';
      if (Coach.aim(next, reply)[0] === 'fork') return 'double';
    }
    return best && best.cap && C.see(pos, best) >= 2 ? 'missed' : 'plan';
  }
  const serious = p => (p.cls === 'mistake' || p.cls === 'blunder') && p.a.best;

  // Краткая сводка партии для раздела «Слабые места»
  function digest(rep, me) {
    const kinds = {}, phase = {};
    for (const p of rep.plies) {
      if (p.side !== me) continue;
      const ph = phase[p.phase] = phase[p.phase] || { n: 0, w: 0, sum: 0, bad: 0 }, w = Coach.weight(p.loss);
      ph.n++;
      ph.w += w;
      ph.sum += w * Coach.accuracy(p.loss);
      if (serious(p)) { ph.bad++; const k = kind(p); kinds[k] = (kinds[k] || 0) + 1; }
    }
    return { kinds, phase };
  }
  function weak(list) {
    const kinds = {}, phase = {};
    for (const d of list) {
      for (const k in d.kinds) kinds[k] = (kinds[k] || 0) + d.kinds[k];
      for (const k in d.phase) { const t = phase[k] = phase[k] || { n: 0, w: 0, sum: 0, bad: 0 }; for (const f in t) t[f] += d.phase[k][f]; }
    }
    for (const k in phase) phase[k].acc = Math.round(phase[k].sum / phase[k].w);
    // Стадию с парой ходов не судим
    const worst = Object.keys(phase).filter(k => phase[k].n >= 10).sort((x, y) => phase[x].acc - phase[y].acc)[0] || null;
    return { kinds: Object.entries(kinds).sort((x, y) => y[1] - x[1]), phase, worst };
  }

  // Задачи из партии: свои серьёзные ошибки, где было заметно лучшее продолжение
  const ownPuzzles = (rep, me, meta) => rep.plies.filter(p => p.side === me && serious(p) && C.moves(p.pos).length > 1 && Coach.win(p.a.v, me) > 8)
    .map(p => ({ ...meta, fen: C.fen(p.pos), best: p.a.best, was: C.uci(p.move), v: p.a.v }));

  // ── Достижения ──
  const STAT = { brilliant: 0, knight: 0, pawn: 0, comeback: 0, clutch: 0, sharp: 0, giant: 0, row: 0, bestRow: 0 };
  function addStat(st, g, rep, won) {
    const me = g.side, own = rep.plies.filter(p => p.side === me), last = rep.plies[rep.plies.length - 1];
    st.brilliant += rep[me].count.brilliant;
    if (won && g.why === 'мат') { const x = last.move.piece.toLowerCase(); if (x === 'n') st.knight++; if (x === 'p' && !last.move.promo) st.pawn++; }
    if (won && own.some(p => Coach.win(p.a.v, me) < 10)) st.comeback++;
    if (won && g.left !== undefined && g.left < 10000) st.clutch++;
    if (own.length >= 20 && rep[me].acc >= 90) st.sharp++;
    if (won && g.gap >= 300) st.giant++;
    st.row = won ? st.row + 1 : 0;
    st.bestRow = Math.max(st.bestRow, st.row);
  }
  const botWin = S => S.games.some(g => !g.drill && g.bot !== 'duo' && g.bot !== 'pgn' && g.win === g.side);
  // [id, фигура, название, условие, проверка(S, всего), прогресс]
  const MEDALS = [
    ['first', 'P', T('Первая победа'), T('Выиграйте партию у компьютера'), S => +(S.stat.bestRow > 0 || botWin(S)), 1],
    ['brill', 'Q', T('Вспышка'), T('Сделайте первый ход «Бриллиант!»'), S => S.stat.brilliant, 1],
    ['brill10', 'Q', T('Фейерверк'), T('Сделайте 10 ходов «Бриллиант!»'), S => S.stat.brilliant, 10],
    ['row3', 'R', T('На ходу'), T('Выиграйте 3 партии подряд'), S => S.stat.bestRow, 3],
    ['row10', 'R', T('Не остановить'), T('Выиграйте 10 партий подряд'), S => S.stat.bestRow, 10],
    ['knight', 'N', T('Последний прыжок'), T('Поставьте мат конём'), S => S.stat.knight, 1],
    ['pawn', 'P', T('Маленькая, да удаленькая'), T('Поставьте мат пешкой'), S => S.stat.pawn, 1],
    ['back', 'K', T('Из пепла'), T('Выиграйте проигранную позицию'), S => S.stat.comeback, 1],
    ['clutch', 'K', T('На последних секундах'), T('Победите, когда на часах меньше 10 секунд'), S => S.stat.clutch, 1],
    ['sharp', 'B', T('Точная рука'), T('Точность от 90% в партии от 20 ходов'), S => S.stat.sharp, 1],
    ['giant', 'R', T('Выше головы'), T('Победите соперника на 300 пунктов сильнее'), S => S.stat.giant, 1],
    ['p100', 'B', T('Сотня'), T('Решите 100 задач'), S => S.puzzle.solved, 100],
    ['p1000', 'B', T('Тысяча'), T('Решите 1000 задач'), S => S.puzzle.solved, 1000],
    ['rush20', 'N', T('Скоростной разум'), T('Наберите 20 очков в задачах на время'), S => S.rush, 20],
    ['week', 'K', T('Неделя в строю'), T('Занимайтесь 7 дней подряд'), (S, x) => x.streak, 7],
    ['month', 'K', T('Месяц в строю'), T('Занимайтесь 30 дней подряд'), (S, x) => x.streak, 30],
    ['school', 'P', T('Выпускник'), T('Пройдите все уроки'), S => Object.keys(S.lessons).length, 'lessons'],
    ['theory', 'B', T('Знаток дебютов'), T('Выучите 10 дебютных линий'), S => Object.values(S.lines).filter(n => n >= 3).length, 10],
  ].map(([id, piece, name, text, have, need]) => ({ id, piece, name, text, have, need }));
  function medals(S, x) {
    return MEDALS.map(m => { const need = typeof m.need === 'string' ? x[m.need] : m.need; return { ...m, need, now: Math.min(need, m.have(S, x)), done: !!S.medals[m.id] }; });
  }
  const fresh = (S, x) => medals(S, x).filter(m => !m.done && m.need > 0 && m.now >= m.need);

  // ── Сохранённое состояние ──
  const LOOK = 3; // номер оформления: в 2.1 доска и тема стали одной палитрой
  function newLook(old) {
    if (!old || typeof old !== 'object') return old;
    // До 1.0 поворот фигур вдвоём назывался spin. 1, фигуры к ходящему, стояло само, теперь вместо них 4: каждая сторона к своему игроку
    const { spin, ...now } = old, set = spin === undefined || 'faces' in old ? old : { ...now, faces: spin === 1 ? 4 : spin };
    if (set.look === LOOK) return set;
    const { board, ...rest } = set;
    // Из 2.0 переносим доску на похожую палитру, до 2.0 оформление было совсем другим
    if (set.look === 2) return { ...rest, look: LOOK, pieces: 0, theme: [set.theme === 1 ? 1 : 0, 5, 0, 8, 5, 11][board] || 0 };
    return { ...rest, look: LOOK, theme: 0, pieces: 0, live: true, bar: false };
  }
  const type = x => (Array.isArray(x) ? 'array' : x === null ? 'null' : typeof x);
  // Запись на телефоне могла испортиться: поле не той формы заменяем начальным, остальное сохраняем
  function mend(src, model) {
    const out = {};
    for (const k in model) {
      const v = src && src[k], want = type(model[k]);
      out[k] = want === 'null' ? (v && typeof v === 'object' ? v : null) : type(v) !== want ? structuredClone(model[k])
        : want === 'object' && Object.keys(model[k]).length ? mend(v, model[k]) : v;
    }
    return out;
  }
  // Партию можно открыть: соперник известен, все ходы по правилам
  function legal(g, okBot) {
    try {
      if (!g || !okBot(g.bot) || !['w', 'b'].includes(g.side) || !Array.isArray(g.moves) || !Array.isArray(g.evals)) return false;
      let p = C.parse(g.base);
      for (const u of g.moves) p = C.play(p, C.find(p, u));
      return true;
    } catch { return false; }
  }

  // ── Копия прогресса ──
  // Найденное обновление в копию не кладём: оно про этот телефон, а текст там из сети
  const pack = S => JSON.stringify({ kind: 'chess-backup', v: 1, date: new Date().toISOString(), state: { ...S, upd: undefined } });
  // Файл мог кто-то изменить: пускаем только данные той же формы, без разметки, с партиями по правилам
  function unpack(text, empty, okBot) {
    let f;
    try { f = JSON.parse(text); } catch { throw new Error(T('Это не файл копии: он повреждён или другого вида')); }
    if (!f || f.kind !== 'chess-backup' || !f.state || typeof f.state !== 'object') throw new Error(T('Это не копия прогресса «Шахмат»'));
    const bad = () => { throw new Error(T('Копия повреждена, прогресс не изменён')); };
    // Опыт есть в любой копии. Без него файл пустой и только стёр бы прогресс
    if (!(f.state.xp >= 0)) bad();
    delete f.state.upd;
    (function walk(x, d) {
      if (d > 8) bad();
      if (typeof x === 'string') { if (/[<>&"'`]/.test(x)) bad(); } else if (x && typeof x === 'object') for (const k in x) { walk(k, d); walk(x[k], d + 1); }
    })(f.state, 0);
    f.state.set = newLook(f.state.set);
    const S = {};
    (function shape(src, model, out) {
      for (const k in model) {
        const want = type(model[k]);
        if (src[k] === undefined) out[k] = structuredClone(model[k]);
        else if (want === 'null') out[k] = src[k] && typeof src[k] === 'object' ? src[k] : null;
        else if (type(src[k]) !== want) bad();
        else if (want === 'object' && Object.keys(model[k]).length) shape(src[k], model[k], out[k] = {});
        else out[k] = src[k];
      }
    })(f.state, empty, S);
    const num = v => typeof v === 'number' && isFinite(v);
    const evalOk = e => e && num(e.v);
    const game = g => legal(g, okBot);
    S.games = S.games.filter(g => game(g) && g.moves.length && g.evals.length > g.moves.length && g.evals.every(evalOk) && num(g.id) && ['w', 'b', ''].includes(g.win) && typeof g.why === 'string' && (g.acc === null || num(g.acc)));
    for (const g of S.games) delete g.d; // сводка считается заново
    const k = S.current && S.current.clock;
    if (S.current && !(game(S.current) && S.current.bot !== 'pgn' && S.current.evals.every(evalOk) && (!k || [k.w, k.b, k.inc, k.i].every(num)))) S.current = null;
    S.own = S.own.filter(o => { try { return num(o.v) && num(o.id) && okBot(o.bot) && ['w', 'b'].includes(o.side) && C.find(C.parse(o.fen), o.best) && C.find(C.parse(o.fen), o.was); } catch { return false; } });
    if (![S.days, S.lines].every(o => Object.values(o).every(num))) bad();
    if (S.today && !(typeof S.today.key === 'string' && S.today.c && typeof S.today.c === 'object' && Array.isArray(S.today.got))) S.today = null;
    if (!Object.entries(S.rep).every(([i, r]) => /^\d+$/.test(i) && Array.isArray(r) && Number.isInteger(r[0]) && GAPS[r[0]] && /^\d{4}-\d\d-\d\d$/.test(r[1]))) bad();
    for (const l of [S.puzzle.seen, S.puzzle.wrong]) if (!l.every(i => Number.isInteger(i) && i >= 0)) bad();
    for (const l of [S.puzzle.hist, S.hist]) if (!l.every(num)) bad();
    return S;
  }

  const api = { OPEN, elo, strength, sanMoves, parsePgn, toPgn, GAPS, repeat, dueList, KINDS, digest, weak, ownPuzzles, STAT, addStat, MEDALS, medals, fresh, newLook, mend, legal, pack, unpack };
  if (node) module.exports = api;
  else root.Logic = api;
})(this);
