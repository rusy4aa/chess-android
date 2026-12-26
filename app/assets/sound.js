// Ход, взятие, шах, превращение и ноты для оценок записаны в файлах, остальное считается на лету
const Sound = (() => {
  let ctx, on = true;
  // Пока запись не прочитана или не открылась, вместо неё звучит расчётный звук
  const clip = {}, from = {};
  const load = () => {
    // Один на все записи: он только раскодирует их и сам ничего не играет
    const decoder = new OfflineAudioContext(1, 1, 44100);
    ['move', 'capture', 'check', 'promote', 'marimba', 'kalimba', 'musicbox', 'glass'].forEach(n => fetch(`sounds/${n}.mp3`).then(r => r.arrayBuffer())
      .then(b => decoder.decodeAudioData(b)).then(b => {
        // В начале файлов до 0,3 с тишины: начинаем с самого стука, иначе звук отстаёт от фигуры
        const d = b.getChannelData(0), loud = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * 0.05;
        from[n] = Math.max(0, d.findIndex(v => Math.abs(v) > loud) / b.sampleRate - 0.008);
        clip[n] = b;
      }).catch(e => console.warn('sound', n, e)));
  };
  const clipAt = (n, t) => { const s = ctx.createBufferSource(); s.buffer = clip[n]; s.connect(ctx.destination); s.start(t, from[n]); };
  const ready = () => {
    ctx = ctx || new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx.currentTime + 0.005;
  };
  const env = (node, t, vol, len) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    node.connect(g).connect(ctx.destination);
    node.start(t);
    node.stop(t + len);
  };
  // Деревянный стук: щелчок шума через резонатор и низкий тон
  function knock(t, freq = 190, vol = 0.5) {
    const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260);
    n.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq * 7; f.Q.value = 1.6;
    const g = ctx.createGain(); g.gain.value = vol * 2.2;
    n.connect(f).connect(g).connect(ctx.destination);
    n.start(t);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(freq * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.04);
    env(o, t, vol, 0.12);
  }
  // Стук конца партии: та же запись хода, но ниже (rate) и с другой громкостью
  function wood(t, rate, vol, freq) {
    if (!clip.move) return knock(t, freq, vol * 0.6);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = clip.move; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(ctx.destination);
    s.start(t, from.move);
  }
  function tone(t, freq, len = 0.25, vol = 0.18, type = 'triangle') {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    env(o, t, vol, len);
  }
  const SET = {
    move: t => knock(t),
    promote: t => { knock(t); tone(t + 0.06, 880, 0.3); },
    capture: t => { knock(t, 260, 0.55); knock(t + 0.055, 150, 0.6); },
    castle: t => { knock(t); knock(t + 0.13, 210); },
    check: t => { knock(t); tone(t + 0.03, 740, 0.18); tone(t + 0.13, 988, 0.28); },
    mate: t => { wood(t, 0.8, 1, 120); [392, 523, 659, 784].forEach((f, i) => tone(t + 0.08 + i * 0.09, f, 0.9, 0.15)); },
    lose: t => { wood(t, 0.8, 1, 120); [523, 440, 349, 262].forEach((f, i) => tone(t + 0.08 + i * 0.13, f, 0.8, 0.14)); },
    fall: t => { wood(t, 0.62, 0.95, 95); wood(t + 0.13, 0.75, 0.35, 130); },
    draw: t => { tone(t, 440, 0.4); tone(t + 0.16, 440, 0.6); },
    right: t => { tone(t, 659, 0.16); tone(t + 0.09, 880, 0.3); },
    wrong: t => { tone(t, 196, 0.2, 0.2, 'square'); tone(t + 0.12, 165, 0.3, 0.16, 'square'); },
    prize: t => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.08, f, 0.4, 0.13)),
  };
  // Оценки ходов. Мелодии в одном ладу, каждая сыграна одной записанной нотой.
  // [секунда от начала анимации, запись, полутоны от до второй октавы, громкость]
  const TUNED = { marimba: 6.98, kalimba: 0, musicbox: 7.27 }; // высота самих записей в тех же полутонах
  const GRADE = {
    brilliant: [[0.3, 'musicbox', 0, 0.36], [0.42, 'musicbox', 4, 0.36], [0.54, 'musicbox', 7, 0.4], [0.72, 'musicbox', 12, 0.5], [1.17, 'musicbox', 16, 0.12], [1.24, 'musicbox', 19, 0.1], [1.31, 'musicbox', 24, 0.08]],
    great: [[0.15, 'kalimba', 7, 0.32], [0.5, 'kalimba', 12, 0.38]],
    dubious: [[0, 'marimba', 2, 0.1], [0.11, 'marimba', 1, 0.07]],
    mistake: [[0.15, 'marimba', 3, 0.31], [0.36, 'marimba', 0, 0.31]],
    blunder: [[0.15, 'marimba', 0, 0.22], [0.4, 'thud', 0, 0.2], [0.4, 'glass', 0, 0.25], [0.42, 'marimba', -6, 0.34], [0.58, 'marimba', -12, 0.32]],
  };
  // Глухой удар под разбитым стеклом
  function thud(t, vol) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    env(o, t, vol, 0.42);
  }
  // speed — во сколько раз быстрее идёт анимация: ноты сближаются, высота прежняя. now — анимаций нет, звук сразу
  function grade(cls, speed = 1, now = false) {
    if (!on || !GRADE[cls]) return;
    const t0 = ready(), skip = now ? GRADE[cls][0][0] : 0;
    for (const [at, n, tone, vol] of GRADE[cls]) {
      const t = t0 + (at - skip) / speed;
      if (n === 'thud') { thud(t, vol); continue; }
      if (!clip[n]) continue;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = clip[n]; g.gain.value = vol;
      if (n in TUNED) s.playbackRate.value = 2 ** ((tone - TUNED[n]) / 12);
      s.connect(g).connect(ctx.destination);
      s.start(t, from[n]);
    }
  }
  // after — задержка в секундах: стук звучит, когда фигура встала на клетку
  function play(n, after = 0) {
    if (!on) return;
    const t = ready() + after;
    if (clip[n]) clipAt(n, t);
    else if (n === 'castle' && clip.move) { clipAt('move', t); clipAt('move', t + 0.12); } else SET[n](t);
  }
  return { play, grade, load, set: v => { on = v; }, SET, clip };
})();
