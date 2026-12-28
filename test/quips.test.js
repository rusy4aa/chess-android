// Реплики соперников: оба языка на месте, коротко, без повторов
const { test } = require('node:test'), { deepStrictEqual: deep, strictEqual: eq, ok } = require('node:assert');
global.Coach = { BAD: ['dubious', 'mistake', 'blunder'] };
const Q = require('../app/assets/quips.js'), EN = require('../app/assets/quips-en.js'), flat = x => Object.values(x).flatMap(b => Object.values(b).flat());

test('реплики: в английской таблице те же соперники, поводы и число фраз', () => {
  const shape = x => Object.fromEntries(Object.entries(x).map(([b, k]) => [b, Object.fromEntries(Object.entries(k).map(([n, a]) => [n, a.length]))]));
  deep(shape(EN), shape(Q.RU));
  for (const t of flat(EN)) ok(!/[а-яё]/i.test(t), t);
  for (const all of [flat(Q.RU), flat(EN)]) { eq(new Set(all).size, all.length); for (const t of all) ok(t.length <= 35, t); }
});
test('реплики: об ошибке говорят только при включённых оценках', () => {
  const x = { check: false, took: false };
  eq(Q.topic({ ...x, cls: 'blunder', live: false }), '');
  eq(Q.topic({ ...x, cls: 'blunder', live: true }), 'bad');
  eq(Q.topic({ ...x, cls: 'brilliant', live: false }), 'brilliant');
  eq(Q.topic({ ...x, cls: 'good', check: true }), 'check');
  eq(Q.topic({ ...x, cls: 'book' }), '');
});
test('реплики: в партии без повторов, в соседних партиях другие, бриллиант без паузы', () => {
  const heard = {};
  let before = new Set();
  for (let game = 0; game < 40; game++) {
    const g = { bot: 'lada' }, now = [];
    for (let n = 0; n < 120; n += 2) { const t = Q.pick(g, n, ['good', 'bad', 'check', 'take'][n / 2 % 4], heard, () => 0.1); if (t) now.push(t); }
    ok(now.length > 5);
    eq(new Set(now).size, now.length);
    ok(!now.some(t => before.has(t)));
    before = new Set(now);
  }
  const g = { bot: 'vera' };
  ok(Q.pick(g, 10, 'good', {}, () => 0.1));
  eq(Q.pick(g, 12, 'good', {}, () => 0.1), '');
  for (let n = 12; n < 20; n += 2) ok(Q.pick(g, n, 'brilliant', {}, () => 0.9));
  ok(Q.pick({ bot: 'vera' }, 0, 'brilliant', { 'vera.brilliant': 'мусор' }));
  ok(Q.RU.vera.lost.includes(Q.last({ bot: 'vera' }, true, {})));
});
