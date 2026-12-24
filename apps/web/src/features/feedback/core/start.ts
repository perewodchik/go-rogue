import { accountReady, useAccount } from '../../../model/index.ts'
import { flush } from './delivery.ts'
import { restoreDraft } from './draft.ts'

/** Вспоминает черновик и досылает то, что не ушло. */
export function startFeedback(): void {
  void restoreDraft()
  void accountReady().then(flush)
  useAccount.subscribe(({ user }, before) => {
    if (user?.login !== before.user?.login) void flush()
  })
  addEventListener('online', () => void flush())
}
