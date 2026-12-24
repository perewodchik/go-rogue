import type { Translator } from '@tropa/i18n'
import type { HistoryKind } from '@tropa/protocol'

export const KINDS: readonly HistoryKind[] = ['bot', 'friend', 'guest', 'ogs', 'fox', 'sgf']
/** Метка у партии. */
export const kindName = (kind: HistoryKind, { t }: Translator): string =>
  ({
    bot: t('Соперник'),
    friend: t('По ссылке'),
    guest: t('Гость'),
    ogs: t('OGS'),
    fox: t('Fox'),
    sgf: t('Файл'),
  })[kind] ?? t('Соперник')
/** Кнопка отбора. */
export const kindsName = (kind: HistoryKind, { t }: Translator): string =>
  ({
    bot: t('Соперники'),
    friend: t('По ссылке'),
    guest: t('Гости'),
    ogs: t('OGS'),
    fox: t('Fox'),
    sgf: t('Файлы'),
  })[kind]
