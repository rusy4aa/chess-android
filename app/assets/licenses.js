// ── Лицензии ─────────────────────────────────────────────
// Всё чужое, что лежит в приложении. Добавили файл со стороны — допишите его сюда
const LICENSES = [
  [T('Движок'), [
    ['Stockfish.js 19', '© 2026 Chess.com, LLC', 'GPL v3', 'github.com/nmrugg/stockfish.js', T('Сделан на основе Stockfish. © T. Romstad, M. Costalba, J. Kiiski, G. Linscott и другие авторы: github.com/official-stockfish/Stockfish. Нейросеть: Chris Bao (sscg13).'), 'gpl'],
  ]],
  [T('Задачи и дебюты'), [
    [T('База задач Lichess'), '', 'CC0 1.0', 'database.lichess.org'],
    [T('Названия дебютов'), 'Lichess', 'CC0 1.0', 'github.com/lichess-org/chess-openings'],
  ]],
  [T('Шрифты'), [
    ['Manrope', '© 2018 The Manrope Project Authors', 'SIL OFL 1.1', 'github.com/googlefonts/manrope', '', 'manrope'],
  ]],
  [T('Звуки'), [
    [T('Ход и превращение'), 'Sheyvan', 'CC0 1.0', 'freesound.org/s/475272'],
    [T('Взятие и шах'), 'worthahep88', 'CC0 1.0', 'freesound.org/s/319213'],
    [T('Оценки ходов: маримба'), 'sgossner', 'CC0 1.0', 'freesound.org/s/373586'],
    [T('Оценки ходов: калимба'), 'dvdfu', 'CC0 1.0', 'freesound.org/s/536550'],
    [T('Оценки ходов: шкатулка'), 'moodyfingers', 'CC0 1.0', 'freesound.org/s/732943'],
    [T('Оценки ходов: стекло'), 'Bricklover', 'CC0 1.0', 'freesound.org/s/560768'],
  ]],
];
const LICENSE_TEXT = { gpl: ['GNU GPL v3', 'licenses/GPL-3.0.txt'], manrope: ['SIL OFL 1.1', 'fonts/OFL-Manrope.txt'] };
let settingsFrom = null; // откуда открыли настройки: из партии «Назад» должно вернуть в неё
DO.licenses = () => { settingsFrom = parent; go('licenses'); };
SCREENS.licenses = () => {
  view.innerHTML = `${topbar(T('Лицензии'))}<p class="note">${T('Чужие материалы, которые использованы в приложении, и условия, на которых их разрешили авторы.')}</p>${LICENSES.map(([part, list]) => `<section><h2>${part}</h2>${list.map(([name, by, kind, link, more, text]) => `<div class="card lic"><h3>${name}<em>${kind}</em></h3>${by && `<p>${by}</p>`}<p>${link}</p>${more ? `<p>${more}</p>` : ''}${text ? `<button class="btn ghost wide" data-do="license:${text}">${T('Текст лицензии')}</button>` : ''}</div>`).join('')}</section>`).join('')}`;
};
DO.license = k => go('license', k);
SCREENS.license = async k => {
  const [name, file] = LICENSE_TEXT[k];
  view.innerHTML = `${topbar(name)}<pre class="lictext" lang="en"></pre>`;
  const box = view.querySelector('.lictext');
  try { box.textContent = await fetch(file).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }); } catch (e) { console.error(e); box.textContent = T('Не удалось открыть текст лицензии.'); }
};
