// «Удалить» с вопросом на месте. Стёртые заходы не вернуть.
import type { Visit } from '@tropa/protocol'
import { Button, Confirm } from '@tropa/ui'
import { useState } from 'react'
import { errorText } from '../../platform/index.ts'
import styles from './Journey.module.css'
import { removeVisits } from './use-journey.ts'

interface RemoveProps {
  visits: readonly Visit[]
  /** Кнопка и вопрос: «Удалить заход», «Удалить все заходы». */
  name: string
  onDone(): void
}
export function Remove({ visits, name, onDone }: RemoveProps) {
  const [isAsking, setAsking] = useState(false)
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const remove = () => {
    setBusy(true)
    removeVisits(visits).then(onDone, (reason: unknown) => {
      setError(errorText(reason))
      setBusy(false)
    })
  }
  if (!isAsking)
    return (
      <Button className={styles['remove']} onClick={() => setAsking(true)}>
        {name}
      </Button>
    )
  const steps = visits.reduce((sum, visit) => sum + visit.steps, 0)
  return (
    <div className={styles['ask']}>
      <Confirm
        title={`${name}?`}
        text={error || `Сотрём заходов: ${visits.length}, событий: ${steps}. Вернуть их будет нельзя.`}
        yes="Удалить"
        no="Оставить"
        busy={isBusy}
        onYes={remove}
        onNo={() => setAsking(false)}
      />
    </div>
  )
}
