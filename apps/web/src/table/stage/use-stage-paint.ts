import { findScene } from '@tropa/board'
import type { District } from '@tropa/content'
import { useLayoutEffect } from 'react'
import { useSettings } from '../../model/index.ts'
import { paintAs, usePlace } from '../../nav/index.ts'
import { useIsNight } from '../night.ts'
import { dimmed, paperOf } from './look.ts'

/** Цвета района, а строка с часами цвета того, что под ней. */
export function useStagePaint({ id, scene: home }: Pick<District, 'id' | 'scene'>, isWide: boolean): void {
  const { scene, light } = useSettings()
  const isNight = useIsNight()
  const table = findScene(scene === 'auto' ? home : scene).top?.[light ? 0 : 1] ?? 'ground2'
  const paper = paperOf(id, isNight)
  // На высоком окне верхний лист доходит до самого края, и строка с часами его продолжает.
  const top = !isWide ? paper : isNight ? dimmed(table) : table
  useLayoutEffect(() => paintAs(id, top), [id, top])
  // За краем страницы, например вокруг клавиатуры, айфон показывает её подложку.
  useLayoutEffect(() => {
    const layers = [document.documentElement, document.body]
    for (const { style } of layers) style.background = paper
    return () => {
      for (const { style } of layers) style.background = ''
    }
  }, [paper])
  // Встали из-за стола: строка с часами снова цвета страницы.
  useLayoutEffect(() => () => usePlace.setState({ top: null }), [])
}
