import { isPoint, type Point } from '@tropa/go'
import type { AdvicePosition } from '@tropa/protocol'
import { need } from '../fault.ts'
import type { Routes } from '../http/router.ts'
import type { Services } from '../services.ts'

const KB = 1024
const MOST_POSITIONS = 400
const MOST_VISITS = 800

export function adviceRoutes({ advisor, limit }: Services): Routes<'POST /api/advice'> {
  return {
    'POST /api/advice': async ({ body, ip }) => {
      limit(`advice:${ip}`, 120, 60)
      const { positions, visits } = await body(512 * KB)
      need(Array.isArray(positions) && positions.length <= MOST_POSITIONS, 'json')
      need(isWhole(visits, 1, MOST_VISITS), 'json')
      return { advice: await advisor.ask(positions.map(readPosition), visits) }
    },
  }
}

const isWhole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max

/** Позицию прислали снаружи: берём только то, что понимаем. */
function readPosition(value: unknown): AdvicePosition {
  need(value && typeof value === 'object', 'json')
  const { size, black, white, turn, ko, komi } = value as Record<string, unknown>
  need(isWhole(size, 2, 19), 'json')
  need(turn === 'B' || turn === 'W', 'json')
  need(ko === null || isPoint(ko, size), 'json')
  need(typeof komi === 'number' && Math.abs(komi) <= 400 && Number.isInteger(komi * 2), 'json')
  const stones = { black: readStones(black, size), white: readStones(white, size) }
  need(new Set([...stones.black, ...stones.white]).size === stones.black.length + stones.white.length, 'json')
  return { size, ...stones, turn, ko, komi }
}
function readStones(value: unknown, size: number): Point[] {
  need(Array.isArray(value) && value.every((point) => isPoint(point, size)), 'json')
  return value as Point[]
}
