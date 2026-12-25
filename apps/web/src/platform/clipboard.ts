import { note } from './journey.ts'

/** Возвращает, получилось ли. По сети без https буфер обмена закрыт, поэтому есть запасной путь. */
export async function copyText(text: string): Promise<boolean> {
  // Что скопировали, не записываем: ссылка на партию сама открывает её.
  note('share', { how: 'copy' })
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    const focused = document.activeElement as HTMLElement | null
    area.style.cssText = 'position:fixed;opacity:0'
    area.value = text
    document.body.append(area)
    area.select()
    const copied = document.execCommand('copy')
    area.remove()
    focused?.focus({ preventScroll: true })
    return copied
  }
}
