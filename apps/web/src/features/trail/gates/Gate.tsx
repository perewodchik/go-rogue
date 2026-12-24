import { type District, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Portrait } from '@tropa/ui'
import { faceOf, isDone, type Saved } from '../../../model/index.ts'
import type { RoadLayout } from '../layout/types.ts'
import { ticketWidth } from '../page-height.ts'
import type { Travel } from '../travel.ts'
import { Arch } from './Arch.tsx'
import about from '../StepAbout.module.css'
import styles from './Gate.module.css'

interface GateProps {
  here: District
  next: District
  state: Saved
  layout: RoadLayout
  onTravel: Travel
}
/** Ворота в конце дороги и карточка следующего района. Открываются, когда получена подпись босса. */
export function Gate({ here, next, state, layout, onTravel }: GateProps) {
  const { t } = useI18n()
  const boss = here.people.at(-1)!
  const last = here.steps.at(-1)
  const isOpen = !!last && isDone(state, last.id)
  const words = isOpen
    ? t('Подпись получена, ворота открыты.')
    : last
      ? t('Ворота открывает подпись. Её ставит {t}, нужны две победы.', { t: t(people[boss].name) })
      : t('Дорогу сюда ещё строят, но посмотреть уже можно.')
  return (
    <div className={styles['gate']} data-gate={isOpen ? 'open' : 'shut'}>
      <Arch gate={layout.gate} here={here} next={next} />
      <div className={styles['ticket']} data-ticket style={ticketPlace(layout)}>
        <p className={styles['kicker']}>{t('Дальше по дороге')}</p>
        <h2>{t(next.name)}</h2>
        <div className={cx(about['row'], styles['words'])}>
          {!isOpen && last && <Portrait {...faceOf(boss)} className={about['face']} />}
          <p>{words}</p>
        </div>
        <Button variant={isOpen ? 'primary' : 'secondary'} wide onClick={() => onTravel(next)}>
          {isOpen ? t('В путь') : t('Заглянуть вперёд')}
        </Button>
      </div>
    </div>
  )
}

/** Карточка под воротами, на одной оси с ними. */
const ticketPlace = ({ gate, frame, low }: RoadLayout) => ({
  left: `calc(var(--cx) + ${Math.round(gate.x)}px)`,
  top: Math.round(low + 14),
  width: ticketWidth(frame),
})
