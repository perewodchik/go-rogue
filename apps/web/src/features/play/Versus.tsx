import { people, rivalLines } from '@tropa/content'
import { maxHandicap } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Bubble, Button, Chips, cx, type Option, Segmented } from '@tropa/ui'
import type { CSSProperties } from 'react'
import { artUrl, getSaved, kyuOf, rivalKyu, WEAKEST_KYU } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { setTerms, useChoice } from './choice.ts'
import { handicapHint } from './handicap-hint.ts'
import styles from './Versus.module.css'

/** Выбранный соперник и условия партии. */
export function Versus() {
  const i18n = useI18n()
  const { t } = i18n
  const choice = useChoice()
  const { rival, size, color, handicap } = choice
  const none: Option<number> = { value: 0, label: t('Нет') }
  const stones = Array.from({ length: maxHandicap(size) }, (_, i) => ({ value: i + 1, label: `${i + 1}` }))
  const sizes = [9, 13].map((value) => ({ value, label: `${value}×${value}` }))
  return (
    <aside className={styles['versus']} style={{ '--c': people[rival].color } as CSSProperties}>
      <div className={styles['picture']}>
        <Bubble className={styles['bubble']}>{t(rivalLines[rival]?.greet[0] ?? 'Прошу.')}</Bubble>
        <img src={artUrl(rival)} alt="" />
      </div>
      <div className={styles['terms']}>
        <About />
        <Row label={t('Доска')} options={sizes} value={size} onChange={(size) => setTerms({ size })} />
        <Row
          label={t('Ваш цвет')}
          options={[
            { value: 'B', label: t('Чёрные') },
            { value: 'W', label: t('Белые') },
          ]}
          value={color}
          onChange={(color) => setTerms({ color })}
        />
        <Row
          label={t('Фора')}
          className={cx(styles['handicap'], size > 9 && styles['large'])}
          options={[none, ...stones]}
          value={handicap}
          onChange={(handicap) => setTerms({ handicap })}
        />
        <p className={styles['hint']}>{handicapHint(choice, i18n)}</p>
        <Button
          variant="primary"
          wide
          onClick={() => open({ kind: 'free', terms: { rival, size, color, handicap } })}
        >
          {t('Сесть за доску')}
        </Button>
      </div>
    </aside>
  )
}

function About() {
  const { t } = useI18n()
  const { rival, size } = useChoice()
  const { name, role, style } = people[rival]
  const state = getSaved()
  // Нао всегда чуть сильнее игрока, остальных измерили на каждой доске.
  const kyu = rivalKyu(rival, size) ?? kyuOf(state) - 1
  const played = state.games.filter(({ foe, won }) => foe === rival && won !== null && won !== undefined)
  const wins = played.filter(({ won }) => won).length
  return (
    <div className={styles['about']}>
      <h1>{t(name)}</h1>
      <p>{t(role)}</p>
      <p className={styles['style']}>{t(style)}</p>
      <Chips
        className={styles['chips']}
        items={[
          kyu > WEAKEST_KYU ? t('Слабее 30 кю') : t('Около {k} кю', { k: kyu }),
          played.length ? t('Ваших побед: {w} из {all}', { w: wins, all: played.length }) : '',
        ]}
      />
    </div>
  )
}

interface RowProps<Value> {
  label: string
  options: Option<Value>[]
  value: Value
  className?: string
  onChange(value: NoInfer<Value>): void
}
function Row<Value extends string | number>({ className, ...choice }: RowProps<Value>) {
  return (
    <div className={cx(styles['row'], className)}>
      <span>{choice.label}</span>
      <Segmented {...choice} />
    </div>
  )
}
