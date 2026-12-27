// Строки условий: подпись слева, выбор справа.
import { type Color, maxHandicap } from '@tropa/go'
import { type Option, Segmented, Stepper, StoneDot, Switch } from '@tropa/ui'
import type { ReactNode } from 'react'
import { clockFor } from '../core/time.ts'
import type { OgsTime, Pace } from '../core/types.ts'
import { AUTO, PACES, SIZES, type Terms } from './choice.ts'
import styles from './Setup.module.css'
import { handicapText, paceText, timeText } from './words.ts'

export const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles['row']}>
    <span>{label}</span>
    {children}
  </div>
)
interface CountProps {
  label: string
  text: string
  canLess: boolean
  canMore: boolean
  onStep(by: number): void
}
export const Count = (count: CountProps) => (
  <Line label={count.label}>
    <Stepper {...count} less="Меньше" more="Больше" />
  </Line>
)
export function Pick<Value extends string | number | boolean>(props: {
  label: string
  options: readonly Option<Value>[]
  value: Value
  onChange(value: NoInfer<Value>): void
}) {
  return (
    <Line label={props.label}>
      <Segmented {...props} width="fill" />
    </Line>
  )
}

const side = (color: Color, name: string) => (
  <span className={styles['side']}>
    <StoneDot color={color} />
    {name}
  </span>
)
const SIDES = [
  { value: 'B', label: side('B', 'Чёрные') },
  { value: 'W', label: side('W', 'Белые') },
  { value: '', label: 'Случайно' },
] as const
const RULES = [
  { value: 'japanese', label: 'Японские' },
  { value: 'chinese', label: 'Китайские' },
] as const

export interface TermsRowsProps {
  terms: Terms
  /** Чего соперник не примет. Человек принимает всё. */
  can?: {
    size(n: number): boolean
    /** Часы, которые он поставит в этом темпе. */
    clock(pace: Pace): OgsTime | null
    handicap: boolean
    ranked(is: boolean): boolean
  }
  onChange(part: Partial<Terms>): void
  children?: ReactNode
}
const ALL: NonNullable<TermsRowsProps['can']> = {
  size: () => true,
  clock: clockFor,
  handicap: true,
  ranked: () => true,
}
/** Условия, общие для заявки и для бота. */
export function TermsRows({ terms, can = ALL, onChange, children }: TermsRowsProps) {
  const { size, pace, color, rules, handicap, ranked } = terms
  const paces = PACES.map((value) => {
    const clock = can.clock(value)
    const title = clock ? timeText(clock) : 'В таком темпе не играет'
    return { value, label: paceText[value], title, disabled: !clock }
  })
  return (
    <>
      <Pick
        label="Доска"
        options={SIZES.map((value) => ({ value, label: `${value}×${value}`, disabled: !can.size(value) }))}
        value={size}
        onChange={(size) => onChange({ size })}
      />
      <Pick label="Время" options={paces} value={pace} onChange={(pace) => onChange({ pace })} />
      <Pick
        label="Цвет"
        options={SIDES}
        value={color ?? ''}
        onChange={(color) => onChange({ color: color || null })}
      />
      <Pick label="Правила" options={RULES} value={rules} onChange={(rules) => onChange({ rules })} />
      <Count
        label="Фора"
        text={handicapText(handicap)}
        canLess={can.handicap && handicap > AUTO}
        canMore={can.handicap && handicap < maxHandicap(size)}
        onStep={(by) => onChange({ handicap: handicap + by })}
      />
      {children}
      {can.ranked(!ranked) && (
        <div className={styles['switch']}>
          <Switch label="На рейтинг" on={ranked} onChange={(ranked) => onChange({ ranked })} />
        </div>
      )}
    </>
  )
}
