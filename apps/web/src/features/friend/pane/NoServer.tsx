import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { turnTo } from '../../../nav/index.ts'
import { CopyButton } from '../CopyButton.tsx'
import styles from './FriendPane.module.css'
import { Preview } from './Preview.tsx'

const COMMAND = 'node server/server.mjs --open'

/** Страница открыта без сервера: как его запустить. */
export function NoServer() {
  const { t } = useI18n()
  return (
    <div className={styles['pane']}>
      <section className={`${styles['card']} ${styles['off']}`}>
        <div>
          <h1>{t('Партия с другом')}</h1>
          <p>
            {t(
              'Чтобы играть по ссылке, странице нужен свой сервер. Он уже лежит в папке приложения, ставить нужно только Node.',
            )}
          </p>
        </div>
        <ol>
          <li>{t('Откройте папку приложения и дважды щёлкните start.cmd.')}</li>
          <li>
            <span>{t('Или запустите одной командой:')}</span>
            <span className={styles['command']}>
              <code>{COMMAND}</code>
              <CopyButton text={COMMAND}>{t('Скопировать')}</CopyButton>
            </span>
          </li>
          <li>{t('Страница откроется сама, и здесь появится кнопка со ссылкой.')}</li>
        </ol>
        <NoteBox small>{t('Сыграть с живым человеком можно и сейчас, через бесплатный сервер OGS.')}</NoteBox>
        <Button className={styles['ogs']} onClick={() => turnTo({ screen: 'play', section: 'live' })}>
          {t('Играть через OGS')}
        </Button>
      </section>
      <Preview size={9} handicap={0} mine="B" />
    </div>
  )
}
