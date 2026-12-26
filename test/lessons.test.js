const test = require('node:test');
const assert = require('node:assert');
const C = require('../app/assets/chess.js');
const lessons = require('../app/assets/lessons.json');

const SECTIONS = ['Основы', 'Маты', 'Тактика', 'Дебют', 'Миттельшпиль', 'Эндшпиль'];
const SQ = /^[a-h][1-8]$/, UCI = /^([a-h][1-8]){2}[qrbn]?$/;
const only = (o, keys, at) => { for (const k of Object.keys(o)) assert.ok(keys.includes(k), `${at}: лишнее поле ${k}`); };
const text = (s, at) => {
  assert.ok(typeof s === 'string' && s.trim(), `${at}: пустой текст`);
  const rest = s.replace(/(?<![a-z])[a-h][1-8]?(?![a-z0-9])/gi, '');
  assert.ok(!/[a-z]/i.test(rest), `${at}: латиница: ${s}`);
};
const position = (fen, at) => {
  const [rows, side, castle, ep, ...clock] = fen.split(' ');
  assert.ok(rows.split('/').length === 8 && /^[wb]$/.test(side) && /^(-|K?Q?k?q?)$/.test(castle) && /^(-|[a-h][36])$/.test(ep) && clock.length === 2, `${at}: FEN`);
  const p = C.parse(fen);
  assert.strictEqual(C.fen(p), fen, `${at}: FEN`);
  for (const k of 'Kk') assert.strictEqual(p.b.filter(x => x === k).length, 1, `${at}: король ${k}`);
  assert.ok(!p.b.some((x, i) => x.toLowerCase() === 'p' && (i < 8 || i > 55)), `${at}: пешка на крайней горизонтали`);
  assert.ok(!C.inCheck(p, C.other(p.t)), `${at}: король соперника под шахом при чужом ходе`);
  return p;
};
const move = (p, u, at) => {
  const m = UCI.test(u) && C.find(p, u);
  assert.ok(m, `${at}: ход ${u} невозможен в ${C.fen(p)}`);
  return C.play(p, m);
};

test('уроки: форма', () => {
  assert.strictEqual(new Set(lessons.map(l => l.id)).size, lessons.length);
  const order = lessons.map(l => SECTIONS.indexOf(l.section));
  assert.ok(!order.includes(-1) && order.every((x, i) => !i || x >= order[i - 1]));
  assert.strictEqual(new Set(order).size, SECTIONS.length);
  for (const l of lessons) {
    only(l, ['id', 'section', 'title', 'about', 'piece', 'steps'], l.id);
    assert.match(l.id, /^[a-z0-9-]+$/);
    assert.match(l.piece, /^[kqrbnp]$/);
    text(l.title, l.id); text(l.about, l.id);
    assert.ok(l.steps.length >= 4 && l.steps.length <= 7, `${l.id}: ${l.steps.length} шагов`);
    assert.ok(l.steps.filter(s => s.line).length * 2 >= l.steps.length, `${l.id}: мало заданий`);
  }
});

for (const l of lessons) test(`урок ${l.id}`, () => l.steps.forEach((s, i) => {
  const at = `${l.id}, шаг ${i + 1}`, start = position(s.fen, at);
  text(s.text, at);
  if (!s.line) {
    only(s, ['text', 'fen', 'arrows', 'marks'], at);
    for (const a of s.arrows || []) assert.ok(/^([a-h][1-8]){2}$/.test(a) && a.slice(0, 2) !== a.slice(2), `${at}: стрелка ${a}`);
    for (const m of s.marks || []) assert.match(m, SQ, at);
    return;
  }
  only(s, ['text', 'fen', 'line', 'hint', 'done', 'mate'], at);
  text(s.hint, at); text(s.done, at);
  assert.ok(s.line.length % 2, `${at}: линия должна кончаться ходом игрока`);
  // Все позиции, к которым ведут принятые варианты: продолжение обязано подходить каждой
  let all = [start];
  s.line.forEach((x, k) => {
    assert.strictEqual(Array.isArray(x), k % 2 === 0, `${at}: порядок ходов`);
    const list = [x].flat();
    assert.ok(list.length && new Set(list).size === list.length, `${at}: ходы`);
    all = all.flatMap(p => list.map(u => move(p, u, at)));
  });
  if ('mate' in s) assert.strictEqual(s.mate, true, at);
  for (const p of all) assert.strictEqual(!C.moves(p).length && C.inCheck(p), !!s.mate, `${at}: признак мата`);
}));
