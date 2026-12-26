// Как листают стопку: верхний лист уходит влево и открывает следующий, прежний возвращается слева.
// Лист можно вести пальцем: он идёт за рукой, а отпустили, и он сам долетает или ложится обратно.
import { type PointerEvent, type RefObject, useLayoutEffect, useRef } from 'react'
import { prefersCalm } from '../../../platform/index.ts'
import { nextSpring } from './spring.ts'

export type Leaf = 'next' | 'back'

/** Насколько лист уходит за край, в долях своей ширины. */
const AWAY = 1.12
/** Почти долетевший лист уже на месте: без скачка на последнем кадре. */
const ARRIVED = 0.997
/** Сколько пройти пальцем, чтобы стало ясно: листают, а не прокручивают. */
const SLOP = 8
/** Отпустили дальше этой доли или быстрее этой скорости, в долях за секунду: лист уходит. */
const ENOUGH = 0.28
const FLICK = 0.9
/** Соседнего листа нет: верхний поддаётся туго. */
const STIFF = 0.12
const CONTROLS = 'button, input, a, summary'

interface Grip {
  id: number
  x: number
  y: number
  isLeafing: boolean
  /** Последние точки пути: по ним видно, с какой скоростью отпустили. */
  trail: { x: number; time: number }[]
}

interface Leafing {
  /** Открытая записка: сменилась, и листы лежат заново. */
  id: string
  next: (() => void) | undefined
  back: (() => void) | undefined
}

/** at: от -1, верхний лист ушёл, до 1, прежний вернулся. Ноль: стопка лежит. */
export function useLeafing({ id, ...ways }: Leafing) {
  const stack = useRef<HTMLDivElement>(null)
  const at = useRef(0)
  const frame = useRef(0)
  const isLeaving = useRef(false)
  const grip = useRef<Grip | null>(null)

  useLayoutEffect(() => {
    const place = stack.current!
    at.current = 0
    isLeaving.current = false
    grip.current = null
    place.style.removeProperty('min-height')
    lay(place, 0)
    const main = place.closest('main')!
    const over = main.getBoundingClientRect().top - place.getBoundingClientRect().top
    if (window.innerWidth <= 760 || over > 0) main.scrollTop = 0
    return () => cancelAnimationFrame(frame.current)
  }, [id])

  const fly = (to: number, speed: number) => {
    cancelAnimationFrame(frame.current)
    const arrive = to < 0 ? ways.next : to > 0 ? ways.back : undefined
    isLeaving.current = !!arrive
    if (arrive && stack.current) stack.current.style.minHeight = `${stack.current.offsetHeight}px`
    let last = performance.now()
    const step = (now: number) => {
      const seconds = Math.min(Math.max(now - last, 0), 32) / 1000
      last = now
      const moved = nextSpring({ at: at.current - to, speed }, seconds)
      at.current = to + moved.at
      speed = moved.speed
      if (arrive && Math.abs(at.current) >= ARRIVED) return arrive()
      if (!arrive && Math.abs(at.current) < 0.001 && Math.abs(speed) < 0.01) at.current = 0
      lay(stack.current!, at.current)
      if (at.current !== to) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  /** Кнопка: лист улетает сам. Второе нажатие, пока он летит, ничего не добавляет. */
  const turn = (leaf: Leaf) => {
    if (isLeaving.current) return
    if (prefersCalm()) ways[leaf]?.()
    else fly(leaf === 'next' ? -1 : 1, 0)
  }
  return { stack, turn, hand: useHand({ stack, at, frame, isLeaving, grip, fly, ways }) }
}

interface Hand {
  stack: RefObject<HTMLDivElement | null>
  at: RefObject<number>
  frame: RefObject<number>
  isLeaving: RefObject<boolean>
  grip: RefObject<Grip | null>
  fly(to: number, speed: number): void
  ways: Pick<Leafing, Leaf>
}
/** Палец на листе. Мышью текст выделяют, поэтому ей листают только кнопками. */
function useHand({ stack, at, frame, isLeaving, grip, fly, ways }: Hand) {
  const width = () => stack.current!.offsetWidth * AWAY
  const release = (speed: number) => {
    const isLeafing = grip.current?.isLeafing
    grip.current = null
    if (!isLeafing) return
    const way = at.current < 0 ? ways.next : ways.back
    // Лист отпустили на ходу обратно: значит, передумали.
    const isBack = speed * at.current < 0 && Math.abs(speed) > FLICK / 3
    const isGone = way && !isBack && (Math.abs(at.current) > ENOUGH || Math.abs(speed) > FLICK)
    if (isGone && prefersCalm()) way()
    else fly(isGone ? Math.sign(at.current) : 0, speed)
  }
  return {
    onPointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' || !event.isPrimary || isLeaving.current) return
      if ((event.target as Element).closest(CONTROLS)) return
      const { pointerId: id, clientX: x, clientY: y } = event
      grip.current = { id, x, y, isLeafing: false, trail: [] }
    },
    onPointerMove(event: PointerEvent) {
      const held = grip.current
      if (held?.id !== event.pointerId) return
      const [dx, dy] = [event.clientX - held.x, event.clientY - held.y]
      if (!held.isLeafing) {
        if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(dy) * 1.2) return
        // Отсчёт отсюда и от того места, где лист застали: он не прыгает под палец.
        cancelAnimationFrame(frame.current)
        held.isLeafing = true
        held.x = event.clientX - at.current * width()
        stack.current!.setPointerCapture(event.pointerId)
      }
      const pulled = (event.clientX - held.x) / width()
      const isFree = pulled < 0 ? ways.next : ways.back
      at.current = Math.max(-1, Math.min(1, isFree ? pulled : pulled * STIFF))
      held.trail = [...held.trail.slice(-4), { x: event.clientX, time: event.timeStamp }]
      lay(stack.current!, at.current)
    },
    onPointerUp(event: PointerEvent) {
      const held = grip.current
      if (held?.id === event.pointerId) release(speedOf(held, event.timeStamp) / width())
    },
    onPointerCancel(event: PointerEvent) {
      if (grip.current?.id !== event.pointerId) return
      if (grip.current.isLeafing) fly(0, 0)
      grip.current = null
    },
  }
}

/** Точек в секунду. Палец постоял перед тем, как отпустить: скорости нет. */
function speedOf({ trail }: Grip, now: number): number {
  const [first, last] = [trail[0], trail.at(-1)]
  if (!first || !last || last.time === first.time || now - last.time > 80) return 0
  return ((last.x - first.x) / (last.time - first.time)) * 1000
}

/** Кладёт листы так, как они лежат на этой доле пути. */
function lay(stack: HTMLElement, at: number): void {
  const part = (name: string) => stack.querySelector<HTMLElement>(`[data-${name}]`)
  const [upper, under, before] = [part('upper'), part('under'), part('before')]
  for (const sheet of [upper, under, before]) sheet?.style.removeProperty('transform')
  if (!at) return void delete stack.dataset['turning']
  stack.dataset['turning'] = at < 0 ? 'next' : 'back'
  // Страницу прокрутили ниже верха стопки: соседний лист показываем с видимого края.
  const main = stack.closest('main')!
  const top = Math.max(0, main.getBoundingClientRect().top - stack.getBoundingClientRect().top)
  const aside = (part: number) => `translate(${-part * AWAY * 100}%, ${part * 24}px) rotate(${-part * 6}deg)`
  const isStuck = at < 0 ? !under : !before
  if (isStuck) upper!.style.transform = `translateX(${at * AWAY * 100}%)`
  else if (at > 0) before!.style.transform = `translateY(${top}px) ${aside(1 - at)}`
  else {
    const rest = 1 + at
    upper!.style.transform = aside(-at)
    under!.style.transform = `translate(calc(var(--x) * ${rest}), calc(var(--y) * ${rest} + ${top}px)) rotate(calc(var(--turn) * ${rest}))`
  }
}
