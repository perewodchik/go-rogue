// Переход в другой район. Соседний впереди: полёт сквозь ворота, позади: то же в обратную сторону.
// Через несколько районов, или когда ворот не видно: короткая смена.
import { type District, districts } from '@tropa/content'
import { applyTheme } from '@tropa/ui'
import { flushSync } from 'react-dom'
import { trailTheme } from '../../../model/index.ts'
import { getPlace, go } from '../../../nav/index.ts'
import { prefersCalm } from '../../../platform/index.ts'
import { comeFrom } from '../arrival.ts'
import { fly, sleep } from './flight.tsx'

/** Назад летим, только если стоим у верха страницы. */
const TOP = 260
let isBusy = false

const pageNow = () => document.querySelector<HTMLElement>('main')!
/** Открывает район и возвращает его страницу. */
function enter(to: District, way: 'far' | 'gate' = 'far'): HTMLElement {
  comeFrom(way)
  flushSync(() => go({ screen: 'trail', district: to.id }))
  return pageNow()
}

export async function cross(from: District, to: District): Promise<void> {
  if (isBusy) return
  if (prefersCalm() || document.hidden || from === to) return void enter(to)
  isBusy = true
  pageNow().inert = true
  document.body.dataset['flying'] = ''
  const way = districts.indexOf(to) - districts.indexOf(from)
  try {
    if (way === 1 && isDoorSeen()) await flyOn(from, to)
    else if (way === -1 && pageNow().scrollTop < TOP) await flyBack(from, to)
    else await swap(to)
  } finally {
    delete document.body.dataset['flying']
    if (!getPlace().activity) pageNow().inert = false
    isBusy = false
    pageNow().focus({ preventScroll: true })
  }
}

function isDoorSeen(): boolean {
  const door = pageNow().querySelector('[data-door]')?.getBoundingClientRect()
  return !!door && door.bottom > 40 && door.top < innerHeight - 40
}

/** Занавески подняты. Под указателем они поднялись раньше, тогда ждать нечего. */
const lifted = (gate: HTMLElement) =>
  Promise.race([
    Promise.allSettled(gate.getAnimations({ subtree: true }).map(({ finished }) => finished)),
    sleep(420),
  ])

async function flyOn(from: District, to: District): Promise<void> {
  const page = pageNow()
  const gate = page.querySelector<HTMLElement>('[data-gate]')!
  if (gate.dataset['gate'] === 'shut') {
    gate.dataset['lift'] = ''
    await lifted(gate)
  }
  const flight = fly({ page, here: from, other: to })
  try {
    void sleep(420).then(() => applyTheme(trailTheme(to.id)))
    await flight.done
    const next = enter(to)
    next.inert = true
    for (const part of next.querySelectorAll('[data-land] > :not(header)'))
      part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })
    await sleep(420)
  } finally {
    flight.remove()
  }
}

async function flyBack(from: District, to: District): Promise<void> {
  const page = pageNow()
  const { scrollTop } = page
  const road = page.querySelector<HTMLElement>('[data-land] > section')!
  const ghost = road.cloneNode(true) as HTMLElement
  Object.assign(ghost.style, { position: 'absolute', left: 0, right: 0, top: `${road.offsetTop}px` })
  const before = enter(to, 'gate')
  before.inert = true
  const gate = before.querySelector<HTMLElement>('[data-gate]')!
  gate.dataset['lift'] = ''
  const flight = fly({ page: before, here: to, other: from, isBack: true, ghost })
  try {
    if (scrollTop) flight.far.style.translate = `0 ${-scrollTop}px`
    await flight.done
    flight.land()
    delete gate.dataset['lift']
  } finally {
    flight.remove()
  }
}

async function swap(to: District): Promise<void> {
  const land = () => pageNow().querySelector('[data-land]')!
  await land().animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'both' }).finished
  enter(to)
  const from = { opacity: 0, translate: '0 16px' }
  land().animate([from, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' })
}
