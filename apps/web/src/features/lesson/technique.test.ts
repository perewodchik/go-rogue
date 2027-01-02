import { lessons, lessonSteps } from '@tropa/content'
import { Board } from '@tropa/go'
import { expect, test } from 'vitest'
import { techniqueOf } from './technique.ts'

test('у каждого урока есть приём, и отмеченный камень стоит на доске', () => {
  for (const lesson of lessons) {
    const steps = lessonSteps(lesson)
    const found = techniqueOf(steps)
    expect(found, lesson.id).not.toBeNull()
    const { position, move, isAnswer } = found!
    expect(position.black.length + position.white.length, lesson.id).toBeGreaterThan(0)
    if (isAnswer && move) expect(Board.from(position).at(move), lesson.id).not.toBeNull()
  }
})
