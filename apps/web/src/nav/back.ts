import { useEffect, useRef } from 'react'

const LAYER = 'tropaLayer'
const isLayer = () => !!(history.state as Record<string, unknown> | null)?.[LAYER]

/** «Назад» закрывает лист поверх страницы, а не уводит с неё. null: листа нет. */
export function useBack(onBack: (() => void) | null): void {
  const latest = useRef(onBack)
  useEffect(() => {
    latest.current = onBack
  })
  const active = !!onBack
  useEffect(() => {
    if (!active) return
    try {
      history.pushState({ [LAYER]: true }, '')
    } catch {
      // В чужой рамке историю менять нельзя.
    }
    const back = () => latest.current?.()
    addEventListener('popstate', back)
    return () => {
      removeEventListener('popstate', back)
      // Закрыли иначе: лишний шаг из истории убираем. Ушли на другую страницу: он уже не последний.
      if (isLayer()) history.back()
    }
  }, [active])
}
