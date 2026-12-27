// Экраны версии 1.2: слабые места, достижения, чужие партии, тренажёр дебютов, копия прогресса, виджет
const learned = () => Object.values(S.lines).filter(n => n >= 3).length;

// ── Итоги партии ─────────────────────────────────────────
const addOwn = (rec, rep) => {
  const list = Logic.ownPuzzles(rep, rec.side, { id: rec.id, bot: rec.bot, side: rec.side, white: rec.white, black: rec.black });
  S.own = [...S.own.filter(o => !list.some(n => n.fen === o.fen)), ...list].slice(-200);
};
// Партия с компьютером закончена: рейтинг, ошибки, счётчики достижений. Возвращает рейтинг для окна итога
function learn(rec, rep, g) {
  const won = rec.win === rec.side, fair = !g.help && rec.base === C.START && g.foe, was = S.elo;
  Logic.addStat(S.stat, { side: rec.side, why: rec.why, left: g.clock ? g.clock[rec.side] : undefined, gap: fair ? g.foe - was : 0 }, rep, won);
  rec.d = Logic.digest(rep, rec.side);
  addOwn(rec, rep);
  if (!fair) return { note: rec.base === C.START ? T('Партия с подсказками, рейтинг не меняется') : '' };
  S.elo = Logic.elo(was, g.foe, won ? 1 : rec.win ? 0 : 0.5, S.hist.length - 1);
  S.hist.push(S.elo);
  if (S.hist.length > 200) S.hist.shift();
  return { elo: S.elo, diff: S.elo - was };
}
const medalInfo = () => ({ streak: Q.streak(S), lessons: LESSONS.length });
function award(quiet) {
  if (!LESSONS.length) return 0;
  const list = Logic.fresh(S, medalInfo());
  for (const m of list) {
    S.medals[m.id] = Date.now();
    if (!quiet) toast(`<b>${T('Достижение: {name}', { name: m.name })}</b>${m.text}`, 'medal', 'prize');
  }
  return list.length;
}
// Партии из версии 1.1: один раз достаём из них ошибки и счётчики
async function upgrade() {
  const ok = g => Logic.legal(g, id => !!botBy(id));
  if (S.current && !ok(S.current)) S.current = null;
  // Сводка есть у проверенных партий, остальные проверяем по ходам
  S.games = S.games.filter(g => g.d || ok(g));
  const real = S.games.filter(isReal);
  if (!S.moved) for (const g of [...real].reverse()) {
    let rep;
    try { rep = review(g); } catch (e) { console.warn(e); continue; }
    addOwn(g, rep);
    if (rep.plies.filter(p => p.side === g.side).length >= 5) Logic.addStat(S.stat, { side: g.side, why: g.why, gap: 0 }, rep, g.win === g.side);
  }
  // Раньше точность считалась мягче: один раз пересчитываем прошлые партии, чтобы список, отчёты и средняя совпадали
  const raw = S.games.filter(g => (isReal(g) && !g.d) || (!S.strict && g.acc !== null));
  // Партий бывают сотни: считаем частями, чтобы экран не замирал. Прервали — в следующий раз начнём заново
  let from = performance.now(), n = 0;
  for (const g of raw) {
    if (performance.now() - from > 60) {
      Intro.stop();
      view.innerHTML = `<div class="empty"><h1>${T('Обновляю прошлые партии')}</h1><p>${of(n, raw.length)}</p></div>`;
      await wait(20);
      from = performance.now();
    }
    n++;
    // Одна испорченная партия не должна закрыть доступ ко всему прогрессу
    try {
      const rep = review(g);
      if (isReal(g)) g.d = Logic.digest(rep, g.side);
      if (g.acc !== null) g.acc = rep[g.side].acc;
    } catch (e) { console.warn(e); S.games = S.games.filter(x => x !== g); }
  }
  S.strict = true;
  const got = S.moved ? 0 : award(true);
  S.moved = true;
  if (raw.length) saveGames(); else save();
  if (got) toast(T('<b>Достижений получено: {n}</b>За прошлые партии и занятия', { n: got }), 'medal', 'prize');
}

// ── Слабые места ─────────────────────────────────────────
const recent = () => S.games.filter(g => isReal(g) && g.d && g.moves.length >= 10 && Date.now() - g.id < 30 * 864e5);
// По одной-двум партиям о слабостях не судим
const weakNow = () => { const l = recent(); return Logic.weak(l.length < 3 ? [] : l.map(g => g.d)); };
DO.weak = () => go('weak');
// Куда ведёт совет. «Назад» из дебютов и эндшпилей возвращает к слабым местам
const HELP = { open: ['openings', T('Тренажёр дебютов')], mid: ['', T('Решать задачи')], end: ['drills', T('Учебные эндшпили')] };
DO.weakHelp = k => (k === 'mid' ? DO.solve('rated') : go(HELP[k][0], undefined, 'weak'));
SCREENS.weak = () => {
  const list = recent(), need = 3 - list.length;
  const w = Logic.weak(list.map(g => g.d)), names = { open: T('Дебют'), mid: T('Середина игры'), end: T('Эндшпиль') };
  const help = { open: T('Повторите линии в тренажёре дебютов.'), mid: T('Решайте задачи: в середине игры чаще всего решает тактика.'), end: T('Сыграйте учебные эндшпили.') };
  view.innerHTML = topbar(T('Слабые места')) + (need > 0
    ? `<p class="note">${T('Сыграйте ещё {count} с компьютером, и я найду, где Вы чаще всего теряете очки.', { count: `${need} ${plural(need, 'партию', 'партии', 'партий')}` })}</p><button class="btn" data-do="tab:play">${T('Играть')}</button>`
    : `<p class="note">${T('По {count} за последние 30 дней.', { count: `${list.length} ${plural(list.length, 'партии', 'партиям', 'партиям')}` })}</p>
    <section class="card"><h2>${T('Точность по стадиям')}</h2>${Object.keys(names).filter(k => w.phase[k]).map(k => `<div class="meter"><span>${names[k]}</span><i><u style="width:${w.phase[k].acc}%"></u></i><b>${w.phase[k].acc}%</b></div>`).join('')}${w.worst ? `<p class="note tip">${T('Слабее всего: {name}.', { name: names[w.worst].toLowerCase() })} ${help[w.worst]}</p><button class="btn wide" data-do="weakHelp:${w.worst}">${HELP[w.worst][1]}</button>` : ''}</section>
    <section><h2>${T('Частые ошибки')}</h2>${w.kinds.length ? w.kinds.slice(0, 4).map(([k, n]) => {
      const x = Logic.KINDS[k], l = LESSONS.find(l => l.id === x.lesson);
      return `<div class="card fault"><h3>${x.name}<em>${n}</em></h3><p>${T('Вы {what}.', { what: x.text })}</p><div class="row"><button class="btn ghost" data-do="lesson:${l.id}">${T('Урок: {name}', { name: esc(l.title) })}</button><button class="btn" data-do="solve:theme:${x.theme}">${T('Задачи')}</button></div></div>`;
    }).join('') : `<p class="note">${T('Серьёзных ошибок нет. Попробуйте соперника посильнее.')}</p>`}</section>
    ${S.own.length ? `<section><button class="btn big" data-do="solve:own">${T('Исправить свои ошибки')}</button></section>` : ''}`);
};

// ── Достижения ───────────────────────────────────────────
DO.medals = () => go('medals');
SCREENS.medals = () => {
  const list = Logic.medals(S, medalInfo());
  // Сверху то, до чего осталось меньше всего
  const near = list.filter(m => !m.done).sort((a, b) => b.now / b.need - a.now / a.need)[0];
  view.innerHTML = `${topbar(T('Достижения'))}${near ? `<section class="card near"><span class="medal">${Pieces.svg(near.piece)}</span><b>${near.name}</b><small>${near.text}</small><div class="xp"><i style="width:${near.now / near.need * 100}%"></i></div><small>${of(near.now, near.need)}</small></section>` : ''}<section><h2>${T('Получено')}<em>${of(list.filter(m => m.done).length, list.length)}</em></h2><ul class="medals">${list.map(m => `<li class="${m.done ? 'done' : ''}"><span class="medal">${Pieces.svg(m.piece)}</span><b>${m.name}</b><small>${m.text}</small>${m.done || m.need < 2 ? '' : `<small class="left">${of(m.now, m.need)}</small>`}</li>`).join('')}</ul></section>`;
};

// ── Чужая партия ─────────────────────────────────────────
DO.import = () => go('import');
SCREENS.import = () => {
  view.innerHTML = `${topbar(T('Разбор партии'))}<p class="note">${T('Вставьте запись партии (PGN). Её можно скопировать на любом шахматном сайте. Из файла берётся первая партия.')}</p>
  <textarea id="pgn" rows="9" aria-label="${T('Запись партии')}" placeholder="1. e4 e5 2. Nf3 Nc6 …" spellcheck="false" autocapitalize="off"></textarea>
  <p class="err" id="err" role="alert"></p>
  <div class="seg" role="radiogroup" aria-label="${T('Кто Вы в этой партии')}">${[['w', T('Я белые')], ['b', T('Я чёрные')], ['', T('Не я')]].map(([k, t]) => `<button role="radio" aria-checked="${k === 'w'}" data-do="who:${k}">${t}</button>`).join('')}</div>
  <button class="btn big" data-do="analyse">${T('Разобрать')}</button><button class="btn ghost wide" data-do="openFile">${T('Открыть файл')}</button>`;
};
view.addEventListener('input', e => { if (e.target.id === 'pgn') $('#err').textContent = ''; });
DO.who = k => document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', b.dataset.do === 'who:' + k));
DO.analyse = async () => {
  const who = $('.seg [aria-checked=true]').dataset.do.slice(4);
  let g;
  try { g = Logic.parsePgn($('#pgn').value); } catch (e) { $('#err').textContent = e.message; return; }
  if (g.moves.length > 400) { $('#err').textContent = T('Слишком длинная партия: больше 200 ходов.'); return; }
  let on = true;
  leave = () => { on = false; Engine.cancel(); if (window.Phone) Phone.keepOn(false); };
  if (window.Phone) Phone.keepOn(true);
  view.innerHTML = `${topbar(T('Разбор партии'))}<div class="over"><span class="fin">${Pieces.svg('N')}</span><h1>${T('Изучаю партию')}</h1><p class="note" id="done"></p><div class="xp wide"><i id="part"></i></div></div>`;
  const evals = [];
  let pos = C.parse(g.base);
  try {
    for (let k = 0; k <= g.moves.length; k++) {
      $('#done').textContent = T('Ход {a} из {b}', { a: Math.ceil(k / 2), b: Math.ceil(g.moves.length / 2) });
      $('#part').style.width = k / g.moves.length * 100 + '%';
      const e = await Engine.analyse(pos, g.base, g.moves.slice(0, k), 300);
      if (!on) return;
      evals.push(e);
      if (k < g.moves.length) pos = C.play(pos, C.find(pos, g.moves[k]));
    }
  } catch (e) {
    console.error(e);
    if (on) { go('import'); $('#err').textContent = T('Движок остановился. Попробуйте ещё раз.'); }
    return;
  }
  const rec = { id: Date.now(), bot: 'pgn', side: who || 'w', foreign: !who, white: g.white, black: g.black, base: g.base, drill: null, moves: g.moves, evals, win: g.win, why: g.why, acc: null };
  const rep = review(rec);
  if (who) { rec.acc = rep[who].acc; addOwn(rec, rep); }
  // Та же запись, разобранная повторно, заменяет прежнюю
  S.games = [rec, ...S.games.filter(x => x.bot !== 'pgn' || x.base !== rec.base || x.moves.join() !== rec.moves.join())];
  saveGames();
  go('report', rec, 'reports');
};

// ── Файлы: копия прогресса и PGN ─────────────────────────
function saveFile(name, text) {
  if (window.Phone) return Phone.save(name, text);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
}
DO.backup = () => saveFile(`${T('Шахматы')} ${Q.day()}.json`, Logic.pack(S));
// Имена сторон для PGN
const pgnOf = g => {
  if (g.bot === 'pgn') return Logic.toPgn(g, ...[g.white, g.black].map(n => (n === 'Белые' || n === 'Чёрные' ? T(n) : n)));
  const [low, top] = names(g).map(n => (n === T('Вы') ? T('Игрок') : n));
  return Logic.toPgn(g, ...(g.bot === 'duo' || g.side === 'w' ? [low, top] : [top, low]));
};
DO.pgn = () => saveFile(`${T('Партия')} ${Q.day(new Date(R.g.id))}.pgn`, pgnOf(R.g));
DO.pgnAll = () => saveFile(`${T('Партии')} ${Q.day()}.pgn`, S.games.map(pgnOf).join('\n'));
DO.openFile = DO.restore = () => {
  if (window.Phone) return Phone.open();
  const f = document.createElement('input');
  f.type = 'file';
  f.onchange = async () => f.files[0] && onFile(await f.files[0].text());
  f.click();
};
window.onSaved = ok => (ok ? toast(T('<b>Файл сохранён</b>Он лежит в папке, которую Вы выбрали'), 'file') : toast(T('<b>Не удалось сохранить файл</b>Выберите другую папку'), 'error'));
// Файл прочитан. Что это, видно по содержимому: копия прогресса или запись партии
window.onFile = text => {
  if (text === null) return toast(T('<b>Не удалось прочитать файл</b>Он слишком большой или недоступен'), 'error');
  text = text.replace(/^\uFEFF/, '');
  if (here === 'import') { $('#pgn').value = text; $('#err').textContent = ''; return; }
  let got;
  try { got = Logic.unpack(text, OLD, id => !!botBy(id)); } catch (e) { return toast(`<b>${T('Копия не открылась')}</b>${e.message}`, 'error'); }
  confirmSheet(T('Восстановить прогресс?'), T('В копии {count} и {n} опыта. Всё, что сейчас в приложении, будет заменено.', { count: `${got.games.length} ${plural(got.games.length, 'партия', 'партии', 'партий')}`, n: got.xp }), T('Восстановить'), async () => {
    got.set.lang = S.set.lang; // язык выбирают на этом телефоне, копия его не меняет
    got.upd = S.upd;
    const back = swapAll(got), fail = () => toast(T('<b>Восстановить не получилось</b>Ваш прогресс остался прежним'), 'error');
    if (!back) return fail();
    try { await upgrade(); } catch (e) {
      console.error(e);
      back();
      saveGames();
      go('play');
      return fail();
    }
    saveGames();
    flushSpare();
    applySettings();
    feedWidget();
    go('play');
    toast(T('<b>Прогресс восстановлен</b>'), 'repeat', 'prize');
  }, 'restore');
};

// ── Ранги и уровни ───────────────────────────────────────
DO.ranks = () => go('ranks', null, 'play');
// За что даётся опыт. Числа те же, что начисляют app.js, more.js и quests.js
const PAY = [
  [T('Задача с первой попытки'), '5'], [T('Ошибка из Вашей партии исправлена'), '10'], [T('Партия с компьютером, от пяти ходов'), '20'], [T('Победа над компьютером'), '40'],
  [T('Учебный эндшпиль'), '20'], [T('Урок, первое прохождение'), '25'], [T('Вариант дебюта без ошибок'), '10'], [T('Задание на сегодня'), '20–50'], [T('Все семь дней недели'), String(Q.WEEK_BONUS)],
];
const big = n => String(n).replace(/\B(?=(\d{3})+$)/g, I18N.en ? ',' : '\u00a0');
// Звёзды Короля: по одной за каждые пять уровней, всего пять
const STARS = [26, 31, 36, 41, 46];
const starPic = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>`;
SCREENS.ranks = () => {
  const lv = Q.level(S.xp), at = Q.RANKS.findIndex(r => r[1] === lv.title), next = Q.RANKS[at + 1], got = STARS.filter(n => n <= lv.n).length, star = STARS[got];
  const goal = next ? T('До ранга «{name}» ещё {n} опыта', { name: T(next[1]), n: big(Q.start(next[0]) - S.xp) }) : star ? T(got ? 'До следующей звезды ещё {n} опыта' : 'До первой звезды ещё {n} опыта', { n: big(Q.start(star) - S.xp) }) : T('Все пять звёзд собраны');
  view.innerHTML = `${topbar(T('Ранги и уровни'))}
  <section class="card climb"><div class="steps" aria-hidden="true">${Q.RANKS.map((r, i) => `<span class="${i < at ? 'was' : i === at ? 'now' : ''}">${Pieces.svg(r[2])}</span>`).join('')}</div>
    <h2>${T('{name}, уровень {n}', { name: T(lv.title), n: lv.n }).replace(/ (\d+)$/, '&nbsp;$1')}</h2>${at === Q.RANKS.length - 1 ? `<div class="stars" role="img" aria-label="${T('Звёзд: {a} из {b}', { a: got, b: STARS.length })}">${STARS.map((_, i) => starPic(i < got)).join('')}</div>` : ''}
    <div class="xp"><i style="width:${(S.xp - lv.from) / (lv.to - lv.from) * 100}%"></i></div><p><span>${T('{a} / {b} опыта', { a: big(S.xp - lv.from), b: big(lv.to - lv.from) })}</span><span>${T('уровень {n}', { n: lv.n + 1 })}</span></p><p class="goal">${goal}</p></section>
  <section><h2>${T('Неделя')}</h2>${weekRow()}<p class="note">${T('Занимайтесь каждый день: 7 пешек = ферзь и +{n} опыта.', { n: Q.WEEK_BONUS })}</p></section>
  <section><h2>${T('Все ранги')}<em>${T('опыт')}</em></h2><ul class="list ranks">${Q.RANKS.map(([n, name, piece], i) => `<li class="${i < at ? 'was' : i === at ? 'now' : ''}">${mini(piece)}<span><b>${T(name)}</b><small>${i === at ? T('Вы здесь') : i ? T('с {n} уровня', { n }) : T('с начала')}</small></span><em>${i < at ? ic('check') : big(Q.start(n))}</em></li>`).join('')}
    <li class="${got ? 'was' : ''}"><span class="mini">${starPic(true)}</span><span><b>${T('Звёзды Короля')}</b><small>${T('за каждые пять уровней после {n}, всего пять', { n: Q.RANKS.at(-1)[0] })}</small></span><em>${big(Q.start(STARS[0]))}</em></li></ul></section>
  <section><h2>${T('За что даётся опыт')}</h2><ul class="list pay">${PAY.map(([t, v]) => `<li><span>${t}</span><em>+${v}</em></li>`).join('')}</ul></section>`;
};

// ── Тренажёр дебютов ─────────────────────────────────────
DO.openings = () => go('openings');
SCREENS.openings = () => {
  const part = side => COURSE.filter(o => o.side === side).map(o => `<section class="deb"><h2>${T(o.name)}</h2><p class="note">${T(o.idea)}</p><div class="list">${o.lines.map(([name], i) => {
    const n = S.lines[o.id + '-' + i];
    return line(`line:${o.id}:${i}`, '', T(name), n === undefined ? T('Новая линия') : n >= 3 ? T('Выучена') : T('Повторено без ошибок: {n} из 3', { n }), ic(n >= 3 ? 'check' : 'next'));
  }).join('')}</div></section>`).join('');
  view.innerHTML = `${topbar(T('Тренажёр дебютов'))}<p class="note">${T('Первый раз линию показывают стрелками. Потом играйте по памяти: три повтора без ошибок, и она выучена.')}</p><h2 class="part">${T('За белых')}</h2>${part('w')}<h2 class="part">${T('За чёрных')}</h2>${part('b')}`;
};
DO.line = (id, i) => go('line', { o: COURSE.find(o => o.id === id), i: +i });
let D = null;
SCREENS.line = ({ o, i }) => {
  const [name, san] = o.lines[i], key = o.id + '-' + i;
  view.innerHTML = `${topbar(T(name))}<div class="coach" id="coach" aria-live="polite"></div><div class="arena"><div id="b"></div></div><div class="acts" id="acts"></div>`;
  const d = D = { o, i, key, moves: Logic.sanMoves(san).moves, k: 0, pos: C.parse(C.START), last: null, miss: 0, guided: S.lines[key] === undefined, done: false };
  d.board = new Board($('#b'), (m, dragged) => lineMove(d, m, dragged));
  leave = () => { D = null; };
  lineNext(d, d.guided ? T(o.idea) : T('Играйте по памяти.'));
};
const nextMove = d => C.find(d.pos, d.moves[d.k]);
const say = (pos, m) => { const why = Coach.purpose(pos, m); return `${C.ru(C.san(pos, m))}${why ? ' ' + why : ''}`; };
function drawLine(d, text, anim, arrow) {
  const mine = !d.done && d.pos.t === d.o.side;
  d.board.set({ pos: d.pos, flip: d.o.side === 'b', last: d.last, side: mine ? d.o.side : null, arrows: arrow ? [d.moves[d.k]] : [], anim });
  $('#coach').innerHTML = `<p>${esc(text)}</p>`;
  $('#acts').innerHTML = d.done ? `<button class="btn ghost" data-do="openings">${T('К списку')}</button><button class="btn" data-do="line:${d.o.id}:${d.i}">${T('Повторить')}</button>` : `<button class="btn ghost" data-do="lineHint">${ic('bulb')}${T('Показать ход')}</button>`;
}
function linePlay(d, m, dragged, mine) {
  d.pos = C.play(d.pos, m);
  d.last = m;
  d.k++;
  Feel.land(d.board, m, { sound: d.k < d.moves.length ? moveSound(d.pos, m) : null, dragged, mine });
}
// Ход соперника по книге, затем очередь ученика
async function lineNext(d, before) {
  if (d.k >= d.moves.length) return lineEnd(d);
  if (d.pos.t !== d.o.side) {
    drawLine(d, before);
    await wait(before && !d.k ? 1400 : 700);
    if (D !== d) return;
    const m = nextMove(d), text = say(d.pos, m);
    linePlay(d, m);
    if (d.k >= d.moves.length) return lineEnd(d, m);
    return drawLine(d, `${T('Соперник: {move}.', { move: text })} ${d.guided ? T('Ваш ответ: {move}.', { move: say(d.pos, nextMove(d)) }) : T('Ваш ход.')}`, m, d.guided);
  }
  drawLine(d, d.guided ? `${before} ${T('Первый ход: {move}.', { move: say(d.pos, nextMove(d)) })}` : before, null, d.guided);
}
function lineMove(d, m, dragged) {
  if (D !== d || d.done || d.pos.t !== d.o.side) return;
  const right = nextMove(d);
  if (C.uci(m) !== C.uci(right)) {
    d.miss++;
    Sound.play('wrong');
    buzz(60);
    drawLine(d, T('В этой линии играют иначе: {move}.', { move: say(d.pos, right) }), null, true);
    return Feel.refuse(d.board, m, dragged);
  }
  const text = `${say(d.pos, m)}.`;
  linePlay(d, m, dragged, true);
  if (d.k >= d.moves.length) return lineEnd(d, dragged ? null : m);
  drawLine(d, text, dragged ? null : m);
  lineNext(d, text);
}
function lineEnd(d, anim) {
  d.done = true;
  if (!d.miss && C.color(d.last.piece) === d.o.side) queueMicrotask(() => Marks.play(d.board, d.last, 'best', { delay: Feel.lag(!anim) }));
  const was = S.lines[d.key] || 0, clean = !d.guided && !d.miss;
  S.lines[d.key] = Math.min(3, was + clean);
  if (clean && was < 3) xp(10);
  save();
  Sound.play('right');
  drawLine(d, d.guided ? T('Линия пройдена. Теперь повторите её по памяти.') : d.miss ? T('Ошибок: {n}. Повторите ещё раз, чтобы закрепить.', { n: d.miss }) : S.lines[d.key] >= 3 ? T('Без ошибок. Линия выучена!') : T('Без ошибок! Осталось повторов: {n}.', { n: 3 - S.lines[d.key] }), anim);
}
DO.lineHint = () => {
  const d = D;
  if (d.done || d.pos.t !== d.o.side) return;
  if (!d.guided) d.miss++;
  drawLine(d, `${say(d.pos, nextMove(d))}.`, null, true);
};

// ── Виджет: задачи дня на месяц вперёд, чтобы он менялся и без запуска приложения ──
function feedWidget() {
  if (!window.Phone || !PUZ.list.length) return;
  const days = {};
  for (let n = 0; n < 30; n++) {
    const day = Q.shift(Q.day(), n), i = dailyIndex(day), z = puzzleStart(i);
    days[day] = { b: z.pos.b.map(x => x || '.').join(''), t: z.pos.t, r: PUZ.list[i][2] };
  }
  Phone.widget(JSON.stringify({ days, solved: S.daily }));
}
