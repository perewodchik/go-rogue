import { escape } from '../nav/index.ts'

/** Escape закрывает верхнее, рамка вокруг выбранного видна тем, кто ходит с клавиатуры. */
export function listenKeys(): () => void {
  const onKey = (event: KeyboardEvent) => {
    document.body.dataset['keys'] = ''
    // Форма замечания закрывает себя сама, а не стол под ней.
    const isOwn = (event.target as Element | null)?.closest?.('[data-own-escape]')
    if (event.key === 'Escape' && !isOwn) escape()
  }
  const onPointer = () => delete document.body.dataset['keys']
  addEventListener('keydown', onKey, true)
  addEventListener('pointerdown', onPointer, true)
  return () => {
    removeEventListener('keydown', onKey, true)
    removeEventListener('pointerdown', onPointer, true)
  }
}
