// Сценарии симуляции экрана партии для вкладки «Разработка».
import type { DistrictId, PersonId } from '@tropa/content'
import { Board, type Color, coordsOf, enclosedLand, type Point, pointAt } from '@tropa/go'

export type SimKind = 'play' | 'review' | 'result' | 'online'

export interface SimScenario {
  id: string
  kind: SimKind
  title: string
  summary: string
  rival: PersonId
  district: DistrictId
  size: 9 | 13
  komi: number
  handicap?: number
  moves: readonly Point[]
  say: string
  /** Подсказки по ходу разбора (индекс хода -> комментарий). */
  notes?: Record<number, { text: string; best?: Point }>
  /** Записка в итоге партии. */
  reward?: { title: string; about: string }
  /** Таймеры в онлайн-партии. */
  clocks?: { rival: string; me: string }
}

const MOVES_9: readonly Point[] = [
  'C3',
  'G7',
  'G3',
  'C7',
  'E5',
  'E7',
  'C5',
  'D6',
  'D5',
  'F5',
  'F4',
  'F6',
  'E4',
  'D7',
  'B6',
  'B7',
]

const MOVES_13: readonly Point[] = [
  'D4',
  'K10',
  'K4',
  'D10',
  'G7',
  'G10',
  'D7',
  'F9',
  'F7',
  'H8',
  'H6',
  'J8',
  'J6',
  'E10',
]

export const SCENARIOS: readonly SimScenario[] = [
  {
    id: 'play',
    kind: 'play',
    title: 'Партия 9×9 (идёт игра)',
    summary: 'Живая доска с ходами, Чай/Песок/Веер, Пас и быстрыми переключателями без сайдбара.',
    rival: 'ryoko',
    district: 'temple',
    size: 9,
    komi: 6.5,
    moves: MOVES_9,
    say: 'Центр ещё открыт — попробуй забрать инициативу.',
  },
  {
    id: 'play13',
    kind: 'play',
    title: 'Партия 13×13 (с форой)',
    summary: 'Большая доска 13×13: проверка читаемости и кнопок под большим пальцем.',
    rival: 'enso',
    district: 'salon',
    size: 13,
    komi: 0.5,
    handicap: 2,
    moves: MOVES_13,
    say: 'На 13×13 не спеши в один угол — смотри на всю доску.',
  },
  {
    id: 'review',
    kind: 'review',
    title: 'Разбор партии',
    summary: 'Пролистывание ходов, показ лучшего хода и комментарий тренера прямо под рукой.',
    rival: 'mika',
    district: 'market',
    size: 9,
    komi: 6.5,
    moves: MOVES_9,
    say: 'Здесь стоило укрепить угол вместо прыжка в центр.',
    notes: {
      10: { text: 'Хороший плотный ход: чёрные давят на центр и держат угол.', best: 'F4' },
      12: { text: 'Белые тянутся вверх — здесь лучше было сразу отрезать на E6.', best: 'E6' },
      14: { text: 'Чёрные усиливают нижнюю стенку. Следующий ключевой пункт — C6.', best: 'C6' },
      16: { text: 'Сейчас у чёрных небольшой перевес по территории внизу.', best: 'G5' },
    },
  },
  {
    id: 'result',
    kind: 'result',
    title: 'Итог партии + записка',
    summary: 'Подсчёт территории на доске, итоговый счёт, полученная записка и переход к разбору.',
    rival: 'nao',
    district: 'tea',
    size: 9,
    komi: 6.5,
    moves: MOVES_9,
    say: 'Отличная партия! Забирай записку, ты её заслужил.',
    reward: {
      title: 'Кто ходит следующим',
      about: 'Сэнтэ: ход, на который приходится отвечать',
    },
  },
  {
    id: 'online',
    kind: 'online',
    title: 'Онлайн-партия (с таймером)',
    summary: 'Макет живой партии с часами соперника и игрока, счётом и быстрым пасом.',
    rival: 'goro',
    district: 'port',
    size: 9,
    komi: 6.5,
    moves: MOVES_9.slice(0, 12),
    say: 'Таймер идёт. Ход чёрных.',
    clocks: { rival: '04:18', me: '04:42' },
  },
]

export const findScenario = (id: string | undefined): SimScenario | null =>
  SCENARIOS.find((item) => item.id === id) ?? null

export interface Replayed {
  board: Board
  captured: Record<Color, number>
  turn: Color
  last: Point | null
}

/** Проигрывает список ходов на чистой доске. */
export function replayMoves(size: number, moves: readonly Point[]): Replayed {
  const board = new Board(size)
  const captured: Record<Color, number> = { B: 0, W: 0 }
  let turn: Color = 'B'
  let last: Point | null = null
  for (const point of moves) {
    const res = board.play({ point, color: turn })
    if (res.ok) {
      captured[turn] += res.captured.length
      last = point
    }
    turn = turn === 'B' ? 'W' : 'B'
  }
  return { board, captured, turn, last }
}

/** Находит разумный свободный пункт рядом с последним ходом для симуляции ответа или подсказки. */
export function pickNear(board: Board, color: Color, anchor: Point | null): Point | null {
  const { size } = board
  const [ax, ay] = anchor ? coordsOf(anchor) : [Math.floor(size / 2), Math.floor(size / 2)]
  const candidates: [Point, number][] = []
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const point = pointAt(x, y)
      if (board.at(point)) continue
      if (!board.copy().play({ point, color }).ok) continue
      const dist = Math.abs(x - ax) + Math.abs(y - ay)
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y)
      const score = Math.abs(dist - 2) + (edge === 0 ? 4 : 0)
      candidates.push([point, score])
    }
  candidates.sort((a, b) => a[1] - b[1])
  return candidates[0]?.[0] ?? null
}

/** Быстрая оценка счёта для кнопки «Веер» и экрана итога. */
export function estimateScore(board: Board, captured: Record<Color, number>, komi: number) {
  const land = enclosedLand(board)
  const black = land.B.length + captured.B
  const white = land.W.length + captured.W + komi
  return { land, black, white }
}
