// До партии с персонажем (этап 6) движок больше никто не зовёт, а сценарий запуска должен видеть, что он жив.
import { STYLES } from '@tropa/engine'
import { Board } from '@tropa/go'
import { getEngine } from '../model/index.ts'

export async function probeEngine(root: HTMLElement): Promise<void> {
  const engine = await getEngine()
  const board = new Board(9)
  const { point } = await engine.move({ board, color: 'B', komi: 0.5, style: STYLES.mika, ms: 1400 })
  root.dataset['engine'] = `${__AS_FILE__ ? 'inline' : 'worker'} ${point?.length}`
}
