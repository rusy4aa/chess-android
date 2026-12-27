// ── Запуск ───────────────────────────────────────────────
document.title = T('Шахматы');
applySettings();
Sound.load();
Intro.go(() => started);
const json = f => fetch(f + '.json').then(r => r.json());
// Английские уроки и дебюты лежат отдельно: тексты те же, позиции и ходы общие. Нет файла, останется русский
const english = f => (I18N.en ? json(f + '-en').catch(() => null) : null);
Promise.all([json('puzzles'), json('openings'), json('lessons'), english('openings'), english('lessons')]).then(async ([p, o, l, names, words]) => {
  PUZ = p; BOOK = names ? { ...o, names } : o;
  LESSONS = words ? l.map(x => { const { steps = [], ...rest } = words[x.id] || {}; return { ...x, ...rest, steps: x.steps.map((s, i) => ({ ...s, ...steps[i] })) }; }) : l;
  await upgrade();
  // После сбоя возвращаем записи на место. Партиям прошлых версий делаем первую копию
  if (rescued || newer || S.games.length && window.Phone?.hasCopy && !Phone.hasCopy(GAMES)) saveGames();
  feedWidget();
  const at = window.Phone ? Phone.startAt() : '', back = I18N.back();
  if (back) { setTab = 'more'; go('settings', undefined, back === 'settings' ? undefined : back); } else go('play');
  // Из виджета и напоминания игрок идёт к задаче или партии, язык спросим при обычном запуске
  if (!at) Lang.first();
  started = true;
  Update.daily();
  if (at === 'daily') DO.daily();
  else if (at === 'game' && S.current) DO.resume();
  Update.offer(); // после переходов: из виджета и напоминания окно не нужно
  if (rescued) Intro.stop();
  if (rescued) toast(T('<b>Прогресс восстановлен</b>Запись повредилась, данные взяты из второй копии'), 'repeat');
  Engine.start().catch(e => { console.error(e); toast(T('<b>Движок не запустился</b>Обновите Android System WebView'), 'error'); });
}).catch(e => { console.error(e); Intro.stop(); view.innerHTML = `<p class="note">${T('Не удалось открыть данные приложения. Закройте его и откройте снова. Не удаляйте приложение: вместе с ним пропадёт прогресс.')}</p>`; });
