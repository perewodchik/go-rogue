// Слияние прогресса с двух устройств. Пройденное не теряем, настройки берём те, что новее.
import type { Evidence, OpenGame, Saved, SavedGame } from './types.ts'

type Plain = Record<string, unknown>
const isPlain = (value: unknown): value is Plain =>
  !!value && typeof value === 'object' && !Array.isArray(value)
/** Чужая запись не должна подменить прототип объекта. */
const keysOf = (value: object) => Object.keys(value).filter((key) => key !== '__proto__')

const identity = (item: unknown): string =>
  (isPlain(item) && (item['id'] as string | undefined)) || JSON.stringify(item)
const timeOf = (item: unknown): number =>
  Number(Array.isArray(item) ? (item[0] as unknown) : (item as Plain | null)?.['at']) || 0

/** Одинаковые остаются в одном экземпляре, из двух вариантов берём ours. */
function unite<T>(ours: readonly T[] | undefined, theirs: readonly T[] | undefined): T[] {
  const byId = new Map<string, T>()
  for (const item of [...(theirs ?? []), ...(ours ?? [])]) byId.set(identity(item), item)
  return [...byId.values()]
}

const LONGEST_LIST = 200
function deepMerge(ours: unknown, theirs: unknown): unknown {
  if (theirs === null || theirs === undefined) return ours
  if (ours === null || ours === undefined) return theirs
  if (Array.isArray(ours) && Array.isArray(theirs))
    return unite<unknown>(ours, theirs)
      .sort((a, b) => timeOf(a) - timeOf(b))
      .slice(-LONGEST_LIST)
  if (isPlain(ours) && isPlain(theirs)) {
    const merged = { ...ours }
    for (const key of keysOf(theirs)) merged[key] = deepMerge(ours[key], theirs[key])
    return merged
  }
  return typeof ours === 'number' && typeof theirs === 'number' ? Math.max(ours, theirs) : ours
}
const merged = <T>(ours: T, theirs: T): T => deepMerge(ours, theirs) as T

const MOST_GAMES = 60
const mergeGames = (ours: SavedGame[], theirs: SavedGame[]) =>
  unite(ours, theirs)
    .sort((a, b) => timeOf(b) - timeOf(a))
    .slice(0, MOST_GAMES)

/** Срок повторения идёт вместе с последним ответом. */
function mergeSkill(ours: Saved['skill'], theirs: Saved['skill']): Saved['skill'] {
  const result = merged(ours, theirs) ?? {}
  for (const topic of keysOf(theirs ?? {})) {
    const their = theirs[topic] as Evidence | undefined
    const our = ours?.[topic] as Evidence | undefined
    if ((their?.last || 0) > (our?.last || 0)) result[topic] = { ...result[topic], k: their!.k } as Evidence
  }
  return result
}

const movesIn = (game: OpenGame | undefined): number => game?.log?.length ?? 0
/** Из двух незаконченных партий берём ту, где больше ходов. */
function mergeOpen(ours: Record<string, OpenGame>, theirs: Record<string, OpenGame>) {
  const result = { ...ours }
  for (const id of keysOf(theirs ?? {})) {
    if (movesIn(theirs[id]) > movesIn(ours[id])) result[id] = theirs[id]!
  }
  return result
}

const OWN_RULES = ['hero', 'done', 'beat', 'notes', 'read', 'fix', 'games', 'skill', 'open', 'set', 'since']
const KNOWN = new Set([...OWN_RULES, 'zero'])

/** theirsNewer: у чужой версии новее настройки, имя и всё незнакомое. */
export function mergeSaved(ours: Saved, theirs: Saved | null, theirsNewer: boolean): Saved {
  if (!theirs) return ours
  // На одном из устройств начали с нуля: старое не возвращаем.
  if ((ours.zero || 0) !== (theirs.zero || 0)) return (ours.zero || 0) > (theirs.zero || 0) ? ours : theirs
  const result: Saved = {
    ...ours,
    done: merged(ours.done, theirs.done),
    read: merged(ours.read, theirs.read),
    beat: merged(ours.beat, theirs.beat),
    notes: [...new Set([...(ours.notes ?? []), ...(theirs.notes ?? [])])],
    fix: unite(ours.fix, theirs.fix),
    games: mergeGames(ours.games, theirs.games),
    skill: mergeSkill(ours.skill, theirs.skill),
    open: mergeOpen(ours.open, theirs.open),
  }
  if (theirsNewer) {
    result.hero = theirs.hero || ours.hero
    result.set = { ...ours.set, ...theirs.set }
  }
  if (theirs.since) result.since = Math.min(ours.since || theirs.since, theirs.since)
  for (const key of keysOf(theirs))
    if (!KNOWN.has(key) && (theirsNewer || ours[key] === undefined)) result[key] = theirs[key]
  return result
}
