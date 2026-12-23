// Столы районов. Картинка сверху вниз, доску в центр ставит код.
(() => {
  const T = Tropa, img = n => T.img(n);
  // Круги на воде от каждого хода.
  const ripples = {
    init: () => ({ r: [] }), move: (s, p) => s.r.push({ ...p, t: null }),
    draw(g, s, t) { s.r = s.r.filter(q => { q.t ??= t; const a = t - q.t; if (a > 3) return false; for (let i = 0; i < 3; i++) { const b = a - i * .28; if (b < 0) continue; g.globalAlpha = Math.max(0, .5 * (1 - b / 2.6)); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(q.x, q.y, q.r + b * 260, 0, 7); g.stroke(); } return true; }); g.globalAlpha = 1; },
  };
  // Редкие падающие листья или снежинки.
  const drift = (color, n, shape) => ({
    init: () => ({ l: Array.from({ length: n }, (_, i) => ({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), p: i * 1.7 })) }),
    draw(g, s, t, w, h) { for (const q of s.l) { const y = ((q.y + t * .018 * q.s) % 1.1) * h - 20, x = (q.x + Math.sin(t * .35 + q.p) * .025) * w; g.save(); g.translate(x, y); g.rotate(t * .4 * q.s + q.p); g.fillStyle = color; g.globalAlpha = .85; g.beginPath(); shape === 'leaf' ? g.ellipse(0, 0, 13 * q.s, 4.5 * q.s, 0, 0, 7) : g.arc(0, 0, 4 * q.s, 0, 7); g.fill(); g.restore(); } },
  });
  T.flatScene({ id: 'tea', name: 'Стол в чайной', note: 'Циновка, чайник, тихое утро', image: img('table-tea'), color: '#DDE8B9', light: 'leaf' });
  T.flatScene({ id: 'market', name: 'Лавка тканей', note: 'Красная скатерть Фуми', image: img('table-market'), color: '#D9506A' });
  T.flatScene({ id: 'temple', name: 'Сад камней', note: 'Песок, мох, падают листья бамбука', image: img('table-temple'), color: '#E6EBDD', light: 'bamboo', fx: drift('#5FA77F', 7, 'leaf') });
  T.flatScene({ id: 'port', name: 'Причал', note: 'Доски пирса и канат', image: img('table-port'), color: '#BFDCE6', light: 'dusk' });
  T.flatScene({ id: 'school', name: 'Снег у школы', note: 'Синие сумерки, падает снег', thumb: 'background:radial-gradient(circle at 8% 22%, #fff 3px, transparent 3.6px),radial-gradient(circle at 18% 66%, #fff 2px, transparent 2.6px),radial-gradient(circle at 27% 34%, #fff 4px, transparent 4.6px),radial-gradient(circle at 36% 82%, #fff 3px, transparent 3.6px),radial-gradient(circle at 45% 16%, #fff 2px, transparent 2.6px),radial-gradient(circle at 54% 58%, #fff 4px, transparent 4.6px),radial-gradient(circle at 63% 28%, #fff 3px, transparent 3.6px),radial-gradient(circle at 71% 76%, #fff 2px, transparent 2.6px),radial-gradient(circle at 80% 44%, #fff 4px, transparent 4.6px),radial-gradient(circle at 90% 18%, #fff 3px, transparent 3.6px),radial-gradient(circle at 94% 72%, #fff 3px, transparent 3.6px),radial-gradient(circle at 12% 90%, #fff 2px, transparent 2.6px),radial-gradient(circle at 50% 92%, #fff 2px, transparent 2.6px),#BFBAE7', color: '#BFBAE7', fx: drift('#FFFFFF', 34, 'dot') });
  T.flatScene({ id: 'salon', name: 'Ночной салон', note: 'Бархат и одна лампа', image: img('table-night'), color: '#3A2A66', light: 'lamp' });
  T.flatScene({ id: 'pond', name: 'Пруд', note: 'От ходов расходятся круги', sketch: true, image: img('table-pond'), color: '#6CC5C1', fx: ripples });
  T.flatScene({ id: 'plain', name: 'Чистый цвет', note: 'Ничего, кроме доски', thumb: 'background:linear-gradient(90deg,var(--ground2) 31%,#E9BE72 0 69%,var(--ground2) 0)' });
})();
