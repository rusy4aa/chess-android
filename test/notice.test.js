const test = require('node:test');
const { deepStrictEqual: deep, ok } = require('node:assert');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dir = path.join(__dirname, '../app/assets'), src = f => fs.readFileSync(path.join(dir, f), 'utf8');
const box = { S: { set: { theme: 1, pieces: 0 } }, window: {}, console };
vm.runInNewContext(`${src('pieces.js')}\n${src('notice.js')}\nthis.Notice = Notice; this.Pieces = Pieces;`, box);
const { Notice } = box;

// Аргументы вызова, который начинается со скобки на месте i. Строки, шаблоны и вложенные скобки не разрывают аргумент
function args(s, i) {
  const out = [], open = [];
  let from = i + 1;
  for (let k = i; k < s.length; k++) {
    const c = s[k], top = open[open.length - 1];
    if (top === '\'' || top === '`') { if (c === '\\') k++; else if (c === top) open.pop(); else if (top === '`' && c === '$' && s[k + 1] === '{') { open.push('{'); k++; } continue; }
    if (c === '\'' || c === '`') open.push(c);
    else if ('([{'.includes(c)) open.push(c);
    else if (')]}'.includes(c)) { open.pop(); if (!open.length) return [...out, s.slice(from, k).trim()].filter(Boolean); } else if (c === ',' && open.length === 1) { out.push(s.slice(from, k).trim()); from = k + 1; }
  }
  throw new Error('Скобка не закрыта');
}
const calls = name => fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.startsWith('stockfish')).flatMap(f => [...src(f).matchAll(new RegExp(`(?<!function )\\b${name}\\(`, 'g'))].map(m => ({ f, a: args(src(f), m.index + name.length) })));
const kindOf = x => /^'(\w+)'$/.exec(x || '')?.[1];

test('у каждого окна с вопросом и сообщения есть свой рисунок', () => {
  const asks = calls('confirmSheet'), toasts = calls('toast').filter(c => c.a[0] !== 'html');
  ok(asks.length >= 5); ok(toasts.length >= 10);
  deep(asks.filter(c => !Notice.kinds.scene.includes(kindOf(c.a[4]))), []);
  deep(toasts.filter(c => !Notice.kinds.toast.includes(kindOf(c.a[1]))), []);
});

test('рисунки собираются во всех наборах, неизвестный вид окно не роняет', () => {
  for (let k = 0; k < box.Pieces.SETS.length; k++) {
    box.S.set.pieces = k;
    for (const s of Notice.kinds.scene) ok(/<svg class="act"/.test(Notice.scene(s)));
    for (const t of Notice.kinds.toast) ok(/class="emblem/.test(Notice.toast('текст', t, 'n')));
  }
  for (const bad of [undefined, 'нет такого']) { ok(Notice.scene(bad) === ''); ok(Notice.toast('текст', bad).includes('текст')); }
});
