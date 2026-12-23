// Чистка чужого текста: управляющие и невидимые знаки, развороты строки.
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g

/** Одна строка не длиннее max знаков. Знаки считаем целиком, чтобы не разрезать эмодзи. */
export function cleanLine(value: unknown, max: number): string {
  const text = String(value ?? '')
    .normalize('NFC')
    .replace(CONTROL, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return [...text].slice(0, max).join('')
}

export function cleanText(value: unknown, max: number): string {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(CONTROL, ' '))
    .join('\n')
    .trim()
    .slice(0, max)
}
