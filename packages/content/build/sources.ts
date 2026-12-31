// Чтение исходников: curriculum/ с материалами Sensei's Library и ручные данные рядом.
import { readFileSync } from 'node:fs'
import type { Color, Counting, Point } from '@tropa/go'
import type { Check, Diagram, MoveText, Reckoning } from '../src/types.ts'

const ROOT = new URL('../../../', import.meta.url)
const read = (path: string | URL) => readFileSync(new URL(path, ROOT), 'utf8')
export const readText = (path: string): string => read(path)
export const readSenseis = <T>(name: string): T => JSON.parse(read(`curriculum/senseis/${name}.json`))
export const readOwn = <T>(name: string): T =>
  JSON.parse(read(new URL(`source/${name}.json`, import.meta.url)))

export interface SenseisDiagram {
  /** Нет размера: это вырезка из доски 19×19. */
  size?: number
  black: Point[]
  white: Point[]
  labels?: string[]
  marks?: Point[]
  moves: [Color, Point][]
}
export interface SenseisLesson {
  id: string
  title: string
  skill: string
  idea: string
  diagrams: { text: string; sgf: SenseisDiagram }[]
  trap: { text: string; sgf: SenseisDiagram } | null
  pages: string[]
}

/** К чему относится правка: номер диаграммы или «trap», частая ошибка. */
type PerDiagram<T> = Record<string, T>
export interface LessonEdits {
  idea?: string
  /** Нарисовать диаграмму заново. Подпись остаётся прежней. */
  draw?: PerDiagram<Drawing>
  moves?: PerDiagram<MoveText[]>
  texts?: PerDiagram<string>
  unmark?: PerDiagram<Point[]>
  /** Где показать территорию. */
  territory?: number[]
  /** Где показать счёт. */
  count?: PerDiagram<Reckoning>
  /** Какие диаграммы лишние. */
  drop?: number[]
}
export interface Drawing {
  text?: string
  rows?: string[]
  /** Пустая доска такого размера: партия с первого хода. */
  size?: number
  /** Позиция из собрания задач. */
  problem?: string
  moves?: MoveText[]
  /** Показать территорию. */
  territory?: true
  /** И числа в её кусках. */
  parts?: Record<Point, number>
  /** Показать счёт. */
  count?: Reckoning
}
export interface ExtraSource extends Partial<Omit<Diagram, 'territory' | 'fragment'>> {
  kind: 'show' | 'solve' | 'choice' | 'dead' | 'count'
  /** Взять позицию из диаграммы этого или другого урока. */
  from?: { lesson?: string; diagram: number }
  without?: Point[]
  /** Или нарисовать её. */
  rows?: string[]
  /** Или взять из собрания задач. */
  problem?: string
  alternatives?: MoveText[][]
  before?: MoveText[]
  answers?: Color
  task?: string
  question?: string
  options?: string[]
  right?: number
  dead?: Point[]
  /** Как спрашивают о счёте. */
  counting?: Counting
  side?: Color
  lead?: Color
  given?: string
  spare?: number
  explanation?: string
}
/** Урок, у которого нет статьи в Sensei's Library. Название и навык берутся из программы. */
export interface OwnLesson {
  id: string
  idea: string
  diagrams: Drawing[]
  trap?: Drawing
  extras: ExtraSource[]
  /** Страницы Sensei's Library, откуда взяты фигуры урока. */
  sources?: string[]
}
export type ChecksSource = Record<string, Check[]>

export function toDiagram(text: string, sgf: SenseisDiagram): Diagram {
  return {
    text,
    size: sgf.size || 19,
    black: sgf.black,
    white: sgf.white,
    moves: sgf.moves.map(([color, point]): MoveText => `${color}${point}`),
    labels: Object.fromEntries((sgf.labels ?? []).map((label) => label.split(':') as [Point, string])),
    marks: sgf.marks ?? [],
    ...(!sgf.size && { fragment: true as const }),
  }
}
