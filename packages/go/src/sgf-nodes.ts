// Разбор текста SGF на узлы. Берёт основную линию, ветки и пояснения вне узлов пропускает.
export type SgfNode = Record<string, string[] | undefined>

class Reader {
  private readonly text: string
  private at = 0

  constructor(text: string) {
    this.text = text
  }

  get done(): boolean {
    return this.at >= this.text.length
  }
  get char(): string {
    return this.text[this.at] ?? ''
  }
  next(): string {
    return this.text[this.at++] ?? ''
  }

  /** Имя свойства. Старые файлы пишут его целиком, «Black», поэтому берём только большие буквы. */
  name(): string {
    let name = ''
    while (/[A-Za-z]/.test(this.char)) {
      const letter = this.next()
      if (/[A-Z]/.test(letter)) name += letter
    }
    return name
  }

  /** Значение в скобках, курсор стоит на «[». */
  value(): string {
    let value = ''
    this.next()
    while (!this.done && this.char !== ']') {
      if (this.char === '\\') this.next()
      value += this.next()
    }
    this.next()
    return value
  }

  values(): string[] {
    const values: string[] = []
    for (;;) {
      while (/\s/.test(this.char)) this.next()
      if (this.char !== '[') return values
      values.push(this.value())
    }
  }

  /** Пропускает ветку, её открывающая скобка уже прочитана. */
  skipBranch(): void {
    let depth = 1
    while (depth && !this.done) {
      if (this.char === '[') {
        this.value()
        continue
      }
      const char = this.next()
      if (char === '(') depth++
      if (char === ')') depth--
    }
  }
}

export function readNodes(text: string): SgfNode[] {
  const reader = new Reader(text)
  const nodes: SgfNode[] = []
  const closed: boolean[] = []
  let depth = 0
  while (!reader.done) {
    if (/[A-Za-z]/.test(reader.char) && nodes.length) {
      const name = reader.name()
      const node = nodes.at(-1)!
      node[name] = [...(node[name] ?? []), ...reader.values()]
      continue
    }
    const char = reader.next()
    if (char === ';') nodes.push({})
    // Первая ветка это сама партия, остальные мимо.
    if (char === '(' && closed[depth]) reader.skipBranch()
    else if (char === '(') closed[++depth] = false
    if (char === ')') {
      closed[--depth] = true
      if (depth <= 0) break
    }
  }
  return nodes
}
