// Одно занятие за столом: доска, лист и то, что на нём происходит по порядку.
// Человек ушёл: всё, что ждало хода, кнопки или паузы, прерывается, и сценарий занятия дальше не идёт.
import type { PersonId } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import type { ReactNode } from 'react'
import { createStore } from 'zustand'
import { chime, knock } from '../model/index.ts'
import { prefersCalm } from '../platform/index.ts'
import { TableController } from './TableController.ts'

/** Что нажали: главную кнопку, запасную, номер варианта или своё имя из подвала листа. */
export type Choice = 'go' | 'alt' | number | (string & {})

/** Все строки приходят уже переведёнными. */
export interface SheetContent {
  steps?: { at: number; count: number }
  /** Кто ведёт. warning стоит под именем красным. */
  mentor?: { who: PersonId; warning?: string }
  /** Рядом с учителем: камень с номером урока. */
  top?: ReactNode
  title?: string
  body?: string
  note?: string
  tone?: 'ok' | 'bad'
  /** Что сделать сейчас и каким камнем. */
  act?: string
  stone?: Color
  options?: readonly string[]
  foot?: (choose: (choice: Choice) => void) => ReactNode
  alt?: string
  go?: string
  /** Кнопки видны всегда, даже если лист прокручен. Со строкой шагов это и так. */
  pinned?: boolean
}
interface DeskState {
  content: SheetContent
  /** Сколько раз качнуть строку с заданием и поздравить. */
  shakes: number
  cheers: number
}

export class Desk {
  readonly table: TableController
  readonly signal: AbortSignal
  readonly state = createStore<DeskState>(() => ({ content: {}, shakes: 0, cheers: 0 }))
  private readonly stop = new AbortController()
  private answer: ((choice: Choice) => void) | null = null

  constructor() {
    this.signal = this.stop.signal
    this.table = new TableController(this.signal)
  }

  async run(scenario: (desk: Desk) => Promise<void>): Promise<void> {
    try {
      await scenario(this)
    } catch (error) {
      if (!this.signal.aborted) throw error
    }
  }
  leave(): void {
    this.stop.abort()
  }

  /** Пишет на листе и не ждёт ответа. */
  say(content: SheetContent): void {
    this.answer = null
    this.state.setState({ content })
  }
  /** Пишет на листе и ждёт, что нажмут. */
  ask(content: SheetContent): Promise<Choice> {
    this.signal.throwIfAborted()
    this.say(content)
    return this.wait((done) => {
      this.answer = done
    })
  }
  /** Пишет на листе и ждёт кнопку или пункт на доске. */
  async askOrPoint(content: SheetContent): Promise<Choice | { point: Point }> {
    const pressed = new AbortController()
    const tapped = this.table.askMove(null, pressed.signal).then((point) => ({ point }))
    // Нажали кнопку: доску больше не ждём, и это не ошибка.
    tapped.catch(() => {})
    try {
      return await Promise.race([this.ask(content), tapped])
    } finally {
      pressed.abort()
    }
  }
  readonly choose = (choice: Choice): void => this.answer?.(choice)

  sleep(ms: number): Promise<void> {
    return this.wait((done) => void setTimeout(done, ms))
  }
  private wait<T>(start: (done: (value: T) => void) => void): Promise<T> {
    return new Promise((resolve, reject) => {
      const give = () => reject(this.signal.reason as Error)
      if (this.signal.aborted) return give()
      this.signal.addEventListener('abort', give, { once: true })
      start((value) => {
        this.signal.removeEventListener('abort', give)
        resolve(value)
      })
    })
  }

  /** Щелчок мимо: не молчим. */
  nope(): void {
    knock(0.2)
    if (!prefersCalm()) this.state.setState(({ shakes }) => ({ shakes: shakes + 1 }))
  }
  /** Победа: мелодия и горсть камней над столом. */
  cheer(): void {
    chime()
    if (!prefersCalm()) this.state.setState(({ cheers }) => ({ cheers: cheers + 1 }))
  }
}
