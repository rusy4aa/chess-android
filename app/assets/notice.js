// Уведомления: сообщения сверху и окна с вопросом. Фигуры берутся из набора, выбранного в настройках, рисунок позади свой у каждой темы
const Notice = (() => {
  const W = 'var(--w)', B = 'var(--b)', INK = 'var(--ink)';
  // Как стоят и лежат фигуры каждого набора: просвет под основанием, размер, на сколько поднять и повернуть лежащую, чтобы она легла на пол
  const REST = [[0.012, 1, 0.304, 93], [0.0625, 1.1, 0.355, 85], [0.081, 1.1, 0.268, 93.5], [0.081, 1.1, 0.269, 90.5]];
  const line = (d, c, w, cls = '') => `<path class="${cls}" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Фигура основанием в точке x, y. Движение (move) идёт в своей вложенной группе, поэтому место и размер от него не зависят
  const piece = (p, x, y, h, fill, { turn = 0, lie = false, fade = 1, move = '' } = {}) => {
    const k = Pieces.SETS[S.set.pieces] ? S.set.pieces : 0, [, field, shape, mark] = Pieces.SETS[k], [fx, fy, fw] = field.split(' ').map(Number);
    const [gap, zoom, lift, flat] = REST[k], size = h * 1.031 * zoom;
    return `<g transform="translate(${x} ${y})" opacity="${fade}"><g class="${move}"><g class="pc set-${k}" style="--f:${fill}" transform="translate(0 ${lie ? -lift * size : 0}) rotate(${lie ? flat : turn}) scale(${size / fw}) translate(${-fx - fw / 2} ${-fy - fw * (1 - gap)})"><g class="body">${shape[p]}</g><g class="mark">${mark[p] || ''}</g></g></g></g>`;
  };
  const shade = (p, x, y, h, fill = '#14181c') => `<path transform="translate(${x} ${y}) scale(${h / 159}) translate(-50 -136)" d="${Pieces.PATH[p]}" fill="${fill}"/>`;

  // Рисунок темы, поле 160 на 72: тот же сюжет, что на фоне экранов. Номера как в Themes.LIST
  const art = () => ({
    // Уголь: луна за королём. В окнах перед луной стоят фигуры сценки, поэтому своего короля там нет
    1: `<circle cx="112" cy="32" r="46" fill="#3a4f68" opacity=".35"/><circle cx="112" cy="32" r="36" fill="#3a4f68" opacity=".5"/><circle cx="112" cy="32" r="26" fill="#5b7899"/><g class="tall">${shade('k', 112, 82, 74)}</g>${shade('r', 62, 82, 44)}${shade('b', 154, 82, 52)}`,
    // Полночь: месяц и созвездие
    11: '<path d="M126 8A20 20 0 1 0 144 36A17 17 0 0 1 126 8Z" fill="#8fc3e6" opacity=".85"/><path d="M84 8Q84 14 90 14Q84 14 84 20Q84 14 78 14Q84 14 84 8Z" fill="#b4d6f7"/><path d="M152 10Q152 14 156 14Q152 14 152 18Q152 14 148 14Q152 14 152 10Z" fill="#b4d6f7"/><path d="M62 26.5Q62 30 65.5 30Q62 30 62 33.5Q62 30 58.5 30Q62 30 62 26.5Z" fill="#b4d6f7"/><path d="M96 34Q96 38 100 38Q96 38 96 42Q96 38 92 38Q96 38 96 34Z" fill="#b4d6f7"/><path d="M40 13Q40 16 43 16Q40 16 40 19Q40 16 37 16Q40 16 40 13Z" fill="#b4d6f7"/><path d="M62 30L84 14L96 38" fill="none" stroke="#b4d6f7" stroke-width="1" stroke-linecap="round" opacity=".5"/><path d="M20 72C50 52 74 54 98 62S140 54 160 50V72Z" fill="#1d4468"/>',
    // Киото: ворота перед горой
    16: '<circle cx="112" cy="26" r="19" fill="#ece5d5" opacity=".75"/><path d="M20 72C50 60 66 34 84 20Q90 16 96 20C112 34 130 54 160 60V72Z" fill="#5d7389"/><path d="M20 72C60 60 100 62 160 54V72Z" fill="#3f566e"/><path d="M96 24Q121 29 146 24L144 30Q121 34 98 30ZM102 37H140V41H102ZM119.5 30H122.5V38H119.5Z" fill="#b4392a"/><path d="M106 32H110.5L109 68H104ZM136 32H131.5L133 68H138Z" fill="#b4392a"/>',
    // Обсидиан: конь и бронзовая луна. В окнах конь отходит к правому краю, чтобы не стоять за фигурами сценки
    17: `<circle cx="112" cy="32" r="46" fill="#5a452f" opacity=".3"/><circle cx="112" cy="32" r="36" fill="#6b5236" opacity=".5"/><circle cx="112" cy="32" r="26" fill="#a98458"/><g class="tall">${shade('n', 110, 82, 74, '#123b30')}</g>`,
    // Шалфей: холмы в тумане и ветка
    18: '<circle cx="104" cy="24" r="15" fill="#e6e8d9" opacity=".8"/><path d="M20 72C46 46 72 44 96 50S140 40 160 34V72Z" fill="#7d9a8b"/><path d="M20 72C60 60 104 56 160 60V72Z" fill="#5f8073"/><g fill="#3f5f53"><path d="M134 72C136 52 136 34 131 8" fill="none" stroke="#3f5f53" stroke-width="2.2" stroke-linecap="round"/><path d="M135 58C124 60 112 54 106 43C118 41 130 46 135 58Z"/><path d="M135 58C138 46 148 39 160 39C158 51 147 59 135 58Z"/><path d="M135 38C126 39 117 34 112 25C122 23 131 28 135 38Z"/><path d="M135 38C137 28 145 22 155 22C153 32 145 39 135 38Z"/><path d="M133 20C127 21 121 17 118 11C125 10 131 13 133 20Z"/><path d="M133 20C134 13 139 9 146 9C145 16 140 21 133 20Z"/></g>',
    // Вереск: замок перед луной
    19: '<circle cx="112" cy="30" r="42" fill="#8c789b" opacity=".22"/><circle cx="112" cy="30" r="32" fill="#8c789b" opacity=".35"/><circle cx="112" cy="30" r="24" fill="#a48fb3"/><path d="M103 72V26H100V14H104V18H108V14H116V18H120V14H124V26H121V72ZM84 72V44H82V35H85.5V38H89V35H93V38H96.5V35H100V44H98V72ZM126 72V40H124V31H127.5V34H131V31H135V34H138.5V31H142V40H140V72Z" fill="#3a3049"/><path d="M96 52H128V72H96Z" fill="#3a3049"/><path d="M110 38V33a2 2 0 0 1 4 0V38ZM89.5 54V50a1.5 1.5 0 0 1 3 0V54ZM131.5 50V46a1.5 1.5 0 0 1 3 0V50Z" fill="#e8bfa6"/><path d="M20 72C60 62 110 58 160 60V72Z" fill="#54456a"/>',
    // Карта: линии высот, гора и роза ветров
    20: '<g fill="none" stroke="#2f5f6e" stroke-width="1.4" opacity=".55"><path d="M60 72C56 52 72 38 92 42S128 60 124 72M44 72C38 42 66 24 98 29S144 52 140 72M24 72C18 32 60 8 104 14S160 46 158 72"/></g><path d="M20 20C46 26 52 48 40 72" fill="none" stroke="#5d8fb0" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M76 68L93 42L110 68Z" fill="#eef4f6"/><path d="M93 42L110 68H98L92 57Z" fill="#2f5f6e"/><circle cx="130" cy="30" r="19" fill="#d5e4e8" stroke="#164555" stroke-width="2"/><path d="M130 6L135 25L154 30L135 35L130 54L125 35L106 30L125 25Z" fill="#eef4f6" stroke="#164555" stroke-width="1.2" stroke-linejoin="round"/><path d="M130 6L135 25L130 30ZM154 30L135 35L130 30ZM130 54L125 35L130 30ZM106 30L125 25L130 30Z" fill="#164555"/>',
    // Графит: чертёж ладьи и карандаш
    21: '<path d="M20 12H160M20 28H160M20 44H160M20 60H160M36 0V72M52 0V72M68 0V72M84 0V72M100 0V72M116 0V72M132 0V72M148 0V72" stroke="#6c7278" stroke-width=".8" opacity=".5"/><g class="tall" opacity=".8"><path d="M92 72V64L97 58L100 32H95V14H102V20H107V14H115V20H120V14H127V32H122L125 58L130 64V72Z" fill="#f1f2f3" stroke="#26292e" stroke-width="2" stroke-linejoin="round"/><path d="M111 26L122 15M111 34L125 20M111 42L121 32M111 50L122 39M111 58L123 46M111 66L124 53M116 69L128 62" stroke="#26292e" stroke-width="1.2"/><path d="M111 4V72" stroke="#26292e" stroke-width="1" stroke-dasharray="7 3 1.5 3"/></g><g transform="translate(-70 -6)"><path d="M160 6L144 46L139 44L155 4Z" fill="#c39a37"/><path d="M144 46L138.500 55L139 44Z" fill="#26292e"/></g>',
    // Предгорье: сторожевая башня у дороги
    22: '<circle cx="84" cy="24" r="24" fill="#f6f2f6" opacity=".35"/><circle cx="84" cy="24" r="15" fill="#faf6f4" opacity=".85"/><path d="M20 72C48 40 72 38 94 48S136 42 160 32V72Z" fill="#a19ac6"/><path d="M116 60L118 24H115V12H120V17H125V12H131V17H136V12H141V24H138L140 60Z" fill="#edebf6"/><path d="M130 24H141V12H136V17H131V24L132 60H140L138 24Z" fill="#b2abd2"/><path d="M125 33a3 3 0 0 1 6 0V40H125ZM124 60V53a4 4 0 0 1 8 0V60Z" fill="#443a70"/><path d="M20 72C62 58 110 54 160 58V72Z" fill="#6c639c"/><path d="M127 58C122 63 104 62 100 72H116C118 65 131 64 131 58Z" fill="#edebf6" opacity=".85"/>',
  })[S.set.theme] || '';
  const back = () => `<svg class="back t${S.set.theme}" viewBox="0 0 160 72" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${art()}</svg>`;

  const flag = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M0 0V-56', W, 5)}<path class="wave" d="M2-55C12-62 22-48 37-55V-31C22-24 12-38 2-31z" fill="${W}"/></g>`;
  const bin = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-19-34H19L15 0q0 3-4 3H-11q-4 0-4-3z" fill="${W}"/>${line('M-7-25L-5-7M7-25L5-7', B, 4)}<g class="lid"><path transform="translate(0 -40) rotate(-14)" d="M-23-4H-7V-9H7V-4H23V3H-23z" fill="${W}"/></g></g>`;

  // Сценки окон, поле 324 на 132, пол на высоте 120
  const SCENES = {
    resign: () => piece('k', 258, 120, 78, B) + flag(56, 120, 1.2) + piece('k', 128, 120, 82, W, { lie: true, move: 'falls' }),
    draw: () => piece('k', 94, 120, 86, W, { move: 'from-l' }) + piece('k', 230, 120, 86, B, { move: 'from-r' }) + line('M150 66H174M150 82H174', INK, 7, 'pops'),
    new: () => piece('p', 92, 120, 58, W, { fade: 0.3 }) + '<g class="late">' + line('M96 52C118 14 172 14 194 44', INK, 5, 'dots') + line('M196 28V47L178 44', INK, 5) + '</g>' + piece('p', 200, 120, 58, W, { move: 'jumps' }) + piece('n', 262, 120, 60, B, { fade: 0.5 }),
    wipe: () => bin(162, 117, 1.35) + piece('p', 208, 46, 36, B, { turn: 38, move: 'drops' }) + piece('n', 112, 50, 40, B, { turn: -34, move: 'drops d1' }) + piece('r', 164, 36, 32, B, { turn: 12, move: 'drops d2' }),
    restore: () => piece('p', 58, 120, 50, W, { fade: 0.2, move: 'grows' }) + piece('n', 108, 120, 60, W, { fade: 0.45, move: 'grows d1' }) + piece('r', 164, 120, 60, W, { fade: 0.72, move: 'grows d2' }) + piece('k', 238, 120, 80, W, { move: 'grows d3' }) + '<g class="late">' + line('M58 48C92 14 152 12 188 30', INK, 5) + line('M176 14L190 31L169 38', INK, 5) + '</g>',
  };
  const STAR = 'M48 22L52.7 32L63.5 33.2L55.4 40.5L57.7 51.2L48 45.7L38.3 51.2L40.6 40.5L32.5 33.2L43.3 32z';
  // Картинки сообщений, поле 96 на 96
  const ICONS = {
    medal: () => `<path d="M33 48L26 82L40 74L46 84L52 56zM63 48L70 82L56 74L50 84L44 56z" fill="${B}"/><circle cx="48" cy="38" r="24" fill="${W}"/><path d="${STAR}" fill="${B}"/>`,
    level: p => piece(p, 37, 78, 54, W) + line('M62 48L72 38L82 48M62 64L72 54L82 64', W, 6, 'climbs'),
    week: () => piece('p', 26, 78, 38, B) + piece('q', 63, 78, 58, W),
    quest: () => `<rect x="26" y="20" width="44" height="58" rx="7" fill="${W}"/><rect x="37" y="14" width="22" height="12" rx="5" fill="${B}"/>` + line('M36 50L45 60L61 38', B, 6.5, 'ticks'),
    lesson: () => `<path d="M46 28C38 21 26 20 14 22V70C26 68 38 69 46 76zM50 28C58 21 70 20 82 22V70C70 68 58 69 50 76z" fill="${W}"/>` + line('M58 47L65 55L75 38', B, 6, 'ticks'),
    repeat: () => line('M24 63A29 29 0 1 0 22 36', W, 6) + `<path d="M12 26L20 46L36 34z" fill="${W}"/>` + piece('n', 49, 66, 35, W),
    file: () => `<path d="M24 16H56L74 34V80H24z" fill="${W}"/><path d="M56 16V34H74z" fill="${B}"/>` + line('M49 42V66M39 57L49 67L59 57', B, 6),
    error: () => `<path d="M43 20q5-8 10 0L83 70q4 9-6 9H19q-10 0-6-9z" fill="${W}"/>` + line('M48 38V54M48 66V66.5', B, 7.5),
  };
  // Цвет пятна за рисунком: красный для потерь и ошибок, спокойный для нейтрального, цвет темы для хорошего
  const TONE = { resign: 't-bad', wipe: 't-bad', error: 't-bad', draw: 't-mid', new: 't-mid', repeat: 't-mid', file: 't-mid' };
  const tone = kind => TONE[kind] || 't-good';

  return {
    bad: kind => tone(kind) === 't-bad',
    kinds: { scene: Object.keys(SCENES), toast: Object.keys(ICONS) },
    // Нет такого рисунка: окно откроется без него. Вопрос и сообщение важнее картинки
    scene: kind => (SCENES[kind] ? `<div class="scene ${tone(kind)}" aria-hidden="true">${back()}<svg class="act" viewBox="0 0 324 132">${SCENES[kind]()}</svg></div>` : ''),
    toast: (html, kind, piece) => `${ICONS[kind] ? `<span class="emblem ${tone(kind)}" aria-hidden="true"><svg viewBox="0 0 96 96">${ICONS[kind](piece)}</svg></span>` : ''}<span class="text">${html}</span>${back()}`,
  };
})();
