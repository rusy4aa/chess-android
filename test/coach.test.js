const test = require('node:test');
const { strictEqual: eq, match, ok } = require('node:assert');
const C = require('../app/assets/chess.js');
const T = require('../app/assets/coach.js');

const cls = (fen, u, a, b, extra) => { const pos = C.parse(fen); return T.classify({ pos, move: C.find(pos, u), a, b, ...extra }); };

test('классы ходов', () => {
  const s = C.START;
  eq(cls(s, 'e2e4', { v: 30, best: 'e2e4', second: 25 }, { v: 30 }), 'best');
  eq(cls(s, 'e2e4', { v: 30, best: 'd2d4' }, { v: 25 }, { book: true, fresh: true }), 'book');
  eq(cls(s, 'a2a3', { v: 30, best: 'e2e4' }, { v: 10 }), 'plain');
  eq(cls(s, 'f2f3', { v: 30, best: 'e2e4' }, { v: -50 }), 'dubious');
  eq(cls(s, 'f2f3', { v: 30, best: 'e2e4' }, { v: -120 }), 'mistake');
  eq(cls(s, 'g2g4', { v: 30, best: 'e2e4' }, { v: -400 }), 'blunder');
  eq(cls(s, 'g2g4', { v: 30, best: 'e2e4' }, { v: -29999 }), 'blunder');
});

test('блестящий ход: верная жертва, а не простой размен', () => {
  // Спёртый мат: ферзь идёт под удар ладьи
  const f = 'r5rk/5Npp/8/8/8/1Q6/6PP/6K1 w - - 0 1';
  const g = '5r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1';
  eq(cls(g, 'c4g8', { v: 29998, best: 'c4g8', second: 200 }, { v: 29999 }), 'brilliant');
  const sac = '6k1/5ppp/8/8/3q4/8/5PPP/3RR1K1 w - - 0 1';
  eq(cls(sac, 'd1d4', { v: 900, best: 'd1d4', second: 0 }, { v: 900 }), 'best');
  const bxh7 = 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1';
  eq(cls(bxh7, 'd3h7', { v: 300, best: 'd3h7', second: 40 }, { v: 300 }), 'brilliant');
  // Есть почти такой же ход без жертвы, или позиция и так выиграна: это не блеск
  eq(cls(bxh7, 'd3h7', { v: 300, best: 'd3h7', second: 290 }, { v: 300 }), 'best');
  eq(cls(bxh7, 'd3h7', { v: 1500, best: 'd3h7', second: 900 }, { v: 1500 }), 'best');
  // Ферзь уже стоял под боем пешки, тихий ход его не «жертвует»
  eq(cls('4k3/8/8/4p3/3Q4/8/8/R3K3 w - - 0 1', 'a1a7', { v: 200, best: 'a1a7', second: 0 }, { v: 200 }) === 'brilliant', false);
  ok(C.parse(f));
});

test('слова тренера', () => {
  const p = f => C.parse(f), why = (f, u) => T.purpose(p(f), C.find(p(f), u));
  eq(why('r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'd5c7'), 'нападает сразу на короля и ладью');
  eq(why(C.START, 'g1f3'), 'развивает коня');
  eq(why(C.START, 'e2e4'), 'занимает центр');
  eq(why('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'), 'ставит мат');
  const pos = p('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2'), move = C.find(pos, 'a2a3');
  const text = T.explain({ pos, move, a: { v: 100, best: 'f3e5' }, b: { v: -100, best: 'e5e4' }, cls: 'mistake' });
  match(text, /Сильнее было К:e5: ход забирает пешку на e5\./);
  const quiet = T.explain({ pos, move, a: { v: 100, best: 'h1g1' }, b: { v: -100, best: 'a7a6' }, cls: 'mistake' });
  match(quiet, /Сильнее было Лg1\.$/);
});

test('ошибка соперника: до ответа игрока тренер не раскрывает ни хода, ни мата', () => {
  const pos = C.parse('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2'), move = C.find(pos, 'f3g5');
  for (const cls of T.BAD) for (const v of [-900, -29998]) {
    const about = { pos, move, a: { v: 100, best: 'f3e5' }, b: { v, best: 'd8g5' }, cls, mine: false };
    const text = T.explain({ ...about, secret: true });
    ok(!/Ответ|мат|забирает|Сильнее|[a-h][1-8]/.test(text), text);
    match(text, /Подумайте, как этим воспользоваться\.$/);
    // В отчёте всё по-прежнему подробно
    match(T.explain(about), /Сильнее было К:e5/);
  }
});

test('ошибка в дебюте не прячется за теорией', () => {
  const s = C.START, a = { v: 30, best: 'e2e4', second: 25 };
  eq(cls(s, 'g2g4', a, { v: -400 }, { book: true }), 'blunder');
  eq(cls(s, 'g2g4', a, { v: -120 }, { book: true }), 'mistake');
  eq(cls(s, 'g2g4', a, { v: -50 }, { book: true, fresh: true }), 'plain');
  eq(cls(s, 'e2e4', a, { v: 30 }, { book: true }), 'plain');
  // 1. f3 e5 2. g4 Фh4 мат: вся партия есть в книге, но точность уже не 100%
  const ev = [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] }));
  const r = T.review(C.parse(s), ['f2f3', 'e7e5', 'g2g4', 'd8h4'], ev, () => '');
  eq(r.plies[2].cls, 'blunder'); ok(r.w.acc < 40, r.w.acc); eq(r.b.acc, 100);
});

test('ошиблись оба: разбор без несыгранного ответа', () => {
  const pos = C.parse('rnbqkbnr/pppp1ppp/8/4p3/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2'), move = C.find(pos, 'f3g5');
  const about = { pos, move, a: { v: 100, best: 'f3e5' }, cls: 'blunder' };
  match(T.explain({ ...about, b: { v: -900, best: 'd8g5' } }), /Ответ Ф:g5/);
  for (const v of [-900, -29998]) { const text = T.explain({ ...about, b: { v, best: 'd8g5' }, past: true }); ok(!/Ответ|мат/.test(text), text); match(text, /Сильнее было К:e5/); }
});

test('точность: зевки заметны, чистая игра не страдает', () => {
  const acc = losses => {
    // Каждая потеря задана в процентах шансов: подбираем под неё оценку в сотых пешки
    const cp = w => Math.log(w / (100 - w)) / 0.00368208, evals = [], moves = [];
    losses.forEach((l, i) => { moves.push(['g1f3', 'g8f6', 'f3g1', 'f6g8'][i * 2 % 4], ['g1f3', 'g8f6', 'f3g1', 'f6g8'][(i * 2 + 1) % 4]); evals.push({ v: cp(60), best: 'a2a3' }, { v: cp(60 - l), best: 'a7a6' }); });
    evals.push({ v: cp(60), best: 'a2a3' });
    return T.review(C.parse(C.START), moves, evals, () => null).w;
  };
  const clean = acc(Array(30).fill(2)), one = acc([...Array(29).fill(2), 45]), two = acc([...Array(28).fill(2), 45, 45]);
  ok(clean.acc >= 90, clean.acc); ok(one.acc < 80, one.acc); ok(two.acc < 70, two.acc); eq(two.count.blunder, 2);
  ok(one.acc < clean.acc - 10 && two.acc < one.acc - 5);
  eq(acc([0, 0, 0]).acc, 100); eq(T.weight(0), 1); eq(T.weight(90), 8);
});

test('отчёт по партии', () => {
  const ev = [30, 30, 20, -100, 29999 * -1, -30000].map(v => ({ v, best: 'e2e4' }));
  const r = T.review(C.parse(C.START), ['f2f3', 'e7e5', 'g2g4', 'd8h4'], ev.slice(0, 5), () => null);
  eq(r.plies.length, 4);
  ok(r.w.acc < r.b.acc + 100 && r.w.acc >= 0);
  eq(T.showScore(-29998), '-М2');
  eq(T.showScore(135), '+1,4');
  ok(T.summary(r, 'w').length > 10);
});

test('«Хороший» только за дело: близко к лучшему, исход не решён, ход полезен', () => {
  // Белые выводят слона из-под удара пешки, лучше было немного иначе
  const f = 'rnbqkbnr/2pppppp/p7/1p6/B3P3/8/PPPP1PPP/RNBQK1NR w KQkq - 0 4', a = v => ({ v, best: 'a4b5', second: v });
  eq(cls(f, 'a4b3', a(40), { v: 30 }), 'good');
  eq(cls(f, 'a4b3', a(40), { v: 0 }), 'plain');
  eq(cls(f, 'a4b3', a(900), { v: 890 }), 'plain');
  eq(cls(f, 'a4b3', a(-900), { v: -905 }), 'plain');
  eq(cls(f, 'h2h3', a(40), { v: 35 }), 'plain');
});

test('«По теории» один раз, когда дебют получил имя', () => {
  const n = ['Дебют королевской пешки', 'Дебют королевской пешки', '', 'Итальянская партия', 'Итальянская партия: два коня', null];
  eq(n.map((_, i) => +T.opening(n.slice(0, i + 1)).fresh).join(), '0,0,0,1,0,0');
  eq(T.opening(n.slice(0, 3)).name, 'Дебют королевской пешки');
  eq(T.opening(n).book, false);
});
