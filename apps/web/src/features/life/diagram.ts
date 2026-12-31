import type { Diagram, LifeProblem } from '@tropa/content'

export const diagramOf = ({ black, white, target }: LifeProblem): Diagram => ({
  ...{ text: '', size: 19, black, white, moves: [], labels: {}, marks: [...(target ?? [])] },
  part: true,
})
