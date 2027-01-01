import { boardLooks, boardSample, findScene, scenes, stoneLooks, stonesSample } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, Icon, neutral, type Theme, themes } from '@tropa/ui'
import type { CSSProperties, ReactNode } from 'react'
import { artUrl, currentDistrict, getSaved, setSetting, themeNow, useSettings } from '../model/index.ts'
import styles from './LookPicker.module.css'

/** Что выбирают: сцену, доску, камни или цвета. */
export type LookKind = 'scene' | 'board' | 'stones' | 'theme'
interface Look {
  id: string
  name: string
  note: string
  sketch?: boolean
  sample: ReactNode
}

const picture = (style: CSSProperties) => <i className={styles['sample']} style={style} />
/** Образец цветов: страница, на ней полотно меню и главная кнопка. */
const paint = ({ colors }: Theme, badge?: ReactNode) => (
  <i className={cx(styles['sample'], styles['day'])} style={{ background: colors.ground }}>
    <b style={{ background: colors.cloth }} />
    <b style={{ background: colors.accent }} />
    {badge}
  </i>
)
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

const LOOKS: Record<LookKind, (chosen: string) => Look[]> = {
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
  // Тёмных районов здесь нет: темно или светло, решает «Тема». Кто выбрал их раньше, видит свой выбор.
  theme: (chosen) => [
    {
      ...{ id: 'auto', name: 'По району', note: 'Меняется вместе с тропой' },
      sample: paint(themeNow(currentDistrict(getSaved()).id), along),
    },
    ...[neutral, ...themes]
      .filter(({ id, dark }) => !dark || id === chosen)
      .map(({ id, name, when }) => ({ id, name, note: when, sample: paint(themeNow(id)) })),
  ],
}

/** Образцы на выбор: в мастерской и в «Виде» за столом. */
export function LookPicker({ kind, label, compact }: { kind: LookKind; label: string; compact?: boolean }) {
  const { t } = useI18n()
  const chosen = useSettings()[kind]
  return (
    <div className={cx(styles['picks'], compact && styles['compact'])} role="radiogroup" aria-label={label}>
      {LOOKS[kind](chosen).map(({ id, name, note, sketch, sample }) => (
        <button
          key={id}
          type="button"
          role="radio"
          title={compact ? t(note) : undefined}
          aria-checked={chosen === id}
          onClick={() => setSetting(kind, id)}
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
  const looks = LOOKS[kind](chosen)
  const { name, sample } = looks.find(({ id }) => id === chosen) ?? looks[0]!
  return (
    <span className={styles['chosen']}>
      <span>{t(name)}</span>
      {sample}
    </span>
  )
}
