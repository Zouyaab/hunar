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
  const waiting = mine.filter((x) => awaits(x, me.id)).length

  return (
    <>
      <PageHead title="My exchanges" action={<ButtonLink to="/matches">Find a partner</ButtonLink>}>
        {waiting ? `${waiting} ${waiting === 1 ? 'request needs' : 'requests need'} your answer. ` : 'Nothing is waiting for you. '}
        {completed.length > 0 && `You have spent ${Math.round(hours * 10) / 10} ${hours === 1 ? 'hour' : 'hours'} swapping skills so far.`}
      </PageHead>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Exchange status">
        {TABS.map((t) => {
          const on = tab === t.id
          return (
            <button key={t.id} type="button" aria-pressed={on} onClick={() => setTab(t.id)} className={`relative flex items-end justify-between gap-2 overflow-hidden rounded-2xl px-5 pt-4 pb-5 text-left transition ${on ? 'bg-ink text-bg' : 'bg-surface shadow-sm hover:-translate-y-0.5 hover:shadow-md'}`}>
              <span className="text-lg font-semibold">{t.label}</span>
              <span className="font-display text-5xl leading-none font-extrabold tabular-nums">{mine.filter(t.has).length}</span>
              {on && <span aria-hidden className="absolute inset-x-0 bottom-0 flex h-1.5"><span className="flex-1 bg-teach" /><span className="flex-1 bg-learn" /></span>}
            </button>
          )
        })}
      </div>
      {items.length ? (
        <div className="grid grid-cols-1 gap-4">{items.map((x) => <ExchangeCard key={x.id} exchange={x} me={me} />)}</div>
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
  const { student } = useApp()
  const partners = participants(x).filter((id) => id !== me.id).map(student).filter((s) => s !== undefined)
  const nameOf = (id: string) => (student(id) ? firstName(student(id)!) : 'someone')
  const teach = teachingLeg(x, me.id)
  const learn = learningLeg(x, me.id)
  return (
    <article className={`card grid animate-rise grid-cols-1 gap-5 p-5 lg:grid-cols-[15rem_1fr_11rem] lg:items-center lg:gap-8 lg:p-6 ${awaits(x, me.id) ? 'ring-2 ring-alert' : ''}`}>
      <div className="flex items-center gap-3">
        <span className="flex -space-x-4">{partners.map((p) => <span key={p.id} className="rounded-full ring-3 ring-surface"><Avatar student={p} size={52} /></span>)}</span>
        <div className="min-w-0">
          <h2 className="text-xl"><Link className="hover:underline" to={`/exchanges/${x.id}`}>{partners.map((p) => (partners.length > 1 ? firstName(p) : p.name)).join(' and ')}</Link></h2>
          <p className={`mt-0.5 text-sm ${awaits(x, me.id) ? 'font-semibold text-alert' : 'text-muted'}`}>{isChain(x) && '3-way chain. '}{statusLine(x, me, nameOf)}</p>
        </div>
      </div>
      <div className="space-y-3">
        <SwapTicket teach={teach?.skillId ?? ''} learn={learn?.skillId ?? ''} />
        {x.status === 'pending' && x.message && <p className="line-clamp-2 text-muted">“{x.message}”</p>}
      </div>
      <div className="flex flex-wrap gap-2 lg:flex-col">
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
