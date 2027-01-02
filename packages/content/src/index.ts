export { artFile } from './art.ts'
export { articleOf, loadManual, manualIndex, newArticleOf, notes } from './book.ts'
export type * from './book-types.ts'
export {
  lifeAnswer,
  type LifeAnswer,
  type LifeBookId,
  lifeBooks,
  lifeByName,
  type LifeGoal,
  lifeMoves,
  type LifeProblem,
  type LifeTurn,
  loadLifeAnswers,
} from './life.ts'
export { type ExamQuestion, examTheory } from './exams.ts'
export {
  type CountedDiagram,
  askedPoints,
  countedPoints,
  countingOf,
  examCounts,
  settled,
  spareOf,
} from './counts.ts'
export { findLesson, lessons, positions, problemCounts, problems, program, toMove } from './lessons.ts'
export { type Harm, positionKey, type Reply, replyTo } from './replies.ts'
export {
  type ExerciseRef,
  type LessonStep,
  lessonSteps,
  problemSteps,
  refOf,
  sourceProblems,
  sourceSteps,
  type SolveStep,
  turnStep,
} from './steps.ts'
export type {
  Diagram,
  Extra,
  Lesson,
  MoveText,
  PlayPosition,
  Problem,
  Reckoning,
  Stage,
  WrongLine,
} from './types.ts'
export { termOf } from './terms.ts'
export * from './world.ts'
export type * from './world-types.ts'
