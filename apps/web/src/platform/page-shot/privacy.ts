// Что не должно попасть на снимок: имя, логин и пароли.

/** Закрывает имена точками. */
export type Hide = (text: string) => string

export function hideNames(names: readonly string[]): Hide {
  const longest = names.filter((name) => name.length > 1).sort((a, b) => b.length - a.length)
  if (!longest.length) return (text) => text
  const words = longest.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const found = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'giu')
  return (text) => text.replace(found, (name) => '•'.repeat(Math.min(12, name.length)))
}

export const isSecret = (field: HTMLInputElement | HTMLTextAreaElement): boolean =>
  field.type === 'password' ||
  /password|username|one-time/.test(field.getAttribute('autocomplete') ?? '') ||
  /pass|login/i.test(`${field.name} ${field.id}`)
