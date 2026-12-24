// Партия в списке: своя запись из браузера или строка истории с сервера. Показываем их вместе.
import { type PersonId, people } from '@tropa/content'
import { type Color, type Point, type Position, replay } from '@tropa/go'
import type { Translator } from '@tropa/i18n'
import type { GameResult, HistoryItem, HistoryKind, Words } from '@tropa/protocol'
import { phraseText, resultMessage, type SavedGame, sumText } from '../../../model/index.ts'

export interface GameEntry {
  id: string
  kind: HistoryKind
  at?: number
  n: number
  won: boolean | null
  me?: Color | null
  who?: string
  foe?: string
  face?: string | null
  sum?: Words
  result?: GameResult
  /** Аккаунт соперника удалён. */
  gone?: boolean
  url?: string
  /** true: сама запись на сервере. */
  rec?: SavedGame['rec'] | boolean
  pos?: HistoryItem['pos']
}

export const personOf = ({ foe }: GameEntry): PersonId | null =>
  foe && Object.hasOwn(people, foe) ? (foe as PersonId) : null
export function rivalName(game: GameEntry, { t }: Translator): string {
  const person = personOf(game)
  if (person) return t(people[person].name)
  return phraseText(game.who) || (game.kind === 'guest' ? t('Гость') : t('Соперник'))
}
export function outcome({ won, result }: GameEntry, { t }: Translator): string {
  if (won === true) return t('Победа')
  if (won === false) return t('Поражение')
  return result && !result.winner ? t('Ничья') : t('Запись')
}
export function summary(game: GameEntry, { t }: Translator): string {
  const { result, me, gone, who, sum } = game
  if (result) return phraseText(resultMessage(result, me, gone ? t('Аккаунт удалён') : who || t('Гость')))
  return sum ? sumText({ sum }).replace(/[.。]$/, '') : ''
}

const pairs = (text: string): Point[] => text.match(/../g) ?? []
/** Чем партия кончилась на доске. null: записи ходов нет. */
export function lastPosition({ n, pos, rec }: GameEntry): Position | null {
  if (pos) return { size: n || 19, black: pairs(pos.b), white: pairs(pos.w) }
  if (!rec || rec === true) return null
  const moves = (rec.log ?? []).map((move: [Color, Point | null] | string) =>
    // Старые записи хранили ход одной строкой: «Bcb».
    typeof move === 'string'
      ? { color: move[0] as Color, point: move.slice(1) || null }
      : { color: move[0], point: move[1] || null },
  )
  try {
    const setup = { size: n, black: rec.setup?.b ?? [], white: rec.setup?.w ?? [] }
    return { size: n, ...replay(setup, moves).stones() }
  } catch {
    return null
  }
}

/** Свои записи и серверные в одном списке, новые сверху. loaded: дальше этого места сервер ещё не прислал. */
export function joinGames(
  own: readonly GameEntry[],
  far: readonly GameEntry[],
  loaded?: number,
): GameEntry[] {
  const byId = new Map<string, GameEntry>()
  for (const game of [...own, ...far]) {
    const known = byId.get(game.id)
    const foe = known?.foe || game.foe
    byId.set(game.id, known ? { ...known, ...game, rec: known.rec || game.rec, ...(foe && { foe }) } : game)
  }
  const all = [...byId.values()].sort((a, b) => (b.at || 0) - (a.at || 0))
  return loaded ? all.filter((game) => (game.at || 0) >= loaded) : all
}
