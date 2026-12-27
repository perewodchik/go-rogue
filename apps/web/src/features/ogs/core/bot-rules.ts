// На что согласен бот OGS: доски, часы, фора, рейтинг. Проверки те же, что у самих ботов:
// github.com/online-go/online-go.com, src/lib/bots.ts.
import { type ClockLimits, type OgsBot, type OgsTime, type Pace, type Range } from './types.ts'
import { clockFor } from './time.ts'

const within = (value: number, range?: Range) =>
  range ? Math.min(range[1], Math.max(range[0], value)) : value

export function takesSize({ config }: OgsBot, n: number): boolean {
  const sizes = config?.allowed_board_sizes ?? 'all'
  if (sizes === 'all' || sizes === 'square') return true
  if (typeof sizes === 'number') return sizes === n || sizes === 0
  // 0 это любая доска.
  if (Array.isArray(sizes)) return sizes.some((size) => size === n || size === 'all' || size === 0)
  const isIn = ([from, to]: Range) => from <= n && n <= to
  return isIn(sizes.width_range) && isIn(sizes.height_range)
}

function fit(system: string, limits: ClockLimits, time: OgsTime): OgsTime | null {
  const { pause_on_weekends = false, speed = 'live' } = time
  const base = { system, time_control: system, speed, pause_on_weekends }
  const { fischer, byoyomi, simple } = limits
  if (system === 'fischer' && fischer) {
    const start = speed === 'correspondence' ? 3 * DAY : time.initial_time!
    const max_time = within(time.max_time ?? 7 * DAY, fischer.max_time_range)
    // Старые боты сверяют с пределом и первый запас.
    const first = within(start, fischer.initial_time_range ?? fischer.max_time_range)
    const initial_time = Math.min(max_time, first)
    const time_increment = within(time.time_increment ?? DAY, fischer.time_increment_range)
    return { ...base, initial_time, time_increment, max_time }
  }
  if (system === 'byoyomi' && byoyomi) {
    const main_time = within(time.initial_time ?? 0, byoyomi.main_time_range)
    const period_time = within((time.time_increment ?? DAY / 2) * 2, byoyomi.period_time_range)
    return { ...base, main_time, period_time, periods: within(5, byoyomi.periods_range) }
  }
  if (system === 'simple' && simple)
    return {
      ...base,
      per_move: within(time.per_move ?? time.time_increment! * 2, simple.per_move_time_range),
    }
  return null
}
const DAY = 86_400

/** Часы этого темпа, на которые бот согласится. null: в таком темпе он не играет. */
export function botClock({ config = {} }: OgsBot, pace: Pace): OgsTime | null {
  const wanted = clockFor(pace)
  const systems = config.allowed_time_control_systems ?? ['fischer']
  const order =
    pace === 'correspondence' ? ['simple', 'fischer', 'byoyomi'] : ['fischer', 'byoyomi', 'simple']
  const find = (limits: ClockLimits | undefined, time: OgsTime) => {
    for (const system of order) {
      const clock = limits && systems.includes(system) ? fit(system, limits, time) : null
      if (clock) return clock
    }
    return null
  }
  const own = find(config[`allowed_${pace}_settings`], wanted)
  // Старые боты не знают темпа rapid, OGS считает его за live.
  if (own || config._config_version !== 1 || pace !== 'rapid') return own
  return find(config.allowed_live_settings, { ...wanted, speed: 'live' })
}

/** «2k» и «3d» числом, как сила игрока. */
function rankOf(text: string): number {
  const k = parseInt(text, 10)
  return text.endsWith('p') ? Infinity : text.endsWith('d') ? 29 + k : 30 - k
}
/** ranked: партия на рейтинг. */
export function takesGame({ config = {} }: OgsBot, ranked: boolean, rank: number): boolean {
  if (!ranked) return config.allow_unranked !== false
  const [from, to] = config.allowed_rank_range ?? ['30k', '9p']
  return config.allow_ranked !== false && rankOf(from) <= rank && rank <= rankOf(to)
}
export const takesHandicap = ({ config = {} }: OgsBot, ranked: boolean): boolean =>
  (ranked ? config.allow_ranked_handicap : config.allow_unranked_handicap) !== false

const SIZES = [9, 13, 19]
const PACES: Pace[] = ['blitz', 'rapid', 'live', 'correspondence']
export const isOpen = (bot: OgsBot, rank: number): boolean => {
  const { hidden, decline_new_challenges: isBusy, _config_version: version } = bot.config ?? {}
  if (hidden || isBusy || version === 0 || !bot.config) return false
  const plays = takesGame(bot, false, rank) || takesGame(bot, true, rank)
  return plays && SIZES.some((n) => takesSize(bot, n)) && PACES.some((pace) => botClock(bot, pace))
}
