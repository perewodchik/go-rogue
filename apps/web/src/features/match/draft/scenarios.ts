// Сценарии настоящей партии для симуляции во вкладке «Разработка».
import type { DistrictId, PersonId } from '@tropa/content'
import { type Color, coordsOf, type Point, pointAt } from '@tropa/go'

export type BoardSize = 9 | 13 | 19

export interface SimOptions {
  arrows: boolean
  confirm: boolean
}

export interface SimScenario {
  id: string
  title: string
  summary: string
  rival: PersonId
  district: DistrictId
  size: BoardSize
  handicap?: number
  moves: readonly [number, number][]
}

const MID_9: readonly [number, number][] = [
  [2, 6],
  [6, 2],
  [6, 6],
  [2, 2],
  [4, 4],
  [4, 2],
  [2, 4],
  [3, 3],
  [3, 4],
  [5, 4],
  [5, 5],
  [5, 3],
  [4, 5],
  [3, 2],
]

const END_9: readonly [number, number][] = [
  ...MID_9,
  [1, 3],
  [1, 2],
  [1, 4],
  [2, 1],
  [6, 4],
  [6, 3],
  [7, 4],
  [7, 3],
]

const MID_13: readonly [number, number][] = [
  [3, 9],
  [9, 3],
  [9, 9],
  [3, 3],
  [6, 6],
  [6, 3],
  [3, 6],
  [5, 4],
  [5, 6],
  [7, 5],
  [7, 7],
  [8, 5],
  [8, 7],
  [4, 3],
]

const MID_19: readonly [number, number][] = [
  [3, 15],
  [15, 3],
  [15, 15],
  [3, 3],
  [15, 9],
  [9, 3],
  [3, 9],
  [5, 2],
  [2, 5],
  [16, 5],
  [13, 16],
  [16, 13],
  [9, 15],
  [9, 9],
]

export const SCENARIOS: readonly SimScenario[] = [
  {
    id: 'play',
    title: 'Партия 9×9 (середина игры)',
    summary: 'Настоящий движок, сцена и помощь (Чай, Песок, Веер) на доске 9×9 во всю ширину экрана.',
    rival: 'ryoko',
    district: 'temple',
    size: 9,
    moves: MID_9,
  },
  {
    id: 'b13',
    title: 'Партия 13×13',
    summary: 'Средняя доска 13×13 с живым соперником — удобно проверить стрелки и подтверждение хода.',
    rival: 'enso',
    district: 'salon',
    size: 13,
    moves: MID_13,
  },
  {
    id: 'b19',
    title: 'Партия 19×19 (полный гобан)',
    summary: 'Большая доска 19×19 во всю ширину мобилки: точный прицел стрелками ← ↑ ↓ → и кнопкой хода.',
    rival: 'nao',
    district: 'tea',
    size: 19,
    moves: MID_19,
  },
  {
    id: 'fresh9',
    title: 'Чистая доска 9×9 (с 1-го хода)',
    summary: 'Начало партии с пустой доски и приветственной репликой соперника.',
    rival: 'mika',
    district: 'market',
    size: 9,
    moves: [],
  },
  {
    id: 'end9',
    title: 'Концовка 9×9 (пас, подсчёт и итог)',
    summary: 'Поздняя стадия партии: можно нажать «Пас», отметить мёртвые камни, увидеть счёт и разбор.',
    rival: 'goro',
    district: 'port',
    size: 9,
    moves: END_9,
  },
]

export const findScenario = (id: string | undefined): SimScenario | null =>
  SCENARIOS.find((item) => item.id === id) ?? null

export function buildLog(coords: readonly [number, number][]): { c: Color; p: Point | null }[] {
  return coords.map(([x, y], i) => ({
    c: i % 2 === 0 ? 'B' : 'W',
    p: pointAt(x, y),
  }))
}

export const DEFAULT_MOVES: Record<BoardSize, readonly [number, number][]> = {
  9: MID_9,
  13: MID_13,
  19: MID_19,
}

const COLS = 'ABCDEFGHJKLMNOPQRST'
export function formatPoint(point: Point | null, size: number): string {
  if (!point) return ''
  const [x, y] = coordsOf(point)
  return `${COLS[x] ?? ''}${size - y}`
}
