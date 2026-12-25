import { type District, people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Icon, Portrait } from '@tropa/ui'
import type { ReactNode } from 'react'
import { faceOf, type NextStop, openGames, type Saved } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { describe } from './branch-about.tsx'
import { skipAction } from './skip-action.ts'
import { StepAbout } from './StepAbout.tsx'
import type { CardAction } from './StepCard.tsx'
import { actionOf } from './texts.ts'
import type { Travel } from './travel.ts'
import styles from './NextStep.module.css'

interface NextStepProps {
  here: District
  state: Saved
  next: NextStop
  onTravel: Travel
}
/** «Следующий шаг» и что ещё ждёт: брошенная партия, ошибки. */
export function NextStep({ here, state, next, onTravel }: NextStepProps) {
  const { t } = useI18n()
  const isHere = next.district === here
  const { body, action, skip } = useOffer(state, next)
  return (
    <aside className={styles['next']}>
      <div>
        <section className={styles['slab']}>
          <p className={styles['kicker']}>{isHere ? t('Следующий шаг') : t('Ваш шаг в другом районе')}</p>
          {body}
          <Button variant="primary" wide onClick={isHere ? action?.run : () => onTravel(next.district)}>
            {isHere ? action?.label : t('Вернуться к нему')}
          </Button>
          {isHere && skip && (
            <Button wide onClick={skip.run}>
              {skip.label}
            </Button>
          )}
        </section>
        <Waiting state={state} />
      </div>
    </aside>
  )
}

/** Что показать, чем начать и как пропустить. Пропускают только ветку. */
function useOffer(state: Saved, next: NextStop) {
  const i18n = useI18n()
  if (next.kind === 'branch')
    return { ...describe(next.stop, { state, branch: next.branch, i18n }), skip: skipAction(next, i18n) }
  const { step } = next
  const action: CardAction = {
    label: actionOf(state, step, i18n)!,
    run: () => open({ kind: 'step', step: step.id }),
  }
  return { body: <StepAbout step={step} />, action, skip: null }
}

function Waiting({ state }: { state: Saved }) {
  const { t } = useI18n()
  const [game] = openGames(state)
  const mistakes = state.fix.length
  const rival = game && (game.D.foe as PersonId)
  if (!game && !mistakes) return null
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
          picture={
            <i className={styles['sign']}>
              <Icon name="drill" />
            </i>
          }
          title={t('{n} ошибка на повторение|{n} ошибки на повторение|{n} ошибок на повторение', {
            n: mistakes,
          })}
          note={t('Решить заново')}
          onClick={() => open({ kind: 'mistakes' })}
        />
      )}
    </section>
  )
}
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
