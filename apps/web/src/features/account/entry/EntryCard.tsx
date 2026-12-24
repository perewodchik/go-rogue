// Вход и регистрация: одна карточка, ошибка стоит у своего поля.
import { useI18n } from '@tropa/i18n'
import { Button, Card, Field, NoteBox, Segmented } from '@tropa/ui'
import { useEffect, useRef, useState } from 'react'
import { useAccount } from '../../../model/index.ts'
import { LangPicker } from '../../../table/index.ts'
import styles from './EntryCard.module.css'
import { SecretField } from './SecretField.tsx'
import { draft, useEntry } from './use-entry.ts'

/** asked: пришли по ссылке «войти», курсор сразу в поле. */
export function EntryCard({ asked }: { asked: boolean }) {
  const { t } = useI18n()
  const server = useAccount((account) => account.server)
  // Как в прототипе: по ссылке «войти» форма видна и без сервера, см. находку 38.
  if (server === 'off' && !asked)
    return (
      <Card className={styles['entry']}>
        <h2>{t('Аккаунт')}</h2>
        <p>{t('Прогресс и партии сохраняются в этом браузере.')}</p>
        <p className={styles['soft']}>
          {t(
            'Аккаунты хранит свой сервер. Дважды щёлкните start.cmd в папке приложения, и здесь появится вход.',
          )}
        </p>
      </Card>
    )
  const isFocused = asked && server !== 'asking'
  return <EntryForm key={String(isFocused)} focused={isFocused} />
}

function EntryForm({ focused }: { focused: boolean }) {
  const { t } = useI18n()
  const card = useRef<HTMLElement>(null)
  const [isNew, setNew] = useState(() => (focused ? (draft.isNew = false) : draft.isNew))
  useEffect(() => {
    if (!focused) return
    card.current!.querySelector('input')!.focus({ preventScroll: true })
    card.current!.scrollIntoView({ block: 'center' })
  }, [focused])
  const choose = (next: boolean) => {
    draft.isNew = next
    setNew(next)
  }
  return (
    <Card ref={card} className={styles['entry']}>
      <div className={styles['head']}>
        <h2>{isNew ? t('Новый аккаунт') : t('Вход в аккаунт')}</h2>
        <LangPicker className={styles['lang']} />
      </div>
      <p className={styles['soft']}>
        {t(
          'С аккаунтом прогресс и история партий доступны на всех ваших устройствах, а друзья видят ваше имя.',
        )}
      </p>
      <Segmented
        label={t('Вход или регистрация')}
        width="equal"
        options={[
          { value: false, label: t('Вход') },
          { value: true, label: t('Регистрация') },
        ]}
        value={isNew}
        onChange={choose}
      />
      <Fields key={String(isNew)} isNew={isNew} />
    </Card>
  )
}

function Fields({ isNew }: { isNew: boolean }) {
  const { t } = useI18n()
  const entry = useEntry(isNew)
  return (
    <form
      ref={entry.form}
      className={styles['form']}
      noValidate
      onSubmit={(event) => void entry.submit(event)}
    >
      <Field
        label={t('Логин')}
        name="login"
        maxLength={20}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={entry.login}
        onChange={({ target }) => entry.changeLogin(target.value)}
        note={isNew ? t('От 3 до 20 знаков. Его видите только вы.') : ''}
        error={entry.flaw.at('login')}
      />
      {isNew && (
        <Field
          label={t('Имя')}
          name="name"
          maxLength={24}
          autoComplete="nickname"
          value={entry.name}
          onChange={({ target }) => entry.changeName(target.value)}
          note={t('Так вас увидит соперник. Можно оставить пустым.')}
        />
      )}
      <SecretField
        label={t('Пароль')}
        name="password"
        isNew={isNew}
        value={entry.password}
        onChange={entry.changePassword}
        note={isNew ? t('Не короче 8 знаков.') : ''}
        error={entry.flaw.at('password')}
      />
      {isNew && <NoMail />}
      <NoteBox small tone="bad" role="alert" hidden={!entry.flaw.common}>
        {entry.flaw.common}
      </NoteBox>
      <Button type="submit" variant="primary" wide disabled={entry.isBusy}>
        {isNew ? t('Создать аккаунт') : t('Войти')}
      </Button>
    </form>
  )
}

function NoMail() {
  const { t } = useI18n()
  return (
    <NoteBox small>
      {t(
        'Почту мы не спрашиваем, поэтому восстановить пароль по письму нельзя. Запишите его. Новый пароль сможет задать только тот, кто запустил сервер.',
      )}
    </NoteBox>
  )
}
