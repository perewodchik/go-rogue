import type { District } from '@tropa/content'
import { applyTheme, findTheme } from '@tropa/ui'
import { type HTMLAttributes, useLayoutEffect, useRef } from 'react'

interface ThemedProps extends HTMLAttributes<HTMLElement> {
  district: District
}
/** Кусок страницы в цветах своего района, какой бы район ни красил всё остальное. */
export function Themed({ district, ...rest }: ThemedProps) {
  const place = useRef<HTMLElement>(null)
  useLayoutEffect(() => applyTheme(findTheme(district.id), place.current!), [district])
  return <section ref={place} {...rest} />
}
