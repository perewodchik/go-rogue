// Кто за доской и на каких условиях: слова для шапки, дощечек и настроек.
import type { Color } from '@tropa/go'
import type { Match, PlayCard } from '../match.ts'
import { MODE_META, type SimMode, type SimScenario } from './scenarios.ts'
import type { Clock } from './use-clocks.ts'

export interface Foe {
  name: string
  rank: string
  myRank: string
}
export function foeInfo(mode: SimMode, scenario: SimScenario): Foe {
  const meta = MODE_META[mode]
  const own = mode === scenario.mode ? scenario : null
  return {
    name: own?.onlineName || meta.foe,
    rank: own?.onlineRank || meta.foeRank,
    myRank: own?.myRank || meta.myRank,
  }
}

const COUNTED_FROM = 10
const KIND: Record<SimMode, string> = {
  bot: 'С соперником с тропы',
  friend: 'С другом по ссылке',
  ogs: 'OGS · в рейтинг',
  fox: 'Fox · в зачёт',
}
export const kindText = (mode: SimMode, moves: number): string =>
  mode === 'fox' && moves < COUNTED_FROM ? `Fox · в зачёт с хода ${COUNTED_FROM}` : KIND[mode]

const komiText = (komi: number) => `Коми ${String(komi).replace('.', ',')}`
/** Вторая строка шапки: главное впереди, на узком телефоне хвост не поместится. */
export const shortTerms = ({ game }: Match, moves: number): string =>
  [`Ход ${moves + 1}`, `${game.board.size}×${game.board.size}`, komiText(game.komi)].join(' · ')

/** Все условия целиком, для настроек. */
export function allTerms(mode: SimMode, { game }: Match): string[] {
  const { size } = game.board
  const common = [`${size}×${size}`, komiText(game.komi)]
  if (mode === 'bot') return [...common, 'Без часов', 'Чай, песок и веер по 3']
  if (mode === 'friend') return [...common, '5 мин + 3×30 с', 'По ссылке']
  if (mode === 'ogs') return [...common, '5 мин + 3×30 с', 'В рейтинг', 'Без подсказок']
  return [...common, 'Бё-ёми 3×30 с', `В зачёт с хода ${COUNTED_FROM}`, 'Без подсказок']
}

export interface PlateData {
  color: Color
  name: string
  rank: string
  captured: number
  /** Чей ход или кто спасовал. */
  status: string
  clock: Clock | null
  active: boolean
}
const HURRY = 10
export const isHurry = ({ clock, active }: PlateData): boolean => active && !!clock && clock.left <= HURRY

/** Сначала соперник, потом человек. */
export function platesOf(
  match: Match,
  card: PlayCard | null,
  foe: Foe | null,
  clocks: Record<Color, Clock> | null,
): [PlateData, PlateData] {
  const { me, rival, board } = match.game
  const plate = (color: Color): PlateData => {
    const isMe = color === me
    const active = card?.turn === color
    const turn = isMe ? 'ваш ход' : 'думает'
    return {
      color,
      name: isMe ? 'Вы' : match.foeName,
      rank: foe ? (isMe ? foe.myRank : foe.rank) : '',
      captured: card?.captured[color] ?? board.capturedBy(color),
      status: active ? turn : card?.passed === color ? 'пас' : '',
      clock: clocks?.[color] ?? null,
      active,
    }
  }
  return [plate(rival), plate(me)]
}
