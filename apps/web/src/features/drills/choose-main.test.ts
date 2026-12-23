import { route, topics } from '@tropa/content'
import { describe, expect, it } from 'vitest'
import { blank, type Saved } from '../../model/index.ts'
import { chooseMain } from './choose-main.ts'
import { nextLesson } from './next-lesson.ts'
import { topicTasks } from './topic-tasks.ts'

const NOW = Date.UTC(2026, 2, 12)
const walked = (steps: number, extra: Partial<Saved> = {}): Saved => ({
  ...blank(),
  done: Object.fromEntries(route.slice(0, steps).map((step) => [step.id, 1 as const])),
  ...extra,
})
const kind = (state: Saved) => chooseMain(state, NOW).start?.kind ?? 'trail'

describe('З-1 главная карточка', () => {
  const mistakes = { fix: [{ lesson: '0.02', i: 0 }] }
  it('пока задач нет, зовёт на тропу и говорит, сколько шагов до них', () => {
    const main = chooseMain(walked(0), NOW)
    expect(main.start).toBeNull()
    expect(main.text).toContain('до него 2 шага по тропе')
  })
  it('одна тема: задачи этой темы', () => {
    expect(chooseMain(walked(3), NOW)).toMatchObject({
      title: 'Атари',
      start: { kind: 'topic', topic: 'atari' },
    })
  })
  it('ошибки важнее одной темы, смесь важнее ошибок', () => {
    expect(kind(walked(3, mistakes))).toBe('mistakes')
    const mixed = chooseMain(walked(24, mistakes), NOW)
    expect(mixed.start?.kind).toBe('mix')
    expect(mixed.repeat).toBe('Повторить 1 ошибку')
  })
  it('незаконченная смесь важнее всего', () => {
    const mix = { items: [{ lesson: '0.02', i: 0 }], res: [], was: {} }
    const state = walked(24, { ...mistakes, skill: { $: { v: 1, read: [], mix } } as Saved['skill'] })
    expect(chooseMain(state, NOW)).toMatchObject({ title: 'Смесь не закончена', start: { kind: 'mix' } })
    expect(chooseMain(state, NOW).start).not.toHaveProperty('items')
  })
})

describe('следующий урок', () => {
  it('выбирает ближайший урок, который что-то добавит', () => {
    expect(nextLesson(walked(0))).toMatchObject({ id: '0.02', number: 2, steps: 2 })
    expect(nextLesson(walked(2))).toMatchObject({ id: '0.02', steps: 0, when: 'Следующий урок' })
  })
  it('после последнего урока карточки нет', () => expect(nextLesson(walked(route.length))).toBeNull())
})

it('З-4 закрытая тема без задач, открытая считает решённые', () => {
  const atari = topics.find((topic) => topic.id === 'atari')!
  expect(topicTasks(walked(0), atari)).toEqual({ all: 0, solved: 0 })
  const skill = { atari: { ok: { '0.02/0': NOW } } } as unknown as Saved['skill']
  expect(topicTasks(walked(3, { skill }), atari)).toMatchObject({ all: 2, solved: 1 })
})
