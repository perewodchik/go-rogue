import type { Reckoning } from '@tropa/content'
import { type Counting, sumUp } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import { useEffect, useMemo, useState } from 'react'
import styles from './Tally.module.css'
import { countedLand } from './counted-land.ts'
import type { TableController } from './TableController.ts'
import { SumTable } from './Tally.tsx'

export interface CountPanelProps {
  table: TableController
  known: Reckoning
  /** Пока спрашивают, кто выиграл, итога не говорим. */
  isAsking?: boolean
  /** Какой счёт показать сначала. */
  first?: Counting
}

/** Счёт двумя способами: на доске закрашены куски с числами, здесь из них складывается итог. */
export function CountPanel({ table, known, isAsking, first = 'territory' }: CountPanelProps) {
  const { t } = useI18n()
  const [counting, setCounting] = useState<Counting>(first)
  const { board } = table
  const sums = useMemo(() => sumUp(board, counting, known), [board, counting, known])
  useEffect(() => {
    table.marks([])
    table.territory(countedLand(board, counting))
  }, [table, board, counting])
  return (
    <div className={styles['count']}>
      <Segmented
        label={t('Как считать')}
        width="equal"
        value={counting}
        onChange={setCounting}
        options={[
          { value: 'territory', label: <Way name={t('Территория')} rules={t('Японские правила')} /> },
          { value: 'area', label: <Way name={t('Площадь')} rules={t('Китайские правила')} /> },
        ]}
      />
      <SumTable
        head={[
          t('Пункты'),
          counting === 'area' ? t('Камни') : t('Пленники'),
          known.komi !== undefined && t('Коми'),
          t('Всего'),
        ]}
        rows={(['B', 'W'] as const).map((color) => {
          const { land, more, komi, all } = sums[color]
          return {
            color,
            name: color === 'B' ? t('Чёрные') : t('Белые'),
            cells: [land, more, known.komi !== undefined && komi, isAsking ? null : all],
          }
        })}
      />
    </div>
  )
}

/** Способ счёта и страна, чьи это правила. */
const Way = ({ name, rules }: { name: string; rules: string }) => (
  <span className={styles['way']}>
    {name} <small>{rules}</small>
  </span>
)
