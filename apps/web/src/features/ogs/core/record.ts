// Законченная партия с OGS: чем кончилась и как её записать.
import { type Color, otherColor } from '@tropa/go'
import type { RecordPlayer, Words } from '@tropa/protocol'
import { addGame, getSaved, wonBy } from '../../../model/index.ts'
import type { Replay } from '../../../nav/index.ts'
import { OGS } from '../../../platform/index.ts'
import { setupOf } from './position.ts'
import type { GameShot } from './OgsGame.ts'
import type { GameData } from './types.ts'

export const gameAddress = (id: number): string => `${OGS}/game/${id}`
export const isCanceled = ({ outcome = '' }: GameData): boolean => /cancel/i.test(outcome)
export const isCounted = ({ outcome = '' }: GameData): boolean => /point/i.test(outcome)
export const nameOf = ({ players }: GameData, color: Color): string =>
  (color === 'B' ? players.black : players.white).username
export const winnerOf = ({ winner, players }: GameData): Color | null =>
  winner === players.black.id ? 'B' : winner === players.white.id ? 'W' : null

/** Итог хранится ключом, а не готовой строкой: в истории её прочтут на другом языке. */
function outcomeWords(data: GameData): Words {
  const { outcome = '' } = data
  const winner = winnerOf(data)
  if (isCanceled(data)) return { t: 'Партию отменили' }
  if (!winner) return { t: 'Партия окончена' }
  const isBlack = winner === 'B'
  const points = /([\d.]+)\s*point/i.exec(outcome)
  if (points) return wonBy(isBlack, Number(points[1]))
  if (/resign/i.test(outcome)) return { t: '{foe} сдаётся', v: { foe: nameOf(data, otherColor(winner)) } }
  if (/time/i.test(outcome))
    return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
  return { t: isBlack ? 'Чёрные выиграли' : 'Белые выиграли' }
}

export function toReplay(id: number, { data, moves, me }: GameShot): Replay {
  const player = ({ username, rank }: GameData['players']['black']): RecordPlayer => ({
    name: username,
    rank,
  })
  return {
    setup: setupOf(data),
    moves: [...moves],
    komi: Number(data.komi),
    players: { B: player(data.players.black), W: player(data.players.white) },
    me,
    result: outcomeWords(data),
    date: '',
    url: gameAddress(id),
  }
}

/** Свою законченную партию кладёт в историю. Второй раз та же партия новой строки не заводит. */
export function rememberOgsGame(id: number, shot: GameShot): void {
  const { data, me } = shot
  if (!me || isCanceled(data)) return
  const { setup, moves, komi, players, result = '', url } = toReplay(id, shot)
  const old = getSaved().games.find(({ ogs }) => ogs === id)
  addGame({
    kind: 'ogs',
    who: nameOf(data, otherColor(me)),
    won: winnerOf(data) === me,
    sum: result,
    n: data.width,
    me,
    at: old?.at || (data.end_time ? data.end_time * 1000 : Date.now()),
    id: old?.id || `ogs-${id}`,
    ogs: id,
    url,
    rec: {
      komi,
      me,
      setup: { b: setup.black, w: setup.white },
      log: moves.map(({ color, point }) => [color, point]),
      black: players.B,
      white: players.W,
    },
  })
}
