// Партия с соперником. Ходы даёт T.engine: сейчас это заглушка из core/go.js, позже KataGo, OGS или живой человек.
// Партия хранится как запись ходов: её можно бросить на середине и продолжить, пролистать и разобрать.
(() => {
  const T = window.Tropa, C = window.TropaContent, G = window.Go, { esc, t } = T, L = T.later, V = { B: G.B, W: G.W }, foeOf = c => c === 'B' ? 'W' : 'B';
  // Любой источник ходов реализует один метод. Экран партии не знает, кто за ним стоит.
  T.engine = { move: (board, color, { komi, style, ms = 1500 }) => G.think(board, V[color], komi, G.STYLES[style] || style, ms) };
  const DEEP = { ...G.STYLES.fumi, n: 40000, slack: 0 }; // подсказки и разбор считает не соперник; меньше секунды на ход давать нельзя, ответ начинает скакать
  const HELP = () => [['tea', t('Чай'), t('Показать ход')], ['sand', t('Песок'), t('Ход назад')], ['fan', t('Веер'), t('Оценить счёт')]], FULL = 3;
  const ico = {
    tea: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13h17v6a7 7 0 01-7 7h-3a7 7 0 01-7-7zM22 15h2.5a3.5 3.5 0 010 7H21M10 8c0-2 2-2 2-4M16 8c0-2 2-2 2-4"/></svg>',
    sand: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h16M8 28h16M10 4c0 7 5 8 5 12s-5 5-5 12M22 4c0 7-5 8-5 12s5 5 5 12"/></svg>',
    fan: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 26L3 13a18.5 18.5 0 0126 0zM16 26l-5-17M16 26l5-17"/></svg>',
  };
  const line = (who, ev) => { const l = C.lines[who]?.[ev]; return l?.length ? t(l[Math.random() * l.length | 0]) : ''; };
  const libsOf = (b, i) => [...new Set(b.group(i).st.flatMap(q => b.d.map(d => q + d)).filter(q => b.a[q] === 0))];

  // ---- короткие объяснения: что делает ход ----
  function why(b, i, c) {
    const v = V[c], o = 3 - v, z1 = b.copy(), cap = z1.cap[v]; if (z1.play(i, v) < 0) return ''; const took = z1.cap[v] - cap, near = b.d.map(d => i + d), own = near.filter(j => b.a[j] === v), opp = near.filter(j => b.a[j] === o), groups = l => new Set(l.map(j => Math.min(...b.group(j).st))).size;
    if (took) return t('Этот ход снимает {n} камень.|Этот ход снимает {n} камня.|Этот ход снимает {n} камней.', { n: took });
    if (own.some(j => b.libs(j, 2) === 1) && z1.libs(i, 2) > 1) return t('Этот ход спасает камни из атари.');
    if (opp.some(j => z1.a[j] === o && z1.libs(j, 2) === 1)) return t('Этот ход ставит чужие камни в атари.');
    const z = b.copy(), was = z.cap[o]; if (z.play(i, o) >= 0) { if (z.cap[o] > was) return t('Если сюда пойдёт соперник, он снимет ваши камни.'); if (own.some(j => z.a[j] === v && z.libs(j, 2) === 1)) return t('Если сюда пойдёт соперник, ваши камни попадут в атари.'); }
    if (groups(own) > 1) return t('Этот ход соединяет ваши камни.'); if (groups(opp) > 1) return t('Этот ход разрезает чужие камни.');
    const [x, y] = b.xy(i); if (!b.points().some(p => { const [u, w] = b.xy(p); return b.a[p] && Math.abs(u - x) + Math.abs(w - y) < 3; })) return t('Здесь больше всего свободного места.');
    return opp.length ? t('Этот ход прижимает чужие камни и закрывает границу.') : t('Этот ход расширяет ваше место.');
  }
  // В партии до первого захвата важны только атари: снять чужое или спасти своё.
  function sharp(b, v) {
    let save = -1; for (const p of b.points()) { if (!b.a[p] || b.libs(p, 2) !== 1) continue; const l = libsOf(b, p)[0]; if (b.a[p] !== v) { if (b.copy().play(l, v) >= 0) return { m: l, take: 1 }; } else { const t = b.copy(); if (t.play(l, v) >= 0 && t.libs(l, 2) > 1) save = l; } } return save < 0 ? null : { m: save };
  }

  // ---- вход: шаг тропы, позиция, свободная партия, незаконченная партия ----
  const KEEP = ['id', 'foe', 'n', 'komi', 'scene', 'theme', 'first', 'boss', 'free', 'pos', 't', 'color', 'handicap'], open = id => { const o = T.state.open[id]; return o?.log?.length ? o : null; };
  T.openGames = () => Object.values(T.state.open).filter(o => o.log?.length); T.unfinished = open;
  T.startDuel = s => match({ ...s, foe: s.duel, scene: s.d.scene, theme: s.d.id }, open(s.id));
  T.startPos = i => { const p = C.drills[i], d = T.districts.find(x => x.stage === p.stage) || T.here(), foe = p.stage ? 'toma' : 'mika', id = 'pos-' + i; match({ id, pos: p, foe, komi: 6.5, scene: d.scene, theme: d.id, t: p.title }, open(id)); };
  T.startFree = o => match({ id: 'free', free: true, scene: T.here().scene, theme: T.here().id, ...o });
  T.resumeGame = id => { const o = open(id), s = T.step(id); if (o) return s ? T.startDuel(s) : match(o.D, o); };

  async function match(D, saved) {
    const f = D.foe, P = T.people[f], who = t(P.name), api = T.openTable({ scene: D.scene, theme: D.theme, label: D.free || D.pos ? t('Выйти') : t('На тропу') }), desk = api.table, n = D.n || 9, style = { ...G.STYLES[f] || G.STYLES.nao }, rec = T.state.beat[D.id] ||= { w: 0, l: 0 };
    api.sheet.classList.add('duel'); if (f === 'nao') style.n = 260 + 90 * Object.values(T.state.beat).reduce((a, r) => a + r.w, 0);
    const me = D.pos ? D.pos.side : D.color || 'B', opp = foeOf(me), ho = saved ? saved.ho : D.pos || D.first ? 0 : D.free ? D.handicap || 0 : rec.h || 0, komi = ho ? .5 : D.komi ?? 6.5, lead = D.pos ? D.pos.turn : ho > 1 ? 'W' : 'B'; // фора 1: чёрные ходят первыми, камней на доске нет
    const setup = D.pos ? { b: D.pos.black, w: D.pos.white } : { b: T.handicap(n, ho), w: [] };
    let log = saved ? saved.log.map(m => ({ ...m })) : [], help = saved ? saved.help : D.boss ? null : D.first ? { tea: 3, sand: 3 } : { tea: 3, sand: 3, fan: 3 };
    const at = k => { const b = T.boardFrom({ n, ...setup }); log.slice(0, k).forEach(m => b.play(m.p ? T.idxOf(b, m.p) : -1, V[m.c])); return b; }, tail = k => log[k - 1]?.p || null;
    let b = at(log.length), c = log.length ? foeOf(log.at(-1).c) : lead, win = log.findLast(m => m.w != null)?.w ?? .5, over = null, menu = false, tool = null, tip = saved ? t('Продолжаем с хода {k}.', { k: log.length + 1 }) : '', say = saved ? '' : line(f, ho && me === 'B' ? 'handicap' : 'greet') || t('Прошу.'), told = null, dispute = 0;
    const keep = () => { const o = T.state.open; delete o[D.id]; if (log.length && !over) { o[D.id] = { D: Object.fromEntries(KEEP.filter(k => D[k] !== undefined).map(k => [k, D[k]])), ho, log, help }; const ids = Object.keys(o); if (ids.length > 6) delete o[ids[0]]; } T.save(); };
    const add = (p, col) => { log.push({ c: col, p }); }, show = () => { desk.fromBoard(b, tail(log.length)); };
    desk.setView({ n, x0: 0, y0: 0, x1: n - 1, y1: n - 1 }); show(); desk.seats(me);
    // Условия стоят отдельной строкой под портретом и никогда на него не заходят.
    const goal = () => D.first ? [t('Побеждает тот, кто первым снимет камень')] : D.pos ? [T.phrase(D.pos.goal)] : [D.boss && t('Побед {w} из 2', { w: Math.min(rec.w, 2) }), D.boss && t('Без подсказок'), ho === 1 ? t('Фора 1, без камней') : ho ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: ho }) : '', t('Коми {k}', { k: T.num(komi) })].filter(Boolean);
    const head = (sub = goal()) => `<figure class="foe" style="--c:${P.color}"><div class="mug"><img src="${T.img(P.img)}" alt=""></div><figcaption><b>${esc(who)}</b><span class="cond">${[sub].flat().filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</span></figcaption></figure>`;
    // Дощечка игрока: чей камень, чей ход, кто спасовал, сколько камней снял.
    const cup = (col, k) => { const on = c === col && !over, last = log.at(-1), state = on ? k ? t('думает') : t('ваш ход') : last && !last.p && last.c === col ? t('пас') : '', got = b.cap[V[col]]; return `<div class="cup ${on ? 'on' : ''}"><i class="dotst ${col}"></i><span>${k ? esc(who) : esc(t('Вы'))}<small>${esc(state)}</small></span><b aria-label="${esc(t('Снято камней: {k}', { k: got }))}" title="${esc(t('Снято камней: {k}', { k: got }))}"><i class="dotst ${foeOf(col)}"></i>${got}</b></div>`; };
    const pips = k => `<i aria-hidden="true">${Array.from({ length: FULL }, (_, i) => `<b class="${i < k ? '' : 'gone'}"></b>`).join('')}</i>`;
    // Одно место под портретом: подсказка без хвостика, реплика соперника с хвостиком или чей ход. Строки ниже стоят на своих местах, растёт и сжимается только портрет.
    const card = (busy = c !== me) => { if (api.dead) return; const line1 = menu ? t('Сдаться? Партия запишется как поражение.') : tip || say || (busy ? t('{foe} думает…', { foe: who }) : log.length ? t('Ход {k}. Ваша очередь.', { k: log.length + 1 }) : t('Поставьте камень на любое пересечение линий.'));
      api.sheet.classList.toggle('busy', busy); api.sheet.innerHTML = `${head()}<p class="bubble ${menu || tip ? 'tip' : say ? '' : 'idle'}">${esc(line1)}</p><div class="cups">${cup(opp, 1)}${cup(me, 0)}</div>${help ? `<div class="helps">${HELP().filter(([k]) => k in help).map(([k, a, h]) => { const no = !help[k] || (k === 'sand' && !log.some(m => m.c === me)); return `<button data-x="${k}" class="${no ? 'off' : ''}" ${busy || no ? 'disabled' : ''}>${ico[k]}<b>${esc(a)}</b><small>${esc(h)}</small>${pips(help[k])}</button>`; }).join('')}</div>` : ''}<div class="end two">${menu ? `<button class="alt" data-x="stay">${esc(t('Играть дальше'))}</button><button class="go" data-x="flag">${esc(t('Сдаться'))}</button>` : `<button class="alt" data-x="pass" ${busy ? 'disabled' : ''}>${esc(t('Пас'))}</button><button class="alt" data-x="menu">${esc(t('Сдаться'))}</button>`}</div>`; };
    const controls = () => { api.sheet.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; if (x === 'menu' || x === 'stay') { menu = x === 'menu'; return card(); } if (x === 'flag') { over = { by: 'flag' }; tool = 'flag'; return desk.cancel(); } if (c === me) { tool = x; desk.cancel(); } }; }; controls();

    // ---- конец партии: мёртвые камни отмечаем вместе ----
    const tally = dead => { const k = b.copy(); dead.forEach(p => { k.a[T.idxOf(k, p)] = 0; }); const own = k.area(), r = { B: { land: 0, st: 0, komi: 0 }, W: { land: 0, st: 0, komi }, terr: { B: [], W: [] } }; for (const p of b.points()) { const o = own[p] === 1 ? 'B' : own[p] === 2 ? 'W' : null; if (!o) continue; if (k.a[p]) r[o].st++; else { r[o].land++; r.terr[o].push(T.nameOf(b, p)); } } for (const o of ['B', 'W']) r[o].all = r[o].land + r[o].st + r[o].komi; return r; };
    const table = s => `<table class="tally"><thead><tr><td></td><th>${esc(t('Территория'))}</th><th>${esc(t('Камни'))}</th><th>${esc(t('Коми'))}</th><th>${esc(t('Всего'))}</th></tr></thead><tbody>${[me, opp].map(o => `<tr><th><i class="dotst ${o}"></i>${esc(o === me ? t('Вы') : who)}</th><td>${s[o].land}</td><td>${s[o].st}</td><td>${T.num(s[o].komi)}</td><td>${T.num(s[o].all)}</td></tr>`).join('')}</tbody></table>`;
    async function count() { // вернёт счёт или null, если решили доиграть
      api.sheet.classList.remove('busy'); T.sheet(api, { top: head(), title: t('Считаем вместе'), body: t('Ищу камни, которым не спастись.') }); await T.sleep(60); const guess = G.settle(b, V[c], 500).dead.map(i => T.nameOf(b, i)); let dead = new Set(guess);
      for (;;) {
        if (api.dead) return null; const s = tally(dead), odd = !dispute && (dead.size !== guess.length || guess.some(p => !dead.has(p))); desk.marks([...dead].map(p => ({ p, kind: 'x' }))); desk.territory({ B: s.terr.B.filter(p => !dead.has(p)), W: s.terr.W.filter(p => !dead.has(p)) });
        const pick = T.sheet(api, { top: head(), title: odd ? t('Доиграем и проверим?') : t('Считаем вместе'), body: odd ? t('{foe} видит это иначе. Сыграйте с этого места, и станет ясно.', { foe: who }) : dead.size ? t('Крестиком отмечены мёртвые камни, сейчас их снимут. Не согласны? Нажмите на группу.') : t('Мёртвых камней нет. Если это не так, нажмите на группу.'), foot: table(s), go: odd ? t('Играть дальше') : t('Всё верно'), alt: odd ? t('Вернуть отметки') : t('Играть дальше') });
        const a = await Promise.race([pick, desk.ask(null).then(p => ({ p }))]); if (api.dead) return null; if (typeof a === 'string') desk.cancel();
        if (a.p) { if (!desk.st.has(a.p)) continue; const g = b.group(T.idxOf(b, a.p)).st.map(i => T.nameOf(b, i)), off = dead.has(a.p); g.forEach(p => off ? dead.delete(p) : dead.add(p)); T.clack(.4); continue; }
        if (a === 'go' && !odd) { if (dead.size) { desk.marks([]); await desk.lift([...dead]); if (api.dead) return null; } desk.marks([]); desk.territory(s.terr); return s; }
        if (a === 'alt' && odd) { dead = new Set(guess); continue; }
        if (odd) dispute = 1; desk.marks([]); desk.territory(null); show(); return null; // второй раз соперник уже не спорит
      }
    }

    while (!over && !api.dead) {
      if (b.passes >= 2) { const s = await count(); if (api.dead) return; if (s) { over = { by: 'count', s }; break; } b.passes = 0; c = me; tip = t('Играем дальше. Ваш ход.'); say = ''; controls(); continue; }
      if (c === me) {
        tool = null; card(); const p = await desk.ask(me); if (api.dead) return; if (over) break;
        if (tool === 'sand') { while (log.length && log.pop().c !== me); help.sand--; b = at(log.length); show(); say = line(f, 'undo'); tip = ''; menu = false; keep(); continue; }
        if (tool === 'tea') { // одна и та же позиция даёт один и тот же совет и вторую чашку не тратит
          const key = b.a.join(''); if (told?.key !== key) { tip = t('Чай остывает. Думаем…'); card(true); const s = D.first && sharp(b, V[me]), r = s || await T.engine.move(b, me, { komi, style: DEEP, ms: 1700 }); if (api.dead) return; if (over) break; help.tea--; told = { key, m: r.m, text: r.m >= 0 ? why(b, r.m, me) : '' }; keep(); }
          tip = told.m >= 0 ? t('Попробуйте сюда. {why}', { why: told.text }) : t('Больших ходов не осталось. Можно пасовать.'); if (told.m >= 0) desk.marks([{ p: T.nameOf(b, told.m), kind: 'ring' }]); continue;
        }
        if (tool === 'fan') { if (b.moves < n * 1.4 && !D.pos) { tip = t('Пока рано считать: границ ещё нет.'); continue; } help.fan--; const a = G.settle(b, V.B, 220), d2 = G.settle(b, V.W, 220), d = ((a.black - a.white + d2.black - d2.white) / 2 - komi) * (me === 'B' ? 1 : -1), k = Math.round(Math.abs(d)); tip = k < 4 ? t('Сейчас почти поровну.') : d > 0 ? t('Вы впереди примерно на {n} очко.|Вы впереди примерно на {n} очка.|Вы впереди примерно на {n} очков.', { n: k }) : t('Соперник впереди примерно на {n} очко.|Соперник впереди примерно на {n} очка.|Соперник впереди примерно на {n} очков.', { n: k }); keep(); continue; }
        if (tool === 'pass') { b.play(-1, V[me]); add(null, me); desk.fromBoard(b); tip = say = ''; menu = false; c = opp; keep(); continue; }
        if (!p || desk.st.has(p)) continue; const i = T.idxOf(b, p); if (b.copy().play(i, V[me]) < 0) { tip = i === b.ko ? t('Это ко: сразу брать обратно нельзя. Сходите в другое место.') : t('Сюда нельзя: у камня не будет дыханий.'); T.clack(.2); continue; }
        desk.marks([]); say = tip = ''; menu = false; add(p, me); const k = await desk.put(p, me); if (api.dead) return keep(); keep(); if (k > 0) { say = line(f, 'captured'); if (D.first) { over = { by: 'first', won: true }; break; } } c = opp;
      } else {
        card(); const t0 = performance.now(), quick = D.first && sharp(b, V[opp]); let r = quick && Math.random() < .88 ? { m: quick.m, win: .5, list: [] } : await T.engine.move(b, opp, { komi, style, ms: n > 9 ? 2400 : 1400 }); if (api.dead) return; if (over) break;
        const mine = 1 - r.win, prev = log.at(-1); if (prev && prev.c === me && !D.first) { prev.drop = win - mine; prev.w = mine; } win = mine;
        const near = r.list.length > 1 ? r.list[1].n / Math.max(1, r.list[0].n) : 0; await T.sleep(Math.max(0, 420 + near * 500 - (performance.now() - t0))); if (api.dead) return; if (over) break; // трудный ход дольше
        let stop = r.m < 0; if (!stop && !D.first && (b.passes || (b.moves + (D.pos ? 12 : 0) > n * 3.7 && G.calm(b)))) { // пасовать можно, только если лишний ход уже ничего не даёт
          const best = await T.engine.move(b, opp, { komi, style: DEEP, ms: 420 }), z = b.copy(); z.play(-1, V[opp]); const idle = await T.engine.move(z, me, { komi, style: DEEP, ms: 420 }); if (api.dead) return; if (over) break; stop = best.m < 0 || best.win - (1 - idle.win) < .08; if (!stop) r = best; }
        if (stop) { b.play(-1, V[opp]); add(null, opp); desk.fromBoard(b); c = me; menu = false; say = ''; keep(); if (b.passes < 2) tip = t('{foe} пасует. Если выгодных ходов нет, пасуйте тоже.', { foe: who }); continue; }
        if (r.win < .04 && b.moves > n * 3.3 && !D.first && f !== 'mika') { over = { by: 'resign', won: true }; break; }
        const p = T.nameOf(b, r.m), pre = b.copy(); desk.marks([]); add(p, opp); const k = await desk.put(p, opp); if (api.dead) return keep(); keep(); let ev = null;
        if (k > 0) { ev = 'capture'; if (D.first) { say = line(f, ev); over = { by: 'first', won: false }; break; } } else if (b.d.some(q => b.a[r.m + q] === V[me] && b.libs(r.m + q, 2) === 1)) ev = 'atari'; else if (b.d.some(q => pre.a[r.m + q] === V[opp] && pre.libs(r.m + q, 2) === 1) && b.libs(r.m, 2) > 1) ev = 'saved'; else if (near > .7 && Math.random() < .12) ev = 'think'; else if (Math.random() < .06) ev = r.win > .65 ? 'lead' : r.win < .35 ? 'behind' : null;
        if (ev && (k > 0 || Math.random() < .55)) say = line(f, ev); c = me;
      }
    }
    if (api.dead) return; delete T.state.open[D.id]; api.sheet.classList.remove('busy');

    // ---- итог ----
    const s = over.s, diff = s ? Math.abs(s[me].all - s[opp].all) : 0; if (s) over.won = s[me].all > s[opp].all; over.won = !!over.won; const tie = !!s && !diff;
    const sum = s ? L.t('Вы {a}, {foe} {b}', { a: s[me].all, foe: P.name, b: s[opp].all }) : over.by === 'flag' ? L.t('Вы сдались') : over.by === 'resign' ? L.t('{foe} сдаётся', { foe: P.name }) : over.won ? L.t('Первый камень снят, и он ваш') : L.t('{foe} снимает камень раньше', { foe: P.name });
    const brief = tie ? t('Поровну') : !s ? T.phrase(sum) : over.won ? t('Больше на {k} очко|Больше на {k} очка|Больше на {k} очков', { n: diff, k: T.num(diff) }) : t('Меньше на {k} очко|Меньше на {k} очка|Меньше на {k} очков', { n: diff, k: T.num(diff) });
    if (!tie) rec[over.won ? 'w' : 'l']++;
    let turn = ''; if (!D.free && !D.pos && !D.first && !tie) { // три результата подряд меняют фору на одну ступень. Фора 1 это первый ход без коми, на первой улице коми и так 0,5, поэтому там сразу 2
      const step1 = (D.komi ?? 6.5) > .5, max = Math.min(5, G.maxHandicap(n)); rec.s = over.won ? Math.max(0, rec.s || 0) + 1 : Math.min(0, rec.s || 0) - 1; const h = rec.h || 0;
      if (rec.s <= -3 && h < max) { rec.h = h ? h + 1 : step1 ? 1 : 2; rec.s = 0; turn = rec.h === 1 ? t('Три поражения подряд: в следующей партии коми будет всего {k}.', { k: T.num(.5) }) : t('Три поражения подряд: в следующей партии у вас фора {n} камень.|Три поражения подряд: в следующей партии у вас фора {n} камня.|Три поражения подряд: в следующей партии у вас фора {n} камней.', { n: rec.h }); }
      else if (rec.s >= 3 && h) { rec.h = h === 2 && !step1 ? 0 : h - 1; rec.s = 0; turn = rec.h > 1 ? t('Три победы подряд: фора теперь {n} камень.|Три победы подряд: фора теперь {n} камня.|Три победы подряд: фора теперь {n} камней.', { n: rec.h }) : rec.h ? t('Три победы подряд: дальше без камней форы, коми {k}.', { k: T.num(.5) }) : t('Три победы подряд: дальше без форы.'); } }
    T.emit('game', { kind: 'bot', foe: f, won: over.won, sum, n, me, at: Date.now(), rec: { komi, me, setup, log: log.map(m => [m.c, m.p || null]) } }); if (/^pos-\d+$/.test(D.id)) T.emit('pos', { i: +D.id.slice(4), won: over.won });
    const cleared = D.pos ? over.won : D.boss ? rec.w >= 2 : true, fresh = !D.free && !D.pos && !T.isDone(D.id); if (cleared && !D.free) { T.state.done[D.id] = 1; if (fresh) T.justDone = D.id; }
    const note = D.free || D.pos ? null : T.nextNote(P.name); if (note) T.state.notes.push(note.t); T.save();
    const signed = D.boss && cleared && fresh, title = signed ? t('{foe} ставит подпись', { foe: who }) : tie ? t('Ничья') : over.won ? t('Победа') : t('Не в этот раз'), last = line(f, over.won ? 'lose' : 'win'), done = b.copy(), end = desk.lastP, top = `${head(brief)}<p class="bubble over">${esc(last)}</p>`; T.sheet(api, { top, title }); if (over.won) T.cheer(api);
    let keys = D.first ? [] : null; const job = keys ? null : moments(api, log, at, me, opp, komi).then(k => { keys = k; return 'ready'; }); // важные места досчитываются, пока человек читает итог
    const more = D.boss && !cleared; // серия с хозяином доски не закончена: главное действие это следующая партия
    for (;;) {
      const worst = keys?.length ? keys.reduce((a, k) => k.loss > a.loss ? k : a) : null, sheet = T.sheet(api, { top, title, body: [more ? t('Побед {w} из 2. Для подписи нужны две.', { w: rec.w }) : '', worst && !over.won ? t('Перелом случился на ходу {k}.', { k: worst.i + 1 }) : '', turn].filter(Boolean).join(' '),
        foot: `${s ? table(s) : ''}<div class="extras">${note ? `<button class="slip" data-v="note"><b>${esc(t(note.t))}</b><span>${esc(t('Записка для книги. Прочитать'))}</span></button>` : ''}${keys?.length ? `<button class="alt" data-v="look">${esc(t('Разобрать {n} важный ход|Разобрать {n} важных хода|Разобрать {n} важных ходов', { n: keys.length }))}</button>` : keys ? '' : `<button class="alt" disabled>${esc(t('Ищу важные ходы…'))}</button>`}</div>`, go: more ? t('Ещё партию') : cleared ? t('Дальше') : t('На тропу'), alt: more ? t('На тропу') : t('Ещё партию') }), a = await (keys ? sheet : Promise.race([sheet, job])); if (api.dead) return; if (a === 'ready') continue;
      if (a === 'note') { api.close('trail'); return T.openPage(note.t); }
      if (a === 'look') { if (await review(api, keys, { log, at, me, opp, komi, D, n, f, head }) === 'again' || api.dead) return; desk.fromBoard(done, end && done.a[T.idxOf(done, end)] ? end : null); if (s) desk.territory(s.terr); continue; }
      if ((a === 'alt') !== !!more) { api.close(); return match(D); } return api.close(D.free || D.pos ? undefined : 'trail');
    }
  }

  // ---- разбор: не больше трёх мест, где партия заметно изменилась ----
  async function moments(api, log, at, me, opp, komi) {
    const out = []; for (const h of log.map((m, i) => ({ ...m, i })).filter(m => m.c === me && m.p && m.i > 3 && m.drop > .06).sort((a, b) => b.drop - a.drop).slice(0, 4)) {
      const b = at(h.i), r = await T.engine.move(b, me, { komi, style: DEEP, ms: 1100 }), z = b.copy(); if (api.dead) return []; if (r.m < 0 || T.nameOf(b, r.m) === h.p || z.play(T.idxOf(z, h.p), V[me]) < 0) continue; const a = await T.engine.move(z, opp, { komi, style: DEEP, ms: 800 }), loss = r.win - (1 - a.win); if (api.dead) return []; if (loss > .1) out.push({ ...h, loss, top: r.win, best: T.nameOf(b, r.m), also: r.list.filter(x => x.m >= 0 && x.n > r.list[0].n * .3).map(x => T.nameOf(b, x.m)) });
    } return out.sort((a, b) => b.loss - a.loss).slice(0, 3).sort((a, b) => a.i - b.i);
  }
  async function review(api, keys, { log, at, me, opp, komi, D, n, f, head }) {
    const desk = api.table, prev = i => log[i - 1]?.p; for (let i = 0; i < keys.length; i++) {
      const h = keys[i], top = head(t('Важное место {i} из {n}', { i: i + 1, n: keys.length })), title = t('Ход {k}', { k: h.i + 1 }), b0 = at(h.i), next = log[h.i + 1]; desk.fromBoard(at(h.i), prev(h.i)); desk.marks([{ p: h.p, kind: 'x' }]);
      const z = at(h.i + 1), was = z.cap[V[opp]]; if (next?.p) z.play(T.idxOf(z, next.p), V[opp]); const lost = z.cap[V[opp]] - was;
      T.sheet(api, { top, title, body: lost ? t('Вы сходили в крестик, и соперник сразу снял {n} камень. Найдите ход лучше.|Вы сходили в крестик, и соперник сразу снял {n} камня. Найдите ход лучше.|Вы сходили в крестик, и соперник сразу снял {n} камней. Найдите ход лучше.', { n: lost }) : t('Вы сходили в крестик, и стало хуже. Найдите ход лучше.'), act: me === 'B' ? t('Ход чёрных') : t('Ход белых'), stone: me }); let p; do { p = await desk.ask(me); if (api.dead) return; } while (!p || desk.st.has(p) || b0.copy().play(T.idxOf(b0, p), V[me]) < 0);
      desk.marks([]); await desk.put(p, me); if (api.dead) return; let good = p === h.best ? 2 : h.also.includes(p) ? 1 : 0; if (!good && p !== h.p) { T.sheet(api, { top, title, body: t('Смотрим ваш вариант…') }); const a = await T.engine.move(desk.board, opp, { komi, style: DEEP, ms: 900 }); if (api.dead) return; if (1 - a.win > h.top - .07) good = 1; }
      T.sheet(api, { top, title: good === 2 ? t('Да, сюда') : good ? t('Тоже хорошо') : t('Есть место лучше'), body: good === 2 ? t('Смотрите, как это могло пойти дальше.') : t('Вот ещё один путь и его продолжение.') }); await T.sleep(good === 2 ? 500 : 900); if (api.dead) return;
      desk.fromBoard(at(h.i)); let m = h.best, who = me; const nums = []; for (let k = 0; k < 4; k++) { await desk.put(m, who); if (api.dead) return; nums.push({ p: m, kind: 'text', text: k + 1 }); desk.marks(nums.filter(x => desk.st.has(x.p))); who = foeOf(who); if (k < 3) { const r = await T.engine.move(desk.board, who, { komi, style: DEEP, ms: 600 }); if (api.dead) return; if (r.m < 0) break; m = T.nameOf(desk.board, r.m); await T.sleep(260); } }
      const a = await T.sheet(api, { top, title: good === 2 ? t('Да, сюда') : good ? t('Тоже хорошо') : t('Лучше ход 1'), body: why(b0, T.idxOf(b0, h.best), me), note: t('Цифры показывают возможное продолжение.'), go: i < keys.length - 1 ? t('Следующий') : t('К итогу'), alt: t('Сыграть отсюда') }); if (api.dead) return;
      if (a === 'alt') { const side = v => b0.points().filter(x => b0.a[x] === v).map(x => T.nameOf(b0, x)); T.startFree({ foe: f, n, komi, scene: D.scene, theme: D.theme, pos: { side: me, turn: me, black: side(1), white: side(2), goal: L.t('Ход {k} из прошлой партии', { k: h.i + 1 }) } }); return 'again'; }
    }
  }

  // ---- сыгранная партия: пролистать. Понимает и старые записи, где ход лежит одной строкой ----
  T.openGame = g => { const r = g.rec; if (!r) return; const mine = { name: T.user?.name || t(T.state.hero.name) }, foe = { name: g.who || (T.people[g.foe] ? t(T.people[g.foe].name) : t('Соперник')) }, b = r.black || (r.me === 'W' ? foe : mine), w = r.white || (r.me === 'W' ? mine : foe);
    return T.startRecord({ n: g.n, komi: r.komi, setup: { b: r.setup?.b || [], w: r.setup?.w || [] }, moves: (r.log || []).map(m => typeof m === 'string' ? { c: m[0], p: m.slice(1) || null } : { c: m[0], p: m[1] || null }), black: b, white: w, me: r.me, result: g.sum, date: '', url: g.url }, 0, null); };
})();
