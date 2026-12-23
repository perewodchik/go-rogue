const query = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null

/** Человек попросил систему меньше двигать картинку. */
export const prefersCalm = (): boolean => !!query?.matches
