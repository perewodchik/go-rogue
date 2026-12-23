import type { Cropped } from '@tropa/board'
import type { LessonStep, PlayPosition } from '@tropa/content'

/** Позиция задачи для маленькой доски. Ходы решения видны только по тому, сколько доски показано. */
export type Picture = Cropped
export const pictureOf = (step: LessonStep): Picture => ({
  ...step.position,
  ...(step.kind === 'solve' && { moves: step.line }),
})
export const pictureOfPlay = ({ black, white }: PlayPosition): Picture => ({ size: 9, black, white })
