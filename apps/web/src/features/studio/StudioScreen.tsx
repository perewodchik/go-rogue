// Мастерская: живой стол, рядом вкладки с образцами. Всё на одном экране, без прокрутки.
import type { Diagram } from '@tropa/content'
import { otherColor, type Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { findTheme, Segmented } from '@tropa/ui'
import { useEffect, useState } from 'react'
import { currentDistrict, getSaved, pageTheme, useIsNight, useSettings } from '../../model/index.ts'
import {
  LookPicker,
  LookSwitches,
  PiecesPicker,
  SceneHost,
  TableController,
  TonePicker,
} from '../../table/index.ts'
import styles from './StudioScreen.module.css'

type Tab = 'scene' | 'pieces'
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
let lastTab: Tab = 'scene'

export function StudioScreen() {
  const { t } = useI18n()
  const [tab, setTab] = useState(lastTab)
  const isAlwaysDark = findTheme(pageTheme(useSettings().theme, currentDistrict(getSaved()).id)).dark
  const open = (tab: Tab) => {
    lastTab = tab
    setTab(tab)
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
            options={[
              { value: 'scene', label: t('Стол') },
              { value: 'pieces', label: t('Доска и камни') },
            ]}
            value={tab}
            onChange={open}
          />
          {tab === 'scene' ? <LookPicker compact kind="scene" label={t('Стол')} /> : <PiecesPicker />}
        </section>
        <section>
          <div className={styles['tone']}>
            <b>{t('Тема')}</b>
            <TonePicker />
            {isAlwaysDark && <small>{t('Этот стол тёмный при любой теме')}</small>}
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
