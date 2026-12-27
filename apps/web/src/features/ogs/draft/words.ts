import { usualKomi } from './choice.ts'
import type { Offer } from '../core/offers.ts'
import { Refusal } from '../core/seek.ts'
import type { OgsTime, Pace } from '../core/types.ts'

const HOUR = 3600
const DAY = 24 * HOUR
const number = (value: number) => String(value).replace('.', ',')

const days = (n: number) => {
  const [ten, one] = [n % 100, n % 10]
  const isTeen = ten > 10 && ten < 20
  return `${n} ${!isTeen && one === 1 ? 'день' : !isTeen && one > 1 && one < 5 ? 'дня' : 'дней'}`
}
function span(seconds: number): string {
  if (seconds >= DAY) return days(Math.round(seconds / DAY))
  if (seconds >= HOUR) return `${number(Math.round((seconds / HOUR) * 10) / 10)} ч`
  if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} мин`
  return seconds > 90 ? `${number(Math.round(seconds / 6) / 10)} мин` : `${seconds} с`
}
/** «3 мин + 10 с», «10 мин + 5 × 30 с», «1 день на ход». */
export function timeText(time: OgsTime): string {
  const { system, initial_time: initial = 0, main_time: main = 0, period_time: period = 0 } = time
  const after = (rest: string) => (main ? `${span(main)} + ${rest}` : rest)
  if (system === 'fischer') return `${span(initial)} + ${span(time.time_increment ?? 0)}`
  if (system === 'byoyomi') return after(`${time.periods ?? 1} × ${span(period)}`)
  if (system === 'simple') return `${span(time.per_move ?? 0)} на ход`
  if (system === 'canadian') return after(`${span(period)} на ${time.stones_per_period ?? 1} ходов`)
  if (system === 'absolute') return `${span(time.total_time ?? 0)} на всё`
  return 'Без времени'
}

export const paceText: Record<Pace, string> = {
  blitz: '30 с',
  rapid: '3 мин',
  live: '10 мин',
  correspondence: 'День',
}
export const handicapText = (n: number): string =>
  n < 0 ? 'По силе' : n === 0 ? 'Нет' : n === 1 ? 'Без коми' : n < 5 ? `${n} камня` : `${n} камней`
/** Фору по силе OGS посчитает, когда сядут за доску, и коми тогда будет другое. */
export const komiText = (komi: number, handicap: number): string =>
  number(komi) + (handicap < 0 ? ' без форы' : '')

const RULES: Record<string, string> = {
  japanese: 'Японские',
  chinese: 'Китайские',
  korean: 'Корейские',
  aga: 'AGA',
  nz: 'Новозеландские',
  ing: 'Инга',
}
/** Всё, на что соглашаешься. */
export function offerFacts(offer: Offer): [string, string][] {
  const { rules, handicap, komi, color, ranked, time } = offer
  return [
    ['Время', timeText(time)],
    ['Ваш цвет', color === 'B' ? 'Чёрные' : color === 'W' ? 'Белые' : 'Случайно'],
    ['Правила', RULES[rules] ?? rules],
    ['Фора', handicapText(handicap)],
    ['Коми', komi === null ? komiText(usualKomi(offer), handicap) : number(komi)],
    ['Рейтинг', ranked ? 'Да' : 'Нет'],
  ]
}

const REFUSALS: [code: RegExp, text: string][] = [
  [/^too_many_games_for_player/, 'Вы уже играете с этим ботом. Сначала закончите ту партию.'],
  [/^too_many_/, 'Бот сейчас занят: у него слишком много партий. Позовите другого или попробуйте позже.'],
  [/^not_accepting/, 'Бот сейчас не принимает партии.'],
  [/^player_rank/, 'Бот не играет с игроками вашей силы.'],
  [/^blacklisted/, 'Хозяин бота закрыл вам игру с ним.'],
]
/** Боты отвечают по-английски, поэтому частые причины называем сами. */
export function flawText(error: unknown): string {
  const code = error instanceof Refusal ? error.code : undefined
  const known = code && REFUSALS.find(([pattern]) => pattern.test(code))
  return (known && known[1]) || (error as Error)?.message || 'Не получилось'
}
