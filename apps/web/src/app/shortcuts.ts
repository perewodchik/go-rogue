import { escape } from '../nav/index.ts'

/** Escape закрывает верхнее. Рамку вокруг выбранного видит только тот, кто ходит клавишей Tab. */
export function listenKeys(): () => void {
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Tab') document.body.dataset['keys'] = ''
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
