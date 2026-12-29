// Какую доску разбирают. Доски просят открыть анализ здесь, а само окно рисует features/study.
import { type Mark, type View, wholeBoard } from '@tropa/board'
import { type Color, type Move, otherColor, type Position } from '@tropa/go'
import type { Stones, WireMove } from '@tropa/protocol'
import { create } from 'zustand'
import type { Desk } from '../desk.ts'

/**
 * Чем помогает компьютер. own: ничем, человек сам ведёт ветки и видит, что уже окружено.
 * count: считает территорию и счёт. full: ещё и подсказывает лучшие ходы.
 */
export type StudyHelp = 'own' | 'count' | 'full'

export interface Study {
  /** По нему находят ветки, которые человек оставил здесь в прошлый раз. */
  id: string
  title: string
  setup: Position
  /** Чей ход в начальной позиции. */
  turn: Color
  moves: readonly Move[]
  /** После какого хода открыть. */
  at: number
  /** null: счёта у этой позиции нет. */
  komi: number | null
  view: View
  /** Метки рисунка: видны, пока на доске начальная позиция. */
  marks: readonly Mark[]
  help: StudyHelp
  /** Когда компьютер поможет больше: после партии или после ответа. */
  until?: 'game' | 'answer' | undefined
}

type Asked = Pick<Study, 'title' | 'setup' | 'help'> & Partial<Study>

/** Дополняет то, чего доска не сказала: вся доска, коми нет, открыть на последнем ходу. */
export function studyOf({ title, setup, help, moves = [], ...rest }: Asked): Study {
  const { size, black, white } = setup
  const { view = wholeBoard(size) } = rest
  const line = moves.map(({ color, point }) => color + (point ?? ''))
  return {
    id: [size, black.join(''), white.join(''), line.join('')].join('/'),
    turn: moves[0]?.color ?? 'B',
    at: moves.length,
    komi: null,
    marks: [],
    ...rest,
    ...{ title, setup, help, moves, view },
  }
}

/** Партия, которую ведёт сервер. */
interface ServedGame {
  id: string
  n: number
  komi: number
  handicap: number
  setup: Stones
  moves: readonly WireMove[]
  phase: string
}
/** Партия с человеком: пока она идёт, компьютер не помогает ни территорией, ни счётом. */
export function studyOfServed(
  { id, n, komi, handicap, setup, moves, phase }: ServedGame,
  title: string,
): Study {
  const isOver = phase === 'end'
  return studyOf({
    ...{ id, title, komi },
    setup: { size: n, black: setup.b, white: setup.w },
    moves: moves.map(({ c, p }) => ({ color: c, point: p })),
    turn: moves[0]?.c ?? (handicap > 1 ? 'W' : 'B'),
    help: isOver ? 'full' : 'own',
    until: isOver ? undefined : 'game',
  })
}

/** Позиция, которая сейчас на столе урока. Пока ждут ответа, лучших ходов не показываем. */
export function studyOfDesk({ table, state, right }: Desk, title: string): Study {
  const { board, picture } = table
  const { turn, last } = table.report()
  const before = last && table.at(last)
  return studyOf({
    title: state.getState().content.title ?? title,
    setup: { size: board.size, ...board.stones() },
    turn: turn ?? (before ? otherColor(before) : 'B'),
    ...picture,
    help: right ? 'count' : 'full',
    until: right ? 'answer' : undefined,
  })
}

const useOpened = create<{ study: Study | null }>(() => ({ study: null }))
export const useStudy = (): Study | null => useOpened(({ study }) => study)

export function openStudy(study: Study): void {
  useOpened.setState({ study })
}
export const closeStudy = (): void => useOpened.setState({ study: null })
/** Партия идёт дальше, а её разбирают: окно узнаёт о новых ходах и о конце. */
export function followStudy(next: Study): void {
  const { study } = useOpened.getState()
  if (study?.id === next.id) useOpened.setState({ study: next })
}
