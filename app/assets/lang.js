// Выбор языка: экран первого входа и переключатель в «Настройках»
const Lang = (() => {
  const stripes = [0, 2, 4, 6, 8, 10, 12].map(i => `<path fill="#b22234" d="M0 ${(i * 21 / 13).toFixed(2)}h30v1.62H0z"/>`).join('');
  const stars = [5, 4, 5, 4, 5].map((n, r) => Array.from({ length: n }, (_, c) => `<circle cx="${((n < 5 ? 2.9 : 1.6) + c * 2.6).toFixed(1)}" cy="${(1.5 + r * 2.08).toFixed(2)}" r=".6" fill="#fff"/>`).join('')).join('');
  const flag = body => `<svg class="flag" viewBox="0 0 30 21" aria-hidden="true"><path fill="#fff" d="M0 0h30v21H0z"/>${body}</svg>`;
  // Экран виден до выбора языка, поэтому обе его половины лежат здесь, а не в словаре
  const LIST = {
    ru: { flag: flag('<path fill="#0039a6" d="M0 7h30v7H0z"/><path fill="#d52b1e" d="M0 14h30v7H0z"/>'), piece: 'N', name: 'Русский', hi: 'Привет!', title: 'Выберите язык', own: 'Язык Вашего телефона', later: 'Потом язык можно сменить в «Настройках»', ok: 'Продолжить' },
    en: { flag: flag(`${stripes}<path fill="#3c3b6e" d="M0 0h13.5v11.3H0z"/>${stars}`), piece: 'n', name: 'English', hi: 'Hello!', title: 'Choose your language', own: 'Your phone’s language', later: 'You can change it later in Settings', ok: 'Continue' },
  };
  const each = f => Object.entries(LIST).map(([k, t]) => f(k, t)).join('');
  let box = null, pick = I18N.lang;

  function draw() {
    const t = LIST[pick], other = pick === 'ru' ? 'en' : 'ru';
    box.lang = pick;
    box.setAttribute('aria-label', t.title);
    box.innerHTML = `<div class="duo" aria-hidden="true">${each((k, x) => `<div class="${k === pick ? 'on' : ''}"><b>${x.hi}</b>${Pieces.svg(x.piece)}</div>`)}</div>
      <h1>${t.title}</h1><p class="sub" lang="${other}">${LIST[other].title}</p>
      <div class="two" role="radiogroup" aria-label="${t.title}">${each((k, x) => `<button role="radio" aria-checked="${k === pick}" lang="${k}" data-do="tongue:${k}">${x.flag}<span>${x.name}${I18N.speaks(k) ? `<small>${x.own}</small>` : ''}</span><i>${k === pick ? ic('check') : ''}</i></button>`)}</div>
      <p class="later">${t.later}</p><button class="btn wide" data-do="tongueOk">${t.ok}</button>`;
  }
  const others = off => { view.inert = tabs.inert = off; };
  // Первый вход. Экран открывают под заставкой, она уходит прямо на него
  function first() {
    if (S.set.lang || box) return;
    box = document.createElement('div');
    box.id = 'lang';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    draw();
    document.body.append(box);
    others(true);
  }
  // Возвращает true, если страница перезагружается
  function use(lang, back) {
    S.set.lang = lang;
    save();
    flushSpare();
    if (lang === I18N.lang) return false;
    if (back) I18N.leave(back);
    location.reload();
    return true;
  }
  DO.tongue = k => { pick = k; draw(); box.querySelector('[aria-checked=true]').focus(); };
  DO.tongueOk = () => {
    if (use(pick)) return;
    others(false);
    melt(box);
    box.remove();
    box = null;
  };
  // «Настройки» открывают вкладкой или из партии, вернуться надо туда же
  DO.lang = k => { if (k !== I18N.lang) use(k, parent || 'settings'); };
  // Название раздела на обоих языках: его должен найти и тот, кто не читает на выбранном
  const row = () => `<div class="opt tongue"><h3>${I18N.en ? 'Language · Язык' : 'Язык · Language'}</h3><div class="seg" role="radiogroup" aria-label="Язык · Language">${each((k, x) => `<button role="radio" aria-checked="${k === I18N.lang}" lang="${k}" data-do="lang:${k}">${x.flag}${x.name}</button>`)}</div></div>`;
  return { first, row, open: () => !!box };
})();
