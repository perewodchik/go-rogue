import { useI18n } from '@tropa/i18n'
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
  const { t } = useI18n()
  const bot = useOgs((state) => state.bots[id])
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const isOffline = useOgs(({ status }) => status !== 'on')
  const choice = useChoice()
  if (!bot)
    return (
      <Panel label={t('Партия с ботом')} title={t('Бот ушёл')} wait={wait} buttons={null}>
        <p>{t('Он отключился от OGS. Выберите другого.')}</p>
      </Panel>
    )
  const terms = fitBot(bot, choice.bot, rank)
  const clock = botClock(bot, terms.pace)
  // У бота свои пределы: если часы вышли другими, чем обычно, это видно.
  const isTrimmed = clock && timeText(clock) !== timeText(clockFor(terms.pace))
  const call = () =>
    // Бот отвечает сразу, поэтому ждём его за доской и в партии по дню на ход.
    void wait.start(t('Зовём {foe}', { foe: bot.username }), () =>
      makeOffer(id, gameBody(terms, rank, clock), true),
    )
  return (
    <Panel
      label={t('Партия с ботом')}
      title={bot.username}
      about={t('Бот, {rank}', { rank: rankText(bot.ranking) })}
      photo={bot['icon-url'] ?? ''}
      wait={wait}
      buttons={
        <Button variant="primary" wide disabled={isOffline || wait.isBusy} onClick={call}>
          {t('Сыграть с ботом')}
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
      {clock && isTrimmed && (
        <p className={styles['clock']}>{t('Часы: {time}', { time: timeText(clock) })}</p>
      )}
    </Panel>
  )
}
