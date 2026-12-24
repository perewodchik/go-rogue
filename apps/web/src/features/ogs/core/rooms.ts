// Партии, на которые мы подписаны. OGS присылает партию целиком только при входе в неё:
// чтобы получить её заново, надо сначала выйти. Выходим, когда её больше никто не смотрит.
import { on, send } from './link.ts'

const watchers = new Map<number, number>()
const inside = new Set<number>()
on('opened', () => inside.clear())

/** Входит в партию или просит прислать её заново. */
export function enterGame(id: number): void {
  if (inside.has(id)) send('game/disconnect', { game_id: id })
  if (send('game/connect', { game_id: id, chat: false })) inside.add(id)
}
/** Возвращает функцию «я больше не смотрю». */
export function watchGame(id: number): () => void {
  watchers.set(id, (watchers.get(id) ?? 0) + 1)
  let isWatching = true
  return () => {
    if (!isWatching) return
    isWatching = false
    const left = watchers.get(id)! - 1
    if (left) return void watchers.set(id, left)
    watchers.delete(id)
    if (inside.delete(id)) send('game/disconnect', { game_id: id })
  }
}
