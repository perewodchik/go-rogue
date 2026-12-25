import { useI18n } from '@tropa/i18n'
import { Button, Icon, Segmented } from '@tropa/ui'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { prefersCalm, warmUp } from '../../../platform/index.ts'
import { changeDraft, useDraft } from '../core/draft.ts'
import { allowShake, needsPermission } from '../core/shake.ts'
import { change, closeForm, send, useForm, type View } from '../core/window.ts'
import styles from './Feedback.module.css'
import { focusText, keepFocus, noteAct, TEXT, useFocusBack } from './focus.ts'
import { MyNotes } from './MyNotes.tsx'
import { ShotPart } from './ShotPart.tsx'

const SHAKE = [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }))
/** Отправлять нечего: поле вздрагивает. */
function sendOrShake(): void {
  if (useForm.getState().isShooting || send()) return
  focusText()
  if (!prefersCalm()) document.getElementById(TEXT)!.animate(SHAKE, 320)
}

/** На телефоне клавиатура закрывает низ окна: тогда форма встаёт над ней. */
function useKeyboardRoom() {
  const form = useRef<HTMLElement>(null)
  useEffect(() => {
    const view = visualViewport
    if (!view) return
    const fit = () => {
      const under = innerHeight - view.height - view.offsetTop
      const isKeyboard = under > 80 && view.scale < 1.05
      form.current!.style.setProperty('--keyboard', `${isKeyboard ? Math.round(under) : 0}px`)
    }
    for (const name of ['resize', 'scroll']) view.addEventListener(name, fit)
    return () => {
      for (const name of ['resize', 'scroll']) view.removeEventListener(name, fit)
    }
  }, [])
  return form
}

function onKeyDown(event: KeyboardEvent): void {
  event.stopPropagation()
  const { key, ctrlKey, metaKey } = event
  if (key === 'Tab') noteAct()
  if (key === 'Escape') {
    event.preventDefault()
    closeForm()
  } else if (key === 'Enter' && (ctrlKey || metaKey)) {
    event.preventDefault()
    if (useForm.getState().view === 'new') sendOrShake()
  }
}

export function FeedbackForm({ sectionName }: { sectionName(id: string): string | undefined }) {
  const { t } = useI18n()
  const view = useForm((state) => state.view)
  const form = useKeyboardRoom()
  useFocusBack()
  useEffect(() => void warmUp(), [])
  const views: { value: View; label: string }[] = [
    { value: 'new', label: t('Новое') },
    { value: 'mine', label: t('Мои замечания') },
  ]
  return (
    <section
      ref={form}
      className={styles['form']}
      role="dialog"
      aria-label={t('Замечание')}
      onKeyDown={onKeyDown}
    >
      <header>
        <Segmented
          label={t('Замечания')}
          options={views}
          value={view}
          onChange={(value) => change({ view: value })}
        />
        <Button
          className={styles['close']}
          aria-label={t('Закрыть')}
          title={`${t('Закрыть')} (Esc)`}
          onClick={closeForm}
        >
          <Icon name="close" />
        </Button>
      </header>
      {view === 'new' ? <NewNote /> : <MyNotes sectionName={sectionName} />}
    </section>
  )
}

function NewNote() {
  const { t } = useI18n()
  const text = useDraft((draft) => draft.text)
  useEffect(focusText, [])
  return (
    <>
      <textarea
        id={TEXT}
        rows={3}
        maxLength={4000}
        aria-label={t('Замечание')}
        placeholder={t('Что не так или что улучшить?')}
        value={text}
        onChange={(event) => changeDraft({ text: event.target.value })}
        onBlur={(event) => keepFocus(event.relatedTarget)}
      />
      <ShotPart />
      <footer>
        <Button variant="primary" wide onClick={sendOrShake}>
          {t('Отправить')}
          <kbd>Ctrl Enter</kbd>
        </Button>
      </footer>
      <ShakeOffer />
      <p className={styles['with']}>
        {t('Вместе с текстом уйдут раздел, размер окна и ошибки страницы. Имя и пароли на снимке закрыты.')}
      </p>
    </>
  )
}

/** iPhone: один раз разрешить, и дальше форму открывает встряска. */
function ShakeOffer() {
  const { t } = useI18n()
  const [isNeeded, setNeeded] = useState(needsPermission)
  if (!isNeeded) return null
  return (
    <Button wide onClick={() => void allowShake().then((isGiven) => setNeeded(!isGiven))}>
      {t('Открывать, когда потрясу телефон')}
    </Button>
  )
}
