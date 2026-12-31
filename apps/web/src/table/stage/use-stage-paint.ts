import type { District } from '@tropa/content'
import { findTheme } from '@tropa/ui'
import { useLayoutEffect } from 'react'
import { pageTheme, useIsNight, useSettings } from '../../model/index.ts'
import { paintAs, usePlace } from '../../nav/index.ts'
import { useTableEdge } from '../night.ts'
import type { Layout } from './use-room.ts'

/** Цвета района, а строка с часами цвета того, что под ней. */
export function useStagePaint({ id, scene }: Pick<District, 'id' | 'scene'>, { form }: Layout): void {
  const isNight = useIsNight()
  const { theme } = useSettings()
  const table = useTableEdge(id, scene)
  // Лист доходит до самого верха только на телефоне. На планшете и компьютере вокруг листов виден стол.
  const top = form === 'phone' ? findTheme(pageTheme(theme, id), isNight).colors.paper : table
  useLayoutEffect(() => paintAs(id, top), [id, top])
  // За краем страницы, например вокруг клавиатуры, айфон показывает её подложку.
  useLayoutEffect(() => {
    const layers = [document.documentElement, document.body]
    for (const { style } of layers) style.background = top
    return () => {
      for (const { style } of layers) style.background = ''
    }
  }, [top])
  // Встали из-за стола: строка с часами снова цвета страницы.
  useLayoutEffect(() => () => usePlace.setState({ top: null }), [])
}
