// Курсы для страницы «Знания»: название, сколько пройдено и куда ведёт карточка.
import type { Saved } from '../../model/index.ts'
import { contentsOf, COURSES } from './courses.ts'
import { toCourse } from './links.ts'
import { passedIn } from './progress.ts'

export const courseCards = (state: Saved) =>
  COURSES.map((course) => ({
    id: course.id,
    title: course.title,
    about: course.about,
    done: passedIn(state, course),
    of: course.lessons.length,
    link: toCourse(contentsOf(course)),
  }))
