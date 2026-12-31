// Позиции подряд. Решённая с ошибкой возвращается в конец.
import { useI18n } from '@tropa/i18n'
import { Fragment, type ReactNode, useState } from 'react'

interface AgainProps<T> {
  list: readonly T[]
  onDone(): void
  /** round: которая по счёту позиция, вместе с повторами. */
  children(item: T, round: number, count: string, onNext: (isClean: boolean) => void): ReactNode
}
export function Again<T>({ list, onDone, children }: AgainProps<T>) {
  const { t } = useI18n()
  const [queue, setQueue] = useState(list)
  const [round, setRound] = useState(0)
  const [item, ...rest] = queue
  const next = (isClean: boolean) => {
    if (isClean && !rest.length) return onDone()
    setQueue(isClean ? rest : [...rest, item!])
    setRound(round + 1)
  }
  const count = t('{k} из {n}', { k: list.length - queue.length + 1, n: list.length })
  return <Fragment key={round}>{children(item!, round, count, next)}</Fragment>
}
