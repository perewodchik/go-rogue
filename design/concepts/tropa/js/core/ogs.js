// Игра с людьми через online-go.com: вход, соединение, партия. Экранов здесь нет, они в ui/live.js.
// Вход: OAuth2 с PKCE, секрета у приложения нет. Пароль вводят только на сайте OGS, сюда приходит временный ключ.
// Соединение: один WebSocket, сообщения [имя, данные, номер]. Формат описан в github.com/online-go/goban, src/engine/protocol.
(() => {
  const T = window.Tropa, G = window.Go, KEY = 'tropa.ogs', PK = 'tropa.pkce', HOST = (window.TropaKeys?.ogsHost || 'https://online-go.com').replace(/\/$/, '');
  let mem; try { mem = JSON.parse(localStorage.getItem(KEY)); } catch { /* хранилища может не быть */ } mem ||= {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* вход проживёт до перезагрузки */ } };
  const subs = {}, wait = new Map(); let ws = null, jwt = '', num = 0, holds = 0, ping = 0, again = 0, tries = 0, drift = 0, idle = 0, ready = null;

  const O = T.ogs = {
    host: HOST, me: mem.user || null, status: 'off', bots: {},
    get client() { return window.TropaKeys?.ogsClient || mem.client || ''; }, set client(v) { mem.client = v.trim(); keep(); },
    get home() { return new URL('.', location.href.split(/[?#]/)[0]).href; }, // этот адрес указывают при регистрации приложения
    get framed() { try { return window.top !== window.self; } catch { return true; } }, // страница внутри чужой рамки: соединение с OGS там закрыто
    get canLogin() { return !O.framed && location.protocol !== 'file:' && !!window.crypto?.subtle; }, get logged() { return !!mem.token; },
    now: () => Date.now() + drift,
    on(name, f) { (subs[name] ||= new Set()).add(f); return () => subs[name]?.delete(f); },
    rank: r => { if (r == null || isNaN(r)) return ''; return r < 30 ? T.t('{k} кю', { k: Math.ceil(30 - r) }) : T.t('{k} дан', { k: Math.floor(r - 29) }); },
  };
  const say = (name, data) => subs[name]?.forEach(f => f(data)), mood = s => { if (O.status !== s) { O.status = s; say('status', s); } };

  // ---- вход ----
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), rnd = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  O.login = async () => {
    const v = rnd(48), st = rnd(18); sessionStorage.setItem(PK, JSON.stringify({ v, st })); const ch = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    location.href = `${HOST}/oauth2/authorize/?${new URLSearchParams({ client_id: O.client, response_type: 'code', redirect_uri: O.home, scope: 'read write', state: st, code_challenge: ch, code_challenge_method: 'S256' })}`;
  };
  const token = async body => { const r = await fetch(`${HOST}/oauth2/token/`, { method: 'POST', body: new URLSearchParams({ client_id: O.client, ...body }) }), j = await r.json().catch(() => ({})); if (!r.ok || !j.access_token) throw new Error(j.error_description || j.error || T.t('OGS ответил {k}', { k: r.status })); Object.assign(mem, { token: j.access_token, fresh: j.refresh_token, till: Date.now() + (j.expires_in || 3600) * 1e3 }); keep(); };
  O.back = async () => { // вернулись с сайта OGS с кодом в адресе
    const q = new URLSearchParams(location.search); if (!q.get('state') || !(q.get('code') || q.get('error'))) return false; let p; try { p = JSON.parse(sessionStorage.getItem(PK)); } catch { /* нет */ } sessionStorage.removeItem(PK); history.replaceState(null, '', location.pathname + '#play/live');
    if (!p || p.st !== q.get('state')) O.fault = T.t('Вход начали в другом окне. Попробуйте ещё раз.'); else if (q.get('error')) O.fault = T.t('OGS не дал доступ. Можно попробовать ещё раз.'); else try { await token({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: O.home, code_verifier: p.v }); O.fault = ''; } catch (e) { O.fault = T.t('Войти не вышло: {why}', { why: e.message }); } return true;
  };
  O.logout = () => { mem = { client: mem.client }; O.me = null; jwt = ''; keep(); drop(); if (holds) open(); say('status', O.status); };
  O.api = async (path, body, method = body ? 'POST' : 'GET') => {
    if (mem.fresh && mem.till - Date.now() < 864e5) await token({ grant_type: 'refresh_token', refresh_token: mem.fresh }).catch(() => { if (mem.till < Date.now()) O.logout(); });
    const r = await fetch(`${HOST}/api/v1/${path}`, { method, headers: { ...(mem.token && { Authorization: `Bearer ${mem.token}` }), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) }), j = await r.json().catch(() => null);
    if (r.status === 401 && mem.token) O.logout(); if (!r.ok) throw new Error(j?.error || j?.detail || T.t('OGS ответил {k}', { k: r.status })); return j;
  };

  // ---- соединение: живёт, пока кому-то нужно ----
  O.hold = () => { holds++; clearTimeout(idle); if (!ws) open(); let on = true; return () => { if (on) { on = false; if (!--holds) idle = setTimeout(drop, 4000); } }; };
  O.send = (name, data) => { if (ws?.readyState === 1) { ws.send(JSON.stringify([name, data])); return true; } return false; };
  O.ask = (name, data, ms = 9000) => new Promise((ok, no) => { const id = ++num, t = setTimeout(() => { wait.delete(id); no(new Error(T.t('OGS не отвечает'))); }, ms); wait.set(id, (d, e) => { clearTimeout(t); e ? no(new Error(e.message || String(e))) : ok(d); }); if (ws?.readyState === 1) ws.send(JSON.stringify([name, data, id])); else { clearTimeout(t); wait.delete(id); no(new Error(T.t('Нет связи с OGS'))); } });
  // Сервер присылает партию целиком только при входе в неё. Чтобы получить её заново, надо сначала выйти. Из партии выходим, когда её больше никто не смотрит.
  const users = new Map(), inside = new Set(), join = id => { if (inside.has(id)) O.send('game/disconnect', { game_id: id }); if (O.send('game/connect', { game_id: id, chat: false })) inside.add(id); }, use = id => { users.set(id, (users.get(id) || 0) + 1); let on = true; return () => { if (!on) return; on = false; const k = users.get(id) - 1; if (k) return users.set(id, k); users.delete(id); if (inside.delete(id)) O.send('game/disconnect', { game_id: id }); }; };
  O.ready = () => O.status === 'on' ? Promise.resolve() : ready ||= new Promise(r => { const off = O.on('status', s => { if (s === 'on') { off(); ready = null; r(); } }); });
  function drop() { clearInterval(ping); clearTimeout(again); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = null; w.close(); } mood('off'); }
  async function open() {
    clearTimeout(again); mood('wait'); const mine = ws = new (O.Socket || WebSocket)(HOST.replace(/^http/, 'ws'));
    const auth = mem.token ? O.api('ui/config').then(c => { jwt = c.user_jwt || ''; if (c.user && !c.user.anonymous) { O.me = mem.user = { id: c.user.id, name: c.user.username, rank: c.user.ranking }; keep(); } }).catch(e => { O.fault = e.message; }) : Promise.resolve(jwt = '');
    mine.onopen = async () => { await auth; if (ws !== mine) return; tries = 0; inside.clear(); beat(); ping = setInterval(beat, 1e4); try { const u = await O.ask('authenticate', { jwt }); if (O.me && u?.id !== O.me.id) O.fault = T.t('OGS не узнал аккаунт. Выйдите и войдите снова.'); } catch { /* гостю можно смотреть и без ответа */ } if (ws === mine) mood('on'); };
    mine.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (typeof m[0] === 'number') { const f = wait.get(m[0]); wait.delete(m[0]); f?.(m[1], m[2]); } else { if (m[0] === 'net/pong') { const t = Date.now(); drift = m[1].server - (m[1].client + t) / 2; } else if (m[0] === 'active-bots') O.bots = m[1]; say(m[0], m[1]); } };
    mine.onclose = () => { if (ws !== mine) return; clearInterval(ping); ws = null; mood('wait'); if (tries > 1) mood('lost'); again = setTimeout(open, Math.min(2e4, 800 * 2 ** tries++)); };
  }
  const beat = () => O.send('net/ping', { client: Date.now(), drift: Math.round(drift), latency: 0 });

  // ---- поиск соперника ----
  O.find = ({ n, speed, near = 4 }) => { const uuid = crypto.randomUUID(); O.send('automatch/find_match', { uuid, size_speed_options: [{ size: `${n}x${n}`, speed, system: 'fischer' }], lower_rank_diff: near, upper_rank_diff: near, rules: { condition: 'no-preference', value: 'japanese' }, handicap: { condition: 'no-preference', value: 'enabled' } }); let off; const go = new Promise(r => { off = O.on('automatch/start', d => { if (d.uuid === uuid) { off(); r(d.game_id); } }); }); return { go, stop() { off(); O.send('automatch/cancel', { uuid }); } }; };
  const TIME = { blitz: [30, 5, 60], rapid: [180, 10, 600], live: [600, 20, 1800] };
  // Боты сами пишут, какие доски и часы берут. Показываем только тех, кто точно согласится.
  const fits = (list, n) => list === 'all' || list === n || (Array.isArray(list) && (list.includes(n) || list.includes('all')));
  O.botList = (n, speed) => Object.values(O.bots).filter(b => { const c = b.config || {}, s = c[`allowed_${speed}_settings`]?.fischer; return !c.hidden && fits(c.allowed_board_sizes ?? 'all', n) && s && c.allow_unranked !== false; }).map(b => ({ id: b.id, name: b.username, rank: b.ranking })).sort((a, b) => a.rank - b.rank);
  const clamp = (v, r) => r ? Math.min(r[1], Math.max(r[0], v)) : v;
  O.challenge = async (player, { n, speed, name = 'Tropa' }) => { // вызов человеку или боту, без рейтинга
    const f = O.bots[player]?.config?.[`allowed_${speed}_settings`]?.fischer, [a, b, c] = TIME[speed], t = { system: 'fischer', time_control: 'fischer', speed, initial_time: clamp(a, f?.initial_time_range), time_increment: clamp(b, f?.time_increment_range), max_time: clamp(c, f?.max_time_range), pause_on_weekends: false };
    const r = await O.api(`players/${player}/challenge/`, { initialized: false, min_ranking: -1000, max_ranking: 1000, challenger_color: 'automatic', rengo_auto_start: 0, invite_only: false, game: { name, rules: 'japanese', ranked: false, width: n, height: n, handicap: 0, komi_auto: 'automatic', komi: null, disable_analysis: true, initial_state: null, private: false, rengo: false, rengo_casual_mode: false, pause_on_weekends: false, time_control: 'fischer', time_control_parameters: t } });
    const id = typeof r.game === 'object' ? r.game.id : r.game, ch = r.challenge; let stop = () => { };
    const go = new Promise((ok, no) => { const link = () => join(id), leave = use(id), tick = setInterval(() => O.send('challenge/keepalive', { challenge_id: ch, game_id: id }), 1000), offs = [O.on(`game/${id}/gamedata`, () => { end(); setTimeout(leave, 3000); ok(id); }), O.on('status', s => { if (s === 'on') link(); }), O.on('notification', x => { if (x?.type === 'gameOfferRejected' && x.game_id === id) { end(); leave(); no(new Error(x.message || T.t('Соперник отказался'))); } })], end = () => { clearInterval(tick); offs.forEach(f => f()); }; link(); stop = () => { end(); leave(); O.api(`me/challenges/${ch}/`, null, 'DELETE').catch(() => { }); no(null); }; });
    return { go, stop };
  };
  O.player = async name => { const r = await O.api(`players/?username=${encodeURIComponent(name.trim())}`), p = r.results?.find(x => x.username.toLowerCase() === name.trim().toLowerCase()); if (!p) throw new Error(T.t('Такого ника на OGS нет')); return p.id; };
  O.active = async () => ((await O.api('ui/overview')).active_games || []).map(g => { const j = g.json || g; return { id: g.id, n: g.width, square: g.width === g.height, black: g.black?.username, white: g.white?.username, turn: j.clock?.current_player === O.me?.id }; }).filter(g => g.square && g.n <= 19);
  O.watchList = async () => (await O.ask('gamelist/query', { list: 'live', sort_by: 'rank', where: { hide_beginning: true, hide_end: true, rengo: false }, from: 0, limit: 30 })).results.filter(g => g.width === g.height && g.width <= 19 && !g.rengo && !g.private);

  // ---- одна партия ----
  // ev: data (всё заново), move, clock, phase, removed, undo, error. Доску считает сама, экран её только показывает.
  const pairs = s => (s || '').match(/../g) || [];
  O.game = (id, ev) => {
    const free = O.hold(), leave = use(id), g = { id, moves: [], phase: 'play', removed: '', d: null, clock: null, undo: null }, on = (k, f) => O.on(`game/${id}/${k}`, f), link = () => join(id), call = (k, x) => ev[k]?.(x); let slow = 0;
    const color = i => { const m = g.moves[i], d = g.d; if (m?.[3] === 1 || m?.[3] === 2) return m[3]; const h = d.free_handicap_placement ? d.handicap || 0 : 0, first = d.initial_player === 'white' ? 2 : 1; return i < h ? 1 : h > 1 ? ((i - h) % 2 ? 1 : 2) : i % 2 ? 3 - first : first; };
    g.color = color; g.turn = () => color(g.moves.length); g.n = () => g.d.width;
    g.board = (k = g.moves.length) => { const b = new G.Board(g.n()), put = (s, c) => pairs(s).forEach(p => { b.a[T.idxOf(b, p)] = c; }); put(g.d.initial_state?.black, 1); put(g.d.initial_state?.white, 2); for (let i = 0; i < k; i++) O.step(b, g.moves[i], color(i)); return b; };
    g.side = () => { const p = g.d?.players, u = O.me?.id; return !p || !u ? null : p.black.id === u ? 'B' : p.white.id === u ? 'W' : null; };
    const offs = [
      on('gamedata', d => { clearTimeout(slow); g.d = d; g.moves = d.moves || []; g.phase = d.phase; g.removed = d.removed || ''; if (d.clock) g.clock = d.clock; g.undo = null; call('data'); }),
      on('move', d => { if (!g.d) return; if (d.move_number !== g.moves.length + 1) return link(); g.moves.push(d.move); g.undo = null; call('move', { p: O.name(d.move), c: color(g.moves.length - 1) }); }),
      on('clock', d => { g.clock = d; call('clock'); }),
      on('phase', p => { if (p === g.phase) return; g.phase = p; if (p === 'play') g.removed = ''; call('phase'); if (p === 'finished' && !g.d?.outcome) O.api(`games/${id}/`).then(r => { if (g.d && r.outcome) { g.d.outcome = r.outcome; g.d.winner = r.players && (r.black_lost ? g.d.players.white.id : g.d.players.black.id); call('phase'); } }).catch(() => { }); }),
      on('removed_stones', d => { if (typeof d.all_removed === 'string') { g.removed = d.all_removed; call('removed'); } }),
      on('removed_stones_accepted', d => { if (d.stones != null) g.removed = d.stones; g.accepted = d.players; if (d.phase === 'finished') { Object.assign(g.d, { outcome: d.outcome, winner: d.winner, score: d.score }); g.phase = 'finished'; call('phase'); } else call('removed'); }),
      on('undo_requested', d => { g.undo = typeof d === 'object' ? d : { move_number: d }; call('undo'); }), on('undo_canceled', () => { g.undo = null; call('undo'); }), on('undo_accepted', () => { g.undo = null; link(); }), // после отмены позицию присылают целиком
      on('error', t => call('error', String(t))), O.on('status', s => { if (s === 'on') link(); call('status', s); }),
    ];
    if (O.status === 'on') link(); slow = setTimeout(() => { if (!g.d) call('error', T.t('Партия не открывается. Возможно, её закрыли.')); }, 12000);
    const cmd = (k, x) => O.send(`game/${k}`, { game_id: id, ...x });
    Object.assign(g, { link, play: p => cmd('move', { move: p || '..' }), resign: () => cmd('resign'), cancel: () => cmd('cancel'), askUndo: () => cmd('undo/request', { move_number: g.moves.length }), giveUndo: () => cmd('undo/accept', { move_number: g.undo?.move_number ?? g.moves.length }), mark: (stones, removed) => cmd('removed_stones/set', { removed, stones: stones.join('') }), agree: () => cmd('removed_stones/accept', { stones: g.removed, strict_seki_mode: false }), resume: () => cmd('removed_stones/reject'), close() { clearTimeout(slow); offs.forEach(f => f()); leave(); free(); } });
    return g;
  };
  O.name = m => m[0] < 0 ? null : T.pt(m[0], m[1]);
  O.step = (b, m, c) => { const p = O.name(m); if (!p) return b.play(-1, c); const i = T.idxOf(b, p); b.ko = -1; if (b.play(i, c) < 0) { b.a[i] = c; b.moves++; } }; // правила проверил сервер, спорить с ним незачем

  // Сколько осталось на часах: { s секунд, x подпись, low }. who: 'black' или 'white'.
  O.left = (clock, who) => {
    if (!clock) return null; const id = clock[`${who}_player_id`], t = clock[`${who}_time`], paused = clock.pause?.paused ?? !!clock.paused_since, run = clock.current_player === id && !paused && !clock.stone_removal_mode, gone = run && !clock.start_mode ? Math.max(0, (O.now() - clock.last_move) / 1e3) : 0;
    if (clock.start_mode && clock.current_player === id) return { s: Math.max(0, (clock.expiration - O.now()) / 1e3), x: T.t('на первый ход'), run: true };
    if (typeof t === 'number') return { s: run ? Math.max(0, (clock.expiration - O.now()) / 1e3) : Math.max(0, t > 1e11 ? (t - clock.last_move) / 1e3 : t / 1e3), x: '', run }; if (!t) return null;
    if (t.periods != null) { const main = t.thinking_time - gone; if (main > 0) return { s: main, x: T.t('и {p} × {s} с', { p: t.periods, s: Math.round(t.period_time) }), run }; const over = t.thinking_time > 0 ? -main : gone, used = Math.floor(over / t.period_time), n = Math.max(0, t.periods - used); return { s: n ? t.period_time - over % t.period_time : 0, x: n > 1 ? T.t('ещё {n} период|ещё {n} периода|ещё {n} периодов', { n }) : T.t('последний период'), run }; }
    if (t.block_time != null && t.thinking_time - gone <= 0) return { s: Math.max(0, t.block_time - Math.max(0, gone - t.thinking_time)), x: T.t('на {n} ход|на {n} хода|на {n} ходов', { n: t.moves_left }), run };
    return { s: Math.max(0, t.thinking_time - gone), x: '', run };
  };
})();
