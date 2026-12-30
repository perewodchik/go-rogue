import { people, type PersonId } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, NoteBox, Segmented } from '@tropa/ui'
import { create } from 'zustand'
import type { Arena } from '../core/arena.ts'
import { bots, ladder } from '../core/bots.ts'
import { useLedger } from '../core/ledger.ts'
import { everyPair, schedule } from '../core/schedule.ts'
import { useArenaState } from '../use-arena.ts'
import styles from './controls.module.css'
import { Roster } from './Roster.tsx'
import { SpeedChoice } from './SpeedChoice.tsx'

interface Choice {
  mode: 'all' | 'pair'
  /** Кто играет в турнире. */
  chosen: PersonId[]
  one: PersonId
  two: PersonId
  each: number
}
/** Помнится, пока открыто приложение. */
const useChoice = create<Choice>()(() => ({
  mode: 'pair',
  chosen: [...bots],
  one: ladder[0]!,
  two: ladder[1]!,
  each: 10,
}))
const EACH = [2, 10, 20, 50].map((value) => ({ value, label: `${value}` }))

/** Кого с кем посадить и сколько партий сыграть. */
export function Setup({ arena, size, onStart }: { arena: Arena; size: number; onStart(): void }) {
  const { t } = useI18n()
  const { mode, chosen, one, two, each } = useChoice()
  const { hasFailed } = useArenaState(arena)
  const pairs = mode === 'all' ? everyPair(chosen) : [[one, two] as const]
  const start = () => {
    const played = useLedger.getState().games.filter((game) => game.size === size)
    void arena.start(schedule(pairs, each, played), size)
    onStart()
  }
  return (
    <div className={styles['controls']}>
      <Segmented
        label={t('Кого с кем')}
        width="equal"
        value={mode}
        onChange={(mode) => useChoice.setState({ mode })}
        options={[
          { value: 'pair', label: t('Одна пара') },
          { value: 'all', label: t('Турнир') },
        ]}
      />
      {mode === 'all' ? (
        <Roster chosen={chosen} onChange={(chosen) => useChoice.setState({ chosen })} />
      ) : (
        <div className={styles['pair']}>
          <Pick label={t('Первый')} value={one} not={two} onPick={(one) => useChoice.setState({ one })} />
          <Pick label={t('Второй')} value={two} not={one} onPick={(two) => useChoice.setState({ two })} />
        </div>
      )}
      <div className={styles['row']}>
        <span>{mode === 'all' ? t('Партий у каждой пары') : t('Партий')}</span>
        <Segmented
          label={t('Партий')}
          width="fill"
          options={EACH}
          value={each}
          onChange={(each) => useChoice.setState({ each })}
        />
      </div>
      <SpeedChoice arena={arena} />
      {hasFailed && <NoteBox tone="bad">{t('Счёт прервался. Попробуйте начать ещё раз.')}</NoteBox>}
      <Button variant="primary" wide disabled={!pairs.length} onClick={start}>
        {pairs.length
          ? t('Начать: {n} партия|Начать: {n} партии|Начать: {n} партий', { n: pairs.length * each })
          : t('Выберите хотя бы двух')}
      </Button>
    </div>
  )
}

interface PickProps {
  label: string
  value: PersonId
  /** Сам с собой никто не играет. */
  not: PersonId
  onPick(id: PersonId): void
}
function Pick({ label, value, not, onPick }: PickProps) {
  const { t } = useI18n()
  return (
    <label className={styles['pick']}>
      <span>{label}</span>
      <select value={value} onChange={({ target }) => onPick(target.value as PersonId)}>
        {bots.map((id) => (
          <option key={id} value={id} disabled={id === not}>
            {t(people[id].name)}
          </option>
        ))}
      </select>
    </label>
  )
}
