// Курс «Первые 20 ходов» по порядку.
import { APPROACH } from './approach.ts'
import { CORNERS } from './corners.ts'
import { GAME } from './game.ts'
import { GROWTH } from './growth.ts'
import { LEAVING } from './leaving.ts'
import type { Lesson } from './lesson.ts'
import { URGENT } from './urgent.ts'

export const LESSONS: readonly Lesson[] = [CORNERS, APPROACH, URGENT, GROWTH, LEAVING, GAME]
export type { Brief, Figure, Grade, Lesson, Task } from './lesson.ts'
