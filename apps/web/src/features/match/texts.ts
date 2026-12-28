import { people, type PersonId } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { duelRecord, getSaved, phraseText } from '../../model/index.ts'
import type { Game } from './game.ts'

export const nameOf = (rival: PersonId): string => i18n.now.t(people[rival].name)

export const SIGNATURE_WINS = 2

/** Условия под именем соперника. */
export function goalOf(game: Game): string[] {
  const { t } = i18n.now
  const { terms } = game
  if (terms.first) return [t('Побеждает тот, кто первым снимет камень')]
  if (terms.start) return [phraseText(terms.start.goal as string)]
  const wins = Math.min(duelRecord(getSaved(), terms.id).w, SIGNATURE_WINS)
  const boss = terms.boss ? [t('Побед {w} из 2', { w: wins }), t('Без подсказок')] : []
  return [...boss, ...rulesOf(game)]
}
/** Фора и коми. */
export function rulesOf({ terms, handicap, komi }: Game): string[] {
  const { t, num } = i18n.now
  if (terms.first) return []
  return [handicapText(handicap), t('Коми {k}', { k: num(komi) })].filter(Boolean)
}
function handicapText(handicap: number): string {
  const { t } = i18n.now
  if (handicap === 1) return t('Фора 1, без камней')
  return handicap ? t('Фора {n} камень|Фора {n} камня|Фора {n} камней', { n: handicap }) : ''
}
