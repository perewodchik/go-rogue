// Вход и регистрация: отдельная страница, одна форма. Ошибка стоит у своего поля.
import { heroes } from '@tropa/content'
import { useI18n } from '@tropa/i18n'
import { Button, Card, Field, NoteBox, Segmented } from '@tropa/ui'
import { type CSSProperties, useEffect, useRef } from 'react'
import { artUrl, useAccount, useSaved } from '../../../model/index.ts'
import { goAfterLogin, turnTo } from '../../../nav/index.ts'
import { LangPicker } from '../../../table/index.ts'
import styles from './EntryPage.module.css'
import { SecretField } from './SecretField.tsx'
import { useEntry } from './use-entry.ts'

export function EntryPage({ isNew }: { isNew: boolean }) {
  const { t } = useI18n()
  const server = useAccount((account) => account.server)
  const isIn = useAccount((account) => !!account.user)
  const face = useSaved((state) => state.hero.face)
  // Вошёл сейчас или был внутри с прошлого раза: здесь больше нечего делать.
  useEffect(() => {
    if (isIn) goAfterLogin()
  }, [isIn])
  const style = { '--card-pad': 0, '--face-color': heroes[face] } as CSSProperties
  return (
    <div className={styles['entry']}>
      <div className={styles['top']}>
        <Button icon="prev" onClick={goAfterLogin}>
          {t('Назад')}
        </Button>
        <LangPicker />
      </div>
      <Card className={styles['card']} style={style}>
        <div className={styles['picture']}>
          <img src={artUrl(face)} alt="" />
        </div>
        {server === 'off' ? <NoServer /> : <Entry isNew={isNew} />}
      </Card>
    </div>
  )
}

function NoServer() {
  const { t } = useI18n()
  return (
    <div className={styles['body']}>
      <h1>{t('Аккаунт')}</h1>
      <p>{t('Прогресс и партии сохраняются в этом браузере.')}</p>
      <p className={styles['soft']}>
        {t(
          'Аккаунты хранит свой сервер. Дважды щёлкните start.cmd в папке приложения, и здесь появится вход.',
        )}
      </p>
    </div>
  )
}

function Entry({ isNew }: { isNew: boolean }) {
  const { t } = useI18n()
  const body = useRef<HTMLDivElement>(null)
  // Только при открытии: переключатель «Вход, Регистрация» курсор себе оставляет.
  useEffect(() => body.current!.querySelector('input')!.focus({ preventScroll: true }), [])
  return (
    <div ref={body} className={styles['body']}>
      <h1>{isNew ? t('Новый аккаунт') : t('Вход в аккаунт')}</h1>
      <p className={styles['soft']}>
        {t(
          'С аккаунтом прогресс и история партий доступны на всех ваших устройствах, а друзья видят ваше имя.',
        )}{' '}
        {isNew && t('Всё, что вы уже прошли здесь, перейдёт в новый аккаунт.')}
      </p>
      <Segmented
        label={t('Вход или регистрация')}
        width="equal"
        options={[
          { value: false, label: t('Вход') },
          { value: true, label: t('Регистрация') },
        ]}
        value={isNew}
        onChange={(next) => turnTo({ screen: 'account', tab: next ? 'join' : 'login' }, { replace: true })}
      />
      <Fields key={String(isNew)} isNew={isNew} />
    </div>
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
