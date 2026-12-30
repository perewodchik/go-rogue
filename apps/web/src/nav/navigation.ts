// Где человек сейчас и как попасть в другое место. Экраны зовут эти функции и ничего не знают друг о друге:
// какой экран нарисовать, решает app.
import type { BranchStop, DistrictId } from '@tropa/content'
import { create } from 'zustand'
import { isSame, readAddress, writeAddress } from './address-bar.ts'
import type { Activity, Route } from './places.ts'
import { type Address, formatRoute, gamePath, parseAddress } from './routes.ts'

export interface Place {
  route: Route
  /** Экран, который был до этого. Первый экран: null. */
  previous: Route['screen'] | null
  /** Занятие поверх экрана. */
  activity: Activity | null
  /** Растут с каждым переходом: экран и занятие открываются заново, даже если адрес тот же. */
  visit: number
  sitting: number
  /** Адрес экрана без корня сайта. */
  path: string
  /** Откуда ушли заниматься: шаг тропы или остановка на ветке. Туда вернётся взгляд. */
  origin: string | null
  /** Шаг, который только что прошли. Тропа положит на него камень. */
  fresh: string | null
  /** Тропа, с которой пришли в книгу: туда ведёт «На тропу». Пока листают книгу, помним. */
  trail: Route | null
  /** Возвращаются по этой кнопке: тропа открывается там, где её оставили. */
  isReturn: boolean
  /** Район, чьи цвета просит занятие или каталог дизайн-системы. */
  paint: DistrictId | null
  /** Цвет верхнего края занятия: имя из темы или сам цвет. null: занятие ещё не показалось. */
  top: string | null
}

export const usePlace = create<Place>()(() => ({
  route: { screen: 'trail' },
  previous: null,
  activity: null,
  visit: 0,
  sitting: 0,
  path: '',
  origin: null,
  fresh: null,
  trail: null,
  isReturn: false,
  paint: null,
  top: null,
}))
export const getPlace = (): Place => usePlace.getState()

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

function trailBehind(next: Route): Route | null {
  const { route, trail } = getPlace()
  if (next.screen !== 'book') return null
  if (route.screen !== 'trail') return trail
  // На полку с тропы ведёт только меню: это новый раздел, а не страница по пути.
  return next.place.shelf === 'all' ? null : route
}

function enter({ route, path, game, step }: Address, replace: boolean, back?: Route): void {
  const activity: Activity | null =
    game !== undefined
      ? { kind: 'game', id: game, ...(back && { back }) }
      : step !== undefined
        ? { kind: 'step', step }
        : null
  rememberEntry(route)
  const wasTrail = getPlace().visit > 0 && getPlace().route.screen === 'trail'
  usePlace.setState(({ visit, sitting, route: old, origin }) => ({
    route,
    previous: visit ? old.screen : null,
    path,
    activity,
    ...(step !== undefined && { origin: step ?? origin }),
    trail: visit ? trailBehind(route) : null,
    isReturn: false,
    visit: visit + 1,
    sitting: sitting + 1,
    paint: null,
    top: null,
  }))
  // Районы тропы листают, как страницу: каждый в историю не пишем.
  writeAddress(path, replace || (wasTrail && route.screen === 'trail'))
}

/** replace: не добавлять шаг в историю браузера. */
export function go(route: Route, { replace = false } = {}): void {
  enter({ route, path: formatRoute(route) }, replace)
}
/** Из книги обратно на тропу, в тот же район и на то же место. */
export function returnToTrail(): void {
  go(getPlace().trail ?? { screen: 'trail' })
  usePlace.setState({ isReturn: true })
}
/** Экран уточнил, что показывает: сюда вернёт «Встать из-за стола». Адрес остаётся как набран. */
export const settle = (route: Route): void => usePlace.setState({ route })
/** Раздел того же экрана: адрес новый, а экран не открывается заново. */
export function turnTo(route: Route, { replace = false } = {}): void {
  const path = formatRoute(route)
  usePlace.setState({ route, path })
  writeAddress(path, replace)
}
/** Партия по ссылке или запись из истории. */
export function openGame(id: string, back?: Route): void {
  enter({ route: { screen: 'play' }, path: gamePath(id), game: id }, false, back)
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
  if (activity.kind === 'set') return activity.set
  return activity.kind === 'position' ? `position:${activity.index}` : null
}
/** from: куда вернётся взгляд, если это не сама остановка. */
export function open(activity: Activity, from = originOf(activity)): void {
  const onTrail = activity.kind === 'step' && getPlace().route.screen === 'trail'
  const stepPath = onTrail ? `trail/${encodeURIComponent(activity.step)}` : null
  usePlace.setState(({ sitting, origin, fresh }) => ({
    activity,
    sitting: sitting + 1,
    origin: from ?? origin,
    fresh: activity.kind === 'step' ? null : fresh,
    ...(stepPath && { path: stepPath }),
    paint: null,
    top: null,
  }))
  if (stepPath) writeAddress(stepPath, true)
}
/** Остановка на ветке тропы. Книга это отдельный экран, задачи и позиция занятия. */
export function openStop(stop: BranchStop): void {
  if ('page' in stop) go({ screen: 'book', place: { shelf: 'manual', page: stop.page } })
  else if ('problems' in stop) open({ kind: 'problems', lesson: stop.problems })
  else if ('set' in stop) open({ kind: 'set', set: stop.set })
  else if ('lesson' in stop) open({ kind: 'step', step: stop.lesson })
  else open({ kind: 'position', index: stop.position })
}
/** Встать из-за стола. Без адреса возвращает на тот экран, с которого ушли заниматься. */
export const close = (to?: Route): void => go(to ?? getPlace().route)

export const markFresh = (step: string): void => usePlace.setState({ fresh: step })
export const paintAs = (paint: DistrictId, top: string | null = null): void =>
  usePlace.setState({ paint, top })
/** Тропа показала, куда вернулись, и забывает об этом. */
export const arrive = (): void => usePlace.setState({ origin: null, fresh: null, isReturn: false })

/** Открывает экран из адреса и следит за кнопками «Назад» и «Вперёд». */
export function followAddress(): () => void {
  const follow = () => {
    const path = readAddress()
    if (isSame(path, getPlace().path)) writeAddress(path, true)
    else enter(parseAddress(path), true)
  }
  enter(parseAddress(readAddress()), true)
  addEventListener('popstate', follow)
  addEventListener('hashchange', follow)
  return () => {
    removeEventListener('popstate', follow)
    removeEventListener('hashchange', follow)
  }
}
