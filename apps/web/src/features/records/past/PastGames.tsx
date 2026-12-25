import type { Color } from '@tropa/go'
import { useI18n } from '@tropa/i18n'
import { Button, Card, StoneDot, TextInput } from '@tropa/ui'
import { useId, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { rankText, sumText } from '../../../model/index.ts'
import type { PastGame, PastServer } from './past-game.ts'
import { DAY, pasts } from './past.ts'
import styles from './PastGames.module.css'

/** Законченные партии любого игрока Fox или OGS. own: ник вошедшего. */
export function PastGames({ from, own }: { from: PastServer; own: string }) {
  const { t } = useI18n()
  const past = pasts[from]
  const { found, shown, busy, flaw } = useStore(past.state)
  const games = found?.games.slice(0, shown) ?? []
  return (
    <Card className={styles['card']}>
      <header>
        <h2>{from === 'fox' ? t('Партии на Fox') : t('Партии на OGS')}</h2>
        <p>{t('Свои или любого игрока по нику. Партия откроется здесь, на доске.')}</p>
      </header>
      {/* Вошли позже, чем открыли вкладку: поле начинается заново с ником. */}
      <Search key={own} name={found?.name ?? own} isBusy={!!busy} onFind={(name) => void past.find(name)} />
      {flaw && <p role="alert">{flaw}</p>}
      {found && !games.length && <p>{t('Законченных партий у {who} нет.', { who: found.name })}</p>}
      {games.length > 0 && (
        <ul>
          {games.map((game) => (
            <li key={game.id}>
              <Row game={game} isOpening={busy === game.id} onOpen={() => void past.open(game)} />
            </li>
          ))}
        </ul>
      )}
      {found && (found.more || found.games.length > shown) && (
        <Button disabled={!!busy} onClick={() => void past.more()}>
          {busy === 'list' ? t('Загружаем партии') : t('Показать ещё')}
        </Button>
      )}
    </Card>
  )
}

interface SearchProps {
  name: string
  isBusy: boolean
  onFind(name: string): void
}
function Search({ name: known, isBusy, onFind }: SearchProps) {
  const { t } = useI18n()
  const id = useId()
  const [name, setName] = useState(known)
  const field = useRef<HTMLInputElement>(null)
  const find = () => (name.trim() ? onFind(name.trim()) : field.current!.focus())
  return (
    <form
      className={styles['search']}
      onSubmit={(event) => {
        event.preventDefault()
        find()
      }}
    >
      <label htmlFor={id}>{t('Ник игрока')}</label>
      <TextInput
        ref={field}
        id={id}
        autoComplete="off"
        spellCheck={false}
        maxLength={40}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={isBusy}>
        {t('Показать партии')}
      </Button>
    </form>
  )
}

function Row({ game, isOpening, onOpen }: { game: PastGame; isOpening: boolean; onOpen(): void }) {
  const { t, date } = useI18n()
  const { players, n, count, at, result } = game
  const player = (color: Color) => (
    <span className={styles['player']}>
      <StoneDot color={color} />
      <b>{players[color].name}</b>
      <small>{rankText(players[color].rank)}</small>
    </span>
  )
  const facts = [
    sumText({ sum: result }),
    `${n}×${n}`,
    count ? t('{n} ход|{n} хода|{n} ходов', { n: count }) : '',
    at ? date(at, DAY) : '',
  ]
  return (
    <button type="button" className={styles['row']} aria-busy={isOpening} onClick={onOpen}>
      {player('B')}
      {player('W')}
      <small>{isOpening ? t('Открываем…') : facts.filter(Boolean).join(' · ')}</small>
    </button>
  )
}
