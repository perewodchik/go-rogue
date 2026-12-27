import { people, type PersonId } from '@tropa/content'
import { Button, cx, Icon, Portrait, StoneDot } from '@tropa/ui'
import { faceOf } from '../../../model/index.ts'
import type { SimKind, SimScenario } from './scenarios.ts'
import styles from './SimStage.module.css'

export interface HelpLeft {
  tea: number
  sand: number
  fan: number
}

export function TopBar(props: {
  scenario: SimScenario
  movesCount: number
  onLeave(): void
  onResign?(): void
}) {
  const { scenario, movesCount, onLeave, onResign } = props
  const meta = `${scenario.size}×${scenario.size} · Ход ${movesCount}`
  return (
    <header className={styles['top']}>
      <button type="button" className={styles['pill']} onClick={onLeave}>
        <Icon name="leave" />
        <span>Выйти</span>
      </button>
      <span className={styles['meta']}>{meta}</span>
      {onResign ? (
        <button type="button" className={cx(styles['pill'], styles['resignTop'])} onClick={onResign}>
          Сдаться
        </button>
      ) : (
        <span className={styles['spacer']} />
      )}
    </header>
  )
}

export function RivalStrip(props: {
  rival: PersonId
  say: string
  captured: number
  clock?: string
  isTurn: boolean
}) {
  const { rival, say, captured, clock, isTurn } = props
  const { name } = people[rival]
  return (
    <div className={styles['rivalBar']}>
      <div className={cx(styles['who'], isTurn && styles['active'])}>
        <Portrait {...faceOf(rival)} />
        <div className={styles['sayBox']}>
          <div className={styles['whoRow']}>
            <b>{name}</b>
            <span className={styles['cap']}>
              <StoneDot color="B" />
              {captured}
            </span>
            {clock && <time className={styles['clock']}>{clock}</time>}
          </div>
          <p>{say}</p>
        </div>
      </div>
    </div>
  )
}

export function PlayerQuickBar(props: {
  captured: number
  clock?: string
  isTurn: boolean
  land: boolean
  coords: boolean
  onLand(): void
  onCoords(): void
}) {
  const { captured, clock, isTurn, land, coords, onLand, onCoords } = props
  return (
    <div className={styles['quickBar']}>
      <div className={cx(styles['me'], isTurn && styles['active'])}>
        <StoneDot color="B" />
        <b>Вы</b>
        <span className={styles['cap']}>
          <StoneDot color="W" />
          {captured}
        </span>
        {clock && <time className={styles['clock']}>{clock}</time>}
      </div>
      <div className={styles['toggles']}>
        <button type="button" className={styles['chip']} aria-pressed={land} onClick={onLand}>
          <Icon name="palette" />
          <span>Территория</span>
        </button>
        <button type="button" className={styles['chip']} aria-pressed={coords} onClick={onCoords}>
          <Icon name="numbers" />
          <span>A1</span>
        </button>
      </div>
    </div>
  )
}

export function PlayDock(props: {
  kind: SimKind
  help: HelpLeft
  canUndo: boolean
  resigning: boolean
  onAction(action: 'sand' | 'tea' | 'fan' | 'pass' | 'stay' | 'flag'): void
}) {
  const { kind, help, canUndo, resigning, onAction } = props
  if (resigning)
    return (
      <div className={styles['confirm']}>
        <span>Сдаться? Партия запишется как поражение.</span>
        <div>
          <Button onClick={() => onAction('stay')}>Играть дальше</Button>
          <Button variant="primary" onClick={() => onAction('flag')}>
            Сдаться
          </Button>
        </div>
      </div>
    )
  if (kind === 'online')
    return (
      <div className={styles['dock']}>
        <DockBtn icon="fan" label="Счёт" onClick={() => onAction('fan')} />
        <DockBtn icon="undo" label="Отмена" disabled={!canUndo} onClick={() => onAction('sand')} />
        <button type="button" className={styles['pass']} onClick={() => onAction('pass')}>
          Пас
        </button>
      </div>
    )
  return (
    <div className={styles['dock']}>
      <DockBtn
        icon="sand"
        label="Назад"
        left={help.sand}
        disabled={!help.sand || !canUndo}
        onClick={() => onAction('sand')}
      />
      <DockBtn icon="tea" label="Ход" left={help.tea} disabled={!help.tea} onClick={() => onAction('tea')} />
      <DockBtn icon="fan" label="Счёт" left={help.fan} disabled={!help.fan} onClick={() => onAction('fan')} />
      <button type="button" className={styles['pass']} onClick={() => onAction('pass')}>
        Пас
      </button>
    </div>
  )
}

function DockBtn(props: {
  icon: 'sand' | 'tea' | 'fan' | 'undo'
  label: string
  left?: number
  disabled?: boolean
  onClick(): void
}) {
  const { icon, label, left, disabled, onClick } = props
  return (
    <button type="button" className={styles['tool']} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
      {left !== undefined && (
        <i aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <b key={n} className={cx(n >= left && styles['gone'])} />
          ))}
        </i>
      )}
    </button>
  )
}

export function ReviewDock(props: {
  step: number
  total: number
  showBest: boolean
  onStep(next: number): void
  onToggleBest(): void
}) {
  const { step, total, showBest, onStep, onToggleBest } = props
  return (
    <div className={styles['reviewDock']}>
      <button type="button" className={styles['step']} disabled={step === 0} onClick={() => onStep(0)}>
        <Icon name="toStart" />
      </button>
      <button type="button" className={styles['step']} disabled={step === 0} onClick={() => onStep(step - 1)}>
        <Icon name="stepBack" />
      </button>
      <span className={styles['counter']}>
        {step} / {total}
      </span>
      <button
        type="button"
        className={styles['step']}
        disabled={step === total}
        onClick={() => onStep(step + 1)}
      >
        <Icon name="stepForward" />
      </button>
      <button
        type="button"
        className={styles['step']}
        disabled={step === total}
        onClick={() => onStep(total)}
      >
        <Icon name="toEnd" />
      </button>
      <button type="button" className={styles['chip']} aria-pressed={showBest} onClick={onToggleBest}>
        <Icon name="tea" />
        <span>Лучший</span>
      </button>
    </div>
  )
}

export function ResultDock(props: {
  black: number
  white: number
  reward?: { title: string; about: string }
  onReview(): void
  onAgain(): void
}) {
  const { black, white, reward, onReview, onAgain } = props
  return (
    <div className={styles['resultDock']}>
      <div className={styles['tally']}>
        <span>
          <StoneDot color="B" /> Чёрные: <b>{black}</b>
        </span>
        <span>
          <StoneDot color="W" /> Белые: <b>{white}</b>
        </span>
      </div>
      {reward && (
        <div className={styles['reward']}>
          <em>Новая записка</em>
          <b>{reward.title}</b>
          <small>{reward.about}</small>
        </div>
      )}
      <div className={styles['resultBtns']}>
        <Button onClick={onReview}>Разбор</Button>
        <Button variant="primary" onClick={onAgain}>
          Сыграть ещё
        </Button>
      </div>
    </div>
  )
}
