// Содержимое, которого нет в разметке: рисунок на холсте и то, что ввели в поля.
import { type Hide, isSecret } from './privacy.ts'

/** Холст становится картинкой. Холст с чужой картинкой прочитать нельзя, он останется пустым. */
export function paintCanvas(canvas: HTMLCanvasElement, copy: HTMLElement, scale: number): void {
  const { width: shown } = canvas.getBoundingClientRect()
  if (!canvas.width || !canvas.height || !shown) return
  const share = Math.min(1, (Math.max(shown, 1) * scale) / canvas.width)
  try {
    copy.style.background = `url("${dataOfCanvas(canvas, share)}") 0 0 / 100% 100% no-repeat`
  } catch {
    // Обойдёмся без этого холста.
  }
}
function dataOfCanvas(canvas: HTMLCanvasElement, share: number): string {
  if (share >= 0.9) return canvas.toDataURL()
  const small = document.createElement('canvas')
  small.width = Math.round(canvas.width * share)
  small.height = Math.round(canvas.height * share)
  small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height)
  return small.toDataURL()
}

/** Пароль и логин закрашены. */
export function fillField(field: Element, copy: HTMLElement, hide: Hide): void {
  if (field instanceof HTMLTextAreaElement) copy.textContent = isSecret(field) ? '' : hide(field.value)
  else if (field instanceof HTMLSelectElement)
    copy
      .querySelectorAll('option')
      .forEach((option, i) => option.toggleAttribute('selected', field.options[i]?.selected))
  else if (field instanceof HTMLInputElement) fillInput(field, copy, hide)
}
function fillInput(field: HTMLInputElement, copy: HTMLElement, hide: Hide): void {
  const { type, value } = field
  if (type === 'checkbox' || type === 'radio') return void copy.toggleAttribute('checked', field.checked)
  if (type === 'file') return
  if (!isSecret(field) || !value) return copy.setAttribute('value', hide(value))
  copy.setAttribute('value', '')
  copy.removeAttribute('placeholder')
  copy.style.background = 'currentColor'
}
