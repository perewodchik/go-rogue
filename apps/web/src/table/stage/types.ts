// Что партия рассказывает столу. Он один для соперников с тропы, друга, OGS и Fox и о них не знает.
import type { PersonId } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import type { IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import type { Study } from '../study/study.ts'

export interface StageClock {
  /** «4:05», а при подсчёте очки. */
  time: string
  /** Мелко рядом: «3×30». */
  note?: string | undefined
  /** То же словами. */
  about?: string | undefined
  /** Сколько секунд осталось. Нет: это не часы. */
  seconds?: number
  /** Время почти вышло. */
  isLow?: boolean
}
export interface StageSide {
  color: Color
  name: string
  /** Сила или где человек сейчас. */
  rank: string
  captured: number
  isActive: boolean
  /** Чей ход или кто спасовал. Видно, если часов нет. */
  state: string
  clock: StageClock | null
  /** Лицо вместо камня. */
  face?: ReactNode
}

export interface StageAction {
  id: string
  icon: IconName
  label: string
  /** Что делает, если одного слова мало. */
  about: string
  /** row: в ряду под доской, не больше трёх с чатом. menu: в «Ещё». */
  place: 'row' | 'menu'
  disabled?: boolean
  /** Сколько раз ещё можно и сколько было. */
  left?: { count: number; of: number }
  badge?: number
  /** Обратно не вернуть. */
  isGrave?: boolean
  /** Переспросить, если ходы подтверждают. */
  question?: string
  /** Страница на другом сайте. */
  href?: string
  press(): void
}
/** Вопрос вместо кнопок партии. Сам вопрос стоит строкой выше. */
export interface StageAsk {
  yes: string
  no: string
  isBusy?: boolean
  /** Согласие уже дали: ждём соперника. */
  isAnswered?: boolean
  onYes(): void
  onNo(): void
}
/** Чей ход и куда можно. */
export interface StageTurn {
  color: Color
  refuses(point: Point): boolean
}

export interface Letter {
  id: string | number
  isMine: boolean
  author: string
  text: string
  at: string
}
export interface StageChat {
  letters: readonly Letter[]
  /** false: не ушло, пусть останется в поле. */
  send(text: string): void | Promise<boolean>
}

/** Подсчёт, итог или разбор вместо кнопок партии. */
export interface StageTalk {
  /** Игроки уже есть в словах, например в табло: дощечки повторили бы их. */
  hasFoe?: boolean | undefined
  words: ReactNode
  keys: ReactNode
  /** Новый разговор: фокус на главной кнопке. */
  key: unknown
}

/** Всё о партии на этот миг. */
export interface StageGame {
  title: string
  /** Под названием: ход и главные условия. */
  brief: string
  /** Все условия, для «Ещё». */
  terms: readonly string[]
  /** Сколько ходов сделано. */
  moves: number
  /** Наверху и внизу. null: во время разговора дощечки не видно. */
  foe: StageSide | null
  me: StageSide | null
  /** Персонаж: на широком окне его видно целиком. */
  person?: PersonId
  /** Что персонаж сказал. */
  said?: string
  /** Обычная строка: чей ход. */
  status: string
  /** Важное: вопрос, просьба, обрыв связи. Видно на любом окне. */
  news: string
  /** null: ходить сейчас не нам. */
  turn: StageTurn | null
  /** Доска отвечает на нажатия сама: отмечают мёртвых, разбирают партию. */
  isBoardFree?: boolean
  actions: readonly StageAction[]
  ask: StageAsk | null
  chat: StageChat | null
  talk: StageTalk | null
  /** Позиция для окна разбора. */
  study?: Study | null
}
