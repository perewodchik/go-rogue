// Подписи крупные, поэтому сверяемся с правилом: ничто ни на что не наезжает и не уходит за край.
import { i18n, type Lang, LANGS } from '@tropa/i18n'
import { describe, expect, it } from 'vitest'
import { lay, named } from '../trail.samples.ts'
import { around, cross } from './geometry.ts'

describe.each(Object.keys(LANGS) as Lang[])(
  'Находки 17 и 18, замечание 19: подписи не наезжают, %s',
  (lang) => {
    it.each(named)('%s', async (_, sample) => {
      await i18n.setLang(lang)
      const { stops, branches } = lay(sample)
      const bad = stops.flatMap(({ id, tag }) => [
        ...branches
          .filter(
            ({ board }) =>
              cross(tag, { x: board.x - board.w / 2, y: board.y, w: board.w, h: 32 }) > 0.02 * tag.w * tag.h,
          )
          .map(({ board }) => `${id} на дощечке ${Math.round(board.x)}`),
        ...(Math.max(-tag.x, tag.x + tag.w) > sample.width / 2 ? [`${id} за краем`] : []),
        ...stops.flatMap((other) => {
          if (other.id === id) return []
          const share = (over: number) => over / (tag.w * tag.h)
          const stone = share(cross(tag, around(other.x, other.y, other.r)))
          const label = share(cross(tag, other.tag))
          // Угол подписи может зайти в пустой угол рамки вокруг круглого камня.
          return stone + label > 0.05 ? [`${id} на ${other.id}: ${(stone + label).toFixed(2)}`] : []
        }),
      ])
      expect(bad).toEqual([])
    })
  },
)
