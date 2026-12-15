import { firstName } from '../ai/offline'
import type { Leg, Student } from '../domain/types'
import { AVATARS } from './kit'

const SPOTS = [[240, 46], [410, 214], [70, 214]] as const

/** Three students in a triangle. Each arrow runs from a teacher to a learner. */
export function ChainDiagram({ legs, people, skillName, meId }: { legs: Leg[]; people: Student[]; skillName: (id: string) => string; meId?: string }) {
  const spot = (id: string) => SPOTS[people.findIndex((p) => p.id === id)] ?? SPOTS[0]
  return (
    <svg viewBox="0 0 480 270" role="img" aria-label={`A loop of three: ${people.map(firstName).join(', ')}`} className="w-full">
      <defs>
        <marker id="arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--muted)" /></marker>
      </defs>
      {legs.map((leg) => {
        const [x1, y1] = spot(leg.teacherId)
        const [x2, y2] = spot(leg.learnerId)
        const length = Math.hypot(x2 - x1, y2 - y1)
        // Stop each arrow at the edge of the circles rather than at their centres.
        const gap = 38 / length
        const at = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]
        const [sx, sy] = at(gap)
        const [ex, ey] = at(1 - gap)
        const label = skillName(leg.skillId)
        const width = label.length * 7.4 + 20
        const [mx, my] = at(0.5)
        return (
          <g key={leg.teacherId}>
            <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="var(--muted)" strokeWidth="2" markerEnd="url(#arrow)" />
            <rect x={mx - width / 2} y={my - 14} width={width} height="28" rx="7" fill="var(--teach-soft)" />
            <text x={mx} y={my + 4.5} textAnchor="middle" fontSize="13.5" fontWeight="600" fill="var(--teach-ink)">{label}</text>
          </g>
        )
      })}
      {people.map((p, i) => {
        const [x, y] = SPOTS[i]
        return (
          <g key={p.id}>
            <circle cx={x} cy={y} r="30" fill={AVATARS[p.avatar % AVATARS.length]} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{p.id === meId ? 'You' : firstName(p).slice(0, 7)}</text>
          </g>
        )
      })}
    </svg>
  )
}
