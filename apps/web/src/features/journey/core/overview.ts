// Пути многих людей вместе: куда ходят чаще, где останавливаются и где ошибаются.
import type { VisitSteps } from '@tropa/protocol'
import { buildPath } from './path.ts'

export interface Count {
  name: string
  count: number
}
export interface Overview {
  moves: Count[]
  /** На чём закончился заход. */
  ends: Count[]
  /** Где больше всего ошибок. */
  hard: Count[]
}

function most(names: readonly string[], limit = 12): Count[] {
  const counts = new Map<string, number>()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export function overviewOf(visits: readonly VisitSteps[]): Overview {
  const paths = visits.map(({ steps }) => buildPath(steps)).filter((path) => path.length)
  return {
    moves: most(
      paths.flatMap((path) =>
        path
          .slice(1)
          .flatMap(({ title }, i) => (title === path[i]!.title ? [] : [`${path[i]!.title} → ${title}`])),
      ),
    ),
    ends: most(paths.map((path) => path.at(-1)!.title)),
    hard: most(
      paths
        .flat()
        .flatMap(({ title, steps }) =>
          steps.filter(({ name, data }) => name === 'answer' && !data!['ok']).map(() => title),
        ),
    ),
  }
}
