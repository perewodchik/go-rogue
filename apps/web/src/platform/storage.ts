// Хранилище браузера может быть закрыто или переполнено. Тогда играем без сохранения.
export function readText(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
/** null стирает запись. */
export function writeText(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Не сохранилось: игра продолжается.
  }
}
export function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(readText(key) ?? 'null') as T | null
  } catch {
    return null
  }
}
export const writeJson = (key: string, value: unknown): void =>
  writeText(key, value === null || value === undefined ? null : JSON.stringify(value))
