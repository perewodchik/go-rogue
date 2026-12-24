// Открыта ли форма и что в ней.
import { create } from 'zustand'
import { shootPage, shootScreen, type FreshShot } from '../../../platform/index.ts'
import { currentDesk } from '../../../table/index.ts'
import { describeScreen, hideMe } from './context.ts'
import { sendDraft } from './delivery.ts'
import { changeDraft, useDraft } from './draft.ts'
import type { Mark } from './marks.ts'

export type View = 'new' | 'mine'
interface FormState {
  isOpen: boolean
  view: View
  isShooting: boolean
  /** Страница не смогла снять себя сама. */
  isShotFailed: boolean
  /** Снимок во весь экран: свой, на котором рисуют, или из списка. */
  enlarged: 'draft' | { url: string } | null
  /** Над кнопкой: записываем или записали. no: null, если отправим позже. */
  toast: 'writing' | { no: number | null } | null
}
export const useForm = create<FormState>()(() => ({
  isOpen: false,
  view: 'new',
  isShooting: false,
  isShotFailed: false,
  enlarged: null,
  toast: null,
}))
export const change = useForm.setState

export const openForm = (): void =>
  change(({ isOpen, view }) => ({ isOpen: true, toast: null, view: isOpen ? view : 'new' }))
export const closeForm = (): void => change({ isOpen: false, enlarged: null, isShotFailed: false })

/** byBrowser: через окно браузера, если страница не смогла сама. */
export async function shoot({ byBrowser = false } = {}): Promise<void> {
  if (useForm.getState().isShooting) return
  change({ isShooting: true, isShotFailed: false })
  // Надпись «Снимаем…» успевает смениться.
  await new Promise((resolve) => setTimeout(resolve))
  try {
    const ctx = describeScreen()
    const shot = await (byBrowser ? shootScreen() : shootPage(hideMe()))
    changeDraft({ shot: { ...shot, ctx }, marks: [] })
  } catch {
    change({ isShotFailed: !byBrowser })
  }
  change({ isShooting: false })
}
export function addMark(mark: Mark, [x, y]: readonly [number, number]): void {
  const { shot, marks } = useDraft.getState()
  const find: FreshShot['find'] | undefined = shot?.find
  const on = find?.(x, y)
  const point = (/desk|canvas|svg/.test(on ?? '') && currentDesk()?.table.pick(x, y)) || undefined
  changeDraft({ marks: [...marks, { ...mark, on, point }] })
}
export const undoMark = (): void => changeDraft({ marks: useDraft.getState().marks.slice(0, -1) })

/** Отвечает false, если отправлять нечего. */
export function send(): boolean {
  const { text, shot } = useDraft.getState()
  if (text.trim().length < 2 && !shot) return false
  closeForm()
  change({ toast: 'writing' })
  void sendDraft().then((no) => {
    // Пишут уже следующее: не мешаем.
    if (!useForm.getState().isOpen) change({ toast: { no } })
  })
  return true
}
