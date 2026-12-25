import { createHash } from 'node:crypto'
import { i18n, type Lang, LANGS } from '@tropa/i18n'
import { describe, expect, it, vi } from 'vitest'
import { readGolden } from '../../../../../../tests/support/golden.ts'
import { oldGoban, oldScenes } from '../../../../../../tests/support/old-trail.ts'
import { districtOf, isRelaid, layAsBefore, type Sample } from '../trail.samples.ts'
import { drawLandscape } from './draw-landscape.ts'

// Доска и забор с дырой нарисованы заново по замечанию 6, чемодан ушёл вместе с веткой записок.
// Возвращаем их рисунки из прототипа: остальной пейзаж обязан совпасть до знака.
vi.mock('./drawings/goban.ts', () => ({ goban: oldGoban }))
vi.mock('./drawings/scenes.ts', async (original) => {
  const { scenes } = await original<{ scenes: typeof oldScenes }>()
  const { trip, hole, count } = oldScenes
  return { scenes: { ...scenes, trip, hole, count } }
})

const print = (art: string) => ({
  length: art.length,
  hash: createHash('sha256').update(art).digest('hex').slice(0, 20),
})
/** Полная разметка образца лежит в .work/landscapes, в git её отпечаток. */
describe.each(Object.keys(LANGS) as Lang[])('Т-1 пейзаж совпадает с прототипом до знака, %s', (lang) => {
  const samples = readGolden<Sample[]>(`trail-${lang}`).filter((sample) => !isRelaid(sample))
  it.each(samples.map((sample) => [`${sample.id} ${sample.width}`, sample] as const))(
    '%s',
    async (_, sample) => {
      await i18n.setLang(lang)
      const art = drawLandscape(districtOf(sample.id), layAsBefore(sample), sample.height, '-N')
      expect(print(art)).toEqual(sample.art)
    },
  )
})
