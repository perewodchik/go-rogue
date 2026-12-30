// Кто может сидеть за доской: соперники с тропы и боты OGS, с которыми их сравнивали.
import { people, type PersonId } from '@tropa/content'

interface Anchor {
  name: string
  /** Коротко, в круг вместо лица. */
  sign: string
}
export const ANCHORS = {
  ogs15k: { name: '15k-kgs-humanlike-kata', sign: '15k' },
  gnugo: { name: 'GnuGo', sign: 'GNU' },
  ogs10k: { name: '10k-kgs-humanlike-kata', sign: '10k' },
  ogs5k: { name: '5k-kgs-humanlike-kata', sign: '5k' },
} satisfies Record<string, Anchor>
export type AnchorId = keyof typeof ANCHORS
export type PlayerId = PersonId | AnchorId

export const anchorIds = Object.keys(ANCHORS) as AnchorId[]
export const isAnchor = (id: PlayerId): id is AnchorId => id in ANCHORS
/** Имена ботов OGS не переводятся: в словаре их нет. */
export const nameOf = (id: PlayerId): string => (isAnchor(id) ? ANCHORS[id].name : people[id].name)
