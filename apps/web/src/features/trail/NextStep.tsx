import { type District, people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Icon, Portrait } from '@tropa/ui'
import { type ReactNode, useState } from 'react'
import { currentStep, faceOf, nextAdvice, openGames, type Saved } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'
import { StepAbout } from './StepAbout.tsx'
import { actionOf } from './texts.ts'
import type { Travel } from './travel.ts'
import styles from './NextStep.module.css'

/** «Следующий шаг» и что ещё ждёт: брошенная партия, ошибки, навык. */
export function NextStep({ here, state, onTravel }: { here: District; state: Saved; onTravel: Travel }) {
  const i18n = useI18n()
  const { t } = i18n
  const step = currentStep(state)
  if (!step) return null
  const isHere = step.district === here
  return (
    <aside className={styles['next']}>
      <div>
        <section className={styles['slab']}>
          <p className={styles['kicker']}>{isHere ? t('Следующий шаг') : t('Ваш шаг в другом районе')}</p>
          <StepAbout step={step} />
          <Button
            variant="primary"
            wide
            onClick={() => (isHere ? open({ kind: 'step', step: step.id }) : onTravel(step.district))}
          >
            {isHere ? actionOf(state, step, i18n) : t('Вернуться к нему')}
          </Button>
        </section>
        <Waiting state={state} />
      </div>
    </aside>
  )
}

function Waiting({ state }: { state: Saved }) {
  const { t } = useI18n()
  const [advice] = useState(() => nextAdvice(state, Date.now()))
  const [game] = openGames(state)
  const mistakes = state.fix.length
  const rival = game && (game.D.foe as PersonId)
  if (!game && !mistakes && !advice.topic) return null
  return (
    <section className={styles['rows']}>
      {game && rival && (
        <Row
          picture={<Portrait {...faceOf(rival)} className={styles['face']} />}
          title={t('{t} ждёт за доской', { t: t(people[rival].name) })}
          note={t('Продолжить партию')}
          onClick={() => open({ kind: 'resume', game: game.D.id })}
        />
      )}
      {mistakes > 0 && (
        <Row
          picture={<Sign icon="drill" />}
          title={t('{n} ошибка на повторение|{n} ошибки на повторение|{n} ошибок на повторение', {
            n: mistakes,
          })}
          note={t('Решить заново')}
          onClick={() => open({ kind: 'mistakes' })}
        />
      )}
      {advice.topic && (
        <Row
          picture={<Sign icon="position" />}
          title={t(advice.topic.title)}
          note={typeof advice.why === 'string' ? t(advice.why) : t(advice.why.t, advice.why.v)}
          onClick={() => go({ screen: 'account', tab: 'skills' })}
        />
      )}
    </section>
  )
}
const Sign = ({ icon }: { icon: 'drill' | 'position' }) => (
  <i className={styles['sign']}>
    <Icon name={icon} />
  </i>
)
function Row(props: { picture: ReactNode; title: string; note: string; onClick(): void }) {
  const { picture, title, note, onClick } = props
  return (
    <button type="button" onClick={onClick}>
      {picture}
      <span>
        <b>{title}</b>
        <small>{note}</small>
      </span>
    </button>
  )
}
