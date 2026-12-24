// Размеры страницы учебника: что помещается рядом с доской и как докрутить до открытого шага.
import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react'
import { prefersCalm } from '../../../platform/index.ts'

const ONE_COLUMN = 980
const GAP = 8
/** На широком экране сначала раскрывается строка, потом меряем. */
const OPENING = 240

export interface LessonRefs {
  sheet: RefObject<HTMLDivElement | null>
  side: RefObject<HTMLDivElement | null>
  end: RefObject<HTMLDivElement | null>
  foot: RefObject<HTMLDivElement | null>
  /** Открытый шаг. */
  row: RefObject<HTMLLIElement | null>
}

/** Если весь текст помещается рядом с доской, показываем его сразу, без складывания. */
export function useFlat({ sheet, side, end }: LessonRefs): void {
  useLayoutEffect(() => {
    let isHere = true
    const fit = () => {
      const page = sheet.current
      if (!page || !isHere) return
      page.dataset['calm'] = ''
      page.dataset['flat'] = ''
      const texts = [...page.children]
        .filter((child) => child !== side.current)
        .flatMap((child) => (child === end.current ? [...child.children] : [child])) as HTMLElement[]
      const height = texts.reduce((sum, child) => sum + child.offsetHeight, 0)
      const isFlat = !!side.current && innerWidth > ONE_COLUMN && height <= side.current.offsetHeight
      if (!isFlat) delete page.dataset['flat']
      void page.offsetHeight
      delete page.dataset['calm']
    }
    fit()
    void document.fonts.ready.then(fit)
    addEventListener('resize', fit)
    return () => {
      isHere = false
      removeEventListener('resize', fit)
    }
  }, [sheet, side, end])
}

/** Открытый шаг виден целиком: на узком экране над ним прилипает доска, под ним всегда кнопка «Дальше». */
export function useShownStep(current: number, refs: LessonRefs): void {
  const shown = useRef(current)
  useEffect(() => {
    if (shown.current === current) return
    shown.current = current
    if (innerWidth <= ONE_COLUMN || prefersCalm()) return showStep(refs)
    const timer = setTimeout(() => showStep(refs), OPENING)
    return () => clearTimeout(timer)
  }, [current, refs])
}
function showStep({ side, end, foot, row }: LessonRefs): void {
  const step = row.current!.getBoundingClientRect()
  const page = row.current!.closest('main')!
  const isStuck =
    innerWidth <= ONE_COLUMN && side.current && getComputedStyle(side.current).position === 'sticky'
  const lid =
    (parseFloat(getComputedStyle(page).paddingTop) || 0) + (isStuck ? side.current!.offsetHeight : 0)
  const below = Math.max(end.current!.offsetHeight, foot.current!.offsetHeight) + GAP
  const above = step.top - lid - 6
  const under = step.bottom - page.getBoundingClientRect().bottom + below
  const by = above < 0 ? above : Math.min(above, Math.max(0, under))
  if (by) page.scrollBy({ top: by, behavior: prefersCalm() ? 'auto' : 'smooth' })
}
