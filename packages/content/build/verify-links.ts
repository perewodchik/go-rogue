// Всё, на что ссылаются тропа, темы, сюжет и учебник, должно существовать.
import { articleOf } from '../src/book.ts'
import type { Manual, Note } from '../src/book-types.ts'
import { lifeByName } from '../src/life.ts'
import { lessons, positions, problems, program } from '../src/lessons.ts'
import { findLesson } from '../src/lessons.ts'
import { lessonSteps, problemSteps, refOf } from '../src/steps.ts'
import { districts, people, rivalLines, route, stories, topicGroups, topics } from '../src/world.ts'
import type { BranchStop, StoryLine, TaskName } from '../src/world-types.ts'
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
  verifyTasks(need)
  verifyDistricts(pages, need)
  verifyTopics(pages, need)
  verifyStories(need)
  for (const { title, giver, step, stage } of notes) {
    const duel = route.find(({ id }) => id === step)
    const isRight =
      duel?.kind === 'duel' && people[duel.rival].name === giver && duel.district.chapter === stage
    need(isRight, `записка «${title}»: ${giver} не встречается на шаге ${step} в главе ${stage}`)
  }
  verifyManual(manual, pages, need)
}

function verifyRoute(need: Need): void {
  const ids = route.map(({ id }) => id)
  each(ids, (id) => ids.indexOf(id) === ids.lastIndexOf(id), need, 'шаг тропы дважды:')
  for (const step of route) {
    if (step.kind === 'lesson') need(lessonIds.has(step.id), `тропа: нет урока ${step.id}`)
    if (step.kind === 'story') need(stories[step.id], `тропа: нет сюжета ${step.id}`)
    if (step.kind === 'duel') {
      need(rivalLines[step.rival], `тропа: у ${step.rival} нет реплик`)
      need(!people[step.rival].gone, `тропа: ${step.rival} уже ушёл`)
    }
  }
}

/** Задачу дают только после её урока, и в одной подборке она стоит один раз. */
function verifyTasks(need: Need): void {
  const ids = route.map(({ id }) => id)
  const question = (name: TaskName) => {
    const ref = refOf(name)
    if ('i' in ref) return problemSteps(ref.lesson)[ref.i]
    const lesson = findLesson(ref.lesson)
    const step = lesson && lessonSteps(lesson)[ref.step]
    return step?.kind !== 'show' && step
  }
  const check = (id: string, tasks: TaskName[], at: number) => {
    need(new Set(tasks).size === tasks.length, `подборка ${id}: задача стоит дважды`)
    for (const name of tasks) {
      need(question(name), `подборка ${id}: нет задачи ${name}`)
      need(ids.indexOf(refOf(name).lesson) <= at, `подборка ${id}: задача ${name} раньше своего урока`)
    }
  }
  route.forEach((step, at) => step.kind === 'tasks' && !step.practice && check(step.id, step.tasks, at))
  const practices = route.flatMap((step) => (step.kind === 'tasks' && step.practice ? [step] : []))
  for (const { id, tasks } of practices) {
    need(tasks.length >= 3 && tasks.length <= 7, `практика ${id}: задач ${tasks.length}, а нужно от 3 до 7`)
    each(tasks, lifeByName, need, `практика ${id}: в сборниках нет задачи`)
  }
  const given = practices.flatMap(({ tasks }) => tasks)
  each(given, (name) => given.indexOf(name) === given.lastIndexOf(name), need, 'в практике дважды стоит')
  const sets = districts.flatMap(({ branches }) =>
    branches.flatMap(({ at, stops }) => stops.flatMap((stop) => ('set' in stop ? [{ at, ...stop }] : []))),
  )
  for (const { at, set, tasks } of sets) {
    need(!ids.includes(set), `подборка ${set}: имя занято`)
    check(set, tasks, ids.indexOf(at))
  }
  const names = sets.map(({ set }) => set)
  need(new Set(names).size === names.length, 'у двух подборок одно имя')
}

function verifyDistricts(pages: Set<string>, need: Need): void {
  const leads = (stop: BranchStop) => {
    if ('problems' in stop) return problems[stop.problems]
    if ('position' in stop) return positions[stop.position]
    if ('set' in stop) return stop.tasks.length
    if ('lesson' in stop) return lessonIds.has(stop.lesson)
    return pages.has(stop.page)
  }
  for (const { id, people: who, teacher, steps, branches } of districts) {
    each([...who, teacher], (person) => people[person], need, `район ${id}: нет персонажа`)
    for (const { at, title, stops } of branches) {
      need(
        steps.some((step) => step.id === at),
        `ветка «${title}»: нет шага ${at}`,
      )
      need(stops.length > 0 && stops.length < 4, `ветка «${title}»: остановок ${stops.length}`)
      for (const stop of stops) {
        const isKnown = 'page' in stop && route.some((step) => articleOf(step.id) === stop.page)
        need(!isKnown, `ветка «${title}»: страница ${JSON.stringify(stop)} уже стоит у урока`)
        need(leads(stop), `ветка «${title}»: некуда вести ${JSON.stringify(stop)}`)
      }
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
