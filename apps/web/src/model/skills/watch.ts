// Ищет приёмы в сыгранных партиях, пока человек занят другим, и помнит, какие уже просмотрены.
import { findGame, onGameAdded } from '../archive.ts'
import { getEngine } from '../engine.ts'
import { changeSaved, getSaved } from '../saved/store.ts'
import type { SavedGame } from '../saved/types.ts'
import { metaOf, recordEvidence } from './evidence.ts'
import { spotCases } from './spotting/spot.ts'
import { tellLevels } from './tell-levels.ts'

const REMEMBERED = 80
const AFTER_START = 2500
const AFTER_GAME = 1500

const signOf = ({ id, rec }: SavedGame): string => `${id}:${rec!.log.length}`
/** Цвет человека. У чужих партий его нет: они ничего о человеке не говорят. */
const colorIn = ({ rec, me }: SavedGame) => rec?.me ?? me

function nextGame(): SavedGame | undefined {
  const state = getSaved()
  const { read } = metaOf(state)
  return state.games
    .filter((game) => game.id && game.rec?.log && colorIn(game) && !read.includes(signOf(game)))
    .sort((a, b) => (a.at || 0) - (b.at || 0))[0]
}

const idle = () =>
  new Promise<void>((done) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 400 })
    else setTimeout(done, 16)
  })
function idleEvery(ms: number): () => Promise<void> {
  let since = performance.now()
  return async () => {
    if (performance.now() - since <= ms) return
    await idle()
    since = performance.now()
  }
}

async function look(game: SavedGame): Promise<void> {
  const request = { size: game.n || 19, me: colorIn(game)!, record: game.rec! }
  // Испорченная запись ничего не доказывает.
  const cases = await spotCases(request, await getEngine(), idleEvery(6)).catch(() => ({}))
  // Пока смотрели, начали с нуля или вошли в другой аккаунт.
  if (!findGame(getSaved(), game.id)) return
  const at = game.at || Date.now()
  const before = getSaved()
  changeSaved((state) => {
    const meta = metaOf(state)
    const read = [...meta.read.filter((sign) => sign.split(':')[0] !== game.id), signOf(game)]
    const skill = { ...state.skill, $: { ...meta, read: read.slice(-REMEMBERED) } }
    return recordEvidence({ ...state, skill }, { type: 'game', id: game.id, at, cases }, Date.now())
  })
  tellLevels(before, getSaved())
}

let busy = false
async function lookThrough(): Promise<void> {
  if (busy) return
  busy = true
  for (let game = nextGame(); game; game = nextGame()) await look(game)
  busy = false
}

export function watchGames(): void {
  setTimeout(() => void lookThrough(), AFTER_START)
  onGameAdded(() => setTimeout(() => void lookThrough(), AFTER_GAME))
}
