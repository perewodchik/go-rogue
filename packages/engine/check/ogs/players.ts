// Боты OGS, которых можно запустить у себя: их рейтинг на каждой доске известен, а программа открыта.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { type StyleId, styleOn } from '../../src/index.ts'
import { WORK } from '../katago.ts'

export interface Anchor {
  /** Номер на OGS: online-go.com/player/… */
  ogs: number
  name: string
  /** Ранг «человеческой» сети KataGo. Нет: играет GNU Go. */
  profile?: string
}
export const ANCHORS = {
  ogs15k: { ogs: 2028892, name: '15k-kgs-humanlike-kata', profile: 'rank_15k' },
  gnugo: { ogs: 58441, name: 'GnuGo' },
  ogs10k: { ogs: 2028889, name: '10k-kgs-humanlike-kata', profile: 'rank_10k' },
  ogs5k: { ogs: 2025391, name: '5k-kgs-humanlike-kata', profile: 'rank_5k' },
} satisfies Record<string, Anchor>
export type AnchorId = keyof typeof ANCHORS

/** Боты OGS, чьей программы у нас нет. Берём только их рейтинг: по нему считаем, кто кого обыграет. */
export const RIVALS = {
  Agapanthus: 1195515,
  Amaranthus: 1200334,
  Bergamot: 1195517,
  Bouvardia: 1278465,
  Carnation: 1195518,
  Deutzia: 1195519,
  Oroton: 1893795,
  'Oroton Koala': 1907021,
  'Oroton Tiger': 1904320,
  'Oroton Parrot': 1958351,
  'amybot-beginner': 605979,
  'amybot-ddk': 608184,
  'ZX Spectrum 48K': 2122166,
  'ZX Spectrum 128K': 2123396,
}
export type PlayerId = StyleId | AnchorId

export const isAnchor = (id: PlayerId): id is AnchorId => id in ANCHORS
export const anchorIds = Object.keys(ANCHORS) as AnchorId[]
/** Отпечаток силы: бота настроили иначе, и его старые партии не считаются. */
export const printOf = (id: PlayerId, size: number): string =>
  isAnchor(id) ? id : JSON.stringify(styleOn(id, size))

const own = (name: string) => [resolve(WORK, 'ogs/bin', name), resolve(WORK, 'ogs/bin', `${name}.exe`)]
/** Без своей сборки берём ту, что стоит в системе. */
export const GNUGO = process.env.TROPA_GNUGO ?? own('gnugo').find((path) => existsSync(path)) ?? 'gnugo'
export const HUMAN = process.env.TROPA_KATAGO_HUMAN ?? resolve(WORK, 'ogs/human/b18c384nbt-humanv0.bin.gz')
