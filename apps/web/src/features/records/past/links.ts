// Партия по ссылке с OGS или Fox, без поиска по нику.
import { i18n } from '@tropa/i18n'
import { parseSgf } from '@tropa/go'
import type { Words } from '@tropa/protocol'
import { open, type Replay } from '../../../nav/index.ts'
import { fromSgf } from '../replays.ts'
import { foxPast } from './fox-past.ts'
import { askJson, ogsPast, type OgsPastGame, readOgsGame } from './ogs-past.ts'
import type { PastServer } from './past-game.ts'
import { toReplay } from './past.ts'

const LINKS: Record<PastServer, RegExp> = {
  ogs: /online-go\.com\/(?:game|game\/view|api\/v1\/games)\/(\d+)/i,
  fox: /[?&]chessid=(\d+)/i,
}
/** Номер партии из ссылки. null: это не ссылка, а ник. */
export const gameIn = (from: PastServer, text: string): string | null => LINKS[from].exec(text)?.[1] ?? null
/** Ссылка есть, а партии в ней не видно. */
export const isOddLink = (text: string): boolean => /^https?:|\.com\b|\//i.test(text)

async function openOgs(id: string): Promise<void> {
  const { t } = i18n.now
  const raw = await askJson<OgsPastGame>(`games/${id}`)
  const [game] = readOgsGame(raw)
  if (!game) throw new Error(t('Доску такого размера здесь не открыть.'))
  if (!raw.ended) return open({ kind: 'live', id: Number(id) })
  open({ kind: 'replay', replay: toReplay(game, await ogsPast.record(id), '') })
}

/** По китайским правилам Fox пишет в запись половину коми: 3,75 это 7,5. */
export const foxKomi = (komi: number | null): number | null =>
  komi === 3.75 || komi === 3.25 ? komi * 2 : komi
async function openFox(id: string): Promise<void> {
  const record = parseSgf(await foxPast.record(id))
  const replay: Replay = fromSgf(record)
  const { result } = record
  // Разницу в записи Fox считает в своих единицах, поэтому говорим только, кто выиграл.
  const isScore = result?.winner && result.by === 'score'
  const won: Words = { t: result?.winner === 'B' ? 'Чёрные выиграли' : 'Белые выиграли' }
  open({
    kind: 'replay',
    replay: { ...replay, komi: foxKomi(record.komi), ...(isScore && { result: won }) },
  })
}
export const openLink = (from: PastServer, id: string): Promise<void> =>
  from === 'ogs' ? openOgs(id) : openFox(id)
