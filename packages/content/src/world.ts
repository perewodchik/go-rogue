import districtData from './data/districts.json' with { type: 'json' }
import heroData from './data/heroes.json' with { type: 'json' }
import lineData from './data/lines.json' with { type: 'json' }
import peopleData from './data/people.json' with { type: 'json' }
import storyData from './data/stories.json' with { type: 'json' }
import topicData from './data/topics.json' with { type: 'json' }
import type {
  District,
  HeroId,
  Person,
  PersonId,
  RivalLines,
  Story,
  Topic,
  TopicGroup,
  TrailStep,
} from './world-types.ts'

export const people = peopleData as Record<PersonId, Person>
/** Портреты игрока и цвет фона под ними. */
export const heroes: Record<HeroId, string> = heroData
export const districts = districtData as District[]
export const stories = storyData as unknown as Record<string, Story>
/** Реплики соперников за доской. */
export const rivalLines = lineData as Partial<Record<PersonId, RivalLines>>
export const topicGroups: TopicGroup[] = topicData.groups
export const topics = topicData.topics as Topic[]

/** Вся тропа подряд, у каждого шага его район. */
export const route: (TrailStep & { district: District })[] = districts.flatMap((district) =>
  district.steps.map((step) => ({ ...step, district })),
)

/** Уроки на ветках: дорога их не ждёт, но каждый это обычный урок. */
export const sideLessons: (TrailStep & { district: District })[] = districts.flatMap((district) =>
  district.branches.flatMap(({ stops }) =>
    stops.flatMap((stop) =>
      'lesson' in stop ? [{ kind: 'lesson' as const, id: stop.lesson, district }] : [],
    ),
  ),
)

/** Сцена перед партией: её имя совпадает с именем встречи. */
export const talkBefore = (duel: string): Story | undefined => stories[duel]

const byName = new Map(Object.entries(people).map(([id, person]) => [person.name, id as PersonId]))
export const personByName = (name: string): PersonId | undefined => byName.get(name)

export const findTopic = (id: string): Topic | undefined => topics.find((topic) => topic.id === id)
export const topicOfLesson = (lesson: string): Topic | undefined =>
  topics.find((topic) => topic.lessons.includes(lesson))
export const topicOfPosition = (index: number): Topic | undefined =>
  topics.find((topic) => topic.positions.includes(index))
