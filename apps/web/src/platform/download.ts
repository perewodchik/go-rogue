import { note } from './journey.ts'

export function downloadFile(name: string, text: string, type: string): void {
  note('share', { how: 'file', name })
  const link = document.createElement('a')
  link.hidden = true
  link.href = URL.createObjectURL(new Blob([text], { type }))
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 20_000)
}
export const downloadJson = (name: string, data: unknown): void =>
  downloadFile(name, JSON.stringify(data, null, 1), 'application/json')
