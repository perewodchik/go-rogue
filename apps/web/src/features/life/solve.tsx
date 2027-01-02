// Одна задача за столом. Белые отвечают на любой ход: на верный самым упорным, на ошибку самым сильным.
// Ошибку можно доиграть или сразу начать заново: удачная попытка засчитана целиком.
import { type LifeAnswer, lifeAnswer, lifeMoves, type LifeProblem, type LifeTurn } from '@tropa/content'
import { type Move, type Point, replay } from '@tropa/go'
import { i18n } from '@tropa/i18n'
import type { ReactNode } from 'react'
import { type Choice, type Desk, marksOf, type SheetContent } from '../../table/index.ts'
import { Corner, type Help } from './Corner.tsx'
import { diagramOf } from './diagram.ts'
import { goalText, hintText, KO_MASTER, lostText, mentorOf, missedText, solvedText } from './words.ts'

/** Столько белые думают перед ответом: видно, что это их ход, а не часть вашего. */
const REPLY = 380

/** После стольких неудачных попыток предлагают подсказку, а за ней и решение. */
const PATIENCE = 5
/** Сколько раз ошиблись в задаче. Помнит, пока открыта страница: можно уйти к соседней и вернуться. */
const misses = new Map<LifeProblem, number>()

/** Что вышло из хода. isAside: он в стороне от боя, такой ответ заранее не посчитан. */
type Played = LifeAnswer & { isAside?: true }

/** Положение, к которому можно вернуться: какой узел и сколько ходов сделано. */
interface Stop {
  at: number
  count: number
}

/** Чем лист задачи отличается в сборнике и в практике на тропе. */
export interface Frame {
  /** Справа от имени: номер задачи. */
  number?: ReactNode
  /** Которая задача на тропе: полоса по верхнему краю листа. */
  steps?: NonNullable<SheetContent['steps']>
  /** Под последним словом: сколько решено. */
  foot(): ReactNode
}

export class LifeTable {
  private readonly desk: Desk
  private readonly problem: LifeProblem
  private readonly turns: readonly LifeTurn[]
  private readonly frame: Frame
  private moves: Move[] = []
  /** Последнее положение, где всё ещё верно. */
  private safe: Stop = { at: 0, count: 0 }
  private at = 0
  private isLost = false
  private isHinted = false
  /** Решили сами: готового решения не смотрели. Ошибки до этого не в счёт. */
  isOwn = true

  constructor(desk: Desk, problem: LifeProblem, turns: readonly LifeTurn[], frame: Frame) {
    this.desk = desk
    this.problem = problem
    this.turns = turns
    this.frame = frame
  }

  /** Решает до конца. Возвращает последний ответ: по нему видно, чем кончилось. */
  async solve(): Promise<LifeAnswer> {
    const { desk } = this
    const { t } = i18n.now
    desk.table.lay(diagramOf(this.problem))
    let note: Pick<SheetContent, 'note' | 'tone'> = {}
    for (;;) {
      const chosen = await this.ask({
        ...note,
        act: this.isLost ? t('Доиграйте или начните заново') : t('Ход чёрных'),
        stone: 'B',
        ...(this.isLost && { go: t('Заново') }),
      })
      if (chosen === 'go') {
        this.restart()
        note = {}
        continue
      }
      if (chosen === 'hint') {
        this.hint()
        note = { note: hintText(this.problem) }
        continue
      }
      if (typeof chosen !== 'object') return this.show()
      const done = await this.play(chosen.point)
      if (!done) continue
      if (done.good) {
        if (done.end) return done
        note = { note: t('Верно. Белые сопротивляются, продолжайте.'), tone: 'ok' }
        continue
      }
      if (done.end) {
        const wish = await this.tellLost(done)
        if (wish === 'show') return this.show()
        note = wish === 'hint' ? { note: hintText(this.problem) } : {}
        if (wish === 'hint') this.hint()
        else this.restart()
        continue
      }
      note = { note: missedText(this.missed(done)), tone: 'bad' }
    }
  }

  /** Ход чёрных и ответ белых. null: сюда нельзя. */
  private async play(point: Point): Promise<Played | null> {
    const { desk } = this
    const { table } = desk
    if (table.board.refusal('B', point)) {
      desk.nope()
      return null
    }
    const answer = this.answerTo(point)
    if (!answer.good && !this.isLost) {
      this.isLost = true
      misses.set(this.problem, (misses.get(this.problem) ?? 0) + 1)
    }
    await table.put(point, 'B')
    this.moves.push({ color: 'B', point })
    table.marks([{ point, kind: answer.good ? 'good' : 'cross' }])
    await this.reply(answer)
    if (answer.next !== undefined) this.at = answer.next
    if (answer.good) this.safe = { at: this.at, count: this.moves.length }
    this.showEyes(answer)
    return answer
  }

  private answerTo(point: Point): Played {
    const answer = lifeAnswer(this.turns[this.at]!, point)
    const after = this.desk.table.board.copy()
    after.play({ color: 'B', point })
    return answer.reply && after.refusal('W', answer.reply) ? { end: 'lost', isAside: true } : answer
  }

  private captured = 0
  private async reply({ reply }: LifeAnswer): Promise<void> {
    this.captured = 0
    if (!reply) return void this.moves.push({ color: 'W', point: null })
    await this.desk.sleep(REPLY)
    this.captured = await this.desk.table.put(reply, 'W')
    this.moves.push({ color: 'W', point: reply })
  }
  private showEyes({ eyes }: LifeAnswer): void {
    const { table } = this.desk
    if (!eyes) return
    const color = this.problem.goal === 'kill' ? 'W' : 'B'
    // В большой комнате хватит одной метки: глаз там всё равно будет.
    table.marks(
      eyes.map((room) => ({ point: room.find((point) => !table.at(point)) ?? room[0]!, kind: 'ring' })),
    )
    table.territory({ B: [], W: [], [color]: eyes.flat() })
  }

  /** Подсказка про первый ход: если уже ошиблись, задача встаёт в начало. */
  private hint(): void {
    this.isHinted = true
    if (this.isLost) this.restart()
  }
  /** Задача с самого начала. */
  private restart(): void {
    this.safe = { at: 0, count: 0 }
    this.back()
  }
  /** Возвращает доску туда, где ещё не ошиблись. */
  private back(): void {
    const { at, count } = this.safe
    this.at = at
    this.isLost = false
    this.moves = this.moves.slice(0, count)
    const last = this.moves.findLast(({ point }) => point)?.point ?? null
    const diagram = diagramOf(this.problem)
    this.desk.table.show(replay(diagram, this.moves), last)
    if (!count) this.desk.table.marks(marksOf(diagram))
  }

  /** Показывает решение с последнего верного места. */
  private async show(): Promise<LifeAnswer> {
    const { desk } = this
    const { t } = i18n.now
    this.isOwn = false
    this.back()
    desk.say({ ...this.head(true), act: t('Смотрите на доску') })
    for (;;) {
      await desk.sleep(REPLY * 2)
      const [point] = lifeMoves(this.turns[this.at]!)
      const answer = (await this.play(point!))!
      if (answer.end) return answer
    }
  }

  private tellLost(answer: Played): Promise<Choice> {
    const { t } = i18n.now
    const isKo = answer.end === 'ko'
    return this.desk.ask({
      ...this.head(),
      ...(isKo && { mentor: { who: KO_MASTER } }),
      note: answer.isAside
        ? t('Этот ход в стороне от боя. Начните заново и попробуйте ближе к группе.')
        : lostText(this.missed(answer)),
      tone: 'bad',
      go: t('Заново'),
    })
  }
  private missed(answer: LifeAnswer) {
    const isShared = !!answer.reply && lifeMoves(this.turns[this.safe.at]!).includes(answer.reply)
    return { problem: this.problem, answer, captured: this.captured, isShared }
  }

  /** isOver: помощь уже ни к чему, справа от имени только номер. */
  private head(isOver = false): SheetContent {
    const { problem } = this
    const { number, steps } = this.frame
    const isStuck = !isOver && (misses.get(problem) ?? 0) >= PATIENCE
    const help: Help | null = isStuck ? (this.isHinted ? 'show' : 'hint') : null
    return {
      mentor: { who: mentorOf(problem) },
      steps,
      top: (help || number) && (
        <Corner help={help} onHelp={(help) => this.desk.choose(help)}>
          {number}
        </Corner>
      ),
      title: goalText(problem),
      pinned: true,
    }
  }
  /** Ждёт ход или кнопку. */
  private async ask(content: SheetContent): Promise<Choice | { point: Point }> {
    const { desk } = this
    const { table } = desk
    const pressed = new AbortController()
    const [right] = lifeMoves(this.turns[this.safe.at]!)
    const tapped = desk
      .expecting({ text: right!, give: () => table.choose(right!) }, table.askMove('B', pressed.signal))
      .then((point) => ({ point }))
    // Нажали кнопку: доску больше не ждём, и это не ошибка.
    tapped.catch(() => {})
    try {
      return await Promise.race([desk.ask({ ...this.head(), ...content }), tapped])
    } finally {
      pressed.abort()
    }
  }

  /** Решено: последнее слово и дорога дальше. */
  tellSolved(answer: LifeAnswer, go: string, alt?: string): Promise<Choice> {
    const { t } = i18n.now
    const { title, note } = solvedText(this.problem, answer)
    const isKo = answer.end === 'ko'
    misses.delete(this.problem)
    const { steps } = this.frame
    return this.desk.ask({
      ...this.head(true),
      ...(steps && this.isOwn && { steps: { ...steps, done: steps.at + 1 } }),
      ...(isKo && { mentor: { who: KO_MASTER } }),
      ...{ title: this.isOwn ? title : t('Теперь попробуйте сами'), note, go, tone: 'ok', onward: true },
      foot: this.frame.foot,
      ...(alt && { alt }),
    })
  }
}
