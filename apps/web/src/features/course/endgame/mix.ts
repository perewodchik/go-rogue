// «Всё вместе»: двенадцать позиций из всех занятий. Каждый день набор другой.
import type { Task } from './lesson.ts'
import { ENDGAME } from './lessons/index.ts'

const COUNT = 12
export const endgameMixFor = (day: number): Task[] =>
  Array.from({ length: COUNT }, (_, i) => {
    // Занятия по кругу, чтобы соседние позиции были на разные темы.
    const { tasks } = ENDGAME[(day + i) % ENDGAME.length]!
    return tasks[(day + Math.floor(i / ENDGAME.length) * 3) % tasks.length]!
  })
