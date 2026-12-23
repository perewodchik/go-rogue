// Основа плоских сцен: фон, живые мелочи, чаши, доска, свет. Сцена из картинки занимает одну строку (см. scenes/tables.js).
// Любая сцена возвращает из mount() один и тот же набор методов. Экран партии знает только их:
//   setView, setStones, place, remove, marks, territory, ghost, pick, project, resize, destroy
//   bowls (не обязателен): показать чаши игроков и снятые камни
(() => {
  const T = window.Tropa;
  // Тень ветки на столе: листья рисуются маленькими, размываются и растягиваются. Двигает их CSS, поэтому партия не тормозит.
  const shade = kind => { const c = document.createElement('canvas'); c.width = 900; c.height = 580; const g = c.getContext('2d'), r = i => { const v = Math.sin(i * 91.7 + 4) * 9973; return v - Math.floor(v); }; g.fillStyle = g.strokeStyle = '#2b2450';
    for (let b = 0; b < 5; b++) { g.filter = `blur(${b % 2 ? 9 : 4}px)`; g.globalAlpha = b % 2 ? .6 : 1; const x0 = 900 * (.3 + b * .2), y0 = -30, a = 1.9 + r(b) * .7, L = 330 + r(b + 9) * 190; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); g.stroke();
      for (let i = 0; i < 17; i++) { const t = .1 + i / 18, s = i % 2 ? 1 : -1, z = 17 + r(b * 20 + i) * 15; g.save(); g.translate(x0 + Math.cos(a) * L * t, y0 + Math.sin(a) * L * t); g.rotate(a + s * (.55 + r(i + b) * .6)); g.beginPath(); if (kind === 'bamboo') { g.moveTo(0, 0); g.quadraticCurveTo(z * 1.6, -z * .6, z * 4.4, 0); g.quadraticCurveTo(z * 1.6, z * .6, 0, 0); } else { g.moveTo(0, 0); g.quadraticCurveTo(z * .9, -z * .95, z * 2.3, 0); g.quadraticCurveTo(z * .9, z * .95, 0, 0); } g.fill(); g.restore(); } } return c.toDataURL(); };
  const LIGHT = {
    leaf: () => T.el(`<div class="scene-light leaf" style="background-image:url(${shade('leaf')})"></div>`), bamboo: () => T.el(`<div class="scene-light leaf" style="background-image:url(${shade('bamboo')})"></div>`),
    lamp: () => T.el('<div class="scene-light lamp"></div>'), dusk: () => T.el('<div class="scene-light dusk"></div>'),
  };

  T.flatScene = def => T.scenes.add({ ...def, mount(host, ctx = {}) {
    host.classList.add('scene'); host.dataset.scene = def.id;
    const bg = T.el('<div class="scene-bg"></div>'), fx = T.el('<canvas class="scene-fx"></canvas>'), cups = T.el('<canvas class="scene-bowls"></canvas>'), seat = T.el('<div class="scene-board"></div>');
    if (def.image) bg.style.backgroundImage = `url("${def.image}")`; if (def.color) bg.style.backgroundColor = def.color;
    host.append(bg, fx, cups, seat); let lamp = null; const lit = () => { lamp?.remove(); lamp = null; if (def.light && T.state.set.light) host.append(lamp = LIGHT[def.light]()); }; lit();
    const view = new T.BoardView(seat, { board: def.board, stones: def.stones, pad: 160, ...ctx.board }), W = () => host.clientWidth, H = () => host.clientHeight, g = fx.getContext('2d');
    let raf = 0, state = def.fx?.init?.(W, H) || {}, t0 = performance.now(), dead = false, bw = null; const live = def.fx && !ctx.still && !T.calm.matches;
    const size = () => { fx.width = W(); fx.height = H(); };
    const loop = t => { if (dead) return; if (host.offsetParent !== null) { g.clearRect(0, 0, fx.width, fx.height); def.fx.draw(g, state, (t - t0) / 1000, fx.width, fx.height); } raf = requestAnimationFrame(loop); };
    // Чаши стоят у левого края доски, а не у края окна: сверху соперник, снизу игрок. В крышке лежат снятые камни. На узком окне их нет.
    const lay = () => { const edge = seat.offsetLeft + (view.bx || 0), h = H(), R = Math.min(68, seat.offsetLeft * .37), x = Math.max(edge / 2, edge - R - 42), w = x + R * 1.6; return { w, h, R, x, foe: { bowl: [x, 96 + R], lid: [x, 96 + R * 2.95] }, me: { bowl: [x, h - 96 - R], lid: [x, h - 96 - R * 2.95] } }; };
    const drawBowls = () => { const on = bw && W() > 1100 && H() > 640; cups.hidden = !on; host.classList.toggle('with-bowls', !!on); if (!on) return; const q = lay(), d = Math.min(2, devicePixelRatio || 1), c = cups.getContext('2d'); cups.width = q.w * d; cups.height = q.h * d; cups.style.width = q.w + 'px'; cups.style.height = q.h + 'px'; c.setTransform(d, 0, 0, d, 0, 0);
      for (const who of ['foe', 'me']) { const col = bw[who], other = col === 'B' ? 'W' : 'B', n = bw.cap?.[col] || 0; T.matter.bowl(c, ...q[who].lid, q.R * .86, view.skin, other, view.board.face, d, { full: false, n }); T.matter.bowl(c, ...q[who].bowl, q.R, view.skin, col, view.board.face, d); } };
    const into = ([x, y]) => ({ x: x - seat.offsetLeft, y: y - seat.offsetTop }), shown = () => bw && !cups.hidden;
    const off = [T.on('set:light', lit), T.on('set:stones', drawBowls), T.on('set:board', drawBowls)], ro = new ResizeObserver(() => { size(); drawBowls(); }); ro.observe(host); size(); if (live) raf = requestAnimationFrame(loop);
    const at = p => { const q = view.project(p), a = seat.getBoundingClientRect(), b = host.getBoundingClientRect(); return { x: q.x + a.left - b.left, y: q.y + a.top - b.top, r: q.r }; };
    return {
      setView: v => view.setView(v), setStones: (b, w) => view.setStones(b, w), marks: l => view.marks(l), territory: t => view.territory(t), ghost: (p, c) => view.ghost(p, c),
      place(p, c, o) { if (live) def.fx.move?.(state, at(p), c); return view.place(p, c, shown() && c === bw.foe ? { ...o, from: into(lay().foe.bowl) } : o); },
      remove(ps) { if (live) def.fx.capture?.(state, ps.map(at)); const c = view.stones.get(ps[0]); return view.remove(ps, shown() && c ? { to: into(lay()[c === bw.me ? 'foe' : 'me'].lid) } : {}); },
      bowls(o) { bw = o; drawBowls(); },
      pick: (x, y) => view.pick(x, y), project: at, resize: () => view.resize(),
      destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); off.forEach(f => f()); view.destroy(); [bg, fx, cups, seat, lamp].forEach(x => x?.remove()); host.classList.remove('scene', 'with-bowls'); delete host.dataset.scene; },
    };
  } });
})();
