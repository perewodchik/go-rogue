// Летающее окно: где оно сейчас, что с ним делают и куда оно встанет, если отпустить.
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { prefersCalm } from '../../platform/index.ts'
import { dragged } from './drag.ts'
import { setStudyOptions, useStudyOptions } from './options.ts'
import {
  type Aim,
  aimAt,
  type Box,
  type Edge,
  foldedBox,
  layoutOf,
  type Mode,
  type Place,
  type Room,
  settle,
  START,
  stretch,
} from './place.ts'
import { useRoom } from './use-room.ts'

/** Окно в руке. */
interface Held {
  place: Place
  box: Box
  aim: Aim | null
  isFolded: boolean
}
/** Полоску подняли выше этого: она снова окно. */
const PULL_UP = 40

export function useWindow(ratio: number) {
  const room = useRoom()
  const saved = useStudyOptions((options) => options.place)
  const [held, setHeld] = useState<Held | null>(null)
  /** Где лежит полоска. null: окно раскрыто. */
  const [folded, setFolded] = useState<number | null>(null)
  const rest = saved ?? START
  const place = held?.place ?? rest
  const layout = layoutOf(place, room, ratio)
  const box = held?.box ?? (folded === null ? layout.box : foldedBox(folded, room))
  const isFolded = held ? held.isFolded : folded !== null
  const keep = (next: Place) => {
    setStudyOptions({ place: next })
    setFolded(null)
  }
  const hand: Hand = { room, ratio, rest, box, isFolded, setHeld, setFolded, keep }
  return {
    ...{ room, place, layout, box, isFolded, isHeld: !!held },
    target: held?.aim && boxAimed(held, room, ratio, rest),
    move: moving(hand),
    pull: (edge: Edge) => pulling(hand, edge),
    /** Второй раз тот же вид возвращает летающее окно. */
    turn: (mode: Mode) => keep({ ...rest, mode: rest.mode === mode ? 'float' : mode }),
    fold: () => setFolded(foldUnder(layout.box, room)),
    unfold: () => setFolded(null),
  }
}

interface Hand {
  room: Room
  ratio: number
  /** Где окно стояло, когда его взяли. */
  rest: Place
  box: Box
  isFolded: boolean
  setHeld(held: Held | null): void
  setFolded(x: number | null): void
  keep(place: Place): void
}

/** За шапку. У края экрана окно прилипает сразу, а не когда отпустили. */
function moving({ room, ratio, rest, box, isFolded, setHeld, setFolded, keep }: Hand) {
  return dragged((down) => {
    const loose: Place = { ...rest, mode: 'float' }
    const size = layoutOf(loose, room, ratio).box
    // Из крупного вида достали летающее окно: под рукой остаётся то же место шапки.
    const share = (down.clientX - box.x) / box.width
    const top = down.clientY - box.y
    const at = (dx: number, dy: number): Held => {
      if (isFolded && dy > -PULL_UP)
        return { place: rest, box: foldedBox(box.x + dx, room), aim: null, isFolded: true }
      const [x, y] = [down.clientX + dx, down.clientY + dy]
      const next = settle({ ...size, x: x - share * size.width, y: y - top }, room)
      const aim = aimAt(x, y, room)
      return { place: { ...loose, x: next.x, y: next.y }, box: next, aim, isFolded: false }
    }
    return {
      onMove: (dx, dy) => setHeld(at(dx, dy)),
      onEnd(dx, dy) {
        const { place, box: last, aim, isFolded: isBar } = at(dx, dy)
        setHeld(null)
        if (isBar) setFolded(last.x)
        else if (aim === 'fold') setFolded(foldUnder(last, room))
        else keep(aim ? { ...rest, mode: aim } : place)
      },
      onCancel: () => setHeld(null),
      onTap: () => isFolded && setFolded(null),
    }
  })
}

/** За край или угол. */
function pulling({ room, ratio, rest, setHeld, keep }: Hand, edge: Edge) {
  return dragged(() => {
    const at = (dx: number, dy: number) => stretch(rest, edge, dx, dy, room, ratio)
    return {
      onMove(dx, dy) {
        const place = at(dx, dy)
        setHeld({ place, box: layoutOf(place, room, ratio).box, aim: null, isFolded: false })
      },
      onEnd(dx, dy) {
        setHeld(null)
        keep(at(dx, dy))
      },
      onCancel: () => setHeld(null),
    }
  })
}

/** Полоска ложится под серединой окна. */
const foldUnder = ({ x, width }: Box, room: Room): number => x + (width - foldedBox(0, room).width) / 2

/** Куда окно встанет, если отпустить сейчас. */
function boxAimed({ aim, box }: Held, room: Room, ratio: number, rest: Place): Box {
  if (aim === 'fold') return foldedBox(foldUnder(box, room), room)
  return layoutOf({ ...rest, mode: aim! }, room, ratio).box
}

/** Окно не прыгает на новое место, а доезжает до него. Пока оно в руке, идёт за указателем без задержки. */
export function useGlide(element: RefObject<HTMLElement | null>, box: Box, isHeld: boolean): void {
  const last = useRef(box)
  const { x, y, width, height } = box
  useLayoutEffect(() => {
    const from = last.current
    last.current = { x, y, width, height }
    if (isHeld || prefersCalm()) return
    if (from.x === x && from.y === y && from.width === width && from.height === height) return
    const [sx, sy] = [from.width / width, from.height / height]
    element.current?.animate(
      [
        { transform: `translate(${from.x - x}px, ${from.y - y}px) scale(${sx}, ${sy})` },
        { transform: 'none' },
      ],
      { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' },
    )
  }, [element, x, y, width, height, isHeld])
}

/** Окно встало на кнопку замечаний: она отходит в сторону. */
export function useMakeWay({ x, y, width, height }: Box, room: Room): void {
  useEffect(() => {
    const { style } = document.documentElement
    const isLow = y + height > room.height - 92
    const right = isLow && x + width > room.width - 90 ? room.width - x : 0
    const left = isLow && x < 90 ? x + width : 0
    style.setProperty('--study-right', `${right}px`)
    style.setProperty('--study-left', `${left}px`)
    // Окно почти во весь экран: отойти некуда, замечание остаётся на F2.
    if ((right || left) && room.width - width < 110) style.setProperty('--study-opener', 'none')
    return () => {
      style.removeProperty('--study-opener')
      style.removeProperty('--study-right')
      style.removeProperty('--study-left')
    }
  }, [x, y, width, height, room])
}
