// node --test test/
const test = require('node:test');
const eq = require('node:assert').strictEqual;
const C = require('../app/assets/chess.js');

const perft = (p, d) => { const m = C.moves(p); return d === 1 ? m.length : m.reduce((s, x) => s + perft(C.play(p, x), d - 1), 0); };
const line = (f, ucis) => ucis.split(' ').reduce((p, u) => C.play(p, C.find(p, u)), C.parse(f));

// Известные количества позиций: ловят любую ошибку в правилах
test('perft', () => {
  for (const [f, d, n] of [
    [C.START, 4, 197281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ]) eq(perft(C.parse(f), d), n, f);
});

test('fen туда и обратно', () => {
  for (const f of [C.START, 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3', '8/8/8/4k3/8/8/4K3/8 b - - 12 40']) eq(C.fen(C.parse(f)), f);
});

test('запись ходов', () => {
  const s = (f, u) => { const p = C.parse(f); return C.san(p, C.find(p, u)); };
  eq(s(C.START, 'g1f3'), 'Nf3');
  eq(s('4k3/8/8/8/8/8/4K3/R6R w - - 0 1', 'a1d1'), 'Rad1');
  eq(s('4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7a8q'), 'a8=Q+');
  eq(s('6k1/5ppp/8/8/8/8/8/R3K3 w Q - 0 1', 'a1a8'), 'Ra8#');
  eq(C.ru('Nxf3+'), 'К:f3+');
  eq(C.ru('O-O'), '0-0');
});

test('итоги партии', () => {
  eq(C.result(line(C.START, 'f2f3 e7e5 g2g4 d8h4')).win, 'b');
  eq(C.result(C.parse('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).why, 'пат');
  eq(C.result(C.parse('8/8/8/4k3/8/8/4KB2/8 b - - 0 1')).win, '');
  eq(C.result(C.parse('8/8/8/4k3/8/8/4KR2/8 b - - 0 1')), null);
  let p = C.parse(C.START); const keys = [C.key(p)];
  for (const u of 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'.split(' ')) { p = C.play(p, C.find(p, u)); keys.push(C.key(p)); }
  eq(C.result(p, keys).why, 'троекратное повторение');
});

test('размены', () => {
  const see = (f, u) => { const p = C.parse(f); return C.see(p, C.find(p, u)); };
  eq(see('4k3/8/2p5/3p4/8/8/3R4/4K3 w - - 0 1', 'd2d5'), -4);
  eq(see('4k3/8/8/3p4/8/8/3R4/4K3 w - - 0 1', 'd2d5'), 1);
  eq(C.bestCapture(C.parse('4k3/8/2p5/3p4/8/8/3R4/4K3 w - - 0 1')), null);
});
