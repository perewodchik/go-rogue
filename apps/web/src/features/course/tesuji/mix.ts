// «Всё вместе»: двенадцать позиций из всех занятий. Каждый день набор другой.
import type { Task } from './lesson.ts'
import { TESUJI } from './lessons/index.ts'

const COUNT = 12
export function tesujiMixFor(day: number): Task[] {
  return Array.from({ length: COUNT }, (_, i) => {
    // Занятия по кругу, чтобы соседние позиции были на разные темы.
    const { tricks, tasks } = TESUJI[(day + i) % TESUJI.length]!
    const all = [...tasks, ...tricks]
    return all[(day + Math.floor(i / TESUJI.length) * 3) % all.length]!
  })
}
