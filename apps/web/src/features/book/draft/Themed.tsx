import type { District } from '@tropa/content'
import { applyTheme, findTheme } from '@tropa/ui'
import { type CSSProperties, type HTMLAttributes, useLayoutEffect, useRef } from 'react'
import { useIsNight } from '../../../model/index.ts'

/** Белая бумага записки даже в ночных районах (салон, верхний зал). */
export const LIGHT_PAPER = {
  '--paper': '#FFFFFF',
  '--paper2': '#F3F1EC',
  '--line': '#E2DDD3',
  '--ink': '#1F2438',
  '--soft': '#5B6275',
} as CSSProperties

interface ThemedProps extends HTMLAttributes<HTMLElement> {
  district: District
}
/** Кусок страницы в цветах своего района, какой бы район ни красил всё остальное. */
export function Themed({ district, ...rest }: ThemedProps) {
  const place = useRef<HTMLElement>(null)
  const isNight = useIsNight()
  useLayoutEffect(() => applyTheme(findTheme(district.id, isNight), place.current!), [district, isNight])
  return <section ref={place} {...rest} />
}
