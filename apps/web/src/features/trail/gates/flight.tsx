// Полёт сквозь ворота. Страница с воротами растёт вокруг проёма и уходит за края экрана,
// позади неё до своей величины растёт рисунок другого района. Назад то же самое в обратную сторону.
import type { District } from '@tropa/content'
import { applyTheme } from '@tropa/ui'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { getSaved, trailTheme } from '../../../model/index.ts'
import { ease } from '../gaze.ts'
import { type Frame, frameOf, type Vista, vistaOf } from '../layout/frame.ts'
import { terrains } from '../terrain.ts'
import { DOOR, PICTURE } from './Arch.tsx'
import { drift } from './drift.ts'
import { FarLayer } from './FarLayer.tsx'
import styles from './flight.module.css'

const TIME = { duration: 1250, fill: 'both' } as const
/** Вкладку могли спрятать, тогда браузер не досказывает анимации. */
const PATIENCE = 1900
export const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

interface FlightOptions {
  /** Страница, у которой ворота, и район на ней. */
  page: HTMLElement
  here: District
  /** Район по ту сторону. */
  other: District
  isBack?: boolean
  /** Дорога, с которой улетаем назад: гаснет в начале полёта. */
  ghost?: HTMLElement
}
export interface Flight {
  done: Promise<unknown>
  far: HTMLElement
  /** Возвращает страницу на место. */
  land(): void
  remove(): void
}
export function fly({ page, here, other, isBack = false, ghost }: FlightOptions): Flight {
  const land = page.querySelector<HTMLElement>('[data-land]')!
  const door = land.querySelector('[data-door]')!.getBoundingClientRect()
  const view = page.getBoundingClientRect()
  const frame = frameOf(page.clientWidth)
  const seat = vistaOf(frame, terrains[other.id])
  const { far, remove } = drawFar(page, other, frame, seat)
  const inner = far.querySelector<HTMLElement>('[data-far]')!
  const from = placeInDoor(inner, door, view, seat)
  if (ghost) {
    inner.append(ghost)
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'both' })
  }
  const center = { x: door.left + door.width / 2, y: door.top + door.height / 2 }
  const clear = cutDoor(land, door, here)
  const title = inner.querySelector('[data-title]')!.animate(titleFrames(isBack), TIME)
  const near = land.animate(growth(1, coverOf(door, center, view), isBack), TIME)
  const back = inner.animate(growth(from, 1, isBack), TIME)
  drift(center, other.id, isBack)
  return {
    done: Promise.race([Promise.all([near.finished, back.finished, title.finished]), sleep(PATIENCE)]),
    far,
    land() {
      near.cancel()
      clear()
    },
    remove,
  }
}

function drawFar(page: HTMLElement, district: District, frame: Frame, seat: Vista) {
  const far = document.createElement('div')
  far.className = styles['beyond']!
  applyTheme(trailTheme(district.id), far)
  far.style.setProperty('--cx', `${frame.center}px`)
  const root = createRoot(far)
  flushSync(() => root.render(<FarLayer {...{ district, frame, seat }} state={getSaved()} />))
  page.before(far)
  const remove = () => {
    root.unmount()
    far.remove()
  }
  return { far, remove }
}

/** Рисунок сходится в точку, из которой он виден ровно в проёме. Возвращает, во сколько раз он там меньше. */
function placeInDoor(inner: HTMLElement, door: DOMRect, view: DOMRect, seat: Vista): number {
  const scale = ((PICTURE / DOOR) * door.width) / seat.h
  const fixed = (inDoor: number, atHome: number) => (inDoor - scale * atHome) / (1 - scale)
  const x = fixed(door.left + door.width / 2 - view.left, seat.left + seat.w / 2)
  const y = fixed(door.bottom - view.top, seat.low)
  inner.style.transformOrigin = `${x}px ${y}px`
  return scale
}
/** Во сколько раз вырастить проём, чтобы он закрыл весь экран. */
function coverOf(door: DOMRect, center: { x: number; y: number }, view: DOMRect): number {
  const across = Math.max(center.x - view.left, view.right - center.x) / door.width
  const down = Math.max(center.y - view.top, view.bottom - center.y) / door.height
  return 1.05 * 2 * Math.max(across, down)
}
/** Вырезает проём в странице. Цвета страницы замирают: тема вокруг уже меняется на другую. */
function cutDoor(land: HTMLElement, door: DOMRect, here: District): () => void {
  const box = land.getBoundingClientRect()
  const [left, right] = [door.left - box.left, door.right - box.left]
  const [top, bottom] = [door.top - box.top, door.bottom - box.top]
  const before = land.style.cssText
  applyTheme(trailTheme(here.id), land)
  Object.assign(land.style, {
    transformOrigin: `${(left + right) / 2}px ${(top + bottom) / 2}px`,
    clipPath:
      'path(evenodd,"M-9000-9000H19000V29000H-9000Z' + `M${left} ${top}H${right}V${bottom}H${left}Z")`,
    willChange: 'transform',
  })
  return () => {
    land.style.cssText = before
    delete land.dataset['tone']
    delete land.dataset['night']
  }
}
/** Растёт с одинаковой на глаз скоростью: по степени, а не по прямой. */
const growth = (from: number, to: number, isBack: boolean): Keyframe[] =>
  Array.from({ length: 31 }, (_, i) => {
    const part = ease(isBack ? 1 - i / 30 : i / 30)
    const scale = Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * part)
    return { transform: `scale(${scale.toFixed(5)})` }
  })
const titleFrames = (isBack: boolean): Keyframe[] =>
  isBack
    ? [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }]
    : [{ opacity: 0 }, { opacity: 0, offset: 0.72 }, { opacity: 1 }]
