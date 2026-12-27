// Открытые заявки OGS: кто ищет партию, своя заявка и согласие на чужую.
import { type Color, otherColor } from '@tropa/go'
import { create } from 'zustand'
import { api } from './api.ts'
import { isOnline, on, onOnline, send } from './link.ts'
import { awaitAnswer, type Seek } from './seek.ts'
import type { OgsTime, OgsUser } from './types.ts'

export interface Offer {
  id: number
  game: number
  author: OgsUser
  /** Как автор назвал партию. */
  title: string
  n: number
  time: OgsTime
  /** За доску садятся сразу, а не ходят раз в день. */
  isLive: boolean
  rules: string
  /** Меньше нуля: OGS подберёт по силе. */
  handicap: number
  /** null: обычное для этих правил. */
  komi: number | null
  ranked: boolean
  ranks: [from: number, to: number]
  /** Цвет того, кто согласится. null: решит OGS. */
  color: Color | null
}
/** Заявка так, как её присылает OGS. */
export interface RawOffer {
  challenge_id: number
  game_id: number
  user_id: number
  name?: string
  username: string
  rank?: number
  ranking?: number
  min_rank: number
  max_rank: number
  ranked: boolean
  handicap: number | null
  komi: number | null
  rules: string
  width: number
  height: number
  challenger_color: string
  time_control_parameters: OgsTime
  time_per_move: number
  rengo?: boolean
  invite_only?: boolean
}
type News = RawOffer | { challenge_id: number; delete?: true; game_started?: true }

const HOUR = 3600
function readOffer(raw: RawOffer): Offer | null {
  const { width: n, height, rengo, invite_only: isPrivate, time_control_parameters: time } = raw
  // Командные партии и необычные доски наш стол не умеет.
  if (rengo || isPrivate || n !== height || ![9, 13, 19].includes(n) || !time) return null
  const theirs = raw.challenger_color === 'black' ? 'B' : raw.challenger_color === 'white' ? 'W' : null
  return {
    id: raw.challenge_id,
    game: raw.game_id,
    author: { id: raw.user_id, name: raw.username, rank: raw.rank ?? raw.ranking ?? NaN },
    title: raw.name ?? '',
    n,
    time,
    isLive: raw.time_per_move > 0 && raw.time_per_move <= HOUR,
    rules: raw.rules,
    handicap: raw.handicap ?? 0,
    komi: raw.komi,
    ranked: raw.ranked,
    ranks: [raw.min_rank, raw.max_rank],
    color: theirs && otherColor(theirs),
  }
}

/** null: список ещё не пришёл. */
export const useOffers = create<{ offers: readonly Offer[] | null }>()(() => ({ offers: null }))

function hear(news: News[]): void {
  const known = new Map((useOffers.getState().offers ?? []).map((offer) => [offer.id, offer]))
  for (const one of news) {
    const offer = 'width' in one ? readOffer(one) : null
    if (offer) known.set(offer.id, offer)
    else known.delete(one.challenge_id)
  }
  useOffers.setState({ offers: [...known.values()] })
}
/** Следит за заявками, пока открыта страница. */
export function watchOffers(): () => void {
  const connect = () => {
    // После обрыва OGS пришлёт список целиком.
    useOffers.setState({ offers: null })
    send('seek_graph/connect', { channel: 'global' })
  }
  const offs = [on<News[]>('seekgraph/global', hear), onOnline(connect)]
  if (isOnline()) connect()
  return () => {
    for (const off of offs) off()
    send('seek_graph/disconnect', { channel: 'global' })
    useOffers.setState({ offers: null })
  }
}

/** На рейтинг OGS сводит игроков не дальше девяти ступеней. */
const RANKED_GAP = 9
export const canTake = ({ ranks: [from, to], ranked, author }: Offer, { id, rank }: OgsUser): boolean =>
  author.id !== id && from <= rank && rank <= to && !(ranked && Math.abs(author.rank - rank) > RANKED_GAP)

export const takeOffer = ({ id }: Offer): Promise<unknown> => api(`challenges/${id}/accept/`, {})
export const dropOffer = (id: number): Promise<unknown> => api(`me/challenges/${id}/`, undefined, 'DELETE')

interface Made {
  challenge: number
  game: number | { id: number }
}
/** Заявка для всех или вызов одному. null: ждать не нужно, партия сама появится среди начатых. */
export async function makeOffer(rival: number | null, body: object, isLive: boolean): Promise<Seek | null> {
  const made = await api<Made>(rival === null ? 'challenges/' : `players/${rival}/challenge/`, body)
  if (!isLive) return null
  return awaitAnswer(made.challenge, typeof made.game === 'object' ? made.game.id : made.game)
}
