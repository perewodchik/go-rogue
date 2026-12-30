// Последний шаг: формы занятия вперемешку, пока на каждую не ответят верно нужное число раз.
import { useI18n } from '@tropa/i18n'
import { useState } from 'react'
import type { Form, Quiz } from './lesson.ts'
import { lookFor } from './session.ts'
import { StatusAsk } from './StatusAsk.tsx'

/** Столько раз форму узнают с первого взгляда. */
const TIMES = 3

export function Memory({ forms, onPassed, onNext }: { forms: Form[]; onPassed(): void; onNext(): void }) {
  const { t } = useI18n()
  const [queue, setQueue] = useState(() => Array.from({ length: TIMES }, () => forms).flat())
  const [round, setRound] = useState(0)
  const [form, ...rest] = queue
  const { position, rule } = form!
  const total = forms.length * TIMES
  const quiz: Quiz = { ...lookFor(position, round), why: rule }
  const next = (isClean: boolean) => {
    if (isClean && !rest.length) {
      onPassed()
      return onNext()
    }
    // Ошибка не в счёт: эта форма вернётся в конце.
    setQueue(isClean ? rest : [...rest, form!])
    setRound(round + 1)
  }
  return (
    <StatusAsk
      key={round}
      quiz={quiz}
      count={t('{k} из {n}', { k: total - queue.length + 1, n: total })}
      onNext={next}
    />
  )
}
