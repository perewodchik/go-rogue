// Полёт камней: кто где в этот миг. Рисует их stones-layer.ts.
import { type Color, coordsOf, type Point } from '@tropa/go'
import { type Frame, isShown, seatOf, type Spot } from './frame.ts'

export interface Entering {
  kind: 'in'
  point: Point
  /** Откуда летит. Без этого падает из руки прямо на пункт. */
  from?: { x: number; y: number }
  /** Сколько после удара дрожат соседи. */
  bump: number
}
export interface Leaving {
  kind: 'out'
  gone: [Point, Color][]
  /** Куда улетают снятые камни. Без этого поднимаются и исчезают. */
  to?: { x: number; y: number }
  /** Задержка между камнями и время одного. */
  lag: number
  one: number
}
export type Motion = (Entering | Leaving) & { ms: number }
export type Running = Motion & { start: number; finish(): void }

/** Камень на доске или над ней. */
export interface Placed {
  at: Spot
  point: Point
  color: Color
  lift: number
  alpha: number
}

export const entering = (point: Point, from?: Entering['from']): Motion => ({
  kind: 'in',
  point,
  from,
  bump: 130,
  ms: from ? 380 : 170,
})
export function leaving(gone: [Point, Color][], to?: Leaving['to']): Motion {
  const lag = Math.min(45, 320 / Math.max(1, gone.length))
  const one = to ? 420 : 240
  return { kind: 'out', gone, to, lag, one, ms: one + lag * (gone.length - 1) }
}
export const lengthOf = (motion: Motion): number => motion.ms + (motion.kind === 'in' ? motion.bump : 0)

/** Делит камни на стоящие и летящие. */
export function arrange(frame: Frame, stones: Map<Point, Color>, running: Running[], now: number) {
  const resting: Placed[] = []
  const flying: Placed[] = []
  const falling = new Map(running.flatMap((run) => (run.kind === 'in' ? [[run.point, run] as const] : [])))
  for (const [point, color] of stones) {
    if (!isShown(frame, point)) continue
    const run = falling.get(point)
    const t = run ? (now - run.start) / run.ms : 1
    const at = seatOf(frame, point)
    if (t < 1) flying.push({ point, color, ...fall(at, t, run!.from) })
    else {
      for (const other of falling.values()) shake(frame, at, point, other, now)
      resting.push({ at, point, color, lift: 0, alpha: 1 })
    }
  }
  for (const run of running)
    if (run.kind === 'out')
      run.gone.forEach(([point, color], i) => {
        const t = Math.min(1, Math.max(0, (now - run.start - i * run.lag) / run.one))
        if (t >= 1 || !isShown(frame, point)) return
        const at = seatOf(frame, point)
        if (t) flying.push({ point, color, ...rise(at, t, run.to) })
        else resting.push({ at, point, color, lift: 0, alpha: 1 })
      })
  return { resting, flying }
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

function fall(at: Spot, t: number, from: Entering['from']): Pick<Placed, 'at' | 'lift' | 'alpha'> {
  if (!from) return { at, lift: 0.75 * (1 - t * t), alpha: Math.min(1, 0.55 + t * 2) }
  const m = easeOut(Math.min(1, t / 0.72))
  return {
    at: { x: from.x + (at.x - from.x) * m, y: from.y + (at.y - from.y) * m, r: at.r },
    lift: t < 0.72 ? 1 : 1 - ((t - 0.72) / 0.28) ** 2,
    alpha: Math.min(1, t * 6),
  }
}

function rise(at: Spot, t: number, to: Leaving['to']): Pick<Placed, 'at' | 'lift' | 'alpha'> {
  const lift = Math.min(1, t * 3)
  if (!to) return { at, lift, alpha: 1 - t }
  const m = t * t * (3 - 2 * t)
  return {
    at: { x: at.x + (to.x - at.x) * m, y: at.y + (to.y - at.y) * m, r: at.r * (1 - 0.35 * m) },
    lift,
    alpha: Math.min(1, (1 - t) * 5),
  }
}

/** Соседа чуть толкает в сторону от упавшего камня. */
function shake(
  frame: Frame,
  at: Spot,
  point: Point,
  run: Entering & { start: number; ms: number },
  now: number,
) {
  const t = (now - run.start - run.ms) / run.bump
  if (t <= 0 || t >= 1 || run.point === point) return
  const [x, y] = coordsOf(point)
  const [u, v] = coordsOf(run.point)
  const [dx, dy] = [x - u, y - v]
  if (Math.abs(dx) + Math.abs(dy) !== 1) return
  const push = Math.sin(t * Math.PI) * frame.cell * 0.018
  at.x += dx * push
  at.y += dy * push
}
