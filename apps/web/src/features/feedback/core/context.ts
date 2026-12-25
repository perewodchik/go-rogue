// Что происходило на странице: уходит вместе с текстом, чтобы ошибку можно было повторить.
import { i18n } from '@tropa/i18n'
import { currentDistrict, getSaved, getUser, isOnline, NO_NAME } from '../../../model/index.ts'
import { type Activity, formatRoute, getPlace, readAddress } from '../../../nav/index.ts'
import { hideNames, prefersCalm } from '../../../platform/index.ts'
import { currentDesk } from '../../../table/index.ts'

/** Имя и логин человека закрыты и на снимке, и в тексте. */
export const hideMe = () =>
  hideNames(
    [getUser()?.name, getUser()?.login, getSaved().hero.name].filter(
      (name) => name && name !== NO_NAME,
    ) as string[],
  )

/** Занятие без вложенных списков: какое и с какими условиями. */
function nameActivity({ kind, ...given }: Activity): Record<string, unknown> {
  const terms = 'terms' in given ? given.terms : {}
  const { step: id, ...others } = { step: undefined, ...given }
  const plain = Object.entries({ id, ...others, ...terms }).filter(
    ([, value]) => value !== undefined && typeof value !== 'object',
  )
  return { how: kind, ...Object.fromEntries(plain) }
}
const savedId = (activity: Activity): string | null => {
  if (activity.kind === 'step') return activity.step
  if (activity.kind === 'resume') return activity.game
  return activity.kind === 'position' ? `pos-${activity.index}` : null
}
function describeTable() {
  const { activity } = getPlace()
  if (!activity) return undefined
  const sheet = document.querySelector('[data-sheet]')
  const hide = hideMe()
  const said = (what: string) =>
    hide(sheet?.querySelector<HTMLElement>(what)?.innerText.trim().replace(/\s+/g, ' ') ?? '').slice(
      0,
      160,
    ) || undefined
  const desk = currentDesk()
  const { title, body, steps } = desk?.state.getState().content ?? {}
  const log = getSaved().open[savedId(activity) ?? '']?.log
  return {
    ...nameActivity(activity),
    title: title ? hide(title) : said('h2'),
    says: body ? hide(body).slice(0, 160) : said('p'),
    step: steps && `${steps.at + 1}/${steps.count}`,
    ...desk?.table.report(),
    ...(log && { moves: log.length, log: log.map(({ c, p }) => `${c}${p || '--'}`).join(' ') }),
  }
}

export function describeScreen() {
  const { route } = getPlace()
  const [tab, ...args] = formatRoute(route).split('/')
  const saved = getSaved()
  const { theme, scene, board, stones, coords, light, land, sound } = saved.set
  const main = document.querySelector('main')
  return {
    tab,
    args,
    path: readAddress(),
    district: route.screen === 'trail' ? (route.district ?? currentDistrict(saved).id) : undefined,
    scroll: Math.round(main?.scrollTop ?? 0),
    size: [innerWidth, innerHeight],
    dpr: Math.round(devicePixelRatio * 100) / 100,
    zoom: visualViewport?.scale,
    touch: matchMedia('(pointer: coarse)').matches,
    lang: i18n.now.lang,
    theme: document.documentElement.dataset['theme'],
    tone: document.documentElement.dataset['tone'],
    set: { theme, scene, board, stones, coords, light, land, sound },
    calm: prefersCalm(),
    browser: navigator.userAgent,
    server: isOnline(),
    table: describeTable(),
    at: new Date().toISOString(),
  }
}
export type ScreenContext = ReturnType<typeof describeScreen>

/** Где это было, одной строкой: раздел, а за столом ещё название и шаг. */
export function pageOf({ path, tab, table }: ScreenContext): string {
  const page = `/${path || tab}`
  if (!table) return page
  const what = [table.title ?? table.says ?? i18n.now.t('За столом'), table.step].filter(Boolean).join(', ')
  return `${page} · ${what.slice(0, 90)}`
}
