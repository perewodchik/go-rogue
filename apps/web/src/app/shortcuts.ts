import { escape } from '../nav/index.ts'

/** Escape закрывает верхнее, рамка вокруг выбранного видна тем, кто ходит с клавиатуры. */
export function listenKeys(): () => void {
  const onKey = (event: KeyboardEvent) => {
    document.body.dataset['keys'] = ''
    if (event.key === 'Escape') escape()
  }
  const onPointer = () => delete document.body.dataset['keys']
  addEventListener('keydown', onKey, true)
  addEventListener('pointerdown', onPointer, true)
  return () => {
    removeEventListener('keydown', onKey, true)
    removeEventListener('pointerdown', onPointer, true)
  }
}
