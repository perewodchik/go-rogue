// Ответы и события ждут, пока запись не сохранят в общем журнале. Не сохранили: их как не было.
export class Gate {
  private waiting: (() => void)[] | null = null

  hold(): void {
    this.waiting = []
  }
  pass(send: () => void): void {
    if (this.waiting) this.waiting.push(send)
    else send()
  }
  release(): void {
    const ready = this.waiting ?? []
    this.waiting = null
    for (const send of ready) send()
  }
  drop(): void {
    this.waiting = null
  }
}
