import { expect, test } from 'vitest'
import { type Course, COURSES, findPlace } from './courses.ts'

test('адреса курсов и занятий не повторяются', () => {
  const names = COURSES.flatMap(({ id, lessons }) => [id, ...lessons.map((lesson) => lesson.id)])
  expect(new Set(names).size).toBe(names.length)
})

test('по адресу находится занятие, курс или первый курс', () => {
  const [first] = COURSES
  const lessons = [{ id: 'other', title: 'Другое', about: 'Занятие второго курса' }]
  const second: Course = { ...first!, id: 'second', kind: 'lines', lessons }
  const courses = [first!, second]
  expect(findPlace('other', courses)).toEqual({ course: second, at: 0 })
  expect(findPlace('second', courses)).toEqual({ course: second, at: -1 })
  expect(findPlace(undefined, courses)).toEqual({ course: first, at: -1 })
  expect(findPlace('нет такого', courses).course).toBe(first)
})
