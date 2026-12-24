// Собрание задач Sensei's Library: позиции оттуда берут и задачи, и уроки.
import type { Point } from '@tropa/go'
import { readSenseis } from './sources.ts'

interface SenseisProblem {
  id: string
  topic: string
  source: string
  size: number
  black: string
  white: string
}
export interface CollectedProblem extends Omit<SenseisProblem, 'black' | 'white'> {
  black: Point[]
  white: Point[]
}

const points = (text: string): Point[] => (text ? text.split(' ') : [])

const collection = new Map(
  readSenseis<SenseisProblem[]>('problems').map((problem): [string, CollectedProblem] => [
    problem.id,
    { ...problem, black: points(problem.black), white: points(problem.white) },
  ]),
)

export function collected(id: string): CollectedProblem {
  const problem = collection.get(id)
  if (!problem) throw new Error(`Задачи ${id} нет в собрании`)
  return problem
}

/** Сколько всего задач собрано по темам. */
export function countTopics(): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const { topic } of collection.values()) counts[topic] = (counts[topic] ?? 0) + 1
  return counts
}
