import { type ExerciseRef, positions, type Topic } from '@tropa/content'
import { exerciseOf, isSolved, type Saved, skillOf } from '../../model/index.ts'
import { type Picture, pictureOf, pictureOfPlay } from './picture.ts'

/** Сколько задач темы уже открыто, сколько решено и какую показать на карточке. */
export function topicTasks(state: Saved, topic: Topic) {
  const { tasks, solved } = skillOf(state, topic)
  const hasStones = (ref: ExerciseRef) => {
    const { black, white } = exerciseOf(ref)!.position
    return black.length + white.length > 0
  }
  const isLeft = (ref: ExerciseRef) => !isSolved(state, topic.id, ref)
  const shown = tasks.find((ref) => isLeft(ref) && hasStones(ref)) ?? tasks.find(hasStones)
  const picture = (): Picture =>
    shown ? pictureOf(exerciseOf(shown)!) : pictureOfPlay(positions[topic.positions[0]!]!)
  return { all: tasks.length, solved, ...(tasks.length && { picture: picture() }) }
}
