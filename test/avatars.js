// Аватарки соперников: свой рисунок на каждый набор, фигура посередине плитки, смена набора видна сразу. Запуск из корня, сервер на 8321
async page => {
  const bad = [], is = (name, ok) => { if (!ok) bad.push(name); };
  page.on('pageerror', e => bad.push('ошибка: ' + e.message));
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('http://localhost:8321/app/assets/index.html');
  await page.waitForFunction(() => PUZ.list.length && LESSONS.length);
  await page.waitForTimeout(1800);
  const all = await page.evaluate(() => {
    const out = [], host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px';
    document.body.append(host);
    for (const b of [...BOTS, SPECIAL.mirror]) for (const set of Pieces.SETS.keys()) {
      host.innerHTML = Faces.svg(b.id, set);
      const art = host.firstChild, r = art.getBoundingClientRect(), k = 200 / r.width;
      // У Маркизы и Палача в середине стоит фигура, а перо, веер и оружие выходят вправо
      // Рисунок без плитки и узора; у «Двойника» он в левой половине, вторая такая же
      const box = [...art.querySelectorAll('g[transform]')].filter(g => /translate/.test(g.getAttribute('transform')))[0].getBoundingClientRect();
      out.push({ id: b.id + set, svg: host.innerHTML, dx: ((box.left + box.right) / 2 - r.left) * k - 100, dy: ((box.top + box.bottom) / 2 - r.top) * k - 100, w: box.width * k, h: box.height * k });
    }
    host.remove();
    return out;
  });
  is('пятьдесят рисунков', all.length === 50 && new Set(all.map(a => a.svg)).size === 50);
  for (const a of all) {
    is(`${a.id}: в рисунке нет пустых чисел`, !/NaN|undefined/.test(a.svg));
    is(`${a.id}: посередине (${a.dx.toFixed(1)}, ${a.dy.toFixed(1)})`, Math.abs(a.dx) < (/vera|orlan/.test(a.id) ? 18 : 9) && Math.abs(a.dy) < 7);
    is(`${a.id}: внутри плитки (${a.w.toFixed(0)}×${a.h.toFixed(0)})`, a.w < 200 && a.h < 196);
  }
  // Набор сменили посреди партии: у соперника новая аватарка
  const seat = await page.evaluate(async () => {
    S.set.bot = 'grach'; S.set.pieces = 0; applySettings(); S.current = null;
    begin({ bot: 'grach', side: 'w', base: C.START });
    const see = () => document.querySelector('#seat1 .art')?.outerHTML, was = see();
    DO.settings(); S.set.pieces = 1; applySettings(); DO.back();
    await new Promise(r => setTimeout(r, 900));
    return [was, see(), Faces.svg('grach', 1)].map(h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.innerHTML; });
  });
  is('в партии стоит аватарка', !!seat[0]);
  is('после смены набора аватарка другая', seat[1] !== seat[0] && seat[1] === seat[2]);
  return bad.length ? bad : 'всё верно';
}
