// Общий журнал: по нему копии сервера узнают об изменениях друг друга.

export interface Change {
  /** Номер по порядку, без пропусков. */
  seq: number
  data: Uint8Array
}

export interface Look {
  changes: Change[]
  /** Кто смотрит партии через другие копии. */
  others: string[]
}

export interface Ledger {
  /** Последний снимок базы. null: сервер запускают впервые. */
  snapshot(): Promise<Change | null>
  /** Снимок заменяет прежние, а журнал до него больше не нужен новым копиям. */
  keepSnapshot(snapshot: Change): Promise<void>
  /** Что изменилось после seq. company: кого показать остальным, null, если повторять незачем. */
  look(seq: number, instance: string, company: string | null): Promise<Look>
  /** false: этот номер уже занял другой. */
  append(change: Change): Promise<boolean>
}
