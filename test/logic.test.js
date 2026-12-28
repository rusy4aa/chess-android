const test = require('node:test');
const { strictEqual: eq, deepStrictEqual: deep, throws, ok } = require('node:assert');
const C = require('../app/assets/chess.js'), T = require('../app/assets/coach.js'), L = require('../app/assets/logic.js');
const COURSE = require('../app/assets/openings-course.js'), LESSONS = require('../app/assets/lessons.json'), PUZ = require('../app/assets/puzzles.json'), BOOK = require('../app/assets/openings.json');

test('рейтинг', () => {
  eq(L.elo(1000, 1000, 1, 50), 1012); eq(L.elo(1000, 1000, 0, 0), 970); eq(L.elo(1000, 1000, 0.5, 5), 1000);
  ok(L.elo(800, 1400, 1, 50) > L.elo(800, 600, 1, 50)); eq(L.elo(100, 100, 0, 0), 100);
  eq(L.strength(600).slip, 0.22); eq(L.strength(100).elo, 300); deep(L.strength(1500), { elo: 1500 }); ok(L.strength(750).slip < 0.22 && L.strength(750).slip > 0.1);
});

test('PGN: заголовки, комментарии, варианты, результат', () => {
  const g = L.parsePgn('[Event "Тест"]\n[White "Анна <b>"]\n[Black "O\'Neil"]\n[Result "0-1"]\n\n1. f3 {слабо (очень)} e5 2. g4?? (2. e4 Nc6 (2... d6) 3. d4) 2... Qh4# $6 0-1\n\n[Event "Вторая"]\n\n1. e4 *');
  deep(g.moves, ['f2f3', 'e7e5', 'g2g4', 'd8h4']); eq(g.win, 'b'); eq(g.why, 'мат'); eq(g.white, 'Анна b'); eq(g.black, 'O’Neil');
  const h = L.parsePgn('1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.0-0 Nxe4 1/2-1/2');
  eq(h.moves[6], 'e1g1'); eq(h.why, 'ничья');
  eq(L.parsePgn('1. e4 e5').why, L.OPEN);
  eq(L.parsePgn('[FEN "7k/P7/8/8/8/8/8/K7 w - - 0 1"]\n\n1. a8=Q+ *').moves[0], 'a7a8q');
  throws(() => L.parsePgn('1. e4 e5 2. Ke4'), /ход 2: Ke4/); throws(() => L.parsePgn('привет'), /Не понимаю/); throws(() => L.parsePgn(''), /нет ходов/);
});

// Партия, где белые зевают мат, а чёрные сначала упускают ладью
const rep = (moves, vs, bests, base = C.START) => T.review(C.parse(base), moves, vs.map((v, i) => ({ v, best: bests[i] })), () => false);
test('ошибки, слабые места, задачи из партии', () => {
  const r = rep(['f2f3', 'e7e5', 'g2g4', 'd8h4'], [30, -40, -60, -29999, -30000], ['e2e4', 'e7e5', 'e2e4', 'd8h4', null]);
  const d = L.digest(r, 'w');
  eq(d.kinds.mated, 1);
  const own = L.ownPuzzles(r, 'w', { bot: 'x', id: 1 });
  eq(own.length, 1); eq(own[0].was, 'g2g4'); eq(own[0].best, 'e2e4');
  // Ферзь ушёл под бой: соперник забирает его
  const h = rep(['d1d5'], [0, -900], ['d1d2', 'e6d5'], '4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1');
  deep(L.digest(h, 'w').kinds, { hang: 1 });
  const w = L.weak([d, d, L.digest(h, 'w')]);
  deep(w.kinds[0], ['mated', 2]); eq(w.worst, null);
  for (const k of Object.values(L.KINDS)) { ok(LESSONS.some(l => l.id === k.lesson), k.lesson); ok(PUZ.themes.includes(k.theme), k.theme); }
});

const EMPTY = { rep: {}, xp: 0, days: {}, today: null, games: [], current: null, own: [], lines: {}, hist: [800], lessons: {}, medals: {}, rush: 0, stat: { ...L.STAT }, puzzle: { rating: 800, solved: 0, seen: [], hist: [800], wrong: [] }, set: { sound: true } };
test('PGN: выгрузка читается обратно', () => {
  const long = L.sanMoves('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7').moves;
  const one = { id: Date.UTC(2026, 11, 25, 12), base: C.START, moves: long, win: 'w', why: 'Вы сдались' };
  const text = L.toPgn(one, 'Анна "А"', 'Грач'), g = L.parsePgn(text);
  deep(g.moves, long); eq(g.win, 'w'); eq(g.black, 'Грач'); ok(/\[Date "2026\.12\.25"\]/.test(text)); ok(text.split('\n').every(l => l.length <= 80));
  const late = { id: 1, base: '7k/P7/8/8/8/8/8/K7 b - - 0 30', moves: ['h8g7', 'a7a8q'], win: '', why: L.OPEN };
  const b = L.parsePgn(L.toPgn(late, 'x', 'y'));
  deep(b.moves, late.moves); eq(b.base, late.base); eq(b.why, L.OPEN);
  // Несколько партий в одном файле: читается первая
  deep(L.parsePgn([one, late].map(x => L.toPgn(x, 'a', 'b')).join('\n')).moves, long);
});

test('повторение задач', () => {
  const rep = {}, day = '2026-12-30';
  L.repeat(rep, 7, true, day); deep(rep[7], [0, '2026-12-31']);
  deep(L.dueList(rep, day), []); deep(L.dueList(rep, '2027-01-02'), [7]);
  L.repeat(rep, 7, true, '2026-12-31'); deep(rep[7], [1, '2027-01-03']);
  L.repeat(rep, 7, false, '2027-01-03'); deep(rep[7], [0, '2027-01-04']);
  for (let k = 0; k < L.GAPS.length; k++) L.repeat(rep, 7, true, day);
  eq(rep[7], undefined);
});

test('достижения', () => {
  const S = structuredClone(EMPTY), x = { streak: 0, lessons: 37 };
  eq(L.fresh(S, x).length, 0);
  const sm = '5r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1';
  const r = rep(['c4g8', 'f8g8', 'h6f7'], [29998, 29999, 29999, 30000], ['c4g8', 'f8g8', 'h6f7', null], sm);
  L.addStat(S.stat, { side: 'w', why: 'мат', left: 5000, gap: 350 }, r, true);
  deep(L.fresh(S, x).map(m => m.id), ['first', 'knight', 'clutch', 'giant']);
  L.addStat(S.stat, { side: 'w', why: 'мат' }, r, false);
  eq(S.stat.row, 0); eq(S.stat.bestRow, 1);
  S.medals.knight = 1; ok(!L.fresh(S, x).some(m => m.id === 'knight'));
  eq(new Set(L.MEDALS.map(m => m.id)).size, L.MEDALS.length);
});

test('копия прогресса: туда и обратно, чужое и испорченное не проходит', () => {
  const S = structuredClone(EMPTY), bot = b => b === 'lada', un = o => L.unpack(typeof o === 'string' ? o : JSON.stringify(o), EMPTY, bot);
  S.xp = 77; S.games = [{ id: 1, bot: 'lada', side: 'w', base: C.START, moves: ['e2e4'], evals: [{ v: 1, best: 'e2e4' }, { v: 1, best: 'e7e5' }], win: '', why: 'ничья', acc: null }];
  deep(un(L.pack(S)), S);
  throws(() => un('{'), /повреждён/); throws(() => un({ a: 1 }), /не копия/);
  const wrap = f => { const c = structuredClone(S); f(c); return { kind: 'chess-backup', state: c }; };
  throws(() => un(wrap(c => { c.games[0].why = '<img src=x>'; })), /повреждена/);
  throws(() => un(wrap(c => { c.xp = 'много'; })), /повреждена/);
  throws(() => un(wrap(c => { c.days = { '<b>': 1 }; })), /повреждена/);
  throws(() => un(wrap(c => { c.rep = { 5: [9, '2026-01-01'] }; })), /повреждена/);
  deep(un(wrap(c => { c.rep = { 5: [1, '2026-01-01'] }; })).rep, { 5: [1, '2026-01-01'] });
  eq(un(wrap(c => { c.games[0].moves = ['e2e5']; })).games.length, 0);
  eq(un(wrap(c => { c.games[0].bot = 'никто'; })).games.length, 0);
  eq(un(wrap(c => { c.current = { bot: 'lada', side: 'w', base: 'мусор', moves: [], evals: [] }; })).current, null);
  eq(un(wrap(c => { delete c.own; })).own.length, 0);
  // Копия без прогресса не должна стереть настоящий, лишнее отбрасывается, повторное чтение даёт то же
  throws(() => un(''), /повреждён/); throws(() => un('null'), /не копия/); throws(() => un({ kind: 'chess-backup', state: {} }), /повреждена/); throws(() => un({ kind: 'chess-backup', state: [] }), /повреждена/);
  throws(() => un(wrap(c => { c.xp = -50; })), /повреждена/); throws(() => un(L.pack(S).slice(0, 200)), /повреждён/);
  eq('чужое' in un(wrap(c => { c['чужое'] = 1; })), false);
  deep(un(L.pack(un(L.pack(S)))), S);
});

test('дебютный курс: ходы верны и есть в книге', () => {
  const ids = new Set();
  for (const o of COURSE) for (const [name, san] of o.lines) {
    const { moves } = L.sanMoves(san);
    ok(moves.length >= 9, name);
    let p = C.parse(C.START), known = 0;
    for (const u of moves) { p = C.play(p, C.find(p, u)); if (C.key(p) in BOOK.book) known++; }
    ok(known >= 4, `${o.name}, ${name}: в книге ${known} из ${moves.length}`);
    ids.add(o.id + name);
  }
  eq(ids.size, COURSE.reduce((n, o) => n + o.lines.length, 0));
});

test('испорченная запись: целое остаётся, негодное заменяется', () => {
  const model = { xp: 0, days: {}, current: null, hist: [800], puzzle: { rating: 800, seen: [] } };
  deep(L.mend({ xp: 'много', days: { a: 1 }, current: { bot: 'x' }, hist: null, puzzle: { rating: 950, seen: 5 } }, model), { xp: 0, days: { a: 1 }, current: { bot: 'x' }, hist: [800], puzzle: { rating: 950, seen: [] } });
  deep(L.mend(null, model), model);
  deep(L.mend(7, model), model);
  const g = { bot: 'lada', side: 'w', base: C.START, moves: ['e2e4', 'e7e5'], evals: [] }, ok = id => id === 'lada';
  eq(L.legal(g, ok), true);
  eq(L.legal({ ...g, moves: ['e2e5'] }, ok), false);
  eq(L.legal({ ...g, bot: 'нет' }, ok), false);
  eq(L.legal({ ...g, base: 5 }, ok), false);
});
test('новое оформление: доска из 2.0 переходит в похожую тему, более старые номера сбрасываются', () => {
  const s = L.newLook({ theme: 2, board: 4, pieces: 2, live: false, sound: false });
  deep(s, { theme: 1, pieces: 0, live: true, bar: false, sound: false, look: 3 });
  const T = require('../app/assets/themes.js'), to = (theme, board) => T.LIST[L.newLook({ look: 2, theme, board, live: false }).theme][0];
  deep([to(0, 0), to(1, 0), to(1, 1), to(0, 2), to(0, 3), to(0, 4), to(0, 5), to(0, 99)], ['Уголь', 'Уголь', 'Шалфей', 'Уголь', 'Шалфей', 'Шалфей', 'Полночь', 'Уголь']);
  eq(L.newLook({ look: 2, theme: 0, board: 0, live: false }).live, false);
  const own = { look: 3, theme: 1, live: false };
  eq(L.newLook(own), own);
  eq(L.newLook(undefined), undefined);
  // Поворот вдвоём: прежнее значение по умолчанию становится новым, остальной выбор сохраняется
  deep([0, 1, 2, 3].map(spin => L.newLook({ look: 3, spin }).faces), [0, 4, 2, 3]);
  deep(L.newLook({ look: 3, faces: 1 }), { look: 3, faces: 1 });
  eq('spin' in L.newLook({ look: 3, spin: 0 }), false);
});
test('темы: текст читается на фоне каждой палитры', () => {
  const T = require('../app/assets/themes.js'), lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  T.LIST.forEach(([name], i) => { const c = T.colors(i); for (const k of ['ink', 'soft', 'mark', 'ok', 'bad']) if (ratio(c[k], c.bg) < 4.5) throw new Error(`${name}: ${k} ${ratio(c[k], c.bg).toFixed(2)}`); if (ratio(c.on, c.go) < 4.5) throw new Error(`${name}: надпись на кнопке ${ratio(c.on, c.go).toFixed(2)}`); });
  eq(T.css(99), T.css(T.BASE));
  // Своя иконка у каждой темы: конь виден на плитке, вход в манифесте есть, включён ровно один
  const xml = require('fs').readFileSync(__dirname + '/../app/AndroidManifest.xml', 'utf8');
  T.LIST.forEach(([name], i) => { const [tile, knight] = T.icon(i); if (ratio(tile, knight) < 3) throw new Error(`${name}: иконка ${ratio(tile, knight).toFixed(2)}`); ok(xml.includes(`"${i ? '.Icon' + i : '.MainActivity'}"`) && xml.includes(`"@mipmap/ic_${i}">`), name); });
  // Входы убранных тем остаются: если стоял такой, без него приложение пропало бы из списка
  eq(xml.match(/<activity-alias/g).length, 23);
  for (let i = 0; i < 23; i++) ok(T.LIST[T.near(i)], `тема ${i}`);
  deep([T.near(0), T.near(4), T.near(8), T.near(16), T.near(99), T.near(undefined)], [1, 16, 18, 16, 1, 1]);
  eq(xml.match(/android:enabled="true"/g).length, 1);
  // Основная тема держит первый вход: он включён с установки, и ярлык не меняется
  deep([1, 16, 0, 99].map(T.door), [0, 16, 0, 0]);
  const live = Object.keys(T.LIST);
  eq(live.length, 9);
  eq(new Set(live.map(i => T.icon(i).join())).size, live.length);
});
test('PGN: апострофы, кавычки и пустые заголовки', () => {
  const g = L.parsePgn('[White "O\'Brien"]\n[Black "Иван \\"Гроза\\" Петров"]\n\n1. e4 e5 *');
  eq(g.white, 'O’Brien'); eq(g.black, 'Иван Гроза Петров');
  eq(L.parsePgn('1. e4 e5').white, 'Белые');
  throws(() => L.parsePgn('1. e4 e5 2. Ke4'), /ход 2/);
});

test('задачи: ходы по правилам, темы видны на доске, прежние номера на месте', () => {
  const at = t => PUZ.themes.indexOf(t);
  eq(PUZ.list[0][0], 'Q5k1/2p2ppp/2p5/4rq2/P7/1P3N2/2PP1KP1/8 b - - 1 28'); eq(PUZ.list[5999][0], '2k1r2r/1p3p1p/p1b2p2/2pp4/8/2PP1PP1/PP2NK1b/RN2R3 b - - 0 16'); // прогресс хранит номера задач
  for (const [fen, line, , tags] of PUZ.list) {
    const moves = line.split(' ');
    let p = C.parse(fen), ep = false;
    moves.forEach((u, i) => { const m = C.find(p, u); ep = ep || (i % 2 === 1 && m.piece.toLowerCase() === 'p' && !!m.cap && !p.b[m.to]); p = C.play(p, m); });
    const mate = C.result(p)?.why === 'мат';
    for (const n of [1, 2, 3, 4]) if (tags.includes(at('mateIn' + n))) ok(mate && moves.length === n * 2, `${fen} мат в ${n}`);
    eq(tags.includes(at('enPassant')), ep, fen);
    ok(tags.every(t => PUZ.themes[t]), fen);
  }
  for (const t of PUZ.themes) ok(PUZ.list.filter(p => p[3].includes(at(t))).length >= 100, t);
});

test('чужая партия: начальная позиция и итог', () => {
  const pgn = (fen, body) => L.parsePgn(`[FEN "${fen}"]\n\n${body}`), fails = (fen, body) => { try { pgn(fen, body); } catch (e) { return /^Начальная позиция не подходит/.test(e.message); } return false; };
  for (const f of ['4k3/8/8/8/8/8/8/4RK2 w - - 0 1', '4k2k/8/8/8/8/8/8/4RK2 b - - 0 1', 'P3k3/8/8/8/8/8/8/4K3 w - - 0 1', '4k3/8/8/8/8/8/8/4KX2 w - - 0 1', 'zzz']) ok(fails(f, '1. Kd1 *'), f);
  eq(pgn('4k3/8/8/3P4/8/8/8/4K3 w - e6 0 1', '1. d6 *').base, '4k3/8/8/3P4/8/8/8/4K3 w - - 0 1');
  eq(pgn('4k3/8/8/8/8/8/8/R3K3 w - - 99 60', '1. Ra2 1-0').win, 'w');
  eq(pgn('4k3/8/8/8/8/8/8/R3K3 w - - 99 60', '1. Ra2 1/2-1/2').why, 'правило 50 ходов');
  eq(L.parsePgn('1. e4 a6 2. e5 d5 3. exd6 e.p. *').moves.length, 5);
});
