// Как тему урока зовут игроки по-английски. Это принятые в го слова, а не перевод с русского.
import terms from './data/terms.json' with { type: 'json' }

export const termOf = (lesson: string): string | undefined => (terms as Record<string, string>)[lesson]
