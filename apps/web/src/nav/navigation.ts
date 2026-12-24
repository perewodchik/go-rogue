// Где человек сейчас и как попасть в другое место. Экраны зовут эти функции и ничего не знают друг о друге:
// какой экран нарисовать, решает app.
import type { DistrictId } from '@tropa/content'
import { create } from 'zustand'
import type { Activity, Route } from './places.ts'
import { type Address, formatRoute, gameHash, parseAddress } from './routes.ts'

export interface Place {
  route: Route
  /** Экран, который был до этого. Первый экран: null. */
  previous: Route['screen'] | null
  /** Занятие поверх экрана. */
  activity: Activity | null
  /** Растут с каждым переходом: экран и занятие открываются заново, даже если адрес тот же. */
  visit: number
  sitting: number
  hash: string
  /** Откуда ушли заниматься: шаг тропы или остановка на ветке. Туда вернётся взгляд. */
  origin: string | null
  /** Шаг, который только что прошли. Тропа положит на него камень. */
  fresh: string | null
  /** Район, чьи цвета просит занятие или каталог дизайн-системы. */
  paint: DistrictId | null
}

export const usePlace = create<Place>()(() => ({
  route: { screen: 'trail' },
  previous: null,
  activity: null,
  visit: 0,
  sitting: 0,
  hash: '',
  origin: null,
  fresh: null,
  paint: null,
}))
export const getPlace = (): Place => usePlace.getState()

const trim = (hash: string) => hash.replace(/\/+$/, '')
function writeHash(hash: string, replace: boolean): void {
  if (trim(location.hash.slice(1)) === trim(hash)) return
  try {
    history[replace ? 'replaceState' : 'pushState'](null, '', `#${hash}`)
  } catch {
    // В чужой рамке адрес менять нельзя.
  }
}

const isEntry = (route: Route) =>
  route.screen === 'account' && (route.tab === 'login' || route.tab === 'join')
/** Экран и партия, от которых ушли входить в аккаунт. После входа вернёмся туда. */
let before: Route | null = null
let awaiting: string | null = null
function rememberEntry(next: Route): void {
  const { visit, route } = getPlace()
  if (!isEntry(next)) before = awaiting = null
  else if (visit && !isEntry(route)) before = route
}

function enter({ route, hash, game }: Address, replace: boolean, back?: Route): void {
  const activity: Activity | null =
    game === undefined ? null : { kind: 'game', id: game, ...(back && { back }) }
  rememberEntry(route)
  const wasTrail = getPlace().visit > 0 && getPlace().route.screen === 'trail'
  usePlace.setState(({ visit, sitting, route: old }) => ({
    route,
    previous: visit ? old.screen : null,
    hash,
    activity,
    visit: visit + 1,
    sitting: sitting + 1,
    paint: null,
  }))
  // Районы тропы листают, как страницу: каждый в историю не пишем.
  writeHash(hash, replace || (wasTrail && route.screen === 'trail'))
}

/** replace: не добавлять шаг в историю браузера. */
export function go(route: Route, { replace = false } = {}): void {
  enter({ route, hash: formatRoute(route) }, replace)
}
/** Экран уточнил, что показывает: сюда вернёт «Встать из-за стола». Адрес остаётся как набран. */
export const settle = (route: Route): void => usePlace.setState({ route })
/** Раздел того же экрана: адрес новый, а экран не открывается заново. */
export function turnTo(route: Route, { replace = false } = {}): void {
  const hash = formatRoute(route)
  usePlace.setState({ route, hash })
  writeHash(hash, replace)
}
/** Партия по ссылке или запись из истории. */
export function openGame(id: string, back?: Route): void {
  enter({ route: { screen: 'play' }, hash: gameHash(id), game: id }, false, back)
}

export function loginThenGame(id: string): void {
  awaiting = id
  go({ screen: 'account', tab: 'login' })
}
/** Вошли или передумали: назад к партии или на тот экран, откуда пришли. */
export function goAfterLogin(): void {
  if (awaiting) openGame(awaiting)
  else go(before ?? { screen: 'account' }, { replace: true })
}

/** Имя остановки, к которой вернётся взгляд. */
export const originOf = (activity: Activity): string | null => {
  if (activity.kind === 'step') return activity.step
  if (activity.kind === 'problems') return `problems:${activity.lesson}`
  return activity.kind === 'position' ? `position:${activity.index}` : null
}
/** from: куда вернётся взгляд, если это не сама остановка. */
export function open(activity: Activity, from = originOf(activity)): void {
  usePlace.setState(({ sitting, origin, fresh }) => ({
    activity,
    sitting: sitting + 1,
    origin: from ?? origin,
    fresh: activity.kind === 'step' ? null : fresh,
    paint: null,
  }))
}
/** Встать из-за стола. Без адреса возвращает на тот экран, с которого ушли заниматься. */
export const close = (to?: Route): void => go(to ?? getPlace().route)

export const markFresh = (step: string): void => usePlace.setState({ fresh: step })
export const paintAs = (paint: DistrictId): void => usePlace.setState({ paint })
/** Тропа показала, куда вернулись, и забывает об этом. */
export const arrive = (): void => usePlace.setState({ origin: null, fresh: null })

/** Открывает экран из адреса и следит за кнопками «Назад» и «Вперёд». */
export function followAddress(): () => void {
  const follow = () => {
    const hash = location.hash.slice(1)
    if (trim(hash) !== trim(getPlace().hash)) enter(parseAddress(hash), true)
  }
  enter(parseAddress(location.hash.slice(1)), true)
  addEventListener('popstate', follow)
  addEventListener('hashchange', follow)
  return () => {
    removeEventListener('popstate', follow)
    removeEventListener('hashchange', follow)
  }
}
