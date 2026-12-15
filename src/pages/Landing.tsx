import { ArrowRight, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { matchReason } from '../ai/offline'
import { CATEGORIES, SLOTS } from '../domain/catalog'
import { findChains } from '../domain/chains'
import { rankMatches } from '../domain/matching'
import type { Student } from '../domain/types'
import { ChainDiagram } from '../ui/ChainDiagram'
import { Avatar, Button, ButtonLink } from '../ui/kit'
import { Score } from '../ui/Score'
import { MatchLabel, RequestButton } from '../ui/StudentCard'
import { Tile, TileField, type Tone } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

export function Landing() {
  useTitle('Swap skills, not money')
  const { db, skill, skills, skillName } = useApp()
  const chainStart = db.students.find((s) => s.id === 'hamza')
  const chain = chainStart && findChains(chainStart, db.students)[0]

  return (
    <div className="-mt-8 space-y-24 pb-10 sm:-mt-10 lg:space-y-32">
      <SwapFinder />

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl text-3xl sm:text-5xl">Every skill has its own tile</h2>
          <ButtonLink look="quiet" to="/market">Open the marketplace</ButtonLink>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {CATEGORIES.map(({ id, name }) => {
            const count = db.students.filter((s) => s.offers.some((o) => skill(o.skillId)?.category === id)).length
            const first = skills.filter((s) => s.category === id)
            return (
              <li key={id}>
                <Link to={`/market?category=${id}`} className="group block">
                  <span className="grid aspect-[4/3] grid-cols-2 grid-rows-2 overflow-hidden rounded-xl">
                    {/* Four skills from this category, alternating the two brand colours. */}
                    {[0, 1, 2, 3].map((n) => (
                      <span key={n} className="overflow-hidden"><span className="block size-full transition duration-500 group-hover:scale-110"><TileField skillId={first[n % first.length].id} size={44} className={n === 0 || n === 3 ? 'tile-teach' : 'tile-learn'} /></span></span>
                    ))}
                  </span>
                  <span className="mt-3 block font-display text-xl leading-tight font-bold group-hover:underline">{name}</span>
                  <span className="text-muted">{count} {count === 1 ? 'student teaches' : 'students teach'} this</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      {chain && (
        <section className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h2 className="text-3xl sm:text-5xl">No direct swap? Hunar finds a third person.</h2>
            <p className="mt-5 max-w-prose text-lg text-muted">The person who can teach you may want something you cannot offer. Hunar looks for someone who closes the loop, so all three of you teach one skill and learn one.</p>
            <p className="mt-4 text-muted">This loop is live in the demo. Switch to Hamza to see it in Matches.</p>
          </div>
          <div className="card p-4 sm:p-8"><ChainDiagram legs={chain.legs} people={chain.members} skillName={skillName} /></div>
        </section>
      )}

      <section>
        <h2 className="max-w-2xl text-3xl sm:text-5xl">Finish a swap, and your tiles join the wall</h2>
        <p className="mt-5 mb-8 max-w-prose text-lg text-muted">Two skills taught, two tiles added. This is everything students here have taught each other so far.</p>
        <TileWall exchanges={db.exchanges.filter((x) => x.status === 'completed')} slots={24} />
      </section>
    </div>
  )
}

/** The hero is a working swap. It runs the real matching engine on two choices, before anyone signs up. */
function SwapFinder() {
  const { db, me, skillName } = useApp()
  const navigate = useNavigate()
  const [teach, setTeach] = useState('graphic-design')
  const [learn, setLearn] = useState('python')

  const visitor: Student = {
    id: 'visitor', name: 'You', email: '', department: '', year: 1, bio: '', avatar: 0, joinedAt: '',
    offers: [{ skillId: teach, level: 2 }], wants: [{ skillId: learn, level: 1 }], availability: SLOTS.map((s) => s.id),
  }
  const matches = rankMatches(visitor, db.students.filter((s) => s.id !== me?.id))
  const best = matches[0]

  return (
    <section>
      <div className="bleed relative isolate overflow-hidden bg-half-teach pt-12 pb-0 lg:pt-20 lg:pb-40">
        <div aria-hidden className="absolute inset-0 -z-10 animate-from-left"><TileField key={teach} skillId={teach} size={132} className="tile-half-teach" /></div>
        <div aria-hidden className="joint absolute inset-0 -z-10 hidden animate-from-right [--step:2.25rem] lg:block"><TileField key={learn} skillId={learn} size={132} className="tile-half-learn" /></div>

        <h1 className="text-[clamp(3.1rem,6.4vw,5.75rem)] leading-[0.92] font-extrabold tracking-[-0.045em] text-half-teach-ink lg:grid lg:grid-cols-2">
          <span>Swap skills,{' '}</span>
          <span className="lg:pl-20 lg:text-half-learn-ink">not money.</span>
        </h1>
        <p className="mt-5 max-w-md text-lg font-medium text-half-teach-ink sm:text-xl">University students teaching each other, an hour for an hour. Pick two skills to see who fits.</p>

        <div className="mt-9 lg:mt-12 lg:grid lg:grid-cols-2">
          <SkillPick label="I can teach" tone="teach" value={teach} onChange={setTeach} />
          <div className="relative isolate -mx-4 mt-9 overflow-hidden bg-half-learn px-4 pt-8 pb-32 sm:mx-[calc(50%-50vw)] sm:px-[calc(50vw-50%)] lg:mx-0 lg:mt-0 lg:overflow-visible lg:bg-transparent lg:p-0 lg:pl-20">
            <div aria-hidden className="absolute inset-0 -z-10 lg:hidden"><TileField key={learn} skillId={learn} size={110} className="tile-half-learn" /></div>
            <SkillPick label="I want to learn" tone="learn" value={learn} onChange={setLearn} />
          </div>
        </div>
      </div>

      <div className="card relative mx-auto -mt-24 min-h-48 max-w-4xl p-5 shadow-xl! sm:p-8" aria-live="polite">
        {best ? (
          <div key={`${teach}-${learn}`} className="grid animate-rise items-center gap-x-10 gap-y-6 md:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-4">
                <Avatar student={best.student} size={64} />
                <div><p className="font-display text-2xl leading-tight font-bold">{best.student.name}</p><div className="mt-1"><MatchLabel kind={best.kind} /></div></div>
              </div>
              <p className="mt-4 max-w-prose text-lg">{matchReason(best, skillName)}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:gap-5 md:items-end">
              <Score match={best} large />
              {me ? <RequestButton partner={best.student} /> : (
                <Button onClick={() => navigate('/join', { state: { teach, learn } })}>{matches.length > 1 ? `Join to see all ${matches.length}` : 'Join with these skills'}<ArrowRight className="size-5" aria-hidden /></Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex animate-rise flex-wrap items-center justify-between gap-5">
            <div><p className="font-display text-2xl font-bold">Nobody yet</p><p className="mt-1 max-w-prose text-lg text-muted">No one here teaches or wants these two. Try another pair, or be the first to add it.</p></div>
            {!me && <Button onClick={() => navigate('/join', { state: { teach, learn } })}>Join with these skills</Button>}
          </div>
        )}
      </div>
    </section>
  )
}

function SkillPick({ label, tone, value, onChange }: { label: string; tone: Tone; value: string; onChange: (id: string) => void }) {
  const { skills } = useApp()
  const look = tone === 'teach' ? 'text-half-teach-ink' : 'text-half-learn-ink'
  return (
    <label className={`flex items-center gap-4 sm:gap-5 ${look}`}>
      <Tile key={value} skillId={value} tone={tone} className="size-18 animate-set shadow-lg sm:size-24" />
      <span className="min-w-0 flex-1 lg:max-w-sm">
        <span className="text-lg font-medium">{label}</span>
        <span className="relative mt-1 block">
          <select
            className="w-full cursor-pointer appearance-none truncate border-b-3 border-current bg-transparent py-1.5 pr-8 font-display text-xl font-bold sm:text-3xl lg:text-2xl xl:text-3xl [&>option]:bg-surface [&>option]:text-base [&>option]:text-ink"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          >
            {[...skills].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1 size-7 -translate-y-1/2" aria-hidden />
        </span>
      </span>
    </label>
  )
}
