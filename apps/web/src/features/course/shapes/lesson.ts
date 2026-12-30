// Из чего состоит занятие про формы. Цвет и угол позиции меняются,
// поэтому в словах нет ни цвета, ни сторон доски.
import type { Color } from '@tropa/go'
import type { LineLesson, Proof } from '../corners/line.ts'
import type { Look } from './shape.ts'

/** Форма, которую запоминают. */
export interface Form {
  position: string
  title: string
  /** Что запомнить. Эти же слова стоят в ответе, когда форму вспоминают. */
  rule: string
  proof: Proof
  /** Что показать в разборе: игру, которую начинает соперник или сама группа. */
  shows: { line?: 'foe' | 'own'; text: string }[]
}
/** Позиция с вопросом «что с группой». */
export interface Quiz extends Look {
  why: string
}
/** Две почти одинаковые позиции. */
export interface Pair extends Quiz {
  before: string
  /** Что изменилось. */
  change: string
}
export interface Prove extends Quiz {
  /** За кого играет ученик: за группу или против неё. */
  side: 'own' | 'foe'
}
export interface ShapeLesson {
  /** Он же в адресе и в прогрессе: не менять. Название и описание в briefs.ts. */
  id: string
  lead: string
  forms: Form[]
  pairs: Pair[]
  quiz: Quiz[]
  prove: Prove[]
  sources: LineLesson['sources']
}
/** Доска из нескольких групп: где нужен ход. */
export interface WholeBoard {
  /** Кем играет ученик. */
  color: Color
  groups: Look[]
  /** Номер группы. Нет: играть надо в другом месте. */
  answer?: number
  /** Ходы по пустым местам, чтобы доска была похожа на партию. */
  black: string
  white: string
  why: string
}
/** Правило занятия и доска к нему: посчитанная позиция или просто камни, если форму не считали. */
export type Point = { title: string; text: string; proof: Proof } & (
  { look: Look; stones?: never } | { stones: { black: string; white: string }; look?: never }
)
export interface BoardsLesson {
  id: string
  points: Point[]
  boards: WholeBoard[]
  sources: LineLesson['sources']
}
