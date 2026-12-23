import { type ExerciseRef, positions, problems, type Topic } from '@tropa/content'
import { chooseTasks, exerciseOf, isDone, isSolved, type Saved } from '../../model/index.ts'
import { type Picture, pictureOf, pictureOfPlay } from './picture.ts'

const ALL = 99
/** Сколько задач темы уже открыто, сколько решено и какую показать на карточке. */
export function topicTasks(state: Saved, topic: Topic) {
  const own = topic.problems
    .filter((lesson) => isDone(state, lesson))
    .flatMap((lesson) => problems[lesson]!.map((_, i): ExerciseRef => ({ lesson, i })))
  const refs = own.length ? own : chooseTasks(state, topic, ALL)
  const solved = (ref: ExerciseRef) => isSolved(state, topic.id, ref)
  const hasStones = (ref: ExerciseRef) => {
    const { black, white } = exerciseOf(ref)!.position
    return black.length + white.length > 0
  }
  const shown = refs.find((ref) => !solved(ref) && hasStones(ref)) ?? refs.find(hasStones)
  const picture = (): Picture =>
    shown ? pictureOf(exerciseOf(shown)!) : pictureOfPlay(positions[topic.positions[0]!]!)
  return { all: refs.length, solved: refs.filter(solved).length, ...(refs.length && { picture: picture() }) }
}
