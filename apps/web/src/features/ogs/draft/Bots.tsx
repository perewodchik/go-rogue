// Боты OGS: слева все, справа выбранный и условия, на которые он согласен.
import { Button } from '@tropa/ui'
import { useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { useIsPhone } from '../../../table/index.ts'
import { botClock, isOpen, takesGame, takesHandicap, takesSize } from '../core/bot-rules.ts'
import { makeOffer } from '../core/offers.ts'
import { useOgs } from '../core/session.ts'
import { clockFor } from '../core/time.ts'
import type { OgsBot } from '../core/types.ts'
import styles from './Bots.module.css'
import { fitBot, gameBody, setBot, SIZES, useChoice } from './choice.ts'
import { Foot } from './Foot.tsx'
import { TermsRows } from './Rows.tsx'
import setup from './Setup.module.css'
import type { Wait } from './use-wait.ts'
import { timeText } from './words.ts'

const NEWCOMER = 8
const SHOWN = [6, 12] as const

export function Bots({ wait }: { wait: Wait }) {
  const all = useOgs((state) => state.bots)
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const [chosen, setChosen] = useState<number | null>(null)
  const gap = ({ ranking }: OgsBot) => Math.abs(ranking - rank)
  const near = Object.values(all)
    .filter((bot) => isOpen(bot, rank))
    .toSorted((a, b) => gap(a) - gap(b))
  const bot = near.find(({ id }) => id === chosen) ?? near[0]
  if (!bot) return <p className={styles['empty']}>Боты ещё не ответили.</p>
  return (
    <div className={setup['hall']}>
      <List near={near} chosen={bot} onChoose={setChosen} />
      <BotTerms bot={bot} rank={rank} wait={wait} />
    </div>
  )
}

const sizesText = (bot: OgsBot) => {
  const sizes = SIZES.filter((n) => takesSize(bot, n))
  return sizes.length === SIZES.length ? 'любая доска' : sizes.map((n) => `${n}×${n}`).join(', ')
}

interface ListProps {
  /** От близких по силе к далёким. */
  near: OgsBot[]
  chosen: OgsBot
  onChoose(id: number): void
}
function List({ near, chosen, onChoose }: ListProps) {
  const [isWhole, setWhole] = useState(false)
  const most = SHOWN[useIsPhone() ? 0 : 1]
  const some = near.slice(0, most)
  // Выбрали из полного списка и свернули его: выбранный остаётся на виду.
  const shown = isWhole ? near : some.includes(chosen) ? some : [...some.slice(0, -1), chosen]
  return (
    <div className={styles['side']}>
      <div className={styles['bots']} role="radiogroup" aria-label="Бот">
        {shown
          .toSorted((a, b) => a.ranking - b.ranking)
          .map((bot) => (
            <button
              key={bot.id}
              type="button"
              role="radio"
              aria-checked={bot === chosen}
              onClick={() => onChoose(bot.id)}
            >
              <b>{bot.username}</b>
              <small>
                {rankText(bot.ranking)}, {sizesText(bot)}
              </small>
            </button>
          ))}
      </div>
      {near.length > most && (
        <Button onClick={() => setWhole(!isWhole)}>
          {isWhole ? 'Только близкие по силе' : `Показать всех, ${near.length}`}
        </Button>
      )}
    </div>
  )
}

function BotTerms({ bot, rank, wait }: { bot: OgsBot; rank: number; wait: Wait }) {
  const terms = fitBot(bot, useChoice().bot, rank)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const { id, username, ranking } = bot
  const clock = botClock(bot, terms.pace)
  // У бота свои пределы: если часы вышли другими, чем обычно, это видно.
  const isTrimmed = clock && timeText(clock) !== timeText(clockFor(terms.pace))
  const call = () =>
    // Бот отвечает сразу, поэтому ждём его за доской и в партии по дню на ход.
    void wait.start(`Зовём ${username}`, () => makeOffer(id, gameBody(terms, rank, clock), true))
  return (
    <section className={setup['card']} aria-label="Условия партии">
      <h2>
        {username} <small>{rankText(ranking)}</small>
      </h2>
      <div className={setup['terms']}>
        <TermsRows
          terms={terms}
          can={{
            size: (n) => takesSize(bot, n),
            clock: (pace) => botClock(bot, pace),
            handicap: takesHandicap(bot, terms.ranked),
            ranked: (is) => takesGame(bot, is, rank),
          }}
          onChange={setBot}
        />
        {clock && isTrimmed && <p className={setup['clock']}>Часы: {timeText(clock)}</p>}
      </div>
      <Foot wait={wait}>
        <Button variant="primary" wide disabled={isOffline || wait.isBusy} onClick={call}>
          Позвать бота
        </Button>
      </Foot>
    </section>
  )
}
