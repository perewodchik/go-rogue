// Храм, порт и школа: вся ступень на дороге, в каждом уроке игрок ходит сам, ветки ведут к настоящему.
import { describe, expect, test } from 'vitest'
import {
  districts,
  lessons,
  lessonSteps,
  manualIndex,
  notes,
  people,
  positions,
  problems,
  program,
  rivalLines,
  stories,
  topics,
} from '../../packages/content/src/index.ts'
import { isAdded } from '../support/added.ts'

const chapters = [
  { id: 'temple', count: 34, boss: 'enso' },
  { id: 'port', count: 38, boss: 'soyun' },
  { id: 'school', count: 30, boss: 'aoi' },
] as const
const lessonsOf = (stage: number) =>
  program
    .find(({ number }) => number === stage)!
    .sections.flatMap((section) => section.lessons.map(({ id }) => id))

describe.each(chapters)('$id', ({ id, count, boss }) => {
  const district = districts.find((one) => one.id === id)!
  const ids = lessonsOf(district.stage)

  test('на дороге все уроки ступени по порядку', () => {
    expect(ids).toHaveLength(count)
    expect(district.steps.flatMap((step) => (step.kind === 'lesson' ? [step.id] : []))).toEqual(ids)
  })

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

  test('ветки ведут к настоящим задачам, страницам, позициям и запискам', () => {
    const steps = new Set(district.steps.map(({ id }) => id))
    for (const { at, stops } of district.branches) {
      expect(steps.has(at), at).toBe(true)
      for (const stop of stops) {
        if ('problems' in stop) expect(problems[stop.problems]?.length, stop.problems).toBeGreaterThan(0)
        else if ('page' in stop) expect(manualIndex[stop.page], stop.page).toBeTruthy()
        else if ('position' in stop) expect(positions[stop.position], String(stop.position)).toBeTruthy()
        else {
          // Записку дают за победу: соперник встречается не позже своей ветки, и текст у неё есть.
          const met = district.steps.findIndex((step) => step.kind === 'duel' && step.rival === stop.notes)
          expect(met, stop.notes).toBeGreaterThanOrEqual(0)
          expect(met, stop.notes).toBeLessThanOrEqual(district.steps.findIndex((step) => step.id === at))
          const written = notes.filter(({ giver, parts }) => parts && giver === people[stop.notes].name)
          expect(written.length, stop.notes).toBeGreaterThan(0)
        }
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
  ).toEqual([...lessonsOf(2), ...lessonsOf(3), ...lessonsOf(4)])
  const listed = topics.flatMap((topic) => topic.problems).filter(isAdded)
  expect(listed.sort()).toEqual(Object.keys(problems).filter(isAdded).sort())
})
