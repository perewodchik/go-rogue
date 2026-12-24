import type { Advice, AdvicePosition } from '@tropa/protocol'
import { Katago } from './katago.ts'
import type { KatagoFiles } from './places.ts'

/** Больше позиций сразу не берём: остальные подождут или обойдутся своим движком. */
const LONGEST_QUEUE = 600

/** Советы сильной программы. Нет её или сломалась: null, и приложение думает само. */
export class Advisor {
  private readonly katago: Katago | null
  private failures = 0

  constructor(files: KatagoFiles | null) {
    this.katago = files && new Katago(files)
  }

  async ask(positions: AdvicePosition[], visits: number): Promise<Advice[] | null> {
    const { katago } = this
    if (!katago || this.failures >= 3 || katago.busy + positions.length > LONGEST_QUEUE) return null
    katago.wake()
    try {
      const advice = await Promise.all(positions.map((position) => katago.ask(position, visits)))
      if (positions.length) this.failures = 0
      return advice
    } catch (error) {
      this.failures++
      console.error(new Date().toISOString(), 'KataGo:', error)
      return null
    }
  }

  stop(): void {
    this.katago?.stop()
  }
}
