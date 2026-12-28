// Темы: одна палитра на весь экран, доску и фигуры. Файл грузится до стилей, чтобы экран сразу был нужного цвета
const Themes = (() => {
  // название, фон, светлая клетка, чёрные, белые, акцент, взятие, светлая ли, свои цвета вместо рассчитанных
  // dk тёмная клетка, up плашки, line линии, go главная кнопка, on надпись на ней, mark выделение, rw и rb обводка белых и чёрных фигур на доске, tw и tk белые и чёрные фигуры вне доски, app плитка иконки приложения
  // Номер темы хранится в настройках и совпадает с номером иконки, поэтому у оставшихся он прежний
  const LIST = Object.assign([], {
    1: ['Уголь', '#101214', '#b9bec3', '#15181b', '#ffffff', '#3f78cc', '#b8322f', 0, { dk: '#69737d', up: '#212529', line: '#3a4046', mark: '#9dc0f5', soft: '#b6bac0', rw: '#2a3036', rb: '#d5dade', tk: '#8b96a1' }],
    11: ['Полночь', '#060a10', '#0e1a29', '#3f9fdb', '#f0f3f7', '#315e72', '#a84444'],
    16: ['Киото', '#8796a3', '#ece5d5', '#232427', '#fffdf8', '#d39a3f', '#c23b2a', 1, { dk: '#52555c', up: '#9ba8b4', rw: '#3c3d3f', rb: '#d5cfc0', tw: '#1d344b', mark: '#10233a', soft: '#0a0f16', go: '#2b3f57', on: '#f0ebdf', ok: '#05260f', bad: '#450603', app: '#ece5d5' }],
    17: ['Обсидиан', '#0d2620', '#346253', '#dfb07a', '#f7f6f1', '#a07a3c', '#a84444', 0, { dk: '#1b3f34', up: '#193a31', line: '#2f5a4c', ink: '#eef4ef', soft: '#c3d6cc', mark: '#ecc998', go: '#86bea2', on: '#0d2620' }],
    18: ['Шалфей', '#94a497', '#ebe8dc', '#2a3134', '#fffefa', '#cfa040', '#b8452f', 1, { dk: '#6d8477', up: '#aebbb0', rw: '#3f5147', rb: '#dfe6dd', tw: '#24443a', mark: '#143024', soft: '#161b1c', ok: '#07301a', bad: '#4f0804', go: '#2f4f43', on: '#ebe8dc', app: '#cfd8cc' }],
    19: ['Вереск', '#211d2b', '#eae4e4', '#2d2730', '#fdfafc', '#c56a9c', '#b8322f', 0, { dk: '#857b94', up: '#322c40', line: '#4b4460', ink: '#f1ebf3', go: '#a84c82', on: '#ffffff', mark: '#e8c4e2', soft: '#cdc4d5', rw: '#3b3347', rb: '#dcd3e2', tk: '#a495bb' }],
    20: ['Карта', '#7ba3ad', '#e9f0f1', '#14282e', '#fdfefb', '#d0a344', '#b8452f', 1, { dk: '#4f8494', up: '#9bbac1', rw: '#24485a', rb: '#d8e7eb', tw: '#12404f', mark: '#031f29', soft: '#0c181c', ok: '#07301a', bad: '#4f0804', go: '#124556', on: '#eef4ef' }],
    21: ['Графит', '#acafb2', '#f5f6f6', '#202327', '#ffffff', '#d9b24c', '#b8402f', 1, { dk: '#8c929a', up: '#c1c4c6', rw: '#3b4047', rb: '#ebedee', tw: '#2a2e34', mark: '#23272c', soft: '#191b1e', ok: '#07301a', bad: '#4f0804', go: '#26292e', on: '#f5f6f6', app: '#d3d6d9' }],
    22: ['Предгорье', '#aca9c9', '#edecf6', '#251f40', '#fefeff', '#cfa04a', '#b8402f', 1, { dk: '#837dad', up: '#c5c3dc', rw: '#443a70', rb: '#e4e2f2', tw: '#372c64', mark: '#1a1238', soft: '#181626', ok: '#07301a', bad: '#4f0804', go: '#3d326b', on: '#f1eff8' }],
  });
  // «Уголь» стоит у новых игроков и вместо неизвестного номера
  const BASE = 1;
  // Убранные темы и самые близкие к ним из оставшихся
  const GONE = { 0: BASE, 2: BASE, 3: 16, 4: 16, 5: 18, 6: 18, 7: 18, 8: 18, 9: BASE, 10: 11, 12: 11, 13: BASE, 14: BASE, 15: BASE };
  const near = i => (LIST[i] ? i : GONE[i] || BASE);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, p) => '#' + rgb(a).map((v, i) => Math.round(v * p + rgb(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
  // Буквы и цифры доски: белые или чёрные, смотря что виднее на клетке, и мягче, если контраста 4,5 хватает и так
  const lum = c => rgb(c).reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * (v / 255 <= 0.03928 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
  const gap = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const label = c => { const far = gap('#ffffff', c) > gap('#000000', c) ? '#ffffff' : '#000000'; return [0.3, 0.15, 0].map(p => mix(c, far, p)).find((x, i) => i === 2 || gap(x, c) >= 4.5); };
  // Подписи на светлой и тёмной клетке, на них же после хода и на выбранной
  // Подложка кнопки на поле: в сторону от надписи, чтобы та на ней не бледнела
  const pad = c => (gap('#ffffff', c) > gap('#000000', c) ? '#000000' : '#ffffff');
  const labels = c => ({ nl: label(c.sq), nd: label(c.dk), pl: pad(c.sq), pd: pad(c.dk), ml: label(mix(c.sel, c.sq, 0.58)), md: label(mix(c.sel, c.dk, 0.58)), ns: label(c.sel) });
  // Линии на белых и чёрных фигурах: цвет обводки, а где тема её не рисует, цвет фона. eye — глаза чёрных у «Голема»: золотые, а на светлых фигурах тёмные
  // pw, pr, pm — белая фигура рядом с доской: на светлых темах с обводкой, как на доске, иначе её не отличить от чёрной
  const light = i => (LIST[i] || LIST[BASE])[7];
  const colors = i => { const c = paint(i), on = rim => (rim === 'transparent' ? c.bg : rim); return { ...c, ...labels(c), lw: on(c.rw), lb: on(c.rb), eye: lum(c.bp) < 0.1 ? '#eab65a' : on(c.rb), ...(light(i) ? { pw: c.wp, pr: 'inline', pm: on(c.rw) } : { pw: c.tw, pr: 'none', pm: c.bg }) }; };
  // Значки оценок на светлых темах: тёмный кружок с цветным знаком, как на доске. Цветной кружок там сливался с фоном
  const PLATE = { cb: '18%', cf: '75%', cp: '18%', cx: '#ffffff', cg: '#0d1113' };
  function paint(i) {
    const [, bg, sq, bp, wp, sel, hit, light, own = {}] = LIST[i] || LIST[BASE], ink = own.ink || (light ? '#14161a' : '#efefef');
    // Клетки стоят вплотную, поэтому светлую делаем светлее, а на светлых темах тёмную темнее
    return { bg, sq: own.dk || light ? sq : mix(sq, ink, 0.84), up: mix(sq, bg, 0.5), go: ink, on: bg, rw: light ? mix(wp, ink, 0.5) : 'transparent', rb: 'transparent', tw: wp, tk: bp, dk: light ? mix(mix(sq, bg, 0.12), ink, 0.86) : mix(sq, bg, 0.33), bp, wp, sel, hit, ink, glow: light ? mix(bg, '#ffffff', 0.86) : mix(bg, ink, 0.95), soft: mix(ink, bg, light ? 0.88 : 0.64), line: mix(ink, bg, light ? 0.13 : 0.17), mark: mix(sel, ink, light ? 0.3 : 0.55), ok: light ? '#0b4021' : '#7ccf9c', bad: light ? '#6b110c' : '#f59a93', ...own, ...(light && PLATE) };
  }
  // --scene рисунок фона, --card карточки поверх него. В тестах без scenes.js их нет
  const scene = i => { const [name] = LIST[i] || LIST[BASE]; return typeof Scenes === 'undefined' ? '' : `;--scene:${Scenes.css(name)};--card:${Scenes.card(name, colors(i).up)}`; };
  const vars = c => Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';');
  const css = i => vars(colors(i)) + scene(i) + `;color-scheme:${(LIST[i] || LIST[BASE])[7] ? 'light' : 'dark'}`;
  // Плитка в списке тем, без рисунка фона. У «Угля» она цвета тёмной клетки: почти чёрная сливалась с «Полночью», а сама тема прежняя
  const skin = i => { const c = colors(i); return vars(i === BASE ? { ...c, bg: c.dk, ink: '#ffffff' } : c); };
  const apply = i => { document.documentElement.style.cssText = css(i); };
  // Иконка приложения под тему: плитка и конь. Обычно фон и цвет чёрных фигур, а у этих тем так вышло бы похоже или темно
  const ICONS = { 1: ['sel', 'wp'], 16: ['app', 'bp'], 18: ['app', 'bp'], 19: ['go', 'wp'], 20: ['dk', 'wp'], 21: ['app', 'bp'], 22: ['dk', 'wp'] };
  const icon = i => (ICONS[i] || ['bg', 'bp']).map(k => colors(i)[k]);
  // Вход в приложение с нужной иконкой. У основной темы это первый, включённый с установки: иначе ярлык сменился бы при первом же выходе
  const door = i => (i === BASE || !LIST[i] ? 0 : i);
  return { LIST, BASE, near, colors, css, skin, apply, icon, door };
})();
if (typeof module !== 'undefined') module.exports = Themes;
else {
  let n = Themes.BASE;
  try { const s = JSON.parse(localStorage.getItem('chess.v1')).set; if (s.look === 3) n = Themes.near(s.theme); } catch { /* первый запуск */ }
  Themes.apply(n);
}
