// Главная страница учебника у каждого урока: её кружочек стоит на тропе у пройденного камня.
import type { ManualPage } from '../src/book-types.ts'
import { topicOfLesson } from '../src/world.ts'

/** Страница называет свои уроки сама. Их несколько: берём ту же тему, потом ту, где урок назван первым. */
export function chooseArticles(pages: readonly ManualPage[]): Record<string, string> {
  const lessons = [...new Set(pages.flatMap(({ practice }) => practice.lessons))].sort()
  const fitOf = ({ topic, practice }: ManualPage, lesson: string) =>
    Number(topic === topicOfLesson(lesson)?.id) * 2 + Number(practice.lessons[0] === lesson)
  return Object.fromEntries(
    lessons.map((lesson) => {
      const [best] = pages
        .filter(({ practice }) => practice.lessons.includes(lesson))
        .sort((a, b) => fitOf(b, lesson) - fitOf(a, lesson))
      return [lesson, best!.id]
    }),
  )
}
