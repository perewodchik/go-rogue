// Соперники с тропы: слева все, справа выбранный и условия.
import { people, type PersonId, rivalLines } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Bubble, Button, Chips, cx, Icon } from '@tropa/ui'
import { type CSSProperties, useEffect, useRef } from 'react'
import { artUrl, getSaved, hasMet, notesOn } from '../../model/index.ts'
import { open } from '../../nav/index.ts'
import { chooseRival, setBot, useChoice, usualKomi } from './choice.ts'
import rail from './Rivals.module.css'
import styles from './Setup.module.css'
import { TermsForm } from './TermsForm.tsx'
import { equalRival, naoKyu, rivalsFor, strengthText } from './words.ts'

const SIZES = [9, 13, 19]

const colorOf = (who: PersonId) => ({ '--c': people[who].color }) as CSSProperties

export function BotGame() {
  const { t } = useI18n()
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
      <section className={styles['card']} aria-label={t('Условия партии')}>
        <Figure who={rival} size={bot.size} />
        <div className={styles['terms']}>
          <TermsForm
            terms={bot}
            sizes={SIZES}
            onChange={setBot}
            underBoard={<NotesByBoard who={rival} size={bot.size} />}
          />
        </div>
        <div className={styles['foot']}>
          <Button variant="primary" wide onClick={sit}>
            {t('Сесть за доску')}
          </Button>
        </div>
      </section>
    </div>
  )
}

/** Записки соперника стоят под досками, на которых он их отдаёт. */
function NotesByBoard({ who, size }: { who: PersonId; size: number }) {
  const { t } = useI18n()
  const boards = SIZES.map((on) => ({ on, ...notesOn(getSaved(), who, on) }))
  if (boards.every(({ all }) => !all.length)) return null
  return (
    <div className={styles['row']}>
      <span>{t('Записки')}</span>
      <div className={styles['notes']}>
        {boards.map(({ on, have, all }) => (
          <span
            key={on}
            className={cx(
              on === size && styles['current'],
              all.length > 0 && have.length === all.length && styles['whole'],
            )}
          >
            {all.length ? t('{k} из {n}', { k: have.length, n: all.length }) : '–'}
          </span>
        ))}
      </div>
    </div>
  )
}

function Figure({ who, size }: { who: PersonId; size: number }) {
  const { t } = useI18n()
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
        <Chips
          items={[
            strengthText(who, size),
            played.length ? t('Побед {w} из {all}', { w: wins, all: played.length }) : '',
          ]}
        />
      </div>
      <Bubble className={styles['bubble']}>{t(rivalLines[who]?.greet[0] ?? 'Прошу.')}</Bubble>
    </div>
  )
}

/** Сколько записок с этой доски соперник ещё не отдал. */
function NotesLeft({ who, size }: { who: PersonId; size: number }) {
  const { t } = useI18n()
  const { have, all } = notesOn(getSaved(), who, size)
  const left = all.length - have.length
  if (!left) return null
  const text = t('Не отдал {n} записку|Не отдал {n} записки|Не отдал {n} записок', { n: left })
  return (
    <em title={text} aria-label={text}>
      <Icon name="note" />
      {left}
    </em>
  )
}

/** Соперник, который подстраивается под игрока: своя карточка над всеми остальными. */
function Nao({ isChosen, size }: { isChosen: boolean; size: number }) {
  const { t } = useI18n()
  const { name, style } = people.nao
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      className={rail['nao']}
      style={colorOf('nao')}
      onClick={() => chooseRival('nao')}
    >
      <i>
        <img src={artUrl('nao')} alt="" />
      </i>
      <span>
        <b>{t(name)}</b>
        <small>{t(style)}</small>
      </span>
      <strong>{t('сейчас {k} кю', { k: naoKyu() })}</strong>
      <NotesLeft who="nao" size={size} />
    </button>
  )
}

interface RivalsProps {
  chosen: PersonId
  equal: PersonId
  size: number
}
function Rivals({ chosen, equal, size }: RivalsProps) {
  const { t } = useI18n()
  const list = useRef<HTMLDivElement>(null)
  const rivals = rivalsFor(size)
  // Сила Нао растёт вместе с игроком, в ряд от слабых к сильным он не встаёт.
  const isNaoMet = rivals.some(({ who, isMet }) => isMet && who === 'nao')
  // На телефоне соперники в одну строку: выбранный должен быть виден.
  useEffect(() => {
    const seat = list.current!.querySelector<HTMLElement>('[aria-checked=true]')
    if (seat)
      list.current!.scrollTo({ left: seat.offsetLeft - (list.current!.clientWidth - seat.offsetWidth) / 2 })
  }, [chosen])
  return (
    <div className={rail['hall']} role="radiogroup" aria-label={t('Соперник')}>
      {isNaoMet && <Nao isChosen={chosen === 'nao'} size={size} />}
      <div ref={list} className={rail['rivals']}>
        {rivals
          .filter(({ who }) => !isNaoMet || who !== 'nao')
          .map(({ who, isMet }) => (
            <button
              key={who}
              type="button"
              role="radio"
              aria-checked={who === chosen}
              disabled={!isMet}
              title={isMet ? undefined : t('Встретите на тропе')}
              className={cx(who === equal && rail['equal'])}
              style={colorOf(who)}
              onClick={() => chooseRival(who)}
            >
              <i>
                <img src={artUrl(who)} alt="" />
                {!isMet && <Icon name="lock" />}
              </i>
              <b>{t(people[who].name)}</b>
              <small>{who === equal ? t('по силам') : isMet ? strengthText(who, size) : t('на тропе')}</small>
              <NotesLeft who={who} size={size} />
            </button>
          ))}
      </div>
    </div>
  )
}
