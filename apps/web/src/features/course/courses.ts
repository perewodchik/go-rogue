// Все курсы. Новый курс это одна запись здесь: полка, оглавление и адреса сделаются сами.
import { BRIEFS } from './corners/briefs.ts'
import { SHAPE_BRIEFS } from './shapes/briefs.ts'
import { type Brief, type Lesson, LESSONS } from './lessons/index.ts'

interface About {
  /** Он же в адресе. Не должен совпадать с занятием: и те и другие стоят в адресе на одном месте. */
  id: string
  title: string
  about: string
  /** Раздел полки. Пока раздел один, его название не показываем. */
  section: string
  /** Ходы на рисунке. */
  picture: string
}
/**
 * reading: теория и практика на одной странице. lines: варианты, которые учат наизусть.
 * shapes: формы, которые узнают.
 */
export type Course = About &
  ({ kind: 'reading'; lessons: readonly Lesson[] } | { kind: 'lines' | 'shapes'; lessons: readonly Brief[] })

export const COURSES: readonly Course[] = [
  {
    id: 'first-moves',
    title: 'Первые 20 ходов',
    about: 'Как начать партию на большой доске. Шесть занятий, в каждом теория и практика.',
    section: 'Начало партии',
    picture: 'Q16 D16 Q4 D4 F17 C14 K17',
    kind: 'reading',
    lessons: LESSONS,
  },
  {
    id: 'joseki',
    title: 'Углы',
    about: 'Что отвечать, когда соперник пришёл в ваш угол. Семь занятий, варианты учим наизусть.',
    section: 'Начало партии',
    picture: 'D4 Q16 D16 Q4 R14 O17 S16 R17 R11',
    kind: 'lines',
    lessons: BRIEFS,
  },
  {
    id: 'shapes',
    title: 'Живые и мёртвые формы',
    about: 'С одного взгляда понять, что с группой и нужен ли ей ход. Восемь занятий, в каждом задачи.',
    section: 'Жизнь и смерть',
    picture: 'R18 Q18 R17 Q17 R16 Q16 S16 R15 D4 S15',
    kind: 'shapes',
    lessons: SHAPE_BRIEFS,
  },
]

/** Имя оглавления в адресе. У первого курса адрес короткий, он уже разошёлся по закладкам. */
export const contentsOf = (course: Course): string | undefined =>
  course === COURSES[0] ? undefined : course.id

/** Что открыть по адресу: занятие или оглавление его курса. Незнакомое открывает первый курс. */
export function findPlace(
  name: string | undefined,
  courses: readonly Course[] = COURSES,
): { course: Course; at: number } {
  for (const course of courses) {
    const at = course.lessons.findIndex(({ id }) => id === name)
    if (at >= 0 || course.id === name) return { course, at }
  }
  return { course: courses[0]!, at: -1 }
}
