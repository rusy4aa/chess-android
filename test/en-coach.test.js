// Английский тренер: ни одной русской буквы и пустой вставки, все строки кода есть в словаре
const test = require('node:test'), fs = require('node:fs');
const eq = require('node:assert').strictEqual;
globalThis.document = { documentElement: {} };
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US' }, configurable: true });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const I18N = require('../app/assets/i18n.js');
require('../app/assets/en-coach.js');
const C = require('../app/assets/chess.js'), T = require('../app/assets/coach.js'), L = require('../app/assets/logic.js');
const clean = s => eq(/[а-яё]|[{}]|undefined|\s\s|\s[.,:]/i.test(s), false, s);

test('слова тренера в случайных партиях', () => {
  let seed = 7;
  const r = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n, v = () => (r(8) ? r(1400) - 700 : (r(2) ? 1 : -1) * (30000 - 1 - r(6)));
  for (let k = 0; k < 30; k++) {
    let p = C.parse(C.START); const moves = [], evals = [];
    for (let i = 0; i < 80 && !C.result(p); i++) {
      const list = C.moves(p), at = () => C.uci(list[r(list.length)]), e = { v: v(), best: at(), second: v() };
      evals.push(e);
      for (const s of [T.hint(p, e), T.threat(p, e), T.assess(p, e, p.t), T.showScore(e.v)]) clean(s);
      moves.push(at()); p = C.play(p, C.find(p, moves[i]));
    }
    evals.push({ v: v(), best: C.moves(p).length ? C.uci(C.moves(p)[0]) : null });
    const rep = T.review(C.parse(C.START), moves, evals, () => (r(9) ? '' : null));
    clean(T.summary(rep, 'w'));
    for (const x of rep.plies) for (const mine of [true, false]) for (const f of [{}, { past: true }, { secret: true }]) clean(T.explain({ ...x, mine, ...f }));
    L.digest(rep, 'w');
  }
  eq(C.ru('Nxf3+') + C.ru('O-O'), 'Nxf3+O-O');
});

test('все строки переведены', () => {
  for (const f of ['coach', 'logic']) {
    const code = fs.readFileSync(`${__dirname}/../app/assets/${f}.js`, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const [, s] of code.matchAll(/'([^'\n]*[а-яё][^'\n]*)'/gi)) if (!/^(Шахматы|мат|пат|запись без результата|победа (белых|чёрных)|ничья|Белые|Чёрные)$/.test(s)) I18N.T(s);
  }
  eq([...I18N.missing].join('|'), '');
  for (const m of L.MEDALS) clean([m.name, m.text].join());
  for (const f of ['4k3/8/8/8/8/8/8/4RK2 w - - 0 1', 'zzz']) try { L.parsePgn(`[FEN "${f}"]\n\n1. Kd1 *`); } catch (e) { clean(e.message); }
});
