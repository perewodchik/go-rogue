import { useI18n } from '@tropa/i18n'
import { Button, NoteBox } from '@tropa/ui'
import { canShare, share } from '../../platform/index.ts'
import { CopyButton } from './CopyButton.tsx'
import styles from './LinkBox.module.css'
import { useInviteLink } from './use-invite-link.ts'

/** Ссылка на партию: одинаковая на вкладке и за столом. */
export function LinkBox({ id }: { id: string }) {
  const { t } = useI18n()
  const link = useInviteLink(id)
  if (!link) return <div className={styles['link']} />
  const { url, note, isBad } = link
  return (
    <div className={styles['link']}>
      <code>{url}</code>
      <div className={styles['actions']}>
        <CopyButton variant="primary" text={url}>
          {t('Скопировать ссылку')}
        </CopyButton>
        {canShare() && (
          <Button onClick={() => void share({ title: t('Тропа го'), text: t('Сыграем в го?'), url })}>
            {t('Отправить')}
          </Button>
        )}
      </div>
      {note && (
        <NoteBox small tone={isBad ? 'bad' : undefined}>
          {note}
        </NoteBox>
      )}
    </div>
  )
}
