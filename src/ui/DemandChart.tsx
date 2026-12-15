import { useState } from 'react'

interface Row {
  skillId: string
  name: string
  wanted: number
  offered: number
}

const SERIES = [
  { key: 'wanted', label: 'Want to learn', colour: 'bg-learn' },
  { key: 'offered', label: 'Can teach', colour: 'bg-teach' },
] as const

/** Paired bars per skill: teal is demand, marigold is supply, as everywhere else in the app. */
export function DemandChart({ rows }: { rows: Row[] }) {
  const [active, setActive] = useState<string | null>(null)
  const max = Math.max(1, ...rows.flatMap((r) => [r.wanted, r.offered]))
  return (
    <figure>
      <figcaption className="mb-4 flex gap-5 text-sm">
        {SERIES.map((s) => <span key={s.key} className="flex items-center gap-2"><span className={`size-3 rounded-sm ${s.colour}`} />{s.label}</span>)}
      </figcaption>
      <ul>
        {rows.map((r) => {
          const gap = r.wanted - r.offered
          return (
            <li key={r.skillId} tabIndex={0} aria-label={`${r.name}: ${r.wanted} want to learn, ${r.offered} can teach`}
              onPointerEnter={() => setActive(r.skillId)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(r.skillId)} onBlur={() => setActive(null)}
              className={`relative grid items-center gap-x-4 gap-y-1 rounded-lg px-2 py-2.5 sm:grid-cols-[11rem_1fr] ${active === r.skillId ? 'bg-sunken' : ''}`}>
              <span className="font-medium">{r.name}</span>
              <span className="space-y-0.5 border-l border-line">
                {SERIES.map((s) => (
                  <span key={s.key} className="flex items-center gap-2 text-sm tabular-nums">
                    <span className={`h-3.5 rounded-r ${s.colour}`} style={{ width: `${(r[s.key] / max) * 88}%` }} />{r[s.key]}
                  </span>
                ))}
              </span>
              {active === r.skillId && (
                <span role="tooltip" className="pointer-events-none absolute right-2 bottom-full z-10 rounded-lg bg-ink px-3 py-2 text-sm text-bg shadow-lg">
                  {gap > 0 ? `${gap} more ${gap === 1 ? 'teacher' : 'teachers'} would cover demand` : 'Enough teachers for everyone who wants it'}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </figure>
  )
}
