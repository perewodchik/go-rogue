import { type District, people } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, cx, Portrait } from '@tropa/ui'
import { faceOf, isDone, type Saved } from '../../../model/index.ts'
import type { Frame } from '../layout/frame.ts'
import type { RoadLayout } from '../layout/types.ts'
import { isTicketBeside, ticketWidth } from '../page-height.ts'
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

/** Карточка сбоку от ворот, а где тесно, под ними. */
function ticketPlace(layout: RoadLayout) {
  const { gate, frame, low } = layout
  const width = ticketWidth(frame)
  const isBeside = isTicketBeside(layout)
  const x = isBeside
    ? gate.x + gate.side * (150 * gate.scale + 26 + width / 2)
    : underGate(frame, frame.phone ? 0 : gate.x - gate.side * 60, width)
  return {
    left: `calc(var(--cx) + ${Math.round(x)}px)`,
    top: Math.round(isBeside ? gate.y - 226 * gate.scale : low + 14),
    width,
  }
}
function underGate(frame: Frame, x: number, width: number): number {
  const edge = frame.width / 2 - width / 2 - 16
  return Math.max(-edge, Math.min(edge, x))
}
