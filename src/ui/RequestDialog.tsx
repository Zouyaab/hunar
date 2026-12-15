import { Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { explainMatch, type Source } from '../ai/client'
import { firstName } from '../ai/offline'
import { sendRequest } from '../data/services'
import { LEVELS } from '../domain/catalog'
import type { Chain } from '../domain/chains'
import { matchStudents, type Match } from '../domain/matching'
import type { SkillEntry, Student } from '../domain/types'
import { Button, ButtonLink, Field, Modal, Skeleton, SourceNote } from './kit'
import { SwapTicket } from './SwapTicket'
import { toast } from './toast'
import { useApp } from './useApp'

/** Used when two students share no skill yet but still want to propose something. */
const noMatch = (student: Student): Match => ({ student, kind: 'teach', score: 0, canTeachMe: [], canLearnFromMe: [], sharedSlots: [], breakdown: [] })

export function RequestDialog({ me, partner, onClose }: { me: Student; partner: Student; onClose: () => void }) {
  const { skillName } = useApp()
  const navigate = useNavigate()
  const match = matchStudents(me, partner) ?? noMatch(partner)
  const [learn, setLearn] = useState(match.canTeachMe[0]?.skillId ?? partner.offers[0]?.skillId)
  const [teach, setTeach] = useState(match.canLearnFromMe[0]?.skillId ?? me.offers[0]?.skillId)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ reason: string; source: Source } | null>(null)

  if (!learn || !teach)
    return (
      <Modal title="Add a skill first" onClose={onClose}>
        <p className="mb-5 text-muted">A swap needs something from both sides. Add at least one skill you can teach, then come back to {firstName(partner)}.</p>
        <ButtonLink to="/profile">Edit my profile</ButtonLink>
      </Modal>
    )

  const draft = async () => {
    setBusy(true)
    const { answer, source } = await explainMatch(me, match, learn, teach, skillName)
    setNote({ reason: match.score ? answer.reason : '', source })
    setMessage(answer.message)
    setError('')
    setBusy(false)
  }

  const send = () => {
    if (message.trim().length < 10) return setError('Write a short message so they know what you have in mind.')
    try {
      const exchange = sendRequest(me.id, [
        { teacherId: me.id, learnerId: partner.id, skillId: teach },
        { teacherId: partner.id, learnerId: me.id, skillId: learn },
      ], message)
      toast(`Request sent to ${firstName(partner)}`)
      navigate(`/exchanges/${exchange.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The request was not sent. Try again.')
    }
  }

  return (
    <Modal title={`Swap skills with ${firstName(partner)}`} onClose={onClose}>
      <div className="space-y-6">
        <SwapTicket teach={skillName(teach)} learn={skillName(learn)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Choice legend="You teach" name="teach" entries={me.offers} wanted={match.canLearnFromMe.map((s) => s.skillId)} hint={`${firstName(partner)} wants this`} value={teach} onChange={setTeach} />
          <Choice legend="You learn" name="learn" entries={partner.offers} wanted={match.canTeachMe.map((s) => s.skillId)} hint="On your list" value={learn} onChange={setLearn} />
        </div>
        <div>
          <Field label="Message" error={error}>
            <textarea className="control min-h-32" maxLength={600} value={message} onChange={(e) => { setMessage(e.target.value); setError('') }} placeholder="Say hello and suggest a first step" />
          </Field>
          <Button look="quiet" onClick={draft} disabled={busy} className="mt-2"><Sparkles className="size-4" aria-hidden />{busy ? 'Writing' : message ? 'Write it again' : 'Draft it for me'}</Button>
        </div>
        {busy ? <Skeleton lines={3} /> : note && (
          <div className="rounded-xl bg-sunken p-4">
            {note.reason && <><h3 className="text-base">Why this match</h3><p className="mt-1 mb-2">{note.reason}</p></>}
            <SourceNote source={note.source} />
          </div>
        )}
        <Button onClick={send} disabled={busy} className="w-full">Send request</Button>
      </div>
    </Modal>
  )
}

function Choice({ legend, name, entries, wanted, hint, value, onChange }: {
  legend: string; name: string; entries: SkillEntry[]; wanted: string[]; hint: string; value: string; onChange: (id: string) => void
}) {
  const { skillName } = useApp()
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="space-y-2">
        {entries.map((e) => (
          <label key={e.skillId} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 ${value === e.skillId ? 'border-ink bg-sunken' : 'border-line'}`}>
            <input type="radio" name={name} checked={value === e.skillId} onChange={() => onChange(e.skillId)} className="size-4 accent-learn" />
            <span className="leading-snug">
              <span className="font-medium">{skillName(e.skillId)}</span>
              <span className="block text-sm text-muted">{LEVELS[e.level]}{wanted.includes(e.skillId) && ` · ${hint}`}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function ChainDialog({ me, chain, onClose }: { me: Student; chain: Chain; onClose: () => void }) {
  const { skillName, student } = useApp()
  const navigate = useNavigate()
  const [, b, c] = chain.members
  const [message, setMessage] = useState(`Hi ${firstName(b)} and ${firstName(c)}! None of us can swap directly, but together we can: each of us teaches one skill and learns one. Shall we try it?`)
  const [error, setError] = useState('')
  const send = () => {
    try {
      const exchange = sendRequest(me.id, chain.legs, message)
      toast('Both students have been invited')
      navigate(`/exchanges/${exchange.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The invitation was not sent. Try again.')
    }
  }
  return (
    <Modal title="Start a 3-way chain" onClose={onClose}>
      <div className="space-y-5">
        <ul className="space-y-1.5">
          {chain.legs.map((l) => <li key={l.teacherId}><LegLine teacher={student(l.teacherId)} learner={student(l.learnerId)} skill={skillName(l.skillId)} meId={me.id} /></li>)}
        </ul>
        <Field label="Message" error={error} hint="The chain starts when both of them accept.">
          <textarea className="control min-h-28" maxLength={600} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <Button onClick={send} disabled={!message.trim()} className="w-full">Invite both</Button>
      </div>
    </Modal>
  )
}

export function LegLine({ teacher, learner, skill, meId }: { teacher?: Student; learner?: Student; skill: string; meId?: string }): ReactNode {
  const who = (s: Student | undefined, start: boolean) => (!s ? 'Someone' : s.id === meId ? (start ? 'You' : 'you') : firstName(s))
  return <><b>{who(teacher, true)}</b> {teacher?.id === meId ? 'teach' : 'teaches'} <b>{who(learner, false)}</b> {skill}</>
}
