import { note } from './journey.ts'

/** Окно «Отправить» есть не в каждом браузере. */
export const canShare = (): boolean => !!navigator.share

export const share = (what: { title: string; text: string; url: string }): Promise<void> =>
  navigator.share(what).then(
    () => note('share', { how: 'window' }),
    () => {},
  )
