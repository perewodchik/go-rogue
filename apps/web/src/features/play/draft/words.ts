import { people, type PersonId } from '@tropa/content'
import { getSaved, hasMet, kyuOf, rivalKyu, WEAKEST_KYU } from '../../../model/index.ts'
import type { Terms } from './choice.ts'

const number = (value: number) => String(value).replace('.', ',')

const stones = (n: number) => (n < 5 ? `${n} камня` : `${n} камней`)
/** Кто начинает и что получают белые. */
export function openingText({ color, handicap }: Terms, komi: number): string {
  const extra = `Белым ${number(komi)} очка коми.`
  if (handicap > 1) {
    const whose = color === 'B' ? 'У вас' : 'У соперника'
    return `${whose} уже стоят ${stones(handicap)}, первыми ходят белые. ${extra}`
  }
  if (color === '?') return `Кто ходит первым, решит жребий. ${extra}`
  return `${color === 'B' ? 'Вы ходите первыми.' : 'Первым ходит соперник.'} ${extra}`
}

export const handicapText = (n: number): string => (n === 0 ? 'Нет' : n === 1 ? 'Без коми' : stones(n))
export const komiText = number

export const strengthText = (who: PersonId, size: number): string => {
  if (who === 'nao') return 'чуть сильнее вас'
  const kyu = rivalKyu(who, size) ?? WEAKEST_KYU
  return kyu > WEAKEST_KYU ? 'новичок' : `${kyu} кю`
}

const ALL = Object.keys(people) as PersonId[]
const kyuFor = (who: PersonId, size: number) => rivalKyu(who, size) ?? kyuOf(getSaved()) - 1
/** Соперники от слабых к сильным: сначала знакомые, за ними те, до кого ещё не дошли. */
export function rivalsFor(size: number): { who: PersonId; isMet: boolean }[] {
  const saved = getSaved()
  return ALL.map((who) => ({ who, isMet: hasMet(saved, who) })).sort(
    (a, b) => Number(b.isMet) - Number(a.isMet) || kyuFor(b.who, size) - kyuFor(a.who, size),
  )
}
/** Самый близкий по силе из знакомых. */
export function equalRival(size: number): PersonId {
  const mine = kyuOf(getSaved())
  const met = rivalsFor(size).filter(({ who, isMet }) => isMet && who !== 'nao')
  const gap = (who: PersonId) => Math.abs(kyuFor(who, size) - mine)
  return met.sort((a, b) => gap(a.who) - gap(b.who))[0]?.who ?? 'mika'
}
