import { T, U, View, Painter, Cloud, PW, G, CE } from './gfx.js';
import { buildWorld, PLACES, LIFE, PANEL_NAMES } from './world.js';
import { mon } from './figures.js';
import { Byobu } from './byobu.js';
import { Table } from './table.js';
import { Play } from './play.js';
import { Sound } from './sound.js';
import { openJournal, figureFrom, JOURNAL_CSS } from './journal.js';
import { ROUTE, NEXT, STEPS, FOES } from './route.js';
import { think, STYLES } from './go.js';
import data from './data.json';

const $ = (s, r = document) => r.querySelector(s), ui = $('#ui'), cv = $('#c'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (h, p = ui) => { const t = document.createElement('template'); t.innerHTML = h.trim(); const n = t.content.firstChild; p?.append(n); return n; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
document.head.append(el(`<style>${JOURNAL_CSS}</style>`, null));

{ // бумага и дерево рисуются один раз и служат фоном
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return `url(${c.toDataURL('image/jpeg', .86)})`; }, r = Math.random;
  document.documentElement.style.setProperty('--washi', tex(420, 420, c => { c.fillStyle = '#efe3c8'; c.fillRect(0, 0, 420, 420); for (let i = 0; i < 900; i++) { c.strokeStyle = r() < .6 ? `rgba(255,250,236,${r() * .5})` : `rgba(140,108,70,${r() * .16})`; c.lineWidth = .4 + r(); const x = r() * 420, y = r() * 420, a = r() * 6.3, l = 8 + r() * 30; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .6) * l * 1.7, y + Math.sin(a + .6) * l * 1.7); c.stroke(); } }));
  document.documentElement.style.setProperty('--wood', tex(420, 120, c => { c.fillStyle = '#5d3d28'; c.fillRect(0, 0, 420, 120); for (let y = -20; y < 140; y += 2.4) { c.strokeStyle = r() < .5 ? `rgba(30,17,10,${.1 + r() * .32})` : `rgba(168,120,78,${r() * .26})`; c.lineWidth = .6 + r() * 1.8; c.beginPath(); for (let x = -10; x <= 430; x += 14) { const k = y + Math.sin(x * .012 + 1) * 9 + 12 * Math.exp(-(((x - 290) / 60) ** 2)) * Math.sign(y - 56); x < 0 ? c.moveTo(x, k) : c.lineTo(x, k); } c.stroke(); } }));
}
// ---- память ----
const KEY = 'gold-clouds-1' + location.hash, // #имя заводит отдельное сохранение
   blank = () => ({ done: {}, beat: {}, notes: [], knots: [], seen: 0 }); let S = blank(); try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { } const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const lessonOf = id => data.lessons.find(l => l.id === id), nextStep = () => STEPS.find(s => !S.done[s.id]) || null, titleOf = s => s.title || lessonOf(s.lesson).t;
Object.defineProperties(S, { life: { get() { return LIFE.filter(l => S.done[l[0]]).map(l => l[4]); }, enumerable: false }, wins: { get() { const w = {}; for (const s of STEPS) if (s.duel && S.beat[s.key]?.w) w[s.actor] = (w[s.actor] || 0) + S.beat[s.key].w; return w; }, enumerable: false } });

// ---- мир ----
const P = new Painter(cv), scene = new T.Scene(), W = buildWorld(scene), V = new View(), by = new Byobu(P), table = new Table(P); W.setClouds([...ROUTE, ...NEXT]);
const lobeOf = {}; { const c = {}; for (const r of [...ROUTE, ...NEXT]) for (const id of r.lessons || []) { const n = c[r.place] = (c[r.place] || 0) + 1; lobeOf[id] = [r.place, n + (PLACES[r.place].house ? 1 : 0)]; } }
const first = p => STEPS.findIndex(s => s.place === p), isOpen = p => { const i = first(p), n = STEPS.indexOf(nextStep()); return i >= 0 && (n < 0 || i <= n); };
function dress(snap) { // облака и жители по пройденному
  for (const k of Object.keys(PLACES)) { if (PLACES[k].pan) continue; const c = W.clouds[k], open = isOpen(k); if (PLACES[k].house) { c.part(0, !open); c.part(1, !open); } else c.part(0, !open); if (snap) c.snap(); }
  for (const [id, [p, i]] of Object.entries(lobeOf)) { if (!PLACES[p].pan) W.clouds[p].part(i, !S.done[id]); if (snap) W.clouds[p].snap(); }
  for (const l of LIFE) { const o = W.life[l[0]], on = !!S.done[l[0]]; if (on && !o.m.visible) { o.m.visible = true; o.show = snap ? 1.4 : 0; } if (!on) o.m.visible = false; }
  const seen = (a, p) => W.actors[a].m.visible = isOpen(p); seen('mika', 'station'); seen('nao1', 'bridge'); seen('goro', 'tea'); for (const a of ['toma', 'nao2', 'fumi']) W.actors[a].m.visible = false;
}
const roadPts = W.road.getSpacedPoints(900), tAt = ([x, y]) => { let b = 0, d = 1e9; roadPts.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < d) { d = q; b = i; } }); return b / 900; };
for (const p of Object.values(PLACES)) p.t = tAt(p.at); const hero = { t: tAt([2, -21.6]), to: null }; { const d = STEPS.filter(s => S.done[s.id]).at(-1); if (d) hero.t = PLACES[d.place].t; }
const setHero = () => { const p = W.road.getPointAt(hero.t), m = W.actors.hero.m, [x, z] = G(p.x, p.y); m.position.x = x; m.position.z = z; return [p.x, p.y]; };
const vk = () => { const a = innerWidth / innerHeight; return a * (a < 1.05 ? 1.32 : 1); }; const cam = { x: 14, y: -15, h: 17, tx: 14, ty: -15, th: 17, k: 2.6 }; const look = (x, y, h = 21, now) => { cam.tx = Math.max(x, h * vk() / 2); cam.ty = y; cam.th = h; if (now || calm) { cam.x = x; cam.y = y; cam.h = h; } };

// ---- облака закрывают сцену и расходятся ----
const wipeS = new T.Scene(), wipeV = new View(), wipe = []; wipeV.h = 20; for (let b = 0; b < 4; b++) { const l = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) l.push({ x: -21 + i * 14 + (r ? 5 : 0) + b, y: -9.6 + b * 5 + r * 2.7, hw: 5.4, r: 1.85 + ((i + b) % 3) * .22 }); const c = new Cloud(l, 6); c.slide = 34; c.rate = 5.2; c.src.forEach((s, i) => { s.s = s.t = 0; s.dir = (i >> 2) + b & 1 ? 1 : -1; }); wipeS.add(c.group); wipe.push(c); }
let wiping = false; const sleep = ms => new Promise(r => setTimeout(r, ms)); async function through(fn) { wiping = true; Sound.cloud(); ui.classList.add('wipe'); if (calm) { cv.style.opacity = 0; await sleep(160); await fn(); cv.style.opacity = 1; } else { wipe.forEach(c => c.src.forEach((s, i) => c.part(i, true, s.dir))); await sleep(780); await fn(); await sleep(90); wipe.forEach(c => c.src.forEach((s, i) => c.part(i, false, -s.dir))); setTimeout(() => wiping = false, 1500); } ui.classList.remove('wipe'); }

// ---- вещи на экране ----
const icons = {}, icon = (k, c = '#2b211c') => icons[k + c] ||= `<img alt="" src="${mon(k, 44, c)}">`;
const next = el(`<button id="next" class="plank"></button>`), tags = el(`<div id="tags"></div>`), things = el(`<div id="things"><button data-a="screen" class="thing">${icon('screen', '#f3e6c4')}<span>Ширма</span></button><button data-a="book" class="thing">${icon('book', '#f3e6c4')}<span>Дневник</span></button><button data-a="sound" class="thing">${icon('bell', '#f3e6c4')}<span>Звук</span></button></div>`), sheetEl = el(`<section id="sheet" aria-live="polite"></section>`), out = el(`<button id="out" class="thing">${icon('back', '#f3e6c4')}<span>На дорогу</span></button>`), title = el(`<div id="title"></div>`), feet = el(`<div id="feet"></div>`), slip = el(`<div id="slip" role="status"></div>`);
let mode = 'title', zoomK = 0, busy = false, stepNow = null, demo = -1; const setMode = m => { mode = m; document.body.dataset.mode = m; };
let slipT; const tell = (h, ms = 3200) => { slip.innerHTML = h; slip.classList.add('on'); clearTimeout(slipT); slipT = setTimeout(() => slip.classList.remove('on'), ms); };
const placeTag = {}; for (const [k, p] of Object.entries(PLACES)) { const b = el(`<button class="tag" data-p="${k}"><b>${p.name}</b><i></i></button>`, tags); b.onclick = () => openPlace(k); placeTag[k] = b; }
function dressUi() {
  const n = nextStep(); next.innerHTML = n ? `${icon(n.duel || n.place, '#f6ead0')}<span><small>${hero.to == null && PLACES[n.place].t - hero.t > .004 ? 'Идти дальше' : n.duel ? 'Сесть за доску' : 'Начать урок'}</small><b>${esc(titleOf(n))}</b></span>` : `${icon('screen', '#f6ead0')}<span><small>Глава пройдена</small><b>Как строится следующая</b></span>`;
  for (const [k, b] of Object.entries(placeTag)) { const ls = STEPS.filter(s => s.place === k); b.hidden = !isOpen(k); b.classList.toggle('now', n?.place === k); $('i', b).innerHTML = ls.map(s => `<u class="${S.done[s.id] ? 'b' : ''}${s.duel ? ' d' : ''}"></u>`).join(''); }
  sheetEl.classList.remove('on');
}

// ---- лист рядом с доской ----
const TOOL = { cup: ['cup', 'Чай', 'подсказать ход'], glass: ['glass', 'Часы', 'вернуть ход'], fan: ['fan', 'Веер', 'оценить счёт'] };
let answer = null; function sheet(o) {
  const thread = (o.thread || []).map(c => `<u class="${c}"></u>`).join(''), stone = o.stone ? `<em class="st ${o.stone}"></em>` : '';
  sheetEl.className = 'on' + (o.busy ? ' busy' : '') + (o.trap ? ' trap' : '') + (o.duel ? ' duel' : '') + (o.wide ? ' wide' : '');
  sheetEl.innerHTML = o.duel ? `<header>${icon(o.mon)}<div><h2>${esc(o.foe)}</h2><p>${esc(o.who)}</p></div></header>${o.goal ? `<p class="goal">${esc(o.goal)}</p>` : ''}<blockquote>${esc(o.line || '')}</blockquote><p class="act">${stone}${esc(o.act)}</p><div class="tools">${o.helps ? Object.entries(TOOL).map(([k, [i, n, d]]) => `<button data-t="${k}" ${o.busy || !o.helps[k] ? 'disabled' : ''} title="${d}">${icon(i)}<span>${n}<small>${d}</small></span><s>${'<u></u>'.repeat(o.helps[k])}</s></button>`).join('') : '<p class="solo">С хозяином играют без подсказок</p>'}<button data-t="pass" ${o.busy || o.first ? 'disabled' : ''}>${icon('pass')}<span>Пас<small>пропустить ход</small></span></button><button data-t="flag" ${o.busy ? 'disabled' : ''}>${icon('flag')}<span>Сдаться<small>закончить партию</small></span></button></div>`
    : `${thread ? `<div class="thread">${thread}</div>` : ''}${o.trap ? '<strong class="warn">Осторожно</strong>' : ''}<h2>${esc(o.title)}</h2>${o.body ? `<p>${esc(o.body)}</p>` : ''}${o.note ? `<p class="note">${esc(o.note)}${/[.!?…:]$/.test(o.note) ? '' : '.'}</p>` : ''}${o.html || ''}${o.act ? `<p class="act">${stone}${esc(o.act)}</p>` : ''}${o.opts ? `<div class="opts">${o.opts.map((t, i) => `<button data-go="${i}">${esc(t)}</button>`).join('')}</div>` : ''}${o.go ? `<div class="go"><button class="seal" data-go="go">${esc(o.go)}</button>${(Array.isArray(o.alt) ? o.alt : o.alt ? [['alt', o.alt]] : []).map(([k, t]) => `<button class="line" data-go="${k}">${esc(t)}</button>`).join('')}</div>` : ''}`;
  if (o.go || o.opts) return new Promise(r => { answer = r; if (o.go && !matchMedia('(pointer:coarse)').matches) $('.seal', sheetEl).focus({ preventScroll: true }); }); answer = null;
}
sheetEl.addEventListener('click', e => { const g = e.target.closest('[data-go]'), t = e.target.closest('[data-t]'); if (g && answer) { const r = answer; answer = null; r(g.dataset.go); } if (t && !t.disabled) { if (t.dataset.t === 'flag' && !t.classList.contains('sure')) { t.classList.add('sure'); $('span', t).innerHTML = 'Точно?<small>нажмите ещё раз</small>'; return; } play.tool(t.dataset.t); } });
const play = new Play({ table, sheet, sound: Sound, data, lines: data.lines, state: S, save });

// ---- дорога ----
function walkTo(k) { return new Promise(r => { const p = PLACES[k]; hero.from = hero.t; hero.to = p.t; hero.u = 0; hero.T = calm ? .01 : Math.min(3.4, .7 + Math.abs(p.t - hero.t) * 60); hero.end = r; }); }
async function go(step = nextStep()) {
  if (busy || zoom || mode !== 'world') return; if (!step) return showNext(); busy = true; stepNow = step; const k = step.place, p = PLACES[k]; next.classList.add('off');
  if (Math.abs(p.t - hero.t) > .004) { look(p.at[0], p.at[1] + 2.6, 16); await walkTo(k); }
  const [hx, hy] = p.house || [p.at[0], p.at[1]]; look(hx - .4, hy + 1.2, 10.5); lift = k; Sound.page(); await sleep(calm ? 0 : 850); await through(() => sit(step)); busy = false;
}
let lift = null;
async function sit(step) {
  setMode('table'); tags.classList.add('off'); const pan = 0; table.scenery(pan, step.boss ? 1 : 0); layout(); Sound.ambience(pan);
  if (step.lesson) run(step, () => play.lesson(lessonOf(step.lesson))); else run(step, async () => { const r = await play.duel(step); if (r) return after(step, r); });
}
async function run(step, fn) { const r = await fn(); if (!r || stepNow !== step) return; const was = !!S.done[step.id]; if (step.lesson || r.pass) S.done[step.id] = 1; save(); leave(was ? null : step, r); }
async function after(step, r) { // итог, записка, разбор
  const pass = r.won || !step.boss; for (;;) {
    const alt = []; if (r.keys.length) alt.push(['keys', r.keys.length === 1 ? 'Посмотреть важный момент' : `Посмотреть важные моменты: ${r.keys.length}`]); alt.push(['again', 'Сыграть ещё раз']);
    const a = await sheet({ title: r.won ? 'Партия ваша' : 'Партия за соперником', body: r.sum, html: `${r.line ? `<blockquote>${esc(r.line)}</blockquote>` : ''}${!pass ? '<p class="note">Дорога откроется после победы. После двух поражений вам предложат фору.</p>' : ''}${r.note ? `<button class="fold" data-go="note"><small>${esc(r.foe.name)} отдаёт записку: «${esc(r.noteLine)}»</small><b>${esc(r.note.t)}</b></button>` : ''}`, go: pass ? 'На дорогу' : 'Ещё партия', alt });
    if (stepNow !== step || !a) return; if (a === 'note') { await book({ note: r.note.t }); continue; } if (a === 'again' || (a === 'go' && !pass)) { r = await play.duel(step); if (!r) return; return after(step, r); }
    if (a === 'keys') { for (let i = 0; i < r.keys.length; i++) { sheet({ title: `Важный момент ${i + 1} из ${r.keys.length}`, body: 'Ваш ход отмечен крестом. Смотрю, что было сильнее…' }); const q = await play.review(r, i); if (!q || stepNow !== step) return; const b = await sheet({ title: `Важный момент ${i + 1} из ${r.keys.length}`, body: q.same ? 'Сейчас ход кажется верным: первая оценка ошиблась.' : 'Крест: ваш ход. Золото: ход, который здесь сильнее.', go: i < r.keys.length - 1 ? 'Дальше' : 'К итогу', alt: [['from', 'Сыграть отсюда']] }); if (stepNow !== step) return; if (b === 'from') { const z = await play.duel(step, r.keys[i].b); if (!z) return; return after(step, z); } } continue; }
    return { pass };
  }
}
async function leave(got, r) { // назад на дорогу; за урок расходится облако и появляется житель
  play.stop(); const step = stepNow; stepNow = null; while (busy) await sleep(30); busy = true; sheetEl.classList.remove('on'); const l = got?.lesson && LIFE.find(q => q[0] === got.lesson);
  through(() => { setMode('world'); tags.classList.remove('off'); lift = null; const p = PLACES[step?.place || 'station']; l ? look(l[2], l[3] + 1, 13, true) : look(p.at[0], p.at[1] + 2.6, 16, true); dressUi(); next.classList.add('off'); }).then(async () => {
    if (got) { await sleep(calm ? 0 : 250); dress(); if (l) { Sound.bell(); tell(`<small>На ширме появился житель</small><b>${esc(l[4])}</b>`, 2600); await sleep(calm ? 500 : 1700); } if (!nextStep()) tell('<small>Глава 1</small><b>Дорога до чайной пройдена</b>', 4200); }
    const n = nextStep(), q = PLACES[n?.place || 'tea']; const h = setHero(); look((q.at[0] + h[0]) / 2, (q.at[1] + h[1]) / 2 + 2.4, 17); dressUi(); next.classList.remove('off'); busy = false;
  });
}
async function openPlace(k) { // бирки уроков: пройти заново или продолжить
  if (busy) return; const ls = STEPS.filter(s => s.place === k), n = STEPS.indexOf(nextStep()); const p = PLACES[k]; look(p.at[0], p.at[1] + 2.4, 17); next.classList.add('off');
  sheetEl.className = 'on list'; sheetEl.innerHTML = `<h2>${esc(p.name)}</h2><div class="tablets">${ls.map(s => { const i = STEPS.indexOf(s), on = n < 0 || i <= n; return `<button ${on ? '' : 'disabled'} data-s="${s.id}" class="${S.done[s.id] ? 'done' : i === n ? 'now' : ''}"><u></u><span>${esc(titleOf(s))}</span></button>`; }).join('')}</div><div class="go"><button class="line" data-x>Закрыть</button></div>`;
  sheetEl.onclick = e => { const b = e.target.closest('[data-s]'); if (e.target.closest('[data-x]')) { sheetEl.onclick = null; sheetEl.classList.remove('on'); next.classList.remove('off'); } else if (b && !b.disabled) { sheetEl.onclick = null; sheetEl.classList.remove('on'); go(STEPS.find(s => s.id === b.dataset.s)); } };
}
const figure = figureFrom(W.atlas, LIFE); let bookOpen = false; function book(at) { if (bookOpen) return Promise.resolve(); bookOpen = true; document.body.classList.add('book'); Sound.page(); return new Promise(r => { const box = el(`<div id="journal"></div>`); const shut = () => { bookOpen = false; document.body.classList.remove('book'); box.remove(); r(); }; const j = openJournal(box, { data, state: { ...S, done: Object.fromEntries(data.lessons.filter(l => S.done[l.id]).map(l => [l.id, 1])), life: S.life, wins: S.wins }, figure, at, onClose: shut, onReplay: id => { shut(); const s = STEPS.find(q => q.lesson === id); if (s) { if (mode === 'table') { play.stop(); stepNow = null; answer = null; busy = false; stepNow = s; through(() => sit(s)); } else toWorld().then(() => go(s)); } }, onKnots: () => { shut(); untie(); } }); if (j) j.onTurn = () => Sound.page(); }); }
function untie() { // ошибки возвращаются задачами
  const st = S.knots.map(k => { const [id] = k.split('/'), L = lessonOf(id); return play.steps(L).find(s => s.key === k) && { ...play.steps(L).find(s => s.key === k), L }; }).filter(Boolean); if (!st.length) return; const step = { place: 'station', id: 'knots', lesson: st[0].L.id }; const start = () => through(() => { setMode('table'); tags.classList.add('off'); stepNow = step; table.scenery(0, 0); layout(); play.lesson({ ...st[0].L, t: 'Узелки' }, st).then(r => { if (r && stepNow === step) leave(null); }); }); mode === 'table' ? (play.stop(), start()) : toWorld().then(start);
}

// ---- ширма: титул, карта, следующая глава ----
let zoom = null; function toWorld() { if (zoom || mode === 'world' || mode === 'table') return Promise.resolve(); if (demo >= 0) endDemo(); return new Promise(r => { const h = setHero(), n = nextStep(), q = PLACES[n?.place || 'tea']; look((q.at[0] + h[0]) / 2, (q.at[1] + h[1]) / 2 + 2.4, 17, true); title.classList.add('off'); feet.classList.add('off'); Sound.cloud(); zoom = { k: 0, dir: 1, end: () => { zoom = null; setMode('world'); dressUi(); next.classList.remove('off'); r(); } }; if (calm) zoom.k = .99; }); }
function toScreen() { if (busy || mode !== 'world') return; sheetEl.classList.remove('on'); setMode('screen'); by.k = 0; feet.classList.remove('off'); title.classList.add('off'); Sound.cloud(); zoom = { k: 1, dir: -1, end: () => { zoom = null; } }; if (calm) zoom.k = .01; footers(); }
function footers() { feet.innerHTML = PANEL_NAMES.map((n, i) => { const d = i === 0 ? STEPS : [], c = STEPS.filter(s => S.done[s.id]).length; return `<button data-i="${i}" class="${i > 1 ? 'far' : ''}"><b>${n}</b><small>${i === 0 ? (c === STEPS.length ? 'пройдена' : `${c} из ${STEPS.length}`) : i === 1 ? 'эскиз: как строится глава' : 'под облаками'}</small></button>`; }).join(''); }
feet.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) panel(+b.dataset.i); }); function panel(i) { if (zoom || i < 0) return; if (i === 0) toWorld(); else if (i === 1) showNext(); else tell(`<b>${PANEL_NAMES[i]}</b><small>Дорога сюда ещё не дошла</small>`); }

// Следующая глава слой за слоем: из каких данных она складывается
const DEMO = [
  ['Дорога и места', 'Сначала тушью рисуют дорогу и дома. Место — это одна тема программы: рыбный ряд учит захвату, двор столяра соединениям, мастерская дарум двум глазам.', "fish: { name: 'Рыбный ряд', at: [28.5, 11] }"],
  ['Краска', 'Створка получает своё время года и час: шесть чисел на всю картину. На рынке лето и полдень.', "земля, трава, свет, тень, ночь"],
  ['Облака', 'Один урок — один лепесток облака. Семь уроков о захвате — семь лепестков над рыбным рядом. Число уроков видно без счётчика.', "{ place: 'fish', lessons: ['1.01' … '1.07'] }"],
  ['Жители', 'За каждый урок на улице появляется житель. Новому уроку достаточно одной строки.', "['1.01', 'fishwife', 'Торговка рыбой', 'walk']"],
  ['Соперники', 'Тома ждёт на перекрёстке, Нао в переулке, хозяйка лавки Фуми замыкает главу. Соперник — это сила, склонности и реплики.', "{ duel: 'fumi', boss: true }"],
];
const D2 = Object.keys(PLACES).filter(k => PLACES[k].pan === 1), life2 = LIFE.filter(l => l[0] > '1'); let skT = 1;
function showNext() { if (busy && mode === 'table') return; const enter = () => { demo = 0; setMode('demo'); feet.classList.add('off'); title.classList.add('off'); next.classList.add('off'); tags.classList.add('off'); look(33, -4, 40); stageDemo(); }; if (mode === 'world') enter(); else { look(33, -4, 40, true); zoom = { k: 0, dir: 1, end: () => { zoom = null; enter(); } }; feet.classList.add('off'); title.classList.add('off'); } }
function stageDemo() {
  const i = demo, [t, b, c] = DEMO[i]; skT = i >= 1 ? 0 : 1; for (const k of D2) { const q = W.clouds[k]; q.src.forEach((_, j) => q.part(j, i === 2)); } life2.forEach((l, j) => { const o = W.life[l[0]]; if (i >= 3) setTimeout(() => { if (demo >= 3 && !o.m.visible) { o.m.visible = true; o.show = 0; } }, 120 + j * 70); else o.m.visible = false; }); for (const a of ['toma', 'nao2', 'fumi']) W.actors[a].m.visible = i >= 4; if (i === 4) look(36, -9, 30); else look(33, -4, 40);
  Sound.pluck(i); sheet({ title: t, thread: DEMO.map((_, j) => j < i ? 'done' : j === i ? 'now' : ''), body: b, html: `<code>${esc(c)}</code>`, go: i < DEMO.length - 1 ? 'Следующий слой' : 'К ширме', alt: i ? [['back', 'Назад']] : [['out', 'К ширме']] }).then(a => { if (mode !== 'demo' || !a) return; if (a === 'back') { demo--; stageDemo(); } else if (a === 'out' || i === DEMO.length - 1) { setMode('world'); endDemo(); tags.classList.remove('off'); toScreen(); } else { demo++; stageDemo(); } });
}
function endDemo() { demo = -1; skT = 1; sheetEl.classList.remove('on'); for (const a of ['toma', 'nao2', 'fumi']) W.actors[a].m.visible = false; dress(); for (const k of D2) W.clouds[k].src.forEach((_, j) => W.clouds[k].part(j, false)); }

function titleCard() { const c = Object.keys(S.done).length; title.innerHTML = `<h1>Золотые облака</h1><div>${c ? '' : '<p>В доме деда стояла ширма: дорога, по которой ходили мастера го, и облака, которые он не успел развести.</p>'}<button class="seal big" data-go>${c ? 'Продолжить путь' : 'Выйти на дорогу'}</button></div>`; $('[data-go]', title).onclick = () => { Sound.start(); Sound.ambience(0); toWorld(); }; }

// ---- ввод ----
things.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; Sound.start(); if (a === 'screen') toScreen(); if (a === 'book') book(); if (a === 'sound') { const on = Sound.toggle(); $('[data-a=sound] span', things).textContent = on ? 'Звук' : 'Тихо'; } });
next.onclick = () => { Sound.start(); sheetEl.classList.remove('on'); go(); }; out.onclick = () => { if (mode === 'table' && !busy) { answer = null; leave(null); } };
addEventListener('keydown', e => { if (bookOpen) return; if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) { e.preventDefault(); if (mode === 'title' || (mode === 'screen' && !zoom)) toWorld(); else if (mode === 'world') go(); else $('.seal', sheetEl)?.click(); } if (e.key === 'Escape') { if (mode === 'table') out.click(); else if (mode === 'world') toScreen(); } });
let dn = null; cv.addEventListener('pointerdown', e => { Sound.start(); dn = { x: e.clientX, y: e.clientY, cx: cam.tx, cy: cam.ty, mv: false }; cv.setPointerCapture(e.pointerId); if (hero.to != null) hero.T = Math.min(hero.T, .5); if (mode === 'table') hoverBoard(e); });
cv.addEventListener('pointermove', e => { const nx = e.clientX / innerWidth * 2 - 1, ny = 1 - e.clientY / innerHeight * 2; by.mx = nx; const [gx, gy] = V.toPicture(nx, ny); U.uGl.value.set(gx, gy); if (mode === 'screen' || mode === 'title') { by.hover = mode === 'screen' ? by.panelAt(nx, ny) : -1; cv.style.cursor = by.hover >= 0 ? 'pointer' : ''; } if (mode === 'table') hoverBoard(e); if (dn && (mode === 'world' || mode === 'demo') && !busy) { const s = V.h / innerHeight; if (Math.hypot(e.clientX - dn.x, e.clientY - dn.y) > 7) dn.mv = true; if (dn.mv) { const far = mode === 'demo' ? 44 : 24; cam.tx = Math.max(V.h * V.aspect / 2, Math.min(far, dn.cx - (e.clientX - dn.x) * s)); cam.ty = Math.max(-21, Math.min(15, dn.cy + (e.clientY - dn.y) * s)); cam.k = 14; } } });
cv.addEventListener('pointerup', e => { const d = dn; dn = null; cam.k = 2.6; if (mode === 'table') { const p = table.pick(e.clientX, e.clientY); table.ghost(null); if (p) play.tap(p); return; } if (!d || d.mv) return; const nx = e.clientX / innerWidth * 2 - 1, ny = 1 - e.clientY / innerHeight * 2; if (mode === 'screen') return panel(by.panelAt(nx, ny)); if (mode !== 'world' || busy) return; const [x, y] = V.toPicture(nx, ny);
  for (const l of LIFE) { const o = W.life[l[0]]; if (o.m.visible && Math.abs(o.sx - x) < 1.3 && y > o.sy - .4 && y < o.sy + 2.4) { o.poke = 1.1; Sound.pluck(LIFE.indexOf(l)); tell(`<b>${esc(o.name)}</b>`, 1500); return; } }
  for (const [k, p] of Object.entries(PLACES)) if (isOpen(k)) { const [a, b] = p.house || p.at; if (Math.abs(a - x) < 3.6 && y > b - 1.8 && y < b + 4.6) return nextStep()?.place === k ? go() : openPlace(k); } });
cv.addEventListener('wheel', e => { if (mode === 'world' && !busy) { cam.th = Math.max(13, Math.min(30, cam.th * Math.exp(e.deltaY * .0012))); cam.tx = Math.max(cam.tx, cam.th * vk() / 2); } }, { passive: true });
function hoverBoard(e) { const p = play.input && table.pick(e.clientX, e.clientY); table.ghost(p && play.turn ? p : null, play.turn || 'B'); cv.style.cursor = p ? 'pointer' : ''; }

// ---- кадр ----
let q = 1, best = 1, easy = 0; const times = []; function pace(d) { // резкость под силу устройства: вниз быстро, обратно осторожно
  if (d < 200) times.push(d); if (times.length < 80) return; const mid = times.sort((a, b) => a - b)[40]; times.length = 0;
  if (mid > 25 && q > .62) { if (easy < 0) best = q * .87; q *= .86; easy = 0; } else if (mid < 18.5 && q < best) { if (++easy > 3) { q = Math.min(best, q / .86); easy = -4; } } else if (easy < 0) easy++;
}
 const size = () => { const d = Math.min(devicePixelRatio || 1, 2) * q, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); return [w, h, d]; };
function layout() { const w = innerWidth, h = innerHeight, land = w > h * 1.12; document.body.classList.toggle('port', !land); const sw = Math.min(400, Math.max(300, w * .27)), foe = !!stepNow?.duel; const r = land ? { x: 24, y: foe ? h * .2 : h * .08, w: w - sw - 72, h: h * (foe ? .75 : .84) } : { x: 24, y: foe ? h * .15 : 78, w: w - 48, h: h * (foe ? .5 : .56) }; table.layout(r, w, h); }
addEventListener('resize', layout); layout(); let last = performance.now();
function frame(ms) {
  requestAnimationFrame(frame); if (ms - last < 12) return; // на экранах 120 и 144 Гц рисуем через кадр, чтобы не греть машину
  const t = ms / 1000, dt = Math.min(.05, Math.max(.001, (ms - last) / 1000)); if (!document.hidden) pace(ms - last); last = ms; const [w, h, d] = size(); if (cv.width !== w || cv.height !== h) P.r.setSize(w, h, false); U.uT.value = calm ? 0 : t; const asp = w / h;
  if (hero.to != null) { hero.u = Math.min(1, hero.u + dt / hero.T); const u = hero.u, e = u * u * (3 - 2 * u), fw = hero.to > hero.from; hero.t = hero.from + (hero.to - hero.from) * e; const m = W.actors.hero.m; m.scale.x = fw ? 1 : -1; m.position.y = .02 + Math.abs(Math.sin(t * 9)) * .09; if (u >= 1) { hero.to = null; m.position.y = .02; hero.end?.(); } } setHero();
  const kk = 1 - Math.exp(-dt * cam.k); cam.x += (cam.tx - cam.x) * kk; cam.y += (cam.ty - cam.y) * kk; cam.h += (cam.th - cam.h) * kk; V.cx = cam.x; V.cy = cam.y; V.h = cam.h * (asp < 1.05 ? 1.32 : 1); V.aspect = asp;
  for (const [k, r] of Object.entries(W.roofs)) { const y = lift === k ? 7 : 0; r.position.y += (y - r.position.y) * (1 - Math.exp(-dt * 4)); r.position.z = -r.position.y * .35; }
  U.uCal.value.z += (skT - U.uCal.value.z) * (1 - Math.exp(-dt * 1.6)); W.tick(t, dt);
  if (mode === 'title' || mode === 'screen' || zoom) { if (zoom) { zoom.k = Math.max(0, Math.min(1, zoom.k + zoom.dir * dt / 1.5)); if (zoom.k === (zoom.dir > 0 ? 1 : 0)) { zoom.end(); } } by.render(scene, w, h, asp, t, dt, zoom && { k: zoom.k, cx: cam.x, cy: cam.y, h: V.h }); if (mode === 'screen') for (const b of feet.children) { const [x, y] = by.foot(+b.dataset.i); b.style.transform = `translate(-50%,0) translate(${(x + 1) / 2 * innerWidth}px,${(1 - y) / 2 * innerHeight}px)`; } }
  else if (mode === 'table') table.render(t, dt, w, h, d);
  else { P.shadows(scene, V.plane(0, 0, 0), V.h * Math.max(asp, 1) * .72 + 8); P.paint(scene, V, w, h, { ink: 1.05 * d }); for (const [k, b] of Object.entries(placeTag)) { if (b.hidden) continue; const p = PLACES[k], [x0, y0] = p.house || p.at, [x, y] = V.toNdc(x0 + 1.2, y0 + (p.house ? 5.6 : 3.4)); const sx = (x + 1) / 2 * innerWidth, sy = Math.max(62, (1 - y) / 2 * innerHeight); b.style.transform = `translate(-50%,-100%) translate(${sx}px,${sy}px)`; const out = sy > innerHeight - 112 || y > 1.45 || Math.abs(x) > 1; if (b.gone !== out) { b.gone = out; b.classList.toggle('gone', out); } } }
  if (wiping) { wipe.forEach(c => c.tick(t, dt)); wipeV.aspect = asp; wipeV.h = Math.min(20, 38 / asp); P.paint(wipeS, wipeV, w, h, { key: 'main', ink: 1.05 * d, over: 1 }); }
}
U.uCal.value.set(PW * 1.02, PW * 2.05, 1); dress(true); for (const k of D2) { W.clouds[k].src.forEach((_, j) => W.clouds[k].part(j, false)); W.clouds[k].snap(); } dressUi(); titleCard(); setMode('title'); next.classList.add('off'); requestAnimationFrame(frame);
window.game = { P, by, think, STYLES, S, STEPS, go, play, table, V, W, cam, tap: p => play.tap(p), step: () => stepNow, mode: () => mode, reset() { try { localStorage.removeItem(KEY); } catch { } location.reload(); } };
