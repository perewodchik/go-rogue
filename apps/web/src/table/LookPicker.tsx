import { boardLooks, boardSample, scenes, stoneLooks, stonesSample } from '@tropa/board'
import { useI18n } from '@tropa/i18n'
import { cx, neutral, themes } from '@tropa/ui'
import type { CSSProperties, ReactNode } from 'react'
import { artUrl, setSetting, themeNow, useSettings } from '../model/index.ts'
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

const picture = (style: CSSProperties, look?: string) => (
  <i className={cx(styles['sample'], look && styles[look])} style={style} />
)
const stripes = (color: 'cloth' | 'ground') => (
  <i className={cx(styles['sample'], styles['many'])}>
    {themes.map(({ id }) => (
      <b key={id} style={{ background: themeNow(id).colors[color] }} />
    ))}
  </i>
)

const LOOKS: Record<LookKind, () => Look[]> = {
  scene: () => [
    { id: 'auto', name: 'По району', note: 'Меняется вместе с тропой', sample: stripes('cloth') },
    ...scenes.map(({ image, sample, ...scene }) => ({
      ...scene,
      sample: picture(
        sample ? { background: sample } : { backgroundImage: `url("${artUrl(image!)}")` },
        'scene',
      ),
    })),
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
  theme: () => [
    { id: 'auto', name: 'По району', note: 'Утро, полдень, ночь…', sample: stripes('ground') },
    ...[neutral, ...themes]
      .map(({ id }) => themeNow(id))
      .map(({ id, name, when, colors }) => ({
        id,
        name,
        note: when,
        sample: (
          <i
            className={cx(styles['sample'], styles['day'])}
            style={{ background: `linear-gradient(${colors.sky} 0 40%,${colors.ground} 40%)` }}
          >
            <b style={{ background: colors.cloth }} />
            <b style={{ background: colors.accent }} />
          </i>
        ),
      })),
  ],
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
  const looks = LOOKS[kind]()
  const { name, sample } = looks.find(({ id }) => id === chosen) ?? looks[0]!
  return (
    <span className={styles['chosen']}>
      <span>{t(name)}</span>
      {sample}
    </span>
  )
}
