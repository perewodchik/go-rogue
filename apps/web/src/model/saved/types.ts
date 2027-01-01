// Прогресс игрока в формате tropa.v1. Имена полей короткие, потому что так он уже лежит у людей
// в браузерах и на сервере. Менять их нельзя.
import type { ExerciseRef, HeroId, SkipLevel } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import type { GameRecord, HistoryKind, Words } from '@tropa/protocol'

export interface Hero {
  name: string
  face: HeroId
}
/** Счёт с соперником на одном шаге тропы. */
export interface DuelRecord {
  /** Победы. */
  w: number
  /** Поражения. */
  l: number
  /** Фора, которую соперник даст в следующей партии. */
  h?: number
  /** Сколько побед или поражений подряд. */
  s?: number
}
export interface SavedGame {
  id: string
  kind: HistoryKind
  at?: number
  /** Персонаж. У партий с людьми вместо него who. */
  foe?: string
  who?: string
  won: boolean | null
  sum: Words
  n: number
  me?: Color | null
  rec?: GameRecord
  ogs?: number
  url?: string
  [more: string]: unknown
}
export interface OpenMove {
  c: Color
  p: Point | null
  /** Шанс игрока после хода, если соперник его посчитал. */
  w?: number | null
  /** Насколько шанс упал из-за этого хода. */
  drop?: number
}
/** Партия с персонажем, которую оставили на середине. */
export interface OpenGame {
  /** С чем она начиналась. */
  D: { id: string; foe: string; [terms: string]: unknown }
  /** Фора. */
  ho: number
  log: OpenMove[]
  /** Сколько помощи осталось. */
  help?: Record<string, number> | null
}
/** auto: как в телефоне или на компьютере. */
export type Tone = 'auto' | 'light' | 'dark'
export interface Settings {
  /** Район, по цветам которого красить приложение, или auto. */
  theme: string
  scene: string
  board: string
  stones: string
  coords: boolean
  sound: boolean
  light: boolean
  /** Тёмное приложение, чтобы играть ночью. */
  tone: Tone
  /** Закрашивать территорию в партиях. В уроках она видна всегда. */
  land: boolean
}
/** Где человек остановился в книге. */
export interface Bookmark {
  last?: string
  note?: string
  page?: string
  num?: boolean
}

export type Yes = 1
/** Чем подтверждается навык одной темы. Время в миллисекундах. */
export interface Evidence {
  /** Когда пройден урок. */
  seen?: Record<string, number>
  /** Когда вопрос решён. */
  ok?: Record<string, number>
  /** Когда выиграна позиция. */
  pos?: Record<string, number>
  /** Ответы в смеси из прежних версий: не читаем. */
  mix?: [at: number, good: 0 | 1][]
  /** Случаи из партий, последние десять. */
  game?: { id: string; at: number; ok: 0 | 1 }[]
  /** Срок повторения и ступень из прежних версий: не читаем, но при слиянии храним. */
  last?: number
  k?: number
  top?: number
}
/** Недорешанная смесь. */
export interface OpenMix {
  /** Что осталось решить. */
  items: ExerciseRef[]
  /** Уже решённое: тема и получилось ли с первого раза. */
  res: [topic: string | undefined, good: 0 | 1][]
}
export interface SkillMeta {
  v: number
  /** Партии, в которых уже искали случаи: «номер:ходов». */
  read: string[]
  mix?: OpenMix | null
}

export interface Saved {
  hero: Hero
  done: Record<string, Yes>
  beat: Record<string, DuelRecord>
  /** Русские названия записок. */
  notes: string[]
  read: Record<string, Yes>
  /** Ошибки, которые вернутся на повторение. */
  fix: ExerciseRef[]
  games: SavedGame[]
  /** Доказательства по темам, а под ключом $ служебное: см. evidence.ts. */
  skill: Record<string, Evidence | SkillMeta>
  open: Record<string, OpenGame>
  set: Settings
  book?: Bookmark
  skip?: SkipLevel
  /** Сколько раз ошиблись в задачах шага или ветки: после трёх их можно пропустить. */
  miss?: Record<string, number>
  since?: number
  /** Когда начали с нуля. */
  zero?: number
  /** Что записало более новое приложение: храним, не разбираясь. */
  [unknown: string]: unknown
}
