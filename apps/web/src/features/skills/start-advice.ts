import { type AdviceAction } from '../../model/index.ts'
import { go, open } from '../../nav/index.ts'

/** Делает то, что советует «Сейчас полезнее всего». */
export function startAdvice(action: AdviceAction): void {
  switch (action.open) {
    case 'topic':
      return open({ kind: 'topic', topic: action.topic })
    case 'position':
      return open({ kind: 'position', index: action.index })
    case 'lesson':
      return open({ kind: 'step', step: action.id })
    default:
      return go({ screen: action.open })
  }
}
