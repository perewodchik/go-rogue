import { beforeEach, expect, test, vi } from 'vitest'
import { fullAddress, hrefOf, readAddress, writeAddress } from './address-bar.ts'

// Есть ли за страницей сервер и умеет ли он адреса, решает метка: её подменяем.
const site = vi.hoisted(() => ({ hasPaths: true }))
vi.mock('../platform/index.ts', () => ({
  hasPaths: () => site.hasPaths,
  siteUrl: () => 'https://go.example/tropa/',
}))
const written: string[] = []
const openPage = (url: string, hasPaths = true) => {
  site.hasPaths = hasPaths
  vi.stubGlobal('location', new URL(url))
}
beforeEach(() => {
  written.length = 0
  const write = (kind: string) => (_: unknown, __: string, url: string) => void written.push(`${kind} ${url}`)
  vi.stubGlobal('history', { pushState: write('push'), replaceState: write('replace') })
})

test.each([
  ['https://go.example/tropa/', ''],
  ['https://go.example/tropa/index.html', ''],
  ['https://go.example/tropa/trail/temple', 'trail/temple'],
  ['https://go.example/tropa/trail/temple/?lang=en', 'trail/temple'],
  ['https://go.example/tropa/#g/k7m2xq9fbd', 'g/k7m2xq9fbd'],
  ['https://go.example/tropa/book#play', 'play'],
])('%s это «%s»', (url, path) => {
  openPage(url)
  expect(readAddress()).toBe(path)
})

test('с сервером адрес без «#», вопрос остаётся', () => {
  openPage('https://go.example/tropa/book?lang=en')
  writeAddress('book', false)
  expect(written).toEqual([])
  writeAddress('trail/tea', false)
  expect(written).toEqual(['push https://go.example/tropa/trail/tea?lang=en'])
  expect(fullAddress('g/abc')).toBe('https://go.example/tropa/g/abc')
})

test('прежняя ссылка превращается в обычный адрес, даже если место то же', () => {
  openPage('https://go.example/tropa/#book')
  writeAddress('book', true)
  expect(written).toEqual(['replace https://go.example/tropa/book'])
})

test('без сервера раздел стоит после «#»', () => {
  openPage('https://go.example/tropa/#book', false)
  expect(readAddress()).toBe('book')
  writeAddress('book', true)
  writeAddress('play', false)
  expect(written).toEqual(['push #play'])
  expect(hrefOf('play')).toBe('#play')
  expect(fullAddress('g/abc')).toBe('https://go.example/tropa/#g/abc')
})
