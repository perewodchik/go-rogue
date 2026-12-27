// Элементы управления симуляцией партии: прицел со стрелками ← ↑ ↓ →, верх и низ мобильного экрана.
import { people } from '@tropa/content'
import { type Color, otherColor, type Point } from '@tropa/go'
import { Button, Chips, cx, Icon, NoteBox, Portrait, StoneDot } from '@tropa/ui'
import { useStore } from 'zustand'
import { faceOf } from '../../../model/index.ts'
import { Act, GoButton } from '../../../table/index.ts'
import { HelpButtons } from '../HelpButtons.tsx'
import type { Match, PlayCard } from '../match.ts'
import { nameOf } from '../texts.ts'
import { formatPoint, type SimOptions } from './scenarios.ts'
import styles from './SimStage.module.css'

export function AimBar(props: {
  options: SimOptions
  aimed: Point | null
  size: number
  disabled: boolean
  onMove(dx: number, dy: number): void
  onConfirm(): void
}) {
  const { options, aimed, size, disabled, onMove, onConfirm } = props
  if (!options.arrows && !options.confirm) return null
  const coords = formatPoint(aimed, size)
  return (
    <div className={styles['aimBar']}>
      {options.arrows && (
        <div className={styles['dpad']} role="group" aria-label="Стрелки прицела">
          <button type="button" disabled={disabled} aria-label="Влево" onClick={() => onMove(-1, 0)}>
            ←
          </button>
          <button type="button" disabled={disabled} aria-label="Вверх" onClick={() => onMove(0, -1)}>
            ↑
          </button>
          <button type="button" disabled={disabled} aria-label="Вниз" onClick={() => onMove(0, 1)}>
            ↓
          </button>
          <button type="button" disabled={disabled} aria-label="Вправо" onClick={() => onMove(1, 0)}>
            →
          </button>
        </div>
      )}
      <button
        type="button"
        className={styles['confirmBtn']}
        disabled={disabled || !aimed}
        onClick={onConfirm}
      >
        {coords ? `Поставить ${coords}` : 'Выберите пункт'}
      </button>
    </div>
  )
}

function lineText(card: PlayCard, who: string): string {
  if (card.resigning) return 'Сдаться? Партия запишется как поражение.'
  if (card.tip) return card.tip
  if (card.say) return card.say
  if (card.busy) return `${who} думает…`
  if (card.moves) return `Ход ${card.moves + 1}. Ваша очередь.`
  return 'Поставьте камень на любое пересечение линий.'
}

export function PhoneTop(props: { match: Match; onLeave(): void; onOpenSettings(): void }) {
  const { match, onLeave, onOpenSettings } = props
  const { card, under, parting } = useStore(match.state)
  const content = useStore(match.desk.state, (state) => state.content)
  const who = nameOf(match.rival)
  const bubble = card ? lineText(card, who) : parting || content.title || ''
  return (
    <header className={styles['phoneTop']}>
      <div className={styles['topRow']}>
        <button type="button" className={styles['topBtn']} aria-label="Выйти" onClick={onLeave}>
          <Icon name="leave" />
        </button>
        <div className={styles['rivalMini']}>
          <Portrait {...faceOf(match.rival)} />
          <div>
            <b>{people[match.rival].name}</b>
            <Chips items={under} />
          </div>
        </div>
        <button type="button" className={styles['topBtn']} onClick={onOpenSettings}>
          <Icon name="palette" />
          <span>Опции</span>
        </button>
      </div>
      {bubble && <p className={styles['speech']}>{bubble}</p>}
    </header>
  )
}

export function PhoneBottom(props: {
  match: Match
  options: SimOptions
  aimed: Point | null
  onMove(dx: number, dy: number): void
  onConfirm(): void
}) {
  const { match, options, aimed, onMove, onConfirm } = props
  const { card } = useStore(match.state)
  if (!card) return <PhoneTalk match={match} />
  const { me, rival, board } = match.game
  const who = nameOf(match.rival)
  const canAim = !card.busy && card.turn === me
  return (
    <section className={styles['phoneBottom']}>
      <div className={styles['plates']}>
        <MiniPlate card={card} color={rival} name={who} status="думает" />
        <MiniPlate card={card} color={me} name="Вы" status="ваш ход" />
      </div>
      <AimBar
        options={options}
        aimed={aimed}
        size={board.size}
        disabled={!canAim}
        onMove={onMove}
        onConfirm={onConfirm}
      />
      {card.help && <HelpButtons card={card} help={card.help} onPress={match.press} />}
      <div className={styles['actions']}>
        {card.resigning ? (
          <>
            <Button onClick={() => match.press('stay')}>Играть дальше</Button>
            <Button variant="primary" onClick={() => match.press('flag')}>
              Сдаться
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => match.press('resign')}>Сдаться</Button>
            <Button variant="primary" disabled={card.busy} onClick={() => match.press('pass')}>
              Пас
            </Button>
          </>
        )}
      </div>
    </section>
  )
}

function MiniPlate(props: { card: PlayCard; color: Color; name: string; status: string }) {
  const { card, color, name, status } = props
  const isTurn = card.turn === color
  const sub = isTurn ? status : card.passed === color ? 'пас' : ''
  return (
    <div className={cx(styles['plate'], isTurn && styles['turn'])}>
      <StoneDot color={color} />
      <span>
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
      <em className={styles['taken']}>
        <StoneDot color={otherColor(color)} />
        {card.captured[color]}
      </em>
    </div>
  )
}

function PhoneTalk({ match }: { match: Match }) {
  const content = useStore(match.desk.state, (state) => state.content)
  const { title, body, note, act, stone, foot, go, onward, alt } = content
  return (
    <section className={cx(styles['phoneBottom'], styles['talkBox'])}>
      {(title || body || note) && (
        <div className={styles['talkWords']}>
          {title && <h2>{title}</h2>}
          {body && <p>{body}</p>}
          {note && <NoteBox>{note}</NoteBox>}
        </div>
      )}
      {act && <Act stone={stone}>{act}</Act>}
      {foot?.(match.desk.choose)}
      {(go || alt) && (
        <div className={styles['actions']}>
          {alt && <Button onClick={() => match.desk.choose('alt')}>{alt}</Button>}
          {go && <GoButton go={go} onward={onward} choose={match.desk.choose} />}
        </div>
      )}
    </section>
  )
}
