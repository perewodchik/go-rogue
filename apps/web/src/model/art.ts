import { artFile, heroes, people, type HeroId, type PersonId } from '@tropa/content'
import { siteUrl } from '../platform/index.ts'

/** Адрес полный: относительный внутри CSS-переменной браузер считал бы от папки стилей. */
export const artUrl = (name: string, size?: 'small'): string =>
  new URL(artFile(name, size).replace(/^art/, typeof __ART__ === 'string' ? __ART__ : 'art'), siteUrl()).href

const isHero = (id: string): id is HeroId => Object.hasOwn(heroes, id)
/** Лицо для круга рядом с именем. */
export const faceOf = (id: PersonId | HeroId): { color: string; image: string } => ({
  color: isHero(id) ? heroes[id] : people[id].color,
  image: artUrl(id, 'small'),
})
