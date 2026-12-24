// Храм появился после прототипа. Старые тексты и доски его уроков должны остаться на месте,
// новое проверяет temple.test.ts.
export const isTemple = (id: string): boolean => id.startsWith('2.')
/** Шаги, которые были в прототипе: у урока храма к ним добавлены задания. */
export const asBefore = <T>(id: string, mine: T[], old: unknown[]): T[] =>
  isTemple(id) ? mine.slice(0, old.length) : mine
