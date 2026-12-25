// Почта Fox в памяти: для проверок. Ведёт себя как neon-mail.ts.
import { type FoxHold, type FoxMail, type FoxState, SILENCE } from '../../apps/server/src/cloud/fox/mail.ts'

interface Row {
  holder: string
  box: string | null
  view: string | null
  seen: number
  till: number
}

export class MemoryFoxMail implements FoxMail {
  readonly rows = new Map<string, Row>()
  letters: { no: number; to: string; letter: string }[] = []
  /** Всё, что когда-либо лежало в базе: проверяем, что пароля там нет. */
  readonly written: string[] = []
  /** Сколько раз спрашивали. */
  asked = 0
  private no = 0

  async claim(browser: string, holder: string): Promise<FoxHold> {
    this.asked++
    const now = Date.now()
    let row = this.rows.get(browser)
    if (!row) this.rows.set(browser, (row = { holder, box: null, view: null, seen: now, till: now }))
    else if (!row.holder || row.seen < now - SILENCE * 1000) Object.assign(row, { holder, seen: now })
    return { isMine: row.holder === holder, box: row.till > now ? row.box : null, view: row.view }
  }
  async tend(browser: string, holder: string, state: FoxState | null): Promise<string[] | null> {
    this.asked++
    const row = this.rows.get(browser)
    if (row?.holder !== holder) return null
    if (state) this.keep(row, state)
    const mine = this.letters.filter(({ to }) => to === browser)
    this.letters = this.letters.filter(({ to }) => to !== browser)
    return mine.map(({ letter }) => letter)
  }
  private keep(row: Row, { box, view, life }: FoxState): void {
    const now = Date.now()
    this.written.push(box ?? '', view)
    Object.assign(row, { box, view, seen: now, till: now + life * 1000 })
  }
  async release(browser: string, holder: string, state: FoxState): Promise<void> {
    const row = this.rows.get(browser)
    if (row?.holder !== holder) return
    this.keep(row, state)
    row.holder = ''
  }
  async drop(browser: string): Promise<void> {
    this.rows.delete(browser)
    this.letters = this.letters.filter(({ to }) => to !== browser)
  }
  async post(browser: string, letter: string): Promise<number | null> {
    return this.rows.has(browser) ? this.put(browser, letter) : null
  }
  private put(to: string, letter: string): number {
    this.written.push(letter)
    this.letters.push({ no: ++this.no, to, letter })
    return this.no
  }
  async withdraw(no: number): Promise<boolean> {
    const count = this.letters.length
    this.letters = this.letters.filter((one) => one.no !== no)
    return this.letters.length < count
  }
  async answer(to: string, letter: string): Promise<void> {
    this.put(to, letter)
  }
  async takeAnswer(to: string): Promise<string | null> {
    const found = this.letters.find((one) => one.to === to)
    this.letters = this.letters.filter((one) => one !== found)
    return found?.letter ?? null
  }
  async sweep(): Promise<void> {}
}
