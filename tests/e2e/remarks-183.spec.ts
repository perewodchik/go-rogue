// Замечания хозяина 183–196: темы, свои цвета тропы, страница занятия.
import { problemSteps } from '../../packages/content/src/index.ts'
import { expect, test } from '../support/fixtures.ts'
import { progressAt, ROUTE } from '../support/states.ts'
import { main } from '../support/trail.ts'

const FAR = progressAt(ROUTE.length, 1)
const withScheme = (id: string, tone = 'light') => ({ ...FAR, set: { theme: id, scene: id, tone } })
const WIDE = { width: 1920, height: 911 }
const WHITE = 'rgb(255, 255, 255)'

for (const tone of ['light', 'dark'])
  for (const theme of ['tea', 'port', 'salon', 'hall', 'navy'])
    test(`183 и 193: на выбранной вкладке и главной кнопке белый текст, ${theme} ${tone}`, async ({
      open,
    }) => {
      const page = await open({ hash: 'drills', state: withScheme(theme, tone) })
      await expect(page.getByRole('navigation').locator('[aria-current]').first()).toHaveCSS('color', WHITE)
      await expect(main(page).getByRole('button', { name: 'Начать разминку' })).toHaveCSS('color', WHITE)
    })

test('185: у «Практики» фон темы, рисунка под ней нет', async ({ open }) => {
  const page = await open({ hash: 'drills', state: withScheme('port') })
  await expect(page.locator('[style*="table-dawn"]')).toHaveCount(0)
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveCSS(
    'color',
    await page.evaluate(() => getComputedStyle(document.body).color),
  )
})

test('186 и 187: камни, вывески и ворота на тропе своего цвета при любой схеме', async ({ open }) => {
  const colors = async (theme: string) => {
    const page = await open({ hash: 'trail/port', state: withScheme(theme) })
    await expect(page.locator('section[style*="--own-accent"]').first()).toBeAttached()
    return page.evaluate(() => {
      const road = [...document.querySelectorAll<HTMLElement>('section')].find((one) =>
        one.style.getPropertyValue('--own-accent'),
      )!
      const gates = [...road.querySelectorAll('svg path, svg rect')].map((one) => getComputedStyle(one).fill)
      return [road.style.cssText.replace(/height:[^;]*;?/, ''), ...gates]
    })
  }
  const own = await colors('auto')
  expect(own.length).toBeGreaterThan(5)
  for (const theme of ['navy', 'salon']) expect(await colors(theme)).toEqual(own)
})

for (const id of ['salon', 'hall'])
  test(`188: тёмная тема не затемняет ${id} ещё сильнее`, async ({ open }) => {
    const look = async (tone: string) => {
      const page = await open({ hash: 'me/studio', state: withScheme(id, tone) })
      await expect(main(page).getByText('Этот стол тёмный при любой теме')).toBeVisible()
      return page.evaluate(() => {
        const { night, tone } = document.documentElement.dataset
        const css = getComputedStyle(document.documentElement)
        return [night, tone, css.getPropertyValue('--ground'), css.getPropertyValue('--scene-filter')]
      })
    }
    expect(await look('dark')).toEqual(await look('light'))
  })

test('189: «Нэйви» выбирают в мастерской, главная кнопка становится тёмно-синей', async ({ open }) => {
  const page = await open({ hash: 'me/studio', state: FAR })
  await main(page).getByRole('radio', { name: 'Нэйви' }).click()
  await page.getByRole('navigation').getByRole('button', { name: 'Практика' }).click()
  await expect(main(page).getByRole('button', { name: 'Начать разминку' })).toHaveCSS(
    'background-color',
    'rgb(27, 50, 99)',
  )
})

test('190: у двойного атари назван приём и сказано, почему оно верно', () => {
  const [step] = problemSteps('1.05')
  expect(step!.explanation).toContain('Двойное атари')
  expect(step!.about).toBe('0.10')
})

for (const id of ['weak-group', 'where-weak'])
  test(`192 и 196: занятие ${id} целиком на экране, доска крупнее`, async ({ open, page }) => {
    await page.setViewportSize(WIDE)
    await open({ hash: `drills/course/${id}` })
    const board = (await main(page).locator('canvas').first().boundingBox())!
    expect(board.width).toBeGreaterThan(630)
    const spare = await main(page).evaluate((one) => one.scrollHeight - one.clientHeight)
    expect(spare).toBeLessThanOrEqual(0)
  })

test('194: шаги занятия стоят камнями, на телефоне они не налезают друг на друга', async ({ open, page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await open({ hash: 'drills/course/where-weak' })
  const row = main(page).getByRole('img', { name: '1 из 10', exact: true })
  await expect(row).toBeVisible()
  const stones = await row
    .locator('b')
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()))
  expect(stones).toHaveLength(10)
  stones.slice(1).forEach((one, i) => expect(one.x).toBeGreaterThan(stones[i].right))
})
