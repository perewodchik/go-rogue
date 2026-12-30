// «Всё вместе» в конце курса: позиции всех занятий вперемешку.
import { useState } from 'react'
import { dayOf, noteRecall } from './repeat.ts'
import { type Item, Session } from './Session.tsx'

interface MixProps {
  /** Набор на этот день. */
  itemsFor(day: number): Item[]
  /** Адрес оглавления курса. */
  back: string
  /** Занятие уже пройдено, и у него есть срок повторения. */
  isKnown(lesson: string): boolean
  onPassed(): void
}
export function Mix({ itemsFor, back, isKnown, onPassed }: MixProps) {
  const [items] = useState(() => itemsFor(dayOf(Date.now())))
  return (
    <Session
      title="Всё вместе"
      about="Двенадцать позиций вперемешку, тему не называем."
      praise="Все двенадцать позиций без ошибок. Повторять сегодня нечего."
      items={items}
      back={back}
      onLesson={(lesson, isClean) => isKnown(lesson) && noteRecall(lesson, isClean)}
      onFinish={onPassed}
    />
  )
}
