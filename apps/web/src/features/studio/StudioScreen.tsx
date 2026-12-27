// Мастерская: живой стол остаётся на месте, рядом листается всё, что можно заменить.
import type { Diagram } from '@tropa/content'
import { otherColor, type Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import { type ReactNode, useEffect, useId, useState } from 'react'
import { currentDistrict, getSaved } from '../../model/index.ts'
import { useDebug } from '../../platform/index.ts'
import {
  ChosenLook,
  type LookKind,
  LookPicker,
  LookSwitches,
  nightStyle,
  SceneHost,
  TableController,
  TonePicker,
  useIsNight,
} from '../../table/index.ts'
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
  // Тёмным пока умеет быть только новый стол из «Разработки», остальным выбор ничего бы не менял.
  const hasTone = useDebug()
  return (
    <div className={styles['studio']}>
      <Showcase hasTone={hasTone} />
      <div className={styles['racks']}>
        <Rack kind="scene" title={t('Сцена')} note={t('Всё окно с доской. Меняется и посреди партии.')}>
          <p className={styles['slot']}>
            <b>{t('Место для вашей сцены')}</b>
            <span>
              {t('Например, трёхмерный пруд с рыбками. Один файл в папке scenes, образец лежит рядом.')}
            </span>
          </p>
        </Rack>
        {hasTone && (
          <section className={styles['tone']}>
            <h2>{t('Тема')}</h2>
            <TonePicker />
          </section>
        )}
        <Rack kind="board" title={t('Доска')} />
        <Rack kind="stones" title={t('Камни')} />
        <Rack kind="theme" title={t('Цвета приложения')} note={t('На тропе цвет всегда задаёт район.')} />
        <section className={styles['comfort']}>
          <h2>{t('Удобство')}</h2>
          <LookSwitches only={['coords', 'light', 'land', 'sound']} />
        </section>
      </div>
    </div>
  )
}

/** Какие разделы раскрыты. Помним, пока приложение открыто: вернулись, и всё как было. */
const unfolded = new Set<LookKind>()

interface RackProps {
  kind: LookKind
  title: string
  note?: string
  children?: ReactNode
}
/** Раздел сворачивается. В свёрнутом видно, что выбрано. */
function Rack({ kind, title, note, children }: RackProps) {
  const [isOpen, setIsOpen] = useState(() => unfolded.has(kind))
  const body = useId()
  const toggle = () => {
    if (isOpen) unfolded.delete(kind)
    else unfolded.add(kind)
    setIsOpen(!isOpen)
  }
  return (
    <section className={cx(styles['rack'], isOpen && styles['open'])}>
      <h2>
        <button type="button" aria-expanded={isOpen} aria-controls={body} onClick={toggle}>
          <span>{title}</span>
          <ChosenLook kind={kind} />
          <Icon name="next" />
        </button>
      </h2>
      <div id={body} className={styles['fold']} inert={!isOpen}>
        <div>
          {note && <p className={styles['note']}>{note}</p>}
          <LookPicker kind={kind} label={title} />
          {children}
        </div>
      </div>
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

function Showcase({ hasTone }: { hasTone: boolean }) {
  const isNight = useIsNight() && hasTone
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
    <div className={styles['show']} {...(isNight && { 'data-tone': 'dark', style: nightStyle })}>
      {table && <SceneHost table={table} home={home} />}
    </div>
  )
}
