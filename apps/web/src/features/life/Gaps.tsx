// Пустые номера сотни: почему задачи нет. Мышью достаточно навести, на телефоне нажать.
import { useI18n } from '@tropa/i18n'
import { cx } from '@tropa/ui'
import { type CSSProperties, useEffect, useState } from 'react'
import { useEscape } from '../../nav/index.ts'
import styles from './Hundred.module.css'
import { gapText } from './words.ts'

/** Клеток в строке таблицы. */
const COLUMNS = 10

/** Какой пустой номер объясняем. Закрывают нажатие мимо и Escape. */
export function useGap() {
  const [shown, setShown] = useState<number | null>(null)
  const close = () => setShown(null)
  useEscape(shown === null ? null : close)
  useEffect(() => {
    if (shown === null) return
    addEventListener('pointerdown', close)
    return () => removeEventListener('pointerdown', close)
  }, [shown])
  return { shown, setShown }
}

export function GapCell({ n, onShow }: { n: number; onShow(n: number | null): void }) {
  const { t } = useI18n()
  return (
    // С клавиатуры их проходят мимо: в сотне бывает полсотни пустых номеров.
    <button
      type="button"
      tabIndex={-1}
      className={styles['empty']}
      aria-label={`${t('Задача {n}', { n })}. ${gapText(n)}`}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && onShow(n)}
      onPointerLeave={({ pointerType }) => pointerType === 'mouse' && onShow(null)}
      onClick={() => onShow(n)}
    >
      {n}
    </button>
  )
}

/** Лежит поверх таблицы, у верхних строк встаёт снизу. at: место номера в таблице, с нуля. */
export function GapTip({ n, at, count }: { n: number; at: number; count: number }) {
  const [row, rows] = [Math.floor(at / COLUMNS), Math.ceil(count / COLUMNS)]
  const place = {
    '--x': `${((at % COLUMNS) + 0.5) * COLUMNS}%`,
    '--above': `${(row / rows) * 100}%`,
    '--below': `${((row + 1) / rows) * 100}%`,
  }
  return (
    <div className={cx(styles['tip'], row < 2 && styles['under'])} style={place as CSSProperties}>
      <p role="status">{gapText(n)}</p>
    </div>
  )
}
