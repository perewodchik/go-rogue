import { useI18n } from '@tropa/i18n'
import { maxHandicap } from '@tropa/go'
import { type Option, Segmented, Stepper, StoneDot } from '@tropa/ui'
import type { ReactNode } from 'react'
import type { Side, Terms } from './choice.ts'
import styles from './Setup.module.css'
import { handicapText } from './words.ts'

interface RowProps<Value> {
  label: string
  options: Option<Value>[]
  value: Value
  onChange(value: NoInfer<Value>): void
}
/** Подпись слева, выбор справа. */
export function Row<Value extends string | number>(choice: RowProps<Value>) {
  return (
    <div className={styles['row']}>
      <span>{choice.label}</span>
      <Segmented {...choice} width="fill" />
    </div>
  )
}

interface CountProps {
  label: string
  text: string
  canLess: boolean
  canMore: boolean
  onStep(by: number): void
}
export const Count = (count: CountProps) => {
  const { t } = useI18n()
  return (
    <div className={styles['row']}>
      <span>{count.label}</span>
      <Stepper {...count} less={t('Меньше')} more={t('Больше')} />
    </div>
  )
}

const side = (color: 'B' | 'W', name: string) => (
  <span className={styles['side']}>
    <StoneDot color={color} />
    {name}
  </span>
)

interface TermsFormProps {
  terms: Terms
  sizes: number[]
  onChange(part: Partial<Terms>): void
  /** Строка сразу под выбором доски. */
  underBoard?: ReactNode
  children?: ReactNode
}
/** Условия, общие для соперника с тропы и друга. */
export function TermsForm({ terms, sizes, onChange, underBoard, children }: TermsFormProps) {
  const { t } = useI18n()
  const { size, color, counting, handicap } = terms
  const sides: Option<Side>[] = [
    { value: 'B', label: side('B', t('Чёрные')) },
    { value: 'W', label: side('W', t('Белые')) },
    { value: '?', label: t('Жребий'), disabled: handicap > 0 },
  ]
  return (
    <>
      <Row
        label={t('Доска')}
        options={sizes.map((value) => ({ value, label: `${value}×${value}` }))}
        value={size}
        onChange={(size) => onChange({ size })}
      />
      {underBoard}
      <Row label={t('Цвет')} options={sides} value={color} onChange={(color) => onChange({ color })} />
      <Row
        label={t('Правила')}
        options={[
          { value: 'territory', label: t('Японские') },
          { value: 'area', label: t('Китайские') },
        ]}
        value={counting}
        onChange={(counting) => onChange({ counting })}
      />
      {children}
      <Count
        label={t('Фора')}
        text={handicapText(handicap)}
        canLess={handicap > 0}
        canMore={handicap < maxHandicap(size)}
        onStep={(by) => onChange({ handicap: handicap + by })}
      />
    </>
  )
}
