// Одно занятие за столом: доска, лист и то, что на нём происходит по порядку.
// Человек ушёл: всё, что ждало хода, кнопки или паузы, прерывается, и сценарий занятия дальше не идёт.
import type { PersonId } from '@tropa/content'
import type { Color, Point } from '@tropa/go'
import type { IconName } from '@tropa/ui'
import type { ReactNode } from 'react'
import { createStore } from 'zustand'
import { chime, knock } from '../model/index.ts'
import { prefersCalm } from '../platform/index.ts'
import type { MatchInsight } from './insight.ts'
import { TableController } from './TableController.ts'

/** Что нажали: главную кнопку, запасную, номер варианта или своё имя из подвала листа. */
export type Choice = 'go' | 'alt' | number | (string & {})

/** Все строки приходят уже переведёнными. */
export interface SheetContent {
  /** solved: какие шаги уже решены, у них галочка. */
  steps?: { at: number; count: number; number?: number; solved?: readonly number[] }
  /** Кто ведёт. */
  mentor?: { who: PersonId }
  /** Красным над заголовком: рядом с именем учителя на телефоне стоят шаги. */
  warning?: string
  /** Рядом с учителем: камень с номером урока. */
  top?: ReactNode
  /** Картинка над заголовком. */
  picture?: ReactNode
  title?: string
  /** Чему научились: крупно, а заголовок над ним мелкий и с галочкой. */
  learned?: string
  body?: string
  note?: string
  tone?: 'ok' | 'bad'
  /** Что сделать сейчас и каким камнем. */
  act?: string
  stone?: Color
  options?: readonly string[]
  foot?: (choose: (choice: Choice) => void) => ReactNode
  /** Соперник уже есть на листе, например в табло: дощечка не нужна. */
  hasFoe?: boolean
  /** За столом партии: под доской, над кнопками. */
  after?: (choose: (choice: Choice) => void) => ReactNode
  alt?: string
  go?: string
  /** Главная кнопка ведёт дальше: на ней стрелка. */
  onward?: boolean
  /** Идёт показ: кнопки на своих местах, но пока не нажимаются. */
  isBusy?: boolean
  /** Ходы на доске можно листать: сюда же приходят стрелки клавиатуры. */
  turn?: ((by: 1 | -1) => void) | undefined
  /** Негромкие ссылки над кнопками. */
  links?: readonly { choice: string; label: string; icon: IconName }[]
  /** Кнопки видны всегда, даже если лист прокручен. Со строкой шагов это и так. */
  pinned?: boolean
}
interface DeskState {
  content: SheetContent
  /** Сколько раз качнуть строку с заданием и поздравить. */
  shakes: number
  cheers: number
  /** Перейти к шагу, до которого уже дошли. reach: самый дальний. Нет поля: здесь по шагам не ходят. */
  walk?: { reach: number; go(step: number): void }
}

/** Верный ответ на то, о чём сейчас спрашивают. Видит его только панель разработчика. */
export interface RightAnswer {
  text: string
  give(): void
}

export class Desk {
  readonly table: TableController
  signal: AbortSignal
  readonly state = createStore<DeskState>(() => ({ content: {}, shakes: 0, cheers: 0 }))
  right: RightAnswer | null = null
  /** Партия изнутри. Есть, только пока играют с персонажем. */
  match: MatchInsight | null = null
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
      if (!this.stop.signal.aborted) throw error
    }
  }
  leave(): void {
    this.stop.abort()
  }
  /** Часть занятия, которую можно бросить, не вставая из-за стола. null: бросили. */
  async within<T>(drop: AbortSignal, run: () => Promise<T>): Promise<T | null> {
    const whole = this.stop.signal
    this.signal = this.table.signal = AbortSignal.any([whole, drop])
    try {
      return await run()
    } catch (error) {
      whole.throwIfAborted()
      if (!drop.aborted) throw error
      return null
    } finally {
      this.signal = this.table.signal = whole
    }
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
  async askOrPoint(content: SheetContent, signal = this.signal): Promise<Choice | { point: Point }> {
    const pressed = new AbortController()
    const tapped = this.table.askMove(null, pressed.signal).then((point) => ({ point }))
    // Нажали кнопку: доску больше не ждём, и это не ошибка.
    tapped.catch(() => {})
    try {
      return await Promise.race([this.ask(content), tapped, this.wait<never>(() => {}, signal)])
    } finally {
      pressed.abort()
    }
  }
  readonly choose = (choice: Choice): void => this.answer?.(choice)

  /** Ждёт ответа и помнит, какой из них верный. */
  async expecting<T>(right: RightAnswer, answer: Promise<T>): Promise<T> {
    this.right = right
    try {
      return await answer
    } finally {
      this.right = null
    }
  }
  sleep(ms: number, signal?: AbortSignal): Promise<void> {
    return this.wait((done) => void setTimeout(done, ms), signal)
  }
  /** Ждёт, пока не позовут done. signal прерывает раньше, чем встали из-за стола. */
  wait<T>(start: (done: (value: T) => void) => void, signal = this.signal): Promise<T> {
    return new Promise((resolve, reject) => {
      const give = () => reject(signal.reason as Error)
      if (signal.aborted) return give()
      signal.addEventListener('abort', give, { once: true })
      start((value) => {
        signal.removeEventListener('abort', give)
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
