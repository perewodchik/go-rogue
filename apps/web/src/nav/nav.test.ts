import { beforeEach, expect, test, vi } from 'vitest'
import { readGolden } from '../../../../tests/support/golden.ts'
import {
  arrive,
  close,
  getPlace,
  go,
  goAfterLogin,
  loginThenGame,
  markFresh,
  open,
  returnToTrail,
} from './navigation.ts'
import { formatRoute, parseAddress } from './routes.ts'

const SCREEN = {
  trail: 'trail',
  book: 'book',
  drills: 'drills',
  play: 'play',
  studio: 'account',
  me: 'account',
}
const samples =
  readGolden<{ hash: string; tab: keyof typeof SCREEN; after: string; table: boolean }[]>('routes')

test.each(samples)('адрес «$hash»', ({ hash, tab, after, table }) => {
  const address = parseAddress(hash)
  expect(address.route.screen).toBe(SCREEN[tab])
  // Мастерская переехала в аккаунт.
  expect(`#${address.path}`).toBe(after === '#studio' ? '#me/studio' : after)
  expect(address.game !== undefined).toBe(table)
})

test.each([
  'trail/tea',
  'book/notes/c1',
  'book/manual/ladder',
  'me/games/bot',
  'me/login',
  'me/join',
  'me/settings',
  'me/studio',
  'play/live',
  'play/fox',
  'dev',
  'dev/bots',
  'dev/design/shape',
  'drills',
  'drills/course',
  'drills/life',
  'drills/life/senseis',
  'drills/course/urgent',
])('адрес %s собирается обратно', (hash) => expect(formatRoute(parseAddress(hash).route)).toBe(hash))

test('прежний адрес турнира открывает его на новом месте', () =>
  expect(parseAddress('play/bots')).toEqual({ route: { screen: 'dev', tool: 'bots' }, path: 'dev/bots' }))

const pushed: string[] = []
beforeEach(() => {
  pushed.length = 0
  const write = (kind: string) => (_: unknown, __: string, hash: string) => {
    pushed.push(`${kind} ${hash}`)
    location.hash = hash
  }
  vi.stubGlobal('location', { hash: '#trail' })
  vi.stubGlobal('history', { pushState: write('push'), replaceState: write('replace') })
})

test('занятие возвращает туда, откуда ушли, и помнит шаг', () => {
  go({ screen: 'play' })
  open({ kind: 'step', step: '0.04' })
  markFresh('0.04')
  open({ kind: 'topic', topic: 'atari' })
  expect(getPlace()).toMatchObject({ origin: '0.04', fresh: '0.04', route: { screen: 'play' } })
  close()
  expect(getPlace()).toMatchObject({ activity: null, route: { screen: 'play' }, fresh: '0.04' })
  open({ kind: 'step', step: '0.05' })
  expect(getPlace()).toMatchObject({ origin: '0.05', fresh: null })
  close({ screen: 'trail' })
  expect(pushed).toEqual(['push #play', 'push #trail'])
})

test('с тропы на страницу книги: дорога обратно помнится, пока листают книгу', () => {
  const trail = { screen: 'trail', district: 'port' } as const
  go(trail)
  go({ screen: 'book', place: { shelf: 'manual', page: 'ko' } })
  go({ screen: 'book', place: { shelf: 'manual', page: 'eyes' } })
  go({ screen: 'book', place: { shelf: 'all' } })
  expect(getPlace()).toMatchObject({ trail, isReturn: false })
  returnToTrail()
  expect(getPlace()).toMatchObject({ route: trail, trail: null, isReturn: true })
  arrive()
  expect(getPlace().isReturn).toBe(false)
})

test('дороги на тропу нет, если пришли из меню или уходили в другой раздел', () => {
  go({ screen: 'trail' })
  go({ screen: 'book', place: { shelf: 'all' } })
  expect(getPlace().trail).toBeNull()
  go({ screen: 'trail' })
  go({ screen: 'book', place: { shelf: 'manual', page: 'ko' } })
  go({ screen: 'drills' })
  go({ screen: 'book', place: { shelf: 'manual', page: 'ko' } })
  expect(getPlace().trail).toBeNull()
})

test('после входа возвращаемся туда, откуда пришли', () => {
  go({ screen: 'account', tab: 'studio' })
  go({ screen: 'account', tab: 'login' })
  goAfterLogin()
  expect(getPlace().route).toEqual({ screen: 'account', tab: 'studio' })
  // Передумали входить и ушли сами: прежнее место забыто.
  loginThenGame('abc')
  go({ screen: 'drills' })
  go({ screen: 'account', tab: 'join' })
  goAfterLogin()
  expect(getPlace()).toMatchObject({ route: { screen: 'drills' }, activity: null })
  loginThenGame('abc')
  goAfterLogin()
  expect(getPlace().activity).toMatchObject({ kind: 'game', id: 'abc' })
})
