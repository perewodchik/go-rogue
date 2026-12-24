import type { MatchFacts, MatchInsight, PlayOptions } from '../../../table/index.ts'
import { Act, Group, Pick, Row, Soft } from '../parts.tsx'
import { colorName } from './names.ts'
import styles from './table.module.css'

const ME = [
  ['hand', 'я'],
  ['style', 'движок'],
  ['deep', 'сильный движок'],
] as const satisfies [PlayOptions['me'], string][]
const FOE = [
  ['auto', 'сам'],
  ['step', 'с разрешения'],
  ['hand', 'я'],
] as const satisfies [PlayOptions['foe'], string][]
const PACE = [
  [null, 'обычно'],
  [100, '0,1 с'],
  [1000, '1 с'],
  [5000, '5 с'],
] as const satisfies [PlayOptions['ms'], string][]

/** Кто ходит, как быстро, куда отмотать и чем закончить. */
export function Controls({ match, facts }: { match: MatchInsight; facts: MatchFacts }) {
  const { options } = match
  const { at, length, turn, me, komi, handicap, board, isOver, help } = facts
  return (
    <Group title={`Ход ${at + 1}, ${colorName(turn)} (${turn === me ? 'вы' : 'соперник'})`}>
      <Soft>
        {board.size}×{board.size}, коми {komi}, фора {handicap}. Снято: чёрными {board.capturedBy('B')},
        белыми {board.capturedBy('W')}
      </Soft>
      <div className={styles['tape']}>
        <Act disabled={isOver || !at} aria-label="Ход назад" onClick={() => match.goTo(at - 1)}>
          ◀
        </Act>
        <input
          type="range"
          aria-label="Ход партии"
          min={0}
          max={length}
          value={at}
          disabled={isOver}
          onChange={({ target }) => match.goTo(Number(target.value))}
        />
        <Act disabled={isOver || at === length} aria-label="Ход вперёд" onClick={() => match.goTo(at + 1)}>
          ▶
        </Act>
      </div>
      <Pick title="За вас ходит" options={ME} value={options.me} onChange={(who) => match.set({ me: who })} />
      <Pick
        title="Соперник ходит"
        options={FOE}
        value={options.foe}
        onChange={(who) => match.set({ foe: who })}
      />
      <Pick title="Время на ход" options={PACE} value={options.ms} onChange={(ms) => match.set({ ms })} />
      <Row>
        <Act disabled={isOver} onClick={() => match.play(null)}>
          Пас за {turn === me ? 'себя' : 'соперника'}
        </Act>
        <Act disabled={isOver} onClick={() => match.finish('count')}>
          К подсчёту
        </Act>
        <Act disabled={isOver} onClick={() => match.finish('win')}>
          Победить
        </Act>
        <Act disabled={isOver} onClick={() => match.finish('lose')}>
          Проиграть
        </Act>
        {help && (
          <Act disabled={isOver} onClick={match.refill}>
            Вернуть помощь
          </Act>
        )}
      </Row>
    </Group>
  )
}
