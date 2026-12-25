// Что считать событием: нажатия, переходы, занятия, шаги за столом, запросы к серверу и ошибки.
// Ответы, пройденное и партии записывает модель, камни записывает стол.
import { i18n } from '@tropa/i18n'
import { chosenName, findStep, stepTitle, useAccount } from '../model/index.ts'
import { type Activity, formatRoute, getPlace, usePlace } from '../nav/index.ts'
import { note, startJourney, watchRequests } from '../platform/index.ts'
import { watchDesk } from '../table/index.ts'
import { askDevice, deviceNow } from './device.ts'
import { followProfile } from './profile.ts'

const PRESSABLE =
  'button, a, summary, select, [role=button], [role=tab], [role=radio], [role=switch], [role=option]'
/** Через столько переход уже не связан с последним нажатием. */
const SOON = 1500

const pathNow = () => formatRoute(getPlace().route)
let cause = { how: 'start', by: '', at: 0 }
const because = (how: string, by = '') => (cause = { how, by, at: Date.now() })
const why = () => {
  const { how, by, at } = cause
  return Date.now() - at < SOON ? { how, by: by || undefined } : { how: 'auto' }
}

const shorten = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)

function areaOf(target: Element): string {
  if (target.closest('[data-sheet]')) return 'лист'
  if (target.closest('[role=dialog]')) return 'окно'
  if (target.closest('header nav')) return 'меню'
  return target.closest('main') ? 'страница' : 'поверх'
}

function watchPresses(): void {
  const onClick = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest(PRESSABLE) : null
    // За работой с инструментами разработчика не следим.
    if (!target || pathNow().startsWith('dev')) return
    const label = shorten(target.getAttribute('aria-label') || (target as HTMLElement).innerText)
    const what = label || shorten(target.getAttribute('title')) || target.tagName.toLowerCase()
    because('press', what)
    const state = target.getAttribute('aria-checked') ?? target.getAttribute('aria-pressed') ?? undefined
    note('press', { label: what, area: areaOf(target), was: state })
  }
  document.addEventListener('click', onClick, true)
  document.addEventListener(
    'keydown',
    (event) => {
      // Только управление: набранный текст не записываем.
      if (/^(Escape|Arrow\w+|F1)$/.test(event.key)) because('key', event.key)
    },
    true,
  )
  addEventListener('popstate', () => because('browser'))
  addEventListener('hashchange', () => because('browser'))
}

/** Занятие без вложенного: какое, с кем, на каких условиях. */
function describe(activity: Activity) {
  const { kind } = activity
  if (kind === 'step') {
    const step = findStep(activity.step)
    return { kind, id: activity.step, what: step?.kind, title: step && stepTitle(step) }
  }
  if (kind === 'free') {
    const { rival, size, color, handicap, komi, start } = activity.terms
    return { kind, id: rival, size, color, handicap, komi, start: start ? true : undefined }
  }
  if (kind === 'problems') return { kind, id: activity.lesson }
  if (kind === 'topic') return { kind, id: activity.topic }
  if (kind === 'position') return { kind, id: String(activity.index) }
  if (kind === 'resume') return { kind, id: activity.game }
  return kind === 'live' ? { kind, id: String(activity.id) } : { kind }
}

function watchPlaces(): void {
  let satAt = 0
  usePlace.subscribe((now, before) => {
    const [to, from] = [formatRoute(now.route), formatRoute(before.route)]
    if (now.sitting !== before.sitting && before.activity) {
      const { kind, id } = { id: undefined, ...describe(before.activity) }
      note('rise', { kind, id, seconds: Math.round((Date.now() - satAt) / 1000) })
    }
    if (to !== from || (now.visit === 1 && before.visit === 0)) note('page', { to, from, ...why() })
    if (now.activity && now.sitting !== before.sitting) {
      satAt = Date.now()
      note('sit', { ...describe(now.activity), ...why() })
    }
  })
}

/** Шаги за столом: в уроке, задачах и смеси лист сам говорит, какой идёт. */
function watchSteps(): void {
  watchDesk((desk) => {
    let shown = ''
    const stop = desk.state.subscribe(({ content: { steps, title } }) => {
      const now = steps ? `${steps.at}/${steps.count}` : (title ?? '')
      if (!now || now === shown) return
      shown = now
      note('step', { title: shorten(title), at: steps && steps.at + 1, of: steps?.count })
    })
    desk.signal.addEventListener('abort', stop)
  })
}

const info = () => ({
  ...deviceNow(),
  lang: i18n.now.lang,
  size: `${innerWidth}×${innerHeight}`,
  touch: matchMedia('(pointer: coarse)').matches,
  browser: navigator.userAgent.slice(0, 200),
  from: document.referrer && new URL(document.referrer).host,
  app: matchMedia('(display-mode: standalone)').matches,
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  name: chosenName(),
})

/** Зовём раньше, чем открылся первый экран: иначе первый переход останется без причины. */
export function followJourney(): void {
  void askDevice()
  startJourney({ page: pathNow, info })
  note('start', { path: location.pathname + location.hash })
  because('start')
  watchPresses()
  watchPlaces()
  watchSteps()
  followProfile()
  addEventListener('online', () => note('online'))
  addEventListener('offline', () => note('offline'))
  addEventListener('appinstalled', () => note('install'))
  // Тело запроса не записываем: там бывают пароли и письма.
  watchRequests((what, code, type) => note('ask', { what, ok: !code, code, type }))
  useAccount.subscribe(({ user }, { user: before }) => {
    if (user?.login !== before?.login) note(user ? 'login' : 'logout')
  })
}
