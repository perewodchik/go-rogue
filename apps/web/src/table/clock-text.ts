import { i18n } from '@tropa/i18n'

const DAY = 86_400
const two = (value: number) => String(value).padStart(2, '0')

/** Сколько осталось на часах: «4:05», «1:02:03», «3 дня». */
export function clockText(seconds: number): string {
  if (seconds >= 2 * DAY) return i18n.now.t('{n} день|{n} дня|{n} дней', { n: Math.floor(seconds / DAY) })
  const all = Math.ceil(seconds)
  const hours = Math.floor(all / 3600)
  const minutes = Math.floor(all / 60) % 60
  return hours ? `${hours}:${two(minutes)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`
}
