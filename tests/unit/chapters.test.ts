// Храм, порт, школа и салон: вся ступень на дороге, в каждом уроке игрок ходит сам, ветки ведут к настоящему.
import { describe, expect, test } from 'vitest'
import {
  type District,
  districts,
  findLesson,
  lessons,
  lessonSteps,
  manualIndex,
  positions,
  problems,
  program,
  rivalLines,
  stories,
  topics,
} from '../../packages/content/src/index.ts'
import { isAdded } from '../support/added.ts'

const chapters = [
  { id: 'temple', boss: 'enso' },
  { id: 'port', boss: 'zheng' },
  { id: 'school', boss: 'kei' },
  { id: 'salon', boss: 'shizuka' },
  { id: 'hall', boss: 'arata' },
] as const
const lessonsOf = (stage: number) =>
  program
    .find(({ number }) => number === stage)!
    .sections.flatMap((section) => section.lessons.map(({ id }) => id))
const onRoad = (district: District) =>
  district.steps.flatMap((step) => (step.kind === 'lesson' ? [step.id] : []))

test('каждый урок программы стоит на тропе один раз: на дороге или на ветке', () => {
  const aside = districts.flatMap(({ branches }) =>
    branches.flatMap(({ stops }) => stops.flatMap((stop) => ('lesson' in stop ? [stop.lesson] : []))),
  )
  expect([...districts.flatMap(onRoad), ...aside].sort()).toEqual(
    program.flatMap(({ number }) => lessonsOf(number)).sort(),
  )
})

test('перед каждой партией соперник говорит, и в разговоре есть выбор', () => {
  for (const { id: place, steps } of districts)
    for (const { kind, id } of steps) {
      if (kind !== 'duel') continue
      const talk = stories[id]!
      expect(talk, id).toMatchObject({ place })
      expect(talk.lines.filter((line) => 'ask' in line).length, id).toBeGreaterThan(0)
    }
})

test('две партии подряд не стоят, а Кэй садится за доску только в конце школы', () => {
  const road = districts.flatMap(({ id, steps }) => steps.map((step) => ({ ...step, place: id })))
  for (const [i, step] of road.entries())
    if (step.kind === 'duel') expect(road[i + 1]?.kind, step.id).not.toBe('duel')
  const first = road.find((step) => step.kind === 'duel' && step.rival === 'kei')
  expect(first).toMatchObject({ id: 'kei4', place: 'school', boss: true })
})

describe.each(chapters)('$id', ({ id, boss }) => {
  const district = districts.find((one) => one.id === id)!
  const ids = lessonsOf(district.stage)

  test.each(ids)('в уроке %s игрок ходит или отвечает сам', (id) => {
    const steps = lessonSteps(lessons.find((lesson) => lesson.id === id)!)
    expect(steps.some(({ kind }) => kind !== 'show')).toBe(true)
  })

  test('последним стоит босс, у соперников есть все реплики, у сцен текст', () => {
    const last = district.steps.at(-1)
    expect(last).toMatchObject({ kind: 'duel', rival: boss, boss: true, komi: 6.5 })
    const events = Object.keys(rivalLines.fumi!).sort()
    for (const step of district.steps) {
      if (step.kind === 'story') expect(stories[step.id]!.lines.length, step.id).toBeGreaterThan(3)
      if (step.kind === 'duel') expect(Object.keys(rivalLines[step.rival]!).sort()).toEqual(events)
    }
  })

  test('ветки ведут к настоящим задачам, страницам и позициям', () => {
    const steps = new Set(district.steps.map(({ id }) => id))
    for (const { at, stops } of district.branches) {
      expect(steps.has(at), at).toBe(true)
      for (const stop of stops) {
        if ('problems' in stop) expect(problems[stop.problems]?.length, stop.problems).toBeGreaterThan(0)
        else if ('page' in stop) expect(manualIndex[stop.page], stop.page).toBeTruthy()
        else if ('set' in stop) expect(stop.tasks.length, stop.set).toBeGreaterThan(1)
        else if ('lesson' in stop) expect(findLesson(stop.lesson), stop.lesson).toBeTruthy()
        else expect(positions[stop.position], String(stop.position)).toBeTruthy()
      }
    }
  })
})

test('каждый урок и каждая задача новых районов есть в навыках', () => {
  expect(
    topics
      .flatMap((topic) => topic.lessons)
      .filter(isAdded)
      .sort(),
  ).toEqual([2, 3, 4, 5, 6].flatMap((stage) => lessonsOf(stage)).sort())
  const listed = topics.flatMap((topic) => topic.problems).filter(isAdded)
  expect(listed.sort()).toEqual(Object.keys(problems).filter(isAdded).sort())
})
