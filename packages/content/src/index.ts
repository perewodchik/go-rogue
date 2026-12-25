export { artFile } from './art.ts'
export { loadManual, manualIndex, notes } from './book.ts'
export type * from './book-types.ts'
export { findLesson, lessons, positions, problemCounts, problems, program, toMove } from './lessons.ts'
export {
  type ExerciseRef,
  type LessonStep,
  lessonSteps,
  problemSteps,
  sourceProblems,
  sourceSteps,
  type SolveStep,
  turnStep,
} from './steps.ts'
export type { Diagram, Extra, Lesson, MoveText, PlayPosition, Problem, Reckoning, Stage } from './types.ts'
export * from './world.ts'
export type * from './world-types.ts'
