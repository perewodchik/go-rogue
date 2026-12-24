// Какую партию предлагают другу. Выбор и приглашение живут, пока открыта страница.
import { type Color, maxHandicap } from '@tropa/go'
import type { ClockKind, GameView } from '@tropa/protocol'
import { create } from 'zustand'

export interface Choice {
  n: number
  color: 'black' | 'white' | 'random'
  handicap: number
  komi: number
  clock: ClockKind
}
export const useChoice = create<Choice>()(() => ({
  n: 9,
  color: 'random',
  handicap: 0,
  komi: 6.5,
  clock: 'none',
}))
export const choose = (part: Partial<Omit<Choice, 'handicap' | 'komi'>>): void =>
  useChoice.setState((choice) => ({
    ...part,
    handicap: Math.min(choice.handicap, maxHandicap(part.n ?? choice.n)),
  }))
export const stepKomi = (by: number): void => useChoice.setState(({ komi }) => ({ komi: komi + by }))
/** С форой чёрные известны заранее, а коми остаётся половинка. */
export const stepHandicap = (by: number): void =>
  useChoice.setState(({ handicap: old, komi, color }) => {
    const handicap = old + by
    if (!old) return { handicap, komi: 0.5, color: color === 'random' ? 'black' : color }
    return { handicap, komi: handicap ? komi : 6.5 }
  })

/** Приглашение, на которое ещё не ответили. Часы в нём те, что выбрали: сервер включит их позже. */
export type Invite = Pick<GameView, 'id' | 'n' | 'komi' | 'handicap' | 'color'> & { clock: ClockKind }
export const useInvite = create<{ invite: Invite | null }>()(() => ({ invite: null }))
export const setInvite = (invite: Invite | null): void => useInvite.setState({ invite })

const COLORS = { black: 'B', white: 'W', random: '?' } as const
export const colorOf = ({ color }: Pick<Choice | Invite, 'color'>): Color | '?' =>
  color in COLORS ? COLORS[color as Choice['color']] : (color as Color | '?')
