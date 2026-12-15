import { BookOpen, Link2, Megaphone } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { firstName } from '../ai/offline'
import { acceptRequest, rejectRequest } from '../data/services'
import { awaits, isActive, isChain, learningLeg, participants, teachingLeg } from '../domain/exchange'
import { BADGES, reputationOf } from '../domain/reputation'
import type { Exchange, Student } from '../domain/types'
import { Avatar, Button, ButtonLink, Empty, formatDate, formatDateTime, Stars } from '../ui/kit'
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
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_1fr] lg:gap-8">
      <Sidebar me={me} mine={mine} />

      <div className="min-w-0 space-y-6 max-lg:order-first">
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3 sm:px-6">
            <h1 className="text-2xl sm:text-3xl">My exchanges</h1>
            <ButtonLink to="/matches">Find a partner</ButtonLink>
          </div>
          <div className="scroll-row flex gap-6 px-5 sm:px-6" role="group" aria-label="Exchange status">
            {TABS.map((t) => {
              const on = tab === t.id
              return (
                <button key={t.id} type="button" aria-pressed={on} onClick={() => setTab(t.id)} className={`flex min-h-12 shrink-0 items-center gap-2 border-b-3 pt-0.5 font-semibold ${on ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
                  {t.label}
                  <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-sm tabular-nums ${on ? 'bg-brand text-brand-ink' : 'bg-sunken'}`}>{mine.filter(t.has).length}</span>
                </button>
              )
            })}
          </div>
        </div>

        {items.length ? items.map((x) => <ExchangeCard key={x.id} exchange={x} me={me} />) : (
          <Empty title={`Nothing ${current.label.toLowerCase()}`} action={tab === 'pending' ? <ButtonLink to="/matches">See my matches</ButtonLink> : undefined}>{current.empty}</Empty>
        )}

        <NextSteps />
      </div>
    </div>
  )
}

/** Who I am and how my swaps are going. Every number comes from the exchanges themselves. */
function Sidebar({ me, mine }: { me: Student; mine: Exchange[] }) {
  const { db } = useApp()
  const { completed, hours, rating, reviews, badges } = reputationOf(me, db.exchanges)
  const received = mine.filter((x) => x.initiatorId !== me.id)
  const agreed = mine.filter((x) => isActive(x) || x.status === 'completed')
  const bars = [
    { label: 'Requests answered', part: received.filter((x) => !awaits(x, me.id)).length, all: received.length },
    { label: 'Swaps completed', part: completed.length, all: agreed.length },
  ]
  return (
    <aside className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-4 border-b border-line pb-5">
          <Avatar student={me} size={64} />
          <div className="min-w-0">
            <h2 className="text-lg"><Link to={`/students/${me.id}`} className="hover:underline">{me.name}</Link></h2>
            <Stars rating={rating} count={reviews.length} />
          </div>
        </div>
        <dl className="space-y-3.5 py-5">
          {bars.map((b) => {
            const percent = b.all ? Math.round((b.part / b.all) * 100) : null
            return (
              <div key={b.label} className="flex items-center gap-3">
                <dt className="flex-1">{b.label}</dt>
                {percent !== null && <span aria-hidden className="h-2 w-14 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-brand" style={{ width: `${percent}%` }} /></span>}
                <dd className="w-11 text-right text-sm font-semibold text-muted">{percent === null ? 'None' : `${percent}%`}</dd>
              </div>
            )
          })}
        </dl>
        <p className="flex justify-between border-t border-line pt-5"><span>Hours swapped</span><b>{Math.round(hours * 10) / 10}</b></p>
      </section>
      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between"><h2 className="text-lg">Badges</h2><Link to={`/students/${me.id}`} className="font-semibold text-brand-text hover:underline">View profile</Link></div>
        <p className="mt-2 text-muted">{badges.length ? badges.map((b) => BADGES[b].name).join(', ') : 'Complete your first exchange to earn one.'}</p>
      </section>
    </aside>
  )
}

const STEPS = [
  { icon: BookOpen, title: 'Offer more skills', text: 'Each skill you add can open up new matches.', link: 'Edit my skills', to: '/profile' },
  { icon: Megaphone, title: 'See what is wanted', text: 'Find skills that students want but few people teach.', link: 'Open community', to: '/community' },
  { icon: Link2, title: 'Try a 3-way chain', text: 'When no direct swap fits, a third person can close the loop.', link: 'See my matches', to: '/matches' },
]

function NextSteps() {
  return (
    <section>
      <div className="mb-3 flex items-center gap-4"><h2 className="text-base">Find more swaps</h2><span aria-hidden className="h-px flex-1 bg-line" /></div>
      <ul className="card grid gap-8 p-5 sm:grid-cols-3 sm:p-7">
        {STEPS.map(({ icon: Icon, title, text, link, to }) => (
          <li key={title} className="flex flex-col items-start">
            <Icon className="size-10 text-brand-text" strokeWidth={1.5} aria-hidden />
            <h3 className="mt-3 text-lg">{title}</h3>
            <p className="mt-1.5 mb-4 text-muted">{text}</p>
            <ButtonLink look="quiet" to={to} className="mt-auto">{link}</ButtonLink>
          </li>
        ))}
      </ul>
    </section>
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
    <article className={`card grid animate-rise grid-cols-1 gap-5 p-5 sm:p-6 xl:grid-cols-[12.5rem_1fr_7.5rem] xl:items-center xl:gap-6 ${awaits(x, me.id) ? 'border-l-4! border-l-alert!' : ''}`}>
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
      <div className="flex flex-wrap gap-2 xl:flex-col">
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
