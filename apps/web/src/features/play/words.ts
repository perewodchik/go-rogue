import { i18n } from '@tropa/i18n'
import { people, type PersonId } from '@tropa/content'
import { getSaved, hasMet, kyuOf, rivalKyu, WEAKEST_KYU } from '../../model/index.ts'

const stones = (n: number) => i18n.now.t('{n} камень|{n} камня|{n} камней', { n })
export const handicapText = (n: number): string => {
  const { t } = i18n.now
  return n === 0 ? t('Нет') : n === 1 ? t('Без коми') : stones(n)
}
export const komiText = (komi: number): string => i18n.now.num(komi)

export const strengthText = (who: PersonId, size: number): string => {
  const { t } = i18n.now
  if (who === 'nao') return t('чуть сильнее вас')
  const kyu = kyuFor(who, size)
  return kyu > WEAKEST_KYU ? t('новичок') : t('{k} кю', { k: kyu })
}

const ALL = (Object.keys(people) as PersonId[]).filter((who) => !people[who].gone)
/** У Нао сила своя у каждого игрока. */
export const naoKyu = (): number => Math.max(1, kyuOf(getSaved()) - 1)
const kyuFor = (who: PersonId, size: number) =>
  who === 'nao' ? naoKyu() : (rivalKyu(who, size) ?? WEAKEST_KYU + 1)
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
