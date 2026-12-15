import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchReason } from '../ai/offline'
import { CATEGORIES, SLOTS } from '../domain/catalog'
import { findChains } from '../domain/chains'
import { rankMatches } from '../domain/matching'
import type { Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Avatar, Button, ButtonLink, CATEGORY_ICON } from '../ui/kit'
import { MatchLabel } from '../ui/StudentCard'
import { useApp, useTitle } from '../ui/useApp'

export function Landing() {
  useTitle('Swap skills, not money')
  const { db, me, skill, skillName } = useApp()
  const chainStart = db.students.find((s) => s.id === 'hamza')
  const chain = chainStart && findChains(chainStart, db.students)[0]

  return (
    <div className="space-y-20 pb-8">
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[1.1fr_1fr] lg:pt-8">
        <div>
          <h1 className="text-[clamp(2.75rem,7vw,4.75rem)] leading-[0.98] font-extrabold tracking-[-0.04em]">
            Your <span className="text-learn">Python</span> for my <span className="text-teach-strong">Photoshop</span>.
          </h1>
          <p className="mt-6 max-w-lg text-xl text-muted">Hunar pairs university students who can teach each other. Give an hour of what you know, get an hour of what you need. No money changes hands.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {me ? <ButtonLink to="/matches">See my matches</ButtonLink> : <ButtonLink to="/join">Join with your skills</ButtonLink>}
            <ButtonLink look="quiet" to="/market">Browse the marketplace</ButtonLink>
          </div>
        </div>
        <SwapFinder />
      </section>

      <section>
        <h2 className="text-3xl">What students are swapping</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {CATEGORIES.map(({ id, name }) => {
            const Icon = CATEGORY_ICON[id]
            const count = db.students.filter((s) => s.offers.some((o) => skill(o.skillId)?.category === id)).length
            return (
              <Link key={id} to={`/market?category=${id}`} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
                <Icon className="size-7 text-learn" aria-hidden />
                <span className="mt-3 block font-display text-lg leading-tight font-bold">{name}</span>
                <span className="text-sm text-muted">{count} {count === 1 ? 'student teaches' : 'students teach'} this</span>
              </Link>
            )
          })}
        </div>
      </section>

      {chain && (
        <section className="card grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">No direct swap? Hunar finds a third person.</h2>
            <p className="mt-4 text-lg text-muted">Sometimes the person who can teach you wants something you cannot offer. Hunar looks for someone who closes the loop, so all three of you teach one skill and learn one.</p>
            <p className="mt-4 text-muted">This one is live in the demo. Switch to Hamza to see it in Matches.</p>
          </div>
          <ChainDiagram legs={chain.legs} people={chain.members} skillName={skillName} />
        </section>
      )}
    </div>
  )
}

/** Runs the real matching engine on two choices, before anyone signs up. */
function SwapFinder() {
  const { db, me, skills, skillName } = useApp()
  const navigate = useNavigate()
  const [teach, setTeach] = useState('graphic-design')
  const [learn, setLearn] = useState('python')

  const visitor: Student = {
    id: 'visitor', name: 'You', email: '', department: '', year: 1, bio: '', avatar: 0, joinedAt: '',
    offers: [{ skillId: teach, level: 2 }], wants: [{ skillId: learn, level: 1 }], availability: SLOTS.map((s) => s.id),
  }
  const matches = rankMatches(visitor, db.students.filter((s) => s.id !== me?.id))
  const best = matches[0]
  const options = [...skills].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)
  const pick = 'mt-1 w-full cursor-pointer rounded-lg bg-surface py-3 pr-1 pl-3 font-display text-base font-bold text-ink'

  return (
    <div className="card overflow-hidden">
      <div className="grid sm:grid-cols-2">
        <label className="bg-teach-soft p-5 font-medium text-teach-ink">I can teach<select className={pick} value={teach} onChange={(e) => setTeach(e.target.value)}>{options}</select></label>
        <label className="bg-learn-soft p-5 font-medium text-learn-ink">I want to learn<select className={pick} value={learn} onChange={(e) => setLearn(e.target.value)}>{options}</select></label>
      </div>
      <div className="min-h-56 p-5" aria-live="polite">
        {best ? (
          <div key={`${teach}-${learn}`} className="animate-rise">
            <div className="flex items-center gap-3">
              <Avatar student={best.student} size={52} />
              <div>
                <p className="font-display text-xl font-bold">{best.student.name}</p>
                <MatchLabel kind={best.kind} />
              </div>
              <p className="ml-auto text-right font-display text-4xl leading-none font-extrabold">{best.score}<span className="block font-sans text-sm font-normal text-muted">out of 100</span></p>
            </div>
            <p className="mt-4">{matchReason(best, skillName)}</p>
          </div>
        ) : (
          <div className="animate-rise"><p className="font-display text-xl font-bold">Nobody yet</p><p className="mt-1 text-muted">No one teaches or wants these two. Try another pair, or be the first to add it.</p></div>
        )}
        {!me && <Button className="mt-5 w-full" onClick={() => navigate('/join', { state: { teach, learn } })}>{matches.length > 1 ? `Join to see all ${matches.length} matches` : 'Join with these skills'}</Button>}
      </div>
    </div>
  )
}
