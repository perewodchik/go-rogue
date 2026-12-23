// Материалы: дерево, лак и камни считаются по точкам, без картинок.
// Свет один на всё приложение: окно слева сверху. Описание материала лежит в themes/boards.js и themes/stones.js.
(() => {
  const T = window.Tropa, M = T.matter = {};
  const { min, max, floor, sqrt, abs, cos, sin, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lin = h => rgb(h).map(v => v * v); M.rgb = rgb;

  // Гладкий шум. Таблица одна и та же, поэтому доска при каждом запуске выглядит одинаково.
  const N = new Float32Array(65536); { let s = 90721; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; N[i] = s / 2147483647; } }
  const noise = (x, y) => { const a = floor(x), b = floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i = a * 1619 + b * 31337, p = N[i & 65535], q = N[(i + 1619) & 65535], r = N[(i + 31337) & 65535], s = N[(i + 32956) & 65535]; return p + (q - p) * u + (r - p + (p - q - r + s) * u) * v; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = max(1, w | 0); c.height = max(1, h | 0); return c; };

  // ---- дерево ----
  // spec.wood: rings годовых колец на клетку, late насколько тёмное позднее дерево, fiber волокно, tone крупные пятна,
  // cut 'edge' прямые линии (радиальный распил) или 'flat' языки пламени (тангенциальный). shine перелив полированной доски.
  // Последние lip пикселей снизу это торец: те же кольца, но поперёк, поэтому рисунок переходит через ребро.
  const woods = new Map();
  M.wood = (B, w, h, lip, c, res = 1) => {
    const k = min(res, 1500 / max(w, h + lip)), key = [B.id, w | 0, h | 0, lip | 0, c.toFixed(1), k.toFixed(2)].join(); if (woods.has(key)) return woods.get(key);
    const W = Math.round(w * k), H = Math.round((h + lip) * k), face = Math.round(h * k), cv = canvas(W, H), g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const a = lin(B.face), z = lin(B.wood?.dark || B.side), e = lin(B.side), o = { rings: 5, late: .5, fiber: .5, tone: .5, shine: .5, ...B.wood }, cu = 1 / (k * c), flat = o.cut === 'flat', cx = w / c * .42, warp = new Float32Array(W), tone = new Float32Array(W), glow = new Float32Array(W), lacq = !B.wood;
    for (let y = 0; y < H; y++) {
      const v = y * cu, end = y >= face, t = end ? (y - face) / max(1, H - face) : 0, vv = end ? face * cu + t * .22 : v; let j = y * W * 4;
      if (y % 3 === 0 || y === face) for (let x = 0; x < W; x++) { const u = x * cu; let q = u + .5 * noise(u * .3 + 7, vv * .055) + .07 * noise(u * 1.7, vv * .3 + 40);
        if (flat) { const s = q - cx - .5 * noise(3, vv * .12), l = 1.1 + vv * .16; q = sqrt(s * s * 1.5 + l * l) * 1.9; } if (end) q += (t * t * .16) * (flat ? -1 : 1); warp[x] = q * o.rings + 1.9 * noise(q * .9, 3.3) + .5 * noise(q * 4, 8.1); tone[x] = (noise(u * .45 + 9, vv * .07) - .42) * o.tone * .5 + (noise(u * 2.6, vv * .16 + 60) - .5) * o.tone * .22;
        const dx = x / W, dy = y / H; glow[x] = (end || lacq ? 1 : 1 + (noise(u * .55 + vv * .3, vv * .8 + 11) - .5) * .11 * o.shine + (noise(u * 1.6 - vv * .5, vv * 1.9 + 5) - .5) * .05 * o.shine) * (1.08 - .1 * dx - .14 * dy) + .08 * Math.exp(-((dx - .26) ** 2 * 7 + (dy - .16) ** 2 * 12)); }
      for (let x = 0; x < W; x++, j += 4) {
        const u = x * cu; let m;
        if (lacq) m = 0; else {
          const r = warp[x], n = floor(r), f = r - n, amp = N[(n * 7919) & 65535], fine = noise(u * 46, end ? v * 40 : v * 1.1) - .5, hair = noise(u * 120 + 31, end ? v * 110 : v * 3.4) - .5;
          m = (f < .9 ? f * f * f * 1.37 : (1 - f) * 10) * (.2 + amp * amp * 1.1) * o.late + tone[x] + fine * o.fiber * .3 + hair * o.fiber * .2; if (!end && hair > .3) m += (hair - .3) * o.fiber * 1.5; }
        m = clamp(m, -.12, 1);
        // свет окна: левый верх светлее, правый низ темнее
        let L = glow[x]; const A = end ? e : a;
        if (lacq && !end) { const q = (x / W + y / H * .55 - .42) * 5; L += (step(-1, -.82, q) - step(.5, .9, q)) * .05 + (step(1.02, 1.12, q) - step(1.4, 1.62, q)) * .035; }
        if (end) L = mix(.97, .6, t) * (1 - .12 * x / W);
        for (let i = 0; i < 3; i++) d[j + i] = sqrt(clamp(mix(A[i], z[i] * (end ? .75 : 1), m) * L)) * 255; d[j + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0); if (woods.size > 14) woods.delete(woods.keys().next().value); woods.set(key, cv); return cv;
  };

  // ---- камни ----
  // Двояковыпуклая линза. gloss сила отражения окна, rough размытость, shell линии раковины, grain зерно сланца, glow просвет.
  const Lx = -.5, Ly = -.6, Lz = .625, stones = new Map();
  M.stone = (S, c, r, k, wood) => {
    const key = [S.id, c, r, k, wood].join(); let cv = stones.get(key); if (cv) return cv; const s = r * 2 + 4; cv = canvas(s, s); const g = cv.getContext('2d');
    if (S.draw) { g.translate(s / 2, s / 2); S.draw(g, c, r, k); }
    else {
      const o = { gloss: .5, rough: .2, shell: 0, grain: 0, glow: 0, sss: 0, ...S[c] }, base = lin(o.base), line = lin(o.line || o.base), glow = lin(o.glowColor || o.base), env = lin(wood || '#EDC27A'), im = g.createImageData(cv.width, cv.height), d = im.data, C = cv.width / 2, ang = -.55 + k * .31 + (k & 1) * PI, ca = cos(ang), sa = sin(ang), sm = .03 + o.rough * .5, gap = .078 + (k % 3) * .012, seed = k * 17.3;
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
        const px = (x + .5 - C) / r, py = (y + .5 - C) / r, q = sqrt(px * px + py * py); if (q > 1 + 1 / r) continue; const p = min(q, .9995), f = .76 * p + .235 * p ** 7, nz = sqrt(max(0, 1 - f * f)), nx = q ? px / q * f : 0, ny = q ? py / q * f : 0;
        const nl = nx * Lx + ny * Ly + nz * Lz, dif = max(0, (nl + .32) / 1.32), up = nz * .5 + .5, fr = (1 - nz) ** 3, side = max(0, nx * .55 + ny * .75);
        // отражение окна с переплётом
        const rz = 2 * nz * nz - 1; let win = 0; if (rz > .05) { const a = 2 * nz * nx / rz + .92, b = 2 * nz * ny / rz + 1.02, u = a * .97 + b * .22, v = b * .97 - a * .22, e = (t, w) => step(w + sm, w - sm, abs(t)); win = e(u, .4) * e(v, .46) * (1 - (1 - o.rough) * .55 * (step(.05 + sm * .3, .02, abs(u)) + step(.05 + sm * .3, .02, abs(v)))); }
        const soft = max(0, nx * -.36 + ny * -.44 + nz * .82) ** (3 + 26 * (1 - o.rough)); let R = base[0], G = base[1], Bl = base[2];
        if (o.shell) { const u = px * ca + py * sa, v = -px * sa + py * ca, t = u + .16 * v * v + .012 * noise(v * 4 + seed, u * 3), w = t / gap + .5 * noise(t * 5 + seed, 1.7), l = (.5 + .5 * cos(w * 2 * PI)) ** 5 * (.35 + .65 * noise(t * 9 + seed, v * .8)) * o.shell * step(-1.05, .35, u) * .5; R = mix(R, line[0], l); G = mix(G, line[1], l); Bl = mix(Bl, line[2], l); }
        if (o.grain) { const n = 1 + (noise(px * r * .55 + seed, py * r * .55) - .5) * o.grain * 2 + (noise(px * 5 + seed, py * 9) - .5) * o.grain; R *= n; G *= n; Bl *= n; }
        if (o.glow) { const t = o.glow * (.25 + .75 * p * p) * (.55 + .45 * side); R = mix(R, glow[0], t); G = mix(G, glow[1], t); Bl = mix(Bl, glow[2], t); }
        const amb = .07 + .15 * up, sss = o.sss * side * p * .3, E = fr * (.1 + side * .5), sp = win * o.gloss * (.5 + fr) + soft * o.gloss * .16;
        const j = (y * cv.width + x) * 4, col = (b, w, e, a) => sqrt(clamp(b * (dif * .93 * w + amb * a + sss) + e * E * .5 + sp * (1 - .4 * b))) * 255;
        d[j] = col(R, 1.03, env[0], .98); d[j + 1] = col(G, 1, env[1], 1); d[j + 2] = col(Bl, .95, env[2], 1.07); d[j + 3] = clamp((1 - q) * r + .5) * 255;
      }
      g.putImageData(im, 0, 0);
      if (c === 'B' && env[0] * .3 + env[1] * .6 + env[2] * .1 < .2) { g.strokeStyle = 'rgba(255,244,226,.34)'; g.lineWidth = max(1, r * .06); g.beginPath(); g.arc(C, C, r - g.lineWidth * .6, 2.6, 5.4); g.stroke(); } // светлый край, чтобы тёмный камень не тонул в тёмном дереве
    }
    if (stones.size > 240) stones.clear(); stones.set(key, cv); return cv;
  };

  // Тень камня: плотная у касания и мягкая в сторону от окна. lift 0…1 высота камня над доской.
  M.shadow = (g, x, y, r, lift = 0, tint = '40,18,4', a = 1) => {
    const o = r * (.19 + lift * .8), R = r * (1.12 + lift * .34), i = r * (.7 - lift * .42), q = g.createRadialGradient(x + o * .85, y + o * 1.15, max(0, i), x + o * .85, y + o * 1.15, R); const A = a * (.66 - lift * .36); q.addColorStop(0, `rgba(${tint},${A})`); q.addColorStop(.55, `rgba(${tint},${A * .52})`); q.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = q; g.beginPath(); g.arc(x + o * .85, y + o * 1.15, R, 0, 7); g.fill();
    if (lift < .3) { const n = g.createRadialGradient(x + r * .03, y + r * .05, r * .86, x + r * .03, y + r * .05, r * 1.08); n.addColorStop(0, `rgba(${tint},${a * .55 * (1 - lift * 3.3)})`); n.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = n; g.beginPath(); g.arc(x + r * .03, y + r * .05, r * 1.08, 0, 7); g.fill(); }
  };

  // ---- чаша с камнями и крышка для снятых ----
  M.bowl = (g, x, y, R, S, c, wood, d, { n = 17, full = true } = {}) => {
    const rnd = i => N[(i * 7919 + (c === 'B' ? 11 : 977)) & 65535]; g.save(); g.translate(x, y); shade(g, R, .16);
    const ring = (r, a, b) => { const q = g.createLinearGradient(-r * .7, -r * .7, r * .7, r * .7); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    ring(R, '#B4663F', '#5E2C1C'); g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.strokeStyle = '#3E1A10'; for (let i = 0; i < 9; i++) { g.globalAlpha = .1 + rnd(i) * .1; g.lineWidth = R * .014; g.beginPath(); g.ellipse(R * .1, -R * .2, R * (.2 + i * .12), R * (.3 + i * .13), .5, 0, 7); g.stroke(); } g.restore();
    ring(R * .86, '#D08A5C', '#8A4A2E'); ring(R * .81, full ? '#2E130C' : '#6A3422', full ? '#4A2115' : '#9A5636'); g.save(); g.beginPath(); g.arc(0, 0, R * .81, 0, 7); g.clip(); const r = R * .25, put = [];
    if (full) for (let i = 0; i < 30; i++) { const a = i * 2.4, l = sqrt(i / 30) * R * .72; put.push([cos(a) * l + (rnd(i) - .5) * r * .5, sin(a) * l + (rnd(i + 50) - .5) * r * .5]); } else for (let i = 0; i < min(n, 19); i++) { const a = i * 2.4 + .6, l = i ? sqrt(i / 19) * R * .66 : 0; put.push([cos(a) * l, sin(a) * l]); }
    put.sort((a, b) => a[2] - b[2]).forEach(([a, b], i) => { M.shadow(g, a, b, r, 0, '20,6,2', .9); const s = M.stone(S, c, Math.round(r * d), i % 5, wood), z = s.width / d; g.drawImage(s, a - z / 2, b - z / 2, z, z); });
    const v = g.createRadialGradient(R * .1, R * .14, R * .45, 0, 0, R * .82); v.addColorStop(0, 'rgba(20,6,2,0)'); v.addColorStop(1, 'rgba(20,6,2,.36)'); if (full) { g.fillStyle = v; g.fillRect(-R, -R, R * 2, R * 2); } g.restore();
    g.strokeStyle = 'rgba(255,226,196,.55)'; g.lineWidth = max(1, R * .022); g.beginPath(); g.arc(0, 0, R * .925, 3.4, 5); g.stroke(); g.restore();
  };
  const shade = (g, R, l) => { const q = g.createRadialGradient(R * l, R * l * 1.4, R * .8, R * l, R * l * 1.4, R * 1.16); q.addColorStop(0, 'rgba(24,14,30,.42)'); q.addColorStop(1, 'rgba(24,14,30,0)'); g.fillStyle = q; g.beginPath(); g.arc(R * l, R * l * 1.4, R * 1.16, 0, 7); g.fill(); };

  // Образцы для мастерской: угол настоящей доски и пара настоящих камней.
  const url = new Map(), memo = (k, f) => { if (!url.has(k)) url.set(k, f().toDataURL()); return url.get(k); };
  M.boardThumb = B => memo('b' + B.id, () => { const w = 300, h = 150, c = 44, lip = 14, cv = canvas(w, h), g = cv.getContext('2d'); g.drawImage(M.wood(B, w, h - lip, lip, c), 0, 0, w, h); g.strokeStyle = B.line; for (let i = 0; i < 7; i++) { g.lineWidth = i ? 1.6 : 2.6; g.beginPath(); g.moveTo(34 + i * c, 30); g.lineTo(34 + i * c, h - lip); g.stroke(); } for (let i = 0; i < 3; i++) { g.lineWidth = i ? 1.6 : 2.6; g.beginPath(); g.moveTo(34, 30 + i * c); g.lineTo(w, 30 + i * c); g.stroke(); } return cv; });
  M.stonesThumb = S => memo('s' + S.id, () => { const cv = canvas(300, 150), g = cv.getContext('2d'), B = T.boards.get('kaya'); g.drawImage(M.wood(B, 300, 150, 0, 60), 0, 0); [['B', 104], ['W', 198]].forEach(([c, x], i) => { M.shadow(g, x, 74, 46); const s = M.stone(S, c, 46, i + 1, B.face); g.drawImage(s, x - s.width / 2, 74 - s.height / 2); }); return cv; });
})();
