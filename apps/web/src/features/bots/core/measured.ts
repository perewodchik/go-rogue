// Замер: наши боты против ботов OGS. Сыграно заранее командой `npm run rank:ogs`, здесь только итог и записи.
import type { Color } from '@tropa/go'
import { printOf } from './bots.ts'
import type { PlayedGame } from './ledger.ts'
import { type AnchorId, isAnchor, type PlayerId } from './players.ts'

/** Сила в счёте OGS: 0 это 30 кю, 30 это первый дан. */
export interface Strength {
  rank: number
  /** Края погрешности, 95%. */
  low: number
  high: number
}
/** Бот OGS, как о нём знает сам сайт. */
export interface Rival {
  ogs: number
  name: string
  rank: number
  deviation: number
}
type Packed = [black: PlayerId, white: PlayerId, winner: Color, margin: number | null, moves: string]
interface MeasuredFile {
  date: string
  /** Какой ранг у ботов OGS на самом сайте в день замера. */
  anchors: Record<AnchorId, Omit<Rival, 'name'>>
  rivals: Rival[]
  strengths: Partial<Record<PlayerId, Strength>>
  prints: Partial<Record<string, string>>
  games: Packed[]
}
export interface Measured extends Omit<MeasuredFile, 'games' | 'prints'> {
  games: PlayedGame[]
}

/** Меньше партий на доске: числа ещё заметно сдвинутся, так и пишем. */
const FULL = 400
export const isPartial = ({ games }: Measured) => games.length < FULL

/** Файл доски появляется, когда на ней сыграно достаточно. */
const FILES = import.meta.glob<{ default: unknown }>('../measured/ogs-*.json')

/** Бота с тех пор настроили иначе: ни его партии, ни его кю больше ничего не говорят. */
export function readMeasured(file: MeasuredFile, size: number, print = printOf): Measured {
  const isSame = (id: PlayerId) => isAnchor(id) || file.prints[id] === print(id, size)
  const strengths = Object.entries(file.strengths).filter(([id]) => isSame(id as PlayerId))
  return {
    date: file.date,
    anchors: file.anchors,
    rivals: file.rivals,
    strengths: Object.fromEntries(strengths),
    games: file.games.flatMap(([black, white, winner, margin, moves], i): PlayedGame[] =>
      isSame(black) && isSame(white)
        ? // Меньше нуля: с номерами партий турнира не совпадёт.
          [{ at: -1 - i, size, black, white, winner, margin, count: moves.length / 2, moves }]
        : [],
    ),
  }
}

export async function loadMeasured(size: number): Promise<Measured | null> {
  const file = await FILES[`../measured/ogs-${size}.json`]?.()
  return file ? readMeasured(file.default as MeasuredFile, size) : null
}
