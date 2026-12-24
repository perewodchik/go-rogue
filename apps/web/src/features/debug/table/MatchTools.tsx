import { people } from '@tropa/content'
import { useEffect, useState } from 'react'
import type { Overlay } from '../../../table/index.ts'
import type { Decision, MatchInsight, TableController } from '../../../table/index.ts'
import { Act, Flag, Group, Row, Soft } from '../parts.tsx'
import { Chances } from './Chances.tsx'
import { Controls } from './Controls.tsx'
import { Decisions } from './Decisions.tsx'
import { useBestMoves, useEstimate } from './engine.ts'
import { EstimateView } from './EstimateView.tsx'
import { colorName, nameOf, percent } from './names.ts'
import { type Candidates, CandidateList } from './CandidateList.tsx'

interface Views {
  count: boolean
  land: boolean
  best: boolean
  thoughts: boolean
}

/** Партия с персонажем: управление, счёт, лучшие ходы, решения соперника. */
export function MatchTools({ table, match }: { table: TableController; match: MatchInsight }) {
  const [views, setViews] = useState<Views>({ count: true, land: false, best: false, thoughts: false })
  const [chosen, setChosen] = useState<Decision | null>(null)
  const facts = match.read()
  const { board, turn, komi, rival, style, isOver } = facts
  const position = isOver ? null : { board, turn, komi }
  const estimate = useEstimate(views.count || views.land ? position : null)
  const best = useBestMoves(views.best ? position : null, 1500)
  const thought = chosen ?? facts.waiting ?? match.decisions.at(-1) ?? null
  const shown = views.thoughts ? thought : best
  useOverlay(table, shown?.candidates, views.land ? (estimate?.land ?? null) : null)
  const flag = (view: keyof Views, text: string) => (
    <Flag on={views[view]} onChange={(on) => setViews({ ...views, [view]: on })}>
      {text}
    </Flag>
  )
  return (
    <>
      <Controls match={match} facts={facts} />
      <Group title="Счёт">
        <Row>
          {flag('count', 'Считать самому')}
          {flag('land', 'Земля на доске')}
        </Row>
        {(views.count || views.land) && <EstimateView estimate={estimate} isOver={isOver} />}
        <Chances match={match} facts={facts} />
      </Group>
      <Group title={`Лучшие ходы: ${colorName(turn)}`} side={flag('best', 'Искать')}>
        {views.best && !isOver && (best ? <Best move={best} {...{ match, board }} /> : <Soft>Думаю…</Soft>)}
      </Group>
      <Group title={`Как решает ${people[rival].name}`} side={flag('thoughts', 'На доске')}>
        <Soft>
          До {style.visits} вариантов. Атари {style.atari}, разрезать {style.cut}, крепко {style.solid}, не
          лучший ход {percent(style.slack)}
        </Soft>
        {facts.waiting && (
          <Row>
            <Act main onClick={match.approve}>
              Разрешить {nameOf(facts.waiting.point, board.size)}
            </Act>
          </Row>
        )}
        <Decisions decisions={match.decisions} size={board.size} chosen={chosen} onChoose={setChosen} />
      </Group>
    </>
  )
}

function Best({
  move,
  match,
  board,
}: {
  move: Candidates & { win: number; visits: number }
  match: MatchInsight
  board: { size: number }
}) {
  return (
    <>
      <Soft>
        Шанс {percent(move.win)}, вариантов {move.visits}. Нажмите на ход, чтобы сыграть.
      </Soft>
      <CandidateList candidates={move.candidates} size={board.size} onChoose={match.play} />
    </>
  )
}

/** Метки поверх партии: шансы ходов и чья земля. Панель закрыли: доска снова чистая. */
function useOverlay(
  table: TableController,
  candidates: Candidates['candidates'] = [],
  land: Overlay['land'],
) {
  const marks = candidates.map(({ point, win }) => ({
    point,
    kind: 'text' as const,
    text: String(Math.round(win * 100)),
  }))
  const key = JSON.stringify([marks, land])
  useEffect(() => {
    table.overlay({ marks, land })
    return () => table.overlay(null)
    // Панель рисует себя несколько раз в секунду, а доску трогаем, только когда меняется показанное.
  }, [table, key])
}
