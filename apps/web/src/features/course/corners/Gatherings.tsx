// «Всё вместе» в конце курса: позиции всех занятий вперемешку.
import { useState } from 'react'
import { dayOf } from './day.ts'
import { type Item, Session } from './Session.tsx'

interface MixProps {
  /** Набор на этот день. */
  itemsFor(day: number): Item[]
  /** Адрес оглавления курса. */
  back: string
  onPassed(): void
}
export function Mix({ itemsFor, back, onPassed }: MixProps) {
  const [items] = useState(() => itemsFor(dayOf(Date.now())))
  return (
    <Session
      title="Всё вместе"
      about="Двенадцать позиций вперемешку, тему не называем."
      items={items}
      back={back}
      onFinish={onPassed}
    />
  )
}
