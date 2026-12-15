import { useState } from 'react'
import { Link } from 'react-router-dom'
import { demandAndSupply, reputationOf } from '../domain/reputation'
import { Avatar, Button, PageHead, Stars } from '../ui/kit'
import { DemandChart } from '../ui/DemandChart'
import { Tile } from '../ui/Tile'
import { TileWall } from '../ui/TileWall'
import { useApp, useTitle } from '../ui/useApp'

export function Community() {
  useTitle('Community')
  const { db, skillName } = useApp()
  const [table, setTable] = useState(false)

  const completed = db.exchanges.filter((x) => x.status === 'completed')
  const demand = demandAndSupply(db.students)
  const stats = [
    { label: 'Exchanges completed', value: completed.length },
    { label: 'Skills taught in them', value: completed.reduce((sum, x) => sum + x.legs.length, 0) },
    { label: 'Hours of learning shared', value: completed.reduce((sum, x) => sum + (x.session?.minutes ?? 0), 0) / 60 },
    { label: 'Students taking part', value: db.students.length },
  ]
  const top = demand.slice(0, 8)
  const gaps = demand.filter((d) => d.wanted > 0 && d.offered === 0)
  const mentors = db.students
    .map((s) => ({ student: s, rep: reputationOf(s, db.exchanges) }))
    .filter((m) => m.rep.completed.length)
    .sort((a, b) => b.rep.completed.length - a.rep.completed.length || (b.rep.rating ?? 0) - (a.rep.rating ?? 0))
    .slice(0, 5)

  return (
    <>
      <PageHead title="Community">What students here have taught each other so far.</PageHead>
      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => <div key={s.label} className="card p-5 sm:p-6"><dt className="text-muted">{s.label}</dt><dd className="mt-3 text-4xl leading-none font-extrabold sm:text-5xl">{Math.round(s.value * 10) / 10}</dd></div>)}
      </dl>
      <section className="card mb-6 p-5 sm:p-7">
        <h2 className="text-xl">The wall</h2>
        <p className="mt-1 mb-5 text-muted">Every skill taught in a finished swap adds one tile.</p>
        <TileWall exchanges={completed} slots={12} />
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="card p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">Most wanted skills</h2>
            <Button look="quiet" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</Button>
          </div>
          {table ? (
            <table className="w-full text-left">
              <thead><tr className="border-b border-line text-sm text-muted"><th className="py-2 font-medium">Skill</th><th className="py-2 text-right font-medium">Want to learn</th><th className="py-2 text-right font-medium">Can teach</th></tr></thead>
              <tbody className="tabular-nums">{demand.map((d) => <tr key={d.skillId} className="border-b border-line last:border-0"><td className="py-2">{skillName(d.skillId)}</td><td className="text-right">{d.wanted}</td><td className="text-right">{d.offered}</td></tr>)}</tbody>
            </table>
          ) : <DemandChart rows={top.map((d) => ({ ...d, name: skillName(d.skillId) }))} />}
        </section>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-xl">Teachers needed</h2>
            {gaps.length ? (
              <>
                <p className="mt-1 mb-3 text-muted">Wanted, but nobody offers them yet.</p>
                <ul className="space-y-2.5">{gaps.slice(0, 6).map((g) => <li key={g.skillId} className="flex items-center gap-3"><Tile skillId={g.skillId} className="size-10" /><span className="font-medium">{skillName(g.skillId)}</span><span className="ml-auto text-muted">{g.wanted} waiting</span></li>)}</ul>
              </>
            ) : <p className="mt-1 text-muted">Every wanted skill has at least one teacher.</p>}
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-xl">Most active students</h2>
            <ul className="space-y-3">
              {mentors.map(({ student, rep }) => (
                <li key={student.id} className="flex items-center gap-3">
                  <Avatar student={student} size={40} />
                  <div className="min-w-0"><Link to={`/students/${student.id}`} className="font-semibold hover:underline">{student.name}</Link><p className="text-sm text-muted">{rep.completed.length} {rep.completed.length === 1 ? 'swap' : 'swaps'}</p></div>
                  <span className="ml-auto"><Stars rating={rep.rating} /></span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
