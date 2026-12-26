const test = require('node:test');
const { strictEqual: eq, deepStrictEqual: deep } = require('node:assert');
const Q = require('../app/assets/quests.js');
const fresh = () => ({ xp: 0, days: {} });

test('задания дня постоянны и меняются между днями', () => {
  deep(Q.quests('2026-12-25'), Q.quests('2026-12-25'));
  const seen = new Set();
  for (let i = 0; i < 60; i++) Q.quests(Q.shift('2026-12-25', i)).forEach(q => seen.add(q.id));
  eq(seen.size, 14);
});

test('награда выдаётся один раз', () => {
  const S = fresh(), key = '2026-12-25';
  eq(Q.count(S, 'daily', 1, false, key).done.length, 1);
  eq(Q.count(S, 'daily', 1, false, key).done.length, 0);
  eq(S.xp, 30);
  eq(Q.count(S, 'daily', 1, false, '2026-12-26').done.length, 1);
});

test('серия дней и неделя', () => {
  const S = fresh();
  let week = 0;
  for (let i = 0; i < 7; i++) week += Q.addXp(S, 10, Q.shift('2026-12-21', i)).week || 0;
  eq(week, 150);
  eq(S.xp, 220);
  eq(Q.streak(S, '2026-12-27'), 7);
  eq(Q.streak(S, '2026-12-28'), 7);
  eq(Q.streak(S, '2026-12-29'), 0);
  deep(Q.weekDays(S, '2026-12-23'), Array(7).fill(true));
  eq(Q.shift('2026-12-31', 1), '2027-01-01');
});

test('уровни', () => {
  eq(Q.level(0).n, 1); eq(Q.level(99).n, 1); eq(Q.level(100).n, 2); eq(Q.level(300).n, 3);
  eq(Q.level(300).title, 'Конь');
  for (const [n, title] of Q.RANKS) { eq(Q.level(Q.start(n)).title, title); if (n > 1) eq(Q.level(Q.start(n) - 1).title === title, false); }
});
