// Заставка (Playwright): есть только при запуске со значка, пропускается касанием, ждёт загрузку, не мешает виджету и спокойному режиму
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], out = {};
  const boot = async ({ fresh = true, at = '', set, slow = 0, tap, at2 = [180, 645], hold = 60, reduce } = {}) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    if (slow) await p.route('**/puzzles.json', async r => { await new Promise(ok => setTimeout(ok, slow)); r.continue(); });
    await ctx.addInitScript(({ fresh, at, set }) => {
      const log = window.LOG = [], mark = k => log.push([k, Math.round(performance.now())]);
      if (set) localStorage.setItem('chess.v1', JSON.stringify({ moved: true, set: { look: 3, ...set } }));
      const own = { fresh: () => { const f = fresh; fresh = false; return f; }, startAt: () => { const a = at; at = ''; return a; }, middle: () => 358, introShown: () => mark('shown'), introOver: () => mark('bars'), notifyOk: () => true, kept: () => null, hasCopy: () => true };
      window.Phone = new Proxy(own, { get: (o, k) => o[k] || (() => {}) });
      new MutationObserver(() => { const on = !!document.querySelector('#intro'); if (on !== window.WAS) { window.WAS = on; mark(on ? 'on' : 'off'); } }).observe(document, { childList: true, subtree: true });
    }, { fresh, at, set });
    await p.goto(URL);
    if (tap) {
      await p.waitForTimeout(tap);
      const cdp = await ctx.newCDPSession(p), [x, y] = at2;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(hold);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400);
    }
    await p.waitForFunction(() => started && !document.querySelector('#intro'), null, { timeout: 15000 });
    const r = await p.evaluate(() => ({ log: Object.fromEntries(LOG), here, bot: S.set.bot }));
    await ctx.close();
    return r;
  };
  out.icon = await boot();
  out.tap = await boot({ tap: 500 });
  // Палец над «Начать партию», над вкладкой «Задачи» и над соперником: кнопка под заставкой не нажимается
  out.under = [];
  for (const at2 of [[180, 645], [40, 715], [60, 270]]) for (const hold of [30, 250]) out.under.push(await boot({ tap: 700, at2, hold }));
  out.slow = await boot({ slow: 3500 });
  out.slowTap = await boot({ slow: 2500, tap: 700 });
  out.widget = await boot({ fresh: false, at: 'daily' });
  out.game = await boot({ fresh: false, at: 'game' });
  out.off = await boot({ set: { anim: false } });
  out.calm = await boot({ reduce: true });
  out.light = await boot({ set: { theme: 16, pieces: 1 } });
  const long = r => r.log.off - r.log.on, none = r => !r.log.on;
  const ok = out.under.every(r => r.here === 'play' && r.bot === out.icon.bot && long(r) < long(out.icon)) && long(out.icon) > 1700 && long(out.tap) < long(out.icon) && out.slow.log.off > 3500 && out.slowTap.log.off > 2500 && [out.widget, out.game, out.off, out.calm].every(none) && out.widget.here === 'puzzle' && out.off.log.bars > 0 && [out.icon, out.tap, out.light].every(r => r.log.shown && r.log.bars > r.log.shown && r.here === 'play');
  return { errors, ok, out };
}
