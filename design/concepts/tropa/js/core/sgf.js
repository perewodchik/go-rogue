// Запись партии SGF. Понимает файлы из Fox, OGS, KGS, Sabaki. Берёт основную линию, пояснения и ветки пропускает.
(() => {
  const T = window.Tropa, L = { t: (t, v) => ({ t, v }) }; // слова из записи хранятся ключами, переводит их T.phrase при показе
  T.sgf = text => {
    const nodes = []; let i = 0, node = null, depth = 0, skip = 0; const s = String(text), closed = [];
    while (i < s.length) { const c = s[i];
      if (skip) { if (c === '[') { i++; while (i < s.length && s[i] !== ']') i += s[i] === '\\' ? 2 : 1; } else if (c === '(') skip++; else if (c === ')') skip--; i++; continue; }
      if (c === '(') { if (closed[depth]) { skip = 1; i++; continue; } depth++; closed[depth] = false; i++; } // первая ветка это сама партия, остальные мимо
      else if (c === ')') { depth--; closed[depth] = true; i++; if (depth <= 0) break; }
      else if (c === ';') { nodes.push(node = {}); i++; }
      else if (/[A-Za-z]/.test(c) && node) { let k = ''; while (/[A-Za-z]/.test(s[i] || '')) { if (/[A-Z]/.test(s[i])) k += s[i]; i++; } const v = []; for (;;) { while (/\s/.test(s[i] || '')) i++; if (s[i] !== '[') break; i++; let t = ''; while (i < s.length && s[i] !== ']') { if (s[i] === '\\') i++; t += s[i] ?? ''; i++; } i++; v.push(t); } (node[k] ||= []).push(...v); }
      else i++;
    }
    const r = nodes[0]; if (!r) throw new Error(T.t('Это не похоже на запись SGF')); const n = parseInt(r.SZ?.[0] || 19, 10); if (!(n >= 2 && n <= 19) || /:/.test(r.SZ?.[0] || '')) throw new Error(T.t('Доска такого размера не поддерживается'));
    const ok = p => /^[a-s]{2}$/.test(p) && p.charCodeAt(0) - 97 < n && p.charCodeAt(1) - 97 < n, spread = l => (l || []).flatMap(p => { const m = /^([a-s])([a-s]):([a-s])([a-s])$/.exec(p); if (!m) return ok(p) ? [p] : []; const o = []; for (let x = m[1].charCodeAt(0); x <= m[3].charCodeAt(0); x++) for (let y = m[2].charCodeAt(0); y <= m[4].charCodeAt(0); y++) o.push(String.fromCharCode(x, y)); return o.filter(ok); });
    const moves = [], one = k => (r[k]?.[0] || '').trim(); for (const q of nodes) for (const c of ['B', 'W']) if (q[c]) moves.push({ c, p: ok(q[c][0]) ? q[c][0] : null });
    let komi = parseFloat(one('KM').replace(',', '.')); if (isNaN(komi)) komi = null; else if (Math.abs(komi) >= 100) komi /= 100; // Fox пишет 650 вместо 6,5
    if (!moves.length && !r.AB) throw new Error(T.t('В этой записи нет ходов'));
    const rank = x => { const m = /^(\d+)\s*(段|[级級]|[dkDK])/.exec(x); return !m ? x : /[段dD]/.test(m[2]) ? L.t('{k} дан', { k: +m[1] }) : L.t('{k} кю', { k: +m[1] }); };
    return { n, komi, setup: { b: spread(r.AB), w: spread(r.AW) }, moves, black: { name: one('PB') || L.t('Чёрные'), rank: rank(one('BR')) }, white: { name: one('PW') || L.t('Белые'), rank: rank(one('WR')) }, date: one('DT').slice(0, 10), result: result(one('RE')) };
  };
  const result = re => { const m = /^([BW])\+(.*)$/i.exec(re); if (!m) return /^(0|draw|jigo)/i.test(re) ? L.t('Ничья') : ''; const b = m[1].toUpperCase() === 'B', x = m[2].trim(), k = parseFloat(x); if (/^r/i.test(x)) return b ? L.t('Чёрные выиграли, белые сдались') : L.t('Белые выиграли, чёрные сдались'); if (/^t/i.test(x)) return b ? L.t('Чёрные выиграли по времени') : L.t('Белые выиграли по времени'); return !isNaN(k) ? T.sideWon(b, k) : b ? L.t('Чёрные выиграли') : L.t('Белые выиграли'); };
})();
