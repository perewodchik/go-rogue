// Две страницы без новой теории: «Всё вместе» в конце курса и повторение по дням.
import { useI18n } from '@tropa/i18n'
import { Card } from '@tropa/ui'
import { useState } from 'react'
import { getSaved, useSaved } from '../../../model/index.ts'
import { dateOf, dayOf, dueToday, nextDue, noteRecall } from './repeat.ts'
import { EndLink, Session } from './Session.tsx'
import { linesFor, mixFor } from './session.ts'
import styles from './corners.module.css'

/** back: адрес оглавления курса. isKnown: занятие уже пройдено, и у него есть срок повторения. */
interface MixProps {
  back: string
  isKnown(lesson: string): boolean
  onPassed(): void
}
export function Mix({ back, isKnown, onPassed }: MixProps) {
  const [items] = useState(() => mixFor(dayOf(Date.now())))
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

export function RecallPage({ back }: { back: string }) {
  // Список на сегодня собран один раз: сыгранное из него не пропадает на ходу.
  const [items] = useState(() => linesFor(dueToday(getSaved()), dayOf(Date.now())))
  if (!items.length) return <NothingDue back={back} />
  return (
    <Session
      title="Вспомнить сегодня"
      about="Варианты, которые вы уже учили. С ошибкой вернётся завтра, без ошибок позже."
      praise="Всё вспомнили. Когда придёт срок, спросим ещё раз."
      items={items}
      back={back}
      onLesson={noteRecall}
    />
  )
}

function NothingDue({ back }: { back: string }) {
  const { t, date } = useI18n()
  const next = useSaved(nextDue)
  return (
    <Card className={styles['summary']}>
      <h1>{t('Вспомнить сегодня')}</h1>
      <p>
        {t('На сегодня всё.')} {next !== null && t('Следующий раз: {d}.', { d: date(dateOf(next)) })}
      </p>
      <EndLink to={back}>{t('К списку занятий')}</EndLink>
    </Card>
  )
}
