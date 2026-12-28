// «Тропа»: выбор соперника. Дорога идёт ходом коня от Гоши до Гроссмейстера Ноль, пройденная часть закрашена
const Trail = (() => {
  // Клетка соперника: столбец и ряд снизу. Размеры в точках экрана шириной 411, остальное тянет --u
  const AT = [[1, 0], [3, 1], [2, 3], [4, 4], [3, 6], [1, 7], [2, 9], [4, 10], [3, 12]], CELL = 66, H = CELL * 14 + 52;
  const x = c => (c + 0.5) * CELL + 7, y = r => H - 26 - (r + 1.5) * CELL;
  const leg = i => `M${x(AT[i - 1][0])} ${y(AT[i - 1][1])}V${y(AT[i][1])}H${x(AT[i][0])}`;
  // Подпись встаёт с той стороны, откуда дорога не приходит. Двойник стоит не на дороге, а рядом ниже: сбоку от Гоши их подписи не помещались
  const spots = () => [...BOTS.map((b, i) => [b, ...AT[i], i > 0 && AT[i - 1][0] > AT[i][0]]), [botBy('mirror'), 4.78, -1, true]];
  const road = won => {
    const legs = BOTS.slice(1).map((b, i) => [leg(i + 1), won.has(BOTS[i].id)]);
    return `<svg viewBox="0 0 411 ${H}" aria-hidden="true"><path d="${legs.map(l => l[0]).join('')}"/><path class="done" d="${legs.filter(l => l[1]).map(l => l[0]).join('')}"/></svg>`;
  };
  return { H, x, y, spots, road };
})();

let looked = '';
const SHIFT = 18;
SCREENS.rivals = () => {
  const won = new Set(S.games.filter(g => !g.drill && g.win === g.side).map(g => g.bot));
  looked = rival().id;
  view.innerHTML = `${topbar(`${T('Соперники')}<small>${T('Эло: примерная сила соперника')}</small>`)}
  <div class="trail"><div class="trek" style="--h:${Trail.H}" role="radiogroup" aria-label="${T('Соперник')}">${Trail.road(won)}${Trail.spots().map(([b, c, r, left]) => `<button class="${left ? 'left' : ''}" role="radio" aria-checked="${b.id === looked}" data-do="look1:${b.id}" style="--x:${Trail.x(c)};--y:${Trail.y(r)}">${ava(b)}${won.has(b.id) ? `<i title="${T('Вы побеждали')}">${ic('check')}</i>` : ''}<span><b>${twoLines(b.name)}</b><small>${power(b)}</small></span></button>`).join('')}</div></div>
  <div class="pick" aria-live="polite"></div>`;
  showRival();
  const box = $('.trail'), on = $('.trek [aria-checked=true]');
  box.scrollTop = on.offsetTop - box.clientHeight / 2;
};
function showRival() {
  const b = botBy(looked);
  $('.pick').innerHTML = `<div><h2>${b.name} <small>${power(b)}</small></h2><p>${b.line}</p></div>${Signs(b.id)}<button class="btn" data-do="take">${T('Выбрать')}</button>`;
  // Имя стоит сбоку от портрета. Не помещается: все подписи мельче, но не меньше четырёх пятых обычного размера, дальше имя уходит под портрет.
  // У крупного портрета крайнего соперника сбоку места нет никогда: он отъезжает к краю и вверх, чтобы не закрыть имя соседа, а своё берёт под себя
  const edge = view.getBoundingClientRect(), way = $('.trek'), tags = [...way.querySelectorAll('button > span:last-child')], rect = e => e.getBoundingClientRect();
  const on = e => e.parentNode.getAttribute('aria-checked') === 'true', far = e => e.parentNode.classList.contains('left') ? -SHIFT : SHIFT;
  // Портрет растёт плавно, поэтому его будущее место считаем, а не меряем
  const tile = e => {
    const r = rect(e.parentNode), more = on(e) ? r.width * 0.23 + 3 : 0, low = on(e) && e.classList.contains('low'), dx = low ? far(e) : 0, dy = low ? -SHIFT : 0;
    return { left: r.left - more + dx, right: r.right + more + dx, top: r.top - more + dy, bottom: r.bottom + more + dy };
  };
  const hit = (a, b, gap = 3) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom && b.top < a.bottom;
  const tight = () => { const all = tags.map(rect), pics = tags.map(tile); return all.some((r, i) => tags.some((e, j) => i !== j && (j > i && hit(r, all[j], 8) || hit(r, pics[j])))); };
  const place = k => {
    way.style.setProperty('--k', k);
    tags.forEach(e => e.classList.remove('low'));
    tags.map(e => [e, rect(e)]).filter(([, r]) => r.left < edge.left + 2 || r.right > edge.right - 2).forEach(([e]) => e.classList.add('low'));
  };
  place(1);
  const least = 0.8 * 17 / rect(way.querySelector('small')).height; // 17 точек — высота строки «Эло» при обычном тексте в телефоне
  const fits = beside => {
    for (let k = 1; k > (beside ? Math.min(0.8, least) : 0.5); k -= 0.06) {
      place(k);
      if (!tight() && !(beside && tags.some(e => !on(e) && e.classList.contains('low')))) return true;
    }
  };
  fits(true) || fits(false);
  tags.forEach(e => {
    const low = on(e) && e.classList.contains('low'), css = e.parentNode.style;
    css.setProperty('--gx', `${low ? far(e) : 0}px`);
    css.setProperty('--gy', `${low ? -SHIFT : 0}px`);
  });
}
DO.rivals = () => go('rivals');
DO.look1 = id => {
  looked = id;
  view.querySelectorAll('.trek button').forEach(e => e.setAttribute('aria-checked', e.dataset.do === `look1:${id}`));
  showRival();
};
DO.take = () => { S.set.bot = looked; save(); go('play'); };
