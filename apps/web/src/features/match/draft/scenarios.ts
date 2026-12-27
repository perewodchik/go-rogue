// Сценарии и режимы симуляции партии: Бот с тропы, С другом по ссылке, OGS и Fox.
import type { DistrictId, PersonId } from '@tropa/content'
import { type Color, coordsOf, type Point, pointAt } from '@tropa/go'

export type BoardSize = 9 | 13 | 19
export type SimMode = 'bot' | 'friend' | 'ogs' | 'fox'

/** auto: как в телефоне или на компьютере. */
export type NightChoice = 'auto' | 'on' | 'off'

export interface SimOptions {
  night: NightChoice
  arrows: boolean
  /** Камень и пас ставят в два шага. */
  confirm: boolean
  /** Показывать, что пишет соперник. */
  letters: boolean
  /** Стучать последние секунды. */
  hurry: boolean
}

export interface SimScenario {
  id: string
  mode: SimMode
  title: string
  summary: string
  rival: PersonId
  onlineName?: string
  onlineRank?: string
  myRank?: string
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
    mode: 'bot',
    title: 'С соперником с тропы (9×9)',
    summary: 'Портрет, реплики, чай, песок и веер с остатком, пас и сдача.',
    rival: 'ryoko',
    district: 'temple',
    size: 9,
    moves: MID_9,
  },
  {
    id: 'b19',
    mode: 'bot',
    title: 'Полный гобан 19×19',
    summary:
      'Полная доска, на которой пальцем легко промахнуться: ход подтверждают, а камень можно сдвинуть стрелками.',
    rival: 'nao',
    district: 'tea',
    size: 19,
    moves: MID_19,
  },
  {
    id: 'friend',
    mode: 'friend',
    title: 'С другом по ссылке (13×13)',
    summary: 'Живой соперник: часы, чат, просьба вернуть ход, пас и сдача.',
    rival: 'mika',
    onlineName: 'Алексей',
    district: 'market',
    size: 13,
    moves: MID_13,
  },
  {
    id: 'ogs',
    mode: 'ogs',
    title: 'Онлайн OGS (19×19, рейтинг)',
    summary: 'Ранги, основное время и бё-ёми, чат, возврат хода с согласия соперника, без подсказок.',
    rival: 'enso',
    onlineName: 'akira_k',
    onlineRank: '8 кю',
    myRank: '9 кю',
    district: 'salon',
    size: 19,
    moves: MID_19,
  },
  {
    id: 'fox',
    mode: 'fox',
    title: 'Онлайн Fox (19×19, в зачёт)',
    summary: 'Бё-ёми с первой секунды, чат, а в «Ещё» подсчёт, ничья и сдача.',
    rival: 'goro',
    onlineName: '星阵小狐',
    onlineRank: '7 кю',
    myRank: '8 кю',
    district: 'port',
    size: 19,
    moves: MID_19,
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

export const MODE_META: Record<SimMode, { label: string; foe: string; foeRank: string; myRank: string }> = {
  bot: { label: 'Бот', foe: '', foeRank: '', myRank: '' },
  friend: { label: 'Друг', foe: 'Алексей', foeRank: '', myRank: '' },
  ogs: { label: 'OGS', foe: 'akira_k', foeRank: '8 кю', myRank: '9 кю' },
  fox: { label: 'Fox', foe: '星阵小狐', foeRank: '7 кю', myRank: '8 кю' },
}

const COLS = 'ABCDEFGHJKLMNOPQRST'
export function formatPoint(point: Point | null, size: number): string {
  if (!point) return ''
  const [x, y] = coordsOf(point)
  return `${COLS[x] ?? ''}${size - y}`
}
