import type { StepData, Visit } from '@tropa/protocol'
import { expect, test } from 'vitest'
import { isCheck } from './checks.ts'

const visit = (info: StepData, login: string | null = null): Visit => {
  return { id: 'a', device: 'a', who: null, login, ip: '10.0.0.1', info, started: 0, seen: 0, steps: 3 }
}
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Mobile/15E148 Safari/604.1'
const HEADLESS = 'Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/149.0.0.0 Safari/537.36'

test('проверку узнаём по браузеру, а похожих на неё людей не трогаем', () => {
  expect(isCheck(visit({ browser: HEADLESS, system: 'Linux' }))).toBe(true)
  expect(isCheck(visit({ browser: HEADLESS }, 'proverka'))).toBe(true)
  expect(isCheck(visit({ browser: IPHONE, system: 'iOS 17_5' }))).toBe(true)
  expect(isCheck(visit({ browser: IPHONE, system: 'iOS 17_5' }, 'mika'))).toBe(false)
  expect(isCheck(visit({ browser: IPHONE, system: 'iPhone OS 17.5' }))).toBe(false)
  expect(
    isCheck(visit({ browser: 'Mozilla/5.0 (Windows NT 10.0) Chrome/149.0.0.0', system: 'Windows 11' })),
  ).toBe(false)
  expect(isCheck(visit({}))).toBe(false)
})
