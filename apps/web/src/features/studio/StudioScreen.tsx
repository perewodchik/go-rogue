// Мастерская: живой стол, рядом вкладки с образцами. Всё на одном экране, без прокрутки.
import type { Diagram } from '@tropa/content'
import { otherColor, type Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Segmented } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { currentDistrict, getSaved, useIsNight } from '../../model/index.ts'
import {
  type LookKind,
  LookPicker,
  LookSwitches,
  SceneHost,
  TableController,
  TonePicker,
} from '../../table/index.ts'
import styles from './StudioScreen.module.css'

const KINDS: readonly LookKind[] = ['scene', 'board', 'stones', 'theme']
const SAMPLE: Diagram = {
  text: '',
  size: 9,
  black: ['cc', 'gc', 'dd', 'ed', 'cf', 'ff', 'gg', 'de', 'hf'],
  white: ['fc', 'fd', 'ee', 'fe', 'cg', 'dg', 'eg', 'gd', 'cd'],
  moves: [],
  labels: {},
  marks: [],
}

/** Открытая вкладка. Помним, пока приложение открыто. */
let lastKind: LookKind = 'scene'

export function StudioScreen() {
  const { t } = useI18n()
  const [kind, setKind] = useState(lastKind)
  const labels: Record<LookKind, string> = {
    scene: t('Стол'),
    board: t('Доска'),
    stones: t('Камни'),
    theme: t('Цвета'),
  }
  const open = (kind: LookKind) => {
    lastKind = kind
    setKind(kind)
  }
  return (
    <div className={styles['studio']}>
      <h2 className={styles['hidden']}>{t('Мастерская')}</h2>
      <Showcase />
      <div className={styles['racks']}>
        <section>
          <Segmented
            tabs
            width="fill"
            label={t('Что заменить')}
            options={KINDS.map((value) => ({ value, label: labels[value] }))}
            value={kind}
            onChange={open}
          />
          <LookPicker compact kind={kind} label={labels[kind]} />
        </section>
        <section>
          <div className={styles['tone']}>
            <b>{t('Тема')}</b>
            <TonePicker />
          </div>
          <LookSwitches only={['coords', 'light', 'land', 'sound']} />
        </section>
      </div>
    </div>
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
  const isNight = useIsNight()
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
  return (
    <div className={styles['show']} data-tone={isNight ? 'dark' : undefined}>
      {table && <SceneHost table={table} home={home} />}
    </div>
  )
}
