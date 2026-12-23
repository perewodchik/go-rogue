// Компонент из витрины и та же разметка прототипа рядом: снимки должны совпасть.
import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { keepFonts, prepare, servePrototype } from '../support/browser.ts'
import { serveFolder } from '../support/files.ts'
import { asSource, difference } from '../support/pictures.ts'

// Запись хода проверки втрое замедляет съёмку, а картинки сохраняются и так.
test.use({ trace: 'off' })

const FACE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="4" r="2.4"/></svg>',
)}`
/** Страница и вид в витрине, разметка прототипа. Со знаком = разметку делает его код. */
const PAIRS: [page: string, view: string, markup: string][] = [
  [
    'Кнопки и поля',
    'Кнопки',
    `<button class="go">Дальше</button> <button class="alt">Ещё раз</button> <button class="alt me-danger">Удалить</button> <a class="alt" href="#x">Ссылка</a>`,
  ],
  [
    'Кнопки и поля',
    'Нельзя нажать',
    '<button class="go" disabled>Дальше</button> <button class="alt" disabled>Ещё раз</button>',
  ],
  [
    'Кнопки и поля',
    'Во всю ширину',
    '<button class="go wide">Continue to the next lesson and take the note with you</button>',
  ],
  [
    'Кнопки и поля',
    'Переключатель',
    '<div class="seg"><button aria-checked="true">9×9</button><button>13×13</button><button disabled>19×19</button></div>',
  ],
  [
    'Кнопки и поля',
    'Разделы',
    '<div class="modes"><button aria-selected="true">Обзор</button><button>Партии</button><button>Навыки</button></div>',
  ],
  [
    'Кнопки и поля',
    'Включатель',
    '<label class="switch"><input type="checkbox" checked><i></i>Стук камней</label><label class="switch"><input type="checkbox"><i></i>Координаты на доске</label>',
  ],
  [
    'Кнопки и поля',
    'Счётчик',
    '<div class="fr-step"><button disabled>−</button><output>Без форы</output><button>+</button></div>',
  ],
  [
    'Кнопки и поля',
    'Поле',
    '<div class="me-field"><label>Имя</label><input value="Света"><p>Так вас увидит соперник.</p></div>',
  ],
  [
    'Кнопки и поля',
    'Ошибка',
    '<div class="me-field bad"><label>Логин</label><input value="ab"><p>Нужно хотя бы 3 знака.</p></div>',
  ],
  [
    'Кнопки и поля',
    'Пароль',
    '<div class="me-field"><label>Пароль</label><div class="me-pass"><input type="password"><button>Показать</button></div><p>Не короче 8 знаков.</p></div>',
  ],
  ['Кнопки и поля', 'Без подписи', '<div class="fr-field"><input placeholder="Скажите что-нибудь"></div>'],
  [
    'Метки и карточки',
    'Камни',
    '<div style="display:flex;gap:12px"><i class="dotst B"></i><i class="dotst W"></i><i class="dotst A"></i></div>',
  ],
  [
    'Метки и карточки',
    'Ступени',
    [
      '<i class="rank"><b></b><b></b><b></b><b class="own"></b></i>',
      '<i class="rank"><b class="on"></b><b class="part" style="--p:40%"></b><b></b><b class="own"></b></i>',
      '<i class="rank"><b class="on"></b><b class="on"></b><b class="on"></b><b class="on own"></b></i>',
      '<i class="rank"><b class="on"></b><b class="on"></b><b></b></i>',
    ].join(''),
  ],
  ['Метки и карточки', 'Карточка', '<section class="me-card">Лист бумаги на фоне района</section>'],
  [
    'Доски и сцены',
    'Маленькая доска',
    `=Tropa.mini({ n: 9, b: ['cc', 'dc', 'ec', 'gg', 'ab'], w: ['cd', 'dd', 'fc', 'hh', 'ii'] })
    + Tropa.mini({ n: 19, b: ['cp', 'dq'], w: ['dp', 'cq', 'eq'] }, { size: 76 })`,
  ],
  ['Реплики и пояснения', 'Реплика', '<p class="bubble">Прошу. Чёрные ваши.</p>'],
  ['Реплики и пояснения', 'Молчит', '<p class="bubble idle">Мика думает</p>'],
  ['Реплики и пояснения', 'Подсказка', '<p class="bubble tip">Посмотрите на левый верхний угол.</p>'],
  [
    'Реплики и пояснения',
    'Учитель',
    `<div class="mentor"><i class="face" style="--c:#f6b23c;--i:url(&quot;${FACE}&quot;)"></i><div><b>Мика</b><span>Осторожно</span></div></div>`,
  ],
  [
    'Реплики и пояснения',
    'Ответы',
    '<div class="say" style="display:contents"><p class="note">Нажмите на пункт.</p><p class="note ok">Верно, камень снят.</p><p class="note bad">Здесь у камня нет дыханий.</p></div><p class="fr-note">Мелкое пояснение в карточке.</p>',
  ],
  [
    'Реплики и пояснения',
    'Шаги',
    '<div class="steps"><i class="on"></i><i class="on"></i><i class="at"></i><i></i><i></i><i></i><i></i></div>',
  ],
  [
    'Реплики и пояснения',
    'Точно',
    '<div class="me-sure" style="margin:0"><b>Стереть прогресс?</b><p>Вернуть его нельзя.</p><div class="me-acts"><button class="alt">Отмена</button><button class="alt me-danger">Стереть</button></div></div>',
  ],
]

/** Снимки остаются в .work/shots: node tests/tools/compare.ts parts-old parts-new покажет разницу. */
const folder = (name: string) => resolve('.work/shots', name)

/** Одинаковое место на обеих страницах. */
async function shoot(page: Page, markup: string | null, view?: string) {
  await page.evaluate(
    ({ markup, view }) => {
      const host = document.createElement('div')
      host.id = 'compare'
      host.style.cssText =
        'position:fixed;z-index:999;inset:0 auto auto 0;width:min(560px,100vw);padding:24px;background:var(--paper);box-shadow:0 0 0 9px var(--paper)'
      const section = document.querySelector(`section[aria-label="${view}"]`)
      if (markup !== null) host.innerHTML = markup[0] === '=' ? window.eval(markup.slice(1)) : markup
      else host.append(...[...section!.childNodes].filter((node) => node.nodeName !== 'H2'))
      document.body.append(host)
    },
    { markup, view },
  )
  // Анимации не нужны, а рамка фокуса зависит от того, кто нажимал последним.
  const image = await page.locator('#compare').screenshot({ animations: 'disabled' })
  await page.evaluate(() => document.querySelector('#compare')!.remove())
  return image
}

for (const [size, viewport] of Object.entries({
  'на столе': { width: 1366, height: 768 },
  'на телефоне': { width: 390, height: 844 },
}))
  test(`компоненты совпадают с прототипом ${size}`, async ({ browser }) => {
    const [old, showcase] = [await servePrototype(), await serveFolder(resolve('apps/showcase/dist'))]
    for (const side of ['parts-old', 'parts-new']) mkdirSync(folder(side), { recursive: true })
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    await keepFonts(context)
    const [before, after, judge] = [await context.newPage(), await context.newPage(), await context.newPage()]
    await prepare(before, { lang: 'ru' })
    await before.goto(`${old.url}#studio`)
    await before.evaluate(() => document.fonts.ready)
    for (const [page, view, markup] of PAIRS) {
      await after.goto(`${showcase.url}?${encodeURIComponent(view)}#${encodeURIComponent(page)}`)
      await after.evaluate(() => document.fonts.ready)
      const pictures = [await shoot(before, markup), await shoot(after, null, view)]
      for (const [i, side] of ['parts-old', 'parts-new'].entries())
        writeFileSync(`${folder(side)}/${size} ${view}.png`, pictures[i]!)
      // Края кругов браузер сглаживает чуть по-разному: до 11 из 255.
      const { share } = await judge.evaluate(difference, { pair: pictures.map(asSource), gapOver: 12 })
      expect.soft(share, `${page}: ${view}`).toBe(0)
    }
    await old.close()
    await showcase.close()
  })
