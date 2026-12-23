// Правила партии: ходы, пасы, счёт, возврат, часы. Здесь нет ни сети, ни базы, только состояние партии и время.
// Правила го те же, что в браузере: файл js/core/go.js загружается как есть.
import { readFileSync } from 'node:fs'

const box = {}
new Function('window', readFileSync(new URL('../../js/core/go.js', import.meta.url), 'utf8'))(box)
export const Go = box.Go

const A = 'abcdefghijklmnopqrs', V = { B: 1, W: 2 }
export const foe = c => (c === 'B' ? 'W' : 'B')
export const CLOCKS = { none: null, '10+5': { main: 600e3, inc: 5e3 }, '20+10': { main: 1200e3, inc: 10e3 } }
export const SIZES = [9, 13, 19]
const LATE = 600 // столько миллисекунд прощаем дороге: ход, отправленный вовремя, не проигрывает

export class Fault extends Error { constructor(code, status = 400, more) { super(code); this.code = code; this.status = status; this.more = more } }
const need = (ok, code, status, more) => { if (!ok) throw new Fault(code, status, more) }

export const point = (p, n) => typeof p === 'string' && p.length === 2 && [...p].every(c => { const i = A.indexOf(c); return i >= 0 && i < n })
const at = (b, p) => b.i(A.indexOf(p[0]), A.indexOf(p[1])), name = (b, i) => { const [x, y] = b.xy(i); return A[x] + A[y] }

export const maxHandicap = n => Go.maxHandicap(n)
const stonesFor = (n, k) => { const b = new Go.Board(n); return k < 2 ? [] : Go.handicap(n, k).map(p => (typeof p === 'string' ? p : Array.isArray(p) ? A[p[0]] + A[p[1]] : name(b, p))) } // места камней форы те же, что в партии с персонажем

export function create({ id, n, komi, handicap, color, clock, host, reserved = null, prev = null, now }) {
  const c = CLOCKS[clock], s = { id, n, komi, handicap, color, clock, created: now, started: 0, ended: 0, phase: 'wait', setup: { b: stonesFor(n, handicap), w: [] }, moves: [], seats: { B: null, W: null }, host, reserved, dead: [], marks: 0, agreed: { B: false, W: false }, undo: null, refused: -1, resumed: 0, left: c ? { B: c.main, W: c.main } : null, run: null, since: 0, result: null, talk: [], prev, next: null }
  if (color !== '?') s.seats[color] = host
  return s
}

export function start(s, second, now) {
  const mine = s.color === '?' ? (Math.random() < .5 ? 'B' : 'W') : s.color
  s.seats = { [mine]: s.host, [foe(mine)]: second }; s.phase = 'play'; s.started = now
}

export const turn = s => (s.phase !== 'play' ? null : s.moves.length ? foe(s.moves.at(-1)[0]) : s.handicap > 1 ? 'W' : 'B')
export function board(s, k = s.moves.length) {
  const b = new Go.Board(s.n); s.setup.b.forEach(p => { b.a[at(b, p)] = 1 })
  for (let i = 0; i < k; i++) { const [c, p] = s.moves[i]; b.play(p ? at(b, p) : -1, V[c]) }
  return b
}
// Чем закончилась доска: для маленькой картинки в истории.
export function finalStones(n, start, log) {
  const b = new Go.Board(n); (start?.b || []).forEach(p => { b.a[at(b, p)] = 1 }); (start?.w || []).forEach(p => { b.a[at(b, p)] = 2 })
  for (const [c, p] of log) b.play(p ? at(b, p) : -1, V[c])
  const r = { b: '', w: '' }; b.points().forEach(i => { if (b.a[i] === 1) r.b += name(b, i); else if (b.a[i] === 2) r.w += name(b, i) }); return r
}

export function count(s) {
  const b = board(s); s.dead.forEach(p => { b.a[at(b, p)] = 0 })
  const own = b.area(), r = { B: { land: 0, st: 0, komi: 0, all: 0 }, W: { land: 0, st: 0, komi: s.komi, all: 0 } }
  for (const i of b.points()) { const c = own[i] === 1 ? 'B' : own[i] === 2 ? 'W' : null; if (c) r[c][b.a[i] ? 'st' : 'land']++ }
  for (const c of ['B', 'W']) r[c].all = r[c].land + r[c].st + r[c].komi
  return r
}

export function finish(s, result, now) { s.phase = 'end'; s.result = result; s.ended = now; s.run = null; s.undo = null }

// ---- часы: добавка за ход. Идут после первых двух ходов, чтобы оба успели сесть за доску ----
const lost = (s, now) => s.run && s.left[s.run] - (now - s.since) < -LATE
export const timeLeft = (s, now) => (s.run ? s.left[s.run] - (now - s.since) + LATE : Infinity)
export function checkClock(s, now) { if (s.phase === 'play' && lost(s, now)) { const c = s.run; s.left[c] = 0; finish(s, { winner: foe(c), by: 'time' }, now); return true } return false }
function tick(s, now, moved) { // часы переходят к тому, чей ход
  if (!s.left) return
  if (s.run) { s.left[s.run] = Math.max(0, s.left[s.run] - (now - s.since)); if (moved === s.run) s.left[s.run] += CLOCKS[s.clock].inc }
  s.run = s.phase === 'play' && s.moves.length > 1 ? turn(s) : null; s.since = now
}
export function wake(s, now) { if (s.run) s.since = now } // сервер перезапускали: это время никому не засчитываем

function suggestDead(s) { // подсказка, с которой удобнее начать; решают игроки
  const b = board(s); if (b.points().filter(i => b.a[i]).length < s.n) return []
  try { return Go.settle(b, V[foe(s.moves.at(-1)[0])], { 9: 600, 13: 400, 19: 240 }[s.n]).dead.map(i => name(b, i)) } catch { return [] }
}

const passes = s => { let k = 0; for (let i = s.moves.length - 1; i >= s.resumed && !s.moves[i][1]; i--) k++; return k }
const illegal = (b, i, c) => { if (b.a[i]) return 'busy'; if (i === b.ko) return 'ko'; return b.copy().play(i, V[c]) < 0 ? 'dead' : '' }

export const canUndo = (s, side) => s.phase === 'play' && s.moves.some(m => m[0] === side) && s.refused !== s.moves.length

// Одно действие игрока. side это 'B' или 'W'.
export function act(s, side, m, now) {
  const { type } = m, fresh = () => need(m.k === s.moves.length, 'stale', 409), inPhase = (...p) => need(p.includes(s.phase), 'phase', 409)
  if (checkClock(s, now)) throw new Fault('time', 409)
  switch (type) {
    case 'move': case 'pass': {
      inPhase('play'); fresh(); need(turn(s) === side, 'turn', 409)
      if (type === 'move') { need(point(m.p, s.n), 'point'); const b = board(s), why = illegal(b, at(b, m.p), side); need(!why, 'illegal', 409, { why }) }
      s.moves.push([side, type === 'move' ? m.p : null]); s.undo = null
      if (passes(s) >= 2) { tick(s, now, side); s.phase = 'score'; s.run = null; s.dead = suggestDead(s); s.marks++; s.agreed = { B: false, W: false } } else tick(s, now, side)
      return
    }
    case 'undo': { // вернуть свой последний ход; если соперник уже ответил, уйдут два
      inPhase('play'); fresh(); need(!s.undo, 'undo_wait', 409); need(s.refused !== s.moves.length, 'undo_refused', 409)
      const to = s.moves.findLastIndex(x => x[0] === side); need(to >= 0, 'undo_none', 409); s.undo = { by: side, to }; return
    }
    case 'undo-yes': inPhase('play'); need(s.undo && s.undo.by !== side, 'undo_none', 409); s.moves.length = s.undo.to; s.resumed = Math.min(s.resumed, s.moves.length); s.undo = null; s.refused = -1; tick(s, now); return
    case 'undo-no': inPhase('play'); need(s.undo, 'undo_none', 409); if (s.undo.by !== side) s.refused = s.moves.length; s.undo = null; return
    case 'dead': {
      inPhase('score'); fresh(); need(point(m.p, s.n), 'point'); const b = board(s), i = at(b, m.p); need(b.a[i] === 1 || b.a[i] === 2, 'point')
      const g = b.group(i).st.map(j => name(b, j)), off = s.dead.includes(m.p); s.dead = off ? s.dead.filter(p => !g.includes(p)) : [...new Set([...s.dead, ...g])]; s.marks++; s.agreed = { B: false, W: false }; return
    }
    case 'agree': { // marks: какие отметки человек видел, когда соглашался
      inPhase('score'); fresh(); need(m.marks === s.marks, 'stale', 409); s.agreed[side] = true; if (!s.agreed[foe(side)]) return
      const c = count(s), d = c.B.all - c.W.all; finish(s, { winner: d > 0 ? 'B' : d < 0 ? 'W' : null, by: 'score', diff: Math.abs(d), count: c }, now); return
    }
    case 'resume': inPhase('score'); fresh(); s.phase = 'play'; s.resumed = s.moves.length; s.dead = []; s.agreed = { B: false, W: false }; tick(s, now); return
    case 'resign': inPhase('play', 'score'); need(s.moves.length > 1, 'early', 409); finish(s, { winner: foe(side), by: 'resign' }, now); return
    case 'cancel': inPhase('play'); need(s.moves.length < 2, 'late', 409); finish(s, { winner: null, by: 'cancel' }, now); return
    default: throw new Fault('type')
  }
}
