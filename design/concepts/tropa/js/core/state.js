// Прогресс и настройки. Хранятся в браузере, отдельно от экранов.
(() => {
  const T = window.Tropa, KEY = 'tropa.v1';
  const fresh = () => ({
    hero: { name: 'Вы', face: 'hero-a' },
    done: {},        // пройденные шаги тропы: id → 1
    beat: {},        // соперники: ключ → { w, l }
    notes: [],       // страницы книги, которые отдали соперники
    read: {},        // прочитанные страницы
    fix: [],         // ошибки, которые вернутся на повторение: { lesson, i } из задач или { lesson, step } из урока
    games: [],       // последние партии: { id, kind, foe | who, won, sum, n, at, rec, ogs?, url? }
    skill: {},       // доказательства навыков по темам, см. js/core/skills.js
    open: {},        // незаконченные партии: ключ → { D, ho, log, help }
    set: { theme: 'auto', scene: 'auto', board: 'kaya', stones: 'shell', coords: false, sound: true, light: true },
  });
  // Прототип открывается посередине первого района, чтобы было видно тропу в работе.
  const sample = () => ({ ...fresh(), demo: 1,
    done: { 'st-arrive': 1, '0.01': 1, '0.02': 1, '0.03': 1, 'mika-first': 1, '0.04': 1 },
    beat: { 'mika-first': { w: 1, l: 1 } },
    notes: ['Чёрные и белые камни', 'Кто начинает'],
    fix: [{ lesson: '0.02', i: 1 }],
    games: [{ foe: 'mika', won: true, sum: 'Первый камень снят, и он ваш', n: 9 }, { foe: 'mika', won: false, sum: 'Мика снимает камень первой', n: 9 }],
  });
  let s;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { /* хранилища может не быть */ }
  s = s ? { ...fresh(), ...s, set: { ...fresh().set, ...s.set } } : sample();

  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  s.games.forEach(g => { g.id ||= uid(); g.kind ||= g.live ? 'ogs' : 'bot'; if (g.live) g.who ||= g.live; }); // записи до истории с адресами
  T.state = s;
  T.save = () => { delete T.state.demo; try { localStorage.setItem(KEY, JSON.stringify(T.state)); } catch { /* играем без сохранения */ } T.emit('state', T.state); };
  T.reset = mode => { const set = T.state.set; T.state = { ...(mode === 'sample' ? sample() : fresh()), set }; T.save(); };
  // Партия закончена: любой экран стола сообщает об этом одним событием. Повтор с тем же id обновляет запись.
  T.on('game', g => { g.id ||= uid(); g.at ||= Date.now(); const l = T.state.games, i = l.findIndex(x => x.id === g.id); if (i < 0) l.unshift(g); else l[i] = { ...l[i], ...g }; l.length = Math.min(60, l.length); T.save(); });
  T.set = (k, v) => { T.state.set[k] = v; T.save(); T.emit('set:' + k, v); };

  // ---- звук без файлов: щелчок касания и отклик деревянной доски ----
  let ac, hit;
  T.clack = (soft = 1) => {
    if (!T.state.set.sound) return;
    try {
      ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + .002, v = soft * (.85 + Math.random() * .3), p = .96 + Math.random() * .08, out = ac.createGain(); out.gain.value = .5 * v; out.connect(ac.destination);
      if (!hit) { hit = ac.createBuffer(1, ac.sampleRate * .03, ac.sampleRate); const d = hit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .0022)); }
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = hit; f.type = 'bandpass'; f.frequency.value = 4200 * p; f.Q.value = .7; ng.gain.value = .9; n.connect(f).connect(ng).connect(out); n.start(t);
      for (const [hz, a, len] of [[236, .5, .11], [512, .34, .075], [1130, .26, .045], [2380, .2, .026], [3900, .1, .014]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(hz * p * 1.04, t); o.frequency.exponentialRampToValueAtTime(hz * p, t + len * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .0015); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
    } catch { /* звук не обязателен */ }
  };
  // Четыре деревянные ноты: урок пройден или партия выиграна.
  T.chime = () => {
    if (!T.state.set.sound) return;
    try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); [392, 494, 587, 784].forEach((hz, i) => { const t = ac.currentTime + .05 + i * .1; for (const [k, a, len] of [[1, .16, .5], [4, .05, .12], [9.2, .02, .05]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02); } }); } catch { /* звук не обязателен */ }
  };
})();
