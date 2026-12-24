// Общий журнал в памяти: для проверок.
import type { Change, Ledger } from '../../apps/server/src/cloud/ledger.ts'

export class MemoryLedger implements Ledger {
  readonly log: Change[] = []
  private saved: Change | null = null
  private readonly companies = new Map<string, string>()

  async snapshot() {
    return this.saved
  }
  async keepSnapshot(snapshot: Change) {
    this.saved = snapshot
  }
  async look(seq: number, instance: string, company: string | null) {
    if (company !== null) this.companies.set(instance, company)
    const others = [...this.companies].filter(([id]) => id !== instance).map(([, one]) => one)
    return { changes: this.log.filter((change) => change.seq > seq), others }
  }
  async append(change: Change) {
    if (this.log.some(({ seq }) => seq === change.seq)) return false
    this.log.push(change)
    return true
  }
}
