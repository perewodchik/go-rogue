import type { District } from '@tropa/content'
import { applyTheme, findTheme } from '@tropa/ui'
import { type HTMLAttributes, useLayoutEffect, useRef } from 'react'
import { landTheme, useIsNight } from '../../../model/index.ts'

interface ThemedProps extends HTMLAttributes<HTMLElement> {
  district: District
}
/** Кусок страницы в цветах своего района, какой бы район ни красил всё остальное. */
export function Themed({ district, ...rest }: ThemedProps) {
  const place = useRef<HTMLElement>(null)
  const isNight = useIsNight()
  useLayoutEffect(
    () => applyTheme(landTheme(findTheme(district.id, isNight)), place.current!),
    [district, isNight],
  )
  return <section ref={place} {...rest} />
}
