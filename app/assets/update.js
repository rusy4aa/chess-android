// ── Обновление ───────────────────────────────────────────
// Сеть спрашивает телефон: Phone.checkUpdate(), ответ приходит в onUpdate(state, info). Здесь окно на главной и раздел в настройках.
// info = { v: '1.3', ru: [строки], en: [строки] }. Это чужой текст из сети: на экран только через esc
const Update = (() => {
  const LATE = 30000; // столько ждём ответа
  let state = '', tries = 0, asked = false, timer = 0; // state: '' ещё не спрашивали, wait, same, off, new
  const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
  const newer = (a, b) => { const x = a.split('.'), y = b.split('.'); for (let i = 0; i < Math.max(x.length, y.length); i++) if (+(x[i] || 0) !== +(y[i] || 0)) return +(x[i] || 0) > +(y[i] || 0); return false; };
  const good = f => (f && typeof f.v === 'string' && /^\d+(\.\d+){0,3}$/.test(f.v) && newer(f.v, VERSION) ? f : null);
  // Найденная версия хранится и после перезапуска. Когда её поставят, она перестанет быть новее и пропадёт сама
  const found = () => good(S.upd.info);
  const lines = f => (Array.isArray(f[I18N.lang]) ? f[I18N.lang] : []).slice(0, 3).map(t => `<li>${ic('check')}<span>${esc(t)}</span></li>`).join('');
  function show() {
    const f = found(), [bg, tw] = Themes.icon(S.set.icon ? S.set.theme : 0);
    if (!f) return;
    ask(`<div class="emblem" aria-hidden="true"><span class="tile" style="background:${bg};--tw:${tw}">${Pieces.svg('N', 0)}</span><b>${f.v}</b></div><h2>${T('Вышла новая версия')}</h2><p>${T('У Вас {a}, можно поставить {b}', { a: VERSION, b: f.v })}</p>
      ${lines(f) && `<ul>${lines(f)}</ul>`}<div class="row"><button class="btn ghost" data-pick="">${T('Позже')}</button><button class="btn" data-pick="1">${T('Обновить')}</button></div>
      <small>${T('Откроется страница загрузки. Партии и рейтинг сохранятся.')}</small>`, v => v && DO.update(), 'asks update');
    sheet.querySelector('.panel').scrollTop = 0; // на низком экране фокус на кнопке прокрутил бы заголовок
    if (!calm.matches) shine(sheet.querySelector('.panel'));
  }
  // «Бриллиант» из партии: грани собираются в алмаз, он вспыхивает, и на его месте встаёт значок игры с номером версии.
  // Текст и кнопки доступны сразу. После анимации остаётся обычное окно, ничего не крутится
  const HIT = 1150, END = 4000;
  function shine(panel) {
    const { gem, star, glow, rays, hit, seg, mix, outC, inOut, back, rnd } = Marks.kit, tile = panel.querySelector('.emblem .tile'), badge = panel.querySelector('.emblem b');
    const box = panel.getBoundingClientRect(), k = panel.offsetWidth / box.width, at = tile.getBoundingClientRect(), W = panel.clientWidth, H = panel.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    const side = at.width * k, x = (at.x - box.x) * k + side / 2, y = (at.y - box.y) * k + side / 2, R = side * 0.46, S = side * 0.62;
    if (!side) return; // на самом низком экране значка нет
    const [low, top] = ['under', 'over'].map(look => {
      const e = document.createElement('canvas');
      e.className = 'shine ' + look;
      e.setAttribute('aria-hidden', 'true');
      e.width = W * d; e.height = H * d;
      e.style.cssText = `width:${W}px;height:${H}px`;
      panel.append(e);
      return e;
    }), a = low.getContext('2d'), b = top.getContext('2d');
    const card = (c, grow) => { c.beginPath(); c.roundRect(x - side / 2 - grow, y - side / 2 - grow, side + 2 * grow, side + 2 * grow, side * 0.26 + grow); };
    function draw(t) {
      for (const c of [a, b]) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); }
      const after = t - HIT, rest = 1 - inOut(seg(t, 3000, 3900));
      // Под текстом: свечение, лучи, две волны и рамка значка
      glow(a, x, y, side * 1.35, '90,235,220', 0.42 * seg(t, 250, 900) * rest);
      if (after > 0) {
        rays(a, x, y, S, hit + after * 0.75, -S);
        // К тексту лучи бледнеют, чтобы он читался
        const veil = a.createLinearGradient(0, y + side * 0.55, 0, y + side * 1.1);
        veil.addColorStop(0, 'rgba(0,0,0,0)'); veil.addColorStop(1, 'rgba(0,0,0,.72)');
        a.globalCompositeOperation = 'destination-out'; a.fillStyle = veil; a.fillRect(0, y, W, H); a.globalCompositeOperation = 'source-over';
        for (const wait of [0, 140]) {
          const r = seg(after, wait, wait + 720);
          if (r > 0 && r < 1) { a.globalAlpha = (1 - r) * 0.8; a.strokeStyle = '#8ff5e9'; a.lineWidth = 5 * (1 - r) + 0.5; a.beginPath(); a.arc(x, y, side * (0.55 + 1.1 * outC(r)), 0, 7); a.stroke(); }
        }
        const on = seg(after, 60, 260) * rest;
        for (const [grow, w, q] of [[4, 9, 0.16], [3, 5, 0.3], [1.5, 2.5, 1]]) { a.globalAlpha = on * q; a.strokeStyle = '#6ff0e0'; a.lineWidth = w; card(a, grow); a.stroke(); }
        a.globalAlpha = 1;
      }
      // Алмаз собирается, по нему идёт блик, на вспышке он уступает место значку
      const gone = seg(after, 0, 180);
      if (gone < 1) { b.globalAlpha = 1 - gone; gem(b, x, y, R * (1 + 0.5 * outC(gone)) * (1 + 0.05 * Math.sin(seg(t, 880, HIT) * Math.PI)), seg(t, 200, 860), seg(t, 780, HIT)); b.globalAlpha = 1; }
      if (after > 0) {
        glow(b, x, y, side * 1.2, '255,255,255', 0.9 * (1 - seg(after, 0, 260)));
        for (let i = 0; i < 46; i++) {
          const late = i >= 28, s0 = late ? 350 + rnd(i) * 1300 : rnd(i) * 80, p = seg(after, s0, s0 + (late ? 800 : 640) + rnd(i + 40) * 520);
          if (p <= 0 || p >= 1) continue;
          const turn = i * 2.39996 + rnd(i + 9) * 0.5, far = side * (0.5 + outC(p) * (late ? 0.3 + rnd(i + 70) * 0.5 : 0.6 + rnd(i + 70) * 1.1));
          star(b, x + Math.cos(turn) * far, y + Math.sin(turn) * far + side * 0.35 * p * p, side * (0.05 + rnd(i + 20) * 0.075) * (1 - p * 0.5), 1 - p * p, i % 3 ? '#a9fff4' : '#ffdf9a');
        }
        // Блик по готовому значку
        const g = seg(after, 900, 1500);
        if (g > 0 && g < 1) {
          b.save(); card(b, 0); b.clip(); b.translate(x, y); b.rotate(0.45);
          const at0 = mix(-1.2, 1.2, g) * side, w = b.createLinearGradient(at0 - side * 0.28, 0, at0 + side * 0.28, 0);
          w.addColorStop(0, 'rgba(255,255,255,0)'); w.addColorStop(0.5, 'rgba(255,255,255,.6)'); w.addColorStop(1, 'rgba(255,255,255,0)');
          b.fillStyle = w; b.fillRect(-side, -side, 2 * side, 2 * side); b.restore();
        }
      }
      const come = seg(after, 0, 420), pop = seg(after, 420, 800);
      tile.style.opacity = come > 0 ? 1 : 0;
      tile.style.scale = come < 1 ? mix(0.55, 1, back(come)) : '';
      badge.style.scale = pop < 1 ? Math.max(0, back(pop)) : '';
      badge.style.opacity = pop > 0 ? 1 : 0;
    }
    const began = performance.now();
    draw(0);
    requestAnimationFrame(function step() {
      const t = performance.now() - began;
      if (!panel.isConnected || sheet.hidden) return;
      if (t < END) { draw(t); requestAnimationFrame(step); return; }
      for (const e of [tile, badge]) e.style.scale = e.style.opacity = '';
      low.remove(); top.remove();
    });
  }
  // Окно только на главной, не поверх другого окна и один раз для каждой версии
  function offer() {
    const f = found();
    if (!f || !S.set.news || S.upd.seen === f.v || !started || here !== 'play' || document.hidden || !sheet.hidden || Lang.open()) return;
    if ($('#intro')) { setTimeout(offer, 500); return; }
    S.upd.seen = f.v;
    save();
    show();
  }
  function part() {
    const f = found(), at = f && state !== 'wait' ? 'new' : state;
    const [icon, title, note] = {
      '': ['', T('У Вас версия {n}', { n: VERSION }), ''],
      wait: ['<i class="spinner"></i>', T('Проверяю…'), ''],
      same: [ic('check'), T('У Вас последняя версия, {n}', { n: VERSION }), ''],
      off: [ic('off'), T('Проверить не удалось'), T('Нет связи с интернетом. Играть можно и без него.')],
      new: [ic('disk'), f && T('Вышла версия {n}', { n: f.v }), T('У Вас {n}. Партии и рейтинг сохранятся.', { n: VERSION })],
    }[at];
    return `<div class="say ${at}">${icon}<div><b>${title}</b>${note && `<small>${note}</small>`}</div></div>${at === 'new'
      ? `<div class="row"><button class="btn ghost" data-do="news">${T('Что нового')}</button><button class="btn" data-do="update">${T('Обновить')}</button></div>`
      : `<button class="btn ghost wide" data-do="check" ${at === 'wait' ? 'disabled' : ''}>${at === 'off' ? T('Проверить ещё раз') : T('Проверить обновление')}</button>`}`;
  }
  const row = () => `<div class="opt upd"><h3>${T('Обновление')}</h3><div class="found" aria-live="polite">${part()}</div>
    <label class="sw"><span>${T('Сообщать о новых версиях')}<small>${T('Раз в день игра узнаёт на GitHub номер последней версии. О Вас ничего не отправляет.')}</small></span><input type="checkbox" data-set="news" ${S.set.news ? 'checked' : ''}><i></i></label></div>`;
  const paint = () => { const e = view.querySelector('.upd .found'); if (e) e.innerHTML = part(); };
  function ask_() {
    state = 'wait';
    clearTimeout(timer);
    timer = setTimeout(() => got('off'), LATE);
    paint();
    Phone.checkUpdate();
  }
  // Ответ может прийти, когда игрок уже ушёл с экрана или начал партию: тогда окно подождёт главную
  function got(to, info) {
    clearTimeout(timer);
    const byHand = asked, f = to === 'new' ? good(info) : null;
    asked = false;
    if (to === 'off') state = byHand ? 'off' : '';
    else {
      S.upd = { day: Q.day(), seen: S.upd.seen, info: f && { v: f.v, ru: f.ru, en: f.en } };
      state = f ? 'new' : 'same';
      // Нашёл сам в настройках: окно о том же не нужно
      if (f && byHand && view.querySelector('.upd')) S.upd.seen = f.v;
      save();
    }
    paint();
    offer();
  }
  // Сама игра спрашивает раз в день. Без сети день не засчитан, но за один запуск попыток не больше двух
  function daily() {
    if (!window.Phone?.checkUpdate || !started || !S.set.news || state === 'wait' || S.upd.day === Q.day() || tries > 1) return;
    tries++;
    ask_();
  }
  function check() {
    asked = true;
    if (window.Phone?.checkUpdate) { if (state !== 'wait') ask_(); } else got('off');
  }
  return { row, show, offer, daily, check, got, newer };
})();
window.onUpdate = (state, info) => Update.got(state, info);
DO.check = () => Update.check();
DO.news = () => Update.show();
DO.update = () => {
  wanted = `github.com/${DEV}/chess-android`;
  if (window.Phone?.openUpdate) Phone.openUpdate(); else window.open(`https://${wanted}/releases/latest`, '_blank', 'noopener');
};
