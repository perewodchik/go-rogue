// Разные записи в одном виде: из истории, с сервера, из файла SGF.
import { people } from '@tropa/content'
import { type Color, type Move, type Point, otherColor, type SgfPlayer, type SgfRecord } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { GameRecord, GameView, OpenRecord, RecordPlayer, Words } from '@tropa/protocol'
import { findPerson, playerName, resultMessage, type SavedGame, seatName, wonBy } from '../../model/index.ts'
import type { Replay } from '../../nav/index.ts'

/** Старые записи хранили ход одной строкой: «Bcb». */
const toMove = (move: [Color, Point | null] | string): Move =>
  typeof move === 'string'
    ? { color: move[0] as Color, point: move.slice(1) || null }
    : { color: move[0], point: move[1] || null }

type Kept = (SavedGame | OpenRecord) & Partial<Pick<OpenRecord, 'by' | 'mine' | 'result'>>

/** Своя запись из браузера или любая с сервера. */
export function fromHistory(game: Kept, rec: Partial<GameRecord>): Replay {
  const { by, result, n, at, url } = game
  const isOthers = !!by && !game.mine
  const person = findPerson(game.foe)
  const mine: RecordPlayer = { name: isOthers ? by.name : playerName() }
  const foe: RecordPlayer = {
    name: person ? i18n.now.t(people[person].name) : game.who || i18n.now.t('Соперник'),
  }
  const me = rec.me || game.me || null
  /** «Вы 41, Мика 40» про чужую партию неправда. */
  const words = isOthers && game.kind === 'bot' ? '' : game.sum
  return {
    setup: { size: n, black: rec.setup?.b ?? [], white: rec.setup?.w ?? [] },
    komi: rec.komi ?? null,
    moves: (rec.log ?? []).map(toMove),
    players: {
      B: rec.black || (me === 'W' ? foe : mine),
      W: rec.white || (me === 'W' ? mine : foe),
    },
    me,
    result: result ? resultMessage(result, me, foe.name as string) : words,
    date: at ? i18n.now.date(at) : '',
    url,
  }
}

/** Законченная партия по ссылке. */
export function fromFriendGame({ n, komi, setup, moves, players, you, result, ended }: GameView): Replay {
  return {
    setup: { size: n, black: setup.b, white: setup.w },
    komi,
    moves: moves.map(({ c, p }) => ({ color: c, point: p })),
    players: { B: { name: seatName(players.B) }, W: { name: seatName(players.W) } },
    me: you,
    result: resultMessage(result!, you, seatName(you && players[otherColor(you)])),
    date: ended ? i18n.now.date(ended) : '',
  }
}

const toPlayer = ({ name, rank }: SgfPlayer, noName: string): RecordPlayer => ({
  name: name || { t: noName },
  rank:
    typeof rank === 'string'
      ? rank
      : { t: rank.grade === 'dan' ? '{k} дан' : '{k} кю', v: { k: rank.level } },
})

function sgfResult({ result }: SgfRecord): Words {
  if (!result) return ''
  if (!result.winner) return { t: 'Ничья' }
  const isBlack = result.winner === 'B'
  switch (result.by) {
    case 'resign':
      return { t: isBlack ? 'Чёрные выиграли, белые сдались' : 'Белые выиграли, чёрные сдались' }
    case 'time':
      return { t: isBlack ? 'Чёрные выиграли по времени' : 'Белые выиграли по времени' }
    case 'score':
      return wonBy(isBlack, result.diff)
    default:
      return { t: isBlack ? 'Чёрные выиграли' : 'Белые выиграли' }
  }
}

export const fromSgf = (record: SgfRecord): Replay => ({
  setup: record.setup,
  komi: record.komi,
  moves: record.moves,
  players: { B: toPlayer(record.players.B, 'Чёрные'), W: toPlayer(record.players.W, 'Белые') },
  me: null,
  result: sgfResult(record),
  date: record.date,
})
