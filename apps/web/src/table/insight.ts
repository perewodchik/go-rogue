// Партия изнутри: что соперник видел, почему так решил и как в неё вмешаться.
// Партия это показывает, а смотрит только панель разработчика.
import type { PersonId } from '@tropa/content'
import type { Candidate, Style } from '@tropa/engine'
import type { Board, Color, Point } from '@tropa/go'

/**
 * best: лучший из просмотренных. slack: нарочно взял не лучший. corner: занял пустой угол.
 * urgent: в партии до первого захвата снял или спас камень. late: проверил, не пора ли пасовать, и нашёл ход.
 */
export type Why = 'best' | 'slack' | 'corner' | 'urgent' | 'late' | 'pass' | 'resign'

export interface Decision {
  /** Каким по счёту ходом. */
  move: number
  color: Color
  point: Point | null
  /** Шанс того, кто ходит. */
  win: number
  why: Why
  /** Сколько думал и сколько вариантов просмотрел. */
  ms: number
  visits: number
  candidates: readonly Candidate[]
  /** Что дал бы ещё один ход по сравнению с пасом. Есть, если об этом думал. */
  gain?: number
}

export interface PlayOptions {
  /** Кто ходит за человека: он сам, движок с характером соперника или движок в полную силу. */
  me: 'hand' | 'style' | 'deep'
  /** Как ходит соперник: сам, после разрешения или вместо него ставят камни руками. */
  foe: 'auto' | 'step' | 'hand'
  /** Сколько миллисекунд думать без пауз между ходами. null: как в обычной партии. */
  ms: number | null
}

/** Что известно о партии прямо сейчас. */
export interface MatchFacts {
  rival: PersonId
  style: Style
  me: Color
  turn: Color
  board: Board
  komi: number
  handicap: number
  /** Сколько ходов сделано и сколько их в записи, если отступили назад. */
  at: number
  length: number
  /** Шанс человека после каждого хода. null: не посчитан. */
  chances: readonly (number | null)[]
  help: Readonly<Record<string, number>> | null
  /** Партия кончилась, вмешаться уже нельзя. */
  isOver: boolean
  /** Решение, которое ждёт разрешения. */
  waiting: Decision | null
}

export interface MatchInsight {
  readonly decisions: readonly Decision[]
  readonly options: PlayOptions
  read(): MatchFacts
  set(options: Partial<PlayOptions>): void
  /** Вернуться к месту после стольких ходов или снова уйти вперёд. */
  goTo(count: number): void
  /** Сходить за того, чей сейчас ход. null: пас. */
  play(point: Point | null): void
  /** Разрешить ход, который соперник выбрал. */
  approve(): void
  finish(how: 'win' | 'lose' | 'count'): void
  /** Вернуть всю помощь. */
  refill(): void
}
