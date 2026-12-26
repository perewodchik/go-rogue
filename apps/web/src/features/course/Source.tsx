// Откуда цены ходов и партии. На компьютере строка под занятиями, на телефоне подсказка по нажатию.
import { useI18n } from '@tropa/i18n'
import { useEffect, useRef, useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import styles from './Source.module.css'

export const Source = () => (
  <p className={styles['line']}>
    <Words />
  </p>
)

/** Подсказка лежит поверх занятий, поэтому высота страницы не меняется. */
export function SourceTip() {
  const { t } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const [isOpen, setOpen] = useState(false)
  return (
    <div ref={root} className={styles['tip']}>
      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
        {t('Откуда данные')}
      </button>
      {isOpen && <Bubble isInside={(at) => root.current!.contains(at)} onClose={() => setOpen(false)} />}
    </div>
  )
}

interface BubbleProps {
  isInside(at: Node): boolean
  onClose(): void
}

/** Закрывается повторным нажатием, нажатием мимо и по Escape. */
function Bubble({ isInside, onClose }: BubbleProps) {
  useEscape(onClose)
  useEffect(() => {
    const onPointer = ({ target }: PointerEvent) => {
      if (!isInside(target as Node)) onClose()
    }
    addEventListener('pointerdown', onPointer)
    return () => removeEventListener('pointerdown', onPointer)
  })
  return (
    <p role="status">
      <Words />
    </p>
  )
}

const Words = () =>
  useI18n().t(
    'Цены ходов посчитала программа KataGo. Партии и подсчёты по ним: Joe’s Go Database. Мысль о расстояниях между камнями: книга Shape Up!, Чарльз Мэттьюс и Ким Сон Джун.',
  )
