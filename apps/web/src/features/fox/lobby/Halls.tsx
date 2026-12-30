// Доска и темп: у каждого сочетания на Fox свой зал.
import { useI18n } from '@tropa/i18n'
import type { FoxHall } from '@tropa/protocol'
import { type Option, Segmented } from '@tropa/ui'
import type { ReactNode } from 'react'
import { chooseHall, hallFor } from '../core/halls.ts'
import { hallName, hallTime, mainTime } from '../core/words.ts'
import styles from './FoxPane.module.css'

export function Halls({ halls, chosen }: { halls: FoxHall[]; chosen: FoxHall }) {
  const { t } = useI18n()
  const sizes = [...new Set(halls.map(({ n }) => n))]
  const own = halls.filter(({ n }) => n === chosen.n)
  const names = own.map(hallName)
  // Два зала с одним названием различаем по времени.
  const nameOf = (hall: FoxHall, i: number) =>
    names.indexOf(names[i]!) === names.lastIndexOf(names[i]!) ? names[i]! : mainTime(hall)
  return (
    <div className={styles['halls']}>
      <Choice
        label={t('Доска')}
        options={sizes.map((n) => ({ value: n, label: `${n}×${n}` }))}
        value={chosen.n}
        onChange={(n) => chooseHall(hallFor(halls, n, chosen)!)}
      />
      <Choice
        label={t('Темп')}
        options={own.map((hall, i) => ({ value: hall.id, label: nameOf(hall, i) }))}
        value={chosen.id}
        onChange={(id) => chooseHall(own.find((hall) => hall.id === id)!)}
      />
      <Line label={t('Время')}>
        <span>{hallTime(chosen)}</span>
      </Line>
      {chosen.people !== null && (
        <Line label={t('В зале')}>
          <span>{t('{n} человек|{n} человека|{n} человек', { n: chosen.people })}</span>
        </Line>
      )}
    </div>
  )
}

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles['line']}>
    <span>{label}</span>
    {children}
  </div>
)

interface ChoiceProps {
  label: string
  options: Option<number>[]
  value: number
  onChange(value: number): void
}
const Choice = (choice: ChoiceProps) => (
  <Line label={choice.label}>
    <Segmented {...choice} width="fill" />
  </Line>
)
