// Имя и портрет человека. У вошедшего имя берём из аккаунта, у гостя из прогресса.
import { heroes, type HeroId } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { note } from '../platform/index.ts'
import { getUser, useAccount } from './account/index.ts'
import { changeSaved, getSaved, useSaved } from './saved/store.ts'
import type { Hero } from './saved/types.ts'

/** Имя, пока человек его не выбрал. */
export const NO_NAME = 'Вы'
export const heroIds = Object.keys(heroes) as HeroId[]
/** Больше не предлагаем, но у кого этот портрет уже стоит, у того он и останется. */
const RETIRED: HeroId = 'hero-d'
/** Портреты на выбор. face: какой стоит сейчас. */
export const heroChoices = (face: HeroId): HeroId[] => heroIds.filter((id) => id !== RETIRED || id === face)

export function setHero(part: Partial<Hero>): void {
  note('hero', part)
  changeSaved(({ hero }) => ({ hero: { ...hero, ...part } }))
}

/** Как человека зовут на экране. */
export const playerName = (): string => getUser()?.name || i18n.now.t(getSaved().hero.name)
export function usePlayerName(): string {
  useAccount()
  useSaved((state) => state.hero.name)
  return playerName()
}
/** Имя для других людей. Пусто, если его не выбирали. */
export function chosenName(): string {
  const { name } = getSaved().hero
  return getUser()?.name || (name === NO_NAME ? '' : name)
}
