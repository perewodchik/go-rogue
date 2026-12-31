// Занятие, где вариант заучивают целиком. Ходы записаны для правого верхнего угла, первый ход чёрных.
import type { View } from '@tropa/board'
import { framesOf } from '../positions.ts'

/** На чём держится мысль. Без источника её в занятии быть не должно. Слова добавляет окно «Источники». */
export interface Proof {
  /** Статья Sensei's Library, имя из адреса. */
  article?: string
  /** Книги и страницы файла: 'basic 52; beginning 20–23'. Названия в books.ts. */
  book?: string
  /** Сколько очков теряет ход по расчёту KataGo. Другой ход называют по имени: '0; S16 0.5'. */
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
export interface Way {
  moves: string
  title: string
  text: string
  proof: Proof
}
export interface Branch extends Way {
  /** Сколько ходов основной линии сыграно до развилки. */
  at: number
  /** Варианты с общим началом: оно в moves, а здесь то, что идёт после него. */
  ways?: Way[]
}
export type Grade = 'good' | 'fine' | 'weak'
export interface Answer {
  /** Равноценные ходы через пробел. */
  points: string
  /** Сколько очков теряет по сравнению с лучшим. */
  loss: number
  why: string
}
export interface Question {
  title: string
  setup: string
  ask: string
  answers: Answer[]
  proof: Proof
}
/** Одна линия, которую учат наизусть. */
export interface Part {
  /** Что стояло на доске до первого хода линии. */
  setup: string
  start: string
  /** Сколько первых ходов ставит программа. Пока угол симметричен, верных мест два, и учить не с чем. */
  given: number
  /** То же, когда тему не называют: по этим ходам линию уже не спутать с другой. */
  known: number
  moves: LineMove[]
  /** Почему вариант на этом кончается и что бывает потом. */
  end: { text: string; proof: Proof }
  branches: Branch[]
}
interface Source {
  article?: string
  /** Короткое имя и, если речь о главе, страницы: 'attack 4–18'. */
  book?: string
  /** Не статья и не книга: программа. */
  name?: string
  about: string
}
export interface LineLesson {
  /** Он же в адресе и в прогрессе: не менять. Название и описание в briefs.ts. */
  id: string
  /** Вопрос первого шага: первый ход первой линии уже на доске. */
  ask: string
  lead: string
  parts: Part[]
  /** Соперник сошёл с линии. */
  slips: Question[]
  /** Тот же угол, другая доска. */
  boards: Question[]
  sources: Source[]
}
/** На что смотреть, когда выбираешь вариант. */
export interface Point {
  title: string
  text: string
  setup: string
  line: string
  /** Показать всю доску, а не угол. */
  isWhole?: boolean
  proof: Proof
}
/** Занятие без новой линии: учит выбирать. */
export interface ChoiceLesson {
  id: string
  points: Point[]
  boards: Question[]
  sources: Source[]
}

/** 0,3 очка это погрешность расчёта. */
export const gradeOf = ({ loss }: Answer): Grade => (loss < 0.3 ? 'good' : loss < 0.6 ? 'fine' : 'weak')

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
export function judge(part: Part, at: number, point: string): 'right' | Branch | 'wrong' {
  if (part.moves[at]?.point === point) return 'right'
  return part.branches.find((own) => own.at === at && own.moves.split(' ')[0] === point) ?? 'wrong'
}

export const firstOf = ({ moves }: Way): string => moves.split(' ')[0]!
/** Буквы вариантов на доске. Первые ходы у вариантов разные, за этим следит тест. */
export const lettersOf = (ways: readonly Way[]): Record<string, string> =>
  Object.fromEntries(ways.map((way, i) => [firstOf(way), 'ABCDEFGH'[i]!]))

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
