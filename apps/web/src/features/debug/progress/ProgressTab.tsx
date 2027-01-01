// Всё остальное, что помнит приложение: ошибки, незаконченные партии, запись целиком.
import { people, type PersonId } from '@tropa/content'
import { forgetMistakes, openGames, saveOpenGame, startOver, useSaved } from '../../../model/index.ts'
import { open } from '../../../nav/index.ts'
import { Act, Group, Row } from '../parts.tsx'
import { apply } from '../redraw.ts'
import { RawText } from './RawText.tsx'
import { Slots } from './Slots.tsx'

export function ProgressTab() {
  const state = useSaved()
  return (
    <>
      <Group title="Начать заново">
        <Row>
          <Act onClick={() => apply(() => startOver('blank', { keepHero: true }))}>С нуля</Act>
          <Act onClick={() => apply(() => startOver('sample', { keepHero: true }))}>
            С образца: середина района
          </Act>
        </Row>
      </Group>
      <Slots />
      <Group title={`Ошибки на повторение: ${state.fix.length}`}>
        <Row>
          <Act disabled={!state.fix.length} onClick={() => open({ kind: 'mistakes' })}>
            Решать
          </Act>
          <Act disabled={!state.fix.length} onClick={() => apply(forgetMistakes)}>
            Забыть все
          </Act>
          <Act onClick={() => open({ kind: 'mix' })}>Открыть разминку</Act>
        </Row>
      </Group>
      <WaitingGames />
      <RawText />
    </>
  )
}

function WaitingGames() {
  const games = openGames(useSaved())
  return (
    <Group title={`Незаконченные партии: ${games.length}`}>
      {games.map(({ D, log }) => (
        <Row key={D.id}>
          <span>
            {people[D.foe as PersonId].name}, ходов {log.length} ({D.id})
          </span>
          <Act onClick={() => open({ kind: 'resume', game: D.id })}>Открыть</Act>
          <Act onClick={() => apply(() => saveOpenGame(D.id, null))}>Убрать</Act>
        </Row>
      ))}
    </Group>
  )
}
