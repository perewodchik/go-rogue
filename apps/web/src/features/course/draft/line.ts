// Занятие, где вариант заучивают целиком. Ходы записаны для правого верхнего угла, первый ход чёрных.
import type { View } from '@tropa/board'
import { framesOf } from '../positions.ts'

/** На чём держится мысль. Без источника её в занятии быть не должно. */
export interface Proof {
  /** Статья Sensei's Library, имя из адреса. */
  article?: string
  /** Книга и страница файла. */
  book?: string
  /** Расчёт KataGo словами. */
  katago?: string
}
export interface LineMove {
  point: string
  /** Зачем этот ход. */
  why: string
  /** Подсказка словами. Угол бывает повёрнут, поэтому без «справа» и «сверху». */
  hint: string
  proof: Proof
}
/** Другой ход из той же позиции. */
export interface Branch {
  /** Сколько ходов основной линии сыграно до развилки. */
  at: number
  moves: string
  title: string
  text: string
  proof: Proof
}
export type Grade = 'good' | 'fine' | 'weak'
export interface Answer {
  /** Равноценные ходы через пробел. */
  points: string
  grade: Grade
  cost: string
  why: string
}
export interface Question {
  title: string
  setup: string
  ask: string
  answers: Answer[]
  proof: Proof
}
export interface LineLesson {
  title: string
  /** Вопрос первого шага: первый ход линии уже на доске. */
  ask: string
  lead: string
  /** Что стояло на доске до первого хода линии. */
  setup: string
  start: string
  /** Сколько первых ходов ставит программа. Пока угол симметричен, верных мест два, и учить не с чем. */
  given: number
  moves: LineMove[]
  branches: Branch[]
  /** Соперник сошёл с линии. */
  slips: Question[]
  /** Тот же угол, другая доска. */
  boards: Question[]
  sources: { name: string; about: string; link?: string }[]
}

const COLUMNS = 'ABCDEFGHJKLMNOPQRST'
const LAST = 18
/** Тот же угол в другом месте доски: 0–7, четыре угла и отражение каждого. */
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

function turnXY(x: number, y: number, turn: Turn): [number, number] {
  if (turn & 1) x = LAST - x
  if (turn & 2) y = LAST - y
  return turn & 4 ? [y, x] : [x, y]
}
/** Прочерк остаётся прочерком. */
export function turnMoves(moves: string, turn: Turn): string {
  return moves
    .split(' ')
    .filter(Boolean)
    .map((name) => {
      if (name === '-') return name
      const [x, y] = turnXY(COLUMNS.indexOf(name[0]!), 19 - Number(name.slice(1)), turn)
      return `${COLUMNS[x]}${19 - y}`
    })
    .join(' ')
}

/** Пункт повёрнутой доски обратно в правый верхний угол. */
export const turnBack = (point: string, turn: Turn): string =>
  ALL_TURNS.map((back) => turnMoves(point, back)).find((own) => turnMoves(own, turn) === point)!
const ALL_TURNS: readonly Turn[] = [0, 1, 2, 3, 4, 5, 6, 7]

/** Угол крупно: одиннадцать линий от каждого края. */
const REACH = 10
export function cornerView(turn: Turn): View {
  const [ax, ay] = turnXY(LAST, 0, turn)
  const [x0, x1] = ax ? [LAST - REACH, LAST] : [0, REACH]
  const [y0, y1] = ay ? [LAST - REACH, LAST] : [0, REACH]
  return { size: LAST + 1, x0, y0, x1, y1 }
}

/** Доска до первого хода. Пропуски в конце убирают метку последнего хода, пропуск в начале меняет цвета. */
export const openingOf = (setup: string, isSwapped = false): string => `${isSwapped ? '- ' : ''}${setup} - -`

/** Чем закончился ход ученика в линии: он верный, это описанная ветка или не то. */
export function judge(lesson: LineLesson, at: number, point: string): 'right' | Branch | 'wrong' {
  if (lesson.moves[at]?.point === point) return 'right'
  return lesson.branches.find((own) => own.at === at && own.moves.split(' ')[0] === point) ?? 'wrong'
}

/** Буквы веток, которые отходят от этого места. Две ветки могут начинаться одним ходом: буква у них общая. */
export function lettersAt(lesson: LineLesson, at: number): Record<string, string> {
  const here = lesson.branches.filter((own) => own.at === at).map(({ moves }) => moves.split(' ')[0]!)
  return Object.fromEntries([...new Set(here)].map((point, i) => [point, 'ABCDEFGH'[i]!]))
}

/** Буквы вариантов ответа. По месту на доске, а не по цене: порядок не подсказывает верный. */
export function optionsOf({ answers }: Question): Record<string, string> {
  const points = answers.flatMap((own) => own.points.split(' ')).sort()
  return Object.fromEntries(points.map((point, i) => [point, 'ABCDEFGH'[i]!]))
}

/** Можно ли поставить камень сюда по правилам. */
export function canPlay(setup: string, point: string): boolean {
  try {
    framesOf(setup, point)
    return true
  } catch {
    return false
  }
}
