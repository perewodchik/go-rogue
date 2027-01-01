// Все курсы. Новый курс это одна запись здесь: полка, оглавление и адреса сделаются сами.
import { BRIEFS } from './corners/briefs.ts'
import { SHAPE_BRIEFS } from './shapes/briefs.ts'
import { TESUJI_BRIEFS } from './tesuji/briefs.ts'
import { ATTACK_BRIEFS } from './attack/briefs.ts'
import { ENDGAME_BRIEFS } from './endgame/briefs.ts'
import { WHERE_BRIEFS } from './where/briefs.ts'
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
 * shapes: формы, которые узнают. tesuji: приёмы, которые находят на доске.
 * where: места из партий, где выбирают, куда пойти. attack: такие же места по темам, с разбором.
 * endgame: концы партий на 9×9, где посчитано каждое очко.
 */
export type Course = About &
  (
    | { kind: 'reading'; lessons: readonly Lesson[] }
    | { kind: 'lines' | 'shapes' | 'tesuji' | 'where' | 'attack' | 'endgame'; lessons: readonly Brief[] }
  )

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
    id: 'where',
    title: 'Где ходить?',
    about: 'Тридцать мест из настоящих партий. Выберите ход и узнайте, чего он стоит и почему.',
    section: 'Начало партии',
    picture: 'Q16 D16 Q4 D4 C14 F17 R14 O3 K4 K16',
    kind: 'where',
    lessons: WHERE_BRIEFS,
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
  {
    id: 'tesuji',
    title: 'Приёмы',
    about: 'Ходы, которые решают ближний бой. Ответ находите сами, соперник сопротивляется.',
    section: 'Ближний бой',
    picture: 'Q16 R16 Q15 R15 P14 R14 Q13 S13 R17 Q17',
    kind: 'tesuji',
    lessons: TESUJI_BRIEFS,
  },
  {
    id: 'attack',
    title: 'Атака и защита',
    about:
      'Найти слабую группу, напасть с пользой и вовремя остановиться. Семь занятий на позициях из партий.',
    section: 'Середина партии',
    picture: 'Q16 D16 Q4 D4 C10 R10 F17 O17 J16 L4 K10',
    kind: 'attack',
    lessons: ATTACK_BRIEFS,
  },
  {
    id: 'endgame',
    title: 'Конец партии',
    about: 'Сколько стоит ход, кто пойдёт следующим и как доиграть без потерь. Семь занятий на доске 9×9.',
    section: 'Конец партии',
    picture:
      'K18 L18 K17 L17 K16 L16 K15 L15 J14 K14 J13 K13 H12 J12 G11 H11 F11 G10 E11 F10 D11 E10 C11 D10 B11 C10 A11 B10',
    kind: 'endgame',
    lessons: ENDGAME_BRIEFS,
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
