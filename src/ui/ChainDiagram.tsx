import { firstName } from '../ai/offline'
import type { Leg, Student } from '../domain/types'
import { AVATARS } from './kit'
import { Tile } from './Tile'

const SPOTS = [[260, 52], [436, 268], [84, 268]] as const

/** Three students in a triangle. The dashes travel from each teacher to their learner, carrying a skill. */
export function ChainDiagram({ legs, people, skillName, meId }: { legs: Leg[]; people: Student[]; skillName: (id: string) => string; meId?: string }) {
  const spot = (id: string) => SPOTS[people.findIndex((p) => p.id === id)] ?? SPOTS[0]
  const names = new Map(people.map((p) => [p.id, firstName(p)]))
  const label = legs.map((l) => `${names.get(l.teacherId)} teaches ${names.get(l.learnerId)} ${skillName(l.skillId)}`).join(', ')
  return (
    <svg viewBox="0 0 520 330" role="img" aria-label={`A loop of three. ${label}.`} className="w-full">
      <defs>
        <marker id="arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--ink)" /></marker>
      </defs>
      {legs.map((leg) => {
        const [x1, y1] = spot(leg.teacherId)
        const [x2, y2] = spot(leg.learnerId)
        // Stop each arrow at the edge of the circles rather than at their centres.
        const gap = 50 / Math.hypot(x2 - x1, y2 - y1)
        const at = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]
        const [sx, sy] = at(gap)
        const [ex, ey] = at(1 - gap)
        const [mx, my] = at(0.5)
        const name = skillName(leg.skillId)
        const width = name.length * 7.6 + 20
        return (
          <g key={leg.teacherId}>
            <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="8 6" markerEnd="url(#arrow)" className="animate-flow" />
            <rect x={mx - 27} y={my - 37} width="54" height="54" rx="9" fill="var(--surface)" />
            <svg x={mx - 23} y={my - 33} width="46" height="46"><Tile skillId={leg.skillId} tone="teach" className="size-full" /></svg>
            <rect x={mx - width / 2} y={my + 14} width={width} height="26" rx="6" fill="var(--teach-soft)" stroke="var(--surface)" strokeWidth="3" />
            <text x={mx} y={my + 31.5} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--teach-ink)">{name}</text>
          </g>
        )
      })}
      {people.map((p, i) => {
        const [x, y] = SPOTS[i]
        return (
          <g key={p.id}>
            <circle cx={x} cy={y} r="40" fill={AVATARS[p.avatar % AVATARS.length]} />
            <text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff" className="font-display">{p.id === meId ? 'You' : firstName(p).slice(0, 8)}</text>
          </g>
        )
      })}
    </svg>
  )
}
