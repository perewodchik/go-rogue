// Образец своей сцены. Скопируйте файл, поменяйте id и допишите строку в index.html после scenes/tables.js.
// Здесь доска из кругов на чистом фоне: ровно столько, чтобы было видно, какой метод за что отвечает.
// В трёхмерной сцене вместо SVG будет холст WebGL, а pick() пустит луч из камеры. Полный список методов в scenes/README.md.
(() => {
  const T = window.Tropa, NS = 'http://www.w3.org/2000/svg';
  T.scenes.add({ id: 'sample', name: 'Образец', note: 'Пустая сцена для своей', color: '#BFD9E8', sketch: true,
    mount(host) {
      host.style.background = '#BFD9E8';
      const svg = host.appendChild(document.createElementNS(NS, 'svg')); svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      let v = { n: 9, x0: 0, y0: 0, x1: 8, y1: 8 }, st = new Map(), mk = [], terr = null, gh = null;
      const geo = () => { const w = host.clientWidth, h = host.clientHeight, k = Math.max(v.x1 - v.x0, v.y1 - v.y0) + 2, free = w > 760 ? w - 452 : w, c = Math.min(free, h) * .92 / k; return { c, x: (free - (v.x1 - v.x0) * c) / 2, y: (h - (v.y1 - v.y0) * c) / 2 }; };
      const at = p => { const g = geo(), [x, y] = T.xy(p); return { x: g.x + (x - v.x0) * g.c, y: g.y + (y - v.y0) * g.c, r: g.c * .46 }; };
      const draw = () => {
        const g = geo(), W = (v.x1 - v.x0) * g.c, H = (v.y1 - v.y0) * g.c; let s = '';
        for (let i = 0; i <= v.x1 - v.x0; i++) s += `<path d="M${g.x + i * g.c} ${g.y}v${H}" stroke="#4E7C97" stroke-width="2"/>`;
        for (let i = 0; i <= v.y1 - v.y0; i++) s += `<path d="M${g.x} ${g.y + i * g.c}h${W}" stroke="#4E7C97" stroke-width="2"/>`;
        const disc = (p, c, o = 1, k = 1) => { const q = at(p); return `<circle cx="${q.x}" cy="${q.y}" r="${q.r * k}" fill="${c === 'B' ? '#1F3040' : '#fff'}" opacity="${o}"/>`; };
        for (const [c, l] of Object.entries(terr || {})) for (const p of l) s += disc(p, c, .9, .35);
        for (const [p, c] of st) s += disc(p, c); if (gh && !st.has(gh.p)) s += disc(gh.p, gh.c, .4);
        for (const m of mk) { const q = at(m.p); s += m.kind === 'text' ? `<text x="${q.x}" y="${q.y}" text-anchor="middle" dominant-baseline="central" font-weight="800" font-size="${q.r}" fill="${st.get(m.p) === 'B' ? '#fff' : '#1F3040'}">${T.esc(String(m.text))}</text>` : `<circle cx="${q.x}" cy="${q.y}" r="${q.r * .4}" fill="none" stroke="${{ good: '#1F9D6B', x: '#D8344F' }[m.kind] || '#F2603C'}" stroke-width="4"/>`; }
        svg.innerHTML = s;
      };
      const ro = new ResizeObserver(draw); ro.observe(host);
      return {
        setView(x) { v = { ...x }; draw(); },
        setStones(b, w) { st = new Map([...b.map(p => [p, 'B']), ...w.map(p => [p, 'W'])]); draw(); },
        async place(p, c) { gh = null; st.set(p, c); T.clack(); draw(); },   // верните Promise, если камень летит
        async remove(ps) { ps.forEach(p => st.delete(p)); draw(); },
        marks(l) { mk = l || []; draw(); }, territory(t) { terr = t; draw(); }, ghost(p, c) { gh = p ? { p, c } : null; draw(); },
        pick(cx, cy) { const b = host.getBoundingClientRect(), g = geo(), x = Math.round((cx - b.left - g.x) / g.c) + v.x0, y = Math.round((cy - b.top - g.y) / g.c) + v.y0; return x < v.x0 || y < v.y0 || x > v.x1 || y > v.y1 ? null : T.pt(x, y); },
        project: at, resize: draw,
        destroy() { ro.disconnect(); svg.remove(); host.style.background = ''; },
      };
    } });
})();
