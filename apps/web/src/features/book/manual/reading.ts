// Страница справочника как глава книги: заголовки, слова и рисунки подряд, без шагов и вкладок.
import type { Diagram, ManualPage, ManualStep } from '@tropa/content'

export type Verdict = 'good' | 'bad' | 'only'
/** Кусок главы: заголовок с рисунком или один абзац. */
export interface Block {
  /** Подзаголовок. Нет: продолжение прошлого. */
  title?: string
  /** Вопрос сразу под подзаголовком. */
  ask?: string
  verdict?: Verdict
  isMistake?: boolean
  diagram?: Diagram
  /** Подпись рисунка, если она не стала подзаголовком. */
  caption?: string
  text?: string
  /** Продолжает прошлый кусок и по возможности стоит с ним на одной странице. */
  isGlued?: boolean
  /** Памятка: маленькая доска, слова сбоку. */
  isCard?: boolean
  /** Номер в памятке без рисунков. */
  number?: number
}

export function blocksOf(page: ManualPage): Block[] {
  if (page.part === 'glance') return cardsOf(page)
  if (page.pairs) return compared(page)
  const steps = page.steps.flatMap((step) => split(step, page.view === 'article' ? step.title : undefined))
  if (!page.mistake) return steps
  const [first, ...rest] = split(page.mistake, 'Частая ошибка')
  return [...steps, { ...first!, isMistake: true }, ...rest]
}

const glued = (text: string): Block => ({ text, isGlued: true })

/** Абзац перед рисунком стоит под ним: он всегда про него. Нет подзаголовка: им служит подпись рисунка. */
function split({ text, diagram, more = [] }: ManualStep, title: string | undefined): Block[] {
  const name = title ?? diagram?.text
  if (!diagram && !name) return [{ text }]
  const blocks: Block[] = [
    {
      ...(name && { title: name }),
      ...(diagram && { diagram }),
      ...(diagram && title && { caption: diagram.text }),
    },
    glued(text),
  ]
  for (const part of more) {
    if (typeof part === 'string') blocks.push(glued(part))
    else blocks.splice(-1, 0, { diagram: part, caption: part.text })
  }
  return blocks
}

const cardsOf = ({ steps, mistake }: ManualPage): Block[] =>
  [...steps, ...(mistake ? [mistake] : [])].map(({ text, diagram, verdict }, i) => ({
    ...(diagram ? { title: diagram.text, diagram } : { number: i + 1 }),
    ...(text && { text }),
    ...(verdict && { verdict }),
    isCard: true,
  }))

/** Вопросы сравнения: подзаголовок, а под ним ответы, каждый со своей доской. */
function compared({ pairs = [], steps, mistake }: ManualPage): Block[] {
  const all = [...steps, ...(mistake ? [mistake] : [])]
  return pairs.flatMap((pair) =>
    (['good', 'bad', 'only'] as const)
      .flatMap((verdict): Block[] => {
        const step = all[pair[verdict] ?? -1]
        if (!step) return []
        const words = [step.text, ...(step.more ?? []).filter((part) => typeof part === 'string')]
        return [{ verdict, diagram: step.diagram!, caption: step.diagram!.text }, ...words.map(glued)]
      })
      .map((block, i) => (i ? block : { title: pair.title, ask: pair.ask, ...block })),
  )
}
