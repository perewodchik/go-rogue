const DAY = 86_400_000
/** Номер дня по часам человека: ночью новый день начинается у него, а не в Лондоне. */
export function dayOf(time: number | Date): number {
  const date = new Date(time)
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / DAY)
}
