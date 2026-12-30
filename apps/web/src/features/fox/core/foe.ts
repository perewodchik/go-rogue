import type { FoxPastGame } from '@tropa/protocol'
import type { SavedGame } from '../../../model/index.ts'

const LAST = 20
export interface Met {
  won: number
  lost: number
}
const count = (outcomes: boolean[]): Met => {
  const won = outcomes.filter(Boolean).length
  return { won, lost: outcomes.length - won }
}

/** Как прошли последние партии игрока. null: сайт ничего не показал. */
export function foeScore(games: readonly FoxPastGame[], name: string): Met | null {
  const last = games
    .filter(({ result }) => result.winner)
    .slice(0, LAST)
    .map(({ result, players }) => players[result.winner!].name === name)
  return last.length ? count(last) : null
}

/** Прежние партии с ним из нашей истории. Нынешняя не в счёт. */
export function metBefore(games: readonly SavedGame[], name: string, now: string): Met {
  return count(
    games
      .filter(
        ({ kind, who, won, id }) =>
          kind === 'fox' && who === name && typeof won === 'boolean' && id !== `fox-${now}`,
      )
      .map(({ won }) => !!won),
  )
}
