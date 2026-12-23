// Двое за доской.
import { expect } from 'vitest'
import { type Answer, Person } from './person.ts'
import type { TestServer } from './server.ts'

export type Doing = (type: string, more?: object) => Promise<Answer>

/** Действие с тем, что игрок сейчас видит на доске. */
export const player =
  (person: Person, id: string): Doing =>
  async (type, more) => {
    const { game } = await person.get(`/api/games/${id}`)
    return person.post(`/api/games/${id}/do`, { type, k: game.moves.length, marks: game.marks, ...more })
  }

export interface Pair {
  id: string
  anna: Person
  boris: Person
  /** Чёрные, если не сказано другое. */
  black: Doing
  white: Doing
  game: Answer['game']
}

export async function seatTwo(server: TestServer, terms: object = {}): Promise<Pair> {
  const [anna, boris] = [new Person(server), new Person(server)]
  const usual = { n: 9, komi: 6.5, handicap: 0, color: 'black', clock: 'none', name: 'Анна' }
  const { game } = await anna.post('/api/games', { ...usual, ...terms })
  const joined = await boris.post(`/api/games/${game.id}/join`, { name: 'Борис' })
  expect(joined.status).toBe(200)
  const { id } = game
  return { id, anna, boris, black: player(anna, id), white: player(boris, id), game: joined.game }
}

/** Ходы по очереди, «-» это пас. */
export async function playLine(
  { black, white }: Pick<Pair, 'black' | 'white'>,
  line: string,
): Promise<Answer> {
  let last: Answer | undefined
  for (const [i, point] of line.split(' ').entries()) {
    last = await (i % 2 ? white : black)(point === '-' ? 'pass' : 'move', { p: point })
    expect(last.status, `${point}: ${last.error} ${last['why'] ?? ''}`).toBe(200)
  }
  return last!
}
