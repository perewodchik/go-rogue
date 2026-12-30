// Задачи Чо Чикуна к занятиям: в позиции или после первых ходов видна форма из занятия.
// Номера как в книге «Энциклопедия жизни и смерти», часть 1, там их 900. Сборник растёт:
// задача, которой в нём ещё нет, сама станет ссылкой, когда появится.
import { lifeProblems } from '@tropa/content'

export interface ProblemGroup {
  /** Название формы. */
  title: string
  numbers: readonly number[]
}
export const PROBLEMS: Record<string, readonly ProblemGroup[]> = {
  'eyes-small': [{ title: 'Глаз из трёх и четырёх пунктов', numbers: [93, 143, 271, 289, 502] }],
  'eyes-big': [
    { title: 'Прямоугольная шестёрка', numbers: [718, 727, 730, 732, 734] },
    { title: 'Глаз из пяти и шести пунктов', numbers: [160, 299, 303, 304] },
  ],
  'second-line': [
    { title: 'Ряд у угла', numbers: [9, 14, 15, 16] },
    { title: 'Ряд на стороне', numbers: [660, 663, 664, 666] },
  ],
  'door-notch': [
    { title: 'Дверь', numbers: [799, 804, 811] },
    { title: 'Выемка', numbers: [670, 672, 678, 729] },
  ],
  'l-group': [
    { title: 'Группа L', numbers: [356, 364, 365, 366] },
    { title: 'L с ножкой', numbers: [404, 405, 504] },
  ],
  'j-group': [
    { title: 'Тренога', numbers: [146, 148, 151, 190] },
    { title: 'Группа J', numbers: [446, 448, 449] },
    { title: 'Прямая J', numbers: [460, 461] },
  ],
  'corner-liberties': [
    { title: 'Изогнутая четвёрка в углу', numbers: [24, 25] },
    { title: 'Громоздкая пятёрка в углу', numbers: [47] },
    { title: 'Шестёрка в углу', numbers: [390, 400, 401, 402] },
  ],
}

const ready = new Set(lifeProblems.map(({ n }) => n))
export const isReady = (n: number): boolean => ready.has(n)

/** Занятие, из которого ушли решать задачу: вернувшись, попадают на тот же шаг. */
let left: string | null = null
export const leaveFrom = (lesson: string | null): void => {
  left = lesson
}
export const isBack = (lesson: string): boolean => left === lesson
