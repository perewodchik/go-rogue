import { getPlace, go } from '../../nav/index.ts'

/** Прогресс поменяли из панели: страница под ней открывается заново. Стол не трогаем. */
export function redraw(): void {
  const { activity, route } = getPlace()
  if (!activity) go(route, { replace: true })
}
/** Меняет прогресс и сразу показывает, что вышло. */
export function apply(change: () => void): void {
  change()
  redraw()
}
