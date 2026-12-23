import type { Frame } from './frame.ts'
import type { Point } from './geometry.ts'
import type { GatePlace, Obstacle } from './types.ts'

const TURN = 26

/** Конец дороги: спускается мимо ворот, огибает их снизу и входит в них. */
export function layTail(x: number, y: number, { phone, width }: Frame) {
  const narrow = width < 900
  const turn = phone ? 74 : narrow ? 124 : 138
  const side = -Math.sign(x) || 1
  const bottom = y + (phone ? 262 : 268)
  const points: Point[] = [
    { x, y },
    { x, y: y + 60 },
    { x, y: bottom },
  ]
  for (let i = 1; i <= TURN; i++) {
    const angle = (Math.PI * i) / TURN
    points.push({ x: x + side * turn * (1 - Math.cos(angle)), y: bottom + Math.sin(angle) * turn * 1.04 })
  }
  const gate: GatePlace = {
    x: x + side * 2 * turn,
    y: bottom - 34,
    side,
    scale: phone ? 0.74 : narrow ? 0.94 : 1.08,
  }
  points.push({ x: gate.x, y: gate.y - 8 })
  return { points, gate, low: bottom + turn * 1.04 + 50 }
}
export const gateObstacle = ({ x, y, scale }: GatePlace): Obstacle => ({
  x: x - 142 * scale,
  y: y - 250 * scale,
  w: 284 * scale,
  h: 262 * scale,
})
