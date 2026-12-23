import { stories, type StoryAnswer } from '@tropa/content'
import { describe, expect, it } from 'vitest'
import { nextBeat, startStory } from './story.ts'

/** Проходит сцену до конца и возвращает всё, что в ней прозвучало. */
function play(id: string, answers: number[]) {
  const story = stories[id]!
  let state = startStory(story)
  const said: string[] = []
  while (state.beat) {
    const { beat } = state
    let answer: StoryAnswer | undefined
    if (beat.kind === 'question') answer = beat.answers[answers.shift() ?? 0]
    else said.push(beat.text + (beat.last ? ' [конец]' : ''))
    state = nextBeat(story, state, answer)
  }
  return { said, level: state.level, cast: state.cast }
}

describe('сцены', () => {
  it('С-1 каждая сцена доходит до конца, «В путь» стоит только на последней реплике', () => {
    for (const id of Object.keys(stories)) {
      const { said } = play(id, [])
      expect(
        said.filter((text) => text.endsWith('[конец]')),
        id,
      ).toEqual([said.at(-1)])
    }
  })
  it('С-2 у каждого ответа своя реплика', () => {
    const replies = [0, 1, 2].map((answer) => play('st-arrive', [answer]).said.join())
    expect(new Set(replies).size).toBe(3)
  })
  it('С-3 «Я уже играю» спрашивает уровень', () => {
    expect([0, 1, 2].map((answer) => play('st-arrive', [2, answer]).level)).toEqual([
      'rules',
      'tea',
      'market',
    ])
    expect(play('st-arrive', [0]).level).toBeNull()
  })
  it('говорящие появляются по одному', () => {
    expect(play('st-arrive', []).cast).toEqual(['goro', 'mika'])
  })
})
