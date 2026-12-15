import { Check, ChevronLeft, ChevronRight, Clock, Minus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { firstName, matchReason } from '../ai/offline'
import { BASE_SKILLS, CATEGORIES, SLOTS } from '../domain/catalog'
import { learningLeg, teachingLeg } from '../domain/exchange'
import { MATCH_LABEL, matchStudents, type Match } from '../domain/matching'
import { reputationOf } from '../domain/reputation'
import type { Student } from '../domain/types'
import { Avatar, BadgeShelf, ButtonLink, Empty, formatDate, SkillTags, Stars } from '../ui/kit'
import { ScoreList } from '../ui/Score'
import { joinNames, RequestButton } from '../ui/StudentCard'
import { SkillCover } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

const PARTS = [['overview', 'Overview'], ['about', 'About'], ['tiles', 'Tiles'], ['swaps', 'Completed swaps'], ['badges', 'Badges']]

export function StudentProfile() {
  const { id } = useParams()
  const { db, me, student, skillName } = useApp()
  const person = student(id ?? '')
  useTitle(person?.name ?? 'Student')
  if (!person) return <Empty title="Student not found" action={<ButtonLink to="/market">Back to the marketplace</ButtonLink>}>This profile does not exist, or the demo data was reset.</Empty>

  const isMe = me?.id === person.id
  const match = me ? matchStudents(me, person) : null
  const rep = reputationOf(person, db.exchanges)
  const teaches = person.offers.map((o) => skillName(o.skillId))
  const main = BASE_SKILLS.find((k) => k.id === person.offers[0]?.skillId)
  const category = CATEGORIES.find((c) => c.id === main?.category)
  const part = 'scroll-mt-24 border-t border-line pt-8'
  return (
    <>
      <nav aria-label="On this page" className="bleed -mt-8 border-b border-line">
        <ul className="scroll-row flex gap-7">
          {PARTS.map(([anchor, label], i) => (
            <li key={anchor} className="shrink-0"><a href={`#${anchor}`} className={`flex min-h-12 items-center border-b-3 pt-0.5 font-semibold hover:text-ink ${i ? 'border-transparent text-muted' : 'border-brand text-ink'}`}>{label}</a></li>
          ))}
        </ul>
      </nav>

      <div id="overview" className="grid scroll-mt-24 grid-cols-1 items-start gap-8 pt-8 lg:grid-cols-[1fr_23rem] lg:gap-12">
        <div className="min-w-0 space-y-8">
          <div>
            <p className="flex items-center gap-1.5 text-muted">
              <Link to="/market" className="hover:underline">Marketplace</Link>
              {category && <><ChevronRight className="size-4" aria-hidden /><Link to={`/market?category=${category.id}`} className="hover:underline">{category.name}</Link></>}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl">{teaches.length ? `I can teach ${joinNames(teaches)}` : person.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Avatar student={person} size={44} />
              <span className="text-lg font-bold">{person.name}</span>
              <span className="text-muted">{person.department ? `${person.department}, year ${person.year}` : 'Profile not finished yet'}</span>
              <Stars rating={rep.rating} count={rep.reviews.length} />
            </div>
          </div>

          {person.offers.length + person.wants.length > 0 && <Gallery key={person.id} person={person} />}
        </div>

        {/* Beside the page on a computer; on a phone it follows the pictures. */}
        <aside className="lg:sticky lg:top-26 lg:col-start-2 lg:row-span-2 lg:row-start-1"><SwapPanel key={person.id} person={person} match={match} isMe={isMe} /></aside>

        <div className="min-w-0 space-y-8">
          <section id="about" className={part}>
            <h2 className="text-2xl">About {isMe ? 'you' : firstName(person)}</h2>
            {person.bio && <p className="mt-3 max-w-prose text-lg">{person.bio}</p>}
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div><h3 className="mb-2 text-base">Teaches</h3><SkillTags entries={person.offers} kind="teach" skillName={skillName} highlight={match?.canTeachMe.map((k) => k.skillId)} /></div>
              <div><h3 className="mb-2 text-base">Wants to learn</h3><SkillTags entries={person.wants} kind="learn" skillName={skillName} highlight={match?.canLearnFromMe.map((k) => k.skillId)} /></div>
            </div>
          </section>

          <section id="tiles" className={part}>
            <h2 className="mb-1 text-2xl">{isMe ? 'Your tiles' : `${firstName(person)}’s tiles`}</h2>
            <p className="mb-4 text-muted">One for every skill taught or learned in a finished swap.</p>
            <TileWall exchanges={rep.completed} personId={person.id} slots={6} />
          </section>

          <section id="swaps" className={part}>
            <h2 className="text-2xl">Completed swaps</h2>
            {rep.completed.length ? (
              <ul className="mt-4 divide-y divide-line">
                {rep.completed.map((x) => {
                  const review = x.reviews.find((r) => r.aboutId === person.id)
                  const author = review && student(review.byId)
                  return (
                    <li key={x.id} className="flex gap-3 py-5 first:pt-0 last:pb-0">
                      {author && <Avatar student={author} size={40} />}
                      <div>
                        <p><b>Taught</b> {skillName(teachingLeg(x, person.id)?.skillId ?? '')}, <b>learned</b> {skillName(learningLeg(x, person.id)?.skillId ?? '')}</p>
                        {review ? (
                          <>
                            <p className="mt-1 flex items-center gap-2"><Stars rating={review.rating} /><span className="text-sm text-muted">{author && firstName(author)}, {formatDate(review.at)}</span></p>
                            <p className="mt-1">{review.text}</p>
                          </>
                        ) : <p className="text-sm text-muted">No review yet</p>}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="mt-2 text-muted">{isMe ? 'Your finished swaps will build your reputation here.' : `${firstName(person)} has not completed a swap yet. You could be the first.`}</p>}
          </section>

          <section id="badges" className={part}>
            <h2 className="mb-4 text-2xl">Badges</h2>
            <BadgeShelf earned={rep.badges} />
          </section>
        </div>
      </div>
    </>
  )
}

/** One cover for each skill, with arrows and thumbnails. */
function Gallery({ person }: { person: Student }) {
  const { skillName } = useApp()
  const [at, setAt] = useState(0)
  const covers = [
    ...person.offers.map((o) => ({ id: o.skillId, label: 'I can teach' })),
    ...person.wants.map((w) => ({ id: w.skillId, label: 'I want to learn' })),
  ]
  const current = covers[at] ?? covers[0]
  const move = (by: number) => setAt((at + by + covers.length) % covers.length)
  const arrow = 'absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white text-[#26282b] shadow-lg hover:bg-[#f0f0f0]'
  return (
    <div>
      <div className="relative">
        <div key={at} className="animate-rise overflow-hidden rounded-xl"><SkillCover skillId={current.id} name={skillName(current.id)} label={current.label} className="aspect-[16/9]" /></div>
        <p className="sr-only" aria-live="polite">{current.label} {skillName(current.id)}</p>
        {covers.length > 1 && (
          <>
            <button type="button" aria-label="Previous skill" onClick={() => move(-1)} className={`${arrow} left-2 xl:-left-6`}><ChevronLeft className="size-6" /></button>
            <button type="button" aria-label="Next skill" onClick={() => move(1)} className={`${arrow} right-2 xl:-right-6`}><ChevronRight className="size-6" /></button>
          </>
        )}
      </div>
      <ul className="scroll-row mt-2 -ml-1 flex gap-2 p-1">
        {covers.map((c, i) => (
          <li key={c.label + c.id} className="w-30 shrink-0">
            <button type="button" aria-label={`Show: ${c.label} ${skillName(c.id)}`} aria-pressed={i === at} onClick={() => setAt(i)} className={`block w-full overflow-hidden rounded-lg transition ${i === at ? 'ring-3 ring-brand' : 'opacity-65 hover:opacity-100'}`}>
              <SkillCover skillId={c.id} name={skillName(c.id)} label={c.label} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Tab = 'fit' | 'score' | 'times'

/** The panel beside the profile: how well we fit, why, and the button to ask. */
function SwapPanel({ person, match, isMe }: { person: Student; match: Match | null; isMe: boolean }) {
  const { me, skillName } = useApp()
  const [tab, setTab] = useState<Tab>('fit')
  const tabs: { id: Tab; label: string }[] = [{ id: 'fit', label: 'The swap' }, { id: 'score', label: 'Score' }, { id: 'times', label: 'Free times' }]
  return (
    <section className="card overflow-hidden" aria-label="Swap details">
      <div className="flex" role="group" aria-label="Show">
        {tabs.filter((t) => match || t.id !== 'score').map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={`min-h-14 flex-1 border-b-3 pt-0.5 font-semibold ${tab === t.id ? 'border-brand text-brand-text' : 'border-line bg-sunken text-muted hover:text-ink'}`}>{t.label}</button>
        ))}
      </div>
      <div className="p-5 sm:p-6">
        {tab === 'fit' && match && (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg">{MATCH_LABEL[match.kind]}</h2>
              <p className="text-2xl font-bold">{match.score}<span className="text-base font-normal text-muted"> of 100</span></p>
            </div>
            <p className="mt-3">{matchReason(match, skillName)}</p>
            <ul className="mt-5 space-y-2">
              {match.breakdown.map((b) => (
                <li key={b.label} className={`flex items-center gap-2.5 ${b.points ? '' : 'text-muted'}`}>
                  {b.points ? <Check className="size-5 shrink-0 text-brand-text" strokeWidth={3} aria-hidden /> : <Minus className="size-5 shrink-0" aria-hidden />}
                  <span><span className="sr-only">{b.points ? 'Yes: ' : 'No: '}</span>{b.label}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === 'fit' && !match && (
          <>
            <h2 className="text-lg">{isMe ? 'This is how others see you' : 'An hour for an hour'}</h2>
            <p className="mt-2 text-muted">{isMe ? 'Keep your skills and free times up to date to get better matches.' : me ? 'Your skills do not overlap yet, but you can still suggest a swap.' : `Join to see how well you and ${firstName(person)} fit.`}</p>
          </>
        )}
        {tab === 'score' && match && <ScoreList match={match} />}
        {tab === 'times' && (
          <>
            <h2 className="text-lg">Usually free</h2>
            <ul className="mt-3 space-y-2">
              {person.availability.map((a) => <li key={a} className="flex items-center gap-2.5"><Clock className="size-5 text-muted" aria-hidden />{SLOTS.find((s) => s.id === a)?.name}</li>)}
              {!person.availability.length && <li className="text-muted">Not set yet</li>}
            </ul>
          </>
        )}
        {isMe ? <ButtonLink to="/profile" className="mt-6 w-full">Edit profile</ButtonLink> : (
          <>
            <RequestButton partner={person} className="mt-6 min-h-12! w-full text-lg" />
            <p className="mt-3 text-center text-sm text-muted">No money. You both teach, and you both learn.</p>
          </>
        )}
      </div>
    </section>
  )
}
