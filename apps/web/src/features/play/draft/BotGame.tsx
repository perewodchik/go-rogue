// Соперники с тропы: слева все, справа выбранный и условия.
import { people, type PersonId, rivalLines } from '@tropa/content'
import { i18n } from '@tropa/i18n'
import { Bubble, Button, Chips, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useEffect, useRef } from 'react'
import { artUrl, getSaved, hasMet } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { chooseRival, setBot, useChoice, usualKomi } from './choice.ts'
import rail from './Rivals.module.css'
import styles from './Setup.module.css'
import { TermsForm } from './TermsForm.tsx'
import { equalRival, openingText, rivalsFor, strengthText } from './words.ts'

const colorOf = (who: PersonId) => ({ '--c': people[who].color }) as CSSProperties

export function BotGame() {
  const { rival: chosen, bot } = useChoice()
  const equal = equalRival(bot.size)
  const rival = chosen && hasMet(getSaved(), chosen) ? chosen : equal
  const komi = usualKomi(bot)
  const sit = () => {
    const { size, counting, handicap } = bot
    const color = bot.color === '?' ? (Math.random() < 0.5 ? 'B' : 'W') : bot.color
    open({ kind: 'free', terms: { rival, size, color, handicap, komi, counting } })
  }
  return (
    <div className={styles['hall']}>
      <Rivals chosen={rival} equal={equal} size={bot.size} />
      <section className={styles['card']} aria-label="Условия партии">
        <Figure who={rival} size={bot.size} />
        <div className={styles['terms']}>
          <TermsForm terms={bot} sizes={[9, 13]} onChange={setBot} />
          <p className={styles['opening']}>{openingText(bot, komi)}</p>
        </div>
        <div className={styles['foot']}>
          <Button variant="primary" wide onClick={sit}>
            Сесть за доску
          </Button>
        </div>
      </section>
    </div>
  )
}

function Figure({ who, size }: { who: PersonId; size: number }) {
  const { t } = i18n.now
  const { name, role, style } = people[who]
  const played = getSaved().games.filter(({ foe, won }) => foe === who && typeof won === 'boolean')
  const wins = played.filter(({ won }) => won).length
  return (
    <div className={styles['figure']} style={colorOf(who)}>
      <img src={artUrl(who)} alt="" />
      <div>
        <h2>{t(name)}</h2>
        <p>
          {t(role)}
          <span>{t(style)}</span>
        </p>
        <Chips items={[strengthText(who, size), played.length ? `Побед ${wins} из ${played.length}` : '']} />
      </div>
      <Bubble className={styles['bubble']}>{t(rivalLines[who]?.greet[0] ?? 'Прошу.')}</Bubble>
    </div>
  )
}

interface RivalsProps {
  chosen: PersonId
  equal: PersonId
  size: number
}
function Rivals({ chosen, equal, size }: RivalsProps) {
  const list = useRef<HTMLDivElement>(null)
  // На телефоне соперники в одну строку: выбранный должен быть виден.
  useEffect(() => {
    const seat = list.current!.querySelector<HTMLElement>('[aria-checked=true]')!
    list.current!.scrollTo({ left: seat.offsetLeft - (list.current!.clientWidth - seat.offsetWidth) / 2 })
  }, [chosen])
  return (
    <div ref={list} className={rail['rivals']} role="radiogroup" aria-label="Соперник">
      {rivalsFor(size).map(({ who, isMet }) => (
        <button
          key={who}
          type="button"
          role="radio"
          aria-checked={who === chosen}
          disabled={!isMet}
          title={isMet ? undefined : 'Встретите на тропе'}
          className={cx(who === equal && rail['equal'])}
          style={colorOf(who)}
          onClick={() => chooseRival(who)}
        >
          <i>
            <img src={artUrl(who)} alt="" />
            {!isMet && <Icon name="lock" />}
          </i>
          <b>{i18n.now.t(people[who].name)}</b>
          <small>
            {who === equal
              ? 'по силам'
              : who === 'nao'
                ? 'сильнее'
                : isMet
                  ? strengthText(who, size)
                  : 'на тропе'}
          </small>
        </button>
      ))}
    </div>
  )
}
