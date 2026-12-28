import { type RefObject, useLayoutEffect, useState, useSyncExternalStore } from 'react'

const WIDE = '(min-aspect-ratio: 23/20)'
/** Сколько высоты остаётся на телефоне без доски: со строками под игроками и со строками попросторнее. */
const LINES = 330
const AIRY = 400
const LOW = 560
const PHONE = 600
/** Квадратному окну карточки не по росту: доска стала бы мелкой. */
const UPRIGHT = '(max-aspect-ratio: 9/10)'

export type Space = 'tight' | 'lines' | 'airy'
/** phone: листы от края до края. tablet: карточки шириной с доску. wide: лист сбоку. */
export type Form = 'phone' | 'tablet' | 'wide'
export interface Layout {
  form: Form
  isWide: boolean
  /** tight: под именами игроков строк нет, важное пишем вместо имени. */
  space: Space
}
const readForm = (): Form => {
  if (matchMedia(WIDE).matches) return 'wide'
  return innerWidth > PHONE && matchMedia(UPRIGHT).matches ? 'tablet' : 'phone'
}
const readSpace = (form: Form): Space => {
  if (form === 'wide') return innerHeight > LOW ? 'airy' : 'tight'
  // Доска на планшете уступает карточкам: места на строки хватает всегда.
  if (form === 'tablet') return 'airy'
  const spare = innerHeight - innerWidth * 1.067
  return spare >= AIRY ? 'airy' : spare >= LINES ? 'lines' : 'tight'
}
const readKey = (): `${Form} ${Space}` => {
  const form = readForm()
  return `${form} ${readSpace(form)}`
}
const follow = (listen: () => void) => {
  addEventListener('resize', listen)
  return () => removeEventListener('resize', listen)
}
/** Как лежит окно и сколько в нём места. Порог ширины тот же, что в Stage.module.css. */
export function useLayout(): Layout {
  const [form, space] = useSyncExternalStore(follow, readKey).split(' ') as [Form, Space]
  return { form, isWide: form === 'wide', space }
}

/** Что помещается в середине листа на широком окне. */
export type Room = 'line' | 'some' | 'full'
const SOME = 84
const FULL = 300
export function useRoom(part: RefObject<HTMLElement | null>, isShown: boolean): Room {
  const [room, setRoom] = useState<Room>('line')
  useLayoutEffect(() => {
    if (!isShown) return setRoom('line')
    const measure = () => {
      const { clientHeight } = part.current!
      setRoom(clientHeight >= FULL ? 'full' : clientHeight >= SOME ? 'some' : 'line')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(part.current!)
    return () => observer.disconnect()
  }, [part, isShown])
  return room
}
