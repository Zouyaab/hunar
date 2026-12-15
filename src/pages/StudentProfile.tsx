import { useParams } from 'react-router-dom'
import { firstName, matchReason } from '../ai/offline'
import { SLOTS } from '../domain/catalog'
import { learningLeg, teachingLeg } from '../domain/exchange'
import { matchStudents } from '../domain/matching'
import { reputationOf } from '../domain/reputation'
import { Avatar, BadgeShelf, ButtonLink, Empty, formatDate, SkillTags, Stars } from '../ui/kit'
import { Score, ScoreDetails } from '../ui/Score'
import { MatchLabel, RequestButton } from '../ui/StudentCard'
import { SkillStrip } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

export function StudentProfile() {
  const { id } = useParams()
  const { db, me, student, skillName } = useApp()
  const person = student(id ?? '')
  useTitle(person?.name ?? 'Student')
  if (!person) return <Empty title="Student not found" action={<ButtonLink to="/market">Back to the marketplace</ButtonLink>}>This profile does not exist, or the demo data was reset.</Empty>

  const isMe = me?.id === person.id
  const match = me ? matchStudents(me, person) : null
  const rep = reputationOf(person, db.exchanges)
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <section className="card overflow-hidden">
          <SkillStrip skillIds={[...person.offers, ...person.wants].map((s) => s.skillId)} className="h-32 sm:h-40" icon="size-10 sm:size-14" />
          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <span className="relative -mt-16 inline-block rounded-full ring-6 ring-surface"><Avatar student={person} size={112} /></span>
          <div className="mt-3 flex flex-wrap items-end gap-5">
            <div className="min-w-0 flex-1">
              <h1 className="text-4xl tracking-[-0.035em] sm:text-5xl">{person.name}</h1>
              <p className="mt-1 text-muted">{person.department ? `${person.department}, year ${person.year}` : 'Profile not finished yet'}</p>
              <div className="mt-1"><Stars rating={rep.rating} count={rep.reviews.length} /></div>
            </div>
            {isMe ? <ButtonLink to="/profile" look="quiet">Edit profile</ButtonLink> : <RequestButton partner={person} />}
          </div>
          {person.bio && <p className="mt-6 max-w-prose text-lg">{person.bio}</p>}
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div><h2 className="mb-2 text-lg">Teaches</h2><SkillTags entries={person.offers} kind="teach" skillName={skillName} highlight={match?.canTeachMe.map((s) => s.skillId)} /></div>
            <div><h2 className="mb-2 text-lg">Wants to learn</h2><SkillTags entries={person.wants} kind="learn" skillName={skillName} highlight={match?.canLearnFromMe.map((s) => s.skillId)} /></div>
          </div>
          <h2 className="mt-6 mb-1 text-lg">Usually free</h2>
          <p className="text-muted">{person.availability.map((a) => SLOTS.find((s) => s.id === a)?.name).join(', ') || 'Not set yet'}</p>
          </div>
        </section>

        <section className="card p-5 sm:p-8">
          <h2 className="mb-1 text-2xl">{isMe ? 'Your tiles' : `${firstName(person)}’s tiles`}</h2>
          <p className="mb-4 text-muted">One for every skill taught or learned in a finished swap.</p>
          <TileWall exchanges={rep.completed} personId={person.id} slots={6} />
        </section>

        <section className="card p-5 sm:p-8">
          <h2 className="text-xl">Completed swaps</h2>
          {rep.completed.length ? (
            <ul className="mt-4 divide-y divide-line">
              {rep.completed.map((x) => {
                const review = x.reviews.find((r) => r.aboutId === person.id)
                const author = review && student(review.byId)
                return (
                  <li key={x.id} className="py-4 first:pt-0 last:pb-0">
                    <p><b>Taught</b> {skillName(teachingLeg(x, person.id)?.skillId ?? '')}, <b>learned</b> {skillName(learningLeg(x, person.id)?.skillId ?? '')}</p>
                    {review ? (
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2"><Stars rating={review.rating} /><span>{review.text}</span><span className="text-sm text-muted">{author && firstName(author)}, {formatDate(review.at)}</span></div>
                    ) : <p className="text-sm text-muted">No review yet</p>}
                  </li>
                )
              })}
            </ul>
          ) : <p className="mt-2 text-muted">{isMe ? 'Your finished swaps will build your reputation here.' : `${firstName(person)} has not completed a swap yet. You could be the first.`}</p>}
        </section>
      </div>

      <aside className="space-y-6">
        {match && (
          <section className="card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><MatchLabel kind={match.kind} /><Score match={match} /></div>
            <p className="my-4">{matchReason(match, skillName)}</p>
            <ScoreDetails match={match} />
          </section>
        )}
        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 text-xl">Badges</h2>
          <BadgeShelf earned={rep.badges} />
        </section>
      </aside>
    </div>
  )
}
