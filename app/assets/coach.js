// Оценка ходов и слова тренера. Чистые функции: движок передаёт сюда готовые числа.
// Оценка v — сотые доли пешки с точки зрения белых; мат в n ходов = ±(30000 - n).
(function (root) {
  const { T, en } = typeof module !== 'undefined' ? require('./i18n.js') : I18N;
  const C = typeof module !== 'undefined' ? require('./chess.js') : root.Chess;
  const MATE = 30000;

  const CLASSES = {
    brilliant: { mark: '!!', name: T('Бриллиант'), color: '#3CB9C8' },
    great: { mark: '!', name: T('Сильный'), color: '#45B36B' },
    best: { mark: '★', name: T('Лучший'), color: '#7CBF5A' },
    good: { mark: '✓', name: T('Хороший'), color: '#7FAE7A' },
    book: { mark: '≡', name: T('По теории'), color: '#B09A7C' },
    forced: { mark: '□', name: T('Единственный'), color: '#8F999D' },
    dubious: { mark: '?!', name: T('Сомнительный'), color: '#E3BC3F' },
    mistake: { mark: '?', name: T('Ошибка'), color: '#E8893A' },
    blunder: { mark: '??', name: T('Зевок'), color: '#E5645C' },
    // Ход, о котором нечего сказать: без значка, анимации и звука
    plain: { mark: '', name: T('Без значка'), color: '#8F999D' },
  };
  const BAD = ['dubious', 'mistake', 'blunder'];

  const NOM = { p: T('пешка'), n: T('конь'), b: T('слон'), r: T('ладья'), q: T('ферзь'), k: T('король') };
  const ACC = { p: T('пешку'), n: T('коня'), b: T('слона'), r: T('ладью'), q: T('ферзя'), k: T('короля') };
  const TWO = { p: T('две пешки'), n: T('двух коней'), b: T('двух слонов'), r: T('две ладьи'), q: T('двух ферзей') };
  const type = x => x.toLowerCase();

  const forSide = (v, side) => (side === 'w' ? v : -v);
  const mateIn = v => (Math.abs(v) > MATE - 1000 ? MATE - Math.abs(v) : null);
  // Шансы на успех в процентах (логистическая кривая)
  const win = (v, side) => 100 / (1 + Math.exp(-0.00368208 * forSide(v, side)));
  const accuracy = loss => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
  // Точность партии. Ход весит тем больше, чем больше он испортил: иначе пара зевков тонет среди обычных ходов.
  // Потеря до 5% почти ничего не меняет, грубый зевок весит как 8 ходов
  const weight = loss => Math.min(8, 1 + (loss / 10) ** 2);
  const loss = (a, b, side) => Math.max(0, win(a.v, side) - win(b.v, side));

  function showScore(v) {
    const m = mateIn(v);
    if (m === 0) return v > 0 ? '1-0' : '0-1';
    if (m) return (v < 0 ? '-' : '') + T('М') + m;
    return (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) / 100).toFixed(1).replace('.', en ? '.' : ',');
  }

  // a — оценка до хода {v, best, second}, b — после хода {v, best}
  // book — партия ещё в книге дебютов, fresh — этим ходом дебют получил своё имя
  // В книге значок стоит один раз, на верном ходе, с которого начался дебют. Там же видны ошибки и зевки: в книге есть и проигрышные линии
  function classify(x) {
    const cls = judge(x), exact = C.uci(x.move) === x.a.best || loss(x.a, x.b, x.pos.t) < CLOSE;
    if (x.book && cls !== 'mistake' && cls !== 'blunder') return x.fresh && exact ? 'book' : 'plain';
    return cls === 'good' && !(exact && useful(x)) ? 'plain' : cls;
  }
  // «Хороший» нужно заслужить: почти не хуже лучшего, исход ещё не решён, и ход делает что-то полезное
  const CLOSE = 2, USEFUL = ['take', 'fork', 'castle', 'flee', 'guard', 'attack', 'passed', 'file'];
  const useful = ({ pos, move, a }) => { const now = win(a.v, pos.t); return now > 15 && now < 85 && USEFUL.includes(aim(pos, move)[0]); };
  // Имена позиций книги после каждого хода с начала партии, null — позиции в книге нет
  function opening(names) {
    if (names.includes(null)) return { book: false, fresh: false, name: '' };
    const family = n => n.split(':')[0], last = names[names.length - 1], before = names.slice(0, -1).filter(Boolean).pop();
    return { book: true, name: last || before || '', fresh: names.length > 1 && !!last && (!before || family(before) !== family(last)) };
  }
  function judge({ pos, move, prev, a, b }) {
    const side = pos.t, legal = C.moves(pos).length;
    if (legal === 1) return 'forced';
    const isBest = C.uci(move) === a.best;
    const before = win(a.v, side), after = win(b.v, side), drop = isBest ? 0 : before - after;
    // Бриллиант: единственный путь к цели — отдать фигуру, которая до этого не стояла под боем
    const second = a.second === undefined ? before : win(a.second, side);
    if (isBest && !move.promo && after >= 50 && second < 90 && before - second >= 5) {
      const taken = C.bestCapture(C.play(pos, move)), hung = C.bestCapture({ ...pos, t: C.other(side), ep: -1 });
      const gave = (taken ? taken.gain : 0) - (move.cap ? C.VAL[type(move.cap)] : 0);
      const old = hung && taken && hung.gain >= 2 && (hung.move.to === taken.move.to || hung.move.to === move.from);
      if (gave >= 2 && !old) return 'brilliant';
    }
    if (isBest) {
      const retake = prev && prev.cap && prev.to === move.to;
      const easy = move.cap && C.see(pos, move) >= 1;
      if (a.second !== undefined && before - win(a.second, side) >= 12 && after >= 40 && !retake && !easy) return 'great';
      return 'best';
    }
    // Упущенный или пропущенный мат заметен, даже когда проценты почти не меняются
    const m = mateIn(b.v), had = mateIn(a.v);
    if (m !== null && forSide(b.v, side) < 0 && !(had !== null && forSide(a.v, side) < 0)) return before < 15 ? 'mistake' : 'blunder';
    if (drop >= 20) return 'blunder';
    if (drop >= 10) return 'mistake';
    if (drop >= 5) return 'dubious';
    return 'good';
  }

  // Фигуры соперника, которым ход m создаёт настоящую угрозу
  function targets(pos, m) {
    const next = C.play(pos, m), x = type(next.b[m.to]), out = [];
    next.b.forEach((y, i) => {
      if (C.color(y) !== next.t || !C.attackers(next.b, i, pos.t).includes(m.to)) return;
      const free = !C.attackers(next.b, i, next.t).length;
      if (type(y) === 'k' || C.VAL[type(y)] > C.VAL[x] || (free && type(y) !== 'p')) out.push(i);
    });
    return { next, list: out.sort((p, q) => C.VAL[type(next.b[q])] - C.VAL[type(next.b[p])]) };
  }

  const passed = (b, i, c) => {
    const dir = c === 'w' ? -1 : 1, foe = c === 'w' ? 'p' : 'P', f = i & 7;
    for (let r = (i >> 3) + dir; r > 0 && r < 7; r += dir) for (const g of [f - 1, f, f + 1]) if (g >= 0 && g < 8 && b[r * 8 + g] === foe) return false;
    return true;
  };

  // Что делает ход: [вид, глагольная фраза], подлежащее — сам ход. По виду решают, что важно, фраза только для показа
  function aim(pos, m) {
    const x = type(m.piece), { next, list } = targets(pos, m), end = C.result(next), acc = i => ACC[type(next.b[i])];
    if (end && end.win) return ['mate', T('ставит мат')];
    if (m.promo) return ['promote', T('превращает пешку в {piece}', { piece: ACC[m.promo] })];
    const safe = (C.bestCapture(next) || { gain: 0, move: {} }), stands = !(safe.move.to === m.to && safe.gain > 0);
    const gain = m.cap ? C.see(pos, m) : 0;
    const check = C.inCheck(next);
    if (m.cap && gain >= 1) return ['take', T(check ? 'забирает {piece} на {sq} с шахом' : 'забирает {piece} на {sq}', { piece: ACC[type(m.cap)], sq: C.sq(m.to) })];
    if (stands && list.length > 1) {
      const [p, q] = list;
      return ['fork', acc(p) === acc(q) ? T('нападает сразу на {two}', { two: TWO[type(next.b[p])] }) : T('нападает сразу на {one} и {other}', { one: acc(p), other: acc(q) })];
    }
    if (check) return ['check', T('даёт шах')];
    if (m.castle) return ['castle', T('прячет короля и вводит ладью в игру')];
    const underFire = C.bestCapture({ ...pos, t: C.other(pos.t), ep: -1 });
    if (underFire && underFire.move.to === m.from && stands) return ['flee', T('уводит {piece} из-под удара', { piece: ACC[x] })];
    if (underFire && stands && !(C.bestCapture(next))) return ['guard', T('защищает {piece} на {sq}', { piece: ACC[type(pos.b[underFire.move.to])], sq: C.sq(underFire.move.to) })];
    if (stands && list.length) return ['attack', T('нападает на {piece} на {sq}', { piece: acc(list[0]), sq: C.sq(list[0]) })];
    if (m.cap) return ['trade', T(x === type(m.cap) ? 'разменивает {one} на {one}' : 'разменивает {one} на {other}', { one: ACC[x], other: ACC[type(m.cap)] })];
    const home = pos.t === 'w' ? 7 : 0;
    if ((x === 'n' || x === 'b') && m.from >> 3 === home && m.to >> 3 !== home) return ['develop', T('развивает {piece}', { piece: ACC[x] })];
    if (x === 'p' && [27, 28, 35, 36].includes(m.to)) return ['centre', T('занимает центр')];
    if (x === 'p' && passed(next.b, m.to, pos.t)) return ['passed', T('продвигает проходную пешку')];
    if (x === 'r' && !next.b.some((y, i) => type(y) === 'p' && (i & 7) === (m.to & 7))) return ['file', T('занимает открытую линию')];
    return ['', ''];
  }
  const purpose = (pos, m) => aim(pos, m)[1];

  const name = (pos, m) => C.ru(C.san(pos, m));

  const LEAD = {
    brilliant: T('Бриллиант! Вы жертвуете материал, и жертва верна.'),
    great: T('Сильный ход: остальные продолжения заметно слабее.'),
    best: T('Лучший ход в позиции.'),
    good: T('Хороший ход.'),
    book: T('Ход из дебютной теории.'),
    forced: T('Единственный возможный ход.'),
    plain: '',
    dubious: T('Сомнительный ход: позиция стала немного хуже.'),
    mistake: T('Ошибка.'),
    blunder: T('Зевок.'),
  };

  // secret — ход соперника, на который Вы ещё не ответили: оценка уже стоит рядом, а ответ не раскрываем.
  // past — соперник уже ответил, и тоже с ошибкой: его несыгранный сильный ответ больше не важен
  function explain({ pos, move, a, b, cls, mine = true, secret = false, past = false, opening = '' }) {
    // В книге вместо общих слов стоит название дебюта
    if (opening && (cls === 'book' || cls === 'plain')) return opening + '.';
    let lead = LEAD[cls];
    if (!mine && cls === 'brilliant') lead = T('Соперник жертвует материал, и жертва верна.');
    const out = lead ? [lead] : [], side = pos.t;
    if (!BAD.includes(cls)) {
      const p = purpose(pos, move);
      if (p && cls !== 'book') out.push(T('{move} {what}.', { move: name(pos, move), what: p }));
      return out.join(' ') || T('Спокойный ход.');
    }
    if (secret) return T('Подумайте, как этим воспользоваться.');
    const next = C.play(pos, move), reply = b.best && C.find(next, b.best), best = a.best && C.find(pos, a.best);
    const m = mateIn(b.v), had = mateIn(a.v);
    if (had !== null && forSide(a.v, side) > 0 && !(m !== null && forSide(b.v, side) > 0)) out.push(T('Был мат в {n}.', { n: had }));
    if (!past && m !== null && forSide(b.v, side) < 0) out.push(T(mine ? 'Теперь соперник ставит мат в {n}.' : 'Теперь у Вас есть мат в {n}.', { n: m }));
    else if (!past && reply) {
      const [kind, p] = aim(next, reply);
      if (['take', 'fork', 'promote'].includes(kind)) out.push(T('Ответ {move} {what}.', { move: name(next, reply), what: p }));
    }
    if (best) {
      const p = purpose(pos, best);
      out.push(T(p ? 'Сильнее было {move}: ход {what}.' : 'Сильнее было {move}.', { move: name(pos, best), what: p }));
    }
    return out.join(' ');
  }

  function hint(pos, a) {
    const m = C.find(pos, a.best);
    const p = purpose(pos, m), mate = mateIn(a.v);
    if (mate && forSide(a.v, pos.t) > 0) return T('Здесь есть мат в {n}. Начните с {move}.', { n: mate, move: name(pos, m) });
    return T(p ? 'Советую {move}. Этот ход {what}.' : 'Советую {move}. Он улучшает позицию без лишнего риска.', { move: name(pos, m), what: p });
  }

  // flipped — та же позиция, но с ходом соперника; t — её оценка
  function threat(flipped, t) {
    const m = C.find(flipped, t.best), [kind, what] = aim(flipped, m), move = name(flipped, m), mate = mateIn(t.v);
    if (mate && forSide(t.v, flipped.t) > 0) return T('Осторожно: соперник грозит матом в {n}, начиная с {move}.', { n: mate, move });
    if (['take', 'fork', 'attack', 'promote', 'check'].includes(kind)) return T('Соперник хочет сыграть {move}: ход {what}.', { move, what });
    return T('Прямых угроз нет. Скорее всего, соперник сыграет {move}. Можно заняться своим планом.', { move });
  }

  const material = (pos, c) => pos.b.reduce((s, x) => s + (C.color(x) === c && type(x) !== 'k' ? C.VAL[type(x)] : 0), 0);

  function assess(pos, a, side) {
    const v = forSide(a.v, side), foe = C.other(side), diff = material(pos, side) - material(pos, foe), out = [], mate = mateIn(a.v);
    if (mate !== null) out.push(T(v > 0 ? 'У Вас решающая атака, ищите мат.' : 'Положение критическое: король под матовой атакой.'));
    else if (Math.abs(v) < 50) out.push(T('Позиция примерно равна.'));
    else out.push(T((v > 0 ? ['У Вас небольшой перевес.', 'У Вас большой перевес.', 'У Вас решающий перевес.'] : ['У соперника небольшой перевес.', 'У соперника большой перевес.', 'У соперника решающий перевес.'])[Math.abs(v) < 150 ? 0 : Math.abs(v) < 400 ? 1 : 2]));
    out.push(T(!diff ? 'Материал равен.' : diff > 0 ? 'По материалу Вы впереди, разница в пешках: {n}.' : 'По материалу соперник впереди, разница в пешках: {n}.', { n: Math.abs(diff) }));
    const home = side === 'w' ? [57, 58, 61, 62] : [1, 2, 5, 6], own = side === 'w' ? 'NBBN' : 'nbbn';
    const asleep = home.filter((i, k) => pos.b[i] === own[k]).length;
    const k = C.king(pos.b, side), centre = [3, 4].includes(k & 7) && material(pos, foe) > 20;
    const runner = pos.b.findIndex((x, i) => x === (side === 'w' ? 'P' : 'p') && passed(pos.b, i, side));
    if (asleep >= 2 && pos.n < 20) out.push(T('Совет: выведите лёгкие фигуры, они ещё дома.'));
    else if (centre && pos.n > 6) out.push(T('Совет: король застрял в центре, уведите его в безопасность.'));
    else if (runner >= 0 && material(pos, foe) < 16) out.push(T('Совет: ведите вперёд проходную пешку {sq}.', { sq: C.sq(runner) }));
    else if (diff >= 2) out.push(T('Совет: меняйте фигуры, с лишним материалом это выгодно.'));
    else if (diff <= -2) out.push(T('Совет: избегайте разменов и усложняйте игру.'));
    else out.push(T('Совет: найдите свою самую слабую фигуру и улучшите её.'));
    return out.join(' ');
  }

  // start — позиция перед первым ходом, moves — ходы в UCI, evals — оценки позиций 0..n, book(key) — имя позиции в книге дебютов, пустое, если его нет, и null вне книги
  function review(start, moves, evals, book) {
    const plies = [];
    const names = [];
    let pos = start, prev = null;
    moves.forEach((u, i) => {
      const move = C.find(pos, u), next = C.play(pos, move);
      if (!names.includes(null)) names.push(book(C.key(next)));
      const a = evals[i], b = evals[i + 1];
      const line = opening(names), cls = classify({ pos, move, prev, a, b, ...line });
      const pieces = pos.b.filter(x => x && !'pPkK'.includes(x)).length;
      plies.push({ pos, move, cls, opening: line.name, side: pos.t, a, b, loss: (line.book && cls !== 'mistake' && cls !== 'blunder') || C.uci(move) === a.best ? 0 : loss(a, b, pos.t), phase: pieces <= 6 ? 'end' : pos.n <= 10 ? 'open' : 'mid' });
      pos = next;
      prev = move;
    });
    const mean = list => (list.length ? Math.round(list.reduce((s, p) => s + weight(p.loss) * accuracy(p.loss), 0) / list.reduce((s, p) => s + weight(p.loss), 0)) : null);
    const side = c => {
      const own = plies.filter(p => p.side === c), count = {};
      for (const k in CLASSES) count[k] = own.filter(p => p.cls === k).length;
      return { acc: mean(own), count, open: mean(own.filter(p => p.phase === 'open')), mid: mean(own.filter(p => p.phase === 'mid')), end: mean(own.filter(p => p.phase === 'end')) };
    };
    return { plies, w: side('w'), b: side('b') };
  }

  function summary(rep, me) {
    const r = rep[me], out = [];
    if (r.acc === null) return T('Ходов слишком мало для разбора.');
    out.push(T(r.acc >= 90 ? 'Очень точная партия.' : r.acc >= 75 && r.count.blunder < 2 ? 'Хорошая партия, но кое-что можно улучшить.' : r.acc >= 60 ? 'Партия неровная: сильные ходы чередовались с ошибками.' : 'Трудная партия. Разберите её по ходам, это лучший способ вырасти.'));
    const ph = [['open', T('в дебюте')], ['mid', T('в середине игры')], ['end', T('в эндшпиле')]].filter(x => r[x[0]] !== null).sort((x, y) => r[x[0]] - r[y[0]]);
    if (ph.length > 1 && r[ph[ph.length - 1][0]] - r[ph[0][0]] >= 8) out.push(T('Точнее всего Вы играли {top}, слабее всего {low}.', { top: ph[ph.length - 1][1], low: ph[0][1] }));
    const worst = rep.plies.filter(p => p.side === me && BAD.includes(p.cls)).sort((x, y) => y.loss - x.loss)[0];
    if (worst) out.push(T('Главный поворот: ход {n}, {move}.', { n: worst.pos.n, move: name(worst.pos, worst.move) }));
    else out.push(T('Серьёзных ошибок нет.'));
    return out.join(' ');
  }

  const api = { CLASSES, BAD, NOM, win, forSide, mateIn, accuracy, weight, showScore, classify, opening, aim, purpose, explain, hint, threat, assess, material, review, summary };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Coach = api;
})(this);
