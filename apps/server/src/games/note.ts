// Запись, которую прислал браузер. Берём только то, что понимаем: чужие поля в базу и на экран не попадают.
import { type Color, isPoint, type Point } from '@tropa/go'
import type { GameRecord, HistoryItem, HistoryNote, RecordPlayer, Words } from '@tropa/protocol'
import { cleanLine } from '../clean.ts'
import type { Untrusted } from '../http/messages.ts'
import { finalStones } from './position.ts'

export type NoteRequest = Untrusted<HistoryNote>
type NoteData = Omit<HistoryItem, 'id' | 'kind' | 'at' | 'rec'>
export interface Note {
  kind: HistoryNote['kind']
  at: number
  data: NoteData
  rec: GameRecord | null
}

const KINDS: readonly unknown[] = ['bot', 'ogs', 'fox', 'sgf'] satisfies HistoryNote['kind'][]
const MAX_MOVES = 1200
const DAY = 864e5
const LONG_AGO = 1.5e12

type Loose = Record<string, unknown>
const isObject = (value: unknown): value is Loose => !!value && typeof value === 'object'
const string = (value: unknown) => (typeof value === 'string' ? value : '')
const colorOf = (value: unknown): Color | null => (value === 'B' || value === 'W' ? value : null)

/** Слова: строка или ключ с подстановками, которые переведёт экран. */
function readWords(value: unknown, max: number): Words {
  if (typeof value === 'string') return cleanLine(value, max)
  if (!isObject(value) || typeof value['t'] !== 'string') return ''
  const v: Record<string, string | number> = {}
  for (const [key, part] of Object.entries(isObject(value['v']) ? value['v'] : {}).slice(0, 8)) {
    if (!/^[a-z]{1,12}$/i.test(key)) continue
    v[key] = typeof part === 'number' && Number.isFinite(part) ? part : cleanLine(string(part), 60)
  }
  return { t: cleanLine(value['t'], max), v }
}

function readPlayer(value: unknown): RecordPlayer | null {
  if (typeof value === 'string') return { name: cleanLine(value, 40) }
  if (!isObject(value)) return null
  const { name, rank } = value
  const player: RecordPlayer = { name: readWords(name, 40) }
  if (rank !== null && rank !== undefined) player.rank = typeof rank === 'number' ? rank : readWords(rank, 20)
  return player
}

/** Ход присылают тремя способами: «Bcc», ['B', 'cc'] и { c: 'B', p: 'cc' }. */
function readMove(value: unknown, size: number): [Color, Point | null] | null {
  let color: unknown
  let point: unknown
  if (typeof value === 'string') [color, point] = [value[0], value.slice(1) || null]
  else if (Array.isArray(value)) [color, point] = value as unknown[]
  else if (isObject(value)) ({ c: color, p: point } = value)
  const side = colorOf(color)
  if (!side) return null
  point ??= null
  return point === null || isPoint(point, size) ? [side, point] : null
}

function readRecord(value: unknown, size: number): GameRecord | null {
  if (!isObject(value) || !Array.isArray(value['log'])) return null
  const log = value['log'].slice(0, MAX_MOVES).map((move) => readMove(move, size))
  if (!log.every((move) => move !== null)) return null
  const points = (list: unknown) =>
    Array.isArray(list) ? list.slice(0, 361).filter((point): point is Point => isPoint(point, size)) : []
  const setup = isObject(value['setup']) ? value['setup'] : {}
  const komi = Number(value['komi'])
  const black = value['black'] ? readPlayer(value['black']) : undefined
  const white = value['white'] ? readPlayer(value['white']) : undefined
  return {
    komi: Number.isFinite(komi) && Math.abs(komi) < 400 ? komi : null,
    me: colorOf(value['me']),
    setup: { b: points(setup['b']), w: points(setup['w']) },
    log,
    ...(black && { black }),
    ...(white && { white }),
  }
}

/** Ссылка на партию ведёт только на OGS. */
function readUrl({ url, ogs }: NoteRequest): string | null {
  if (typeof url === 'string' && /^https:\/\/online-go\.com\/[\w/.-]{1,80}$/.test(url)) return url
  const game = Number(ogs)
  return Number.isSafeInteger(game) && game > 0 ? `https://online-go.com/game/${game}` : null
}

function drawEnd(size: number, record: GameRecord | null): NoteData['pos'] {
  if (!record) return null
  try {
    return finalStones(size, record.setup, record.log)
  } catch {
    return null // без картинки
  }
}

export function readNote(note: NoteRequest): Note | null {
  const size = Number(note.n)
  if (!KINDS.includes(note.kind) || !Number.isInteger(size) || size < 2 || size > 19) return null
  const now = Date.now()
  const at = Number(note.at)
  const rec = readRecord(note.rec, size)
  const url = readUrl(note)
  const { foe, who, live, won } = note
  return {
    kind: note.kind as HistoryNote['kind'],
    at: at > LONG_AGO && at < now + DAY ? Math.round(at) : now,
    rec,
    data: {
      ...(typeof foe === 'string' && /^[a-z]{2,20}$/.test(foe) && { foe }),
      who: cleanLine(typeof who === 'string' ? who : string(live), 60),
      won: typeof won === 'boolean' ? won : null,
      sum: readWords(note.sum, 200),
      n: size,
      me: rec?.me ?? colorOf(note.me),
      len: rec?.log.length ?? 0,
      pos: drawEnd(size, rec),
      ...(url && { url }),
    },
  }
}
