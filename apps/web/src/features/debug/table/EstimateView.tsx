import { Soft } from '../parts.tsx'
import type { Estimate } from './engine.ts'
import { colorName } from './names.ts'

const number = (value: number) => value.toLocaleString('ru', { maximumFractionDigits: 1 })

/** Счёт, если остановиться сейчас. */
export function EstimateView({ estimate, isOver }: { estimate: Estimate | null; isOver: boolean }) {
  if (isOver) return <Soft>Партия окончена.</Soft>
  if (!estimate) return <Soft>Считаю…</Soft>
  const { lead, score, dead, open, sure } = estimate
  const leader = lead > 0 ? 'B' : 'W'
  return (
    <>
      <b>{lead ? `Впереди ${colorName(leader)} на ${number(Math.abs(lead))}` : 'Поровну'}</b>
      <Soft>
        Спорных пунктов {open}, мёртвых камней {dead.length}.{' '}
        {sure ? 'Можно считать.' : 'Точно считать рано.'}
      </Soft>
      {open < score.territory.B.length + score.territory.W.length && (
        <Soft>
          Если остановиться сейчас: чёрные {number(score.B.all)} (земля {score.B.land}, камни {score.B.st}),
          белые {number(score.W.all)} (земля {score.W.land}, камни {score.W.st}, коми {number(score.W.komi)}).
        </Soft>
      )}
    </>
  )
}
