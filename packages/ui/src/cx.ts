/** Склеивает классы, пропуская то, что не случилось. */
export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ')
