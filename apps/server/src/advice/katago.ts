// Процесс KataGo: вопросы и ответы по строке JSON. Запускается с первым вопросом, без дела засыпает.
import { type ChildProcess, spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import type { Advice, AdvicePosition } from '@tropa/protocol'
import type { KatagoFiles } from './places.ts'
import { type Answer, queryOf, toAdvice } from './query.ts'

const IDLE = 10 * 60e3
/** Первый ответ ждёт загрузки сети, а на новом компьютере ещё и подготовки видеокарты. */
const PATIENCE = 90e3

interface Waiting {
  size: number
  resolve(advice: Advice): void
  reject(error: Error): void
  timer: NodeJS.Timeout
}

export class Katago {
  private readonly files: KatagoFiles
  private child: ChildProcess | null = null
  private readonly waiting = new Map<string, Waiting>()
  private count = 0
  private idle: NodeJS.Timeout | undefined

  constructor(files: KatagoFiles) {
    this.files = files
  }

  /** Сколько позиций ещё ждёт ответа. */
  get busy(): number {
    return this.waiting.size
  }

  wake(): void {
    clearTimeout(this.idle)
    this.idle = setTimeout(() => this.stop(), IDLE)
    this.idle.unref()
    this.child ??= this.start()
  }

  ask(position: AdvicePosition, visits: number): Promise<Advice> {
    this.wake()
    const id = String(++this.count)
    return new Promise((done, fail) => {
      const timer = setTimeout(() => this.finish(id)?.reject(new Error('KataGo не ответил')), PATIENCE)
      timer.unref()
      this.waiting.set(id, { size: position.size, resolve: done, reject: fail, timer })
      this.child!.stdin!.write(`${JSON.stringify(queryOf(id, position, visits))}\n`)
    })
  }

  stop(): void {
    clearTimeout(this.idle)
    this.child?.kill()
    this.child = null
  }

  private start(): ChildProcess {
    const { program, model } = this.files
    const config = resolve(import.meta.dirname, 'katago.cfg')
    // Обёртку на JavaScript запускает Node: Windows не считает такой файл программой.
    const [command, first] = /\.m?js$/.test(program) ? [process.execPath, [program]] : [program, []]
    const child = spawn(command, [...first, 'analysis', '-config', config, '-model', model], {
      stdio: ['pipe', 'pipe', 'ignore'],
    })
    createInterface({ input: child.stdout }).on('line', (line) => this.hear(line))
    // Если программа умерла, об этом скажет close: запись в закрытый канал сама по себе не беда.
    child.stdin.on('error', () => {})
    child.on('error', (error) => this.lose(child, error))
    child.on('close', (code) => this.lose(child, new Error(`KataGo закрылся, код ${code}`)))
    return child
  }

  private hear(line: string): void {
    const answer = parse(line)
    const waiting = answer?.id ? this.finish(answer.id) : undefined
    if (!answer || !waiting) return
    if (answer.error || !answer.moveInfos) waiting.reject(new Error(answer.error ?? 'KataGo: пустой ответ'))
    else waiting.resolve(toAdvice(answer, waiting.size))
  }

  private finish(id: string): Waiting | undefined {
    const waiting = this.waiting.get(id)
    clearTimeout(waiting?.timer)
    this.waiting.delete(id)
    return waiting
  }

  private lose(child: ChildProcess, error: Error): void {
    // Старый процесс закрылся, когда новый уже работает.
    if (this.child && this.child !== child) return
    this.child = null
    for (const id of [...this.waiting.keys()]) this.finish(id)?.reject(error)
  }
}

function parse(line: string): Answer | null {
  try {
    return JSON.parse(line) as Answer
  } catch {
    return null
  }
}
