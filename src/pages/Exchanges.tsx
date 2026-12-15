import { useState } from 'react'
import { Link } from 'react-router-dom'
import { firstName } from '../ai/offline'
import { acceptRequest, rejectRequest } from '../data/services'
import { awaits, isActive, isChain, learningLeg, participants, teachingLeg } from '../domain/exchange'
import { reputationOf } from '../domain/reputation'
import type { Exchange, Student } from '../domain/types'
import { Avatar, Button, ButtonLink, Empty, formatDate, formatDateTime, PageHead } from '../ui/kit'
import { SwapTicket } from '../ui/SwapTicket'
import { attempt } from '../ui/toast'
import { useApp, useTitle } from '../ui/useApp'

const TABS = [
  { id: 'pending', label: 'Pending', has: (x: Exchange) => x.status === 'pending', empty: 'No open requests. Send one from your matches.' },
  { id: 'accepted', label: 'Accepted', has: isActive, empty: 'Once someone accepts, plan your session here.' },
  { id: 'completed', label: 'Completed', has: (x: Exchange) => x.status === 'completed', empty: 'Finished swaps and their reviews will collect here.' },
  { id: 'closed', label: 'Closed', has: (x: Exchange) => x.status === 'rejected' || x.status === 'cancelled', empty: 'Declined and cancelled exchanges go here.' },
] as const

export function Exchanges() {
  useTitle('My exchanges')
  const { db, me } = useApp()
  const mine = me ? db.exchanges.filter((x) => participants(x).includes(me.id)) : []
  // Open on the first tab that has something in it.
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>(() => TABS.find((t) => mine.some(t.has))?.id ?? 'pending')
  if (!me) return null

  const current = TABS.find((t) => t.id === tab)!
  // Requests that need my answer come first, then the newest.
  const items = mine.filter(current.has).sort((a, b) => Number(awaits(b, me.id)) - Number(awaits(a, me.id)) || b.updatedAt.localeCompare(a.updatedAt))
  const { completed, hours } = reputationOf(me, db.exchanges)
  const stats = [
    { label: 'Waiting for you', value: mine.filter((x) => awaits(x, me.id)).length },
    { label: 'In progress', value: mine.filter(isActive).length },
    { label: 'Completed', value: completed.length },
    { label: 'Hours together', value: Math.round(hours * 10) / 10 },
  ]

  return (
    <>
      <PageHead title="My exchanges" action={<ButtonLink to="/matches">Find a partner</ButtonLink>} />
      <dl className="card mb-7 grid grid-cols-2 gap-y-5 p-5 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse"><dt className="text-sm text-muted">{s.label}</dt><dd className="font-display text-3xl font-extrabold">{s.value}</dd></div>
        ))}
      </dl>
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-sunken p-1" role="group" aria-label="Exchange status">
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`min-h-11 flex-1 rounded-lg px-3 font-semibold whitespace-nowrap transition ${tab === t.id ? 'bg-surface shadow-sm' : 'text-muted hover:text-ink'}`}>
            {t.label} <span className="font-normal text-muted">{mine.filter(t.has).length}</span>
          </button>
        ))}
      </div>
      {items.length ? (
        <div className="grid gap-4 lg:grid-cols-2">{items.map((x) => <ExchangeCard key={x.id} exchange={x} me={me} />)}</div>
      ) : (
        <Empty title={`Nothing ${current.label.toLowerCase()}`} action={tab === 'pending' ? <ButtonLink to="/matches">See my matches</ButtonLink> : undefined}>{current.empty}</Empty>
      )}
    </>
  )
}

/** One sentence on what is happening and who has to act next. */
export function statusLine(x: Exchange, me: Student, nameOf: (id: string) => string): string {
  switch (x.status) {
    case 'pending': {
      if (awaits(x, me.id)) return 'Waiting for your answer'
      return `Waiting for ${participants(x).filter((id) => !x.acceptedBy.includes(id)).map(nameOf).join(' and ')}`
    }
    case 'accepted': return 'Accepted. Pick a time to meet.'
    case 'scheduled': return `Session on ${formatDateTime(x.session!.at)}`
    case 'completed': return x.reviews.some((r) => r.byId === me.id) ? `Completed ${formatDate(x.updatedAt)}` : 'Completed. Leave a review.'
    case 'rejected': return 'Declined'
    case 'cancelled': return 'Cancelled'
  }
}

function ExchangeCard({ exchange: x, me }: { exchange: Exchange; me: Student }) {
  const { student, skillName } = useApp()
  const partners = participants(x).filter((id) => id !== me.id).map(student).filter((s) => s !== undefined)
  const nameOf = (id: string) => (student(id) ? firstName(student(id)!) : 'someone')
  const teach = teachingLeg(x, me.id)
  const learn = learningLeg(x, me.id)
  return (
    <article className="card flex animate-rise flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <span className="flex -space-x-3">{partners.map((p) => <span key={p.id} className="rounded-full ring-2 ring-surface"><Avatar student={p} /></span>)}</span>
        <div className="min-w-0">
          <h2 className="text-lg"><Link className="hover:underline" to={`/exchanges/${x.id}`}>{partners.map((p) => (partners.length > 1 ? firstName(p) : p.name)).join(' and ')}</Link></h2>
          <p className={`text-sm ${awaits(x, me.id) ? 'font-semibold text-alert' : 'text-muted'}`}>{isChain(x) && '3-way chain. '}{statusLine(x, me, nameOf)}</p>
        </div>
      </div>
      <SwapTicket teach={skillName(teach?.skillId ?? '')} learn={skillName(learn?.skillId ?? '')} />
      {x.status === 'pending' && x.message && <p className="line-clamp-3 text-muted">“{x.message}”</p>}
      <div className="mt-auto flex gap-2">
        {awaits(x, me.id) && (
          <>
            <Button className="flex-1" onClick={() => attempt(() => acceptRequest(x.id, me.id), 'Accepted')}>Accept</Button>
            <Button look="quiet" className="flex-1" onClick={() => attempt(() => rejectRequest(x.id, me.id), 'Request declined')}>Decline</Button>
          </>
        )}
        <ButtonLink look="quiet" className="flex-1" to={`/exchanges/${x.id}`}>Open</ButtonLink>
      </div>
    </article>
  )
}
