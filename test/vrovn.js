// Главный экран: фигуры, имена и рейтинг обеих половин на одной высоте с любым соперником. «Тропа»: имена рядом с портретами, выбранный портрет никого не закрывает
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], bad = [];
  const sizes = [[360, 640], [360, 800], [390, 844], [411, 890], [320, 568]];
  await Promise.all(['ru', 'en'].flatMap(lang => [100, 130].map(async zoom => {
    for (const [width, height] of sizes) {
      const c = await page.context().browser().newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), p = await c.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await c.addInitScript(l => localStorage.setItem('chess.v1', JSON.stringify({ moved: true, xp: 740, elo: 912, lessons: { board: 1 }, set: { look: 3, lang: l } })), lang);
      await p.goto(URL);
      await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important; } .trek * { transition: none !important; }` });
      await p.waitForFunction(() => started);
      const found = await p.evaluate(async ru => {
        await document.fonts.ready;
        const bad = [], box = e => e.getBoundingClientRect(), wait = ms => new Promise(r => setTimeout(r, ms));
        for (const r of rivals()) {
          S.set.bot = r.id; go('play');
          let off;
          for (let i = 0; i < 20; i++) {
            await wait(80);
            off = ['.fig', '.man b', '.man em', '.vsbtn'].filter(s => { const [a, b] = [...document.querySelectorAll('#view .vs ' + s)].map(box); return Math.abs(a.bottom - b.bottom) > 0.6 || Math.abs(a.top - b.top) > 0.6; });
            if (!off.length) break;
          }
          if (off.length) bad.push(`вровень: ${r.name} ${off}`);
          const tall = [...document.querySelectorAll('#view .line')].filter(e => e.scrollHeight > e.clientHeight + 1);
          if (tall.length) bad.push(`фраза: ${r.name}`);
          if (view.scrollWidth > view.clientWidth) bad.push(`ширина: ${r.name}`);
        }
        S.set.anim = false; applySettings(); go('rivals');
        for (const r of rivals()) {
          DO.look1(r.id); 
          const all = [...document.querySelectorAll('.trek button')], hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          for (const e of all) {
            const on = e.getAttribute('aria-checked') === 'true', t = e.lastElementChild;
            if (ru && innerWidth >= 360 && !on && t.classList.contains('low')) bad.push(`имя под портретом: ${r.name}, ${t.innerText}`);
            if (box(e).width < 43.9) bad.push('портрет меньше 44');
            if (all.some(x => x !== e && (hit(box(x.querySelector('.mini')), box(t)) || hit(box(x.lastElementChild), box(t))))) bad.push(`закрыто: ${r.name}, ${t.innerText}`);
          }
        }
        return bad;
      }, lang === 'ru');
      bad.push(...found.map(x => `${width}×${height} ${lang} ${zoom}% ${x}`));
      await c.close();
    }
  })));
  return { errors, ok: !errors.length && !bad.length, bad };
}
