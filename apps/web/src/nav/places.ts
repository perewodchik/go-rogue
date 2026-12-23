// Куда можно попасть: экраны со своим адресом и занятия поверх них.
import type { DistrictId, ExerciseRef, PersonId } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import type { HistoryKind, Words } from '@tropa/protocol'

export type BookPlace =
  | { shelf: 'all' }
  /** at: номер записки или глава, например c1. */
  | { shelf: 'notes'; at?: string }
  | { shelf: 'manual'; page?: string }
export type Route =
  | { screen: 'trail'; district?: DistrictId }
  | { screen: 'book'; place: BookPlace }
  | { screen: 'drills' }
  | { screen: 'play'; section?: 'friend' | 'live' }
  | { screen: 'studio' }
  | { screen: 'account'; tab?: 'games' | 'skills' | 'login'; kind?: HistoryKind }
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
  start?: StartPosition
  /** Чей стол и цвета. Без него район, где человек сейчас. */
  district?: DistrictId
}
export type Activity =
  /** Шаг тропы: урок, партия или сцена. */
  | { kind: 'step'; step: string }
  | { kind: 'problems'; lesson: string }
  | { kind: 'topic'; topic: string }
  | { kind: 'mistakes' }
  /** Без задач: та смесь, которую не дорешали, или новая. */
  | { kind: 'mix'; items?: ExerciseRef[] }
  | { kind: 'position'; index: number }
  | { kind: 'free'; terms: FreeTerms }
  /** Продолжить партию, которую оставили на середине. */
  | { kind: 'resume'; game: string }
  /** Партия по ссылке или запись из истории. back: куда вернуться. */
  | { kind: 'game'; id: string; back?: Route }
