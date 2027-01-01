// Куда можно попасть: экраны со своим адресом и занятия поверх них.
import type { DistrictId, ExerciseRef, LifeBookId, PersonId } from '@tropa/content'
import type { Color, Counting, Move, Point, Position } from '@tropa/go'
import type { HistoryKind, RecordPlayer, Words } from '@tropa/protocol'

export type BookPlace =
  | { shelf: 'all' }
  /** at: номер записки или глава, например c1. */
  | { shelf: 'notes'; at?: string }
  | { shelf: 'manual'; page?: string }
/** login и join: вход и регистрация, отдельная страница без вкладок. */
export type AccountTab = 'games' | 'skills' | 'studio' | 'settings' | 'login' | 'join'
export type Route =
  | { screen: 'trail'; district?: DistrictId }
  | { screen: 'book'; place: BookPlace }
  /** course: курс «Первые 20 ходов», lesson: его занятие. life: сборник на жизнь и смерть. */
  | { screen: 'drills'; course?: true; lesson?: string; life?: LifeBookId }
  | { screen: 'play'; section?: 'friend' | 'live' | 'fox'; rival?: PersonId }
  | { screen: 'account'; tab?: AccountTab; kind?: HistoryKind }
  /** Инструменты разработчика. page: страница внутри инструмента, её понимает он сам. */
  | { screen: 'dev'; tool?: string; page?: string }
export type ScreenName = Route['screen']

/** Место, с которого доигрывают: позиция из учебника, ход из разбора или из записи. */
export interface StartPosition {
  /** За кого играет человек. */
  side: Color
  /** Чей первый ход. */
  turn: Color
  black: Point[]
  white: Point[]
  goal: Words
}
export interface FreeTerms {
  rival: PersonId
  size: number
  color?: Color
  handicap?: number
  komi?: number
  /** territory: японские правила. Без него китайские, как на тропе. */
  counting?: Counting
  start?: StartPosition
  /** Чей стол и цвета. Без него район, где человек сейчас. */
  district?: DistrictId
}
/** Сыгранная партия, которую листают. */
export interface Replay {
  setup: Position
  moves: Move[]
  komi: number | null
  players: Record<Color, RecordPlayer>
  /** За кого играл человек. null: партия чужая. */
  me: Color | null
  result?: Words
  date?: string
  /** Партия на OGS. */
  url?: string
}
export type Activity =
  /** Шаг тропы: урок, партия или сцена. */
  | { kind: 'step'; step: string }
  | { kind: 'problems'; lesson: string }
  /** Подборка задач с ветки тропы. */
  | { kind: 'set'; set: string }
  | { kind: 'topic'; topic: string }
  | { kind: 'mistakes' }
  /** Без задач: та смесь, которую не дорешали, или новая. */
  | { kind: 'mix'; items?: ExerciseRef[] }
  /** Задача сборника на жизнь и смерть, номер как в книге. inSections: счёт и итоги по двадцать пять. */
  | { kind: 'life'; book: LifeBookId; problem: number; inSections?: true }
  | { kind: 'position'; index: number }
  | { kind: 'free'; terms: FreeTerms }
  /** Продолжить партию, которую оставили на середине. */
  | { kind: 'resume'; game: string }
  /** Партия по ссылке или запись из истории. back: куда вернуться. */
  | { kind: 'game'; id: string; back?: Route }
  /** Партия на OGS: своя или чужая. */
  | { kind: 'live'; id: number }
  /** Партия на Fox. Она там одна, поэтому без номера. */
  | { kind: 'fox' }
  /** back: куда вернуться. Без него на экран, с которого открыли. */
  | { kind: 'replay'; replay: Replay; back?: Route }
