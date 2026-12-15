import { CalendarDays, Check, Mail, MapPin, Sparkles, Star, Video } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { makePlan } from '../ai/client'
import { firstName } from '../ai/offline'
import { acceptRequest, cancelExchange, completeExchange, leaveReview, rejectRequest, savePlan, scheduleSession } from '../data/services'
import { awaits, isActive, isChain, learningLeg, participants, teachingLeg } from '../domain/exchange'
import type { Exchange, ExchangeStatus, Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Avatar, Button, ButtonLink, Empty, Field, formatDate, formatDateTime, Skeleton, SkillTag, SourceNote, Stars } from '../ui/kit'
import { LegLine } from '../ui/RequestDialog'
import { SwapTicket } from '../ui/SwapTicket'
import { Tile } from '../ui/Tile'
import { attempt, toast } from '../ui/toast'
import { useApp, useTitle } from '../ui/useApp'
import { WorkCard } from '../ui/WorkCard'
import { statusLine } from './Exchanges'

const STEPS: { status: ExchangeStatus; label: string }[] = [
  { status: 'pending', label: 'Requested' }, { status: 'accepted', label: 'Accepted' }, { status: 'scheduled', label: 'Scheduled' }, { status: 'completed', label: 'Completed' },
]

export function ExchangeDetail() {
  useTitle('Exchange')
  const { id } = useParams()
  const { db, me, student, skillName } = useApp()
  const x = db.exchanges.find((e) => e.id === id)
  if (!me || !x || !participants(x).includes(me.id))
    return <Empty title="You are not part of this exchange" action={<ButtonLink to="/exchanges">My exchanges</ButtonLink>}>It may belong to another student, or it was removed when the demo data was reset.</Empty>

  const partners = participants(x).filter((p) => p !== me.id).map(student).filter((s) => s !== undefined)
  const nameOf = (p: string) => (student(p) ? firstName(student(p)!) : 'someone')
  const closed = x.status === 'rejected' || x.status === 'cancelled'
  const step = STEPS.findIndex((s) => s.status === x.status)
  const agreed = isActive(x) || x.status === 'completed'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link to="/exchanges" className="inline-flex min-h-11 items-center font-semibold text-muted hover:text-ink">Back to my exchanges</Link>
        <h1 className="text-3xl sm:text-4xl">{isChain(x) ? '3-way chain' : 'Swap'} with {partners.map(firstName).join(' and ')}</h1>
        <p className="mt-2 text-lg text-muted">{statusLine(x, me, nameOf)}</p>
      </div>

      {!closed && (
        <ol className="flex" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s.status} aria-current={i === step ? 'step' : undefined} className="flex-1 text-xs font-semibold sm:text-sm">
              <span className={`block h-2 ${i === 0 ? 'rounded-l-full' : ''} ${i === 3 ? 'rounded-r-full' : ''} ${i > step ? 'bg-line' : 'bg-brand'}`} />
              <span className={`mt-2 flex items-center gap-1 ${i <= step ? '' : 'text-muted'}`}>{(i < step || x.status === 'completed') && <Check className="hidden size-4 sm:block" aria-hidden />}{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <SwapTicket large teach={teachingLeg(x, me.id)?.skillId ?? ''} learn={learningLeg(x, me.id)?.skillId ?? ''} />

      {x.status === 'completed' && (
        <section className="flex flex-wrap items-center gap-5 rounded-xl bg-linear-to-r from-[#0b3b2e] to-[#12735a] p-5 text-white sm:p-7">
          <span className="flex gap-1">{x.legs.map((l, i) => <span key={l.teacherId} className="animate-set" style={{ animationDelay: `${300 + i * 200}ms` }}><Tile skillId={l.skillId} className="size-16" /></span>)}</span>
          <div className="min-w-48 flex-1"><h2 className="text-2xl">{x.legs.length} tiles added to the wall</h2><p className="mt-1 opacity-80">One for every skill taught in this swap.</p></div>
          <Link to="/community" className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-[#0b3b2e] hover:bg-white/90">See the wall</Link>
        </section>
      )}

      {isChain(x) && (
        <section className="card p-5 sm:p-7">
          <ChainDiagram legs={x.legs} people={[me, ...partners]} skillName={skillName} meId={me.id} />
          <ul className="mt-3 space-y-1">{x.legs.map((l) => <li key={l.teacherId}><LegLine teacher={student(l.teacherId)} learner={student(l.learnerId)} skill={skillName(l.skillId)} meId={me.id} /></li>)}</ul>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_22rem]">
        {agreed && (
          <div className="min-w-0 space-y-6">
            {agreed && <SessionCard key={x.session?.at} x={x} me={me} />}
            <WorkCard x={x} me={me} partners={partners} />
            {x.status === 'completed' && partners.map((p) => <ReviewCard key={p.id} x={x} me={me} partner={p} />)}
            {agreed && <PlanCard x={x} me={me} />}
          </div>
        )}
        <aside className={agreed ? 'space-y-5 max-lg:order-first' : 'space-y-5 lg:col-span-2'}>
          <section className="card space-y-5 p-5 sm:p-7">
            {x.message && <blockquote><p className="text-lg">“{x.message}”</p><footer className="mt-1 text-sm text-muted">{x.initiatorId === me.id ? 'You' : nameOf(x.initiatorId)}, {formatDate(x.createdAt)}</footer></blockquote>}
            <ul className="space-y-3">
              {partners.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3">
                  <Avatar student={p} />
                  <div><Link to={`/students/${p.id}`} className="font-semibold hover:underline">{p.name}</Link><p className="text-sm text-muted">{p.department}, year {p.year}</p></div>
                  {agreed && <a href={`mailto:${p.email}`} className="inline-flex min-h-11 items-center gap-2 font-medium break-all text-brand-text underline"><Mail className="size-4" aria-hidden />{p.email}</a>}
                </li>
              ))}
            </ul>
            {awaits(x, me.id) && (
              <div className="flex gap-3">
                <Button className="flex-1" onClick={() => attempt(() => acceptRequest(x.id, me.id), 'Accepted')}>Accept</Button>
                <Button look="quiet" className="flex-1" onClick={() => attempt(() => rejectRequest(x.id, me.id), 'Request declined')}>Decline</Button>
              </div>
            )}
          </section>
          {(isActive(x) || (x.status === 'pending' && !awaits(x, me.id))) && (
            <Button look="danger" onClick={() => confirm('Cancel this exchange? Your partner will be told.') && attempt(() => cancelExchange(x.id, me.id), 'Exchange cancelled')}>
              {x.status === 'pending' ? 'Withdraw request' : 'Cancel exchange'}
            </Button>
          )}
        </aside>
      </div>
    </div>
  )
}

/** The value format that <input type="datetime-local"> expects, in local time. */
const localInput = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
const tomorrowAtFive = () => {
  const date = new Date(Date.now() + 864e5)
  date.setHours(17, 0, 0, 0)
  return localInput(date)
}

function SessionCard({ x, me }: { x: Exchange; me: Student }) {
  const [editing, setEditing] = useState(!x.session)
  const [at, setAt] = useState(x.session ? localInput(new Date(x.session.at)) : tomorrowAtFive)
  const [minutes, setMinutes] = useState(x.session?.minutes ?? 60)
  const [mode, setMode] = useState<'online' | 'campus'>(x.session?.mode ?? 'campus')
  const [place, setPlace] = useState(x.session?.place ?? '')

  if (!editing && x.session) {
    const Icon = x.session.mode === 'online' ? Video : MapPin
    return (
      <section className="card p-5 sm:p-7">
        <h2 className="text-xl">Session</h2>
        <p className="mt-3 flex items-center gap-2.5"><CalendarDays className="size-5 shrink-0 text-brand-text" aria-hidden />{formatDateTime(x.session.at)}, {x.session.minutes} minutes</p>
        <p className="mt-2 flex items-center gap-2.5 break-all"><Icon className="size-5 shrink-0 text-brand-text" aria-hidden />{x.session.place}</p>
        {x.status === 'scheduled' && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => attempt(() => completeExchange(x.id, me.id), 'Nice work. Leave a review for your partner.')}>We did it, mark completed</Button>
            <Button look="quiet" onClick={() => setEditing(true)}>Change time</Button>
          </div>
        )}
      </section>
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const date = new Date(at)
    const done = attempt(() => scheduleSession(x.id, me.id, { at: Number.isNaN(date.getTime()) ? '' : date.toISOString(), minutes, mode, place: place.trim() }), 'Session scheduled')
    if (done) setEditing(false)
  }
  return (
    <form onSubmit={submit} className="card space-y-5 p-5 sm:p-7">
      <h2 className="text-xl">{x.session ? 'Change the session' : 'Schedule your session'}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date and time"><input type="datetime-local" required className="control" min={localInput(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></Field>
        <Field label="Length"><select className="control" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[30, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></Field>
        <Field label="Where"><select className="control" value={mode} onChange={(e) => setMode(e.target.value as 'online' | 'campus')}><option value="campus">On campus</option><option value="online">Online</option></select></Field>
        <Field label={mode === 'online' ? 'Meeting link' : 'Place'}><input required maxLength={200} className="control" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={mode === 'online' ? 'Paste a video call link' : 'Library, study room 2'} /></Field>
      </div>
      <Button type="submit">{x.session ? 'Save new time' : 'Schedule session'}</Button>
    </form>
  )
}

function PlanCard({ x, me }: { x: Exchange; me: Student }) {
  const { db, skill, skillName, student } = useApp()
  const [busy, setBusy] = useState(false)
  const create = async () => {
    setBusy(true)
    const plan = await makePlan(x.legs, db.students, skill)
    attempt(() => savePlan(x.id, me.id, plan))
    setBusy(false)
  }
  return (
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">Two-week learning plan</h2>
        {x.status !== 'completed' && <Button look="quiet" disabled={busy} onClick={create}><Sparkles className="size-4" aria-hidden />{busy ? 'Planning' : x.plan ? 'Make a new plan' : 'Create a plan'}</Button>}
      </div>
      {busy ? <div className="mt-5"><Skeleton lines={8} /></div> : x.plan ? (
        <>
          <div className="mt-5 grid gap-8 sm:grid-cols-2">
            {x.plan.tracks.map((track, i) => {
              const learner = student(x.legs[i].learnerId)
              return (
                <div key={track.skillId}>
                  <SkillTag name={skillName(track.skillId)} skillId={track.skillId} kind={x.legs[i].learnerId === me.id ? 'learn' : 'teach'} />
                  <p className="mt-1.5 text-sm text-muted">For {learner?.id === me.id ? 'you' : learner && firstName(learner)}</p>
                  <ol className="mt-3 space-y-3.5">
                    {track.steps.map((s, n) => (
                      <li key={n} className="flex gap-3"><span className="w-4 shrink-0 font-display text-xl leading-none font-extrabold text-muted">{n + 1}</span><span><b className="block leading-snug">{s.title}</b><span className="text-sm text-muted">{s.detail}</span></span></li>
                    ))}
                  </ol>
                </div>
              )
            })}
          </div>
          <p className="mt-6 rounded-lg bg-sunken p-4">{x.plan.tip}</p>
          <div className="mt-3"><SourceNote source={x.plan.source} /></div>
        </>
      ) : <p className="mt-2 text-muted">{x.status === 'completed' ? 'No plan was made for this exchange.' : 'Get a session-by-session plan for both of you, based on your levels and goals.'}</p>}
    </section>
  )
}

function ReviewCard({ x, me, partner }: { x: Exchange; me: Student; partner: Student }) {
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const mine = x.reviews.find((r) => r.byId === me.id && r.aboutId === partner.id)
  const theirs = x.reviews.find((r) => r.byId === partner.id && r.aboutId === me.id)
  const send = () => (rating ? attempt(() => leaveReview(x.id, me.id, partner.id, rating, text), 'Review shared') : toast('Choose a star rating first', 'bad'))
  return (
    <section className="card space-y-5 p-5 sm:p-7">
      {mine ? (
        <div><h2 className="mb-1 text-xl">Your review of {firstName(partner)}</h2><Stars rating={mine.rating} />{mine.text && <p className="mt-1">{mine.text}</p>}</div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl">How was it with {firstName(partner)}?</h2>
          <div role="radiogroup" aria-label="Rating" className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-lg has-focus-visible:outline-3 has-focus-visible:outline-brand">
                <input type="radio" name={`rating-${partner.id}`} className="sr-only" checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} out of 5`} />
                <Star className={`size-8 transition ${n <= rating ? 'fill-teach text-teach' : 'text-muted'}`} aria-hidden />
              </label>
            ))}
          </div>
          <Field label="What went well?"><textarea className="control min-h-20" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <Button onClick={send}>Share review</Button>
        </div>
      )}
      {theirs && <div className="border-t border-line pt-5"><h2 className="mb-1 text-xl">{firstName(partner)}’s review of you</h2><Stars rating={theirs.rating} />{theirs.text && <p className="mt-1">{theirs.text}</p>}</div>}
    </section>
  )
}
