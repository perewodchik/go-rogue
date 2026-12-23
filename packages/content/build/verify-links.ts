// Всё, на что ссылаются тропа, темы, сюжет и учебник, должно существовать.
import type { Manual, Note } from '../src/book-types.ts'
import { lessons, positions, problems, program } from '../src/lessons.ts'
import {
  districts,
  people,
  personByName,
  rivalLines,
  route,
  stories,
  topicGroups,
  topics,
} from '../src/world.ts'
import type { BranchStop, StoryLine } from '../src/world-types.ts'
import type { Report } from './verify.ts'

const lessonIds = new Set(lessons.map(({ id }) => id))
/** Уроки, для которых ещё нет текста, тоже считаются: учебник ссылается и на будущее. */
const programIds = new Set(
  program.flatMap(({ sections }) => sections.flatMap((s) => s.lessons.map(({ id }) => id))),
)

type Need = (found: unknown, message: string) => void
const each = <T>(list: readonly T[], has: (item: T) => unknown, need: Need, message: string) =>
  list.forEach((item) => need(has(item), `${message} ${String(item)}`))

export function verifyLinks(manual: Manual, notes: Note[], report: Report): void {
  const pages = new Set(manual.pages.map(({ id }) => id))
  const need: Need = (found, message) => {
    if (!found) report(message)
  }
  verifyRoute(need)
  verifyDistricts(pages, need)
  verifyTopics(pages, need)
  verifyStories(need)
  for (const { title, giver } of notes) need(personByName(giver), `записка «${title}»: нет дарителя ${giver}`)
  verifyManual(manual, pages, need)
}

function verifyRoute(need: Need): void {
  const ids = route.map(({ id }) => id)
  each(ids, (id) => ids.indexOf(id) === ids.lastIndexOf(id), need, 'шаг тропы дважды:')
  for (const step of route) {
    if (step.kind === 'lesson') need(lessonIds.has(step.id), `тропа: нет урока ${step.id}`)
    if (step.kind === 'story') need(stories[step.id], `тропа: нет сюжета ${step.id}`)
    if (step.kind === 'duel') need(rivalLines[step.rival], `тропа: у ${step.rival} нет реплик`)
  }
}

function verifyDistricts(pages: Set<string>, need: Need): void {
  const leads = (stop: BranchStop) => {
    if ('problems' in stop) return problems[stop.problems]
    if ('position' in stop) return positions[stop.position]
    return 'page' in stop ? pages.has(stop.page) : people[stop.notes]
  }
  for (const { id, people: who, teacher, steps, branches } of districts) {
    each([...who, teacher], (person) => people[person], need, `район ${id}: нет персонажа`)
    for (const { at, title, stops } of branches) {
      need(
        steps.some((step) => step.id === at),
        `ветка «${title}»: нет шага ${at}`,
      )
      need(stops.length > 0 && stops.length < 4, `ветка «${title}»: остановок ${stops.length}`)
      for (const stop of stops) need(leads(stop), `ветка «${title}»: некуда вести ${JSON.stringify(stop)}`)
    }
  }
}

function verifyTopics(pages: Set<string>, need: Need): void {
  const groups = new Set(topicGroups.map(({ id }) => id))
  for (const topic of topics) {
    const where = `тема ${topic.id}`
    need(groups.has(topic.group), `${where}: нет раздела ${topic.group}`)
    need(pages.has(topic.page), `${where}: нет страницы ${topic.page}`)
    each(topic.lessons, (lesson) => lessonIds.has(lesson), need, `${where}: нет урока`)
    each(topic.problems, (lesson) => problems[lesson], need, `${where}: нет задач`)
    each(topic.positions, (index) => positions[index], need, `${where}: нет позиции`)
  }
}

function verifyStories(need: Need): void {
  const speakers = (line: StoryLine): string[] => [
    line.who,
    ...(line.ask ?? []).flatMap(({ then }) => (then ? speakers(then) : [])),
  ]
  for (const [id, { lines }] of Object.entries(stories))
    each(lines.flatMap(speakers), (who) => Object.hasOwn(people, who), need, `сюжет ${id}: нет персонажа`)
}

function verifyManual(manual: Manual, pages: Set<string>, need: Need): void {
  const topicIds = new Set(topics.map(({ id }) => id))
  for (const { id, topic, practice, neighbours } of manual.pages) {
    const where = `страница ${id}`
    need(!topic || topicIds.has(topic), `${where}: нет темы ${topic}`)
    each(
      practice.lessons,
      (lesson) => lessonIds.has(lesson) || programIds.has(lesson),
      need,
      `${where}: нет урока`,
    )
    each(practice.problems, (lesson) => problems[lesson], need, `${where}: нет задач`)
    each(practice.positions, (index) => positions[index], need, `${where}: нет позиции`)
    each(neighbours, (page) => pages.has(page), need, `${where}: нет соседней страницы`)
  }
}
