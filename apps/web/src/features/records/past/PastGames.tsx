// Законченные партии на OGS и Fox: сразу свои, чужие по нику или ссылке, если попросят.
import { otherColor } from '@tropa/go'
import { i18n, useI18n } from '@tropa/i18n'
import type { Words } from '@tropa/protocol'
import { Button, cx, NoteBox, Photo, StoneDot, TextInput } from '@tropa/ui'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { phraseText, rankText } from '../../../model/index.ts'
import { type Form, formOf, sideOf } from './form.ts'
import type { PastGame, PastServer } from './past-game.ts'
import { DAY, type Past, pasts } from './past.ts'
import { togglePin, usePins } from './pins.ts'
import styles from './PastGames.module.css'
import { gameIn, isOddLink, openLink } from './links.ts'

export interface PastGamesProps {
  from: PastServer
  /** Ник вошедшего. Пустой: гость. */
  own: string
  /** Его номер там: по нему партии находятся всегда, а по нику не всегда. */
  id?: number | undefined
  /** Кто вошёл и кнопка «Выйти». */
  account?: ReactNode
}
export function PastGames({ from, own, id, account }: PastGamesProps) {
  const { t } = useI18n()
  const past = pasts[from]
  const { asked, found, busy, flaw } = useStore(past.state)
  const [isOther, setOther] = useState(!!asked && asked !== own)
  const isSearch = isOther || !own
  const needsOwn = !isSearch && asked !== own && !busy && !flaw
  useEffect(() => {
    if (needsOwn) void past.find(own, id)
  }, [past, own, id, needsOwn])
  // Вошли, вышли или сменили список: прежняя ошибка уже не о том.
  useEffect(() => () => past.state.setState({ flaw: '' }), [past, own, isSearch])
  // Вернулись из партии: список на месте, новые партии подставятся сами.
  useEffect(() => void past.refresh(), [past])
  const whose = isSearch
    ? found && asked !== own
      ? t('Партии: {who}', { who: found.name })
      : t('Чужие партии')
    : t('Мои партии')
  const isShown = !!found && (isSearch ? asked !== own : asked === own)
  return (
    <section className={styles['card']} aria-label={t('Законченные партии')}>
      <header>
        <h2>{own ? whose : isShown ? whose : t('Посмотреть партии')}</h2>
        {!isSearch && account}
        {own && (
          <Button onClick={() => setOther(!isOther)}>{isOther ? t('Мои партии') : t('Чужие партии')}</Button>
        )}
      </header>
      {isSearch && <Search from={from} past={past} isBusy={!!busy} />}
      {isSearch && <Pins from={from} onFind={(name) => void past.find(name)} />}
      {flaw && (
        <NoteBox small role="alert">
          {flaw}
        </NoteBox>
      )}
      {isShown ? (
        <>
          <Player past={past} from={from} isOther={isSearch} />
          <List past={past} />
        </>
      ) : (
        busy === 'list' && <p className={styles['empty']}>{t('Загружаем партии…')}</p>
      )}
      {!isShown && !busy && flaw && !isSearch && (
        <Button onClick={() => void past.find(own, id)}>{t('Попробовать ещё раз')}</Button>
      )}
    </section>
  )
}

function Search({ from, past, isBusy }: { from: PastServer; past: Past; isBusy: boolean }) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null)
  const find = () => {
    const wanted = text.trim()
    if (!wanted) return field.current!.focus()
    const id = gameIn(from, wanted)
    if (id) return void past.work('link', () => openLink(from, id))
    if (isOddLink(wanted)) return past.state.setState({ flaw: t('В этой ссылке нет партии.') })
    void past.find(wanted)
  }
  return (
    <form
      className={styles['search']}
      onSubmit={(event) => {
        event.preventDefault()
        find()
      }}
    >
      <TextInput
        ref={field}
        aria-label={t('Ник или ссылка на партию')}
        placeholder={t('Ник или ссылка на партию')}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={300}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" disabled={isBusy}>
        {t('Показать')}
      </Button>
    </form>
  )
}

/** Столько партий и так видно в списке: считать нечего. */
const FEW = 5
/** Чьи партии на экране: как играет в последнее время, а у чужих ещё кнопка, чтобы не набирать ник снова. */
function Player({ past, from, isOther }: { past: Past; from: PastServer; isOther: boolean }) {
  const { t } = useI18n()
  const found = useStore(past.state, (state) => state.found)
  const pins = usePins(from)
  if (!found) return null
  const { name, games } = found
  const form = formOf(games, name)
  const words = [
    isOther && form ? rankText(form.rank) : '',
    form && form.won + form.lost >= FEW ? formText(form) : '',
  ].filter(Boolean)
  if (!words.length && !isOther) return null
  return (
    <div className={styles['form']}>
      <span>{words.join(' · ')}</span>
      {isOther && name && (
        <button type="button" className={styles['pin']} onClick={() => togglePin(from, name)}>
          {pins.includes(name) ? t('Открепить') : t('Закрепить')}
        </button>
      )}
    </div>
  )
}

/** Серия заметна с трёх партий. */
const SERIES = 3
function formText({ won, lost, streak, isWinning }: Form): string {
  const { t } = i18n.now
  const wins = t('{n} победа|{n} победы|{n} побед', { n: won })
  const losses = t('{n} поражение|{n} поражения|{n} поражений', { n: lost })
  const series = isWinning
    ? t('{n} победа подряд|{n} победы подряд|{n} побед подряд', { n: streak })
    : t('{n} поражение подряд|{n} поражения подряд|{n} поражений подряд', { n: streak })
  return [
    t('Последние {n}: {a}, {b}', { n: won + lost, a: wins, b: losses }),
    ...(streak >= SERIES ? [series] : []),
  ].join(' · ')
}

/** Закреплённые ники: одно нажатие, и партии на экране. */
function Pins({ from, onFind }: { from: PastServer; onFind(name: string): void }) {
  const { t } = useI18n()
  const pins = usePins(from)
  if (!pins.length) return null
  return (
    <p className={styles['pins']} role="group" aria-label={t('Закреплённые игроки')}>
      {pins.map((name) => (
        <button key={name} type="button" onClick={() => onFind(name)}>
          {name}
        </button>
      ))}
    </p>
  )
}

function List({ past }: { past: Past }) {
  const { t } = useI18n()
  const { found, shown, busy } = useStore(past.state)
  if (!found) return null
  const games = found.games.slice(0, shown)
  if (!games.length)
    return (
      <p className={styles['empty']}>
        {t('Законченных партий пока нет. Как только сыграете, они появятся здесь.')}
      </p>
    )
  return (
    <>
      <ul>
        {games.map((game) => (
          <li key={game.id}>
            <Row
              game={game}
              of={found.name}
              isOpening={busy === game.id}
              onOpen={() => void past.open(game)}
            />
          </li>
        ))}
      </ul>
      {(found.more || found.games.length > shown) && (
        <Button disabled={!!busy} onClick={() => void past.more()}>
          {busy === 'list' ? t('Загружаем…') : t('Показать ещё')}
        </Button>
      )}
    </>
  )
}

/** Победа это или поражение, уже сказано рядом: остаётся, как именно. */
function howText(result: Words): string {
  if (typeof result === 'string') return phraseText(result)
  const { t: key, v } = result
  const { t, num } = i18n.now

  if (key === '{foe} сдаётся') return t('сдача')
  if (key.endsWith(' по времени')) return t('по времени')
  if (/^(Чёрные|Белые) выиграли/.test(key)) return v ? t('разница {k}', { k: num(Number(v['k'])) }) : ''
  return phraseText(result)
}

interface RowProps {
  game: PastGame
  /** Чьими глазами смотрим: от этого зависит, победа это или поражение. */
  of: string
  isOpening: boolean
  onOpen(): void
}
function Row({ game, of, isOpening, onOpen }: RowProps) {
  const { t } = useI18n()
  const { date } = useI18n()
  const { players, n, count, at, result, winner } = game
  const me = sideOf(game, of)
  const foe = players[otherColor(me)]
  const outcome = !winner ? t('Без победителя') : winner === me ? t('Победа') : t('Поражение')
  return (
    <button type="button" className={styles['row']} aria-busy={isOpening} onClick={onOpen}>
      <span className={styles['face']}>
        <Photo src={foe.icon} name={foe.name} />
        <StoneDot color={otherColor(me)} />
      </span>
      <span className={styles['foe']}>
        <b>{foe.name}</b>
        <small>{rankText(foe.rank)}</small>
      </span>
      <span className={styles['sum']}>
        <b className={cx(winner && styles[winner === me ? 'won' : 'lost'])}>
          {isOpening ? t('Открываем…') : outcome}
        </b>
        <small>{howText(result)}</small>
      </span>
      <span className={styles['when']}>
        <b>{`${n}×${n}`}</b>
        <small>
          {[at ? date(at, DAY) : '', count ? t('{n} ход|{n} хода|{n} ходов', { n: count }) : '']
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
    </button>
  )
}
