// Условия новой партии. Помнятся в браузере: в следующий раз остаётся нажать одну кнопку.
import type { PersonId } from '@tropa/content'
import { type Color, type Counting, maxHandicap } from '@tropa/go'
import type { ClockKind } from '@tropa/protocol'
import { create } from 'zustand'
import { readJson, writeJson } from '../../../platform/index.ts'

export type Side = Color | '?'
export interface Terms {
  size: number
  color: Side
  counting: Counting
  handicap: number
}
export interface FriendTerms extends Terms {
  clock: Exclude<ClockKind, 'none'>
  /** null: обычное для этих правил. */
  komi: number | null
}
interface Choice {
  /** null: ещё не выбирали, предлагаем равного. */
  rival: PersonId | null
  bot: Terms
  friend: FriendTerms
}

const KEY = 'tropa.play.v1'
const TERMS: Terms = { size: 9, color: 'B', counting: 'territory', handicap: 0 }
const FRESH: Choice = {
  rival: null,
  bot: TERMS,
  friend: { ...TERMS, color: '?', clock: 'day', komi: null },
}
function readChoice(): Choice {
  const saved = readJson<Partial<Choice>>(KEY)
  return {
    rival: saved?.rival ?? null,
    bot: { ...FRESH.bot, ...saved?.bot },
    friend: { ...FRESH.friend, ...saved?.friend },
  }
}

export const useChoice = create<Choice>()(readChoice)
useChoice.subscribe((choice) => writeJson(KEY, choice))

export const chooseRival = (rival: PersonId): void => useChoice.setState({ rival })

/** На маленькой доске места для форы меньше, а с форой цвета известны заранее. */
export function settle<T extends Terms>(terms: T): T {
  const handicap = Math.min(terms.handicap, maxHandicap(terms.size))
  return { ...terms, handicap, color: handicap && terms.color === '?' ? 'B' : terms.color }
}
export const setBot = (part: Partial<Terms>): void =>
  useChoice.setState(({ bot }) => ({ bot: settle({ ...bot, ...part }) }))
export const setFriend = (part: Partial<FriendTerms>): void =>
  useChoice.setState(({ friend }) => {
    // Другие правила или фора: коми снова обычное.
    const isNew = part.counting !== undefined || part.handicap !== undefined
    return { friend: settle({ ...friend, ...(isNew && { komi: null }), ...part }) }
  })

/** По японским правилам белым положено 6,5, по китайским 7,5, а с форой только половинка от ничьей. */
export function usualKomi({ counting, handicap }: Pick<Terms, 'counting' | 'handicap'>): number {
  if (handicap) return 0.5
  return counting === 'territory' ? 6.5 : 7.5
}
