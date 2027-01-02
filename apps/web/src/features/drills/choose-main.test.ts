import { route } from '@tropa/content'
import { describe, expect, it } from 'vitest'
import { blank, type Saved } from '../../model/index.ts'
import { chooseMain } from './choose-main.ts'

const walked = (steps: number, extra: Partial<Saved> = {}): Saved => ({
  ...blank(),
  done: Object.fromEntries(route.slice(0, steps).map((step) => [step.id, 1 as const])),
  ...extra,
})
const kind = (state: Saved) => chooseMain(state).start?.kind ?? 'trail'

describe('З-1 главная карточка', () => {
  const mistakes = { fix: [{ lesson: '0.02', i: 0 }] }
  it('пока задач нет, зовёт на тропу и говорит, сколько шагов до них', () => {
    const main = chooseMain(walked(0))
    expect(main.start).toBeNull()
    expect(main.text).toContain('до него 2 шага по тропе')
  })
  it('одна тема: задачи этой темы', () => {
    expect(chooseMain(walked(3))).toMatchObject({
      title: 'Атари',
      start: { kind: 'topic', topic: 'atari' },
    })
  })
  it('ошибки важнее одной темы, смесь важнее ошибок', () => {
    expect(kind(walked(3, mistakes))).toBe('mistakes')
    const mixed = chooseMain(walked(24, mistakes))
    expect(mixed.start?.kind).toBe('mix')
    expect(mixed.repeat).toBe('Повторить 1 ошибку')
  })
  it('незаконченная смесь важнее всего', () => {
    const mix = { items: [{ lesson: '0.02', i: 0 }], res: [] }
    const state = walked(24, { ...mistakes, skill: { $: { v: 1, read: [], mix } } as Saved['skill'] })
    expect(chooseMain(state)).toMatchObject({ title: 'Разминка не закончена', start: { kind: 'mix' } })
    expect(chooseMain(state).start).not.toHaveProperty('items')
  })
})
