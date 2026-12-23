// Замеры: ширина текста и границы сценок. Настоящую линейку даёт браузер, в тестах лежат записанные числа.
import type { Box } from './geometry.ts'

export interface Ruler {
  /** Ширина строки жирным текстом такого размера. */
  text(text: string, size: number): number
  scene(look: string): Box
}
export interface Label {
  w: number
  h: number
}
const LINE = 1.25
const CHINESE = /[\u3400-\u9fff]/
/** Иероглиф со знаком препинания после него или кусок без иероглифов. */
const CHINESE_PARTS = /[\u3400-\u9fff][，。：、！？）]*|[^\u3400-\u9fff]+/g

/** Во сколько строк ляжет подпись и какой ширины. */
export function measureLabel(ruler: Ruler, text: string, size: number, max: number): Label {
  const width = (line: string) => ruler.text(line, size)
  const chinese = CHINESE.test(text)
  const words = chinese ? text.match(CHINESE_PARTS)! : text.split(' ')
  let line = ''
  let rows = 1
  let widest = 0
  for (const word of words) {
    const next = line + (line && !chinese ? ' ' : '') + word
    if (line && width(next) > max) {
      widest = Math.max(widest, width(line))
      rows++
      line = word
    } else line = next
  }
  return { w: Math.ceil(Math.max(widest, width(line))) + 2, h: rows * size * LINE }
}
