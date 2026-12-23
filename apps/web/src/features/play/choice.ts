// Кого и какие условия выбрали. Помнится, пока открыто приложение: можно уйти на тропу и вернуться.
import { people, type PersonId } from '@tropa/content'
import { type Color, maxHandicap } from '@tropa/go'
import { create } from 'zustand'
import { getSaved, hasMet } from '../../model/index.ts'

interface Choice {
  rival: PersonId
  size: number
  color: Color
  handicap: number
}
export const useChoice = create<Choice>()(() => ({ rival: 'mika', size: 9, color: 'B', handicap: 0 }))

let chosen = false
export function chooseRival(rival: PersonId): void {
  chosen = true
  useChoice.setState({ rival })
}
/** Пока не выбрали сами, за доской сидит последний, с кем познакомились. */
export function seatLatest(): void {
  const state = getSaved()
  if (chosen && hasMet(state, useChoice.getState().rival)) return
  const met = (Object.keys(people) as PersonId[]).findLast((id) => hasMet(state, id))
  chooseRival(met ?? 'mika')
}
/** На маленькой доске места для форы меньше. */
export const setTerms = (terms: Partial<Omit<Choice, 'rival'>>): void =>
  useChoice.setState((old) => {
    const next = { ...old, ...terms }
    return { ...next, handicap: Math.min(next.handicap, maxHandicap(next.size)) }
  })
export type { Choice }
