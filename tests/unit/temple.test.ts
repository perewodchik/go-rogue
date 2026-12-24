// Бамбуковый храм: вся вторая ступень на дороге, в каждом уроке игрок ходит сам, ветки ведут к настоящему.
import { expect, test } from 'vitest'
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
import { isTemple } from '../support/temple.ts'

const temple = districts.find(({ id }) => id === 'temple')!
const stage = program.find(({ number }) => number === 2)!
const ids = stage.sections.flatMap((section) => section.lessons.map(({ id }) => id))

test('на дороге все уроки ступени по порядку', () => {
  expect(ids).toHaveLength(34)
  expect(temple.steps.flatMap((step) => (step.kind === 'lesson' ? [step.id] : []))).toEqual(ids)
})

test.each(ids)('в уроке %s игрок ходит или отвечает сам', (id) => {
  const steps = lessonSteps(lessons.find((lesson) => lesson.id === id)!)
  expect(steps.some(({ kind }) => kind !== 'show')).toBe(true)
})

test('последним стоит босс, у соперников есть все реплики, у сцен текст', () => {
  const last = temple.steps.at(-1)
  expect(last).toMatchObject({ kind: 'duel', rival: 'enso', boss: true, komi: 6.5 })
  const events = Object.keys(rivalLines.fumi!).sort()
  for (const step of temple.steps) {
    if (step.kind === 'story') expect(stories[step.id]!.lines.length, step.id).toBeGreaterThan(3)
    if (step.kind === 'duel') expect(Object.keys(rivalLines[step.rival]!).sort()).toEqual(events)
  }
})

test('ветки ведут к настоящим задачам, страницам, позициям и запискам', () => {
  const steps = new Set(temple.steps.map(({ id }) => id))
  for (const { at, stops } of temple.branches) {
    expect(steps.has(at), at).toBe(true)
    for (const stop of stops) {
      if ('problems' in stop) expect(problems[stop.problems]?.length, stop.problems).toBeGreaterThan(0)
      else if ('page' in stop) expect(manualIndex[stop.page], stop.page).toBeTruthy()
      else if ('position' in stop) expect(positions[stop.position], String(stop.position)).toBeTruthy()
      else {
        // Записку дают за победу: соперник встречается не позже своей ветки, и текст у неё есть.
        const met = temple.steps.findIndex((step) => step.kind === 'duel' && step.rival === stop.notes)
        expect(met, stop.notes).toBeGreaterThanOrEqual(0)
        expect(met, stop.notes).toBeLessThanOrEqual(temple.steps.findIndex((step) => step.id === at))
        const written = notes.filter(({ giver, parts }) => parts && giver === people[stop.notes].name)
        expect(written.length, stop.notes).toBeGreaterThan(0)
      }
    }
  }
})

test('каждый урок и каждая задача храма есть в навыках', () => {
  expect(
    topics
      .flatMap((topic) => topic.lessons)
      .filter(isTemple)
      .sort(),
  ).toEqual(ids)
  const listed = topics.flatMap((topic) => topic.problems).filter(isTemple)
  expect(listed.sort()).toEqual(Object.keys(problems).filter(isTemple).sort())
})
