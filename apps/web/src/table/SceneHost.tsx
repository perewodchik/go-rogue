import { findScene, type Scene } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { artUrl, getSettings, knock, useSettings } from '../model/index.ts'
import { prefersCalm } from '../platform/index.ts'
import { pointText } from './point-text.ts'
import type { TableController } from './TableController.ts'
import styles from './TableScreen.module.css'

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Держит выбранную сцену на столе и меняет её посреди партии. */
function useScene(table: TableController, home: string) {
  const place = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const { scene: chosen, board, stones, coords, light } = useSettings()
  const id = chosen === 'auto' ? home : chosen
  useEffect(() => {
    const { board, stones, coords, light } = getSettings()
    const look = { board, stones, coords, light }
    const mounted = findScene(id).mount(place.current!, {
      ...look,
      image: artUrl,
      calm: prefersCalm,
      onKnock: knock,
    })
    scene.current = mounted
    const detach = table.attach(mounted)
    // Сменилась тема: метки её цвета.
    const repaint = new MutationObserver(() => mounted.redraw())
    repaint.observe(document.documentElement, { attributeFilter: ['style'] })
    return () => {
      repaint.disconnect()
      detach()
      mounted.destroy()
    }
  }, [table, id])
  useEffect(() => scene.current?.setLook({ board, stones, coords, light }), [board, stones, coords, light])
  return { place, pick: (x: number, y: number) => scene.current?.pick(x, y) ?? null }
}

export interface SceneHostProps {
  table: TableController
  /** Сцена района, если человек не выбрал свою. */
  home: string
  /** Сразу взять фокус: стол открылся поверх страницы. */
  takesFocus?: boolean
}
export function SceneHost({ table, home, takesFocus }: SceneHostProps) {
  const { t } = useI18n()
  const { place, pick } = useScene(table, home)
  const [said, setSaid] = useState('')
  useEffect(() => {
    const host = place.current!
    const takeFocus = () => {
      const { activeElement } = document
      if (!activeElement || activeElement === document.body) host.focus({ preventScroll: true })
    }
    if (takesFocus) host.focus({ preventScroll: true })
    table.onAsk = takeFocus
    table.onAim = (can) => host.toggleAttribute('data-can', can)
  }, [table, place, takesFocus])
  const onKeyDown = (event: KeyboardEvent) => {
    // Метка нужна тем, кто ходит клавишей Tab или ставит камень прицелом: у остальных стрелки листают ходы.
    const isAiming = document.body.dataset['keys'] !== undefined || table.isPinned
    const step = isAiming ? ARROWS[event.key] : undefined
    if (step) {
      event.preventDefault()
      const point = table.moveCursor(...step)
      setSaid(pointText(point, table.board.size, table.at(point)))
    } else if (event.key === 'Enter' && table.chooseCursor()) event.preventDefault()
  }
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') table.hover(pick(event.clientX, event.clientY))
  }
  return (
    <>
      <div
        ref={place}
        className={styles['desk']}
        tabIndex={0}
        role="application"
        aria-label={t('Доска. Стрелки двигают метку, Enter ставит камень')}
        onKeyDown={onKeyDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => table.hover(null)}
        onClick={(event) => table.choose(pick(event.clientX, event.clientY))}
      />
      <span className={styles['spoken']} aria-live="assertive">
        {said}
      </span>
    </>
  )
}
