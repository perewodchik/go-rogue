import { i18n } from '@tropa/i18n'
import { usualKomi } from './choice.ts'
import type { Offer } from '../core/offers.ts'
import { Refusal } from '../core/seek.ts'
import type { OgsTime, Pace } from '../core/types.ts'

const HOUR = 3600
const DAY = 24 * HOUR
const PACES = { blitz: 30, rapid: 180, live: 600 }
function span(seconds: number): string {
  const { t, num } = i18n.now
  if (seconds >= DAY) return t('{n} день|{n} дня|{n} дней', { n: Math.round(seconds / DAY) })
  if (seconds >= HOUR) return t('{n} ч', { n: num(seconds / HOUR) })
  if (seconds > 90 || seconds === 60) return t('{n} мин', { n: num(seconds / 60) })
  return t('{n} с', { n: seconds })
}
/** «3 мин + 10 с», «10 мин + 5 × 30 с», «1 день на ход». */
export function timeText(time: OgsTime): string {
  const { t } = i18n.now
  const { system, initial_time: initial = 0, main_time: main = 0, period_time: period = 0 } = time
  const after = (rest: string) => (main ? `${span(main)} + ${rest}` : rest)
  if (system === 'fischer') return `${span(initial)} + ${span(time.time_increment ?? 0)}`
  if (system === 'byoyomi') return after(`${time.periods ?? 1} × ${span(period)}`)
  if (system === 'simple') return t('{time} на ход', { time: span(time.per_move ?? 0) })
  if (system === 'canadian') {
    const n = time.stones_per_period ?? 1
    return after(t('{time} на {n} ход|{time} на {n} хода|{time} на {n} ходов', { n, time: span(period) }))
  }
  if (system === 'absolute') return t('{time} на всё', { time: span(time.total_time ?? 0) })
  return t('Без времени')
}

export const paceText = (pace: Pace): string => {
  const { t } = i18n.now
  return pace === 'correspondence' ? t('День') : span(PACES[pace])
}
export const handicapText = (n: number): string => {
  const { t } = i18n.now
  return n < 0
    ? t('По силе')
    : n === 0
      ? t('Нет')
      : n === 1
        ? t('Без коми')
        : t('{n} камень|{n} камня|{n} камней', { n })
}
/** Фору по силе OGS посчитает, когда сядут за доску, и коми тогда будет другое. */
export const komiText = (komi: number, handicap: number): string => {
  const { t, num } = i18n.now
  return handicap < 0 ? t('{k} без форы', { k: num(komi) }) : num(komi)
}

const rulesText = (rules: string): string => {
  const { t } = i18n.now
  return (
    {
      japanese: t('Японские'),
      chinese: t('Китайские'),
      korean: t('Корейские'),
      aga: 'AGA',
      nz: t('Новозеландские'),
      ing: t('Инга'),
    }[rules] ?? rules
  )
}
/** Всё, на что соглашаешься. */
export function offerFacts(offer: Offer): [string, string][] {
  const { t, num } = i18n.now
  const { rules, handicap, komi, color, ranked, time } = offer
  return [
    [t('Время'), timeText(time)],
    [t('Ваш цвет'), color === 'B' ? t('Чёрные') : color === 'W' ? t('Белые') : t('Случайно')],
    [t('Правила'), rulesText(rules)],
    [t('Фора'), handicapText(handicap)],
    [t('Коми'), komi === null ? komiText(usualKomi(offer), handicap) : num(komi)],
    [t('Рейтинг'), ranked ? t('Да') : t('Нет')],
  ]
}

const refusals = (): [code: RegExp, text: string][] => {
  const { t } = i18n.now
  return [
    [/^too_many_games_for_player/, t('Вы уже играете с этим ботом. Сначала закончите ту партию.')],
    [
      /^too_many_/,
      t('Бот сейчас занят: у него слишком много партий. Позовите другого или попробуйте позже.'),
    ],
    [/^not_accepting/, t('Бот сейчас не принимает партии.')],
    [/^player_rank/, t('Бот не играет с игроками вашей силы.')],
    [/^blacklisted/, t('Хозяин бота закрыл вам игру с ним.')],
  ]
}
/** Боты отвечают по-английски, поэтому частые причины называем сами. */
export function flawText(error: unknown): string {
  const { t } = i18n.now
  const code = error instanceof Refusal ? error.code : undefined
  const known = code && refusals().find(([pattern]) => pattern.test(code))
  return (known && known[1]) || (error as Error)?.message || t('Не получилось')
}
