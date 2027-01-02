// Карточка занятия: заголовок, камни шагов и сам шаг. Доска, слова и низ карточки приходят от шага.
import { useI18n } from '@tropa/i18n'
import { Card, StepStones } from '@tropa/ui'
import { type ReactNode, useRef, useState } from 'react'
import { FootNote } from './Foot.tsx'
import { type Claim, type Count, Sources } from './Sources.tsx'
import type { LineLesson, Question } from './line.ts'
import styles from './corners.module.css'

export interface Step {
  title: string
  about: string
  claims?: Claim[]
  show(next: () => void): ReactNode
}
interface FrameProps {
  title: string
  steps: Step[]
  sources: LineLesson['sources']
  count?: Count
  /** С какого шага начать, если занятие уже проходили и вернулись. */
  start?: number
}

export function Frame({ title, steps, sources, count = 'prices', start = 0 }: FrameProps) {
  const { t } = useI18n()
  const [at, setAt] = useState(start)
  const [reach, setReach] = useState(start)
  const head = useRef<HTMLElement>(null)
  const go = (step: number) => {
    // Кнопка шага бывает под доской: новый шаг начинается с заголовка.
    head.current?.scrollIntoView({ block: 'nearest' })
    setAt(step)
    setReach(Math.max(reach, step))
  }
  const step = steps[at]!
  const labelOf = (i: number) => t('Шаг {k}: {name}', { k: i + 1, name: t(steps[i]!.title) })
  return (
    <Card className={styles['lesson']}>
      <header ref={head} className={styles['head']}>
        <h1>{t(title)}</h1>
        {steps.length > 1 && (
          <StepStones
            label={t('Шаг {k} из {n}', { k: at + 1, n: steps.length })}
            at={at}
            count={steps.length}
            className={styles['bar']}
            walk={{ reach, labelOf, go }}
          />
        )}
        <div className={styles['step']}>
          <h2>
            {steps.length > 1 && `${at + 1}. `}
            {t(step.title)}
          </h2>
          <p>{t(step.about)}</p>
        </div>
      </header>
      <FootNote value={<Sources {...{ sources, count }} claims={step.claims ?? []} />}>
        {step.show(() => go(at + 1))}
      </FootNote>
    </Card>
  )
}

/** Источники вопросов этого шага. */
export const claimsOf = (list: Question[]): Claim[] =>
  list.map(({ title, proof }) => ({ name: title, proof, isQuestion: true }))
