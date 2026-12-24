// Мастерская: живой стол остаётся на месте, рядом листается всё, что можно заменить.
import type { Diagram } from '@tropa/content'
import { otherColor, type Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { type ReactNode, useEffect, useState } from 'react'
import { currentDistrict, getSaved } from '../../model/index.ts'
import { LookPicker, LookSwitches, SceneHost, TableController } from '../../table/index.ts'
import styles from './StudioScreen.module.css'

const SAMPLE: Diagram = {
  text: '',
  size: 9,
  black: ['cc', 'gc', 'dd', 'ed', 'cf', 'ff', 'gg', 'de', 'hf'],
  white: ['fc', 'fd', 'ee', 'fe', 'cg', 'dg', 'eg', 'gd', 'cd'],
  moves: [],
  labels: {},
  marks: [],
}

export function StudioScreen() {
  const { t } = useI18n()
  return (
    <div className={styles['studio']}>
      <Showcase />
      <div className={styles['racks']}>
        <Rack title={t('Сцена')} note={t('Всё окно с доской. Меняется и посреди партии.')}>
          <LookPicker kind="scene" label={t('Сцена')} />
          <p className={styles['slot']}>
            <b>{t('Место для вашей сцены')}</b>
            <span>
              {t('Например, трёхмерный пруд с рыбками. Один файл в папке scenes, образец лежит рядом.')}
            </span>
          </p>
        </Rack>
        <Rack title={t('Доска')}>
          <LookPicker kind="board" label={t('Доска')} />
        </Rack>
        <Rack title={t('Камни')}>
          <LookPicker kind="stones" label={t('Камни')} />
        </Rack>
        <Rack title={t('Цвета приложения')} note={t('На тропе цвет всегда задаёт район.')}>
          <LookPicker kind="theme" label={t('Цвета приложения')} />
        </Rack>
        <Rack title={t('Удобство')}>
          <LookSwitches only={['coords', 'light', 'sound']} />
        </Rack>
      </div>
    </div>
  )
}

function Rack({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {note && <p className={styles['note']}>{note}</p>}
      {children}
    </section>
  )
}

/** Камни ставят по очереди: проверить, как всё выглядит и звучит. */
async function tryStones(table: TableController): Promise<void> {
  for (let color: Color = 'B'; ;) {
    const point = await table.askMove(color)
    if (!table.at(point) && (await table.put(point, color)) >= 0) color = otherColor(color)
  }
}

function Showcase() {
  const [home] = useState(() => currentDistrict(getSaved()).scene)
  const [table, setTable] = useState<TableController | null>(null)
  useEffect(() => {
    const closed = new AbortController()
    const table = new TableController(closed.signal)
    table.lay(SAMPLE)
    setTable(table)
    return () => closed.abort()
  }, [])
  // Стол сначала показывают, потом спрашивают: сцена должна знать, куда передать фокус.
  useEffect(() => {
    if (table) tryStones(table).catch(() => {})
  }, [table])
  return <div className={styles['show']}>{table && <SceneHost table={table} home={home} />}</div>
}
