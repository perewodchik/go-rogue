// Боты OGS с картинками. Сначала показаны близкие по силе.
import { i18n, useI18n } from '@tropa/i18n'
import { Button, Photo } from '@tropa/ui'
import { useState } from 'react'
import { rankText } from '../../../model/index.ts'
import { isOpen, takesSize } from '../core/bot-rules.ts'
import { useOgs } from '../core/session.ts'
import type { OgsBot } from '../core/types.ts'
import styles from './Bots.module.css'
import { NEWCOMER, SIZES } from './choice.ts'
import type { ListProps } from './target.ts'

const SHOWN = 8

const sizesText = (bot: OgsBot) => {
  const { t } = i18n.now
  const sizes = SIZES.filter((n) => takesSize(bot, n))
  return sizes.length === SIZES.length ? t('любая доска') : sizes.map((n) => `${n}×${n}`).join(', ')
}

export function Bots({ choice, onChoose }: ListProps) {
  const { t } = useI18n()
  const all = useOgs((state) => state.bots)
  const rank = useOgs(({ user }) => user?.rank ?? NEWCOMER)
  const [isWhole, setWhole] = useState(false)
  const chosen = choice.kind === 'bot' ? choice.id : null
  const gap = ({ ranking }: OgsBot) => Math.abs(ranking - rank)
  const near = Object.values(all)
    .filter((bot) => isOpen(bot, rank))
    .toSorted((a, b) => gap(a) - gap(b))
  if (!near.length) return null
  // Выбрали из полного списка и свернули его: выбранный остаётся на виду.
  const shown = isWhole ? near : near.filter(({ id }, i) => i < SHOWN || id === chosen)
  return (
    <section className={styles['bots']} aria-label={t('Боты')}>
      <header>
        <h2>{t('Боты')}</h2>
        {near.length > SHOWN && (
          <Button onClick={() => setWhole(!isWhole)}>
            {isWhole ? t('Близкие по силе') : t('Все {n}', { n: near.length })}
          </Button>
        )}
      </header>
      <div>
        {shown
          .toSorted((a, b) => a.ranking - b.ranking)
          .map((bot) => (
            <button
              key={bot.id}
              type="button"
              aria-pressed={bot.id === chosen}
              title={bot.username}
              onClick={() => onChoose({ kind: 'bot', id: bot.id })}
            >
              <Photo src={bot['icon-url']} name={bot.username} />
              <span>
                <b>{bot.username}</b>
                <small>{rankText(bot.ranking)}</small>
                <small>{sizesText(bot)}</small>
              </span>
            </button>
          ))}
      </div>
    </section>
  )
}
