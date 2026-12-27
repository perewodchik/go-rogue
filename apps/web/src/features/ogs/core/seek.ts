// Соперник на OGS: поиск, вызов по нику и боты.
import { i18n } from '@tropa/i18n'
import { api } from './api.ts'
import { on, onOnline, send } from './link.ts'
import { takesSize } from './bot-rules.ts'
import { enterGame, watchGame } from './rooms.ts'
import { useOgs } from './session.ts'
import { clockFor } from './time.ts'
import type { OgsBot, Speed } from './types.ts'

export interface SeekTerms {
  n: number
  speed: Speed
}
/** Поиск или вызов. go: номер партии, когда соперник нашёлся. */
export interface Seek {
  go: Promise<number>
  /** go после этого завершится отказом null или не завершится вовсе. */
  stop(): void
}

const NEAR = 4
export function findRival({ n, speed }: SeekTerms): Seek {
  const uuid = crypto.randomUUID()
  send('automatch/find_match', {
    uuid,
    size_speed_options: [{ size: `${n}x${n}`, speed, system: 'fischer' }],
    lower_rank_diff: NEAR,
    upper_rank_diff: NEAR,
    rules: { condition: 'no-preference', value: 'japanese' },
    handicap: { condition: 'no-preference', value: 'enabled' },
  })
  let off = () => {}
  const go = new Promise<number>((resolve) => {
    off = on<{ uuid: string; game_id: number }>('automatch/start', (match) => {
      if (match.uuid !== uuid) return
      off()
      resolve(match.game_id)
    })
  })
  const stop = () => {
    off()
    send('automatch/cancel', { uuid })
  }
  return { go, stop }
}

/** Бот или человек отказался. code: причина, если её назвал бот. */
export class Refusal extends Error {
  readonly code: string | undefined
  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

const fischerOf = (bot: OgsBot | undefined, speed: Speed) =>
  bot?.config?.[`allowed_${speed}_settings`]?.fischer
const within = (value: number, range?: [number, number]) =>
  range ? Math.min(range[1], Math.max(range[0], value)) : value

function gameTerms(rival: number, { n, speed }: SeekTerms) {
  const limits = fischerOf(useOgs.getState().bots[rival], speed)
  const time = clockFor(speed)
  return {
    name: 'Tropa',
    rules: 'japanese',
    ranked: false,
    width: n,
    height: n,
    handicap: 0,
    komi_auto: 'automatic',
    komi: null,
    disable_analysis: true,
    initial_state: null,
    private: false,
    rengo: false,
    rengo_casual_mode: false,
    pause_on_weekends: false,
    time_control: 'fischer',
    time_control_parameters: {
      ...time,
      initial_time: within(time.initial_time!, limits?.initial_time_range),
      time_increment: within(time.time_increment!, limits?.time_increment_range),
      max_time: within(time.max_time!, limits?.max_time_range),
    },
  }
}

/** Зовёт человека или бота. Партия без рейтинга. */
export async function challenge(rival: number, terms: SeekTerms): Promise<Seek> {
  const made = await api<{ challenge: number; game: number | { id: number } }>(
    `players/${rival}/challenge/`,
    {
      initialized: false,
      min_ranking: -1000,
      max_ranking: 1000,
      challenger_color: 'automatic',
      rengo_auto_start: 0,
      invite_only: false,
      game: gameTerms(rival, terms),
    },
  )
  return awaitAnswer(made.challenge, typeof made.game === 'object' ? made.game.id : made.game)
}

interface Rejection {
  type?: string
  game_id?: number
  message?: string
  rejection_details?: { rejection_code?: string }
}
const KEEP_ALIVE = 1000
/** Вызов живёт, пока мы подтверждаем его каждую секунду. Согласие это начало партии. */
export function awaitAnswer(challenge: number, game: number): Seek {
  let stop = () => {}
  const go = new Promise<number>((resolve, reject) => {
    const leave = watchGame(game)
    const beat = () => send('challenge/keepalive', { challenge_id: challenge, game_id: game })
    const timer = setInterval(beat, KEEP_ALIVE)
    const end = () => {
      clearInterval(timer)
      for (const off of offs) off()
    }
    const offs = [
      on(`game/${game}/gamedata`, () => {
        end()
        // Стол успеет войти в партию раньше, чем мы из неё выйдем.
        setTimeout(leave, 3000)
        resolve(game)
      }),
      onOnline(() => enterGame(game)),
      on<Rejection>('notification', (news) => {
        if (news?.type !== 'gameOfferRejected' || news.game_id !== game) return
        end()
        leave()
        reject(
          new Refusal(
            news.message || i18n.now.t('Соперник отказался'),
            news.rejection_details?.rejection_code,
          ),
        )
      }),
    ]
    enterGame(game)
    stop = () => {
      end()
      leave()
      api(`me/challenges/${challenge}/`, undefined, 'DELETE').catch(() => {})
      // null: передумали сами.
      reject(null)
    }
  })
  return { go, stop: () => stop() }
}

export async function findPlayer(name: string): Promise<number> {
  const wanted = name.trim()
  const { results = [] } = await api<{ results?: { id: number; username: string }[] }>(
    `players/?username=${encodeURIComponent(wanted)}`,
  )
  const player = results.find(({ username }) => username.toLowerCase() === wanted.toLowerCase())
  if (!player) throw new Error(i18n.now.t('Такого ника на OGS нет'))
  return player.id
}

export interface BotChoice {
  id: number
  name: string
  rank: number
}
const MOST_BOTS = 3
/** Без аккаунта сравниваем с 22 кю. */
const NEWCOMER = 8
/** Боты, которые точно согласятся, ближайшие по силе. */
export function botsFor(bots: Record<string, OgsBot>, { n, speed }: SeekTerms, rank = NEWCOMER): BotChoice[] {
  const accepts = (bot: OgsBot) => {
    const { hidden, allow_unranked } = bot.config ?? {}
    return !hidden && takesSize(bot, n) && !!fischerOf(bot, speed) && allow_unranked !== false
  }
  return Object.values(bots)
    .filter(accepts)
    .map(({ id, username, ranking }) => ({ id, name: username, rank: ranking }))
    .sort((a, b) => a.rank - b.rank)
    .sort((a, b) => Math.abs(a.rank - rank) - Math.abs(b.rank - rank))
    .slice(0, MOST_BOTS)
}
