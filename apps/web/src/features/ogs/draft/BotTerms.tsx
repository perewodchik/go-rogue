import { Button } from '@tropa/ui'
import { rankText } from '../../../model/index.ts'
import { botClock, takesGame, takesHandicap, takesSize } from '../core/bot-rules.ts'
import { makeOffer } from '../core/offers.ts'
import { useOgs } from '../core/session.ts'
import { clockFor } from '../core/time.ts'
import { fitBot, gameBody, NEWCOMER, setBot, useChoice } from './choice.ts'
import { Panel } from './Panel.tsx'
import { TermsRows } from './Rows.tsx'
import styles from './Setup.module.css'
import type { Wait } from './use-wait.ts'
import { timeText } from './words.ts'

/** Партия с ботом: выбрать можно только то, на что он согласен. */
export function BotTerms({ id, wait }: { id: number; wait: Wait }) {
  const bot = useOgs((state) => state.bots[id])
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const choice = useChoice()
  if (!bot)
    return (
      <Panel label="Партия с ботом" title="Бот ушёл" wait={wait} buttons={null}>
        <p>Он отключился от OGS. Выберите другого.</p>
      </Panel>
    )
  const terms = fitBot(bot, choice.bot, rank)
  const clock = botClock(bot, terms.pace)
  // У бота свои пределы: если часы вышли другими, чем обычно, это видно.
  const isTrimmed = clock && timeText(clock) !== timeText(clockFor(terms.pace))
  const call = () =>
    // Бот отвечает сразу, поэтому ждём его за доской и в партии по дню на ход.
    void wait.start(`Зовём ${bot.username}`, () => makeOffer(id, gameBody(terms, rank, clock), true))
  return (
    <Panel
      label="Партия с ботом"
      title={bot.username}
      about={`Бот, ${rankText(bot.ranking)}`}
      photo={bot['icon-url'] ?? ''}
      wait={wait}
      buttons={
        <Button variant="primary" wide disabled={isOffline || wait.isBusy} onClick={call}>
          Сыграть с ботом
        </Button>
      }
    >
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
      {clock && isTrimmed && <p className={styles['clock']}>Часы: {timeText(clock)}</p>}
    </Panel>
  )
}
