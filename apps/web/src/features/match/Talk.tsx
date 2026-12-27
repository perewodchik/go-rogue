// Подсчёт, итог и разбор: то, что пишет сценарий.
import { Button, NoteBox } from '@tropa/ui'
import { useStore } from 'zustand'
import { Act, GoButton, StageKeys, type SheetContent } from '../../table/index.ts'
import type { Match } from './match.ts'
import styles from './Result.module.css'

interface TalkProps {
  match: Match
  content: SheetContent
}
export function Talk({ match, content }: TalkProps) {
  const { title, body, note, act, stone, foot } = content
  const { under, parting } = useStore(match.state)
  return (
    <>
      {title && <h2>{title}</h2>}
      {match.ending && under[0] && <p className={styles['sum']}>{under.join(' · ')}</p>}
      {body && <p>{body}</p>}
      {parting && <p className={styles['parting']}>{parting}</p>}
      {note && <NoteBox small>{note}</NoteBox>}
      {act && <Act stone={stone}>{act}</Act>}
      {foot?.(match.desk.choose)}
    </>
  )
}

export function TalkKeys({ match: { desk }, content }: TalkProps) {
  const { go, onward, alt, isBusy } = content
  if (!go && !alt) return null
  return (
    <StageKeys>
      {alt && (
        <Button disabled={isBusy} onClick={() => desk.choose('alt')}>
          {alt}
        </Button>
      )}
      {go && <GoButton go={go} onward={onward} isBusy={isBusy} choose={desk.choose} />}
    </StageKeys>
  )
}
