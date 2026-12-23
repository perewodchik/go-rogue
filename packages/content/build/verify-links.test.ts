import { expect, test } from 'vitest'
import { loadManual, type ManualPage, notes } from '../src/index.ts'
import { verifyLinks } from './verify-links.ts'

test('все ссылки между тропой, темами, сюжетом и учебником живые', async () => {
  const broken: string[] = []
  verifyLinks(await loadManual(), notes, (problem) => broken.push(problem))
  expect(broken).toEqual([])
})

test('битая ссылка не проходит', async () => {
  const manual = await loadManual()
  const page: ManualPage = { ...manual.pages[0]!, neighbours: ['нет такой'], topic: 'нет темы' }
  const broken: string[] = []
  verifyLinks({ ...manual, pages: [page, ...manual.pages.slice(1)] }, notes, (problem) =>
    broken.push(problem),
  )
  expect(broken).toHaveLength(2)
})
