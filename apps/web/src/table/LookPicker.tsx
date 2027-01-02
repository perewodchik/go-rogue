import { boardLooks, boardSample, findScene, scenes, stoneLooks, stonesSample } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, Icon } from '@tropa/ui'
import type { CSSProperties, ReactNode } from 'react'
import { artUrl, currentDistrict, getSaved, setPlace, setSetting, useSettings } from '../model/index.ts'
import styles from './LookPicker.module.css'

/** Что выбирают: стол вместе с цветами приложения, доску или камни. */
export type LookKind = 'scene' | 'board' | 'stones'
interface Look {
  id: string
  name: string
  note: string
  sketch?: boolean
  sample: ReactNode
}

const picture = (style: CSSProperties) => <i className={styles['sample']} style={style} />
const tableOf = (id: string, badge?: ReactNode) => {
  const { image, sample } = findScene(id)
  return (
    <i
      className={cx(styles['sample'], styles['scene'])}
      style={sample ? { background: sample } : { backgroundImage: `url("${artUrl(image!)}")` }}
    >
      {badge}
    </i>
  )
}
/** «По району»: показываем то, что сейчас, а значок тропы говорит, что оно сменится вместе с ней. */
const along = <Icon name="trail" />

const LOOKS: Record<LookKind, () => Look[]> = {
  scene: () => [
    {
      ...{ id: 'auto', name: 'По району', note: 'Меняется вместе с тропой' },
      sample: tableOf(currentDistrict(getSaved()).scene, along),
    },
    ...scenes.map(({ sample: _, ...scene }) => ({ ...scene, sample: tableOf(scene.id) })),
  ],
  board: () =>
    boardLooks.map((look) => ({
      ...look,
      sample: picture({ backgroundImage: `url(${boardSample(look)})` }),
    })),
  stones: () =>
    stoneLooks.map((look) => ({
      ...look,
      sample: picture({ backgroundImage: `url(${stonesSample(look)})` }),
    })),
}

/** Образцы на выбор: в мастерской и в «Виде» за столом. */
export function LookPicker({ kind, label, compact }: { kind: LookKind; label: string; compact?: boolean }) {
  const { t } = useI18n()
  const chosen = useSettings()[kind]
  return (
    <div className={cx(styles['picks'], compact && styles['compact'])} role="radiogroup" aria-label={label}>
      {LOOKS[kind]().map(({ id, name, note, sketch, sample }) => (
        <button
          key={id}
          type="button"
          role="radio"
          title={compact ? t(note) : undefined}
          aria-checked={chosen === id}
          onClick={() => (kind === 'scene' ? setPlace(id) : setSetting(kind, id))}
        >
          {sample}
          <span>
            {t(name)}
            {sketch && <em> {t('эскиз')}</em>}
            <small>{t(note)}</small>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Что выбрано сейчас: образец и название. */
export function ChosenLook({ kind }: { kind: LookKind }) {
  const { t } = useI18n()
  const chosen = useSettings()[kind]
  const looks = LOOKS[kind]()
  const { name, sample } = looks.find(({ id }) => id === chosen) ?? looks[0]!
  return (
    <span className={styles['chosen']}>
      <span>{t(name)}</span>
      {sample}
    </span>
  )
}

/** Доска и камни вместе: камни ставят на доску. */
export function PiecesPicker() {
  const { t } = useI18n()
  const parts = [
    ['board', t('Доска')],
    ['stones', t('Камни')],
  ] as const
  return (
    <div className={styles['pieces']}>
      {parts.map(([kind, label]) => (
        <div key={kind}>
          <h3>{label}</h3>
          <LookPicker compact kind={kind} label={label} />
        </div>
      ))}
    </div>
  )
}
