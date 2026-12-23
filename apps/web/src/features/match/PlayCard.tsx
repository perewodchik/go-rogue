import { type Color, otherColor } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Bubble, Button, cx, StoneDot } from '@tropa/ui'
import { HelpButtons } from './HelpButtons.tsx'
import type { Match, PlayCard as Card } from './match.ts'
import styles from './PlayCard.module.css'
import sheet from './MatchSheet.module.css'
import { nameOf } from './texts.ts'

/** Лист, пока играют. Одно место под портретом: подсказка, реплика соперника или чей ход. */
export function PlayCard({ card, match }: { card: Card; match: Match }) {
  const { me, rival } = match.game
  const who = nameOf(match.rival)
  const { t } = useI18n()
  return (
    <>
      <Line card={card} who={who} />
      <div className={styles['players']}>
        <Player card={card} color={rival} name={who} state={t('думает')} />
        <Player card={card} color={me} name={t('Вы')} state={t('ваш ход')} />
      </div>
      {card.help && <HelpButtons card={card} help={card.help} onPress={match.press} />}
      <div className={cx(sheet['end'], styles['buttons'], card.busy && styles['busy'])}>
        {card.resigning ? (
          <>
            <Button onClick={() => match.press('stay')}>{t('Играть дальше')}</Button>
            <Button variant="primary" onClick={() => match.press('flag')} data-main>
              {t('Сдаться')}
            </Button>
          </>
        ) : (
          <>
            <Button disabled={card.busy} onClick={() => match.press('pass')}>
              {t('Пас')}
            </Button>
            <Button onClick={() => match.press('resign')}>{t('Сдаться')}</Button>
          </>
        )}
      </div>
    </>
  )
}

function Line({ card, who }: { card: Card; who: string }) {
  const { t } = useI18n()
  const { resigning, tip, say, busy, moves } = card
  const turn = () => {
    if (busy) return t('{foe} думает…', { foe: who })
    if (moves) return t('Ход {k}. Ваша очередь.', { k: moves + 1 })
    return t('Поставьте камень на любое пересечение линий.')
  }
  const tone = resigning || tip ? 'tip' : say ? 'say' : 'idle'
  return (
    <Bubble tone={tone} className={sheet['bubble']}>
      {resigning ? t('Сдаться? Партия запишется как поражение.') : tip || say || turn()}
    </Bubble>
  )
}

/** Дощечка игрока: чей камень, чей ход, кто спасовал, сколько камней снял. */
function Player({ card, color, name, state }: { card: Card; color: Color; name: string; state: string }) {
  const { t } = useI18n()
  const isTurn = card.turn === color
  const taken = t('Снято камней: {k}', { k: card.captured[color] })
  return (
    <div className={cx(styles['player'], isTurn && styles['turn'])}>
      <StoneDot color={color} />
      <span>
        {name}
        <small>{isTurn ? state : card.passed === color && t('пас')}</small>
      </span>
      <b aria-label={taken} title={taken}>
        <StoneDot color={otherColor(color)} />
        {card.captured[color]}
      </b>
    </div>
  )
}
