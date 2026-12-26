// Темы: одна палитра на весь экран, доску и фигуры. Файл грузится до стилей, чтобы экран сразу был нужного цвета
const Themes = (() => {
  // название, фон, светлая клетка, чёрные, белые, акцент, взятие, светлая ли, свои цвета вместо рассчитанных
  // dk тёмная клетка, up плашки, line линии, go главная кнопка, mark выделение, rw и rb обводка белых и чёрных фигур на доске, tw и tk белые и чёрные фигуры вне доски, app плитка иконки приложения
  // Номер темы хранится в настройках и совпадает с номером иконки, поэтому у оставшихся он прежний
  const LIST = Object.assign([], {
    0: ['Палисандр', '#21161a', '#dcc3a8', '#2b171b', '#fffaf3', '#4da18c', '#b8322f', 0, { dk: '#96605a', up: '#33232a', line: '#503a42', ink: '#f6ebe4', go: '#a5d6bf', mark: '#a5d6bf', rw: '#43252a', rb: '#ecd3bf', tk: '#c9978c' }],
    1: ['Уголь', '#101214', '#b9bec3', '#15181b', '#ffffff', '#3f78cc', '#b8322f', 0, { dk: '#69737d', up: '#212529', line: '#3a4046', mark: '#9dc0f5', soft: '#b6bac0', rw: '#2a3036', rb: '#d5dade', tk: '#8b96a1' }],
    4: ['Небо', '#93a9ba', '#eaf5ff', '#0a2258', '#ffffff', '#2272c3', '#d23f5b', 1, { dk: '#82add3', up: '#b2c3d0', rw: '#17396e', rb: '#d9eafa', tw: '#184878', app: '#c7e3f8' }],
    5: ['Песок', '#b3a085', '#f8ead0', '#33291f', '#fffaf0', '#ee9455', '#c4472f', 1, { dk: '#cd9f70', up: '#cbbca4', rw: '#5a3a1e', rb: '#f3dfbf', tw: '#6e360f', mark: '#4d2a12', app: '#eed4ac' }],
    8: ['Сад', '#7e9884', '#d3e4d2', '#0a140a', '#ffffff', '#ca9e3f', '#b8452f', 1, { dk: '#6f9a75', up: '#9fb5a3', rw: '#2f4a35', rb: '#dcebdd', tw: '#12311c', mark: '#362805', ok: '#07301a', bad: '#4f0804', app: '#98baa0' }],
    11: ['Полночь', '#060a10', '#0e1a29', '#3f9fdb', '#f0f3f7', '#315e72', '#a84444'],
  });
  // Убранные темы и самые близкие к ним из оставшихся
  const GONE = { 2: 0, 3: 4, 6: 5, 7: 5, 9: 1, 10: 11, 12: 11, 13: 0, 14: 1, 15: 0 };
  const near = i => (LIST[i] ? i : GONE[i] || 0);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, p) => '#' + rgb(a).map((v, i) => Math.round(v * p + rgb(b)[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
  // Буквы и цифры доски: белые или чёрные, смотря что виднее на клетке, и мягче, если контраста 4,5 хватает и так
  const lum = c => rgb(c).reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * (v / 255 <= 0.03928 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
  const gap = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const label = c => { const far = gap('#ffffff', c) > gap('#000000', c) ? '#ffffff' : '#000000'; return [0.3, 0.15, 0].map(p => mix(c, far, p)).find((x, i) => i === 2 || gap(x, c) >= 4.5); };
  // Подписи на светлой и тёмной клетке, на них же после хода и на выбранной
  const labels = c => ({ nl: label(c.sq), nd: label(c.dk), ml: label(mix(c.sel, c.sq, 0.58)), md: label(mix(c.sel, c.dk, 0.58)), ns: label(c.sel) });
  // Линии на белых и чёрных фигурах: цвет обводки, а где тема её не рисует, цвет фона
  const colors = i => { const c = paint(i), on = rim => (rim === 'transparent' ? c.bg : rim); return { ...c, ...labels(c), lw: on(c.rw), lb: on(c.rb) }; };
  // Значки оценок на светлых темах: тёмный кружок с цветным знаком, как на доске. Цветной кружок там сливался с фоном
  const PLATE = { cb: '18%', cf: '75%', cp: '18%', cx: '#ffffff', cg: '#0d1113' };
  function paint(i) {
    const [, bg, sq, bp, wp, sel, hit, light, own = {}] = LIST[i] || LIST[0], ink = own.ink || (light ? '#14161a' : '#efefef');
    // Клетки стоят вплотную, поэтому светлую делаем светлее, а на светлых темах тёмную темнее
    return { bg, sq: own.dk || light ? sq : mix(sq, ink, 0.84), up: mix(sq, bg, 0.5), go: ink, rw: light ? mix(wp, ink, 0.5) : 'transparent', rb: 'transparent', tw: wp, tk: bp, dk: light ? mix(mix(sq, bg, 0.12), ink, 0.86) : mix(sq, bg, 0.33), bp, wp, sel, hit, ink, glow: light ? mix(bg, '#ffffff', 0.86) : mix(bg, ink, 0.95), soft: mix(ink, bg, light ? 0.88 : 0.64), line: mix(ink, bg, light ? 0.13 : 0.17), mark: mix(sel, ink, light ? 0.3 : 0.55), ok: light ? '#0b4021' : '#7ccf9c', bad: light ? '#6b110c' : '#f59a93', ...own, ...(light && PLATE) };
  }
  // --scene рисунок фона, --card карточки поверх него. В тестах без scenes.js их нет
  const scene = i => { const [name] = LIST[i] || LIST[0]; return typeof Scenes === 'undefined' ? '' : `;--scene:${Scenes.css(name)};--card:${Scenes.card(name, colors(i).up)}`; };
  const css = i => Object.entries(colors(i)).map(([k, v]) => `--${k}:${v}`).join(';') + scene(i) + `;color-scheme:${(LIST[i] || LIST[0])[7] ? 'light' : 'dark'}`;
  const apply = i => { document.documentElement.style.cssText = css(i); };
  // Иконка приложения под тему: плитка и конь. Обычно фон и цвет чёрных фигур, а у этих тем так вышло бы похоже или темно
  const ICONS = { 0: ['bg', 'wp'], 1: ['sel', 'wp'], 4: ['app', 'bp'], 5: ['app', 'bp'], 8: ['app', 'bp'] };
  const icon = i => (ICONS[i] || ['bg', 'bp']).map(k => colors(i)[k]);
  return { LIST, near, colors, css, apply, icon };
})();
if (typeof module !== 'undefined') module.exports = Themes;
else {
  let n = 0;
  try { const s = JSON.parse(localStorage.getItem('chess.v1')).set; if (s.look === 3) n = Themes.near(s.theme); } catch { /* первый запуск */ }
  Themes.apply(n);
}
