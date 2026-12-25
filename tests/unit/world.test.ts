// Тропа, люди, сюжет, темы, записки и учебник совпадают с прототипом.
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import {
  type BranchStop,
  type Diagram,
  districts,
  heroes,
  loadManual,
  manualIndex,
  type ManualStep,
  notes,
  people,
  rivalLines,
  route,
  stories,
  type StoryLine,
  topicGroups,
  topics,
} from '../../packages/content/src/index.ts'
import { ADDED_DISTRICTS, ADDED_GIVERS, isAdded } from '../support/added.ts'

/* eslint-disable @typescript-eslint/no-explicit-any -- данные прототипа без типов */
const T: any = { state: { done: {}, notes: [] }, on() {}, save() {} }
const box: any = { Tropa: T }
for (const file of ['content', 'manual', 'topics', 'world'])
  new Function('window', 'Tropa', readFileSync(`design/concepts/tropa/js/data/${file}.js`, 'utf8'))(box, T)

/** Убирает поля без значения: в прототипе их просто нет. */
const plain = (value: unknown) => JSON.parse(JSON.stringify(value))
const labels = (d: Diagram) => Object.entries(d.labels).map(([point, text]) => `${point}:${text}`)
const oldDiagram = (d: Diagram) => ({
  t: d.text,
  n: d.fragment ? 0 : d.size,
  b: d.black,
  w: d.white,
  v: d.moves,
  l: labels(d),
  m: d.marks,
})

test('люди и портреты', () => {
  // Кю в прототипе был замыслом, теперь это измеренное число для каждой доски.
  const mine = Object.entries(people).map(([id, { name, role, style, color, boss }]) => {
    return [id, { name, who: role, play: style, kyu: T.people[id].kyu, color, img: id, boss }]
  })
  expect(plain(Object.fromEntries(mine))).toEqual(T.people)
  expect(heroes).toEqual(T.faces)
  const { ryoko, enso, zheng, soyun, kei, aoi, ...lines } = rivalLines
  expect(lines).toEqual(box.TropaContent.lines)
  expect(ryoko && enso && zheng && soyun && kei && aoi).toBeTruthy()
})

test('районы, шаги и ветки', () => {
  const stop = (one: BranchStop) => {
    if ('problems' in one) return { drill: one.problems }
    return 'position' in one ? { pos: one.position } : one
  }
  // Записки лежат в карточке соперника: своей ветки у них больше нет, замечание 19.
  const old = T.districts.map((district: any) => ({
    ...district,
    branches: district.branches?.filter(({ nodes }: any) => !nodes.some((node: any) => node.notes)),
  }))
  const mine = districts.map((district) => {
    const { id, name, stage, chapter, teacher, scene, picture, steps, branches } = district
    const old = { id, name, stage, chapter, people: district.people, teacher, scene, art: picture }
    if (!steps.length || ADDED_DISTRICTS.includes(id)) return old
    return {
      ...old,
      steps: steps.map((step) => {
        if (step.kind === 'lesson') return { id: step.id, lesson: step.id }
        if (step.kind === 'story') return { id: step.id, story: true, t: step.title }
        const { rival, title, komi, first, boss } = step
        return { id: step.id, duel: rival, t: title, komi, first, boss }
      }),
      branches: branches.map(({ at, look, title, stops }) => ({
        at,
        look,
        t: title,
        nodes: stops.map(stop),
      })),
    }
  })
  expect(plain(mine)).toEqual(plain(old))
  const before = route.filter(({ district }) => !ADDED_DISTRICTS.includes(district.id))
  expect(before.map(({ id, district }) => [id, district.id])).toEqual(T.route.map((s: any) => [s.id, s.d.id]))
})

test('сюжет', () => {
  const line = ({ who, text, ask }: StoryLine): object =>
    ask
      ? { who, ask: ask.map(({ say, reply, level, then }) => [say, reply, level ?? (then && line(then))]) }
      : { who, t: text }
  const before = Object.entries(stories).filter(([, { place }]) => !ADDED_DISTRICTS.includes(place))
  const mine = before.map(([id, { place, lines }]) => [id, { place, lines: lines.map(line) }])
  const trim = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(',null]', ']'))
  expect(trim(Object.fromEntries(mine))).toEqual(plain(T.stories))
})

test('темы', () => {
  const old = (list: string[]) => list.filter((id) => !isAdded(id))
  const mine = topics.map(({ id, group, title, lessons, problems, positions, page, inGames }) => {
    const drills = old(problems)
    return { id, g: group, t: title, lessons: old(lessons), drills, pos: positions, page, game: inGames }
  })
  expect(plain(mine)).toEqual(T.topics.map(({ later: _, ...topic }: any) => topic))
  // Храм, порт и школа готовы, тем на потом не осталось.
  expect(topics.flatMap((topic) => topic.later ?? [])).toEqual([])
  expect(topicGroups.map(({ id, title }) => ({ id, t: title }))).toEqual(T.topicGroups)
})

test('записки', () => {
  const mine = notes.map(({ title, about, giver, words, stage, page, parts }) => {
    if (ADDED_GIVERS.includes(giver)) return { t: title, about, who: giver, note: null, stage, page }
    const old = { t: title, about, who: giver, note: words, stage, page }
    return { ...old, parts: parts?.map((part) => (typeof part === 'string' ? part : oldDiagram(part))) }
  })
  expect(plain(mine)).toEqual(plain(box.TropaContent.book))
})

test('учебник', async () => {
  const manual = await loadManual()
  const step = ({ text, diagram }: ManualStep) => ({ say: text, d: diagram && oldDiagram(diagram) })
  const pages = manual.pages.map(
    ({ id, part, title, lead, topic, from, steps, mistake, practice, neighbours }) => ({
      id,
      part,
      t: title,
      lead,
      topic,
      from,
      steps: steps.map(step),
      miss: mistake && step(mistake),
      try: { lessons: practice.lessons, drills: practice.problems, pos: practice.positions },
      see: neighbours,
    }),
  )
  const parts = manual.parts.map(({ id, title, about, pages }) => ({ id, t: title, about, pages }))
  expect(plain({ parts, pages })).toEqual(box.TropaManual)
  expect(Object.keys(manualIndex)).toHaveLength(pages.length)
})
